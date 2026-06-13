import { useEffect, useRef } from 'react'
import { Plane } from 'lucide-react'
import { useChat } from '../context/ChatContext'
import MessageBubble from './MessageBubble'
import MessageInput from './MessageInput'
import TypingIndicator from './TypingIndicator'

const SUGGESTIONS = [
  '✈️  Best destinations for a solo trip in Europe',
  '🏖️  Beach vacation ideas under $1000',
  '🗺️  Plan a 2-week Japan itinerary',
  '🎒  Essential packing tips for backpackers',
]

export default function ChatWindow() {
  const { messages, isStreaming, isLoading, error, sendMessage } = useChat()
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isStreaming])

  const isEmpty = messages.length === 0 && !isLoading

  return (
    <div className="flex flex-col flex-1 h-screen overflow-hidden">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        {isEmpty ? (
          <div className="flex flex-col items-center justify-center h-full px-4 gap-8 animate-fade-in">
            <div className="text-center">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-brand-500 to-blue-600 mx-auto mb-4 shadow-lg">
                <Plane size={28} className="text-white" />
              </div>
              <h1 className="text-2xl font-semibold text-gray-100 mb-1">Where to next?</h1>
              <p className="text-gray-500 text-sm">Your AI-powered travel companion</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s.replace(/^[^\s]+\s+/, ''))}
                  className="text-left text-sm text-gray-300 bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-brand-500 rounded-xl px-4 py-3 transition-all"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <TypingIndicator />
              </div>
            ) : (
              messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
            )}
          </div>
        )}

        {error && (
          <div className="max-w-3xl mx-auto px-4 pb-2">
            <div className="bg-red-900/30 border border-red-700 text-red-300 text-sm rounded-xl px-4 py-2">
              {error}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <MessageInput />
    </div>
  )
}
