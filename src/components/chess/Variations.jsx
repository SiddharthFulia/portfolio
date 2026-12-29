// Top-N candidate moves from /api/chess/analyze.
// The engine returns PV as UCI strings ("e2e4"). We convert each PV to SAN
// via a sandbox chess.js instance so the user sees "♕d3" instead of
// "d1d3" — much more readable.
//
// Props:
//   variations — Array<{rank, score, depth, pv: string[] (UCI)}>
//   chess      — chess.js Chess instance for the CURRENT root position
//                (used as the base for converting PV UCI → SAN)

import { Chess } from 'chess.js'
import { buildVariantGame } from '../../lib/variantGame'
import { fmtScore } from './EvalBar'

// Piece glyph by SAN. SAN starts with K/Q/R/B/N for non-pawn moves; pawn
// moves have no piece letter. We use white-piece unicode regardless of
// side — the SAN itself encodes "who moves" via turn order.
const PIECE_GLYPH = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' }

// Convert UCI move list → array of SAN with piece glyph prefixes. Plays
// each UCI through a fresh chess.js instance seeded from the current FEN
// so promotions / captures / castles all render correctly. Variant games
// (which carry a `mode`) replay on their own rules engine — chess.js can't
// parse a 960 castling field.
function uciPVToSAN(chess, uciList) {
  const rootFen = chess.fen()
  const sandbox = chess.mode ? buildVariantGame(chess.mode, rootFen) : new Chess(rootFen)
  if (!sandbox) return []
  const out = []
  for (const uci of uciList) {
    try {
      const move = sandbox.move({
        from: uci.slice(0, 2),
        to:   uci.slice(2, 4),
        promotion: uci.length === 5 ? uci[4] : undefined,
      })
      if (!move) break
      // Augment SAN with a leading piece glyph for non-pawn moves.
      const lead = PIECE_GLYPH[move.san[0]] || ''
      const sanRest = lead ? move.san.slice(1) : move.san
      out.push({ san: move.san, display: `${lead}${sanRest}`, color: move.color })
    } catch { break }
  }
  return out
}

const DOTS = ['#10b981', '#3b82f6', '#8b5cf6']   // same order and colours as the arrows

export default function Variations({ variations, chess }) {
  if (!variations || variations.length === 0) return null
  return (
    <ol className="space-y-px" aria-label="Best moves">
      {variations.map((v, i) => {
        const line = chess ? uciPVToSAN(chess, v.pv) : []
        return (
          <li key={v.rank} className="flex min-h-[30px] items-center gap-2 rounded-md px-1.5 text-[13px] odd:bg-surface-2/50">
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DOTS[i] || 'rgb(var(--ink-3-c))' }} />
            <span className="w-11 shrink-0 font-mono text-[12px] font-semibold tabular-nums text-ink-1">{fmtScore(v.score) || '–'}</span>
            <span key={line[0]?.display} className="gb-rise shrink-0 font-semibold text-ink-1">{line[0]?.display || v.pv[0]}</span>
            <span className="min-w-0 truncate text-[12px] text-ink-2">{line.slice(1, 6).map(m => m.display).join(' ')}</span>
          </li>
        )
      })}
    </ol>
  )
}
