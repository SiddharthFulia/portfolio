// What has grown over the city: trees, big leaves, ferns, hanging vines.
// Leaves are real little shapes, so the outline of a tree is a tree's.
import { BufferAttribute, BufferGeometry, CylinderGeometry, IcosahedronGeometry } from 'three'
import forge, { dice } from './forge.js'

const TAU = Math.PI * 2
const LEAF = ['#3f8a3a', '#55a044', '#2f7436', '#6fb04a', '#86bd4e']

// One leaf: it starts at 0, grows along +x and bends down with `droop`. Its
// normal is given, so that a crown of them is lit like one round body.
function leaf(f, { from, dir, long, wide, droop = 0.25, color, tip = 1.25, normal, sway = 1, parts = 2, teeth = 0 }) {
  const [dx, dy, dz] = dir, flat = Math.hypot(dx, dz) || 1e-4
  const sx = -dz / flat, sz = dx / flat // sideways
  const pos = [], nor = [], index = [], count = parts + 1
  if (!parts) { // far enough away: four corners and a fold
    const n = normal, m = 0.48, x = from[0] + dx * long * m, y = from[1] + dy * long * m - droop * long * m * m, z = from[2] + dz * long * m, up = wide * 0.3
    pos.push(...from, x - sx * wide, y + up, z - sz * wide, x, y, z, x + sx * wide, y + up, z + sz * wide, from[0] + dx * long, from[1] + dy * long - droop * long, from[2] + dz * long)
    nor.push(...n, n[0] - sx * 0.4, n[1], n[2] - sz * 0.4, ...n, n[0] + sx * 0.4, n[1], n[2] + sz * 0.4, ...n)
    index.push(0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3)
  } else for (let i = 0; i <= count; i++) {
    const t = i / count, w = (i === count ? 0 : Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.7) * wide * (teeth && i % 2 ? 1 - teeth : 1)
    const x = from[0] + dx * long * t, y = from[1] + dy * long * t - droop * long * t * t, z = from[2] + dz * long * t
    const n = normal ?? [dx * 0.4 * t, 1, dz * 0.4 * t], fold = wide * 0.22 * Math.sin(t * Math.PI)
    pos.push(x - sx * w, y + fold, z - sz * w, x, y, z, x + sx * w, y + fold, z + sz * w)
    nor.push(n[0] - sx * 0.45, n[1], n[2] - sz * 0.45, ...n, n[0] + sx * 0.45, n[1], n[2] + sz * 0.45)
    if (i) { const a = (i - 1) * 3, b = i * 3; index.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  g.setIndex(index)
  const reach = (x, y, z) => sway * Math.min(1, Math.hypot(x - from[0], y - from[1], z - from[2]) / long)
  f.add(g, { color, low: 1 / tip, sway: reach })
}

// A crown, 2 m in radius: leaves all over an uneven core, underneath as well.
export function crown(seed, many = 48) {
  const f = forge(), rnd = dice(seed), core = new IcosahedronGeometry(1.2, 1), p = core.attributes.position
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.9 + 0.16 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7) + 0.08 * Math.sin(y * 5)
    p.setXYZ(i, x * k * 1.1, y * k * 0.7, z * k * 1.1)
  }
  f.add(core, { color: '#2f6b33', low: 0.4 })
  for (let i = 0; i < many; i++) {
    const y = 1 - 1.9 * ((i + 0.5) / many), a = i * 2.39996 + rnd() * 0.5, r = Math.sqrt(Math.max(0, 1 - y * y))
    const n = [Math.cos(a) * r, y, Math.sin(a) * r], k = 0.98 + rnd() * 0.22, side = rnd.in(-0.7, 0.7)
    leaf(f, {
      from: [n[0] * k * 1.1, n[1] * k * 0.72, n[2] * k * 1.1], dir: [n[0] * 0.8 - n[2] * side, n[1] * 0.35 + (y < 0 ? -0.25 : 0.2), n[2] * 0.8 + n[0] * side],
      long: rnd.in(0.95, 1.4), wide: rnd.in(0.34, 0.5), droop: 0.45, color: y > 0.3 ? rnd.of(LEAF.slice(1)) : y > -0.25 ? rnd.of(LEAF) : rnd.of(['#2b6632', '#357a3a']),
      normal: [n[0], n[1] + 0.35, n[2]], sway: 0.5, parts: 0, tip: 1.45,
    })
  }
  return f.build()
}

// A trunk that comes up from the mist; its crowns are put on by world.js.
export function trunk(seed) {
  const f = forge(), rnd = dice(seed), sides = 8, rings = 9, pos = [], nor = [], index = []
  const lean = [rnd.in(-0.7, 0.7), rnd.in(-0.7, 0.7)]
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, y = -14 + t * 22, r = 0.42 + 0.75 * (1 - t) ** 2.4
    const cx = lean[0] * t * t * 2 + Math.sin(t * 5 + seed) * 0.25, cz = lean[1] * t * t * 2 + Math.cos(t * 4 + seed) * 0.25
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * TAU, ridge = 1 + 0.18 * Math.sin(a * 4 + t * 3)
      pos.push(cx + Math.cos(a) * r * ridge, y, cz + Math.sin(a) * r * ridge)
      nor.push(Math.cos(a), 0.1, Math.sin(a))
      if (i && k) { const b = i * (sides + 1) + k, d = b - sides - 1; index.push(d - 1, b - 1, d, d, b - 1, b) }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  g.setIndex(index)
  f.add(g, { color: '#7a5a3c', low: 0.55 })
  const top = [lean[0] * 2 + Math.sin(5 + seed) * 0.25, 8, lean[1] * 2 + Math.cos(4 + seed) * 0.25]
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + rnd(), up = rnd.in(-3.2, -0.6)
    f.add(new CylinderGeometry(0.09, 0.2, 2.6, 5), { at: [top[0] + Math.cos(a) * 0.95, top[1] + up + 0.7, top[2] + Math.sin(a) * 0.95], rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9], color: '#6d5036' })
  }
  return f.build()
}

// Big leaves that reach over the wall, close to the eye.
export function bigLeaves(seed) {
  const f = forge(), rnd = dice(seed)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rnd.in(-0.3, 0.3), up = rnd.in(0.7, 1.5)
    leaf(f, { from: [0, 0, 0], dir: [Math.cos(a) * 0.75, up, Math.sin(a) * 0.75], long: rnd.in(1.5, 2.3), wide: rnd.in(0.26, 0.38), droop: 0.75, parts: 6, color: rnd.of(LEAF), tip: 1.7, sway: 0.8 })
  }
  return f.build()
}

export function fern(seed) {
  const f = forge(), rnd = dice(seed)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rnd.in(-0.2, 0.2)
    leaf(f, { from: [0, 0, 0], dir: [Math.cos(a) * 0.9, rnd.in(0.45, 0.9), Math.sin(a) * 0.9], long: rnd.in(0.7, 1.05), wide: 0.14, droop: 0.95, parts: 5, teeth: 0.62, color: rnd.of(LEAF.slice(1)), tip: 1.6, sway: 0.5 })
  }
  return f.build()
}

// Coral flowers in a cushion of leaves.
export function flowers(seed) {
  const f = forge(), rnd = dice(seed)
  for (let i = 0; i < 9; i++) { const a = i * 2.4; leaf(f, { from: [Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15], dir: [Math.cos(a), 0.55, Math.sin(a)], long: rnd.in(0.4, 0.65), wide: 0.12, droop: 0.6, color: rnd.of(LEAF), sway: 0.3 }) }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + 1, r = 0.12 + 0.05 * i, y = rnd.in(0.3, 0.55), c = rnd.of(['#ff7a5c', '#ff9070', '#ffb08a'])
    for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU + a; leaf(f, { from: [Math.cos(a) * r, y, Math.sin(a) * r], dir: [Math.cos(b) * 0.8, 0.5, Math.sin(b) * 0.8], long: 0.19, wide: 0.06, droop: 0.4, parts: 0, normal: [0, 1, 0], color: c, sway: 0.4 }) }
  }
  const g = f.build(), fx = g.attributes.fx, col = g.attributes.color
  for (let i = 0; i < fx.count; i++) if (col.getX(i) > col.getY(i) * 1.6) fx.setX(i, 0.35)
  return g
}

// A vine that hangs from y = 0, `long` metres down.
export function vine(seed, long = 3) {
  const f = forge(), rnd = dice(seed), n = Math.round(long * 7)
  f.add(new CylinderGeometry(0.04, 0.02, long, 4), { at: [0, -long / 2, 0], color: '#5a6b35', sway: (x, y) => -y / long })
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, y = -((i + 0.6) / n) * long
    leaf(f, { from: [0, y, 0], dir: [Math.cos(a), 0.1, Math.sin(a)], long: rnd.in(0.26, 0.44), wide: 0.12, droop: 0.7, parts: 0, normal: [Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6], color: rnd.of(LEAF), sway: 1 })
  }
  const g = f.build(), fx = g.attributes.fx, p = g.attributes.position
  for (let i = 0; i < fx.count; i++) fx.setY(i, Math.min(1, -p.getY(i) / long) * 1.2)
  return g
}
