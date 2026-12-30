// How things end up here: balls of fire that swell, cool to red and leave smoke
// that the wind carries off, and towns that go on burning.
//
//   const fire = makeFire()
//   fire.ball(ctx, x, y, r, age, seed)      r: exactly as far as it reaches;
//                                           age 0 white-hot … 1 dark red
//   fire.smoke(x, y, size, up)              a puff of it
//   fire.flames(ctx, x, y, size, t, seed)   a burning place
//   fire.move(n)   fire.draw(ctx)
import { makeNoise, painted, smooth } from '../../../components/arcade/noise'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const SIDE = 160, MOST = 70
const HOT = [[1, [255, 255, 246]], [0.72, [255, 238, 160]], [0.46, [255, 164, 52]], [0.22, [232, 62, 20]], [0, [110, 14, 8]]]
const RED = [[1, [255, 206, 120]], [0.7, [255, 122, 40]], [0.42, [206, 40, 18]], [0.18, [92, 18, 16]], [0, [24, 16, 18]]]
const tint = (ramp, v) => { for (let i = 1; i < ramp.length; i++) if (v >= ramp[i][0]) { const [a, ca] = ramp[i], [b, cb] = ramp[i - 1], q = (v - a) / (b - a); return ca.map((c, j) => c + (cb[j] - c) * q) } return ramp.at(-1)[1] }

export default function makeFire() {
  const balls = [3, 8, 14].map((seed) => {
    const n = makeNoise(seed), bump = (x, y) => n.fine(x / 26 + 5, y / 26 + 5, 4)
    return [HOT, RED].map((ramp) => painted(SIDE, SIDE, (x, y) => {
      const d = Math.hypot(x - 80, y - 80) / 80, b = bump(x, y), edge = d + (b - 0.5) * 0.3 * smooth(0.45, 0.9, d)
      return [...tint(ramp, Math.max(0, Math.min(1, 1.18 - d * 0.98 + (b - 0.52) * 1.25))), (1 - smooth(0.8, 0.99, edge)) * 255]
    }))
  })
  const puffs = [21, 34].map((seed) => { const n = makeNoise(seed); return painted(SIDE, SIDE, (x, y) => { const d = Math.hypot(x - 80, y - 80) / 80, b = n.fine(x / 34 + 2, y / 34 + 2, 4), l = 0.4 + (n.fine(x / 34 + 2, y / 34 + 2.3, 4) - b) * 3; return [44 + l * 78, 58 + l * 78, 64 + l * 74, smooth(1, 0.35, d + (b - 0.5) * 0.9) * 215] }) })
  const tongue = painted(130, SIDE, (x, y) => { const u = (x - 65) / 65, v = 1 - y / SIDE, w = (1 - v) ** 0.62 * smooth(0, 0.13, v) * 0.86, d = Math.abs(u) / Math.max(0.02, w); return [...tint(HOT, Math.max(0, Math.min(1, 1.15 - d * 0.62 - v * 0.72))), smooth(1, 0.55, d) * 255] })
  const smoke = []
  const at = (ctx, img, x, y, r, turn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.drawImage(img, -r, -r, r * 2, r * 2); ctx.restore() }

  return {
    get busy() { return smoke.length > 0 },
    clear() { smoke.length = 0 },
    ball(ctx, x, y, r, age, seed) {
      if (r < 0.5) return
      const [hot, red] = balls[seed % 3], [other] = balls[(seed + 1) % 3], turn = seed + (calm.matches ? 0 : age * 0.7), cool = smooth(0.5, 0.95, age), was = ctx.globalAlpha
      ctx.globalAlpha = was; at(ctx, red, x, y, r, turn); ctx.globalAlpha = was * (1 - cool); at(ctx, hot, x, y, r, turn); ctx.globalAlpha = was * (1 - cool) * 0.6; at(ctx, other, x, y, r * 0.8, -turn * 1.6); ctx.globalAlpha = was
    },
    smoke(x, y, size, up = 0.35) {
      if (calm.matches) return
      if (smoke.length >= MOST) smoke.shift()
      smoke.push({ x, y, size, vx: 0.1 + Math.random() * 0.22, vy: -up * (0.7 + Math.random() * 0.6), a: Math.random() * 7, va: (Math.random() - 0.5) * 0.012, t: 0, life: 84 + Math.random() * 56, img: puffs[smoke.length % 2] })
    },
    flames(ctx, x, y, size, t, seed) {
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 4; i++) { const f = calm.matches ? 0.8 : 0.72 + 0.28 * Math.sin(t * (0.21 + i * 0.05) + seed + i * 2.1), w = size * (0.34 + (i % 2) * 0.14), h = size * (0.62 + ((i * 7 + seed) % 5) * 0.14) * f; ctx.globalAlpha = 0.85; ctx.save(); ctx.translate(x + (i - 1.5) * size * 0.42, y); ctx.transform(1, 0, calm.matches ? 0 : Math.sin(t * 0.11 + i + seed) * 0.13, 1, 0, 0); ctx.drawImage(tongue, -w, -h, w * 2, h * 1.12); ctx.restore() }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'
    },
    move(n) { for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.t += n; if (p.t > p.life) { smoke.splice(i, 1); continue } p.x += p.vx * n; p.y += p.vy * n; p.a += p.va * n } },
    draw(ctx) { for (const p of smoke) { const q = p.t / p.life; ctx.globalAlpha = 0.7 * Math.min(1, q * 7) * (1 - q); at(ctx, p.img, p.x, p.y, p.size * (0.7 + q * 1.1), p.a) } ctx.globalAlpha = 1 },
  }
}
