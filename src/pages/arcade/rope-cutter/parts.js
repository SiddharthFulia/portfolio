// What one plays with in the greenhouse: hooks, twine, the bulb, drops of
// water, soap bubbles and the shears.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { BULB_R, DROP_R } from './rules.js'

const TAU = Math.PI * 2
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }

// A rod of iron from the beam, with a hook at its end.
export function drawHook(ctx, x, y) {
  ctx.lineCap = 'round'
  for (const [c, w, d] of [['rgba(48,80,72,0.25)', 3.4, -5], ['#4b5a55', 3.6, 0], ['#a9bbb3', 1.3, 0.7]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + d, 22); ctx.lineTo(x + d, y - 10); ctx.arc(x + d, y - 4, 6, -Math.PI / 2, Math.PI * 0.75); ctx.stroke() }
}

// Twine twisted of two strands. `line` is a list of points; loose ends fray.
export function drawTwine(ctx, line, looseStart, looseEnd, taut) {
  if (line.length < 2) return
  const path = (dx, dy) => { ctx.beginPath(); ctx.moveTo(line[0][0] + dx, line[0][1] + dy); for (let i = 1; i < line.length - 1; i++) ctx.quadraticCurveTo(line[i][0] + dx, line[i][1] + dy, (line[i][0] + line[i + 1][0]) / 2 + dx, (line[i][1] + line[i + 1][1]) / 2 + dy); const e = line.at(-1); ctx.lineTo(e[0] + dx, e[1] + dy) }
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(46,72,62,0.2)'; ctx.lineWidth = 4; path(-6, 5); ctx.stroke()
  const w = taut ? 4.6 : 5.2
  ctx.strokeStyle = '#5c3d1a'; ctx.lineWidth = w + 1.4; path(0, 0); ctx.stroke()
  ctx.strokeStyle = '#b5813f'; ctx.lineWidth = w; path(0, 0); ctx.stroke()
  ctx.lineCap = 'butt'
  ctx.strokeStyle = '#7d5425'; ctx.lineWidth = w; ctx.setLineDash([1.3, 4.7]); path(0, 0); ctx.stroke()
  ctx.strokeStyle = '#ecc98a'; ctx.lineWidth = w * 0.5; ctx.setLineDash([3, 3]); ctx.lineDashOffset = 1.6; path(0.7, -0.7); ctx.stroke()
  ctx.setLineDash([]); ctx.lineDashOffset = 0
  for (const [loose, end, before] of [[looseStart, line[0], line[1]], [looseEnd, line.at(-1), line.at(-2)]]) {
    if (!loose) continue
    const a = Math.atan2(end[1] - before[1], end[0] - before[0]); ctx.strokeStyle = '#c99a56'; ctx.lineWidth = 1.1; ctx.lineCap = 'round'
    for (const d of [-0.7, -0.25, 0.2, 0.65]) { ctx.beginPath(); ctx.moveTo(...end); ctx.quadraticCurveTo(end[0] + Math.cos(a) * 4, end[1] + Math.sin(a) * 4, end[0] + Math.cos(a + d) * 8.5, end[1] + Math.sin(a + d) * 8.5); ctx.stroke() }
  }
}

const bulbShape = (g, r) => { g.beginPath(); g.moveTo(0, -r * 1.34); g.bezierCurveTo(r * 0.3, -r * 0.86, r * 1.06, -r * 0.7, r * 1.04, r * 0.16); g.bezierCurveTo(r, r * 0.8, r * 0.4, r * 1.04, 0, r * 1.02); g.bezierCurveTo(-r * 0.4, r * 1.04, -r, r * 0.8, -r * 1.04, r * 0.16); g.bezierCurveTo(-r * 1.06, -r * 0.7, -r * 0.3, -r * 0.86, 0, -r * 1.34); g.closePath() }
// The bulb hangs from its tip: `turn` 0 is upright. `bound` while twine goes round it.
export function drawBulb(ctx, x, y, turn, bound, size = 1) {
  const r = BULB_R
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(size, size)
  ctx.strokeStyle = '#d9c39a'; ctx.lineWidth = 1.1; ctx.lineCap = 'round' // roots
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 1.7, r * 0.94); ctx.quadraticCurveTo(i * 2.6, r * 1.2, i * 2.9 + (i % 2) * 2, r * (1.36 + (i % 2 ? 0.12 : 0))); ctx.stroke() }
  for (const [side, len] of [[-1, 0.52], [1, 0.7]]) { ctx.fillStyle = side < 0 ? '#5b9a3e' : '#86c25a'; ctx.beginPath(); ctx.moveTo(-2.4, -r * 1.12); ctx.quadraticCurveTo(side * 3.4 - 1.5, -r * (1.3 + len * 0.5), side * 3.6, -r * (1.2 + len)); ctx.quadraticCurveTo(side * 4 + 1.6, -r * 1.4, 2.4, -r * 1.12); ctx.fill() } // it wants to grow
  bulbShape(ctx, r)
  const s = ctx.createRadialGradient(r * 0.34, -r * 0.36, r * 0.12, 0, 0, r * 1.25); s.addColorStop(0, '#f7cf94'); s.addColorStop(0.42, '#d18a48'); s.addColorStop(0.85, '#8f4c22'); s.addColorStop(1, '#6b3315')
  ctx.fillStyle = s; ctx.fill(); ctx.save(); ctx.clip()
  for (let i = -4; i <= 4; i++) { ctx.strokeStyle = i % 2 ? 'rgba(96,42,14,0.55)' : 'rgba(255,222,176,0.42)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, -r * 1.3); ctx.bezierCurveTo(i * r * 0.28, -r * 0.66, i * r * 0.32, r * 0.5, i * r * 0.09, r * 1.04); ctx.stroke() }
  ctx.fillStyle = 'rgba(255,240,214,0.35)'; ctx.beginPath(); ctx.ellipse(-r * 0.5, r * 0.36, r * 0.22, r * 0.42, 0.4, 0, TAU); ctx.fill() // where the skin has peeled
  ctx.restore()
  ctx.strokeStyle = 'rgba(66,28,8,0.8)'; ctx.lineWidth = 1; bulbShape(ctx, r); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(r * 0.4, -r * 0.36, r * 0.15, r * 0.3, -0.5, 0, TAU); ctx.fill()
  if (bound) for (const [c, w] of [['#5c3d1a', 3.8], ['#d3a25c', 2.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(0, 0.5, r * 1.04, r * 0.26, 0, 0, Math.PI); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -r * 1.12); ctx.quadraticCurveTo(-r * 0.2, 0, 0, r * 0.98); ctx.stroke() }
  ctx.restore()
}

export function drawWater(ctx, x, y, t) {
  const r = DROP_R, breathe = 1 + Math.sin(t * 0.06) * 0.035
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.04) * 0.08); ctx.scale(2 - breathe, breathe)
  glow(ctx, 0, 0, r * 2, '#4db4ee', 0.4)
  ctx.beginPath(); ctx.moveTo(0, -r * 1.4); ctx.bezierCurveTo(r * 0.35, -r * 0.7, r, -r * 0.2, r, r * 0.3); ctx.arc(0, r * 0.3, r, 0, Math.PI); ctx.bezierCurveTo(-r, -r * 0.2, -r * 0.35, -r * 0.7, 0, -r * 1.4)
  const s = ctx.createLinearGradient(0, -r, 0, r * 1.3); s.addColorStop(0, '#bfe9ff'); s.addColorStop(0.45, '#3fa6e6'); s.addColorStop(1, '#0f62ad'); ctx.fillStyle = s; ctx.fill()
  ctx.strokeStyle = '#0b4f8f'; ctx.lineWidth = 1.2; ctx.stroke()
  ctx.strokeStyle = 'rgba(190,240,255,0.9)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.68, 0.35, 1.5); ctx.stroke()
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.06, r * 0.17, r * 0.34, 0.35, 0, TAU); ctx.fill()
  ctx.restore()
}

export function drawBubble(ctx, b, x, y, t) {
  const r = b.r, w = Math.sin(t * 0.09 + b.x) * (b.holds ? 0.05 : 0.02)
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + w, 1 - w)
  const s = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.3, 0, 0, r); s.addColorStop(0, 'rgba(255,255,255,0.08)'); s.addColorStop(0.72, 'rgba(170,226,240,0.16)'); s.addColorStop(0.9, 'rgba(196,150,226,0.36)'); s.addColorStop(1, 'rgba(70,150,190,0.62)')
  ctx.fillStyle = s; disc(ctx, 0, 0, r); ctx.fill()
  const hue = ctx.createConicGradient(t * 0.008, 0, 0); ['#5fb8e6', '#c98be0', '#f0a0b8', '#f3d27a', '#79d3a8', '#5fb8e6'].forEach((c, i) => hue.addColorStop(i / 5, c))
  ctx.strokeStyle = hue; ctx.lineWidth = 2.6; disc(ctx, 0, 0, r - 1.6); ctx.stroke(); ctx.strokeStyle = 'rgba(30,92,120,0.6)'; ctx.lineWidth = 0.9; disc(ctx, 0, 0, r); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, r * 0.76, 3.5, 4.35); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0.5, 0.95); ctx.stroke()
  ctx.restore()
}

// Shears at x, y, their tip towards `a`. `open` from 0 (shut) to 1.
export function drawShears(ctx, x, y, a, open, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(size, size)
  for (const side of [-1, 1]) {
    ctx.save(); ctx.rotate(side * open * 0.36)
    ctx.strokeStyle = '#7e1f1a'; ctx.lineWidth = 6.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-5, side * -1.6); ctx.quadraticCurveTo(-16, side * -7, -31, side * -4); ctx.stroke(); ctx.strokeStyle = '#dd4a3c'; ctx.lineWidth = 4.2; ctx.stroke()
    ctx.fillStyle = side < 0 ? '#8d9da3' : '#e6eef0'; ctx.strokeStyle = '#33444a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-5, side * 2.8); ctx.quadraticCurveTo(8, side * 7.4, 19, side * 0.4); ctx.lineTo(-5, side * -2.4); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.restore()
  }
  ctx.fillStyle = '#4b5a60'; disc(ctx, -3, 0, 2.8); ctx.fill(); ctx.fillStyle = '#dfe7ea'; disc(ctx, -3.4, -0.5, 1.1); ctx.fill()
  ctx.restore()
}

// The way of a finger or mouse: a blade of light, thin where it began.
export function drawSwipe(ctx, trail, dot) {
  if (trail.length < 2) return
  ctx.lineCap = 'round'
  for (const [c, more] of [['rgba(22,70,58,0.55)', 2.4], ['#ffffff', 0]]) for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i], left = Math.max(0, b.left)
    ctx.strokeStyle = c; ctx.lineWidth = (4.6 * left * (i / trail.length) + 0.4) * Math.max(1, dot * 0.8) + more * left; ctx.globalAlpha = left; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
  }
  ctx.globalAlpha = 1
}

// Dust in the morning light.
export const motes = (n) => { const next = seeded(31); return Array.from({ length: n }, () => ({ x: next(), y: next(), s: 0.4 + next(), a: next() * TAU })) }
