import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { chatApi, documentApi } from '../services/api'

const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const [chats, setChats] = useState([])           // sidebar list
  const [activeChatId, setActiveChatId] = useState(null)
  const [messages, setMessages] = useState([])      // current chat messages
  const [isLoading, setIsLoading] = useState(false)
  const [isStreaming, setIsStreaming] = useState(false)
  const [documents, setDocuments] = useState([])
  const [error, setError] = useState(null)
  const [streamingContent, setStreamingContent] = useState('')

  const abortRef = useRef(null)
  const USER_ID = 1 // single-user mode; extend for auth

  // ── History ───────────────────────────────────────────────────────────────

  const loadHistory = useCallback(async () => {
    try {
      const { data } = await chatApi.getHistory(USER_ID)
      setChats(data)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const loadChat = useCallback(async (chatId) => {
    try {
      setIsLoading(true)
      const { data } = await chatApi.getChat(chatId)
      setActiveChatId(chatId)
      setMessages(data.messages)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const startNewChat = useCallback(() => {
    setActiveChatId(null)
    setMessages([])
    setError(null)
  }, [])

  const deleteChat = useCallback(async (chatId) => {
    await chatApi.deleteChat(chatId)
    setChats((prev) => prev.filter((c) => c.id !== chatId))
    if (activeChatId === chatId) startNewChat()
  }, [activeChatId, startNewChat])

  // ── Messaging ─────────────────────────────────────────────────────────────

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || isStreaming) return

    const userMsg = {
      id: Date.now(),
      content: text,
      role: 'user',
      createdAt: new Date().toISOString(),
      isFromDocument: false,
    }
    setMessages((prev) => [...prev, userMsg])
    setIsStreaming(true)
    setStreamingContent('')
    setError(null)

    // Placeholder for the assistant bubble
    const placeholderId = Date.now() + 1
    setMessages((prev) => [
      ...prev,
      { id: placeholderId, content: '', role: 'assistant', createdAt: new Date().toISOString(), isFromDocument: false, isStreaming: true },
    ])

    const controller = new AbortController()
    abortRef.current = controller

    try {
      let accumulated = ''

      const newChatId = await chatApi.streamAsk(
        text,
        activeChatId,
        USER_ID,
        (token) => {
          accumulated += token
          setStreamingContent(accumulated)
          setMessages((prev) =>
            prev.map((m) =>
              m.id === placeholderId ? { ...m, content: accumulated } : m
            )
          )
        },
        controller.signal
      )

      // Finalise the message
      setMessages((prev) =>
        prev.map((m) =>
          m.id === placeholderId ? { ...m, content: accumulated, isStreaming: false } : m
        )
      )

      if (newChatId && newChatId !== activeChatId) {
        setActiveChatId(newChatId)
        await loadHistory()
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message)
        setMessages((prev) => prev.filter((m) => m.id !== placeholderId))
      }
    } finally {
      setIsStreaming(false)
      setStreamingContent('')
      abortRef.current = null
    }
  }, [activeChatId, isStreaming, loadHistory])

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  // ── Documents ─────────────────────────────────────────────────────────────

  const loadDocuments = useCallback(async () => {
    try {
      const { data } = await documentApi.list(USER_ID)
      setDocuments(data)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const uploadDocument = useCallback(async (file, onProgress) => {
    try {
      const { data } = await documentApi.upload(file, USER_ID, onProgress)
      await loadDocuments()
      return data
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [loadDocuments])

  const deleteDocument = useCallback(async (docId) => {
    await documentApi.delete(docId, USER_ID)
    setDocuments((prev) => prev.filter((d) => d.id !== docId))
  }, [])

  return (
    <ChatContext.Provider value={{
      chats,
      activeChatId,
      messages,
      isLoading,
      isStreaming,
      documents,
      error,
      streamingContent,
      loadHistory,
      loadChat,
      startNewChat,
      deleteChat,
      sendMessage,
      stopStreaming,
      loadDocuments,
      uploadDocument,
      deleteDocument,
      setError,
    }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error('useChat must be used inside ChatProvider')
  return ctx
}
