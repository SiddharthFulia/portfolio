// Dust, petals, leaves and sparks. They stay where they were thrown while the
// runner moves on.
//   bits.burst(x, y, z, { n, color, add, speed, up, size, life, fall, wide })
import { dice } from './forge.js'
import makeSpots from './glow.js'

const MANY = 120

export default function makeBits(look) {
  const spots = makeSpots(look, MANY), list = [], rnd = dice(5)
  let next = 0
  return {
    mesh: spots.mesh,
    burst(x, y, z, { n = 8, color = '#d8c9a0', add = 0, speed = 1.6, up = 1.2, size = 0.3, life = 0.6, fall = 2.5, wide = 0.2 } = {}) {
      for (let k = 0; k < n; k++) {
        const a = rnd() * 6.28, v = speed * rnd.in(0.35, 1)
        const b = { i: next, x: x + rnd.in(-wide, wide), y: y + rnd() * 0.1, z: z + rnd.in(-wide, wide), vx: Math.cos(a) * v, vy: up * rnd.in(0.3, 1.1), vz: Math.sin(a) * v, t: 0, life: life * rnd.in(0.6, 1.2), size: size * rnd.in(0.6, 1.3), color: Array.isArray(color) ? rnd.of(color) : color, add, fall }
        next = (next + 1) % MANY
        const old = list.findIndex((o) => o.i === b.i)
        if (old >= 0) list[old] = b; else list.push(b)
      }
    },
    clear() { for (const b of list) spots.hide(b.i); list.length = 0 },
    update(dt) {
      for (let k = list.length - 1; k >= 0; k--) {
        const b = list[k]
        b.t += dt
        if (b.t >= b.life) { spots.hide(b.i); list[k] = list[list.length - 1]; list.pop(); continue }
        const slow = Math.exp(-dt * 2.2), left = 1 - b.t / b.life
        b.vx *= slow; b.vz *= slow; b.vy = b.vy * slow - b.fall * dt
        b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt
        spots.set(b.i, { x: b.x, y: b.y, z: b.z, size: b.size * (b.add === 0 ? 1.5 - left * 0.6 : 0.4 + left * 0.6), color: b.color, a: Math.min(1, left * 1.6) * (b.add === 0 ? 0.55 : 1), add: b.add })
      }
    },
  }
}
