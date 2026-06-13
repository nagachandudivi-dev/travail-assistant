import { useCallback, useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Loader2 } from 'lucide-react'
import { voiceApi } from '../services/api'

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition || null

export default function VoiceRecorder({ onTranscription, disabled }) {
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState(null)

  const recorderRef  = useRef(null)
  const chunksRef    = useRef([])
  const recognitionRef = useRef(null)
  const timerRef     = useRef(null)

  useEffect(() => () => {
    clearInterval(timerRef.current)
    recorderRef.current?.state === 'recording' && recorderRef.current.stop()
    recognitionRef.current?.stop()
  }, [])

  const startTimer = () => {
    setSeconds(0)
    timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
  }

  // ── Primary: MediaRecorder → Groq Whisper ─────────────────────────────────

  const startWhisper = useCallback(async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm'

      const recorder = new MediaRecorder(stream, { mimeType })
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunksRef.current, { type: mimeType })
        setIsTranscribing(true)
        try {
          const { data } = await voiceApi.transcribe(blob)
          if (data.success && data.text) onTranscription(data.text)
        } catch {
          // Groq down or quota hit — fall back silently to browser
          startBrowserRecognition()
        } finally {
          setIsTranscribing(false)
        }
      }

      recorder.start(250)
      recorderRef.current = recorder
      setIsRecording(true)
      startTimer()
    } catch {
      setError('Microphone access denied.')
    }
  }, [onTranscription])

  const stopWhisper = useCallback(() => {
    clearInterval(timerRef.current)
    recorderRef.current?.stop()
    setIsRecording(false)
  }, [])

  // ── Fallback: Browser Web Speech API ─────────────────────────────────────

  const startBrowserRecognition = useCallback(() => {
    if (!SpeechRecognition) {
      setError('Voice unavailable. Use Chrome or Edge.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.continuous = false

    recognition.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(' ').trim()
      if (text) onTranscription(text)
    }
    recognition.onerror = () => setError('Speech recognition failed.')
    recognition.onend   = () => { setIsRecording(false); clearInterval(timerRef.current) }

    recognition.start()
    recognitionRef.current = recognition
    setIsRecording(true)
    startTimer()
  }, [onTranscription])

  // ── Toggle ────────────────────────────────────────────────────────────────

  const toggle = () => {
    if (isRecording) {
      clearInterval(timerRef.current)
      if (recorderRef.current?.state === 'recording') {
        recorderRef.current.stop()
      } else {
        recognitionRef.current?.stop()
        setIsRecording(false)
      }
    } else {
      startWhisper()
    }
  }

  const fmt = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  if (isTranscribing) {
    return (
      <button disabled className="p-2 rounded-lg text-brand-400 cursor-not-allowed" title="Transcribing with Groq Whisper…">
        <Loader2 size={20} className="animate-spin" />
      </button>
    )
  }

  return (
    <div className="relative flex items-center">
      <button
        onClick={toggle}
        disabled={disabled}
        title={isRecording ? 'Stop recording' : 'Voice input (Groq Whisper)'}
        className={`p-2 rounded-lg transition-colors ${
          isRecording
            ? 'text-red-400 bg-red-900/30 hover:bg-red-900/50 animate-pulse'
            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
        } disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
      </button>

      {isRecording && (
        <span className="ml-1 text-xs text-red-400 font-mono">{fmt(seconds)}</span>
      )}

      {error && (
        <span className="absolute -top-10 left-0 text-xs text-yellow-400 bg-gray-800 border border-gray-700 px-2 py-1 rounded whitespace-nowrap z-10">
          {error}
        </span>
      )}
    </div>
  )
}
