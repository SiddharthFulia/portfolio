// A game as a small flat drawing: files across, time upwards, one line per
// piece, a dot where it was taken. The little sister of the 3D shape; draws
// itself once. Its colours are the --t-… variables in chess-theme.css.
//
//   game — { mode, startFen, moves: uci[] }
//   rest — how many half-moves of room to leave above a game that is still
//          going; the pieces on the board reach into it as faint lines
import { useMemo } from 'react'
import { followPieces, positionsOf } from '../../lib/chessTrack'

const x = (key) => key.charCodeAt(0) - 96.5 + (key.charCodeAt(1) - 52.5) * 0.05
const HEIGHT = 6
const tone = (p) => `var(--t-${p.color}${p.role === 'queen' || p.role === 'king' ? '-royal' : ''})`

export default function ShapeGlyph({ game, rest = 0, className = '' }) {
  const { lines, dots, ahead, now } = useMemo(() => {
    const positions = positionsOf(game)
    const plies = Math.max(1, positions.length - 1)
    const y = (ply) => HEIGHT - (ply / (plies + rest)) * HEIGHT
    const pieces = followPieces(positions)
    const lines = pieces.map(p => {
      let from = x(p.stops[0].key)
      let d = `M${from.toFixed(2)} ${y(p.stops[0].ply).toFixed(2)}`
      for (const s of p.stops.slice(1)) {
        const [a, b, to] = [y(s.ply - 1), y(s.ply), x(s.key)]
        const mid = ((a + b) / 2).toFixed(2)
        d += `L${from.toFixed(2)} ${a.toFixed(2)}C${from.toFixed(2)} ${mid} ${to.toFixed(2)} ${mid} ${to.toFixed(2)} ${b.toFixed(2)}`
        from = to
      }
      d += `L${from.toFixed(2)} ${y(p.died ?? plies).toFixed(2)}`
      return { d, id: p.id, still: p.stops.length === 1, stroke: tone(p), royal: p.role === 'queen' || p.role === 'king' }
    })
    const end = (p) => x(p.stops.at(-1).key).toFixed(2)
    return {
      lines: lines.sort((a, b) => b.still - a.still),
      dots: pieces.filter(p => p.died != null).map(p => ({ id: p.id, d: `M${end(p)} ${y(p.died).toFixed(2)}h0.001`, stroke: tone(p) })),
      ahead: rest ? pieces.filter(p => p.died == null).map(p => `M${end(p)} ${y(plies).toFixed(2)}V0`).join('') : '',
      now: y(plies).toFixed(2),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.mode, game.startFen, game.moves.length, game.moves.at(-1), rest])
  const line = { fill: 'none', vectorEffect: 'non-scaling-stroke' }
  return (
    <svg viewBox={`0 -0.3 8 ${HEIGHT + 0.5}`} preserveAspectRatio="none" aria-hidden className={`gb-glyph ${className}`}>
      {rest > 0 && <path d={ahead} {...line} strokeWidth={1} strokeDasharray="2 4" style={{ stroke: 'var(--t-ahead)' }} />}
      {lines.map(l => (
        <path key={l.id} d={l.d} {...line} strokeWidth={l.still ? 1 : l.royal ? 2.4 : 1.6} style={{ stroke: l.still ? 'var(--t-idle)' : l.stroke }} />
      ))}
      <path d={`M0 ${now}H8`} {...line} strokeWidth={1} style={{ stroke: 'var(--t-now)' }} />
      {dots.map(p => (
        <g key={p.id} strokeLinecap="round" style={{ stroke: p.stroke }}>
          <path d={p.d} {...line} strokeWidth={11} opacity={0.22} />
          <path d={p.d} {...line} strokeWidth={4.5} />
        </g>
      ))}
    </svg>
  )
}
