// What lives in the tube, all of it lines of light with glass between them. A
// figure is a list of lines in the frame of its lane: x from -1 to 1 across
// the lane, y from its floor into the tube. The same lines fly apart when it
// is hit (shatter.js).
//
//   figure(kind, t, e)   [{ color, points, closed, fill }]
//   place(frame, lines, spin)   the same lines where they are in the picture
//   drawLines(ctx, lines, width)
import { beam } from './tube.js'

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const PINK = '#ff5cc4', GOLD = '#ffbe34', GREEN = '#8dff7a', FUSE = ['#ff4a5e', '#ffe45c', '#62d8ff', '#8dff7a', '#e29bff']
export const HUE = { flipper: PINK, tanker: GOLD, spiker: GREEN, fuseball: '#ff4a5e' }
const tie = (k, y, beat = 1) => [[-1, 0], [1, 0.78 * beat], [0.6, 0.39 * beat], [1, 0], [-1, 0.78 * beat], [-0.6, 0.39 * beat]].map(([px, py]) => [px * k, y + py * k])

export function figure(kind, t, e) {
  if (kind === 'flipper') return [{ color: PINK, points: tie(1, 0.04, 1 + 0.16 * Math.sin(t * 0.3 + e.lane)), closed: true, fill: 0.4 }]
  if (kind === 'tanker') return [{ color: GOLD, points: [[0, 0], [1.02, 0.56], [0, 1.12], [-1.02, 0.56]], closed: true, fill: 0.34 }, { color: '#fff0b8', points: tie(0.5, 0.36), closed: true }]
  if (kind === 'spiker') return [{ color: GREEN, points: many(26, (i) => { const a = i * 0.56 + t * 0.16, r = (i / 25) * 0.74; return [Math.cos(a) * r, 0.62 + Math.sin(a) * r] }) }]
  return FUSE.map((color, k) => { const a = (k / 5) * Math.PI * 2 + t * 0.05; return { color, points: many(5, (i) => { const r = i * 0.24, b = a + Math.sin(t * 0.32 + k * 2 + i * 1.7) * 0.42; return [Math.cos(b) * r, 0.6 + Math.sin(b) * r] }) } })
}
// You: a claw that holds on to both edges of its lane, just outside the rim.
export const CLAW = [[-1, 0.1], [-1.16, -0.42], [-0.42, -0.98], [0.42, -0.98], [1.16, -0.42], [1, 0.1], [0.56, -0.3], [0.2, -0.52], [-0.2, -0.52], [-0.56, -0.3]]

export const place = (f, lines, spin = 0) => {
  const c = Math.cos(spin), s = Math.sin(spin)
  return lines.map((l) => ({ ...l, points: l.points.map(([px, py]) => { const y0 = py - 0.4, x = (px * c - y0 * s) * f.half, y = (px * s + y0 * c + 0.4) * f.half; return [f.x + f.tx * x + f.nx * y, f.y + f.ty * x + f.ny * y] }) }))
}
export const drawLines = (ctx, lines, width) => {
  for (const { color, points, closed, fill } of lines) {
    const path = (g) => { points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); if (closed) g.closePath() }
    if (fill) { const was = ctx.globalAlpha; ctx.globalAlpha = was * fill; ctx.fillStyle = color; ctx.beginPath(); path(ctx); ctx.fill(); ctx.globalAlpha = was }
    beam(ctx, color, width, path)
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = width * 0.42; ctx.stroke()
  }
}
// A flash of lightning, for the zaps on the stage and the ones that are left.
export const BOLT = [[2, -11], [-6.4, 1.6], [-0.8, 1.6], [-2.6, 11], [6.4, -2.6], [0.8, -2.6]]
