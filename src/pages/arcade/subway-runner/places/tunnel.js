// Tunnel: under the bay, in glass. Brass ribs, warm lamps, and the sea outside.
import { BRICK, CONCRETE, IRON, LEAF, PAVING, PLAIN, ROCK } from '../grain'
import { along, arch, crag, LONG, moved, pick, rails, random, rib, sleepers } from './parts'

const BRASS = '#b9873f', IVORY = '#e8dcc4', IRONWORK = '#1f3d56'
const WIDE = 5.2, FOOT = 1.6, TOP = 6.5
export const GLASS = [-14, -148]
export const RINGS = [3.35, 5.1, 8.1212, -14]
const line = arch(WIDE, FOOT, TOP, 24)

/** `out` is what lies outside the glass: seen only from within. */
export default function tunnel(b, glows, panes, out, shafts) {
  const r = random(991), [g0, g1] = GLASS
  floor(b, r)
  for (const [from, to] of [[0, g0], [g1, -LONG]]) {
    along(from, to, 4, (z, d) => {
      const a = z + d / 2, c = z - d / 2
      b.look(IVORY, { on: BRICK, per: 0.5, gloss: 0.3 }).band(line.map(([x, y]) => [x, y, a]), line.map(([x, y]) => [x, y, c]), true)
      b.look('#2d5f86', { on: BRICK, per: 0.5, gloss: 0.4 })
      for (const s of [-1, 1]) wall(b, s, -0.3, FOOT, a, c)
    })
  }
  for (let z = -2; z > -LONG; z -= 8) if (z > g0 || z < g1) for (const s of [-1, 1]) lamp(b, glows, s * 4.86, 3.3, z)
  // the glass and what holds it
  for (let z = g0; z >= g1 - 0.1; z -= (g0 - g1) / 33) {
    const big = Math.round((z - g0) / ((g0 - g1) / 33)) % 2 === 0
    b.look(BRASS, { on: PLAIN, gloss: 0.5 })
    rib(b, line.map(([x, y]) => [x * (big ? 0.985 : 0.995), y]), z, big ? 0.22 : 0.12, big ? 0.34 : 0.16, 'fbi')
    if (big) for (const s of [-1, 1]) {
      b.look(IRONWORK, { on: IRON, per: 0.4 }).soft(s * (WIDE - 0.1), -0.2, z, 0.5, 1.9, 0.5, 0.05)
      lamp(b, glows, s * 3.35, 5.35, z, true)
    }
  }
  along(g0, g1, 4, (z, d) => {
    const a = z + d / 2, c = z - d / 2
    for (const i of [4, 9, 12, 15, 20]) b.look(BRASS, { gloss: 0.4 }).box(line[i][0] * 0.99, line[i][1] - 0.05, z, 0.09, 0.09, d, 'bfu')
    for (const s of [-1, 1]) {
      b.look('#33536b', { on: CONCRETE, gloss: 0.3 })
      wall(b, s, -0.3, FOOT - 0.5, a, c)
      b.look(BRASS, { gloss: 0.5 }).box(s * (WIDE - 0.05), FOOT - 0.55, z, 0.26, 0.12, d, 'bf')
    }
    panes.look('#8fd0ea').band(line.map(([x, y]) => [x * 1.01, y, a]), line.map(([x, y]) => [x * 1.01, y, c]))
    for (const s of [-1, 1]) wall(panes, s, FOOT - 0.5, FOOT, a, c)
  })
  // light that comes down through the water, in slanting sheets
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, x = s * (8 + r() * 16), z = -20 - i * 8 - r() * 5, w = 1.2 + r() * 2.6; shafts.push([x + 5, 17, z, x, -2.5, z - 2, w]) }
  sea(out, r)
}

/** What stands behind the glass as long as one looks in from the bridge: deep water, not the sky up there. */
export function deep(b) {
  const round = [[-WIDE * 1.04, -0.4], ...line.map(([x, y]) => [x * 1.04, y * 1.02]), [WIDE * 1.04, -0.4]]
  b.look('#0f3a55')
  along(GLASS[0], GLASS[1], 8, (z, d) => b.band(round.map(([x, y]) => [x, y, z + d / 2]), round.map(([x, y]) => [x, y, z - d / 2]), true))
  b.face([-6, -1, 1 - LONG], [6, -1, 1 - LONG], [6, 8, 1 - LONG], [-6, 8, 1 - LONG])
}

function wall(b, s, low, high, a, c) {
  const x = s * WIDE
  if (s < 0) b.face([x, low, a], [x, low, c], [x, high, c], [x, high, a]); else b.face([x, low, c], [x, low, a], [x, high, a], [x, high, c])
}

function lamp(b, glows, x, y, z, hang) {
  b.look(BRASS, { gloss: 0.5 }).turned(x, y + 0.1, z, [[0.2, 0], [0.12, 0.12], [0.04, 0.22]], 9)
  b.look('#ffd7a0', { glow: 1.5 }).ball(x, y, z, 0.17, 9)
  if (hang) b.look(BRASS).box(x, y + 0.3, z, 0.04, 0.5, 0.04, 'd')
  glows.push([x, y, z, 1.7, '#ffb866', 0.62])
}

function floor(b, r) {
  // the kerb where the platforms begin
  for (const s of [-1, 1]) b.look('#6a6f72', { on: CONCRETE, per: 0.4 }).box(s * 4.25, -1, 0.1, 1.94, 1.26, 0.24, 'dbr')
  along(0, -LONG, 5, (z, d) => {
    b.look('#3f4c58', { on: CONCRETE, per: 0.4, gloss: 0.3 }).face([-3.3, -0.04, z + d / 2], [3.3, -0.04, z + d / 2], [3.3, -0.04, z - d / 2], [-3.3, -0.04, z - d / 2])
    for (const s of [-1, 1]) {
      b.look('#6a6f72', { on: PAVING, per: 0.4, gloss: 0.42 }).box(s * 4.25, -0.16, z, 1.9, 0.42, d, 'dbf')
      b.look('#ffcf8a', { glow: 0.9 }).box(s * 3.31, 0.1, z, 0.03, 0.07, d, 'bf')
    }
  })
  sleepers(b, 0, -LONG, { color: '#7a6552', r })
  rails(b, 0, -LONG)
}

// ── The bottom of the bay ──
const ground = (x, z) => -1.5 + Math.sin(x * 0.21 + z * 0.13) * 0.5 + Math.sin(x * 0.07 - z * 0.05) * 1.1 + Math.max(0, Math.abs(x) - 12) * 0.07 - Math.max(0, 6.4 - Math.abs(x)) * 0.6
function sea(b, r) {
  const rows = []
  for (let z = -12; z >= -150; z -= 4.6) rows.push(Array.from({ length: 21 }, (_, i) => { const k = (i - 10) / 10, x = Math.sign(k) * Math.abs(k) ** 1.5 * 62; return [x, ground(x, z), z] }))
  b.tone = (x, y) => 0.8 + Math.max(-0.3, Math.min(0.4, (y + 3) * 0.12))
  b.look('#b9b49a', { on: ROCK, per: 0.14 }).sheet(rows, false)
  b.tone = null
  const place = (near = 7.5, far = 30) => { const s = r() < 0.5 ? -1 : 1, x = s * (near + r() ** 1.6 * (far - near)), z = -18 - r() * 126; return [x, ground(x, z), z] }
  for (let i = 0; i < 26; i++) { const [x, y, z] = place(10, 34); crag(b, x, y - 0.8, z, 1.2 + r() * 2.4, 1.6 + r() * 4, { color: pick(r, ['#4e6f86', '#5f7f8c', '#6a7f86']), seed: i + 3, sides: 7 }) }
  // kelp: tall blades in groups that lean with the water
  for (let i = 0; i < 40; i++) {
    const [x, y, z] = place(7.2, 20), hue = pick(r, ['#8f9a45', '#5f9058', '#b39a4a', '#4b8a68'])
    for (let s = 0; s < 4; s++) {
      const h = 2.2 + r() * 5.5, turn = r() * 3.1, cx = Math.cos(turn), cz = Math.sin(turn), ox = x + (r() - 0.5) * 1.3, oz = z + (r() - 0.5) * 1.3, tip = (r() - 0.5) * 2, n = 7
      const row = (k) => { const t = k / n, w = 0.2 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) + 0.02, bow = tip * t * t + Math.sin(t * 6 + i) * 0.12; return [[ox - cx * w + cz * bow, y - 0.2 + t * h, oz - cz * w + cx * bow], [ox + cx * w + cz * bow, y - 0.2 + t * h, oz + cz * w + cx * bow]] }
      for (let k = 0; k < n; k++) {
        const [p, q] = row(k), [u, t] = row(k + 1), was = b.tone
        b.tone = (px, py) => 0.55 + 0.65 * ((py - y) / h)
        b.look(hue, { on: LEAF, per: 0.5, sway: 0.03 + (k / n) * 0.34 }).face(p, q, t, u).face(q, p, u, t)
        b.tone = was
      }
    }
  }
  // corals: fans and tubes in warm colours, close to the glass
  for (let i = 0; i < 46; i++) {
    const [x, y, z] = place(6.1, 11), hue = pick(r, ['#e2674a', '#efa05a', '#f2c879', '#d85a6a', '#e9ddc2'])
    if (r() < 0.55) for (let k = 0; k < 5; k++) b.look(hue, { on: PLAIN }).turned(x + (r() - 0.5) * 1.1, y - 0.1, z + (r() - 0.5) * 1.1, [[0.16, 0], [0.13, 0.5 + r() * 0.9], [0.2, 0.9 + r() * 0.9], [0.12, 1 + r() * 0.9]], 7)
    else for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 1.9, l = 1 + r() * 0.8; b.look(hue).pipe([[x, y, z], [x + Math.sin(a) * l * 0.5, y + Math.cos(a) * l * 0.6, z], [x + Math.sin(a * 1.25) * l, y + Math.cos(a * 0.8) * l * 1.15, z + 0.1]], (t) => 0.11 * (1 - t * 0.6), 5) }
  }
  // the rock the tunnel goes into again: nothing behind it may be seen from here
  const far = GLASS[1] - 1, outer = (k) => arch(WIDE + k, FOOT, TOP + k * 0.8, 14).map(([x, y], i) => [x, i === 0 || i === 14 ? -6 : y, far - k * 0.05 + (k > 1 ? (random(60 + i * 7 + k)() - 0.5) * 2.5 : 0)])
  b.look('#7d8b8c', { on: ROCK, per: 0.14 }).sheet([outer(-0.1), outer(6), outer(18), outer(46), outer(90)], false)
  oldTram(b, 11.5, -62)
  oldTram(b, -12.5, -112)
}

// A tram of the first line that ran here, long ago. Fish live in it now.
function oldTram(b, x, z) {
  const y = ground(x, z) - 0.35
  b.at(moved(x, y, z, x > 0 ? 0.32 : -0.4), () => {
    b.look('#8c4a3c', { on: IRON, per: 0.3 }).soft(0, 0.5, 0, 2.3, 1.15, 7.4, 0.14)
    b.look('#cfc3a4', { on: IRON, per: 0.3 })
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box(s * 1.08, 1.6, -3.4 + i * 1.13, 0.12, 1.1, 0.16, 'd')
    for (const e of [-1, 1]) for (const s of [-1, 0, 1]) b.box(s * 1, 1.6, e * 3.5, 0.14, 1.1, 0.12, 'd')
    b.look('#5f7f86', { on: IRON, per: 0.3 }).soft(0, 2.7, 0, 2.5, 0.3, 7.8, 0.12).soft(0, 3, 0, 1.4, 0.26, 5.6, 0.1)
    b.look('#1b3a4c', { glow: 0.15 }).box(0, 1.6, 0, 1.9, 1.1, 6.6, '')
    b.look('#ffd58a', { glow: 1.3 }).ball(0, 1.2, 3.74, 0.2, 9)
    b.look('#e2674a').turned(0.6, 3.2, 1.4, [[0.15, 0], [0.12, 0.5], [0.2, 0.9]], 7)
    b.look('#efa05a').turned(-0.5, 3.2, -1.2, [[0.18, 0], [0.12, 0.4], [0.22, 0.8]], 7)
  })
}
