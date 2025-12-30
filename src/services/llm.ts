import OpenAI from 'openai'
import type { LlmConfig, LlmApiMessage, LlmConnectionTest } from '../types'
import { LLM_CONFIG } from '../constants'
import { getProviderPreset } from '../config/llm-providers'

class LlmService {
  private openai: OpenAI | null = null
  private currentConfigKey: string = ''

  private initClient(config: LlmConfig): void {
    const configKey = `${config.provider}_${config.apiKey}_${config.baseURL || 'default'}`

    if (this.currentConfigKey === configKey && this.openai) {
      return
    }

    const providerPreset = getProviderPreset(config.provider)
    const baseURL = config.baseURL || providerPreset?.baseURL

    this.openai = new OpenAI({
      apiKey: config.apiKey,
      dangerouslyAllowBrowser: true,
      baseURL: baseURL || LLM_CONFIG.BASE_URL
    })

    this.currentConfigKey = configKey
  }

  async testConnection(config: LlmConfig): Promise<LlmConnectionTest> {
    const startTime = Date.now()

    try {
      this.initClient(config)

      if (!this.openai) {
        return {
          success: false,
          message: '客户端初始化失败'
        }
      }

      await this.openai.models.list()

      const latency = Date.now() - startTime

      return {
        success: true,
        message: '连接成功',
        latency
      }
    } catch (error: any) {
      console.error('LLM连接测试失败:', error)

      let errorMessage = '连接失败'
      if (error?.message) {
        if (error.message.includes('401') || error.message.includes('403')) {
          errorMessage = 'API Key 无效或已过期'
        } else if (error.message.includes('404')) {
          errorMessage = 'API 地址不正确'
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = '网络连接失败，请检查网络'
        } else {
          errorMessage = error.message
        }
      }

      return {
        success: false,
        message: errorMessage,
        error: error?.message || '未知错误'
      }
    }
  }

  async sendMessage(config: LlmConfig, userMessage: string): Promise<string | null> {
    this.initClient(config)

    if (!this.openai) {
      throw new Error('LLM客户端未初始化')
    }

    const messages: LlmApiMessage[] = [
      { role: 'system', content: LLM_CONFIG.SYSTEM_PROMPT },
      { role: 'user', content: userMessage }
    ]

    try {
      console.log('发送LLM请求:', { model: config.model, message: userMessage })

      const completion = await this.openai.chat.completions.create({
        messages,
        model: config.model
      })

      const response = completion.choices[0]?.message?.content
      console.log('LLM响应:', response)

      return response || null
    } catch (error) {
      console.error('LLM请求失败:', error)
      throw error
    }
  }

  async sendMessageWithStream(config: LlmConfig, userMessage: string): Promise<AsyncIterable<string>> {
    this.initClient(config)

    if (!this.openai) {
      throw new Error('LLM客户端未初始化')
    }

    const messages: LlmApiMessage[] = [
      { role: 'system', content: LLM_CONFIG.SYSTEM_PROMPT },
      { role: 'user', content: userMessage }
    ]

    const stream = await this.openai.chat.completions.create({
      messages,
      model: config.model,
      stream: true
    })

    return (async function* () {
      for await (const part of stream) {
        const content = part.choices[0]?.delta?.content
        if (content) {
          yield content
        }
      }
    })()
  }
}

export const llmService = new LlmService()
