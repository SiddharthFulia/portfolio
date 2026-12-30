// Subway: the harbour town before sunrise. Out of the tunnel into the old
// station hall, down a street of narrow houses, through the harbour gate.
import { BRICK, CONCRETE, IRON, LEAF, PAVING, PLAIN, SLATE, TILE, WOOD } from '../grain'
import { along, arch, facing, gravel, lampPost, LONG, moved, pick, rails, random, rib, sleepers } from './parts'

export const PLATFORM = 0.95
export const LAMPS = [4.35, PLATFORM + 3.3, 12, -6]
const HALL = 46, GATE = 147
const EDGE = 3.42, BACK = 8.6
const HOUSES = [['#a05a48', BRICK], ['#c8ad83', PLAIN], ['#5d7a8c', PLAIN], ['#ddd0b8', PLAIN], ['#83917a', PLAIN], ['#b9694c', BRICK], ['#54646f', BRICK], ['#c98b6b', PLAIN]]
const LIT = ['#ffc67a', '#ffb765', '#ffd79a', '#f7a95c']
const CREAM = '#e6d9bf', IRONWORK = '#20424a', TOMATO = '#d9482f', DARK = '#20333c'

export default function city(b, glows, panes) {
  const r = random(4211)
  // the street is darker at its foot, as streets are
  const street = (x, y, z, up) => (up > 0.7 ? 1 : 0.72 + Math.min(0.28, Math.max(0, y - 0.4) * 0.05))
  b.tone = street

  gravel(b, 6, -LONG, 3.5, '#5d6068')
  sleepers(b, 6, -LONG, { color: '#6d5848' })
  rails(b, 6, -LONG)
  for (const side of [-1, 1]) platform(b, side)
  for (let z = LAMPS[3]; z > -LONG + 6; z -= LAMPS[2]) for (const side of [-1, 1]) {
    lampPost(b, side * LAMPS[0], z, PLATFORM)
    glows.push([side * LAMPS[0], LAMPS[1], z, 2.3, '#ffb566', 0.75])
  }
  hall(b, glows, panes, r)
  for (const side of [-1, 1]) {
    let z = -HALL - 1.2, i = side > 0 ? 3 : 0
    while (z > -GATE + 2) {
      const w = Math.min(4.6 + r() * 2.6, z + GATE - 1.4)
      if (w < 3.4) break
      b.at(facing(side, BACK, PLATFORM, z - w / 2), () => house(b, r, w - 0.05, HOUSES[(i += 1 + Math.floor(r() * 2)) % HOUSES.length], glows, side, z - w / 2))
      z -= w
    }
    things(b, r, side)
  }
  for (const z of [-58, -76, -112, -130]) garland(b, glows, z, z - 5 + r() * 10)
  footbridge(b, -95, glows)
  gate(b, glows)
  b.tone = null
}

function platform(b, side) {
  const at = side > 0 ? [EDGE, BACK] : [-BACK, -EDGE]
  b.look('#5fa596', { on: TILE, per: 1.1, glow: 0.22 }).face([at[0], -0.2, 6], [at[1], -0.2, 6], [at[1], PLATFORM, 6], [at[0], PLATFORM, 6])
  along(6, -LONG, 5, (z, d) => {
    const x = side * EDGE, out = side * (BACK - EDGE)
    b.look('#1c5a50', { on: TILE, per: 1.1, gloss: 0.5 }).box(x + side * 0.1, -0.25, z, 0.1, PLATFORM + 0.12, d, 'dbfu')
    b.look(CREAM, { on: PLAIN, gloss: 0.25 }).box(x + side * 0.12, PLATFORM - 0.13, z, 0.34, 0.15, d, 'bf')
    b.look(TOMATO, { on: PLAIN, gloss: 0.2 }).box(x + side * 0.42, PLATFORM - 0.02, z, 0.2, 0.035, d, 'dbf')
    b.look('#8d8d8b', { on: PAVING, per: 0.4, gloss: 0.42 }).face([Math.min(x, x + out), PLATFORM, z + d / 2], [Math.max(x, x + out), PLATFORM, z + d / 2], [Math.max(x, x + out), PLATFORM, z - d / 2], [Math.min(x, x + out), PLATFORM, z - d / 2])
  })
}

// ── The station hall: iron arches, glass between them, a clock ──
function hall(b, glows, panes, r) {
  const top = arch(BACK - 0.1, 4.6, 9.4, 18, 0.86)
  for (let z = 0; z >= -HALL; z -= HALL / 6) {
    b.look(IRONWORK, { on: IRON, per: 0.35 })
    rib(b, top, z, 0.24, 0.22)
    const low = arch(BACK - 0.95, 4.6, 8.55, 18, 0.86)
    rib(b, low, z, 0.1, 0.16)
    for (let i = 1; i < 18; i++) { const p = top[i], q = low[i + (i % 2 ? 0 : 0)], n = low[Math.min(18, i + 1)]; b.pipe([[p[0], p[1], z], [(i % 2 ? q : n)[0], (i % 2 ? q : n)[1], z]], 0.035, 4) }
    for (const side of [-1, 1]) {
      b.look(IRONWORK, { on: IRON, per: 0.35 }).turned(side * 7.9, PLATFORM, z, [[0.24, 0], [0.24, 0.3], [0.15, 0.45], [0.12, 2.8], [0.2, 3], [0.24, 3.2], [0.24, 3.65]], 10)
      b.look(CREAM, { glow: 0.05 }).turned(side * 7.9, PLATFORM + 2.75, z, [[0.17, 0], [0.17, 0.1]], 10)
    }
  }
  // long beams, and glass in the fields between them
  for (let i = 0; i < 18; i += 1) {
    const p = top[i], q = top[i + 1]
    if (i % 3 === 0) along(0, -HALL, 7.7, (z, d) => { b.look(IRONWORK).box(p[0], p[1], z, 0.1, 0.1, d, 'bf') })
    along(0, -HALL, 7.7, (z, d) => panes.look(i % 5 === 2 ? '#dff1ee' : '#9cc3c9').face([p[0], p[1] + 0.12, z + d / 2], [q[0], q[1] + 0.12, z + d / 2], [q[0], q[1] + 0.12, z - d / 2], [p[0], p[1] + 0.12, z - d / 2]))
  }
  for (const side of [-1, 1]) {
    b.at(facing(side, BACK, PLATFORM, -HALL / 2), () => {
      b.look('#8f5546', { on: BRICK, per: 0.42 }).box(0, 0, -0.5, HALL, 4.2, 1, 'dblr')
      b.look(CREAM, { on: PLAIN }).box(0, 0, 0.02, HALL, 0.55, 0.12, 'db').box(0, 3.62, 0.04, HALL, 0.28, 0.24, 'b')
      for (let i = 0; i < 9; i++) {
        const x = -HALL / 2 + (i + 0.5) * (HALL / 9), door = i % 3 === 1
        archWindow(b, x, door ? 0 : 0.85, door ? 1.5 : 1.35, door ? 3.1 : 2.35, pick(r, LIT), door ? 0.95 : 0.7)
        if (i % 3 === 2) board(b, x + 2.55, 1.5, r)
      }
    })
  }
  // the clock that everyone in town is late by
  const z = -27, y = 6.15
  b.look(IRONWORK, { on: IRON }).pipe([[0, 8.7, z], [0, y + 1, z]], 0.05, 6).pipe([[-0.55, 8.6, z], [0, y + 1.05, z]], 0.025, 5).pipe([[0.55, 8.6, z], [0, y + 1.05, z]], 0.025, 5)
  b.at(moved(0, y, z), () => {
    const ring = (rad, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * rad, Math.sin((i / n) * Math.PI * 2) * rad])
    b.look('#c39a4e', { gloss: 0.3 }).plate(ring(1.02), 0, 0.36, { back: true })
    for (const s of [1, -1]) b.at(moved(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
      b.look('#fff0cf', { glow: 0.75 }).plate(ring(0.9), 0.19, 0.02, { sides: false })
      b.look('#1a2c34')
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, l = i % 3 ? 0.1 : 0.2; b.plate([[-0.02, 0.62 + 0.2 - l], [0.02, 0.62 + 0.2 - l], [0.02, 0.82], [-0.02, 0.82]].map(([x, h]) => [x * Math.cos(a) + h * Math.sin(a), h * Math.cos(a) - x * Math.sin(a)]).reverse().reverse(), 0.21, 0.01, { sides: false }) }
      for (const [a, l, w] of [[Math.PI * 2 * (5.93 / 12), 0.46, 0.05], [Math.PI * 2 * (56 / 60), 0.7, 0.034]]) b.plate([[-w, -0.12], [w, -0.12], [w * 0.5, l], [-w * 0.5, l]].map(([x, h]) => [x * Math.cos(a) + h * Math.sin(a), h * Math.cos(a) - x * Math.sin(a)]), 0.22, 0.01, { sides: false })
    })
  })
  glows.push([0, y, z, 3.4, '#ffd591', 0.55])
}

function archWindow(b, x, y, w, h, light, shine) {
  const line = [...arch(w / 2, h - w / 2, h, 8).map(([px, py]) => [x + px, y + py])]
  b.look(light, { glow: shine }).plate([[x + w / 2, y], ...line.slice().reverse(), [x - w / 2, y]], 0.02, 0.02, { sides: false })
  b.look(CREAM, { on: PLAIN })
  rib(b, line, 0.1, 0.14, 0.2, 'fio')
  for (const s of [-1, 1]) b.box(x + s * (w / 2 + 0.07), y, 0.1, 0.14, h - w / 2, 0.2, 'db')
  b.look(DARK).box(x, y, 0.05, 0.05, h - 0.05, 0.05, 'dbu').box(x, y + h * 0.42, 0.05, w, 0.05, 0.05, 'blr')
  for (const s of [-1, 1]) b.box(x + s * w * 0.27, y, 0.045, 0.03, h - w * 0.36, 0.04, 'dbu')
}

// Posters without a word on them: a violin, a ship, a sun.
function board(b, x, y, r) {
  b.look(DARK).box(x, y - 0.75, 0.06, 1.16, 1.62, 0.08, 'b')
  const paper = pick(r, ['#e9c46a', '#d9482f', '#7fb7ad', '#ecdfc6'])
  b.look(paper, { glow: 0.08 }).box(x, y - 0.68, 0.1, 1.02, 1.48, 0.02, 'b')
  const disc = (cx, cy, rad, color, z) => b.look(color, { glow: 0.06 }).plate(Array.from({ length: 16 }, (_, i) => [cx + Math.cos((i / 16) * Math.PI * 2) * rad, cy + Math.sin((i / 16) * Math.PI * 2) * rad]), z, 0.01, { sides: false })
  disc(x, y + 0.2, 0.3, paper === '#d9482f' ? '#ecdfc6' : '#d9482f', 0.12)
  b.look('#1d3a44').plate([[x - 0.42, y - 0.42], [x + 0.42, y - 0.42], [x + 0.3, y - 0.22], [x - 0.3, y - 0.22]], 0.125, 0.01, { sides: false }).box(x - 0.01, y - 0.2, 0.125, 0.03, 0.5, 0.01, 'b')
}

// ── A narrow house: a shop below, windows above, a gable ──
function house(b, r, w, [color, on], glows, side, z) {
  const floors = 2 + Math.floor(r() * 2.6), storey = 2.55, shop = 3, high = shop + floors * storey, trim = pick(r, [CREAM, '#f0e6d2', '#c9bda3'])
  b.look(color, { on, per: on === BRICK ? 0.42 : 0.3 }).box(0, 0, -3, w, high, 6, 'db')
  // the shop
  b.look(pick(r, ['#1f4a4a', '#6c2f2a', '#27384a', '#4a4030', '#355044']), { on: WOOD, per: 0.5 }).box(0, 0, 0.06, w - 0.2, shop - 0.12, 0.12, 'db')
  const door = r() < 0.5 ? -1 : 1, dx = door * (w / 2 - 0.85), light = pick(r, LIT)
  b.look(light, { glow: 0.95 }).box(-door * 0.6, 0.62, 0.14, w - 2.3, 1.62, 0.02, 'b')
  b.look(trim)
  for (const e of [-1, 0, 1]) b.box(-door * 0.6 + e * (w - 2.3) / 2, 0.55, 0.17, 0.07, 1.74, 0.08, 'db')
  b.box(-door * 0.6, 0.5, 0.2, w - 2.1, 0.09, 0.18, 'b')
  b.fine(() => goods(b, r, -door * 0.6, w - 2.5))
  b.look('#2b1f1c').box(dx, 0, 0.13, 0.95, 2.1, 0.06, 'db')
  b.look(light, { glow: 0.8 }).box(dx, 1.05, 0.17, 0.62, 0.85, 0.02, 'b')
  // the awning, in stripes
  if (r() < 0.72) {
    const n = Math.round((w - 0.8) / 0.42), a = (w - 0.6) / n, hue = pick(r, [TOMATO, '#2d7d78', '#e0a23c', '#3f6484'])
    for (let i = 0; i < n; i++) {
      const x0 = -(w - 0.6) / 2 + i * a, x1 = x0 + a
      b.look(i % 2 ? CREAM : hue, { on: PLAIN }).face([x0, 2.32, 1.12], [x1, 2.32, 1.12], [x1, 2.78, 0.12], [x0, 2.78, 0.12])
      b.face([x0, 2.12, 1.13], [x1, 2.12, 1.13], [x1, 2.32, 1.12], [x0, 2.32, 1.12])
      b.look('#6d5a48').face([x1, 2.31, 1.12], [x0, 2.31, 1.12], [x0, 2.77, 0.12], [x1, 2.77, 0.12])
    }
  }
  b.look(trim, { on: PLAIN }).box(0, shop - 0.14, 0.1, w, 0.22, 0.3, 'b')
  // the windows
  const across = w > 5.6 ? 3 : 2, gap = (w - 0.5) / across
  for (let f = 0; f < floors; f++) {
    const y = shop + f * storey + 0.62, tall = f === floors - 1 ? 1.25 : 1.5, balcony = f === 0 && r() < 0.35
    for (let i = 0; i < across; i++) window(b, r, -((across - 1) / 2) * gap + i * gap, y, 0.98, tall, trim, balcony)
    if (balcony) {
      b.look('#26343b').box(0, y - 0.55, 0.42, w - 1, 0.08, 0.84, 'b').box(0, y + 0.36, 0.8, w - 1, 0.05, 0.05, 'b')
      b.fine(() => { for (let x = -(w - 1) / 2; x <= (w - 1) / 2; x += 0.19) b.box(x, y - 0.5, 0.8, 0.025, 0.88, 0.025, 'dbu') })
    }
  }
  gable(b, r, w, high, color, on, trim)
  if (r() < 0.6) b.look('#2a3b42').box((w / 2 - 0.12) * -door, 2.9, 0.1, 0.08, high - 2.9, 0.08, 'db')
  // a round sign on an iron arm
  if (r() < 0.6) {
    const x = dx - door * 0.9
    b.look('#1c2a30').box(x, 3.42, 0.62, 0.04, 0.04, 1.05, 'b')
    b.at(moved(x, 2.98, 0.86, Math.PI / 2), () => {
      const ring = Array.from({ length: 18 }, (_, i) => [Math.cos((i / 18) * Math.PI * 2) * 0.36, Math.sin((i / 18) * Math.PI * 2) * 0.36])
      b.look(pick(r, ['#e0a23c', TOMATO, '#2d7d78', CREAM]), { glow: 0.16 }).plate(ring, 0, 0.07, { back: true })
      b.look('#1c2a30').plate([[-0.18, -0.1], [0.18, -0.1], [0.1, 0.16], [-0.1, 0.16]], 0.04, 0.012, { sides: false })
    })
  }
  if (r() < 0.5) glows.push([side * (BACK - 0.4), PLATFORM + 1.5, z, 4.2, light, 0.2])
}

function window(b, r, x, y, w, h, trim, plain) {
  const lit = r() < 0.52
  if (lit) {
    b.look(pick(r, LIT), { glow: 0.55 + r() * 0.5 }).box(x, y, 0.02, w, h, 0.02, 'b')
    const cloth = r()
    if (cloth < 0.5) for (const s of [-1, 1]) b.look('#d98a55', { glow: 0.3 }).box(x + s * w * 0.38, y, 0.035, w * 0.24, h, 0.01, 'b')
    else if (cloth < 0.7) b.look('#7a4a30', { glow: 0.1 }).box(x + 0.12, y, 0.034, 0.3, h * 0.5, 0.01, 'b').ball(x + 0.12, y + h * 0.58, 0, 0.13, 8)
  } else b.look('#2b4a59', { gloss: 0.9 }).box(x, y, 0.02, w, h, 0.02, 'b')
  b.look(trim)
  b.fine(() => b.box(x, y, 0.05, 0.05, h, 0.04, 'db').box(x, y + h * 0.62, 0.05, w, 0.05, 0.04, 'blr'))
  for (const s of [-1, 1]) b.box(x + s * (w / 2 + 0.045), y - 0.02, 0.07, 0.09, h + 0.06, 0.14, 'db')
  b.box(x, y + h, 0.09, w + 0.3, 0.13, 0.2, 'b').box(x, y - 0.1, 0.12, w + 0.26, 0.1, 0.26, 'b')
  if (!plain && r() < 0.32) {
    b.look('#7d4a34').box(x, y - 0.02, 0.2, w * 0.86, 0.17, 0.16, 'db')
    b.fine(() => {
      for (let i = 0; i < 5; i++) b.look(pick(r, ['#5c8a55', '#6f9a5a', '#4a7a55']), { on: LEAF, sway: 0.01 }).bead(x - w * 0.34 + i * w * 0.17, y + 0.2 + r() * 0.05, 0.22, 0.13 + r() * 0.05, 0.16)
      if (r() < 0.7) for (let i = 0; i < 5; i++) b.look(pick(r, ['#f0b7a0', TOMATO, '#f2dc9a'])).bead(x - w * 0.36 + r() * w * 0.72, y + 0.29 + r() * 0.08, 0.31, 0.05)
    })
  }
}

// What stands in a shop window: bread, bottles, hats.
function goods(b, r, x, w) {
  const kind = Math.floor(r() * 3)
  b.look('#6b4630', { glow: 0.12 }).box(x, 1.32, 0.17, w, 0.04, 0.05, 'b')
  for (let i = 0; i * 0.4 < w - 0.3; i++) for (const y of [0.62, 1.36]) {
    const at = x - w / 2 + 0.3 + i * 0.4
    if (kind === 0) b.look(pick(r, ['#8a4a20', '#a8662e', '#7a3d1c']), { glow: 0.16 }).bead(at, y + 0.08, 0.19, 0.15, 0.09)
    else if (kind === 1) b.look(pick(r, ['#2f5d50', '#6b2b2a', '#2f4d6b', '#7a5a22']), { glow: 0.16 }).turned(at, y, 0.19, [[0.065, 0], [0.065, 0.24], [0.022, 0.32], [0.022, 0.42]], 4)
    else b.look(pick(r, ['#4a2d2a', '#20333c', '#8a5a34']), { glow: 0.12 }).box(at, y, 0.18, 0.24, 0.16 + r() * 0.3, 0.05, 'b')
  }
}

function gable(b, r, w, y, color, on, trim) {
  const kind = Math.floor(r() * 3), roof = pick(r, ['#4b5a66', '#8a4636', '#5b4a48'])
  if (kind === 0) { // steps
    const n = 4, h = 0.62
    for (let i = 0; i < n; i++) { const k = w * (1 - (i + 1) / (n + 1.2)); b.look(color, { on, per: on === BRICK ? 0.42 : 0.3 }).box(0, y + i * h, -0.35, k, h, 0.7, 'd'); b.look(trim).box(0, y + (i + 1) * h - 0.02, -0.33, k + 0.1, 0.1, 0.84, 'd') }
    ridge(b, w, y, n * h - 0.4, roof)
    archWindowSmall(b, 0, y + 0.35)
  } else if (kind === 1) { // a point
    const h = w * 0.55
    b.look(color, { on, per: on === BRICK ? 0.42 : 0.3 }).plate([[-w / 2, y], [w / 2, y], [0, y + h]], -0.05, 0.1, { sides: false })
    for (const s of [-1, 1]) b.look(trim).pipe([[s * (w / 2 + 0.12), y - 0.05, 0.06], [0, y + h + 0.1, 0.06]], 0.09, 4)
    ridge(b, w, y, h, roof)
    archWindowSmall(b, 0, y + 0.4)
  } else { // a cornice, and a roof with a window in it
    b.look(trim).box(0, y, 0.05, w + 0.16, 0.32, 0.5, 'd')
    b.look(roof, { on: SLATE, per: 0.45 }).face([-w / 2, y + 0.3, -0.1], [w / 2, y + 0.3, -0.1], [w / 2 - 0.3, y + 2.3, -1.5], [-w / 2 + 0.3, y + 2.3, -1.5])
    b.look(color, { on: PLAIN }).box(0, y + 0.5, -0.6, 1.2, 1.35, 0.9, 'db')
    b.look(pick(r, LIT), { glow: 0.7 }).box(0, y + 0.72, -0.12, 0.72, 0.9, 0.02, 'b')
    b.look(trim).box(0, y + 1.82, -0.5, 1.5, 0.14, 1.2, 'd').box(0, y + 0.7, -0.1, 0.05, 0.95, 0.05, 'db')
  }
  b.look('#7a4034', { on: BRICK, per: 0.42 }).box(w * 0.3, y + 0.6, -2.4, 0.62, 2.3, 0.5, 'd')
  for (const s of [-0.14, 0.14]) b.look('#b06a4a').turned(w * 0.3 + s, y + 2.9, -2.4, [[0.09, 0], [0.075, 0.36]], 6)
}
function ridge(b, w, y, h, roof) {
  for (const s of [-1, 1]) {
    const foot = [s * (w / 2 + 0.1), y - 0.1], top = [0, y + h]
    const p = [foot[0], foot[1], -0.1], q = [foot[0], foot[1], -6], t = [top[0], top[1], -6], u = [top[0], top[1], -0.1]
    b.look(roof, { on: SLATE, per: 0.45 })
    if (s > 0) b.face(p, q, t, u); else b.face(q, p, u, t)
  }
}
const archWindowSmall = (b, x, y) => {
  b.look('#ffc67a', { glow: 0.6 }).plate(Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 14) * Math.PI * 2) * 0.32, y + 0.35 + Math.sin((i / 14) * Math.PI * 2) * 0.32]), 0.01, 0.02, { sides: false })
  b.look(CREAM).box(x, y + 0.03, 0.03, 0.04, 0.64, 0.03, 'db').box(x, y + 0.33, 0.03, 0.64, 0.04, 0.03, 'b')
}

// ── What stands on the platforms ──
function things(b, r, side) {
  const x = (at) => side * at
  for (let z = -12; z > -GATE + 4; z -= 6) {
    const k = r(), at = z + r() * 2 - 1
    if (Math.abs(((z - LAMPS[3]) % LAMPS[2])) < 1.5) continue
    if (z < -HALL && k < 0.4) tree(b, x(6.5), at, r)
    else if (k < 0.62) bench(b, side, 6.2, at)
    else if (k < 0.82) luggage(b, x(5.4 + r()), at, r)
    else if (z < -HALL) column(b, x(5.6), at, r)
  }
}
function tree(b, x, z, r) {
  b.look('#c9bda3', { on: CONCRETE }).turned(x, PLATFORM, z, [[0.62, 0], [0.7, 0.42], [0.6, 0.44], [0.58, 0.34]], 12)
  b.look('#5a4636', { on: WOOD }).turned(x, PLATFORM + 0.3, z, [[0.13, 0], [0.08, 1.1], [0.05, 2.2]], 7)
  for (const [dx, y, dz, s] of [[0, 2.85, 0, 0.95], [0.5, 2.45, 0.2, 0.62], [-0.45, 2.5, -0.25, 0.66], [0.1, 3.5, 0.1, 0.6]]) b.look(pick(r, ['#4f8a63', '#437a5c', '#5f9a68']), { on: LEAF, per: 0.6, sway: 0.035 }).ball(x + dx, PLATFORM + y, z + dz, s, 11, 0.9)
}
function bench(b, side, x, z) {
  b.at(facing(side, x, PLATFORM, z), () => {
    b.look('#1d2f36', { on: IRON })
    for (const s of [-0.8, 0.8]) b.box(s, 0, 0, 0.07, 0.45, 0.5, 'd').box(s, 0.45, -0.24, 0.07, 0.5, 0.07, 'd')
    b.look('#a8673c', { on: WOOD, per: 0.8 })
    for (const zz of [-0.12, 0.05, 0.22]) b.soft(0, 0.45, zz, 2, 0.05, 0.14, 0.015)
    for (const y of [0.64, 0.82]) b.soft(0, y, -0.24, 2, 0.13, 0.05, 0.015)
  })
}
function luggage(b, x, z, r) {
  let y = PLATFORM
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) {
    const w = 0.95 - i * 0.17 + r() * 0.1, h = 0.3 + r() * 0.1, hue = pick(r, ['#8a4b2c', '#2d6a68', '#c08a3e', '#7a2f2a', '#3f566b'])
    b.at(moved(x + (r() - 0.5) * 0.1, y, z, (r() - 0.5) * 0.7), () => {
      b.look(hue, { on: PLAIN, gloss: 0.12 }).soft(0, 0, 0, w, h, 0.5, 0.05)
      b.look('#e3c796').box(-w * 0.28, -0.002, 0, 0.06, h + 0.008, 0.512, 'd').box(w * 0.28, -0.002, 0, 0.06, h + 0.008, 0.512, 'd')
    })
    y += h
  }
}
function column(b, x, z, r) { // a round pillar for posters
  b.look('#1f4a4a', { on: PLAIN }).turned(x, PLATFORM, z, [[0.62, 0], [0.62, 0.25], [0.52, 0.32], [0.52, 2.6]], 16)
  const papers = ['#e9c46a', TOMATO, '#ecdfc6', '#7fb7ad', '#e58d5d']
  for (let i = 0; i < 6; i++) { b.look(papers[(i + Math.floor(r() * 2)) % 5], { glow: 0.06 }).turned(x, PLATFORM + 0.55 + (i % 2) * 0.12, z, [[0.535, 0], [0.535, 1.5]], 3, i * 1.047, i * 1.047 + 0.92) }
  b.look('#1f4a4a').turned(x, PLATFORM + 2.55, z, [[0.6, 0], [0.68, 0.12], [0.5, 0.3], [0.2, 0.55], [0.05, 0.62], [0.05, 0.85]], 16)
}

// ── Over the track ──
function garland(b, glows, z0, z1) {
  const n = 18, y = 7.4
  const at = (i) => { const t = i / n, k = t - 0.5; return [-BACK + t * BACK * 2, y - 1.5 + k * k * 6, z0 + (z1 - z0) * t] }
  b.look('#152229').pipe(Array.from({ length: n + 1 }, (_, i) => at(i)), 0.018, 4)
  for (let i = 1; i < n; i++) {
    const [x, h, z] = at(i)
    if (i % 3 === 0) { b.look(['#ffb45c', '#ff8a5c', '#ffe0a0'][(i / 3) % 3], { glow: 0.9 }).turned(x, h - 0.5, z, [[0.06, 0], [0.19, 0.09], [0.22, 0.2], [0.19, 0.31], [0.06, 0.4]], 9); glows.push([x, h - 0.3, z, 1.2, '#ffb566', 0.5]) } else b.look('#ffe6b0', { glow: 1.6 }).bead(x, h - 0.08, z, 0.06)
  }
}
function footbridge(b, z, glows) {
  const y = 5.3
  b.look('#2b5a5c', { on: IRON, per: 0.35 })
  for (const e of [-1.1, 1.1]) {
    b.box(0, y, z + e, BACK * 2, 0.26, 0.14).box(0, y + 1.3, z + e, BACK * 2, 0.12, 0.12)
    for (let x = -8; x < 8; x += 1.6) b.pipe([[x, y + 0.2, z + e], [x + 1.6, y + 1.35, z + e]], 0.045, 4).pipe([[x + 1.6, y + 0.2, z + e], [x, y + 1.35, z + e]], 0.045, 4)
  }
  b.look('#6d5848', { on: WOOD }).box(0, y + 0.1, z, BACK * 2, 0.1, 2.1, '')
  for (const side of [-1, 1]) {
    b.look('#2b5a5c', { on: IRON, per: 0.35 }).box(side * 7.7, PLATFORM, z - 0.9, 0.3, y - PLATFORM, 0.3).box(side * 7.7, PLATFORM, z + 0.9, 0.3, y - PLATFORM, 0.3)
    b.look('#ffd9a0', { glow: 1.3 }).ball(side * 2.1, y - 0.24, z + 1.1, 0.14, 8)
    glows.push([side * 2.1, y - 0.24, z + 1.2, 1.5, '#ffb566', 0.6])
  }
}

// ── The harbour gate: behind it is the bridge ──
function gate(b, glows) {
  const z = -GATE - 4.5, deep = 9, way = arch(4.75, 3.6, 7.6, 14)
  const stone = { on: BRICK, per: 0.2 }
  b.look('#b3a07f', stone)
  for (const face of [1, -1]) b.at(moved(0, 0, z, face > 0 ? 0 : Math.PI), () => {
    const at = deep / 2
    b.band(way.map(([x, y]) => [x, y, at]), way.map(([x, y], i) => [x * 1.45, i === 0 || i === 14 ? 3.6 : Math.max(y + 2.4, 8), at]))
    for (const s of [-1, 1]) b.box(s * 5.8, -0.2, at - 0.5, 2.1, 3.8, 1, 'dbu')
    b.look('#d8c8a4', stone)
    rib(b, way, at + 0.06, 0.55, 0.2, 'fo')
    b.look('#b3a07f', stone).box(0, 9.4, at - 0.8, 13, 2.6, 1.6, 'db')
    for (let x = -6; x <= 6; x += 1.5) b.box(x, 12, at - 0.5, 0.8, 0.7, 0.9, 'd')
    for (const s of [-1, 1]) { b.look(TOMATO, { on: PLAIN, sway: 0.03 }).face([s * 3.4 - 0.55, 8.1, at + 0.12], [s * 3.4 + 0.55, 8.1, at + 0.12], [s * 3.4 + 0.55, 10.9, at + 0.08], [s * 3.4 - 0.55, 10.9, at + 0.08]); b.look('#b3a07f', stone) }
  })
  b.look('#8a7a60', stone).band(way.map(([x, y]) => [x, y, z + deep / 2]), way.map(([x, y]) => [x, y, z - deep / 2]), true)
  for (const s of [-1, 1]) {
    b.look('#8a7a60', stone).box(s * 5.2, PLATFORM - 0.1, z, 0.9, 2.9, deep, 'db')
    b.look('#a8957a', stone).turned(s * 8.6, -2, z, [[2.7, 0], [2.6, 6], [2.5, 14], [2.9, 14.4], [2.9, 15.6]], 18)
    b.look('#3f5f6b', { on: SLATE, per: 0.5 }).turned(s * 8.6, 13.5, z, [[3.2, 0], [1.4, 3.4], [0.05, 6.4]], 18)
    for (const y of [5, 9]) b.look('#ffc67a', { glow: 0.8 }).at(moved(s * 8.6, y, z + 2.55), () => b.box(0, 0, 0, 0.4, 1.3, 0.08, 'b'))
    b.look('#a8957a', stone).box(s * 26, -2, z - 2, 32, 10, 3, 'db')
    b.look('#ffd9a0', { glow: 1.4 }).ball(s * 4.1, 3.6, z + deep / 2 + 0.3, 0.2, 9)
    glows.push([s * 4.1, 3.6, z + deep / 2 + 0.4, 2, '#ffb566', 0.7])
  }
}
