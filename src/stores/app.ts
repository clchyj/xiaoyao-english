import { reactive, ref } from 'vue'
import type { AppState, ChatMessage } from '../types'
import { LLM_CONFIG, APP_CONFIG } from '../constants'
import { validateConfig, delay, generateSSML, splitSentence, saveLlmConfig, loadLlmConfig, saveChatHistory, loadChatHistory } from '../utils'
import { avatarService } from '../services/avatar'
import { llmService } from '../services/llm'

// 虚拟人状态
export const avatarState = ref('')

// 从localStorage加载LLM配置
const savedLlmConfig = loadLlmConfig()

// 应用状态
export const appState = reactive<AppState>({
  avatar: {
    appId: '',
    appSecret: '',
    connected: false,
    instance: null
  },
  asr: {
    provider: 'tx',
    appId: '',
    secretId: '',
    secretKey: '',
    isListening: false
  },
  llm: {
    provider: (savedLlmConfig?.provider || 'volcengine') as any,
    model: savedLlmConfig?.model || LLM_CONFIG.DEFAULT_MODEL,
    apiKey: savedLlmConfig?.apiKey || '',
    baseURL: savedLlmConfig?.baseURL
  },
  ui: {
    text: '',
    subTitleText: ''
  },
  chatHistory: {
    messages: [],
    maxMessages: 100
  }
})

// Store类 - 业务逻辑处理
export class AppStore {
  /**
   * 连接虚拟人
   */
  async connectAvatar(): Promise<void> {
    const { appId, appSecret } = appState.avatar

    if (!validateConfig({ appId, appSecret }, ['appId', 'appSecret'])) {
      throw new Error('appId 或 appSecret 为空')
    }

    try {
      const avatar = await avatarService.connect({
        appId,
        appSecret
      }, {
        onSubtitleOn: (text: string) => {
          appState.ui.subTitleText = text
        },
        onSubtitleOff: () => {
          appState.ui.subTitleText = ''
        },
        onStateChange: (state: string) => {
          avatarState.value = state
        }
      })

      appState.avatar.instance = avatar
      appState.avatar.connected = true
    } catch (error) {
      appState.avatar.connected = false
      throw error
    }
  }

  /**
   * 断开虚拟人连接
   */
  disconnectAvatar(): void {
    if (appState.avatar.instance) {
      avatarService.disconnect(appState.avatar.instance)
      appState.avatar.instance = null
      appState.avatar.connected = false
      avatarState.value = ''
    }
  }

  /**
   * 发送消息到LLM并让虚拟人播报
   */
  async sendMessage(): Promise<string | undefined> {
    const { llm, ui, avatar } = appState

    if (!validateConfig(llm, ['apiKey']) || !ui.text || !avatar.instance) {
      return
    }

    // 保存用户消息
    this.addUserMessage(ui.text)

    try {
      const stream = await llmService.sendMessageWithStream({
        provider: llm.provider,
        model: llm.model,
        apiKey: llm.apiKey,
        baseURL: llm.baseURL
      }, ui.text)

      if (!stream) return

      await this.waitForAvatarReady()

      let buffer = ''
      let isFirstChunk = true

      for await (const chunk of stream) {
        buffer += chunk
        const arr = splitSentence(buffer)

        if (arr.length > 1) {
          // 提取英文内容发送给数字人
          const englishText = this.extractEnglish(arr[0] || '')
          if (englishText) {
            const ssml = generateSSML(englishText)
            if (isFirstChunk) {
              avatar.instance.speak(ssml, true, false)
              isFirstChunk = false
            } else {
              avatar.instance.speak(ssml, false, false)
            }
          }

          buffer = arr[1] || ''
        }
      }

      // 处理剩余的字符
      if (buffer.length > 0) {
        // 提取英文内容发送给数字人
        const englishText = this.extractEnglish(buffer)
        if (englishText) {
          const ssml = generateSSML(englishText)

          if (isFirstChunk) {
            avatar.instance.speak(ssml, true, false)
          } else {
            avatar.instance.speak(ssml, false, false)
          }
        }
      }

      // 最后一句话
      const finalSsml = generateSSML('')
      avatar.instance.speak(finalSsml, false, true)

      // 保存AI回复（纯文本，不含SSML标签）
      const plainText = buffer.replace(/<speak[^>]*>|<\/speak>/g, '')
        .replace(/\s*(pitch|speed|volume)="[^"]*"/g, '')
        .trim()
      this.addAssistantMessage(plainText, buffer)

      ui.text = ''

      return buffer
    } catch (error) {
      console.error('发送消息失败:', error)
      throw error
    }
  }

  /**
   * 提取英文内容（过滤中文字符）
   * 保留英文、数字、常用标点和表情符号
   */
  private extractEnglish(text: string): string {
    // 匹配：英文、数字、常用标点、空格、换行、表情符号
    // 排除：中文字符、全角标点
    return text
      .replace(/[\u4e00-\u9fff\u3400-\u4dbf\uff00-\uffef]/g, '') // 移除中文和全角字符
      .replace(/[，。！？；：""''（）【】《》、]/g, '') // 移除中文标点
      .replace(/\s+/g, ' ') // 合并多余空格
      .trim()
  }

  /**
   * 开始语音输入
   */
  startVoiceInput(_callbacks: {
    onFinished: (text: string) => void
    onError: (error: any) => void
  }): void {
    appState.asr.isListening = true
  }

  /**
   * 停止语音输入
   */
  stopVoiceInput(): void {
    appState.asr.isListening = false
  }

  /**
   * 等待虚拟人准备就绪
   */
  private async waitForAvatarReady(): Promise<void> {
    if (avatarState.value === 'speak') {
      appState.avatar.instance.think()
      await delay(APP_CONFIG.SPEAK_INTERRUPT_DELAY)
    }
  }

  /**
   * 保存LLM配置
   */
  saveLlmConfig(): void {
    saveLlmConfig({
      provider: appState.llm.provider,
      model: appState.llm.model,
      apiKey: appState.llm.apiKey,
      baseURL: appState.llm.baseURL
    })
  }

  /**
   * 添加用户消息
   */
  addUserMessage(content: string): void {
    const message: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content,
      timestamp: Date.now()
    }
    appState.chatHistory.messages.push(message)
    this.trimHistory()
    this.saveChatHistory()
  }

  /**
   * 添加AI回复
   */
  addAssistantMessage(content: string, rawContent?: string): void {
    const message: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content,
      rawContent,
      timestamp: Date.now()
    }
    appState.chatHistory.messages.push(message)
    this.trimHistory()
    this.saveChatHistory()
  }

  /**
   * 清空历史
   */
  clearChatHistory(): void {
    appState.chatHistory.messages = []
    saveChatHistory([])
  }

  /**
   * 限制消息数量
   */
  private trimHistory(): void {
    const { messages, maxMessages } = appState.chatHistory
    if (messages.length > maxMessages) {
      appState.chatHistory.messages = messages.slice(-maxMessages)
    }
  }

  /**
   * 保存历史到localStorage
   */
  private saveChatHistory(): void {
    saveChatHistory(appState.chatHistory.messages)
  }

  /**
   * 加载历史
   */
  loadChatHistory(): void {
    const messages = loadChatHistory()
    if (messages) {
      appState.chatHistory.messages = messages
    }
  }

  // 预留接口
  saveLlmPreset(_name: string): void {}
  loadLlmPreset(_presetId: string): void {}
  deleteLlmPreset(_presetId: string): void {}
}

// 导出单例
export const appStore = new AppStore()
