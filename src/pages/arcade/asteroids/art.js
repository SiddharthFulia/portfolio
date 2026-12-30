// The ship and the raider. Both are lit as they turn: every plate knows which
// way it looks, and the sun stands still. In pictures the nose points right.
import { glow } from '../../../components/arcade/canvasArt'
import { sprite } from '../../../components/arcade/sprite'
import { SUN } from './stone.js'

const INK = '#050507'
// Plates of the ship: corners, the way it looks, its colour.
const PLATES = [
  [[[-13, -13], [3, -4.5], [-6, -3]], [-0.2, -0.9], [255, 138, 44]], [[[-13, 13], [3, 4.5], [-6, 3]], [-0.2, 0.9], [255, 138, 44]],
  [[[19, 0], [2, -6], [-10, -5], [-7, 0]], [0.16, -0.74], [236, 238, 244]], [[[19, 0], [2, 6], [-10, 5], [-7, 0]], [0.16, 0.74], [236, 238, 244]],
  [[[-7, 0], [-10, -5], [-12, 0]], [-0.8, -0.4], [120, 126, 140]], [[[-7, 0], [-10, 5], [-12, 0]], [-0.8, 0.4], [120, 126, 140]],
]
const light = (turn, [x, y], strong = 1) => { const cos = Math.cos(turn), sin = Math.sin(turn); return 0.24 + strong * Math.max(0, (x * cos - y * sin) * SUN[0] + (x * sin + y * cos) * SUN[1] + 0.3) }
const shade = (c, v) => `rgb(${c.map((n, i) => Math.min(255, n * v * [1.08, 1, 0.9][i] + 6)).join()})`

export function drawShip(ctx, x, y, turn, { k = 1, flame = 0, flick = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k)
  if (flame > 0.02) {
    const long = (20 + flick * 7) * flame
    glow(ctx, -18, 0, 30 * flame, '#5fa8ff', 0.8)
    for (const [w, l, c] of [[5, long, '#4d8dff'], [3.2, long * 0.72, '#a8dcff'], [1.8, long * 0.45, '#ffffff']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-10, -w); ctx.quadraticCurveTo(-12 - l * 0.5, -w * 0.9, -11 - l, 0); ctx.quadraticCurveTo(-12 - l * 0.5, w * 0.9, -10, w); ctx.fill() }
  }
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3.4
  ctx.beginPath(); for (const [p] of PLATES) { ctx.moveTo(...p[0]); for (const q of p.slice(1)) ctx.lineTo(...q); ctx.closePath() } ctx.stroke()
  for (const [p, look, c] of PLATES) { ctx.fillStyle = ctx.strokeStyle = shade(c, light(turn, look)); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(...p[0]); for (const q of p.slice(1)) ctx.lineTo(...q); ctx.closePath(); ctx.fill(); ctx.stroke() }
  ctx.fillStyle = '#0c1524'; ctx.beginPath(); ctx.ellipse(5, 0, 5.6, 2.5, 0, 0, 7); ctx.fill()
  ctx.fillStyle = '#7fe9ff'; ctx.beginPath(); ctx.ellipse(6, -0.6, 3.4, 1.1, 0, 0, 7); ctx.fill()
  ctx.restore()
}
export const SHARDS = PLATES.map(([p, look, c]) => ({ p, look, c }))
export const drawShard = (ctx, { p, look, c }, x, y, turn, k) => {
  const mx = p.reduce((n, q) => n + q[0], 0) / p.length, my = p.reduce((n, q) => n + q[1], 0) / p.length
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k); ctx.fillStyle = shade(c, light(turn, look)); ctx.beginPath(); for (const q of p) ctx.lineTo(q[0] - mx, q[1] - my); ctx.closePath(); ctx.fill(); ctx.restore()
}

/* The raider: a black ball with one red eye inside a turning ring. */
const ball = (g) => {
  const l = g.createRadialGradient(-6, -4, 1, 0, 0, 12); l.addColorStop(0, '#fff0d4'); l.addColorStop(0.22, '#a08c78'); l.addColorStop(0.6, '#2e2830'); l.addColorStop(1, '#0c0a10')
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 12.6, 0, 7); g.fill(); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill()
}
export function makeArt(k) {
  return {
    ball: sprite(k, 28, 28, ball),
    shot: sprite(k, 44, 12, (g) => { // what the ship cuts stone with
      const l = g.createLinearGradient(-20, 0, 18, 0); l.addColorStop(0, 'rgba(60,255,170,0)'); l.addColorStop(0.6, 'rgba(90,255,186,0.85)'); l.addColorStop(1, '#d8ffee')
      g.fillStyle = l; g.beginPath(); g.moveTo(-20, 0); g.lineTo(12, -3.6); g.quadraticCurveTo(20, 0, 12, 3.6); g.fill()
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(9, 0, 8, 1.7, 0, 0, 7); g.fill()
    }),
    bolt: sprite(k, 40, 40, (g) => { glow(g, 0, 0, 19, '#ff3b30', 0.95); g.fillStyle = '#ff5a45'; g.beginPath(); g.arc(0, 0, 5.4, 0, 7); g.fill(); g.fillStyle = '#fff2e8'; g.beginPath(); g.arc(0, 0, 2.8, 0, 7); g.fill() }),
    dust: sprite(k, 64, 64, (g) => { for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 6 + (i % 4) * 4, x = Math.cos(a) * d, y = Math.sin(a) * d, l = g.createRadialGradient(x, y, 0, x, y, 17); l.addColorStop(0, x + y < 0 ? 'rgba(255,226,180,0.34)' : 'rgba(120,104,92,0.34)'); l.addColorStop(1, 'rgba(120,104,92,0)'); g.fillStyle = l; g.fillRect(-32, -32, 64, 64) } }),
  }
}
export function drawRaider(ctx, art, x, y, t, small) {
  const k = small ? 0.72 : 1.2, ring = small ? '#ffd24a' : '#c9ccd8', open = Math.abs(Math.sin(t * (small ? 0.09 : 0.05))) * 0.62 + 0.18
  glow(ctx, x, y, 40 * k, '#ff3b30', 0.45)
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(-0.3)
  const half = (from) => { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 19, 19 * open, 0, from, from + Math.PI); ctx.stroke(); ctx.strokeStyle = ring; ctx.lineWidth = 3.2; ctx.stroke() }
  half(Math.PI); ctx.rotate(0.3); ctx.drawImage(art.ball.img, -14, -14, 28, 28)
  const look = Math.sin(t * 0.06) * 3
  glow(ctx, look, 1, 11, '#ff2a20', 1); ctx.fillStyle = '#ffd6cc'; ctx.beginPath(); ctx.arc(look, 1, 2.4, 0, 7); ctx.fill()
  ctx.rotate(-0.3); half(0); ctx.restore()
}
