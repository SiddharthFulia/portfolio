// How an insect ends: a white flash, then the shell springs open, the wings
// come off and sail away. Nothing falls: there is no ground up here.
import { glow } from '../../../components/arcade/canvasArt'
import { put } from '../../../components/arcade/sprite'
import { COLOURS } from './art.js'

const MOST = 140
export default function makeBursts() {
  const bits = [], lights = []
  const add = (b) => { if (bits.length < MOST) bits.push({ t: 0, a: Math.random() * 7, ...b }) }
  return {
    get busy() { return bits.length > 0 || lights.length > 0 },
    clear() { bits.length = lights.length = 0 },
    light(x, y, r, color, life = 14) { if (lights.length < 40) lights.push({ x, y, r, color, life, t: 0 }) },
    // `x, y` in the picture; `far` how hard it bursts.
    insect(kind, x, y, size, far = 1) {
      const [light, mid, trim] = COLOURS[kind]
      for (const flip of [-1, 1]) add({ x: x + flip * 6 * size, y, vx: flip * (1.5 + Math.random() * 1.2) * far, vy: -0.8 - Math.random() * 1.1, va: flip * (0.03 + Math.random() * 0.05), a: 0, life: 52 + Math.random() * 16, wing: kind, flip, size, beat: Math.random() * 6 })
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.7, v = (1.8 + Math.random() * 2) * far
        add({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, va: (Math.random() - 0.5) * 0.5, life: 26 + Math.random() * 16, shard: [mid, light, trim][i % 3], size: size * (0.8 + Math.random() * 0.5) })
      }
      lights.push({ x, y, r: 44 * size * far, color: mid, life: 20, t: 0, star: 1.3 * size })
    },
    ship(x, y, size) {
      for (let i = 0; i < 16; i++) {
        const a = Math.random() * 7, v = 1 + Math.random() * 4.2
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, va: (Math.random() - 0.5) * 0.4, life: 44 + Math.random() * 30, shard: ['#e9f0ff', '#ff4562', '#aebbd8', '#ffb45c'][i % 4], size: size * (0.9 + Math.random() * 0.9) })
      }
      lights.push({ x, y, r: 120 * size, color: '#ff8a4a', life: 40, t: 0, star: 1.6 })
    },
    move(n) {
      for (const list of [bits, lights]) for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i]
        b.t += n
        if (b.t >= b.life) { list[i] = list[list.length - 1]; list.pop(); continue }
        if (list === lights) continue
        const drag = (b.wing ? 0.955 : 0.965) ** n
        b.vx *= drag; b.vy *= drag
        b.x += b.vx * n; b.y += b.vy * n; b.a += b.va * n
      }
    },
    draw(ctx, art) {
      ctx.globalCompositeOperation = 'lighter'
      for (const l of lights) {
        const t = l.t / l.life, on = (1 - t) ** 1.6
        glow(ctx, l.x, l.y, l.r * (0.7 + t * 0.6), l.color, on * 0.9)
        if (!l.star || t > 0.55) continue
        // Rays, only for a few frames.
        ctx.globalAlpha = (1 - t / 0.55) * 0.95
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, r = (i % 2 ? 4 : i % 4 ? 19 : 28) * l.star * (0.5 + t * 1.5) * (l.r > 90 ? 2 : 1); ctx.lineTo(l.x + Math.cos(a) * r, l.y + Math.sin(a) * r) }
        ctx.fill()
        ctx.globalAlpha = 1
      }
      ctx.globalCompositeOperation = 'source-over'
      for (const b of bits) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2.2)
        ctx.translate(b.x, b.y)
        ctx.rotate(b.a)
        if (b.wing) { ctx.scale(b.flip * b.size * (0.55 + 0.45 * Math.cos(b.beat + b.t * 0.22)), b.size); put(ctx, art.wing[b.wing], 0, 0) } else {
          ctx.scale(b.size, b.size)
          ctx.fillStyle = b.shard
          ctx.beginPath(); ctx.moveTo(-4, 1.6); ctx.quadraticCurveTo(0, -4.4, 4, 1.6); ctx.quadraticCurveTo(0, -0.6, -4, 1.6); ctx.fill()
          ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.7
          ctx.beginPath(); ctx.moveTo(-4, 1.6); ctx.quadraticCurveTo(0, -4.4, 4, 1.6); ctx.stroke()
        }
        ctx.restore()
      }
      ctx.globalAlpha = 1
    },
  }
}
