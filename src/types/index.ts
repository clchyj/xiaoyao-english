// 虚拟人相关类型定义
export interface AvatarConfig {
  appId: string
  appSecret: string
}

export interface AvatarState {
  connected: boolean
  speaking: boolean
  thinking: boolean
}

// ASR相关类型定义
export interface AsrConfig {
  provider: 'tx'
  appId: string | number
  secretId: string
  secretKey: string
  vadSilenceTime?: number
}

export interface AsrCallbacks {
  onFinished: (text: string) => void
  onError: (error: any) => void
}

// LLM相关类型定义
export type LlmProvider = 'siliconflow' | 'zhipuai' | 'volcengine' | 'openai' | 'custom'

export interface LlmProviderPreset {
  id: string
  name: string
  provider: LlmProvider
  baseURL?: string
  models: string[]
  requiresBaseURL: boolean
  displayName: string
}

export interface LlmConfig {
  provider: LlmProvider
  model: string
  apiKey: string
  baseURL?: string
}

export interface LlmConnectionTest {
  success: boolean
  message: string
  latency?: number
  error?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  rawContent?: string
  timestamp: number
}

export interface ChatHistoryState {
  messages: ChatMessage[]
  maxMessages: number
}

// LLM API消息格式（用于API调用）
export interface LlmApiMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// Store类型定义
export interface AppStore {
  connectAvatar(): Promise<void>
  disconnectAvatar(): void
  sendMessage(): Promise<string | undefined>
  startVoiceInput(callbacks: AsrCallbacks): void
  stopVoiceInput(): void
  saveLlmConfig(): void
  saveLlmPreset(name: string): void
  loadLlmPreset(presetId: string): void
  deleteLlmPreset(presetId: string): void
  addUserMessage(content: string): void
  addAssistantMessage(content: string, rawContent?: string): void
  clearChatHistory(): void
  loadChatHistory(): void
}

// Store状态类型定义
export interface AppState {
  // 虚拟人配置
  avatar: {
    appId: string
    appSecret: string
    connected: boolean
    instance: any
  }

  // ASR配置
  asr: {
    provider: string
    appId: string | number
    secretId: string
    secretKey: string
    isListening: boolean
  }

  // LLM配置
  llm: {
    provider: LlmProvider
    model: string
    apiKey: string
    baseURL?: string
  }

  // UI状态
  ui: {
    text: string
    subTitleText: string
  }

  // 对话历史
  chatHistory: ChatHistoryState
}

// SDK事件类型定义
export interface SdkEvent {
  type: 'subtitle_on' | 'subtitle_off' | string
  text?: string
  [key: string]: any
}

// 全局窗口类型扩展
declare global {
  interface Window {
    XmovAvatar: any
    CryptoJSTest: any
    CryptoJS: any
    WebAudioSpeechRecognizer: any
  }
}
