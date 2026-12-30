// How things end up here: a figure falls apart into the lines it is made of,
// and they fly past whoever looks.
import { beam } from './tube.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const some = (a) => (Math.random() - 0.5) * 2 * a, MOST = 150

export default function makeShatter() {
  const bits = [], bolts = []
  return {
    get busy() { return bits.length > 0 || bolts.length > 0 },
    clear() { bits.length = bolts.length = 0 },
    // `lines` are where they are in the picture; vx, vy: the far end of the tube.
    apart(lines, { x, y }, { vx, vy }, speed = 1) {
      if (calm.matches) return
      for (const { color, points, closed } of lines) for (let i = closed ? 0 : 1; i < points.length && bits.length < MOST; i++) {
        const a = points[(i + points.length - 1) % points.length], b = points[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
        for (const part of [0, 1]) { // each line breaks once more
          const cx = mx + (part ? 0.25 : -0.25) * (b[0] - a[0]), cy = my + (part ? 0.25 : -0.25) * (b[1] - a[1])
          bits.push({ x: cx, y: cy, dx: (b[0] - a[0]) / 4, dy: (b[1] - a[1]) / 4, vx: ((cx - x) * 0.05 + (x - vx) * 0.011 + some(0.7)) * speed, vy: ((cy - y) * 0.05 + (y - vy) * 0.011 + some(0.7)) * speed, a: 0, va: some(0.24), color, t: 0, life: 26 + Math.random() * 26 })
        }
      }
    },
    bolt(x1, y1, x2, y2, color) { bolts.push({ x1, y1, x2, y2, color, t: 0, life: 24, seed: Math.random() * 99 }) },
    move(n) {
      for (const list of [bits, bolts]) for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; b.t += n; if (b.t > b.life) { list[i] = list[list.length - 1]; list.pop() } else if (list === bits) { b.x += b.vx * n; b.y += b.vy * n; b.vx *= 1.012 ** n; b.vy *= 1.012 ** n; b.a += b.va * n } }
    },
    draw(ctx) {
      for (const b of bits) {
        const c = Math.cos(b.a), s = Math.sin(b.a), k = 1 + b.t * 0.02, dx = (b.dx * c - b.dy * s) * k, dy = (b.dx * s + b.dy * c) * k
        ctx.globalAlpha = Math.min(1, ((b.life - b.t) / b.life) * 1.6); beam(ctx, b.color, 2.1, (g) => { g.moveTo(b.x - dx, b.y - dy); g.lineTo(b.x + dx, b.y + dy) })
      }
      for (const b of bolts) {
        const flick = calm.matches ? 0 : Math.floor(b.t / 3), long = Math.hypot(b.x2 - b.x1, b.y2 - b.y1), n = Math.max(4, Math.round(long / 26)), px = -(b.y2 - b.y1) / (long || 1), py = (b.x2 - b.x1) / (long || 1)
        ctx.globalAlpha = 1 - b.t / b.life
        const path = (g) => { g.moveTo(b.x1, b.y1); for (let i = 1; i < n; i++) { const o = Math.sin(b.seed + i * 12.9 + flick * 7.7) * 13, q = i / n; g.lineTo(b.x1 + (b.x2 - b.x1) * q + px * o, b.y1 + (b.y2 - b.y1) * q + py * o) } g.lineTo(b.x2, b.y2) }
        beam(ctx, b.color, 3.4, path); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke()
      }
      ctx.globalAlpha = 1
    },
  }
}
