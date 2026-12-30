// What stands or hangs on the path: what hurts is slate blue and black, what
// helps is gold and violet and shines. Its shape says what to do.
import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, LatheGeometry, OctahedronGeometry, Vector2, Vector3 } from 'three'
import forge, { dice } from './forge.js'
import { vine } from './green.js'

const SLATE = ['#4d5b78', '#5d6b87', '#3e4a66']

const boulder = (rnd, size) => {
  const g = new IcosahedronGeometry(1, 1), p = g.attributes.position, seen = {}, v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const key = `${v.x.toFixed(2)} ${v.y.toFixed(2)} ${v.z.toFixed(2)}`, k = seen[key] ??= rnd.in(0.8, 1.12)
    p.setXYZ(i, v.x * k * size[0], v.y * k * size[1], v.z * k * size[2])
  }
  g.computeVertexNormals() // every face for itself: cut stone
  return g
}

// Jump: a broken column lies across the lane, or a heap of rock.
export function rock(kind) {
  const f = forge(), rnd = dice(5 + kind)
  if (kind) {
    f.add(boulder(rnd, [0.74, 0.44, 0.5]), { at: [0, 0.27, 0], color: SLATE[0], low: 0.5 })
    f.add(boulder(rnd, [0.36, 0.3, 0.32]), { at: [0.42, 0.52, 0.08], rot: [0.3, 1, 0], color: SLATE[1], low: 0.6 })
    f.add(boulder(rnd, [0.24, 0.18, 0.22]), { at: [-0.52, 0.12, 0.42], rot: [0, 2, 0], color: SLATE[1] })
  } else {
    f.add(new CylinderGeometry(0.36, 0.38, 0.92, 12), { at: [-0.3, 0.34, 0], rot: [0, 0.08, Math.PI / 2], color: SLATE[1], low: 0.5 })
    f.add(new CylinderGeometry(0.4, 0.4, 0.1, 12), { at: [0.2, 0.36, 0.04], rot: [0, 0.08, Math.PI / 2], color: SLATE[0], low: 0.6 })
    f.add(new CylinderGeometry(0.36, 0.3, 0.46, 12), { at: [0.52, 0.32, 0.06], rot: [0.1, -0.14, Math.PI / 2 - 0.1], color: SLATE[1], low: 0.5 })
    f.add(boulder(rnd, [0.22, 0.16, 0.2]), { at: [0.14, 0.12, 0.44], color: SLATE[0] })
    f.add(boulder(rnd, [0.17, 0.13, 0.16]), { at: [-0.62, 0.1, 0.4], color: SLATE[2] })
  }
  return f.build()
}

// Slide: a curtain of vines in a frame, open below the knee.
export function curtain() {
  const f = forge(), rnd = dice(21)
  for (const x of [-0.78, 0.78]) f.block(0.15, 2.3, 0.2, { bevel: 0.03, at: [x, 1.15, 0], rot: [0, 0, x * -0.03], color: SLATE[0], low: 0.55 })
  f.block(1.9, 0.24, 0.3, { bevel: 0.05, at: [0, 2.32, 0], rot: [0, 0, 0.02], color: SLATE[1], low: 0.7 })
  for (let i = 0; i < 9; i++) {
    const g = vine(60 + i, 1.45), long = rnd.in(0.78, 0.86)
    f.add(g, { at: [-0.66 + i * 0.165, 2.22, rnd.in(-0.06, 0.06)], rot: [0, i * 1.3, 0], size: [1.15, long, 1.15], color: i % 2 ? '#2f8f3c' : '#48a83f', low: 0.72, sway: (x, y) => (2.2 - y) * 0.45 })
  }
  // a fringe of flowers marks how low it hangs: just over the head of who slides
  for (let i = 0; i < 11; i++) {
    const x = -0.68 + i * 0.136, y = 1.1 + rnd() * 0.14
    f.add(new OctahedronGeometry(0.12, 0), { at: [x, y, rnd.in(-0.08, 0.08)], rot: [rnd(), rnd() * 3, 0], size: [1, 1.25, 1], color: i % 3 ? '#ff6f4e' : '#ffc08a', low: 0.8, glow: 0.45, sway: 0.62 })
  }
  return f.build()
}

// What one sees in the hole: four broken walls that go down into the dark.
export function shaft(half) {
  const f = forge(), rnd = dice(3), wide = 0.86, deep = 3.4
  const wall = (w, at, turn) => f.add(new BoxGeometry(w, deep, 0.3), { at: [at[0], -deep / 2 - 0.14, at[1]], rot: [0, turn, 0], color: '#5d4526', low: 0.01, from: -0.95, to: 0.1 })
  wall(wide * 2 + 0.6, [0, half + 0.24], 0); wall(wide * 2 + 0.6, [0, -half - 0.24], 0)
  wall(half * 2 + 0.6, [wide + 0.2, 0], Math.PI / 2); wall(half * 2 + 0.6, [-wide - 0.2, 0], Math.PI / 2)
  for (let i = 0; i < 9; i++) {
    const back = i < 5, x = back ? -0.62 + i * 0.31 : (i % 2 ? -1 : 1) * 0.72, z = back ? -half + 0.02 : rnd.in(-half * 0.6, half * 0.7)
    f.block(rnd.in(0.2, 0.36), 0.16, rnd.in(0.18, 0.34), { bevel: 0.03, at: [x, -0.12 - rnd() * 0.12, z], rot: [back ? 0.5 : 0, rnd() * 2, back ? 0 : x > 0 ? 0.5 : -0.5], color: '#e9cc98', low: 0.5 })
  }
  return f.build()
}

// The money of the city is a wheel too.
export function coin() {
  const f = forge(), ring = [[0.17, -0.03], [0.24, -0.055], [0.295, 0], [0.24, 0.055], [0.17, 0.03]]
  f.add(new LatheGeometry(ring.map((p) => new Vector2(...p)), 12), { rot: [Math.PI / 2, 0, 0], color: '#ffc63d', low: 0.8, glow: 0.4 })
  f.block(0.36, 0.06, 0.05, { bevel: 0, color: '#ffd770', glow: 0.4, low: 1 })
  f.block(0.06, 0.36, 0.05, { bevel: 0, color: '#ffd770', glow: 0.4, low: 1 })
  return f.build()
}

export function gem() {
  const f = forge(), sides = 6, color = ['#e05cff', '#b13cf0', '#f59aff']
  const cut = (r, h, at, rot) => {
    f.add(new CylinderGeometry(0, r, h * 0.42, sides, 1, true).toNonIndexed(), { at: [at[0], at[1] + h * 0.29, at[2]], rot, color: color[2], low: 0.75, glow: 0.5 })
    f.add(new CylinderGeometry(r, 0, h * 0.58, sides, 1, true).toNonIndexed(), { at: [at[0], at[1] - h * 0.21, at[2]], rot, color: color[0], low: 0.5, glow: 0.42 })
  }
  cut(0.3, 0.86, [0, 0, 0], [0, 0, 0])
  for (let i = 0; i < 3; i++) { const a = i * 2.09; cut(0.075, 0.24, [Math.cos(a) * 0.48, -0.05 + i * 0.09, Math.sin(a) * 0.48], [0, 0, 0]) }
  const g = f.build()
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  g.dispose()
  return flat
}

// Hangs over the path where the best run so far has ended.
export function garland() {
  const f = forge(), n = 15, wide = 3.05
  for (const x of [-wide, wide]) f.add(new CylinderGeometry(0.07, 0.1, 4.3, 7), { at: [x, 2, 0], rot: [0, 0, x * 0.02], color: '#6d4a2c' })
  const y = (x) => 3.35 + 0.72 * (x / wide) ** 2
  for (let i = 0; i < n; i++) {
    const x0 = -wide + (i / n) * wide * 2, x1 = x0 + (wide * 2) / n, x = (x0 + x1) / 2
    f.add(new CylinderGeometry(0.02, 0.02, Math.hypot(x1 - x0, y(x1) - y(x0)), 4), { at: [x, y(x), 0], rot: [0, 0, Math.PI / 2 + Math.atan2(y(x1) - y(x0), x1 - x0)], color: '#6d4a2c' })
    f.add(new CylinderGeometry(0, 0.2, 0.46, 3).rotateY(Math.PI / 6).scale(1, 1, 0.12), { at: [x, y(x) - 0.25, 0], rot: [0, 0, Math.PI], color: i % 2 ? '#ff6f4e' : '#ffe2a8', low: 0.85, glow: 0.18, sway: (px, py) => (y(x) - py) * 1.6 })
  }
  return f.build()
}
