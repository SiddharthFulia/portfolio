// What floats over the clouds: small islands with a tree in flower, and kites.
import kit, { dice, rock } from './kit'
import { tube } from './sea'

const PINK = ['#ff8fb4', '#ffb3c8', '#ffd3dc', '#f2719f']

/** A tree in flower; `s` is about its height in metres. */
export function tree(b, r, x, y, z, s, seed, fine = true) {
  const lean = (r() - 0.5) * 0.5
  const top = [x + lean * s, y + s * 0.62, z + (r() - 0.5) * 0.3 * s]
  b.look('#6d4a5c').add(tube([[x, y - 0.05 * s, z], [x + lean * 0.15 * s, y + 0.25 * s, z], [x + lean * 0.7 * s, y + 0.45 * s, z], top], 0.045 * s, 8, 6))
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + r(), far = i ? 0.17 + r() * 0.2 : 0, u = (0.17 + r() * 0.12) * s
    b.look(PINK[(i + seed) % 4], { glow: 0.14, sway: 0.03, fade: (px, py) => 0.72 + 0.34 * py })
      .add(rock(seed * 31 + i, 0.34, fine ? 2 : 1), top[0] + Math.cos(a) * far * s, top[1] + (r() - 0.2) * 0.22 * s, top[2] + Math.sin(a) * far * s, { size: [u * 1.2, u * 0.86, u * 1.1] })
  }
}

/** Earth and stone that hangs in the air, green on top; `s` is its half width. */
export function island(b, x, y, z, s, seed) {
  b.look('#a98a9d', { fade: (px, py) => 0.62 + 0.38 * (py + 1) }).add(rock(seed, 0.42, 2), x, y - s * 0.86, z, { size: [s * 0.86, s * 0.82, s * 0.82] })
  b.look('#a7c98c', { fade: (px, py) => 0.8 + 0.25 * py }).add(rock(seed + 1, 0.14, 2), x, y - s * 0.2, z, { size: [s * 0.98, s * 0.27, s * 0.94] })
}

export default function garden(seed, long, fine) {
  const b = kit(), r = dice(seed), lamps = []
  for (let z = -5, i = 0; z > -long; z -= 9.5, i++) {
    const side = i % 2 ? 1 : -1, s = 1.0 + r() * 0.9, x = side * (5.0 + s + r() * 1.2), y = 0.5 + r() * 1.2
    island(b, x, y, z, s, seed + i * 5)
    tree(b, r, x, y, z, 2.0 + r() * 1.5, seed + i, fine)
    for (let k = 0; k < 6; k++) b.look(k % 2 ? '#fff6f0' : '#ff9cb8', { glow: 0.2 }).lump(x + (r() - 0.5) * s * 1.5, y + 0.1 * s, z + (r() - 0.5) * s * 1.4, 0.06 + r() * 0.04)
  }
  // far ones, larger
  for (let z = -20, i = 0; z > -long; z -= 26, i++) {
    const side = i % 2 ? -1 : 1, s = 2.6 + r() * 2.4, x = side * (17 + r() * 16), y = 1 + r() * 6
    island(b, x, y, z, s, seed + 90 + i)
    tree(b, r, x - s * 0.3, y, z, 3.4 + r() * 2, seed + 40 + i, false)
    tree(b, r, x + s * 0.4, y, z + 0.8, 2.4 + r(), seed + 60 + i, false)
  }
  // clouds that stand out of the clouds
  for (let z = -2, i = 0; z > -long; z -= 9, i++) {
    const side = i % 2 ? 1 : -1, x = side * (8.5 + r() * r() * 34), s = 0.8 + r() * 1.1 + Math.abs(x) * 0.05
    for (let k = 0; k < (fine ? 9 : 6); k++) {
      const a = r() * 6.28, out = k ? 0.55 + r() * 0.9 : 0, u = s * (k ? 0.32 + r() * 0.34 : 0.95), high = k ? Math.max(0, 1.05 - out) * s * 0.75 : 0
      b.look('#ffeef2', { glow: 0.16, fade: (px, py) => 0.74 + 0.26 * (py / u) }).ball(x + Math.cos(a) * out * s * 1.5, -0.95 + high + u * 0.3, z + Math.sin(a) * out * s, u, fine ? 11 : 8)
    }
  }
  const COLORS = [['#ff5f8f', '#ffd166'], ['#5b6cff', '#ffffff'], ['#ff9a4d', '#fff1c9'], ['#8f63e8', '#ffc2dc']]
  for (let z = -14, i = 0; z > -long; z -= 21, i++) {
    // a kite on a long string, with ribbons for a tail
    const side = i % 2 ? 1 : -1, x = side * (4.4 + r() * 3.5), y = 4.6 + r() * 2.6, [one, two] = COLORS[(seed + i) % 4]
    b.look(one, { glow: 0.25, sway: 0.16 }).sheet(x, y, z, side * 0.4, 1.0, [[[0, 0.75, 0], [-0.52, 0.12, 0.03], [0, -0.85, 0.02]]])
    b.look(two, { glow: 0.25, sway: 0.16 }).sheet(x, y, z, side * 0.4, 1.0, [[[0, 0.75, 0], [0, -0.85, 0.02], [0.52, 0.12, 0.03]]])
    b.look('#fff7ec', { sway: 0.1 }).add(tube([[x, y, z], [x + side * 1.2, y * 0.55, z - 1.4], [x + side * 1.5, -1, z - 2.4]], 0.008, 8, 3))
    b.look(one, { sway: 0.2, glow: 0.2 }).add(tube([[x, y - 0.85, z], [x + 0.18, y - 1.3, z + 0.2], [x - 0.14, y - 1.8, z + 0.4], [x + 0.12, y - 2.3, z + 0.6]], 0.025, 10, 3))
  }
  return { solid: b.done(), lamps }
}
