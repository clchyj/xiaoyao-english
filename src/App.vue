<template>
  <div class="app-container">
    <!-- 左侧面板 -->
    <div class="left-panel">
      <AvatarArea />
      <InputPanel />
      <button class="settings-btn" @click="showSettings = true">
        设置
      </button>
    </div>

    <!-- 右侧面板 -->
    <div class="right-panel">
      <ChatHistory />
    </div>

    <!-- 设置弹窗 -->
    <SettingsModal v-if="showSettings" @close="showSettings = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, provide, onMounted } from 'vue'
import { appState, appStore } from './stores/app'
import { initSDKs } from './utils/sdk-loader'
import { loadAsrConfig } from './utils'
import AvatarArea from './components/AvatarArea.vue'
import InputPanel from './components/InputPanel.vue'
import ChatHistory from './components/ChatHistory.vue'
import SettingsModal from './components/SettingsModal.vue'

const showSettings = ref(false)
const sdkReady = ref(false)

provide('appState', appState)
provide('appStore', appStore)

onMounted(async () => {
  // 加载 SDK
  const sdkLoaded = await initSDKs()
  if (!sdkLoaded) {
    console.error('SDK 加载失败，部分功能可能无法使用')
  }
  sdkReady.value = sdkLoaded

  // 加载聊天历史
  appStore.loadChatHistory()

  // 加载已保存的ASR配置
  const asrConfig = loadAsrConfig()
  if (asrConfig) {
    appState.asr.appId = asrConfig.appId
    appState.asr.secretId = asrConfig.secretId
    appState.asr.secretKey = asrConfig.secretKey
  }

  // 加载已保存的配置并自动连接数字人
  const { loadAvatarConfig } = await import('./utils')
  const avatarConfig = loadAvatarConfig()
  if (avatarConfig?.appId && avatarConfig?.appSecret) {
    appState.avatar.appId = avatarConfig.appId
    appState.avatar.appSecret = avatarConfig.appSecret
    try {
      await appStore.connectAvatar()
      // 连接成功后发送打招呼消息
      await sendGreeting()
    } catch (error) {
      console.error('自动连接数字人失败:', error)
    }
  }
})

// 发送打招呼消息（直接播报，不调用大模型）
async function sendGreeting() {
  if (!appState.avatar.instance) return

  const greeting = "Hello, I'm your English learning assistant. Nice to meet you"

  // 保存用户消息（打招呼）
  appStore.addUserMessage(greeting)

  // 保存AI回复（固定问候语）
  appStore.addAssistantMessage(greeting, greeting)

  // 数字人直接播报问候语
  const { generateSSML } = await import('./utils')
  const ssml = generateSSML(greeting)
  appState.avatar.instance.speak(ssml, true, true)
}
</script>

<style scoped>
.app-container {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.left-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
  min-width: 0;
}

.right-panel {
  width: 400px;
  min-width: 350px;
  border-left: 1px solid #e0e0e0;
  background: #f5f5f5;
}

.settings-btn {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 8px 16px;
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  z-index: 10;
  font-size: 14px;
}

.settings-btn:hover {
  background: #5a6268;
}
</style>
