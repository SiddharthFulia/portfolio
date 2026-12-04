// Move list — paired white/black moves with piece glyphs + eval.
//
// SAN like 'Nf3' becomes '♘f3' (piece symbol + destination). Pawn moves
// stay as-is (no piece letter to swap). Captures keep the 'x'. Castles
// stay as O-O / O-O-O.
//
// Presentation: two-column SAN grid with move numbers; the CURRENT move
// (last ply) is highlighted in accent and kept in view via a gentle
// auto-scroll (instant under prefers-reduced-motion). The scroll
// container is an existing functional scroller — it stays.
//
// Props:
//   history     — string[] of SAN (chess.js .history() output)
//   evalHistory — Array<{score, depth}> aligned by index with history

import { useEffect, useRef } from 'react'

const PIECE_GLYPH = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }

const fmtScore = (s) => {
  if (!s) return ''
  if (s.type === 'mate') return `M${Math.abs(s.value)}${s.value > 0 ? '' : '⁻'}`
  return `${s.value >= 0 ? '+' : ''}${(s.value / 100).toFixed(2)}`
}

// 'Nf3' → '♘f3'; 'e4' → 'e4'; 'Bxe5' → '♗xe5'; 'O-O' → 'O-O'.
function withGlyph(san) {
  if (!san) return ''
  const first = san[0]
  if (PIECE_GLYPH[first]) return `${PIECE_GLYPH[first]}${san.slice(1)}`
  return san
}

export default function MoveList({ history, evalHistory = [] }) {
  const scrollRef = useRef(null)
  // Keep the latest ply visible as the game grows. Smooth normally,
  // instant for reduced-motion users.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    let reduce = false
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch {}
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })
  }, [history.length])

  if (history.length === 0) {
    return <p className="text-ink-3 text-center py-4 text-xs">No moves yet</p>
  }
  // Build paired rows: { n, white: {san, evalStr}, black?: {san, evalStr} }
  const rows = []
  for (let i = 0; i < history.length; i += 2) {
    rows.push({
      n: Math.floor(i / 2) + 1,
      white: { san: history[i], evalStr: fmtScore(evalHistory[i]?.score), ply: i },
      black: history[i + 1]
        ? { san: history[i + 1], evalStr: fmtScore(evalHistory[i + 1]?.score), ply: i + 1 }
        : null,
    })
  }
  const currentPly = history.length - 1
  return (
    <div ref={scrollRef} data-lenis-prevent className="max-h-72 overflow-y-auto text-xs show-scrollbar pr-1">
      <ol className="grid grid-cols-[2rem_1fr_1fr] gap-x-1 gap-y-px">
        {rows.map(r => (
          <Row key={r.n} row={r} currentPly={currentPly} />
        ))}
      </ol>
    </div>
  )
}

function Row({ row, currentPly }) {
  return (
    <>
      <span className="text-ink-3 font-mono py-0.5 pl-1 tabular-nums">{row.n}.</span>
      <Cell move={row.white} side="white" isCurrent={row.white.ply === currentPly} />
      {row.black
        ? <Cell move={row.black} side="black" isCurrent={row.black.ply === currentPly} />
        : <span />}
    </>
  )
}

function Cell({ move, side, isCurrent }) {
  // White moves read in primary ink, black in secondary — who-moved at a
  // glance. The current ply carries the accent chip.
  const colour = side === 'white' ? 'text-ink-1' : 'text-ink-2'
  return (
    <span
      aria-current={isCurrent ? 'step' : undefined}
      className={`font-semibold rounded px-1 py-0.5 transition-colors ${
        isCurrent
          ? 'bg-accent/15 text-accent'
          : `${colour} hover:bg-surface-2/70`
      }`}
    >
      <span className="text-base mr-0.5">{withGlyph(move.san)}</span>
      {move.evalStr && (
        <span className={`text-[10px] ml-1 font-mono ${isCurrent ? 'text-accent/80' : 'text-ink-3'}`}>
          {move.evalStr}
        </span>
      )}
    </span>
  )
}
