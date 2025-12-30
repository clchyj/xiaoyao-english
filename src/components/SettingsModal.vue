<template>
  <Teleport to="body">
    <div class="modal-overlay" @click.self="emit('close')">
      <div class="modal-content">
        <div class="modal-header">
          <h2>设置</h2>
          <button @click="emit('close')" class="close-btn">&times;</button>
        </div>

        <div class="modal-body">
          <div class="tabs">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              @click="activeTab = tab.id"
              :class="{ active: activeTab === tab.id }"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="tab-content">
            <!-- 数字人配置 -->
            <div v-if="activeTab === 'avatar'" class="config-section">
              <div class="form-group">
                <label>App ID</label>
                <input v-model="localConfig.avatar.appId" type="text" placeholder="输入App ID" />
              </div>
              <div class="form-group">
                <label>App Secret</label>
                <input v-model="localConfig.avatar.appSecret" type="password" placeholder="输入App Secret" />
              </div>
              <div class="button-group">
                <button @click="handleConnectAvatar" class="btn-primary">
                  {{ avatarConnected ? '断开连接' : '连接数字人' }}
                </button>
                <button v-if="avatarConnected" @click="handleDisconnectAvatar" class="btn-secondary">
                  断开
                </button>
              </div>
            </div>

            <!-- 语音识别配置 -->
            <div v-if="activeTab === 'asr'" class="config-section">
              <div class="form-group">
                <label>App ID</label>
                <input v-model="localConfig.asr.appId" type="text" placeholder="输入腾讯云App ID" />
              </div>
              <div class="form-group">
                <label>Secret ID</label>
                <input v-model="localConfig.asr.secretId" type="text" placeholder="输入Secret ID" />
              </div>
              <div class="form-group">
                <label>Secret Key</label>
                <input v-model="localConfig.asr.secretKey" type="password" placeholder="输入Secret Key" />
              </div>
            </div>

            <!-- LLM配置 -->
            <div v-if="activeTab === 'llm'" class="config-section">
              <div class="form-group">
                <label>服务商</label>
                <select v-model="localConfig.llm.provider">
                  <option v-for="p in providers" :key="p.id" :value="p.provider">
                    {{ p.displayName }}
                  </option>
                </select>
              </div>
              <div class="form-group">
                <label>模型</label>
                <select v-model="localConfig.llm.model">
                  <option v-for="m in availableModels" :key="m" :value="m">
                    {{ m }}
                  </option>
                </select>
              </div>
              <div class="form-group">
                <label>API Key</label>
                <input v-model="localConfig.llm.apiKey" type="password" placeholder="输入API Key" />
              </div>
              <div v-if="requiresBaseURL" class="form-group">
                <label>API 地址</label>
                <input v-model="localConfig.llm.baseURL" type="text" placeholder="输入API地址 (可选)" />
              </div>
              <button @click="handleTestLLM" :disabled="testingLLM" class="btn-test">
                {{ testingLLM ? '测试中...' : '测试连接' }}
              </button>
              <div v-if="llmTestResult" :class="['test-result', llmTestResult.success ? 'success' : 'error']">
                {{ llmTestResult.message }}
                <span v-if="llmTestResult.latency" class="latency">
                  ({{ llmTestResult.latency }}ms)
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button @click="emit('close')" class="btn-secondary">取消</button>
          <button @click="handleSave" class="btn-primary">保存</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { inject, ref, computed, reactive } from 'vue'
import { LLM_PROVIDER_PRESETS, getProviderModels, getProviderPreset } from '../config/llm-providers'
import { llmService } from '../services/llm'
import { saveLlmConfig, saveAvatarConfig, saveAsrConfig } from '../utils'
import type { AppState, LlmConnectionTest } from '../types'

const emit = defineEmits<{
  close: []
}>()

const appState = inject<AppState>('appState')!
const appStore = inject<any>('appStore')!

const activeTab = ref('avatar')
const providers = LLM_PROVIDER_PRESETS
const testingLLM = ref(false)
const llmTestResult = ref<LlmConnectionTest | null>(null)

const localConfig = reactive({
  avatar: {
    appId: appState.avatar.appId,
    appSecret: appState.avatar.appSecret
  },
  asr: {
    appId: appState.asr.appId,
    secretId: appState.asr.secretId,
    secretKey: appState.asr.secretKey
  },
  llm: {
    provider: appState.llm.provider,
    model: appState.llm.model,
    apiKey: appState.llm.apiKey,
    baseURL: appState.llm.baseURL || ''
  }
})

const tabs = [
  { id: 'avatar', label: '数字人' },
  { id: 'asr', label: '语音识别' },
  { id: 'llm', label: '大模型' }
]

const avatarConnected = computed(() => appState.avatar.connected)

const availableModels = computed(() => getProviderModels(localConfig.llm.provider))

const requiresBaseURL = computed(() => {
  const preset = getProviderPreset(localConfig.llm.provider)
  return preset?.requiresBaseURL
})

async function handleConnectAvatar() {
  // 检查 SDK 是否已加载
  if (!window.XmovAvatar) {
    alert('SDK 未加载完成，请稍后重试或刷新页面')
    return
  }

  if (!localConfig.avatar.appId || !localConfig.avatar.appSecret) {
    alert('请先输入 App ID 和 App Secret')
    return
  }

  try {
    appState.avatar.appId = localConfig.avatar.appId
    appState.avatar.appSecret = localConfig.avatar.appSecret
    await appStore.connectAvatar()
    alert('数字人连接成功')
  } catch (error: any) {
    alert(`连接失败: ${error.message}`)
  }
}

function handleDisconnectAvatar() {
  appStore.disconnectAvatar()
}

async function handleTestLLM() {
  if (!localConfig.llm.apiKey) {
    alert('请先输入API Key')
    return
  }

  testingLLM.value = true
  llmTestResult.value = null

  try {
    const result = await llmService.testConnection({
      provider: localConfig.llm.provider,
      model: localConfig.llm.model,
      apiKey: localConfig.llm.apiKey,
      baseURL: localConfig.llm.baseURL || undefined
    })
    llmTestResult.value = result
  } catch (error: any) {
    llmTestResult.value = {
      success: false,
      message: error.message || '测试失败'
    }
  } finally {
    testingLLM.value = false
  }
}

function handleSave() {
  // 保存到状态
  appState.avatar.appId = localConfig.avatar.appId
  appState.avatar.appSecret = localConfig.avatar.appSecret

  appState.asr.appId = localConfig.asr.appId
  appState.asr.secretId = localConfig.asr.secretId
  appState.asr.secretKey = localConfig.asr.secretKey

  appState.llm.provider = localConfig.llm.provider
  appState.llm.model = localConfig.llm.model
  appState.llm.apiKey = localConfig.llm.apiKey
  appState.llm.baseURL = localConfig.llm.baseURL || undefined

  // 保存到localStorage
  saveLlmConfig({
    provider: localConfig.llm.provider,
    model: localConfig.llm.model,
    apiKey: localConfig.llm.apiKey,
    baseURL: localConfig.llm.baseURL || undefined
  })

  saveAvatarConfig({
    appId: localConfig.avatar.appId,
    appSecret: localConfig.avatar.appSecret
  })

  saveAsrConfig({
    provider: 'tx',
    appId: localConfig.asr.appId,
    secretId: localConfig.asr.secretId,
    secretKey: localConfig.asr.secretKey
  })

  alert('保存成功')
  emit('close')
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-header h2 {
  margin: 0;
  font-size: 20px;
}

.close-btn {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #999;
}

.close-btn:hover {
  color: #333;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
}

.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}

.tabs button {
  padding: 10px 20px;
  border: none;
  background: #f0f0f0;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
}

.tabs button.active {
  background: #007bff;
  color: white;
}

.config-section {
  display: flex;
  flex-direction: column;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  font-size: 14px;
  color: #333;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #007bff;
}

.button-group {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

.btn-test {
  width: 100%;
  padding: 10px;
  background: #28a745;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  margin-top: 8px;
}

.btn-test:hover:not(:disabled) {
  background: #218838;
}

.btn-test:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.test-result {
  padding: 10px;
  border-radius: 6px;
  font-size: 14px;
  margin-top: 8px;
}

.test-result.success {
  background: #d4edda;
  color: #155724;
}

.test-result.error {
  background: #f8d7da;
  color: #721c24;
}

.latency {
  font-weight: normal;
  opacity: 0.8;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #e0e0e0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.btn-secondary,
.btn-primary {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}

.btn-secondary {
  background: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background: #5a6268;
}

.btn-primary {
  background: #007bff;
  color: white;
}

.btn-primary:hover {
  background: #0056b3;
}
</style>
