<template>
  <div class="chat-history">
    <div class="chat-header">
      <h3>对话记录</h3>
      <div class="header-buttons">
        <button @click="handleExport" class="export-btn" title="导出记录">
          导出
        </button>
        <button @click="handleClear" class="clear-btn" title="清空记录">
          清空
        </button>
      </div>
    </div>

    <div class="messages" ref="messagesRef">
      <div
        v-for="msg in messages"
        :key="msg.id"
        :class="['message', msg.role]"
      >
        <div class="message-content">
          {{ displayContent(msg) }}
        </div>
        <div class="message-time">
          {{ formatTime(msg.timestamp) }}
        </div>
      </div>

      <div v-if="messages.length === 0" class="empty-state">
        <p>开始与小妖同学对话吧！</p>
        <p class="hint">输入文字或使用语音与数字人互动</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject, ref, computed, watch, nextTick } from 'vue'
import type { AppState, ChatMessage } from '../types'

const appState = inject<AppState>('appState')!
const appStore = inject<any>('appStore')!

const messagesRef = ref<HTMLElement>()

// 使用 computed 确保响应式更新
const messages = computed(() => appState.chatHistory.messages)

// 去除SSML标签用于显示
function displayContent(msg: ChatMessage): string {
  return msg.content.replace(/<speak[^>]*>|<\/speak>/g, '')
    .replace(/\s*(pitch|speed|volume)="[^"]*"/g, '')
    .trim()
}

// 格式化时间
function formatTime(timestamp: number): string {
  const date = new Date(timestamp)
  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')
  return `${hours}:${minutes}`
}

// 清空历史
function handleClear() {
  if (confirm('确定要清空所有对话记录吗？')) {
    appStore.clearChatHistory()
  }
}

// 导出对话记录
function handleExport() {
  if (messages.value.length === 0) {
    alert('暂无对话记录可导出')
    return
  }

  // 生成文本内容
  let content = '=== 小妖同学对话记录 ===\n'
  content += `导出时间: ${new Date().toLocaleString()}\n`
  content += `共 ${messages.value.length} 条消息\n\n`

  messages.value.forEach((msg, index) => {
    const role = msg.role === 'user' ? '用户' : '小妖'
    const time = new Date(msg.timestamp).toLocaleString()
    content += `[${index + 1}] ${role} (${time})\n`
    content += `${displayContent(msg)}\n\n`
  })

  // 创建下载
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `小妖对话记录_${new Date().toLocaleDateString().replace(/\//g, '-')}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// 自动滚动到底部
watch(() => messages.value.length, async () => {
  await nextTick()
  messagesRef.value?.scrollTo({
    top: messagesRef.value.scrollHeight,
    behavior: 'smooth'
  })
})
</script>

<style scoped>
.chat-history {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.chat-header {
  padding: 16px 20px;
  background: #fff;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chat-header h3 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.header-buttons {
  display: flex;
  gap: 8px;
}

.export-btn,
.clear-btn {
  padding: 6px 12px;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.export-btn {
  background: #28a745;
}

.export-btn:hover {
  background: #218838;
}

.clear-btn {
  background: #dc3545;
}

.clear-btn:hover {
  background: #c82333;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  background: #f5f5f5;
}

.message {
  display: flex;
  flex-direction: column;
  max-width: 85%;
}

.message.user {
  align-self: flex-end;
  align-items: flex-end;
}

.message.assistant {
  align-self: flex-start;
  align-items: flex-start;
}

.message-content {
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 15px;
  line-height: 1.5;
  word-wrap: break-word;
}

.message.user .message-content {
  background: #007bff;
  color: white;
  border-bottom-right-radius: 4px;
}

.message.assistant .message-content {
  background: #fff;
  color: #333;
  border: 1px solid #e0e0e0;
  border-bottom-left-radius: 4px;
}

.message-time {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
  padding: 0 4px;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #999;
}

.empty-state p {
  margin: 8px 0;
}

.hint {
  font-size: 14px;
  color: #bbb;
}
</style>
