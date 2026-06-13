import { useCallback, useEffect, useRef, useState } from 'react'
import { Send, Square } from 'lucide-react'
import { useChat } from '../context/ChatContext'
import VoiceRecorder from './VoiceRecorder'
import FileUpload from './FileUpload'

export default function MessageInput() {
  const { sendMessage, isStreaming, stopStreaming } = useChat()
  const [text, setText] = useState('')
  const textareaRef = useRef(null)

  // Auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [text])

  const handleSubmit = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || isStreaming) return
    setText('')
    sendMessage(trimmed)
  }, [text, isStreaming, sendMessage])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleTranscription = (transcribed) => {
    setText((prev) => (prev ? `${prev} ${transcribed}` : transcribed))
    textareaRef.current?.focus()
  }

  return (
    <div className="border-t border-gray-700 bg-gray-800 px-4 py-3">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-end gap-2 bg-gray-700 rounded-2xl px-3 py-2 border border-gray-600 focus-within:border-brand-500 transition-colors">
          {/* Left actions */}
          <div className="flex items-center gap-1 pb-1">
            <FileUpload />
            <VoiceRecorder onTranscription={handleTranscription} disabled={isStreaming} />
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            rows={1}
            placeholder="Ask me anything about travel…"
            className="flex-1 bg-transparent text-gray-100 placeholder-gray-500 resize-none outline-none text-sm leading-relaxed py-1 max-h-[200px] disabled:opacity-60"
          />

          {/* Send / Stop */}
          {isStreaming ? (
            <button
              onClick={stopStreaming}
              title="Stop generating"
              className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white transition-colors mb-0.5"
            >
              <Square size={16} />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!text.trim()}
              title="Send message"
              className="p-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed mb-0.5"
            >
              <Send size={16} />
            </button>
          )}
        </div>

        <p className="text-center text-xs text-gray-600 mt-2">
          Travail can make mistakes. Verify important travel information independently.
        </p>
      </div>
    </div>
  )
}
