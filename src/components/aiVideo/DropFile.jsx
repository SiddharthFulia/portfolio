// A large button that takes a file: click to choose one, or drop it there.
import { useRef, useState } from 'react'
import '../../styles/video-studio.css'

export default function DropFile({ accept, label, onFile, disabled, className = 'vs-drop w-full', children }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  return (
    <>
      <button type="button" disabled={disabled} data-over={over || undefined} className={className}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer?.files?.[0]) }}>
        {children}
      </button>
      {/* emptied after each choice, so the same file can be taken again */}
      <input ref={input} type="file" accept={accept} aria-label={label} className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; onFile(f) }} />
    </>
  )
}
