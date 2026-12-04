// Eval-over-time line chart. Pure SVG, no recharts dependency.
// Centipawn axis clamped to ±500 (5 pawns); mate scores pinned to the edge.
//
// Theming: all paint comes from CSS custom properties (resolved by the
// browser at paint time), so the chart re-skins itself on theme flips
// with zero JS. White-advantage half shades with --ink-1-c, black half
// with --bg-c; the line + current-move marker use --accent.
//
// Props:
//   history — Array<{score: { type: 'cp'|'mate', value: number } | null, depth }>
//   width   — px, defaults 280
//   height  — px, defaults 80

export default function EvalGraph({ history, width = 280, height = 80 }) {
  const pts = history.map((e, i) => {
    if (!e?.score) return null
    const cp = e.score.type === 'mate'
      ? (e.score.value > 0 ? 500 : -500)
      : Math.max(-500, Math.min(500, e.score.value))
    const x = (i / Math.max(1, history.length - 1)) * width
    const y = height / 2 - (cp / 1000) * height
    return [x, y]
  }).filter(Boolean)
  if (!pts.length) return null
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" aria-label="Evaluation over time" role="img">
      {/* Advantage shading — top half = white (ink), bottom = black (bg) */}
      <rect x={0} y={0} width={width} height={height / 2}
        style={{ fill: 'rgb(var(--ink-1-c) / 0.06)' }} />
      <rect x={0} y={height / 2} width={width} height={height / 2}
        style={{ fill: 'rgb(var(--bg-c) / 0.5)' }} />
      {/* Centre line — above = white advantage, below = black */}
      <line x1={0} y1={height / 2} x2={width} y2={height / 2}
        style={{ stroke: 'rgb(var(--ink-3-c) / 0.6)' }}
        strokeWidth={0.5} strokeDasharray="2 2" />
      <path d={path} style={{ stroke: 'var(--accent)' }} strokeWidth={1.5} fill="none"
        strokeLinejoin="round" strokeLinecap="round" />
      {pts.slice(0, -1).map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={1.3}
          style={{ fill: 'rgb(var(--ink-2-c))' }} />
      ))}
      {/* Current-move marker — accent, ringed so it pops on both halves */}
      {last && (
        <circle cx={last[0]} cy={last[1]} r={2.4}
          style={{ fill: 'var(--accent)', stroke: 'rgb(var(--bg-c))' }} strokeWidth={0.8} />
      )}
    </svg>
  )
}
