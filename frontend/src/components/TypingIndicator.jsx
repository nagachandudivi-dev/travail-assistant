export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-gray-400"
          style={{ animation: `pulseDot 1.4s ${i * 0.2}s infinite ease-in-out both` }}
        />
      ))}
    </div>
  )
}
