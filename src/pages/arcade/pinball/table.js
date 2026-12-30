// The table "Day and night" and the café it stands in, seen from straight
// above: everything that never moves. Painted once per size of the stage.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { BUMPERS, FLIPPERS, H, SLINGS, W } from './rules.js'

const TAU = Math.PI * 2
export const SUN = [W / 2, 430] // the sign in the middle, with the dial round it

// The lamps under the wood. `lane` ones stay lit once a ball has passed.
export const DIAL = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU - Math.PI / 2; return { x: SUN[0] + Math.cos(a) * 80, y: SUN[1] + Math.sin(a) * 80, a } })
export const STARS = [-28, 0, 28].map((dx) => ({ x: SUN[0] + dx, y: 322 }))
const left = [[50, 250, 0], [50, 290, 0], [50, 330, 0], [50, 370, 0], [50, 500, 0], [112, 322, 0.35], [122, 82, -0.9], [66, 116, -0.35]]
export const LANES = [...left.map(([x, y, turn]) => ({ x, y, turn, day: true })), ...left.map(([x, y, turn]) => ({ x: W - x, y, turn: -turn, day: false }))]

export const COLOURS = {
  cream: '#f4e3bd', wheat: '#e8c98c', honey: '#dd9f4d', red: '#cc3d26', wine: '#7d2015',
  night: '#13203f', blue: '#213868', pale: '#e8edf8', gold: '#f2b53f', brass: '#c08a34',
}
const { cream, wheat, honey, red, wine, night, blue, pale, gold, brass } = COLOURS

const px = (g) => g.getTransform().a
// Shadows do not follow the scale of the picture by themselves.
const shadow = (g, x, y, blur, alpha = 0.5) => { const k = px(g); g.shadowColor = `rgba(12,6,3,${alpha})`; g.shadowOffsetX = x * k; g.shadowOffsetY = y * k; g.shadowBlur = blur * k }
const noShadow = (g) => { g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0 }
const poly = (g, points, close = false) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath() }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
const across = (g, x0, y0, x1, y1, stops) => { const s = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }

const ARCH = [[20, 60], [60, 30], [130, 15], [W - 130, 15], [W - 60, 30], [W - 20, 60]]
const field = (g) => poly(g, [[20, H + 40], ...ARCH, [W - 20, H + 40]], true)

export function starShape(g, x, y, r, points = 5, inner = 0.42, turn = -Math.PI / 2) {
  g.beginPath()
  for (let i = 0; i < points * 2; i++) { const a = turn + (i * Math.PI) / points, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) }
  g.closePath()
}
export const arrowShape = (g) => { g.beginPath(); g.moveTo(0, -11); g.lineTo(9, 6); g.lineTo(0, 1.5); g.lineTo(-9, 6); g.closePath() }

function grain(g, x, y, w, h, colour, lines, seed) {
  const next = seeded(seed)
  g.strokeStyle = colour
  for (let i = 0; i < lines; i++) {
    const at = x + next() * w, bend = (next() - 0.5) * 9
    g.globalAlpha = 0.25 + next() * 0.75
    g.lineWidth = 0.4 + next() * 1.1
    g.beginPath(); g.moveTo(at, y); g.bezierCurveTo(at + bend, y + h * 0.3, at - bend, y + h * 0.7, at + bend * 0.5, y + h); g.stroke()
  }
  g.globalAlpha = 1
}

/* ── The sign, and what is printed on the wood ───────────────── */
function sign(g) {
  const [x, y] = SUN
  // pointed rays: gold by day, silver by night
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU + TAU / 48, day = Math.cos(a) < 0, r = i % 2 ? 62 : 68
    g.fillStyle = day ? (i % 2 ? honey : red) : (i % 2 ? '#8fa3cc' : pale)
    g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
    g.lineTo(x + Math.cos(a + 0.12) * 50, y + Math.sin(a + 0.12) * 50); g.lineTo(x + Math.cos(a - 0.12) * 50, y + Math.sin(a - 0.12) * 50); g.fill()
  }
  g.fillStyle = wine; disc(g, x, y, 53); g.fill()
  g.strokeStyle = gold; g.lineWidth = 2.4; disc(g, x, y, 51); g.stroke()
  const R = 46
  g.save(); disc(g, x, y, R); g.clip()
  const moon = g.createRadialGradient(x + 18, y - 14, 4, x + 6, y, 56)
  moon.addColorStop(0, '#ffffff'); moon.addColorStop(0.5, '#cfd9ec'); moon.addColorStop(1, '#7f92bd')
  g.fillStyle = moon; g.fillRect(x - R, y - R, R * 2, R * 2)
  g.fillStyle = 'rgba(90,110,156,0.38)'
  for (const [cx, cy, r] of [[16, -20, 7.5], [33, 2, 4.5], [8, 20, 6], [19, 9, 3.2], [27, 24, 3.8], [0, -2, 3], [29, -27, 3]]) { disc(g, x + cx, y + cy, r); g.fill() }
  // the moon stands before the sun
  g.beginPath(); g.rect(x - R - 1, y - R - 1, R * 2 + 2, R * 2 + 2); g.arc(x + 27, y - 3, 44, 0, TAU, true)
  const sun = g.createRadialGradient(x - 26, y - 14, 3, x - 16, y, 60)
  sun.addColorStop(0, '#fff0ba'); sun.addColorStop(0.4, gold); sun.addColorStop(1, '#c9622a')
  g.fillStyle = sun; g.fill()
  g.clip()
  g.strokeStyle = 'rgba(160,70,20,0.42)'; g.lineWidth = 1.3
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x - 30, y, 7 + i * 6.5, 0, TAU); g.stroke() }
  g.restore()
  g.save(); disc(g, x, y, R); g.clip(); g.lineWidth = 2; g.strokeStyle = wine; disc(g, x + 27, y - 3, 44); g.stroke(); g.restore()
}

const HILLS = [
  { line: (x) => 545 - 20 * Math.sin((x - 20) / 52) - 7 * Math.sin(x / 17), day: '#e2a55c', dark: '#29457d' },
  { line: (x) => 566 - 12 * Math.sin((x + 60) / 40) - 4 * Math.sin(x / 12), day: '#cc7238', dark: '#1a2f5b' },
  { line: (x) => 596 - 9 * Math.sin((x + 10) / 46), day: '#9c4123', dark: '#0f1c3a' },
]
function land(g, day) {
  const x = (v) => (day ? v : W - v) // the same country, mirrored
  HILLS.forEach(({ line, day: warm, dark }, i) => {
    g.fillStyle = day ? warm : dark
    g.beginPath(); g.moveTo(x(0), H + 40)
    for (let v = 0; v <= W / 2 + 2; v += 6) g.lineTo(x(v), line(v))
    g.lineTo(x(W / 2 + 2), H + 40); g.fill()
    if (i === 0) {
      // a village on the far hill
      for (const [hx, w, h, roof] of [[151, 11, 12, 7], [163, 9, 17, 6], [173, 13, 10, 7], [187, 8, 22, 9], [196, 12, 12, 7]]) {
        const y = line(hx + w / 2) + 5, at = day ? hx : W - hx - w
        g.fillStyle = day ? '#fbeccb' : '#0d1833'; g.fillRect(at, y - h, w, h)
        g.fillStyle = day ? red : '#3a5796'; g.beginPath(); g.moveTo(at - 1.5, y - h); g.lineTo(at + w / 2, y - h - roof); g.lineTo(at + w + 1.5, y - h); g.fill()
        g.fillStyle = day ? '#b87840' : '#ffd36b'
        for (let k = 0; k * 6 + 6 < h; k++) g.fillRect(at + w / 2 - 1.4, y - h + 3 + k * 6, 2.8, 3)
      }
    }
    if (i === 1) for (const t of [98, 107, 118, 176, 186]) { // cypresses
      const y = line(t) + 2
      g.fillStyle = day ? '#4f6b3a' : '#0c1730'
      g.beginPath(); g.ellipse(x(t), y - 10, 3.1, 11, 0, 0, TAU); g.fill()
    }
  })
}

function print(g) {
  const next = seeded(23)
  // day on the left, night on the right, and the wood shows through both
  for (const day of [true, false]) {
    g.save()
    g.beginPath(); g.rect(day ? 0 : W / 2, 0, W / 2, H + 40); g.clip()
    g.globalAlpha = day ? 0.62 : 0.95
    g.fillStyle = day ? across(g, 0, 0, 0, H, [[0, '#ef9d54'], [0.3, '#f6cf8c'], [0.7, cream]]) : across(g, 0, 0, 0, H, [[0, '#0c1530'], [0.55, '#1a2d5a'], [1, blue]])
    g.fillRect(0, 0, W, H + 40)
    g.globalAlpha = day ? 0.6 : 0.5
    for (let i = 0; i < 14; i++) {
      const a = (day ? Math.PI / 2 : -Math.PI / 2) + (i / 14) * Math.PI
      g.fillStyle = day ? (i % 2 ? '#e08a3f' : '#fbe7bd') : (i % 2 ? '#0d1836' : '#2a4580')
      g.globalAlpha = day ? (i % 2 ? 0.5 : 0.42) : (i % 2 ? 0.55 : 0.34)
      g.beginPath(); g.moveTo(...SUN); g.arc(...SUN, 640, a, a + Math.PI / 14); g.fill()
    }
    g.globalAlpha = 1
    land(g, day)
    g.restore()
  }
  // night: stars, a constellation on each side of the lane, the phases of the moon
  g.save()
  g.beginPath(); g.rect(W / 2 + 2, 0, W, H); g.clip()
  for (let i = 0; i < 80; i++) {
    const x = W / 2 + next() * 200, y = 20 + next() * 480, big = next()
    g.globalAlpha = 0.35 + next() * 0.6; g.fillStyle = big > 0.6 ? '#ffe9b8' : pale
    if (big > 0.88) { starShape(g, x, y, 3.6, 4, 0.24); g.fill() } else { disc(g, x, y, 0.5 + big * 0.8); g.fill() }
  }
  g.globalAlpha = 1
  for (const c of [[[322, 262], [338, 246], [352, 256], [345, 278], [362, 292], [331, 284]], [[228, 86], [246, 74], [268, 78], [284, 66], [262, 98]]]) {
    g.strokeStyle = 'rgba(232,237,248,0.34)'; g.lineWidth = 0.8; poly(g, c); g.stroke()
    g.fillStyle = '#ffe9b8'; for (const [x, y] of c) { starShape(g, x, y, 3.2, 4, 0.28); g.fill() }
  }
  g.restore()
  const [sx, sy] = SUN
  for (let i = 0; i < 3; i++) {
    const a = -0.8 + i * 0.38, r = 128
    for (const side of [1, -1]) {
      const x = sx + side * Math.cos(a) * r, y = sy + Math.sin(a) * r
      if (side > 0) {
        g.fillStyle = '#0b142c'; disc(g, x, y, 8.4); g.fill()
        g.save(); disc(g, x, y, 7.2); g.clip(); g.fillStyle = pale; g.fillRect(x - 8, y - 8, 16, 16)
        g.fillStyle = '#0b142c'; disc(g, x + 4 + i * 4.2, y, 7.6); g.fill(); g.restore()
      } else {
        g.fillStyle = red; starShape(g, x, y, 6.4 + i * 1.1, 8 + (i % 2) * 2, 0.62); g.fill()
        g.fillStyle = '#ffe3a0'; disc(g, x, y, 3.2); g.fill()
      }
    }
  }
  // clouds and birds by day
  const cloud = (x, y, k) => { for (const [c, dy] of [['#d98b4a', 2.5], ['#fff6e2', 0]]) { g.fillStyle = c; g.beginPath(); for (const [ox, oy, r] of [[-15, 1, 7], [-5, -5, 9.5], [8, -3, 8], [17, 2, 6]]) { g.moveTo(x + ox * k + r * k, y + oy * k + dy); g.arc(x + ox * k, y + oy * k + dy, r * k, 0, TAU) } g.fill(); g.fillRect(x - 15 * k, y + dy, 32 * k, 7.6 * k) } }
  g.globalAlpha = 0.9
  cloud(103, 262, 0.95); cloud(96, 396, 0.7); cloud(178, 92, 0.72)
  g.globalAlpha = 1
  g.strokeStyle = wine; g.lineWidth = 1.5; g.lineCap = 'round'
  for (const [x, y] of [[74, 446], [86, 438], [148, 52]]) { g.beginPath(); g.moveTo(x - 6, y - 2); g.quadraticCurveTo(x - 3, y - 5, x, y); g.quadraticCurveTo(x + 3, y - 5, x + 6, y - 2); g.stroke() }
  // the line between day and night
  g.strokeStyle = gold; g.lineWidth = 1.6; poly(g, [[W / 2, 15], [W / 2, SUN[1] - 68]]); g.stroke(); poly(g, [[W / 2, SUN[1] + 68], [W / 2, H + 40]]); g.stroke()
  sign(g)
}

/* ── Lamps that are off ──────────────────────────────────────── */
const socket = (g, day, shape) => {
  g.fillStyle = day ? '#8d5423' : '#070d1f'; shape(1.9); g.fill()
  g.fillStyle = day ? '#c9945a' : '#34497c'; shape(0); g.fill()
}
function lamps(g) {
  for (const { x, y } of DIAL) {
    const day = x < W / 2 - 1
    socket(g, day, (more) => disc(g, x, y, 6 + more))
    g.fillStyle = 'rgba(255,255,255,0.16)'; disc(g, x - 1.6, y - 1.8, 2.4); g.fill()
  }
  for (const { x, y } of STARS) socket(g, x < W / 2, (more) => starShape(g, x, y, 10.5 + more * 1.5))
  for (const { x, y, turn, day } of LANES) {
    g.save(); g.translate(x, y); g.rotate(turn)
    socket(g, day, (more) => { const k = 1 + more * 0.13; g.save(); g.scale(k, k); arrowShape(g); g.restore() })
    g.restore()
  }
}

/* ── Metal, rubber, enamel ───────────────────────────────────── */
function rail(g, points, thick = 1) {
  g.lineCap = g.lineJoin = 'round'
  const line = (dx, dy, colour, width) => { g.strokeStyle = colour; g.lineWidth = width * thick; poly(g, points.map(([x, y]) => [x + dx, y + dy])); g.stroke() }
  shadow(g, 4, 7, 5, 0.55); line(0, 0, '#20242e', 7.4); noShadow(g)
  line(0, 0, '#75808f', 5.6)
  line(0.7, 0.9, '#aab4c2', 2.6)
  line(-0.9, -1, '#f7fafd', 1.7)
}
export function screw(g, x, y, r = 3.2) {
  g.fillStyle = 'rgba(10,5,2,0.45)'; disc(g, x + 0.7, y + 1.1, r); g.fill()
  g.fillStyle = across(g, x - r, y - r, x + r, y + r, [[0, '#fbfcfe'], [0.5, '#a9b2bf'], [1, '#535c69']]); disc(g, x, y, r); g.fill()
  g.strokeStyle = '#3a414c'; g.lineWidth = r * 0.36; const a = (x * 7 + y * 3) % 3
  g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7); g.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); g.stroke()
}
export function post(g, x, y) {
  shadow(g, 3, 5, 4, 0.5); g.fillStyle = '#d9d2c2'; disc(g, x, y, 5.4); g.fill(); noShadow(g)
  g.fillStyle = '#fbf8f0'; disc(g, x - 0.5, y - 0.7, 4.5); g.fill()
  screw(g, x, y, 2.5)
}

function apron(g) {
  for (const day of [true, false]) {
    g.save()
    if (!day) { g.translate(W, 0); g.scale(-1, 1) }
    shadow(g, day ? 4 : -4, -2, 8, 0.6)
    g.fillStyle = across(g, 0, 560, 0, H + 20, day ? [[0, '#e0523a'], [0.35, red], [1, '#8c2718']] : [[0, '#3a5a9c'], [0.35, '#284481'], [1, '#14244c']])
    poly(g, [[14, 563], [120, 605], [112, H + 40], [14, H + 40]], true); g.fill(); noShadow(g)
    g.strokeStyle = day ? '#ffd98f' : '#c4d2ef'; g.lineWidth = 1.5
    poly(g, [[26, 580], [110, 613], [104, H + 40]]); g.stroke()
    screw(g, 107, 621, 2.6)
    g.restore()
  }
  // the trough where the balls wait, and the slot of the plunger
  const slot = (x, y, w, h) => {
    g.fillStyle = brass; g.beginPath(); g.roundRect(x - 2.4, y - 2.4, w + 4.8, h + 4.8, (Math.min(w, h) + 4.8) / 2); g.fill()
    g.fillStyle = across(g, 0, y, 0, y + h, [[0, '#0b0706'], [1, '#2c1d17']]); g.beginPath(); g.roundRect(x, y, w, h, Math.min(w, h) / 2); g.fill()
  }
  slot(TROUGH.x, TROUGH.y - 8, TROUGH.w, 16)
  slot(W - 49, 584, 18, 110)
}
export const TROUGH = { x: 24, y: 652, w: 82 }

/* ── A machine: the box of wood with its rails of chrome ─────── */
function cabinet(g) {
  shadow(g, 16, 22, 34, 0.75)
  g.fillStyle = '#2a170e'; g.beginPath(); g.roundRect(-24, -46, W + 48, H + 78, 9); g.fill(); noShadow(g)
  g.save(); g.beginPath(); g.roundRect(-24, -46, W + 48, H + 78, 9); g.clip()
  g.fillStyle = across(g, -24, 0, 6, 0, [[0, '#8a5631'], [0.5, '#6a3e22'], [1, '#3c2214']]); g.fillRect(-24, -46, 30, H + 90)
  g.fillStyle = across(g, W - 6, 0, W + 24, 0, [[0, '#57331d'], [0.6, '#6f4426'], [1, '#432615']]); g.fillRect(W - 6, -46, 30, H + 90)
  grain(g, -24, -46, 26, H + 90, 'rgba(30,14,6,0.5)', 16, 5); grain(g, W, -46, 24, H + 90, 'rgba(30,14,6,0.5)', 16, 9)
  g.fillStyle = 'rgba(255,220,170,0.3)'; g.fillRect(-24, -46, 1.6, H + 90)
  // the wood of the inside, in the shade of the glass
  g.fillStyle = across(g, 4, 0, 20, 0, [[0, '#1c0f09'], [1, '#41271a']]); g.fillRect(4, -46, 18, H + 90)
  g.fillStyle = across(g, W - 20, 0, W - 4, 0, [[0, '#5d3a25'], [1, '#2b190f']]); g.fillRect(W - 22, -46, 18, H + 90)
  for (const x of [-6, W - 4]) { g.fillStyle = across(g, x, 0, x + 10, 0, [[0, '#5a6472'], [0.22, '#f4f7fb'], [0.45, '#a7b1bf'], [0.7, '#e3e8ef'], [1, '#4a5360']]); g.fillRect(x, -46, 10, H + 90) }
  // the bar at the front, where the hands rest
  g.fillStyle = across(g, 0, H + 8, 0, H + 32, [[0, '#8d97a5'], [0.25, '#fbfcfe'], [0.6, '#aeb8c5'], [1, '#5a6472']]); g.fillRect(-24, H + 8, W + 48, 24)
  g.restore()
}

export function paintTable(g) {
  cabinet(g)
  // enamel corners above the arch
  g.fillStyle = across(g, 0, -10, W, 60, [[0, '#d4472e'], [0.49, '#a52f1c'], [0.51, '#25407c'], [1, '#14234a']])
  g.fillRect(4, -46, W - 8, 120)
  g.strokeStyle = gold; g.lineWidth = 1.5; poly(g, [[9, 70], [9, 52], [54, 18], [127, 3], [W - 127, 3], [W - 54, 18], [W - 9, 52], [W - 9, 70]]); g.stroke()
  for (const x of [18, W - 18]) screw(g, x, 26, 3.4)
  for (const x of [86, W - 86]) screw(g, x, 1, 2.8)

  g.save(); field(g); g.clip()
  g.fillStyle = across(g, 0, 0, W, 0, [[0, '#ecd09c'], [0.5, '#e2bd82'], [1, '#d9b176']]); g.fillRect(0, 0, W, H + 40)
  grain(g, 0, 0, W, H + 40, 'rgba(126,76,30,0.4)', 90, 3)
  print(g)
  grain(g, 0, 0, W, H + 40, 'rgba(70,36,12,0.16)', 60, 31) // it shows through the ink
  // lamplight from the left above, shade under the rails and at the way out
  glow(g, 150, 170, 330, '#fff0cc', 0.2)
  g.strokeStyle = 'rgba(14,7,4,0.5)'; g.lineWidth = 1; shadow(g, 6, 9, 14, 0.9); field(g); g.lineWidth = 12; g.stroke(); noShadow(g)
  g.fillStyle = across(g, 0, 604, 0, H + 8, [[0, 'rgba(8,4,3,0)'], [0.75, 'rgba(8,4,3,0.9)'], [1, '#050302']]); g.fillRect(100, 600, W - 200, 130)
  lamps(g)
  g.restore()
  apron(g)

  // plates of the two slingshots: printed plastic on steel
  SLINGS.forEach(([x1, y1, x2, y2], i) => {
    const s = i ? -1 : 1, plate = [[x1 + 5 * s, y1 + 12], [x2 - 11 * s, y2 - 1], [x1 + 5 * s, 513]]
    shadow(g, 4, 7, 6, 0.6); g.fillStyle = i ? '#1f3769' : red; poly(g, plate, true); g.fill(); noShadow(g)
    g.save(); poly(g, plate, true); g.clip()
    for (let k = 0; k < 7; k++) { g.fillStyle = i ? (k % 2 ? '#2c4b8c' : '#182b56') : (k % 2 ? '#e8653a' : '#b7301c'); g.beginPath(); g.moveTo(x1 + 5 * s, 513); g.arc(x1 + 5 * s, 513, 90, i ? Math.PI + k * 0.26 : -k * 0.26, i ? Math.PI + (k + 1) * 0.26 : -(k + 1) * 0.26, !i); g.fill() }
    g.restore()
    g.strokeStyle = gold; g.lineWidth = 1.4; g.lineJoin = 'round'; poly(g, plate, true); g.stroke()
    g.fillStyle = i ? pale : '#ffe3a0'; starShape(g, x1 + 19 * s, 495, 8, i ? 5 : 10, i ? 0.42 : 0.66); g.fill()
    rail(g, [[x1, y1], [x1, 520], [x2, y2]], 0.8)
  })
  rail(g, [[20, 560], ...ARCH, [W - 20, 560]])
  rail(g, [[20, 560], [126, 602]]); rail(g, [[W - 20, 560], [W - 126, 602]])
  for (const s of [0, 1]) {
    const m = (list) => (s ? list.map(([x, y]) => [W - x, y]) : list)
    rail(g, m([[50, 200], [80, 160], [130, 140], [180, 150]]))
    rail(g, m([[180, 200], [180, 240]]), 0.9)
    for (const [x, y] of m([[50, 200], [180, 150], [180, 200], [180, 240], [80, 520], [150, 500], [80, 460]])) post(g, x, y)
  }
  // the wells of the drop targets
  for (const x of [160, 195, 230]) { g.fillStyle = '#1a0e08'; g.beginPath(); g.roundRect(x - 1.5, 277.5, 33, 14, 3); g.fill() }
  for (const [x, y, r] of BUMPERS) { shadow(g, 6, 10, 9, 0.62); g.fillStyle = '#2a1710'; disc(g, x, y, r + 1); g.fill(); noShadow(g) }
  for (const { x, y } of FLIPPERS) { g.fillStyle = 'rgba(10,5,2,0.35)'; disc(g, x + 2, y + 4, 12); g.fill() }

  // the window of the score, framed in brass
  shadow(g, 3, 5, 7, 0.6)
  g.fillStyle = across(g, 0, 17, 0, 55, [[0, '#f6d58a'], [0.5, brass], [1, '#7a531c']]); g.beginPath(); g.roundRect(SCORE.x - 7, SCORE.y - 6, SCORE.w + 14, SCORE.h + 12, 8); g.fill(); noShadow(g)
  g.fillStyle = '#120a06'; g.beginPath(); g.roundRect(SCORE.x - 2, SCORE.y - 2, SCORE.w + 4, SCORE.h + 4, 4); g.fill()
}
export const SCORE = { x: W / 2 - 63, y: 23, w: 126, h: 25 }

/* ── The café: tiles, and the machines beside ours ───────────── */
const OTHERS = [
  { field: ['#1d6a66', '#0c3337'], ink: '#54b9a6', spot: '#f0e3c0', shape: 'waves', guide: [[46, 236], [66, 150], [124, 96]], row: [158, 60], bumpers: [[150, 170, 24], [250, 130, 20], [280, 230, 22]], lamp: '#8ff0d9' },
  { field: ['#c98f2c', '#7a4614'], ink: '#f4cf78', spot: '#8e2f1b', shape: 'track', guide: [[58, 262], [48, 176], [84, 108]], row: [160, 96], bumpers: [[130, 170, 21], [210, 226, 24], [300, 170, 21]], lamp: '#ffd98a' },
]
export const OTHER_AT = [-(W + 84), W + 84] // the left edge of the machine on each side
export const lampsOf = (side) => Array.from({ length: 9 }, (_, i) => ({ x: 70 + (i % 3) * 140 + (i > 5 ? 0 : 20), y: 300 + Math.floor(i / 3) * 74, colour: OTHERS[side].lamp }))

function other(g, art) {
  cabinet(g)
  g.fillStyle = '#2b1a12'; g.fillRect(4, -46, W - 8, H + 54)
  g.save(); g.beginPath(); g.moveTo(20, H); g.lineTo(20, 90); g.quadraticCurveTo(24, 16, 110, 14); g.lineTo(W - 110, 14); g.quadraticCurveTo(W - 24, 16, W - 20, 90); g.lineTo(W - 20, H); g.closePath()
  g.fillStyle = across(g, 0, 0, 0, H, [[0, art.field[0]], [1, art.field[1]]]); g.fill(); g.clip()
  g.strokeStyle = g.fillStyle = art.ink; g.globalAlpha = 0.5
  if (art.shape === 'waves') for (let r = 0; r < 12; r++) for (let c = 0; c < 9; c++) { g.lineWidth = 3; g.beginPath(); g.arc(20 + c * 48 + (r % 2) * 24, 330 + r * 26, 21, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(20 + c * 48 + (r % 2) * 24, 330 + r * 26, 11, Math.PI, 0); g.stroke() }
  else { g.lineWidth = 34; g.beginPath(); g.ellipse(210, 430, 120, 150, 0.3, 0, TAU); g.stroke(); g.setLineDash([14, 12]); g.lineWidth = 3; g.strokeStyle = art.spot; g.stroke(); g.setLineDash([]) }
  g.globalAlpha = 0.9; g.fillStyle = art.spot
  if (art.shape === 'waves') { g.beginPath(); g.ellipse(214, 420, 74, 34, -0.25, 0, TAU); g.fill(); g.beginPath(); g.moveTo(276, 402); g.lineTo(322, 366); g.lineTo(314, 430); g.fill(); g.fillStyle = art.field[1]; disc(g, 164, 424, 6); g.fill() } else { starShape(g, 210, 430, 60, 12, 0.7); g.fill(); g.fillStyle = art.ink; disc(g, 210, 430, 28); g.fill() }
  g.globalAlpha = 1
  for (const { x, y } of lampsOf(art === OTHERS[0] ? 0 : 1)) { g.fillStyle = 'rgba(0,0,0,0.4)'; disc(g, x, y, 8); g.fill() }
  g.restore()
  rail(g, [[20, 560], [20, 90], [48, 34], [110, 14], [W - 110, 14], [W - 48, 34], [W - 20, 90], [W - 20, 560]])
  rail(g, [[20, 560], [126, 602]]); rail(g, [[W - 20, 560], [W - 126, 602]])
  rail(g, art.guide); rail(g, art.guide.map(([x, y]) => [W - x, y + 34]))
  for (const [x, y] of [art.guide[0], art.guide.at(-1)]) { post(g, x, y); post(g, W - x, y + 34) }
  for (const s of [0, 1]) {
    const m = ([x, y]) => [s ? W - x : x, y], plate = [[84, 472], [138, 500], [84, 512]].map(m)
    shadow(g, 4, 7, 6, 0.6); g.fillStyle = art.spot; poly(g, plate, true); g.fill(); noShadow(g)
    rail(g, [[80, 460], [80, 520], [150, 500]].map(m), 0.8); rail(g, [[80, 460], [150, 500]].map(m), 0.8)
  }
  for (let i = 0; i < 4; i++) { shadow(g, 3, 5, 4, 0.5); g.fillStyle = art.spot; g.beginPath(); g.roundRect(art.row[0] + i * 26, art.row[1], 22, 9, 2); g.fill(); noShadow(g); g.fillStyle = art.ink; g.fillRect(art.row[0] + i * 26 + 7, art.row[1] + 1, 8, 7) }
  g.fillStyle = art.spot; poly(g, [[14, 563], [120, 605], [112, H + 40], [14, H + 40]], true); g.fill(); poly(g, [[W - 14, 563], [W - 120, 605], [W - 112, H + 40], [W - 14, H + 40]], true); g.fill()
  for (const [x, y, r] of art.bumpers) {
    shadow(g, 5, 9, 9, 0.6); g.fillStyle = '#e9e2d0'; disc(g, x, y, r); g.fill(); noShadow(g)
    g.fillStyle = art.spot === '#f0e3c0' ? '#c2452c' : '#265a86'; disc(g, x, y, r - 5); g.fill(); g.fillStyle = art.ink; starShape(g, x, y, r * 0.5); g.fill()
  }
  g.lineCap = 'round'
  for (const [x, a] of [[130, 0.5], [W - 130, Math.PI - 0.5]]) { shadow(g, 3, 6, 4, 0.5); g.strokeStyle = '#efe6d2'; g.lineWidth = 15; g.beginPath(); g.moveTo(x, 610); g.lineTo(x + Math.cos(a) * 68, 610 + Math.sin(a) * 68); g.stroke(); noShadow(g) }
}

export function paintRoom(g, view) {
  const { left, top, right, bottom } = view, size = 58
  g.fillStyle = '#2a1c17'; g.fillRect(left, top, view.w, view.h)
  const next = seeded(77)
  for (let y = Math.floor(top / size) - 1; y * size < bottom; y++) for (let x = Math.floor(left / size) - 1; x * size < right; x++) {
    g.fillStyle = (x + y) % 2 ? '#7b6a55' : '#33211b'
    g.globalAlpha = 0.72 + next() * 0.28
    g.fillRect(x * size + 0.8, y * size + 0.8, size - 1.6, size - 1.6)
    g.globalAlpha = 0.1; g.fillStyle = '#fff'; g.fillRect(x * size + 0.8, y * size + 0.8, size - 1.6, 1.4)
  }
  g.globalAlpha = 1
  for (let n = 0; n < 3; n++) for (const side of [0, 1]) {
    const x = side ? (W + 84) * (n + 1) : -(W + 84) * (n + 1)
    if (x > right + 40 || x + W < left - 40) continue
    g.save(); g.translate(x, 0); other(g, OTHERS[(side + n) % 2]); g.restore()
  }
  // Evening: the light hangs over our table.
  g.fillStyle = 'rgba(18,9,8,0.36)'; g.fillRect(left, top, view.w, view.h)
  const dark = g.createRadialGradient(W / 2, H * 0.46, 210, W / 2, H * 0.5, Math.max(480, view.w * 0.56))
  dark.addColorStop(0, 'rgba(12,5,6,0)'); dark.addColorStop(1, 'rgba(12,5,6,0.62)')
  g.fillStyle = dark; g.fillRect(left, top, view.w, view.h)
  g.globalCompositeOperation = 'lighter'
  glow(g, W / 2, H * 0.45, 560, '#7a4a22', 0.42)
  g.globalCompositeOperation = 'source-over'
}
