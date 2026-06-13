import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.message ||
      err.response?.data ||
      err.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  }
)

// ── Chat ──────────────────────────────────────────────────────────────────────

export const chatApi = {
  ask: (message, chatId = null, userId = 1) =>
    api.post('/chat/ask', { message, chatId, userId }),

  getHistory: (userId = 1) =>
    api.get('/chat/history', { params: { userId } }),

  getChat: (chatId) =>
    api.get(`/chat/${chatId}`),

  deleteChat: (chatId) =>
    api.delete(`/chat/${chatId}`),

  /**
   * Streams a response using the Fetch API (SSE).
   * Calls onToken(token) for each streamed chunk.
   * Returns the chatId once the sentinel token is found.
   */
  streamAsk: async (message, chatId = null, userId = 1, onToken, signal) => {
    const response = await fetch(`${BASE_URL}/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, chatId, userId }),
      signal,
    })

    if (!response.ok) {
      throw new Error(`Stream request failed: ${response.statusText}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let detectedChatId = chatId

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6)
        if (data === '[DONE]') break

        const text = data.replace(/\\n/g, '\n')

        // Detect the chatId sentinel
        const chatIdMatch = text.match(/__CHAT_ID__:(\d+)/)
        if (chatIdMatch) {
          detectedChatId = parseInt(chatIdMatch[1], 10)
        } else {
          onToken(text)
        }
      }
    }

    return detectedChatId
  },
}

// ── Documents ─────────────────────────────────────────────────────────────────

export const documentApi = {
  upload: (file, userId = 1, onProgress) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/document/upload', formData, {
      params: { userId },
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded / e.total) * 100))
        }
      },
    })
  },

  list: (userId = 1) =>
    api.get('/document/list', { params: { userId } }),

  delete: (documentId, userId = 1) =>
    api.delete(`/document/${documentId}`, { params: { userId } }),
}

// ── Voice ─────────────────────────────────────────────────────────────────────

export const voiceApi = {
  transcribe: (audioBlob) => {
    const formData = new FormData()
    formData.append('audio', audioBlob, 'recording.webm')
    return api.post('/voice/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export default api
