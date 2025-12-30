import type { LlmProviderPreset } from '../types'

export const LLM_PROVIDER_PRESETS: LlmProviderPreset[] = [
  {
    id: 'siliconflow',
    name: 'siliconflow',
    provider: 'siliconflow',
    baseURL: 'https://api.siliconflow.cn/v1',
    models: [
      'Qwen/Qwen2.5-7B-Instruct',
      'Qwen/Qwen2.5-72B-Instruct',
      'deepseek-ai/DeepSeek-V2.5',
      'deepseek-ai/DeepSeek-V3',
      'meta-llama/Meta-Llama-3.1-8B-Instruct',
      'meta-llama/Meta-Llama-3.1-70B-Instruct',
      '01-ai/Yi-1.5-9B-Chat'
    ],
    requiresBaseURL: false,
    displayName: '硅基流动'
  },
  {
    id: 'zhipuai',
    name: 'zhipuai',
    provider: 'zhipuai',
    baseURL: 'https://open.bigmodel.cn/api/paas/v4',
    models: [
      'glm-4-plus',
      'glm-4-0520',
      'glm-4-air',
      'glm-4-flash',
      'glm-4-long'
    ],
    requiresBaseURL: false,
    displayName: '智谱清言'
  },
  {
    id: 'volcengine',
    name: 'volcengine',
    provider: 'volcengine',
    baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
    models: [
      'doubao-1-5-pro-32k-250115',
      'doubao-1-5-pro-250115',
      'doubao-pro-4k-240628'
    ],
    requiresBaseURL: false,
    displayName: '火山引擎/豆包'
  },
  {
    id: 'openai',
    name: 'openai',
    provider: 'openai',
    baseURL: 'https://api.openai.com/v1',
    models: [
      'gpt-4o',
      'gpt-4o-mini',
      'gpt-4-turbo',
      'gpt-3.5-turbo'
    ],
    requiresBaseURL: false,
    displayName: 'OpenAI'
  },
  {
    id: 'custom',
    name: 'custom',
    provider: 'custom',
    requiresBaseURL: true,
    models: [],
    displayName: '自定义'
  }
]

export function getProviderPreset(provider: string): LlmProviderPreset | undefined {
  return LLM_PROVIDER_PRESETS.find(p => p.provider === provider)
}

export function getProviderModels(provider: string): string[] {
  const preset = getProviderPreset(provider)
  return preset?.models || []
}
