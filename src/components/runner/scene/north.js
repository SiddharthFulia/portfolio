// What grows out of the northern water: crystals with a light in them, floes, ice.
import { LatheGeometry, Vector2 } from 'three'
import kit, { dice, rock } from './kit'

/** Six-sided crystals that lean apart; `s` is the height of the longest. */
export function crystals(b, r, x, y, z, s, n = 5) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), out = i ? 0.24 + r() * 0.2 : 0, h = s * (i ? 0.35 + r() * 0.4 : 1), w = h * (0.085 + r() * 0.05) + 0.03 * s
    const g = new LatheGeometry([[0, -0.1 * h], [w, 0], [w * 0.86, h * 0.78], [0, h]].map((p) => new Vector2(...p)), 6)
    b.look(i % 3 === 1 ? '#a48bff' : '#7fe9da', { glow: 0.5, gloss: 1, fade: (_, py) => 1.15 - 0.75 * (py / h) })
    b.add(g, x + Math.cos(a) * out * s * 0.35, y, z + Math.sin(a) * out * s * 0.35, { turn: [Math.sin(a) * out * 1.3, 0, -Math.cos(a) * out * 1.3], flat: true })
  }
}

export default function north(seed, long) {
  const b = kit(), r = dice(seed), lamps = []
  for (let z = -4, i = 0; z > -long; z -= 9, i++) for (const side of [-1, 1]) {
    const x = side * (4.9 + r() * 1.4), z0 = z - (side > 0 ? 4.5 : 0) - r() * 2, s = 1.2 + r() * 1.6
    crystals(b, r, x, -0.7, z0, s, 4)
    b.look('#e6fbff', { gloss: 0.3 }).add(rock(seed + i * 3 + side, 0.3, 2), x, -0.62, z0, { size: [0.95, 0.16, 0.8] })
    lamps.push([x, 0.1, z0, 1.3 + s * 0.4, r() < 0.35 ? '#8f73ff' : '#4dffc8', 0.42])
  }
  for (let z = -8, i = 0; z > -long; z -= 7, i++) {
    const side = r() < 0.5 ? -1 : 1, x = side * (8 + r() * 22), s = 0.9 + r() * 2.2
    b.look('#dff6ff', { gloss: 0.3 }).add(rock(seed + 200 + i, 0.36, 2), x, -0.62, z, { size: [s, 0.2, s * 0.8] })
  }
  for (let z = -16, i = 0; z > -long; z -= 25, i++) {
    const side = i % 2 ? 1 : -1, s = 3.5 + r() * 4.5, x = side * (17 + r() * 18)
    for (let k = 0; k < 3; k++) {
      const u = s * [1, 0.66, 0.5][k]
      b.look('#b9e9f4', { gloss: 0.6, glow: 0.05, fade: (px, py, pz, ny) => 0.42 + 0.34 * py + 0.45 * Math.max(0, ny) })
        .add(rock(seed + 400 + i * 3 + k, 0.5, 2), x + (k ? (k - 1.5) * 2.2 * s : 0), -0.8, z + (r() - 0.5) * s, { size: [u * 0.8, u * (1.05 - k * 0.2), u * 0.75], turn: [0, r() * 3, 0], flat: true })
    }
  }
  return { solid: b.done(), lamps }
}
