import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plane, MessageSquare, FileText, Mic, Zap } from 'lucide-react'

const FEATURES = [
  {
    icon: <MessageSquare size={22} className="text-brand-400" />,
    title: 'Intelligent Chat',
    desc: 'Ask any travel question — destinations, itineraries, visa requirements, packing lists, and more.',
  },
  {
    icon: <FileText size={22} className="text-brand-400" />,
    title: 'Document Q&A (RAG)',
    desc: 'Upload your PDFs, guides, or itineraries. Travail reads them and answers from your documents.',
  },
  {
    icon: <Mic size={22} className="text-brand-400" />,
    title: 'Voice Input',
    desc: 'Speak your question — powered by OpenAI Whisper transcription.',
  },
  {
    icon: <Zap size={22} className="text-brand-400" />,
    title: 'Streaming Responses',
    desc: 'Answers appear word-by-word, just like ChatGPT — no waiting for full completion.',
  },
]

export default function HomePage() {
  const navigate = useNavigate()

  // Redirect to chat after a short splash
  useEffect(() => {
    const t = setTimeout(() => navigate('/chat'), 100)
    return () => clearTimeout(t)
  }, [navigate])

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center px-4 animate-fade-in">
      {/* Logo */}
      <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-blue-600 mb-6 shadow-xl">
        <Plane size={36} className="text-white" />
      </div>

      <h1 className="text-4xl font-bold text-white mb-2">Travail</h1>
      <p className="text-gray-400 mb-12 text-lg">Your AI-powered travel companion</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl w-full mb-12">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-gray-800 border border-gray-700 rounded-xl p-4 flex gap-3">
            <div className="mt-0.5 flex-shrink-0">{f.icon}</div>
            <div>
              <h3 className="text-sm font-semibold text-gray-100 mb-1">{f.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate('/chat')}
        className="bg-brand-600 hover:bg-brand-500 text-white font-semibold px-8 py-3 rounded-xl transition-colors shadow-lg"
      >
        Start Planning →
      </button>
    </div>
  )
}
