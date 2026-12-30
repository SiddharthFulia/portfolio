// What more than one place needs. Every place is LONG metres long, starts at
// z = 0 and goes on towards -z; the runner's feet are at y = 0.
import { Matrix4 } from 'three'
import { GRAVEL, IRON, LEAF, ROCK, WOOD } from '../grain'

export const LONG = 160
export const LANE = 2.1
export const LANES = [-LANE, 0, LANE]

export const random = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647 }
export const pick = (r, list) => list[Math.floor(r() * list.length)]
export const moved = (x, y, z, turn = 0) => new Matrix4().makeRotationY(turn).setPosition(x, y, z)
/** Stands at the side of the track and looks at it: x to its right, z out of the wall. */
export const facing = (side, x, y, z) => moved(side * x, y, z, (-side * Math.PI) / 2)

/** Something long in short pieces, so that it can bend with the track. */
export const along = (from, to, piece, draw) => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / piece)), d = Math.abs(to - from) / n
  for (let i = 0; i < n; i++) draw(from - (i + 0.5) * d, d, i)
}

export function rails(b, from, to, { steel = '#9aa7b5', side = '#4c535e', gloss = 0.7 } = {}) {
  along(from, to, 5, (z, d) => {
    for (const lane of LANES) for (const s of [-0.62, 0.62]) {
      b.look(side, { on: 0 }).box(lane + s, -0.06, z, 0.13, 0.03, d, 'dbf')
      b.box(lane + s, -0.04, z, 0.05, 0.1, d, 'dbfu')
      b.look(steel, { gloss }).box(lane + s, 0.055, z, 0.085, 0.03, d, 'dbf')
    }
  })
}

export function sleepers(b, from, to, { color = '#6e5a48', every = 0.66, on = WOOD, r = random(5) } = {}) {
  for (let z = from - every / 2; z > to; z -= every) for (const lane of LANES) {
    const k = 0.8 + r() * 0.4
    b.look(color, { on, per: 0.45 })
    const was = b.tone
    b.tone = (x, y, zz, up) => (was ? was(x, y, zz, up) : 1) * k
    b.box(lane + (r() - 0.5) * 0.05, -0.1, z + (r() - 0.5) * 0.03, 1.86, 0.1, 0.27, 'db')
    b.tone = was
  }
}

export function gravel(b, from, to, wide, color = '#6a6d74') {
  const hump = [], r = random(9)
  for (let i = 0; i <= 18; i++) { const x = -wide + (i / 18) * wide * 2, near = Math.min(...LANES.map((l) => Math.abs(x - l))); hump.push([x, -0.05 + Math.max(0, near - 0.72) * 0.16]) }
  const rows = []
  for (let z = from; z >= to - 0.01; z -= 5) rows.push(hump.map(([x, y]) => [x, y + (r() - 0.5) * 0.02, z]))
  b.look(color, { on: GRAVEL, per: 0.42 }).sheet(rows, false)
}

/** An arch of a given width and height as points, from the left foot to the right one. */
export const arch = (w, foot, top, n = 16, round = 1) => Array.from({ length: n + 1 }, (_, i) => {
  const a = Math.PI - (i / n) * Math.PI, c = Math.cos(a), s = Math.sin(a)
  return [Math.sign(c) * Math.abs(c) ** round * w, foot + s ** round * (top - foot)]
})

/** A flat rib that follows a line of [x, y], standing at z: `wide` in the plane, `deep` along the track. */
export function rib(b, line, z, wide, deep, faces = 'fbio') {
  const off = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
    return [p[0] - ((c[1] - a[1]) / l) * wide, p[1] + ((c[0] - a[0]) / l) * wide]
  })
  const at = (pts, zz) => pts.map(([x, y]) => [x, y, zz]), f = z + deep / 2, k = z - deep / 2
  if (faces.includes('f')) b.band(at(line, f), at(off, f))
  if (faces.includes('b')) b.band(at(line, k), at(off, k), true)
  if (faces.includes('i')) b.band(at(line, f), at(line, k), true)
  if (faces.includes('o')) b.band(at(off, f), at(off, k))
}

/** A piece of cliff: an uneven column in steps, with grass on its head if `top` is a colour. */
export function crag(b, x, y, z, rad, high, { color = '#b08f74', top = null, seed = 1, sides = 8, lean = 0, flat = 1 } = {}) {
  const r = random(seed * 7919 + 13), tiers = 3 + Math.floor(r() * 2), out = Array.from({ length: sides }, () => 0.72 + r() * 0.5)
  let below = null
  for (let t = 0; t <= tiers; t++) {
    const h = (t / tiers) ** 0.9 * high, slim = 1 - (t / tiers) * (0.24 + r() * 0.16), ring = []
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2 + (r() - 0.5) * 0.12, k = rad * slim * out[i] * (0.93 + r() * 0.14); ring.push([x + Math.cos(a) * k + lean * h, y + h + (t ? (r() - 0.5) * high * 0.07 : 0), z - Math.sin(a) * k * flat]) }
    if (below) for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides, k = 0.86 + r() * 0.28, was = b.tone
      b.tone = (px, py, pz, up) => (was ? was(px, py, pz, up) : 1) * k
      b.look(color, { on: ROCK, per: 0.2 }).face(below[i], below[j], ring[j], ring[i])
      b.tone = was
    }
    below = ring
  }
  const mid = [x + lean * high, y + high * 1.03, z]
  for (let i = 0; i < sides; i++) { b.look(top ?? color, { on: top ? LEAF : ROCK, per: 0.25 }); const j = (i + 1) % sides; b.face(below[i], below[j], mid, mid) }
  if (top) for (let i = 0; i < 4; i++) b.look(top, { on: LEAF, per: 0.4 }).ball(x + lean * high + (r() - 0.5) * rad * 1.1, y + high * 0.98, z + (r() - 0.5) * rad, rad * (0.24 + r() * 0.2), 8, 0.6)
}

export function lampPost(b, x, z, foot, { iron = '#23323a', light = '#ffd9a0', h = 3.1 } = {}) {
  b.look(iron, { on: IRON, per: 0.2 })
  b.turned(x, foot, z, [[0.17, 0], [0.17, 0.12], [0.1, 0.22], [0.075, 0.6], [0.05, 0.7], [0.045, h - 0.3], [0.09, h - 0.2], [0.12, h - 0.05], [0.05, h]], 7)
  b.look(light, { glow: 1.3 }).ball(x, foot + h + 0.2, z, 0.23, 9)
  b.look(iron).turned(x, foot + h + 0.38, z, [[0.13, 0], [0.09, 0.07], [0.02, 0.16]], 7)
}
