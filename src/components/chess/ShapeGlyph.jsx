// A game as a small flat drawing: files across, time upwards, one line per
// piece. The little sister of the 3D shape; draws itself once.
import { useMemo } from 'react'
import { followPieces, positionsOf } from '../../lib/chessTrack'

const x = (key) => key.charCodeAt(0) - 96.5 + (key.charCodeAt(1) - 52.5) * 0.05

// `span` is the number of half-moves the height stands for at least: a game
// that is still going starts low and grows.
export default function ShapeGlyph({ game, span = 1, className = '' }) {
  const { lines, height } = useMemo(() => {
    const positions = positionsOf(game)
    const plies = Math.max(1, positions.length - 1)
    const h = 6
    const y = (ply) => h - (ply / Math.max(plies, span)) * h
    const out = followPieces(positions).map(p => {
      let d = `M${x(p.stops[0].key).toFixed(2)} ${y(p.stops[0].ply).toFixed(2)}`
      let from = x(p.stops[0].key)
      for (const s of p.stops.slice(1)) {
        const [a, b, to] = [y(s.ply - 1), y(s.ply), x(s.key)]
        d += `L${from.toFixed(2)} ${a.toFixed(2)}C${from.toFixed(2)} ${((a + b) / 2).toFixed(2)} ${to.toFixed(2)} ${((a + b) / 2).toFixed(2)} ${to.toFixed(2)} ${b.toFixed(2)}`
        from = to
      }
      d += `L${from.toFixed(2)} ${y(p.died ?? plies).toFixed(2)}`
      return { d, id: p.id, still: p.stops.length === 1, color: p.color, role: p.role, dot: p.died != null && [from, y(p.died)] }
    })
    return { lines: out.sort((a, b) => b.still - a.still), height: h }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.mode, game.startFen, game.moves.length, game.moves.at(-1), span])
  return (
    <svg viewBox={`0 -0.3 8 ${height + 0.5}`} preserveAspectRatio="none" aria-hidden className={`gb-glyph ${className}`}>
      {lines.map(l => (
        <path key={l.id} d={l.d} fill="none" vectorEffect="non-scaling-stroke"
          stroke={l.still ? 'rgb(255 255 255 / 0.13)' : l.color === 'white' ? (l.role === 'queen' || l.role === 'king' ? '#ffb52e' : '#f3ddac') : (l.role === 'queen' || l.role === 'king' ? '#f0528f' : '#9284fa')}
          strokeWidth={l.still ? 1 : l.role === 'queen' || l.role === 'king' ? 2.4 : 1.6} />
      ))}
    </svg>
  )
}
