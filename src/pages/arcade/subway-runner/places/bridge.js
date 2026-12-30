// Bridge: the sun comes up over the bay. An ivory suspension bridge, water on
// both sides, and at the far end the rock with the lighthouse and the tunnel.
import { BRICK, CONCRETE, IRON, LEAF, PLAIN, ROCK, WOOD } from '../grain'
import { along, arch, crag, LONG, moved, pick, rails, random, rib, sleepers } from './parts'

const IVORY = '#f3e7d0', SHADE = '#cdbfa8', MINT = '#7fae9f', TOMATO = '#d9482f', BRASS = '#d0a050'
const TOWERS = [-26, -74, -122], ROCK_AT = -141, WIDE = 4.75
const CABLE = 5.35

const cableAt = (z) => {
  const posts = [2, ...TOWERS, ROCK_AT + 5]
  let i = 0
  while (i < posts.length - 2 && z < posts[i + 1]) i++
  const t = (z - posts[i]) / (posts[i + 1] - posts[i]), h0 = 17.2, h1 = 17.2
  if (i === 0) return 0.4 + (17.2 - 0.4) * t ** 1.7
  if (i === posts.length - 2) return 0.4 + (17.2 - 0.4) * (1 - t) ** 1.7
  const low = 3.1, s = t * 2 - 1
  return low + s * s * ((s < 0 ? h0 : h1) - low)
}

export const SEA = -9
const SUN = [0.55, 0.27] // how far a shadow falls to the left and ahead for each metre of height

/** `shades` takes the shadows on the deck: four corners [x, z] and how dark. */
export default function bridge(b, glows, shades) {
  const r = random(733)
  deck(b, r)
  for (const z of TOWERS) tower(b, z)
  for (const side of [-1, 1]) {
    b.look(IVORY, { on: PLAIN, gloss: 0.15 })
    b.pipe(Array.from({ length: 70 }, (_, i) => { const z = 2 - i * 2; return [side * CABLE, cableAt(z), z] }), 0.15, 7)
    for (const z of [1.2, ROCK_AT + 4.4]) b.look(SHADE, { on: CONCRETE }).soft(side * CABLE, -1.6, z, 1.1, 2.6, 2.4, 0.1)
    for (let z = 0; z > ROCK_AT + 6; z -= 2) if (!TOWERS.some((t) => Math.abs(t - z) < 1)) {
      const top = cableAt(z)
      b.look(IVORY).box(side * CABLE, 0.2, z, 0.05, top - 0.2, 0.05, 'du')
      b.look(BRASS, { gloss: 0.4 }).box(side * CABLE, top - 0.24, z, 0.12, 0.2, 0.12, 'd')
    }
  }
  shadows(shades)
  rock(b, r, glows)
  bay(b, r)
}

function shadows(shades) {
  const fall = (x, y, z) => [x - y * SUN[0], z - y * SUN[1]]
  // From p to q, both [x, z], cut at the edges of the deck.
  const strip = (p, q, w, dark) => {
    const [a, c] = p[0] > q[0] ? [p, q] : [q, p]
    if (a[0] < -WIDE || c[0] > WIDE) return
    const at = (x) => [x, a[1] + (c[1] - a[1]) * (a[0] === c[0] ? 0 : (a[0] - x) / (a[0] - c[0]))]
    const e = at(Math.min(WIDE, a[0])), f = at(Math.max(-WIDE, c[0]))
    shades.push([[f[0], f[1] + w], [e[0], e[1] + w], [e[0], e[1] - w], [f[0], f[1] - w], dark])
  }
  for (let z = 0; z > ROCK_AT + 6; z -= 2) strip([CABLE, z], fall(CABLE, cableAt(z), z), 0.045, 0.3)
  for (let z = 2; z > ROCK_AT + 6; z -= 0.5) { // the shadow of the rope itself: a curve across the track
    const p = fall(CABLE, cableAt(z), z), q = fall(CABLE, cableAt(z - 0.5), z - 0.5)
    if (Math.min(p[0], q[0]) > -WIDE && Math.max(p[0], q[0]) < WIDE) shades.push([[p[0] - 0.12, p[1]], [p[0] + 0.12, p[1]], [q[0] + 0.12, q[1]], [q[0] - 0.12, q[1]], 0.34])
  }
  for (const z of TOWERS) {
    strip([CABLE + 0.3, z], fall(CABLE, 18, z), 0.7, 0.4)
    for (const [y, w] of [[8.4, 0.5], [15.9, 0.4]]) strip(fall(CABLE + 9, y, z), fall(-CABLE - 9, y, z), w, 0.4)
  }
}

// ── The bay: sails, and islands with a village ──
function bay(b, r) {
  for (let i = 0; i < 13; i++) {
    const s = i % 2 ? 1 : -1, x = s * (27 + r() * 50), z = -34 - r() * 120, k = 0.8 + r() * 0.7
    b.at(moved(x, SEA, z, r() * 1.2 - 0.6), () => {
      b.look(pick(r, [TOMATO, '#2f6f86', '#f3e7d0'])).at(moved(0, 0, 0), () => b.soft(0, -0.2, 0, 1.3 * k, 0.9 * k, 4.6 * k, 0.3))
      b.look('#8d6a4c').post(0, 0.6, 0.3 * k, 0.06, 6.4 * k, 5)
      for (const flip of [1, -1]) {
        b.look('#fffaf0', { glow: 0.12 })
        const p = [0, 1.2 * k, 0.1 * k], q = [0.5 * k, 1.2 * k, 2.5 * k], t = [0, 6.6 * k, 0.2 * k], j = [0.35 * k, 1.1 * k, -2.2 * k]
        if (flip > 0) { b.face(p, q, t, t); b.face(j, p, t, t) } else { b.face(q, p, t, t); b.face(p, j, t, t) }
      }
    })
  }
  for (const [x, z, w, h] of [[-78, -120, 34, 15], [92, -96, 38, 13], [-122, -70, 40, 21], [128, -150, 46, 24], [-60, -176, 30, 17], [66, -190, 34, 19]]) {
    const rows = []
    for (let i = 0; i <= 8; i++) rows.push(Array.from({ length: 19 }, (_, k) => { const a = (k / 18) * Math.PI * 2, t = i / 8, wob = 1 + (random(31 + k * 5 + Math.round(x))() - 0.5) * 0.3 * (k % 18 ? 1 : 0); return [x + Math.cos(a) * w * (1 - t) * wob, SEA - 1 + Math.sin(t * Math.PI * 0.5) ** 1.5 * h, z - Math.sin(a) * w * 0.6 * (1 - t) * wob] }))
    b.tone = (px, py) => 0.75 + Math.max(0, py - SEA) * 0.03
    b.look('#86a06a', { on: LEAF, per: 0.1 }).sheet(rows, false)
    b.tone = null
    for (let i = 0; i < 9; i++) {
      const hx = x + (r() - 0.5) * w * 1.1, hz = z + w * 0.42 + r() * 4
      b.look(pick(r, ['#fbf1dc', '#f3d9b0', '#eab48c'])).box(hx, SEA, hz, 2.2, 2 + r() * 1.4, 2)
      b.look(TOMATO).plate([[hx - 1.4, SEA + 3], [hx + 1.4, SEA + 3], [hx, SEA + 4.4]], hz, 2.2)
    }
  }
}

function deck(b, r) {
  const from = 4, to = ROCK_AT - 2
  along(from, to, 5, (z, d) => {
    b.look('#59646b', { on: IRON, per: 0.25 }).face([-3.4, -0.05, z + d / 2], [3.4, -0.05, z + d / 2], [3.4, -0.05, z - d / 2], [-3.4, -0.05, z - d / 2])
    for (const side of [-1, 1]) {
      const x = side * ((3.4 + WIDE) / 2)
      b.look('#c4966a', { on: WOOD, per: 0.55 }).box(x, -0.1, z, WIDE - 3.4, 0.22, d, 'dbf')
      b.look(IVORY, { on: IRON, per: 0.3 }).box(side * (WIDE + 0.12), -1.5, z, 0.3, 1.72, d, 'dbf')
      b.look(MINT, { on: PLAIN }).box(side * (WIDE + 0.12), 0.22, z, 0.42, 0.1, d, 'dbf')
      b.look(IVORY).box(side * (WIDE + 0.12), 1.2, z, 0.12, 0.09, d, 'bf')
      b.box(side * (WIDE + 0.12), 0.75, z, 0.045, 0.045, d, 'bf').box(side * (WIDE + 0.12), 0.5, z, 0.045, 0.045, d, 'bf')
    }
  })
  sleepers(b, from, to, { color: '#8d6a4c', r })
  rails(b, from, to, { steel: '#dfe6ea', side: '#6f665f', gloss: 0.5 })
  for (let z = from - 1; z > to; z -= 2) for (const side of [-1, 1]) b.look(IVORY).box(side * (WIDE + 0.12), 0.3, z, 0.09, 0.94, 0.09, 'd')
  // pennants on poles, close to the edge of the picture
  for (let z = -8, i = 0; z > to; z -= 12, i++) for (const side of [-1, 1]) {
    const x = side * (WIDE + 0.12), hue = [TOMATO, '#f0b552', '#3f8fa8'][(i + (side > 0 ? 1 : 0)) % 3]
    b.look(IVORY).post(x, 1.2, z, 0.035, 3.1, 6)
    b.look(BRASS, { gloss: 0.4 }).ball(x, 4.36, z, 0.08, 7)
    b.look(hue, { on: PLAIN, sway: 0.05 })
    const out = side * 1.5
    for (const flip of [false, true]) { const p = [x, 4.2, z], q = [x, 3.25, z], t = [x + out, 3.62, z - 0.5], u = [x + out, 3.82, z - 0.5]; if (flip) b.face(p, q, t, u); else b.face(u, t, q, p) }
  }
}

function tower(b, z) {
  for (const side of [-1, 1]) {
    const x = side * (CABLE + 0.35)
    b.look(IVORY, { on: IRON, per: 0.28 })
    b.soft(x, -17, z, 1.15, 17.6, 1.7, 0.08).soft(x, 0.6, z, 0.95, 11, 1.4, 0.08).soft(x, 11.6, z, 0.8, 6.4, 1.15, 0.07)
    b.look(MINT, { on: PLAIN }).soft(x, 0.4, z, 1.35, 0.34, 1.9, 0.06).soft(x, 11.4, z, 1.12, 0.3, 1.6, 0.06)
    b.look(IVORY).soft(x, 17.9, z, 1.1, 0.34, 1.45, 0.06)
    b.look(BRASS, { gloss: 0.5 }).turned(x, 18.2, z, [[0.4, 0], [0.42, 0.25], [0.2, 0.55], [0.09, 0.8], [0.16, 1.05], [0.05, 1.5], [0.02, 2.6]], 10)
    b.look('#8f8676', { on: CONCRETE }).box(x, -19, z, 3, 3.4, 4, 'd')
    b.look(IVORY, { on: IRON, per: 0.28 })
    for (const y of [3.2, 5.4]) b.box(side * (CABLE - 0.2), y, z, 0.14, 0.14, 1.45, 'b')
  }
  const line = arch(CABLE - 0.1, 5.6, 8.6, 14)
  b.look(IVORY, { on: IRON, per: 0.28 })
  rib(b, line, z, 0.5, 0.9)
  b.box(0, 9, z, CABLE * 2, 0.55, 0.8).box(0, 15.6, z, CABLE * 2, 0.7, 0.8)
  for (const [x0, x1] of [[-CABLE, CABLE], [CABLE, -CABLE]]) b.pipe([[x0, 9.4, z], [x1, 15.7, z]], 0.16, 5)
  b.look(BRASS, { gloss: 0.5, glow: 0.1 }).at(moved(0, 12.6, z), () => b.plate(Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * Math.PI * 2) * 0.95, Math.sin((i / 20) * Math.PI * 2) * 0.95]), 0, 0.5, { back: true }))
  b.look(TOMATO).at(moved(0, 12.6, z + 0.27), () => b.plate([[-0.55, -0.32], [0.55, -0.32], [0.34, 0.02], [-0.34, 0.02]], 0, 0.02, { sides: false }).box(-0.02, 0.02, 0, 0.05, 0.6, 0.02, 'b'))
}

// ── The rock at the end, the lighthouse on it, the mouth of the tunnel ──
function rock(b, r, glows) {
  const way = arch(5.2, 1.6, 6.5, 20), z = ROCK_AT
  // the face round the mouth, and cliffs in steps to both sides and above
  const ring = (w, h, back, wild) => Array.from({ length: 21 }, (_, i) => { const a = Math.PI - (i / 20) * Math.PI, k = random(400 + i * 7 + Math.round(w))() - 0.5; return [Math.cos(a) * w * (1 + k * wild), Math.sin(a) * h * (1 + k * wild) + (i % 20 ? 0 : SEA), z - back + k * wild * 6] })
  const mouth = way.map(([x, y], i) => [x * 1.1, i % 20 ? y + 0.3 : SEA, z])
  b.look('#b99877', { on: ROCK, per: 0.16 }).sheet([mouth, ring(8.5, 9.6, 0.6, 0.12), ring(13, 13.5, 3, 0.16), ring(20, 17, 9, 0.12)], false)
  const hues = ['#c2a07c', '#ad8a6c', '#b8937a', '#a5876f'], green = ['#7f9c56', '#92a95e', '#6c8f58']
  const put = (x, y, back, rad, high, top) => crag(b, x, y, z - back, rad, high, { color: pick(r, hues), top: top ? pick(r, green) : null, seed: Math.floor(r() * 9000), sides: 9, flat: 0.8 })
  for (const s of [-1, 1]) {
    put(s * 9.4, SEA, 1.5, 3.4, 13.5, true); put(s * 13.6, SEA, -1, 3.2, 9.5, true); put(s * 16.5, SEA, 4, 5, 17.5, true)
    put(s * 22, SEA, 1.5, 4.4, 11, true); put(s * 27, SEA, 6, 5.6, 14.5, true); put(s * 34, SEA, 3, 4.6, 7.5, true); put(s * 41, SEA, 8, 5, 5, true)
    put(s * 12, SEA, -5.5, 1.7, 3.4, false); put(s * 19, SEA, -7, 1.4, 2.2, false); put(s * 6, 7.2, 3, 3.6, 5.5, true)
  }
  put(0.6, 8.6, 5, 5.4, 6, true); put(-9.5, 6, 8, 5, 10.5, true); put(9, 6, 9, 6, 9, true)
  // the portal
  b.look(IVORY, { on: BRICK, per: 0.18 })
  rib(b, way, z + 0.35, 0.75, 0.8, 'fio')
  for (const s of [-1, 1]) b.soft(s * 5.6, -0.3, z + 0.4, 1, 2, 1, 0.05)
  b.look(BRASS, { gloss: 0.4 }).soft(0, 6.35, z + 0.75, 0.9, 1.25, 0.4, 0.06)
  for (const s of [-1, 1]) { b.look('#ffdca6', { glow: 1.4 }).ball(s * 5.6, 2.1, z + 0.9, 0.24, 10); glows.push([s * 5.6, 2.1, z + 1, 1.8, '#ffcf8a', 0.6]) }
  // the lighthouse
  b.at(moved(16.5, 8.2, z - 4), () => {
    for (let i = 0; i < 5; i++) b.look(i % 2 ? TOMATO : IVORY).turned(0, i * 2.3, 0, [[1.9 - i * 0.2, 0], [1.9 - (i + 1) * 0.2, 2.3]], 16)
    b.look(SHADE).turned(0, 11.5, 0, [[1.35, 0], [1.35, 0.25]], 16)
    b.look('#fff1c4', { glow: 1.5 }).turned(0, 11.75, 0, [[0.7, 0], [0.7, 1.3]], 12)
    b.look(TOMATO).turned(0, 13, 0, [[1, 0], [0.55, 0.8], [0.05, 1.3]], 14)
  })
  glows.push([16.5, 20.6, z - 3, 6, '#ffe3a6', 0.7])
  b.look(IVORY).at(moved(-16.5, 8.3, z - 3.4), () => { b.box(0, 0, 0, 3.4, 2.4, 3) })
  b.look(TOMATO).at(moved(-16.5, 10.7, z - 3.4), () => { b.face([-1.9, 0, 1.7], [1.9, 0, 1.7], [1.9, 1.5, 0], [-1.9, 1.5, 0]); b.plate([[-1.7, 0], [1.7, 0], [1.7, 0.1], [-1.7, 0.1]], 1.6, 0.1) })
  // the first metres inside, up to where the next place begins
  b.look('#e8dcc4', { on: BRICK, per: 0.5 })
  const lineIn = way.map(([x, y]) => [x, y, z + 0.6]), lineOut = way.map(([x, y]) => [x, y, -LONG])
  b.band(lineIn, lineOut, true)
  for (const s of [-1, 1]) { const p = [s * 5.2, -0.3, z + 0.6], q = [s * 5.2, -0.3, -LONG], t = [s * 5.2, 1.6, -LONG], u = [s * 5.2, 1.6, z + 0.6]; if (s < 0) b.face(p, q, t, u); else b.face(q, p, u, t) }
  b.look('#8d8478', { on: CONCRETE }).face([-5.2, -0.05, z + 2], [5.2, -0.05, z + 2], [5.2, -0.05, -LONG], [-5.2, -0.05, -LONG])
  sleepers(b, z - 2, -LONG, { color: '#6d5848' })
  rails(b, z - 2, -LONG)
}
