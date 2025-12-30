import { APP_CONFIG } from '../constants'

const STORAGE_KEYS = {
  LLM_CONFIG: 'xiaoyao_llm_config',
  CHAT_HISTORY: 'xiaoyao_chat_history',
  AVATAR_CONFIG: 'xiaoyao_avatar_config',
  ASR_CONFIG: 'xiaoyao_asr_config'
} as const

interface AvatarStorageData {
  appId: string
  appSecret: string
}

interface AsrStorageData {
  provider: string
  appId: string | number
  secretId: string
  secretKey: string
}

interface LlmStorageData {
  provider: string
  model: string
  apiKey: string
  baseURL?: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

/**
 * 生成随机容器ID
 */
export function generateContainerId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  let randomID = ''
  for (let i = 0; i < bytes.length; i++) {
    randomID += bytes[i].toString(16).padStart(2, '0')
  }
  return `${APP_CONFIG.CONTAINER_PREFIX}${randomID}`
}

/**
 * 延迟函数
 */
export function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * 生成SSML格式的语音文本
 */
export function generateSSML(text: string, options: {
  pitch?: number
  speed?: number
  volume?: number
} = {}): string {
  const { pitch = 1, speed = 1, volume = 1 } = options
  return `<speak pitch="${pitch}" speed="${speed}" volume="${volume}">${text}</speak>`
}

/**
 * 安全的JSON解析
 */
export function safeJsonParse<T>(json: string, defaultValue: T): T {
  try {
    return JSON.parse(json)
  } catch {
    return defaultValue
  }
}

/**
 * 验证配置是否完整
 */
export function validateConfig(config: Record<string, any>, requiredFields: string[]): boolean {
  return requiredFields.every(field => config[field] && config[field] !== '')
}

/**
 * 加载LLM配置
 */
export function loadLlmConfig(): LlmStorageData | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.LLM_CONFIG)
    if (!stored) return null
    return safeJsonParse<LlmStorageData>(stored, {
      provider: 'volcengine',
      model: '',
      apiKey: ''
    })
  } catch (error) {
    console.error('Failed to load LLM config:', error)
    return null
  }
}

/**
 * 保存LLM配置
 */
export function saveLlmConfig(config: LlmStorageData): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LLM_CONFIG, JSON.stringify(config))
  } catch (error) {
    console.error('Failed to save LLM config:', error)
  }
}

/**
 * 加载对话历史
 */
export function loadChatHistory(): ChatMessage[] | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.CHAT_HISTORY)
    if (!stored) return null
    return safeJsonParse<ChatMessage[]>(stored, [])
  } catch (error) {
    console.error('Failed to load chat history:', error)
    return null
  }
}

/**
 * 保存对话历史
 */
export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CHAT_HISTORY, JSON.stringify(messages))
  } catch (error) {
    console.error('Failed to save chat history:', error)
  }
}

/**
 * 清除对话历史
 */
export function clearChatHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.CHAT_HISTORY)
  } catch (error) {
    console.error('Failed to clear chat history:', error)
  }
}

// 句子切分函数（用于流式输出）
const MIN_SPLIT_LENGTH = 2
const MAX_SPLIT_LENGTH = 20

export function splitSentence(text: string): string[] {
  if (!text) return []

  const chinesePunctuations = new Set(['、', '，', '：', '；', '。', '？', '！', '…', '\n'])
  const englishPunctuations = new Set([',', ':', ';', '.', '?', '!'])

  let count = 0
  let firstValidPunctAfterMin = -1
  let forceBreakIndex = -1
  let i = 0
  const n = text.length

  while (i < n && count < MAX_SPLIT_LENGTH) {
    const char = text[i]

    if (char >= '\u4e00' && char <= '\u9fff') {
      count++
      if (count === MAX_SPLIT_LENGTH) {
        forceBreakIndex = i + 1
      }
      i++
    } else if ((char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z')) {
      i++
      while (i < n && ((text[i] >= 'a' && text[i] <= 'z') || (text[i] >= 'A' && text[i] <= 'Z'))) {
        i++
      }
      count++
      if (count === MAX_SPLIT_LENGTH) {
        forceBreakIndex = i
      }
    } else {
      if (chinesePunctuations.has(char)) {
        if (count >= MIN_SPLIT_LENGTH && firstValidPunctAfterMin === -1) {
          firstValidPunctAfterMin = i
        }
        i++
      } else if (englishPunctuations.has(char)) {
        if (i + 1 >= n || text[i + 1] === ' ') {
          if (count >= MIN_SPLIT_LENGTH && firstValidPunctAfterMin === -1) {
            firstValidPunctAfterMin = i
          }
        }
        i++
      } else {
        i++
      }
    }
  }

  let splitIndex = -1
  if (firstValidPunctAfterMin !== -1) {
    splitIndex = firstValidPunctAfterMin + 1
  } else if (forceBreakIndex !== -1) {
    splitIndex = forceBreakIndex
  }

  if (splitIndex > 0 && splitIndex < text.length) {
    return [text.substring(0, splitIndex), text.substring(splitIndex)]
  }

  return [text]
}

/**
 * 加载Avatar配置
 */
export function loadAvatarConfig(): AvatarStorageData | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.AVATAR_CONFIG)
    if (!stored) return null
    return safeJsonParse<AvatarStorageData>(stored, {
      appId: '',
      appSecret: ''
    })
  } catch (error) {
    console.error('Failed to load avatar config:', error)
    return null
  }
}

/**
 * 保存Avatar配置
 */
export function saveAvatarConfig(config: AvatarStorageData): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AVATAR_CONFIG, JSON.stringify(config))
  } catch (error) {
    console.error('Failed to save avatar config:', error)
  }
}

/**
 * 加载ASR配置
 */
export function loadAsrConfig(): AsrStorageData | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.ASR_CONFIG)
    if (!stored) return null
    return safeJsonParse<AsrStorageData>(stored, {
      provider: 'tx',
      appId: '',
      secretId: '',
      secretKey: ''
    })
  } catch (error) {
    console.error('Failed to load ASR config:', error)
    return null
  }
}

/**
 * 保存ASR配置
 */
export function saveAsrConfig(config: AsrStorageData): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ASR_CONFIG, JSON.stringify(config))
  } catch (error) {
    console.error('Failed to save ASR config:', error)
  }
}

/**
 * 获取Promise状态
 */
export async function getPromiseState(promise: Promise<any>): Promise<'fulfilled' | 'rejected' | 'pending'> {
  const pendingObject = { isPending: true }
  return Promise.race([promise, pendingObject]).then(
    value => (value === pendingObject ? 'pending' : 'fulfilled'),
    () => 'rejected'
  )
}
