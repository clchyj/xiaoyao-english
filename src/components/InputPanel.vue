<template>
  <div class="input-panel">
    <textarea
      v-model="inputText"
      placeholder="输入消息与数字人对话..."
      :disabled="!avatarConnected"
      @keydown.enter.exact.prevent="handleSend"
      ref="textareaRef"
    />

    <div class="button-row">
      <button
        @click="handleVoiceInput"
        :disabled="!avatarConnected"
        :class="{ active: isListening }"
        class="voice-btn"
        title="语音输入"
      >
        {{ isListening ? '停止' : '语音' }}
      </button>

      <button
        @click="handleSend"
        :disabled="!canSend"
        class="send-btn"
        title="发送消息 (Enter)"
      >
        发送
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject, ref, computed, nextTick, onMounted } from 'vue'
import { useAsr } from '../composables/useAsr'
import type { AppState } from '../types'

const appState = inject<AppState>('appState')!
const appStore = inject<any>('appStore')!

const inputText = ref('')
const textareaRef = ref<HTMLTextAreaElement>()
const isListening = ref(false)
let currentAsrInstance: { stop: () => void } | null = null

const avatarConnected = computed(() => appState.avatar.connected)
const canSend = computed(() => avatarConnected.value && inputText.value.trim())

async function handleSend() {
  if (!canSend.value) return

  appState.ui.text = inputText.value
  inputText.value = ''

  await appStore.sendMessage()

  await nextTick()
  textareaRef.value?.focus()
}

function handleVoiceInput() {
  if (isListening.value) {
    // 停止语音识别
    if (currentAsrInstance) {
      currentAsrInstance.stop()
      currentAsrInstance = null
    }
    isListening.value = false
    appStore.stopVoiceInput()
  } else {
    // 检查ASR配置
    if (!appState.asr.appId || !appState.asr.secretId || !appState.asr.secretKey) {
      alert('请先在设置中配置语音识别')
      return
    }

    // 每次创建新的ASR实例（使用最新配置）
    const { start, stop } = useAsr({
      provider: 'tx',
      appId: appState.asr.appId,
      secretId: appState.asr.secretId,
      secretKey: appState.asr.secretKey,
      vadSilenceTime: 300
    })

    currentAsrInstance = { stop }
    isListening.value = true

    appStore.startVoiceInput({
      onFinished: (text: string) => {
        inputText.value = text
        isListening.value = false
        appStore.stopVoiceInput()
      },
      onError: (error: any) => {
        console.error('语音识别错误:', error)
        isListening.value = false
        appStore.stopVoiceInput()
      }
    })

    start({
      onFinished: (text: string) => {
        inputText.value = text
      },
      onError: (error: any) => {
        console.error('ASR错误:', error)
        isListening.value = false
      }
    })
  }
}

onMounted(() => {
  textareaRef.value?.focus()
})
</script>

<style scoped>
.input-panel {
  height: 180px;
  padding: 16px;
  background: #fff;
  border-top: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

textarea {
  flex: 1;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 15px;
  resize: none;
  font-family: inherit;
}

textarea:focus {
  outline: none;
  border-color: #007bff;
}

textarea:disabled {
  background: #f5f5f5;
  cursor: not-allowed;
}

.button-row {
  display: flex;
  gap: 12px;
}

.voice-btn, .send-btn {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.voice-btn {
  background: #28a745;
  color: white;
}

.voice-btn.active {
  background: #dc3545;
  animation: pulse 1s infinite;
}

.send-btn {
  background: #007bff;
  color: white;
}

.voice-btn:disabled, .send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
</style>
