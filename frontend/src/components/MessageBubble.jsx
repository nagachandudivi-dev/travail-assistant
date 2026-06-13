import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { FileText } from 'lucide-react'
import TypingIndicator from './TypingIndicator'

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user'
  const isEmpty = !message.content && message.isStreaming

  return (
    <div className={`flex gap-3 animate-slide-up ${isUser ? 'justify-end' : 'justify-start'}`}>
      {/* Avatar */}
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-blue-600 flex items-center justify-center text-white text-sm font-bold select-none">
          T
        </div>
      )}

      {/* Bubble */}
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'bg-brand-600 text-white rounded-br-sm'
            : 'bg-gray-700 text-gray-100 rounded-bl-sm'
        }`}
      >
        {isEmpty ? (
          <TypingIndicator />
        ) : isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          <div className="prose prose-invert prose-sm max-w-none break-words">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {/* Document badge */}
        {message.isFromDocument && !isUser && (
          <div className="flex items-center gap-1 mt-2 text-xs text-brand-400 border-t border-gray-600 pt-2">
            <FileText size={12} />
            <span>Answer from uploaded documents</span>
          </div>
        )}
      </div>

      {/* User avatar */}
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-gray-300 text-sm font-bold select-none">
          U
        </div>
      )}
    </div>
  )
}
