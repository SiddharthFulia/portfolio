// The name of the opening on the board, above the move list. Opens to show the
// line as the book has it. The name stays when the game leaves the book.
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

// Numbered SAN pairs as one string: 1. e4 e5 2. Nf3
export function renderPairs(moves) {
  if (!Array.isArray(moves)) return ''
  const out = []
  for (let i = 0; i < moves.length; i += 2) out.push(`${i / 2 + 1}. ${moves.slice(i, i + 2).join(' ')}`)
  return out.join(' ')
}

export default function OpeningHeading({ info, expanded, onToggle, detail }) {
  const [copied, setCopied] = useState(false)
  const line = detail ? detail.pgn || renderPairs(detail.moves) : ''
  const copy = async () => {
    try { await navigator.clipboard.writeText(line); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* not allowed */ }
  }
  return (
    <div className="mx-3 mb-2 shrink-0">
      <button type="button" onClick={onToggle} aria-expanded={expanded} title={info.name}
        className="flex min-h-[36px] w-full items-center gap-2 rounded-lg bg-surface-2/60 px-2.5 text-left transition-colors hover:bg-surface-2 [@media(pointer:coarse)]:min-h-[44px]">
        <span className="font-mono text-[12px] font-semibold text-accent">{info.eco}</span>
        <span key={info.name} className="gb-rise min-w-0 flex-1 truncate text-[13px] font-semibold text-ink-1">{info.name}</span>
        {info.outOfBook && <span className="shrink-0 text-[11.5px] text-ink-2">left the book</span>}
        <ChevronDown size={14} aria-hidden className={`shrink-0 text-ink-2 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
      </button>
      {expanded && (
        <div className="gb-rise px-2.5 pt-2 text-[12.5px] leading-relaxed text-ink-1">
          {detail ? line || 'No moves on record' : 'Loading the line'}
          {line && <button type="button" onClick={copy} className="ml-2 font-semibold text-accent hover:underline">{copied ? 'Copied' : 'Copy'}</button>}
        </div>
      )}
    </div>
  )
}
