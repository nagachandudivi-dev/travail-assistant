import { useCallback, useRef, useState } from 'react'
import { Paperclip, X, FileText, Loader2, CheckCircle, Trash2 } from 'lucide-react'
import { useChat } from '../context/ChatContext'

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]
const ALLOWED_EXT = '.pdf, .docx, .txt'
const MAX_MB = 20

export default function FileUpload() {
  const { documents, uploadDocument, deleteDocument, loadDocuments } = useChat()
  const [isOpen, setIsOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadError, setUploadError] = useState(null)
  const [lastUploaded, setLastUploaded] = useState(null)
  const inputRef = useRef(null)

  const handleFile = useCallback(async (file) => {
    if (!file) return
    setUploadError(null)

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError(`Unsupported file type. Use ${ALLOWED_EXT}`)
      return
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setUploadError(`File exceeds ${MAX_MB} MB limit.`)
      return
    }

    setUploading(true)
    setProgress(0)
    try {
      const result = await uploadDocument(file, (pct) => setProgress(pct))
      setLastUploaded(result.originalFileName)
      setTimeout(() => setLastUploaded(null), 3000)
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
      setProgress(0)
      if (inputRef.current) inputRef.current.value = ''
    }
  }, [uploadDocument])

  const onInputChange = (e) => handleFile(e.target.files?.[0])

  const onDrop = (e) => {
    e.preventDefault()
    handleFile(e.dataTransfer.files?.[0])
  }

  return (
    <div className="relative">
      <button
        onClick={() => { setIsOpen((o) => !o); loadDocuments() }}
        title="Upload document"
        className={`p-2 rounded-lg transition-colors ${
          documents.length > 0
            ? 'text-brand-400 bg-brand-900/20 hover:bg-brand-900/40'
            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700'
        }`}
      >
        <Paperclip size={20} />
        {documents.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-brand-500 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
            {documents.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute bottom-12 left-0 w-80 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl z-50 p-4 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-200">Documents (RAG)</h3>
            <button onClick={() => setIsOpen(false)} className="text-gray-500 hover:text-gray-300">
              <X size={16} />
            </button>
          </div>

          {/* Drop zone */}
          <div
            onDrop={onDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => inputRef.current?.click()}
            className="border-2 border-dashed border-gray-600 hover:border-brand-500 rounded-lg p-4 text-center cursor-pointer transition-colors mb-3"
          >
            {uploading ? (
              <div className="space-y-2">
                <Loader2 size={20} className="mx-auto animate-spin text-brand-400" />
                <p className="text-xs text-gray-400">Uploading… {progress}%</p>
                <div className="w-full bg-gray-700 rounded-full h-1.5">
                  <div className="bg-brand-500 h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : lastUploaded ? (
              <div className="flex items-center justify-center gap-2 text-green-400">
                <CheckCircle size={16} />
                <span className="text-xs">Uploaded: {lastUploaded}</span>
              </div>
            ) : (
              <>
                <Paperclip size={18} className="mx-auto mb-1 text-gray-500" />
                <p className="text-xs text-gray-400">Drop file or click to browse</p>
                <p className="text-xs text-gray-600 mt-1">{ALLOWED_EXT} · max {MAX_MB} MB</p>
              </>
            )}
          </div>

          <input ref={inputRef} type="file" accept={ALLOWED_EXT} onChange={onInputChange} className="hidden" />

          {uploadError && (
            <p className="text-xs text-red-400 mb-2">{uploadError}</p>
          )}

          {/* Document list */}
          {documents.length > 0 ? (
            <ul className="space-y-1 max-h-40 overflow-y-auto">
              {documents.map((doc) => (
                <li key={doc.id} className="flex items-center gap-2 text-xs text-gray-300 bg-gray-700/50 rounded-lg px-2 py-1.5">
                  <FileText size={12} className="flex-shrink-0 text-brand-400" />
                  <span className="flex-1 truncate">{doc.originalFileName}</span>
                  <button
                    onClick={() => deleteDocument(doc.id)}
                    className="text-gray-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gray-600 text-center">No documents uploaded yet</p>
          )}
        </div>
      )}
    </div>
  )
}
