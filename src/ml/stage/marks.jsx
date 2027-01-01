// The shapes that go with the tones, so that nothing is told by colour alone. One drawing for the canvas and for the legend.
import { TONES, toneOf } from './theme.js'

const f = (v) => v.toFixed(3)
const ring = (n, r, turn = -Math.PI / 2, inner = 0) => Array.from({ length: inner ? n * 2 : n }, (_, i) => {
  const a = turn + (i * 2 * Math.PI) / (inner ? n * 2 : n), q = inner && i % 2 ? inner : r
  return `${f(Math.cos(a) * q)} ${f(Math.sin(a) * q)}`
})
const poly = (pts) => `M${pts.join('L')}Z`
const w = 0.36, l = 1.12
const cross = [[-w, -l], [w, -l], [w, -w], [l, -w], [l, w], [w, w], [w, l], [-w, l], [-w, w], [-l, w], [-l, -w], [-w, -w]]
// All about as heavy as a circle of radius 1.
export const SHAPES = [
  'M1 0A1 1 0 1 1 -1 0A1 1 0 1 1 1 0Z',
  poly(ring(3, 1.35)),
  poly(ring(4, 1.25, Math.PI / 4)),
  poly(ring(4, 1.3)),
  poly(cross.map(([x, y]) => `${x} ${y}`)),
  poly(ring(3, 1.35, Math.PI / 2)),
  poly(cross.map(([x, y]) => `${f((x - y) * Math.SQRT1_2)} ${f((x + y) * Math.SQRT1_2)}`)),
  poly(ring(5, 1.4, -Math.PI / 2, 0.66)),
]
/** The shape of thing number i: from the ninth on another one than the first with this colour. */
export const shapeOf = (i) => (i < 0 ? 0 : (i + 3 * Math.floor(i / 8)) % 8)
export const shapeOfTone = (tone) => Math.max(0, TONES.indexOf(tone))

/**
 * A ready picture of a mark for the canvas: { img, half }, drawn with drawImage(img, x − half, y − half, 2·half, 2·half).
 * The thin ring in the colour of the ground keeps neighbours apart.
 */
export function markFor(theme, { color, shape = 0, r, dpr, hollow = false, rim = 1.25 }) {
  const key = `${color}|${shape}|${Math.round(r * 8)}|${dpr}|${hollow}|${rim}`
  let m = theme.marks.get(key)
  if (m) return m
  if (theme.marks.size > 600) theme.marks.clear()
  const half = Math.ceil(r * 1.45 + rim + 1), img = document.createElement('canvas'), g = img.getContext('2d'), path = new Path2D(SHAPES[shape])
  img.width = img.height = Math.ceil(half * 2 * dpr)
  g.setTransform(dpr * r, 0, 0, dpr * r, img.width / 2, img.height / 2)
  g.lineJoin = 'round'
  if (rim) { g.strokeStyle = theme.css('ground'); g.lineWidth = (rim * 2) / r; g.stroke(path) }
  if (hollow) { g.strokeStyle = theme.css(color); g.lineWidth = 1.6 / r; g.fillStyle = theme.css('ground'); g.fill(path); g.stroke(path) } else { g.fillStyle = theme.css(color); g.fill(path) }
  theme.marks.set(key, m = { img, half: img.width / dpr / 2 })
  return m
}

/** The mark of a tone or of thing number i beside words. */
export function Mark({ tone, i, line = false, dash = false, size = 12, className = '' }) {
  const t = tone ?? toneOf(i), shape = i === undefined ? shapeOfTone(t) : shapeOf(i), known = TONES.includes(t)
  return (
    <svg className={`mls-mark ${className}`} width={line ? 20 : size} height={size} viewBox={line ? '-10 -6 20 12' : '-1.6 -1.6 3.2 3.2'} aria-hidden="true" style={{ color: `var(--ml-${t})` }}>
      {line ? <path d="M-9 0H9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={dash ? '4 4' : undefined} /> : <path d={SHAPES[known ? shape : 0]} fill="currentColor" />}
    </svg>
  )
}
