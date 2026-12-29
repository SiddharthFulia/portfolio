// Arrows for the engine's candidate moves. They draw themselves once: the
// shaft stretches from the start square while the head rides its tip (see
// .gb-arrows in chess-theme.css). Rank decides colour AND width, so the best
// move reads without telling colours apart.
const LOOK = [
  { color: '#10b981', width: 0.2, opacity: 0.9 },
  { color: '#3b82f6', width: 0.14, opacity: 0.75 },
  { color: '#8b5cf6', width: 0.1, opacity: 0.7 },
]

export default function BoardArrows({ moves, orientation }) {
  if (!moves?.length) return null
  const at = (key) => {
    const x = key.charCodeAt(0) - 97
    const y = key.charCodeAt(1) - 49
    return orientation === 'white' ? [x + 0.5, 7.5 - y] : [7.5 - x, y + 0.5]
  }
  return (
    <svg className="gb-arrows" viewBox="0 0 8 8" aria-hidden>
      {/* Weakest first, so the best move lies on top. */}
      {moves.slice(0, 3).map((uci, i) => {
        const [x1, y1] = at(uci.slice(0, 2))
        const [x2, y2] = at(uci.slice(2, 4))
        const { color, width, opacity } = LOOK[i]
        const headLen = width * 2.4
        const len = Math.hypot(x2 - x1, y2 - y1) - 0.28 - headLen
        return (
          <g key={`${uci}-${i}-${orientation}`} data-rank={i} opacity={opacity} fill={color}
            transform={`translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`}>
            <rect className="shaft" x="0" y={-width / 2} width={len + 0.02} height={width} rx={width / 4} />
            <g transform={`translate(${len} 0)`}>
              <path className="head" style={{ '--len': `${-len}px` }} d={`M0 ${-width * 1.35} L${headLen} 0 L0 ${width * 1.35} Z`} />
            </g>
          </g>
        )
      }).reverse()}
    </svg>
  )
}
