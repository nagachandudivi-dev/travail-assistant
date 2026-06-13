import { useEffect, useState } from 'react'
import { Plus, Trash2, MessageSquare, Plane, ChevronLeft, ChevronRight, Menu } from 'lucide-react'
import { useChat } from '../context/ChatContext'

export default function Sidebar() {
  const { chats, activeChatId, loadHistory, loadChat, startNewChat, deleteChat } = useChat()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => { loadHistory() }, [loadHistory])

  const formatDate = (iso) => {
    const d = new Date(iso)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }

  const inner = (
    <div className={`flex flex-col h-full bg-gray-900 border-r border-gray-800 transition-all duration-200 ${collapsed ? 'w-16' : 'w-64'}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-4 border-b border-gray-800">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <Plane size={18} className="text-brand-500" />
            <span className="font-semibold text-gray-100 text-sm">Travail</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-colors"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* New Chat */}
      <div className="px-2 py-3">
        <button
          onClick={startNewChat}
          className={`flex items-center gap-2 w-full rounded-xl px-3 py-2.5 text-sm font-medium bg-brand-600 hover:bg-brand-500 text-white transition-colors ${collapsed ? 'justify-center' : ''}`}
        >
          <Plus size={16} />
          {!collapsed && 'New Chat'}
        </button>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto px-2 space-y-0.5">
        {!collapsed && chats.length > 0 && (
          <p className="text-xs text-gray-600 px-2 py-1 uppercase tracking-wider">Recent</p>
        )}

        {chats.map((chat) => (
          <div
            key={chat.id}
            className={`group flex items-center gap-2 rounded-xl px-2 py-2 cursor-pointer transition-colors ${
              activeChatId === chat.id
                ? 'bg-gray-700 text-gray-100'
                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
            }`}
            onClick={() => loadChat(chat.id)}
          >
            <MessageSquare size={14} className="flex-shrink-0" />

            {!collapsed && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate leading-snug">{chat.title}</p>
                  <p className="text-xs text-gray-600 truncate">{formatDate(chat.updatedAt)}</p>
                </div>

                <button
                  onClick={(e) => { e.stopPropagation(); deleteChat(chat.id) }}
                  className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </div>
        ))}

        {!collapsed && chats.length === 0 && (
          <p className="text-xs text-gray-700 text-center py-6">No chats yet</p>
        )}
      </div>

      {/* Footer */}
      {!collapsed && (
        <div className="px-3 py-3 border-t border-gray-800">
          <p className="text-xs text-gray-700 text-center">Powered by OpenAI GPT-4o mini</p>
        </div>
      )}
    </div>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-3 left-3 z-50 p-2 bg-gray-800 rounded-lg text-gray-400 hover:text-gray-200"
      >
        <Menu size={18} />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="flex-shrink-0">{inner}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-shrink-0">{inner}</div>
    </>
  )
}
