// What falls apart: blocks of invaders and stones of the bunkers. They drop,
// bounce on the sand, lie there for a moment and are gone. And dust.
import { sprite, put } from '../../../components/arcade/sprite'

const MOST = 460, DUST = 40
export default function makeRubble(ground) {
  const bits = [], dust = []
  let puffs = {}
  return {
    get busy() { return bits.length > 0 || dust.length > 0 },
    clear() { bits.length = dust.length = 0 },
    size() { puffs = {} },
    block(x, y, size, color, vx, vy, glowing) { if (bits.length < MOST) bits.push({ x, y, size, color, vx, vy, a: 0, va: (Math.random() - 0.5) * 0.3, t: 0, lie: 0, glowing, floor: ground + 2 + Math.random() * 15 }) },
    puff(x, y, r, color, vx = 0, vy = -0.3, life = 40) { if (dust.length < DUST) dust.push({ x, y, r, color, vx, vy, life, t: 0 }) },
    move(n) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]
        b.t += n
        if (b.lie) { b.lie += n; if (b.lie > 46) { bits[i] = bits[bits.length - 1]; bits.pop() } continue }
        b.vy += 0.2 * n; b.vx *= 0.992 ** n
        b.x += b.vx * n; b.y += b.vy * n; b.a += b.va * n
        if (b.y > b.floor) { b.y = b.floor; if (b.vy > 2.2) { b.vy *= -0.34; b.vx *= 0.6; b.va *= -0.6 } else { b.lie = 1; b.a = Math.round(b.a / (Math.PI / 2)) * (Math.PI / 2) } }
      }
      for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i]; d.t += n; d.x += d.vx * n; d.y += d.vy * n; d.vx *= 0.96 ** n; if (d.t > d.life) { dust[i] = dust[dust.length - 1]; dust.pop() } }
    },
    draw(ctx, k) {
      for (const d of dust) {
        const t = d.t / d.life, r = d.r * (0.5 + 0.9 * (1 - (1 - t) ** 2))
        const s = puffs[d.color] ??= sprite(k, 60, 60, (g) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, l = g.createRadialGradient(Math.cos(a) * 11, Math.sin(a) * 9, 0, Math.cos(a) * 11, Math.sin(a) * 9, 17); l.addColorStop(0, `${d.color}70`); l.addColorStop(1, `${d.color}00`); g.fillStyle = l; g.fillRect(-30, -30, 60, 60) } })
        ctx.globalAlpha = (1 - t) * 0.85
        ctx.save(); ctx.translate(d.x, d.y); ctx.scale(r / 24, r / 28); put(ctx, s, 0, 0); ctx.restore()
      }
      for (const b of bits) {
        const s = b.size
        ctx.globalAlpha = b.lie ? 1 - b.lie / 46 : 1
        ctx.save(); ctx.translate(b.x, b.y - s / 2); if (b.a) ctx.rotate(b.a)
        ctx.fillStyle = 'rgba(20,8,24,0.8)'; ctx.fillRect(-s / 2 - 0.7, -s / 2 - 0.7, s + 1.4, s + 1.4)
        ctx.fillStyle = b.glowing && b.t < 5 ? '#ffffff' : b.color; ctx.fillRect(-s / 2, -s / 2, s, s)
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-s / 2, -s / 2, s, s * 0.26)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    },
  }
}
