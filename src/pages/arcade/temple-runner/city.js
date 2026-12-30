// What the city is built of: the path on its arches, gates and wheels, columns,
// lamps, towers, the water channel. All of it round: these people built with
// rings. Every function gives one geometry; the path runs towards -z.
import {
  BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry,
  Path, Shape, TorusGeometry, Vector2,
} from 'three'
import forge, { dice } from './forge.js'
import { HALF, ROUND } from './way.js'

const HONEY = ['#dcb679', '#cda366', '#e6c691', '#bd925a', '#d3b080']
const EARTH = '#574728'
const BRONZE = '#5b7a68'
export const TILE = 4.4
const TAU = Math.PI * 2

// A piece of a ring, lying flat: from radius r0 to r1, from angle a0 to a1, with
// an edge that is cut all round. Its top is at y = 0.
function wedge(r0, r1, a0, a1, h, cut = 0.035) {
  const n = Math.max(1, Math.ceil((a1 - a0) / 0.34)), rim = []
  const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]
  for (let i = 0; i <= n; i++) rim.push(at(r1, a0 + ((a1 - a0) * i) / n))
  if (r0 > 0.01) for (let i = n; i >= 0; i--) rim.push(at(r0, a0 + ((a1 - a0) * i) / n))
  else rim.push([0, 0])
  const cx = rim.reduce((s, p) => s + p[0], 0) / rim.length, cz = rim.reduce((s, p) => s + p[1], 0) / rim.length
  const pos = [], nor = [], index = [], many = rim.length
  const inner = rim.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1, k = Math.max(0, (l - cut * 1.4) / l); return [cx + (x - cx) * k, cz + (z - cz) * k] })
  pos.push(cx, 0, cz); nor.push(0, 1, 0)
  inner.forEach(([x, z]) => { pos.push(x, 0, z); nor.push(0, 1, 0) })
  for (const y of [-cut, -h]) rim.forEach(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; pos.push(x, y, z); nor.push((x - cx) / l, 0, (z - cz) / l) })
  for (let i = 0; i < many; i++) {
    const j = (i + 1) % many, a = 1 + i, b = 1 + j, c = 1 + many + i, d = 1 + many + j, e = 1 + 2 * many + i, f = 1 + 2 * many + j
    if (r0 > 0.01) { if (i < n) { const o = 2 * n + 1 - i; index.push(1 + i, 1 + o, 1 + i + 1, 1 + i + 1, 1 + o, o) } } else index.push(0, b, a)
    index.push(a, b, d, a, d, c, c, d, f, c, f, e)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  // the winding follows the direction of the angle; make every top look up
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map((k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]])
    const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k])
    const out = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const want = [0, 1, 2].map((k) => nor[index[i] * 3 + k] + nor[index[i + 1] * 3 + k] + nor[index[i + 2] * 3 + k])
    if (out[0] * want[0] + out[1] * want[1] + out[2] * want[2] < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  }
  g.setIndex(index)
  return g
}

// The arch that carries one tile, cut out of a wall as wide as the path.
function arch(f, long, wide) {
  const s = new Shape(), deep = 16, r = long * 0.36
  s.moveTo(0, 0); s.lineTo(long, 0); s.lineTo(long, -deep); s.lineTo(long / 2 + r, -deep); s.lineTo(long / 2 + r, -0.75 - r)
  s.absarc(long / 2, -0.75 - r, r, 0, Math.PI, false)
  s.lineTo(long / 2 - r, -deep); s.lineTo(0, -deep); s.lineTo(0, 0)
  const g = new ExtrudeGeometry(s, { depth: wide, bevelEnabled: false, curveSegments: 7 })
  f.add(g, { at: [-wide / 2, -0.32, 0], rot: [0, Math.PI / 2, 0], color: '#b48c56', low: 0.42 })
}

// Low blocks along the edges, some of them gone.
function kerb(f, rnd, x, from, to, gone = 0.22) {
  for (let z = from; z < to - 0.3;) {
    const long = Math.min(to - z, rnd.in(0.75, 1.5))
    if (rnd() > gone) {
      const h = rnd() < 0.3 ? rnd.in(0.55, 0.78) : rnd.in(0.3, 0.42)
      f.block(rnd.in(0.4, 0.5), h, long - 0.04, { bevel: 0.05, open: true, at: [x + rnd.in(-0.03, 0.03), h / 2 - 0.06, -z - long / 2], rot: [0, rnd.in(-0.05, 0.05), rnd.in(-0.03, 0.03)], color: rnd.of(HONEY), low: 0.6 })
    } else if (rnd() < 0.5) f.block(0.34, 0.24, 0.42, { at: [x, 0.04, -z - long / 2], rot: [rnd.in(-0.4, 0.4), rnd() * 3, 0.2], color: rnd.of(HONEY) })
    z += long
  }
}

export function pathTile(seed) {
  const f = forge(), rnd = dice(seed), rows = 5, deep = TILE / rows
  f.block(HALF * 2 - 0.1, 0.3, TILE, { bevel: 0, at: [0, -0.215, -TILE / 2], color: EARTH, low: 1 })
  for (let r = 0; r < rows; r++) {
    const cuts = [-HALF + 0.12]
    for (let x = cuts[0] + rnd.in(0.55, 1.35); x < HALF - 0.6; x += rnd.in(0.85, 1.5)) cuts.push(x)
    cuts.push(HALF - 0.12)
    for (let i = 0; i < cuts.length - 1; i++) {
      const w = cuts[i + 1] - cuts[i]
      f.block(w - 0.045, 0.2, deep - 0.045, {
        bevel: 0.038, open: true, at: [cuts[i] + w / 2, -0.1 + rnd.in(-0.022, 0.008), -(r + 0.5) * deep],
        rot: [rnd.in(-0.012, 0.012), 0, rnd.in(-0.012, 0.012)], color: rnd.of(HONEY), low: 0.92,
      })
    }
  }
  for (const side of [-1, 1]) {
    kerb(f, rnd, side * (HALF + 0.12), 0, TILE)
    for (let i = 0; i < 2; i++) f.block(0.5, 0.42, TILE / 2 - 0.05, { bevel: 0.05, at: [side * (HALF + 0.05), -0.36 + (i % 2) * 0.02, -(i + 0.5) * TILE / 2], color: rnd.of(HONEY), low: 0.7 })
  }
  arch(f, TILE, HALF * 2 + 0.2)
  return f.build()
}

// The square where the path turns to the right (dir 1) or left (-1): a stone
// wheel lies in the floor, and the side one would run over has no wall.
export function cornerTile(dir) {
  const f = forge(), rnd = dice(41 + dir), a = -HALF, b = ROUND, end = -(ROUND + HALF), side = b - a
  const mid = [(a + b) / 2, end / 2]
  f.block(side - 0.1, 0.3, side - 0.1, { bevel: 0, at: [mid[0], -0.225, mid[1]], color: EARTH, low: 1 })
  const rings = [[0, 0.62, 1], [0.66, 1.5, 8], [1.54, 2.45, 14], [2.49, 3.36, 20]]
  rings.forEach(([r0, r1, n], k) => {
    for (let i = 0; i < n; i++) {
      const gap = r1 > 1 ? 0.045 / r1 : 0, from = (i / n) * TAU + k * 0.2
      f.add(wedge(r0, r1, from + gap / 2, from + TAU / n - gap / 2, 0.2), { at: [mid[0], rnd.in(-0.02, 0.006), mid[1]], color: k === 0 ? BRONZE : k === 2 ? rnd.of(['#a97f4b', '#b88e58']) : rnd.of(HONEY), low: 0.95 })
    }
  })
  for (const [sx, sz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const x = sx ? b - 0.62 : a + 0.62, z = sz ? end + 0.62 : -0.62
    f.block(1.1, 0.2, 1.1, { at: [x, -0.115, z], color: rnd.of(HONEY), low: 0.95 })
  }
  kerb(f, rnd, a - 0.12, 0, -end, 0.1)
  // the far side: broken off in the middle
  for (const x of [a + 0.35, b - 0.5]) f.block(0.9, 0.5, 0.42, { bevel: 0.06, at: [x, 0.16, end + 0.1], rot: [0, 0, rnd.in(-0.06, 0.06)], color: rnd.of(HONEY) })
  for (let i = 0; i < 4; i++) f.block(0.42, 0.26, 0.4, { at: [mid[0] - 1.9 + i * 1.2, -0.12, end + rnd.in(-0.05, 0.12)], rot: [rnd.in(-0.5, 0.2), rnd() * 2, rnd.in(-0.3, 0.3)], color: rnd.of(HONEY) })
  f.block(0.9, 1.1, 0.9, { bevel: 0.1, at: [b - 0.1, 0.35, -0.12], color: HONEY[1] })
  f.block(side + 0.2, 16, side + 0.2, { bevel: 0.1, at: [mid[0], -8.4, mid[1]], color: '#a98350', low: 0.42 })
  const g = f.build()
  if (dir > 0) return g
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)) }
  for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t) }
  return g
}

// The sign at a corner: a small wheel on a post, one half of it open where the
// path goes on. It stands on the outer corner and is lit from inside.
export function cornerSign() {
  const f = forge()
  f.block(0.9, 0.5, 0.9, { bevel: 0.08, at: [0, 0.2, 0], color: HONEY[1] })
  f.add(new CylinderGeometry(0.2, 0.28, 2.1, 10), { at: [0, 1.4, 0], color: HONEY[0] })
  f.add(new TorusGeometry(0.72, 0.17, 8, 22), { at: [0, 3.1, 0], color: HONEY[2] })
  f.add(new CylinderGeometry(0.5, 0.5, 0.1, 20), { at: [0, 3.1, 0], rot: [Math.PI / 2, 0, 0], color: '#ffb24a', low: 1, glow: 1 })
  return f.build()
}

// A gate: a wheel of stone, the path runs through it.
export function ringGate(seed, broken) {
  const f = forge(), rnd = dice(seed), n = 20, r = 4.55, cy = 2.75
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU
    if (broken && i > 2 && i < 6) continue
    const out = rnd.in(-0.06, 0.06)
    f.block(1.1 + rnd.in(-0.05, 0.08), (TAU * (r + 0.1)) / n - 0.05, 1.25 + rnd.in(-0.08, 0.08), { bevel: 0.08, at: [Math.cos(a) * (r + out), cy + Math.sin(a) * (r + out), 0], rot: [0, 0, a], color: rnd.of(HONEY), low: 0.86 })
    if (i % 2 === 0) f.block(0.55, 0.7, 0.8, { bevel: 0.07, at: [Math.cos(a) * (r + 0.75), cy + Math.sin(a) * (r + 0.75), 0], rot: [0, 0, a], color: rnd.of(HONEY), low: 0.86 })
  }
  for (const z of [-0.5, 0.5]) f.add(new TorusGeometry(r - 0.42, 0.1, 4, 32, broken ? TAU * 0.78 : TAU), { at: [0, cy, z], rot: [0, 0, broken ? TAU * 0.33 : 0], color: '#a87c48' })
  for (const x of [-1, 1]) f.block(1.5, 3, 2, { bevel: 0.12, at: [x * 3.95, -1.2, 0], color: HONEY[1], low: 0.6 })
  return f.build()
}

export function column(seed, tall) {
  const f = forge(), rnd = dice(seed)
  f.block(1.15, 0.36, 1.15, { bevel: 0.06, at: [0, 0.1, 0], color: HONEY[1] })
  const drums = Math.round(tall / 0.95)
  for (let i = 0; i < drums; i++) {
    const r = 0.44 - i * 0.012, last = i === drums - 1
    f.add(new CylinderGeometry(r - 0.02, r, 0.9, 10), { at: [rnd.in(-0.02, 0.02), 0.74 + i * 0.95, rnd.in(-0.02, 0.02)], rot: [0, rnd() * 3, last && tall < 4 ? 0.12 : 0], color: rnd.of(HONEY), low: 0.82 })
    f.add(new CylinderGeometry(r - 0.07, r - 0.07, 0.1, 8, 1, true), { at: [0, 1.22 + i * 0.95, 0], color: '#8d6a3d', low: 1 })
  }
  if (tall > 4) {
    f.add(new CylinderGeometry(0.72, 0.42, 0.42, 10), { at: [0, tall + 0.42, 0], color: HONEY[2] })
    f.block(1.35, 0.28, 1.35, { bevel: 0.06, at: [0, tall + 0.76, 0], color: HONEY[0] })
  } else f.add(new IcosahedronGeometry(0.36, 0), { at: [0.05, tall + 0.15, 0], rot: [1, 2, 0], size: [1, 0.5, 1], color: HONEY[3] })
  return f.build()
}

// Two columns' worth of arch over the path.
export function crossArch() {
  const f = forge(), rnd = dice(9), r = 3.45, n = 13
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI
    f.block(0.75, (Math.PI * r) / n + 0.02, 0.85, { bevel: 0.06, at: [Math.cos(a) * r, Math.sin(a) * r * 0.8, 0], rot: [0, 0, a], color: rnd.of(HONEY), low: 0.85 })
  }
  return f.build()
}

export function lamp() {
  const f = forge()
  f.block(0.42, 0.24, 0.42, { bevel: 0.05, at: [0, 0.1, 0], color: HONEY[1] })
  f.add(new CylinderGeometry(0.1, 0.15, 1.1, 8), { at: [0, 0.72, 0], color: HONEY[0] })
  f.add(new LatheGeometry([[0.05, 0], [0.2, 0.05], [0.31, 0.2], [0.33, 0.3], [0.26, 0.29], [0.1, 0.16]].map((p) => new Vector2(...p)), 12), { at: [0, 1.24, 0], color: BRONZE, low: 0.7 })
  f.add(new ConeGeometry(0.17, 0.5, 7, 2), { at: [0, 1.7, 0], color: '#ffa53a', low: 1, glow: 1, sway: (x, y) => Math.max(0, y - 1.5) * 0.9 })
  f.add(new ConeGeometry(0.09, 0.3, 6), { at: [0, 1.6, 0], color: '#fff0b0', low: 1, glow: 1.6 })
  return f.build()
}

// The great wheel that the water used to turn.
export function waterWheel() {
  const f = forge(), n = 18, r = 5.2
  for (const x of [-0.75, 0.75]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      f.block(0.34, (TAU * r) / n + 0.03, 0.62, { bevel: 0, at: [x, Math.sin(a) * r, Math.cos(a) * r], rot: [-a, 0, 0], color: i % 2 ? '#a5794a' : '#8f663c', low: 0.9 })
    }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; f.block(0.24, 0.34, r - 0.6, { bevel: 0, at: [x, Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5], rot: [-a, 0, 0], color: '#7d5733', low: 0.95 }) }
  }
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; f.block(1.5, 0.1, 1, { bevel: 0, at: [0, Math.sin(a) * (r + 0.2), Math.cos(a) * (r + 0.2)], rot: [-a, 0, 0], color: '#b88c58', low: 1 }) }
  f.add(new CylinderGeometry(0.7, 0.7, 2.1, 14), { rot: [0, 0, Math.PI / 2], color: BRONZE, low: 0.8 })
  return f.build()
}
export function wheelPier() {
  const f = forge()
  for (const x of [-1.45, 1.45]) f.block(0.8, 17, 1.7, { bevel: 0.12, at: [x, -8.3, 0], color: '#b48c56', low: 0.4 })
  f.add(new CylinderGeometry(0.34, 0.34, 3.9, 10), { rot: [0, 0, Math.PI / 2], color: BRONZE })
  return f.build()
}

// Two storeys of arches with the channel on top, 8.8 m of it.
export function aqueduct() {
  const f = forge(), long = TILE * 2
  const storey = (y, h, arches, deep) => {
    const s = new Shape(), w = long / arches
    s.moveTo(0, 0); s.lineTo(long, 0); s.lineTo(long, -h); s.lineTo(0, -h); s.lineTo(0, 0)
    for (let i = 0; i < arches; i++) {
      const hole = new Path(), r = w * 0.34, cx = w * (i + 0.5)
      hole.moveTo(cx - r, -h + 0.01); hole.lineTo(cx - r, -r - 0.7); hole.absarc(cx, -r - 0.7, r, Math.PI, 0, true); hole.lineTo(cx + r, -h + 0.01); hole.lineTo(cx - r, -h + 0.01)
      s.holes.push(hole)
    }
    f.add(new ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 6 }), { at: [-deep / 2, y, 0], rot: [0, Math.PI / 2, 0], color: '#cda366', low: 0.62 })
  }
  storey(6, 3.4, 4, 1.5)
  f.block(2.1, 0.35, long, { bevel: 0.05, at: [0, 2.75, -long / 2], color: HONEY[0] })
  storey(2.6, 17, 2, 1.8)
  for (const x of [-0.85, 0.85]) f.block(0.35, 0.8, long, { bevel: 0.06, at: [x, 6.3, -long / 2], color: HONEY[2] })
  return f.build()
}

// A round tower with a ring of openings, broken at the top.
export function tower(seed) {
  const f = forge(), rnd = dice(seed), top = 7
  const outline = [[3.6, -16], [3.3, -3], [3.5, -2.8], [3.5, -2.2], [3.05, -2], [2.95, 2.4], [3.25, 2.6], [3.25, 3.2], [2.8, 3.4], [2.7, top]]
  f.add(new LatheGeometry(outline.map((p) => new Vector2(...p)), 18), { color: '#c79d62', low: 0.45 })
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2
    f.add(new CylinderGeometry(0.62, 0.62, 0.3, 12), { at: [Math.sin(a) * 2.95, 0.4, Math.cos(a) * 2.95], rot: [Math.PI / 2, 0, -a], color: '#3d3222', low: 1 })
    const h = rnd.in(0.4, 2)
    if (i % 4 !== 1) f.block(1.5, h, 0.6, { bevel: 0.08, at: [Math.sin(a) * 2.55, top + h / 2 - 0.1, Math.cos(a) * 2.55], rot: [0, a, 0], color: rnd.of(HONEY) })
  }
  return f.build()
}

// Water that falls from y = 0 down into the mist.
export function fall() {
  const f = forge(), g = new CylinderGeometry(0.75, 1.2, 20, 9, 5, true, -1.2, 2.4)
  f.add(g, { at: [0, -10, -0.6], color: '#8fe3dc', low: 0.9 })
  return f.build()
}

// The four great ruins on the horizon, one in every direction of the land.
export function horizon() {
  const f = forge(), far = 205, tone = '#8a7a5c'
  const round = (turn, draw) => {
    const s = Math.sin(turn), c = Math.cos(turn)
    draw((x, y, z = 0) => [x * c - (far + z) * s, y, -x * s - (far + z) * c], turn)
  }
  const ring = (at, turn, r, wide, n, gone) => {
    for (let i = 0; i < n; i++) {
      if (gone(i / n)) continue
      const a = ((i + 0.5) / n) * TAU
      const p = at(Math.cos(a) * r, r * 0.72 + Math.sin(a) * r)
      const g = new CylinderGeometry(1, 1, 1, 4, 1)
      g.rotateY(Math.PI / 4); g.scale(1.414 / 2 * wide, (TAU * r) / n * 1.04, 1.414 / 2 * wide); g.rotateZ(a); g.rotateY(turn)
      f.add(g, { at: p, color: tone, low: 0.9 })
    }
  }
  // ahead at the start: the great wheel, the sun stands in it
  round(0, (at, turn) => {
    ring(at, turn, 33, 9, 40, (k) => k > 0.1 && k < 0.19)
    ring(at, turn, 25, 3.2, 36, (k) => k > 0.06 && k < 0.22)
  })
  round(Math.PI / 2, (at, turn) => { [[-34, 13, 40], [0, 17, 62], [30, 10, 34]].forEach(([x, w, h]) => tall(f, at, turn, x, w, h, tone)) })
  round(Math.PI, (at, turn) => { ring((x, y, z) => at(x - 26, y, z), turn, 17, 5, 26, () => false); ring((x, y, z) => at(x + 22, y - 4, z), turn, 24, 6, 32, (k) => k > 0.3 && k < 0.42) })
  round(-Math.PI / 2, (at, turn) => {
    for (let i = -4; i <= 4; i++) { const g = new CylinderGeometry(2.6, 3.4, 46, 8); f.add(g, { at: at(i * 15, 12), color: tone, low: 0.7 }) }
    const beam = new CylinderGeometry(3, 3, 128, 4); beam.rotateZ(Math.PI / 2); beam.rotateY(turn); f.add(beam, { at: at(0, 36), color: tone, low: 0.9 })
  })
  // hills behind the trees
  const hills = 84, pos = [], nor = [], index = []
  for (let i = 0; i <= hills; i++) {
    const a = (i / hills) * TAU, h = 9 + 7 * Math.sin(a * 3 + 1) + 5 * Math.sin(a * 7) + 2.5 * Math.sin(a * 17 + 2)
    for (const y of [-40, h]) { pos.push(Math.sin(a) * 225, y, Math.cos(a) * 225); nor.push(-Math.sin(a), 0.4, -Math.cos(a)) }
    if (i < hills) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  g.setIndex(index)
  f.add(g, { color: '#5c7a4a', low: 0.8 })
  return f.build()
}
function tall(f, at, turn, x, w, h, tone) {
  f.add(new CylinderGeometry(w * 0.42, w * 0.55, h, 12), { at: at(x, h / 2 - 6), color: tone, low: 0.7 })
  f.add(new CylinderGeometry(w * 0.56, w * 0.5, 3, 12), { at: at(x, h * 0.62), color: tone, low: 1 })
  f.add(new TorusGeometry(w * 0.4, w * 0.1, 6, 16), { at: at(x, h + w * 0.1 - 5), rot: [0, turn, 0], color: tone, low: 1 })
}
