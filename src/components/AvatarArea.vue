<template>
  <div class="avatar-area">
    <div :id="containerId" class="sdk-container" />

    <div v-show="subTitleText" class="subtitle-overlay">
      {{ subTitleText }}
    </div>

    <div v-show="isListening" class="voice-animation">
      <img :src="siriIcon" alt="语音输入中" />
    </div>

    <div v-if="!connected" class="loading-state">
      <p>-- 正在连接数字人 --</p>
      <p class="hint">请先在设置中配置数字人SDK</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject, computed } from 'vue'
import { avatarService } from '../services/avatar'
import type { AppState } from '../types'
import siriIcon from '../assets/siri.png'

const appState = inject<AppState>('appState')!
const containerId = avatarService.getContainerId()

const connected = computed(() => appState.avatar.connected)
const subTitleText = computed(() => appState.ui.subTitleText)
const isListening = computed(() => appState.asr.isListening)
</script>

<style scoped>
.avatar-area {
  flex: 1;
  position: relative;
  background: #000;
  overflow: hidden;
}

.sdk-container {
  width: 100%;
  height: 100%;
}

.subtitle-overlay {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 16px;
  max-width: 80%;
  text-align: center;
}

.voice-animation {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.voice-animation img {
  width: 80px;
  height: 80px;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.1); }
}

.loading-state {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  color: #fff;
}

.hint {
  font-size: 14px;
  color: #aaa;
  margin-top: 8px;
}
</style>
