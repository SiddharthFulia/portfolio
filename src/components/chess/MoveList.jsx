// Move list — paired white/black moves with piece glyphs + eval.
//
// SAN like 'Nf3' becomes '♘f3' (piece symbol + destination). Pawn moves
// stay as-is (no piece letter to swap). Captures keep the 'x'. Castles
// stay as O-O / O-O-O.
//
// Every move is a button: pressing it shows the position after that move.
// The move on the board is highlighted and kept in view.
//
// Props:
//   history     — string[] of SAN (chess.js .history() output)
//   evalHistory — Array<{score, depth}> aligned by index with history
//   ply         — how many moves are on the board (history.length = now)
//   onPly       — (ply) => void

import { useEffect, useRef } from 'react'
import { fmtScore } from './EvalBar'

const PIECE_GLYPH = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }

// Left and right walk through the game from anywhere on the page, except where
// those keys already mean something: fields, sliders, choices, the board.
// (The board stops the event itself when it uses it.)
const KEYS_TAKEN = 'input, textarea, select, [role=slider], [role=radiogroup], [role=dialog], [contenteditable]'
export const walks = (e) => !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.(KEYS_TAKEN)

// 'Nf3' → '♘f3'; 'e4' → 'e4'; 'Bxe5' → '♗xe5'; 'O-O' → 'O-O'.
export function withGlyph(san) {
  if (!san) return ''
  const first = san[0]
  if (PIECE_GLYPH[first]) return `${PIECE_GLYPH[first]}${san.slice(1)}`
  return san
}

export default function MoveList({ history, evalHistory = [], ply = history.length, onPly, empty = 'No moves yet' }) {
  const scrollRef = useRef(null)
  // Keep the shown move visible. Scrolls the list only, never the page.
  useEffect(() => {
    const box = scrollRef.current
    const cell = box?.querySelector('[aria-current]')
    if (!cell) return
    const top = cell.offsetTop - box.offsetTop
    if (top < box.scrollTop + 8 || top + cell.offsetHeight > box.scrollTop + box.clientHeight - 8) {
      box.scrollTop = top - box.clientHeight / 2
    }
  }, [ply, history.length])

  if (history.length === 0) {
    return <p className="flex h-full items-center justify-center px-4 py-6 text-center text-[13px] text-ink-2">{empty}</p>
  }
  const rows = []
  for (let i = 0; i < history.length; i += 2) rows.push(i)
  return (
    <div ref={scrollRef} data-lenis-prevent className="h-full overflow-y-auto overscroll-contain show-scrollbar pr-1">
      <ol className="grid grid-cols-[2.1rem_1fr_1fr] gap-x-1 text-[13px]">
        {rows.map(i => (
          <li key={i} className="contents">
            <span className="flex items-center pl-1.5 font-mono text-[12px] tabular-nums text-ink-3">{i / 2 + 1}.</span>
            {[i, i + 1].map(n => (history[n]
              ? <Cell key={n} san={history[n]} score={evalHistory[n]?.score} current={n + 1 === ply} later={n + 1 > ply} onClick={() => onPly?.(n + 1)} />
              : <span key={n} />))}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Cell({ san, score, current, later, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={current ? 'step' : undefined}
      className={`flex min-h-[28px] items-baseline gap-1 rounded-md px-1.5 py-1 text-left font-semibold leading-tight transition-colors [@media(pointer:coarse)]:min-h-[40px] [@media(pointer:coarse)]:items-center ${
        current ? 'bg-accent/15 text-accent' : `${later ? 'text-ink-3' : 'text-ink-1'} hover:bg-surface-2`
      }`}
    >
      <span>{withGlyph(san)}</span>
      {score && <span className={`font-mono text-[10.5px] font-normal tabular-nums ${current ? 'text-accent' : 'text-ink-2'}`}>{fmtScore(score)}</span>}
    </button>
  )
}
