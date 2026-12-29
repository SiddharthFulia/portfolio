// FarmingSim — everything that is drawn: the meadow, the beds, the crops while
// they grow and the pictures in the panel. A bed is 40 units wide, tools and
// fruit fill about 24. Each function paints around 0,0.

import { speck } from '../../../components/arcade/sprite'

const TAU = Math.PI * 2

const run = (ctx, x0, y0, x1, y1, ...stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
const box = (ctx, x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() }
const oval = (ctx, x, y, rx, ry, fill, turn = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill() }
const ball = (ctx, x, y, r, light, dark) => {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.1)
  g.addColorStop(0, light); g.addColorStop(1, dark)
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
}
const line = (ctx, colour, width, ...d) => {
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(d[0], d[1])
  if (d.length === 6) ctx.quadraticCurveTo(d[2], d[3], d[4], d[5])
  else for (let i = 2; i < d.length; i += 2) ctx.lineTo(d[i], d[i + 1])
  ctx.stroke()
}
// A leaf from x,y in the direction `turn`.
const leaf = (ctx, x, y, long, wide, turn, light = '#8fd05a', dark = '#3b8a3a') => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn)
  ctx.fillStyle = run(ctx, 0, -wide, 0, wide, light, dark)
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(long * 0.45, -wide, long, 0); ctx.quadraticCurveTo(long * 0.45, wide, 0, 0); ctx.fill()
  ctx.restore()
}

// ── The meadow around the field ────────────────────────────────
const MEADOW = {
  spring: ['#83c367', '#4f9449', '#fbcfe8'],
  summer: ['#9dbb4c', '#5f8f3a', '#fde68a'],
  autumn: ['#c2974b', '#83602f', '#fb923c'],
  winter: ['#dfe9f3', '#9fb5ca', '#ffffff'],
}
const CROWN = { spring: ['#ffd9ea', '#e58bb4'], summer: ['#9fd465', '#2f7a3a'], autumn: ['#ffc061', '#c2521f'], winter: ['#ffffff', '#b9cbdc'] }

function drawTree(ctx, x, y, s, season) {
  oval(ctx, x + 5 * s, y, 19 * s, 5.5 * s, 'rgba(10,30,12,0.28)')
  box(ctx, x - 3 * s, y - 20 * s, 6 * s, 21 * s, 2 * s, '#6d4a2b')
  for (const [dx, dy, r] of [[-10, -26, 11], [10, -25, 11], [0, -36, 13], [0, -23, 11]]) ball(ctx, x + dx * s, y + dy * s, r * s, ...CROWN[season])
}
function drawBarn(ctx, x, y, s) {
  oval(ctx, x + 6 * s, y + 1, 34 * s, 7 * s, 'rgba(10,30,12,0.3)')
  box(ctx, x - 25 * s, y - 28 * s, 50 * s, 29 * s, 1, run(ctx, x - 25 * s, 0, x + 25 * s, 0, '#d65a45', '#96301f'))
  ctx.fillStyle = '#5c2318'
  ctx.beginPath(); ctx.moveTo(x - 29 * s, y - 27 * s); ctx.lineTo(x - 18 * s, y - 43 * s); ctx.lineTo(x, y - 52 * s); ctx.lineTo(x + 18 * s, y - 43 * s); ctx.lineTo(x + 29 * s, y - 27 * s); ctx.fill()
  box(ctx, x - 10 * s, y - 19 * s, 20 * s, 20 * s, 1, '#fff3e0'); box(ctx, x - 8.5 * s, y - 17.5 * s, 17 * s, 18.5 * s, 1, '#8d2c1e')
  line(ctx, '#fff3e0', 1.8 * s, x - 8 * s, y - 17 * s, x + 8 * s, y); line(ctx, '#fff3e0', 1.8 * s, x + 8 * s, y - 17 * s, x - 8 * s, y)
  ball(ctx, x, y - 36 * s, 4.5 * s, '#fff6d8', '#d9b26a')
}

// `field` = { x, y, size }: the fenced square in a room of w x h.
export function drawMeadow(ctx, w, h, field, season) {
  const [light, dark, flower] = MEADOW[season], { x, y, size } = field, end = x + size
  ctx.fillStyle = run(ctx, 0, 0, w, h, light, dark); ctx.fillRect(0, 0, w, h)
  const many = Math.min(2600, (w * h) / 260)
  for (let i = 0; i < many; i++) {
    const px = speck(i, 1) * w, py = speck(i, 2) * h
    if (i % 23 === 0) { oval(ctx, px, py, 1.9, 1.9, flower); oval(ctx, px, py, 0.8, 0.8, '#fbbf24') }
    else line(ctx, i % 2 ? 'rgba(255,255,220,0.17)' : 'rgba(20,50,16,0.16)', 1.2, px - 1.5, py - 3, px, py, px + 1.6, py - 3.6)
  }
  // Trees and a barn where the room is wider or higher than the field.
  const side = x, above = y
  const trees = []
  if (side > 34) for (let i = 0; i < h / 96; i++) for (const at of [side * 0.5, end + side * 0.5]) trees.push([at + (speck(i, at) - 0.5) * side * 0.3, 74 + i * 96 + speck(at, i) * 34, Math.min(1.5, side / 46)])
  if (above > 34) for (let i = 0; i < w / 78; i++) for (const at of [above * 0.86, h - above * 0.12]) trees.push([30 + i * 78 + speck(i, at) * 26, at, Math.min(1.2, above / 54)])
  const barn = side > 120
  trees.sort((a, b) => a[1] - b[1]).forEach(([tx, ty, s], i) => { if (!(barn && tx < side && i < 3)) drawTree(ctx, tx, ty, s, season) })
  if (barn) drawBarn(ctx, side * 0.48, 130, side / 82)

  // The fence, and the earth of the paths between the beds.
  box(ctx, x + 3, y + 5, size - 4, size - 4, 16, 'rgba(10,26,8,0.34)')
  box(ctx, x + 2, y + 2, size - 4, size - 4, 14, run(ctx, x, y, end, y + size, '#c9995f', '#9a6b3b'))
  box(ctx, x + size * 0.017, y + size * 0.017, size * 0.966, size * 0.966, 10, run(ctx, x, y, end, y + size, '#a5764a', '#7f5531'))
  for (let i = 0; i < 420; i++) oval(ctx, x + size * (0.02 + speck(i, 3) * 0.96), y + size * (0.02 + speck(i, 4) * 0.96), 1 + speck(i, 5) * 1.4, 0.9, i % 2 ? 'rgba(255,226,180,0.16)' : 'rgba(50,26,8,0.2)')
  for (let i = 0; i <= 12; i++) {
    const at = 5 + (i * (size - 10)) / 12
    for (const [px, py] of [[x + at, y + 5], [x + at, y + size - 5], [x + 5, y + at], [end - 5, y + at]]) { oval(ctx, px + 1.2, py + 1.8, 4, 4, 'rgba(40,20,6,0.4)'); ball(ctx, px, py, 3.8, '#f4d3a0', '#a9763f') }
  }
}

// ── Beds: 40 x 40 ──────────────────────────────────────────────
const bed = (ctx, light, mid, dark) => {
  box(ctx, -18.5, -17, 37, 36, 6, 'rgba(40,18,4,0.4)')
  box(ctx, -18.5, -18.5, 37, 37, 6, run(ctx, 0, -18, 0, 18, light, mid))
}
export const BEDS = {
  grass: (ctx, season) => {
    const [light, dark, flower] = MEADOW[season]
    bed(ctx, light, dark)
    for (let i = 0; i < 16; i++) { const x = (speck(i, 1) - 0.5) * 31, y = (speck(i, 2) - 0.5) * 29 + 2; line(ctx, i % 2 ? 'rgba(255,255,220,0.32)' : 'rgba(18,60,18,0.3)', 1, x - 1.4, y - 3, x, y, x + 1.5, y - 3.8) }
    oval(ctx, 9, -8, 1.6, 1.6, flower); oval(ctx, -10, 8, 1.6, 1.6, flower)
  },
  dry: (ctx) => {
    bed(ctx, '#a8713f', '#80502a')
    for (let i = 0; i < 4; i++) { box(ctx, -16, -14.6 + i * 8, 32, 5, 2.5, '#6d4121'); box(ctx, -16, -15.6 + i * 8, 32, 2.6, 1.3, '#bd8650') }
  },
  wet: (ctx) => {
    bed(ctx, '#68422a', '#48291a')
    for (let i = 0; i < 4; i++) { box(ctx, -16, -14.6 + i * 8, 32, 5, 2.5, '#331c12'); box(ctx, -16, -15.6 + i * 8, 32, 2.6, 1.3, '#7b5138') }
    for (const [x, y] of [[-10, -9], [6, -1], [-4, 7], [12, 15]]) oval(ctx, x, y, 3, 1, 'rgba(150,210,255,0.4)')
  },
}

// ── Fruit, also for the panel ──────────────────────────────────
export const FRUIT = {
  tomato(ctx) {
    ball(ctx, 0, 1.4, 8.6, '#ff9a86', '#c81e2b'); oval(ctx, -3, -2, 2.4, 1.5, 'rgba(255,255,255,0.5)', -0.6)
    for (let i = 0; i < 5; i++) leaf(ctx, 0, -6, 6, 1.6, 0.25 + i * 0.66)
    line(ctx, '#3b8a3a', 1.8, 0, -6, 1, -10)
  },
  corn(ctx) {
    ctx.save(); ctx.rotate(0.35)
    oval(ctx, 0, -1.5, 4.9, 9.6, run(ctx, -5, 0, 5, 0, '#ffe874', '#e0960c'))
    for (let i = 0; i < 6; i++) for (const x of [-2.4, 0, 2.4]) oval(ctx, x, -7.5 + i * 2.5, 0.9, 0.9, 'rgba(255,255,255,0.45)')
    leaf(ctx, 0, 10, 14, 5, -2.05); leaf(ctx, 0, 10, 14, 5, -1.1)
    ctx.restore()
  },
  wheat(ctx) {
    for (const [turn, x] of [[-0.3, -3], [0, 0], [0.3, 3]]) {
      ctx.save(); ctx.translate(x * 0.5, 10); ctx.rotate(turn)
      line(ctx, '#c98a1c', 1.4, 0, 0, 0, -14)
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) oval(ctx, side * 1.8, -10 - i * 2.8, 1.3, 2.3, i % 2 ? '#f6c444' : '#ffdd7a', side * 0.5)
      ctx.restore()
    }
  },
  pumpkin(ctx) {
    for (const [x, rx] of [[-6, 4.6], [6, 4.6], [-3, 5], [3, 5], [0, 4.4]]) oval(ctx, x, 1.6, rx, 7.6, run(ctx, x - rx, -6, x + rx, 9, '#ffb861', '#d9600f'))
    line(ctx, '#4d7c2e', 2.6, 0, -5.5, 0.5, -9, 3.4, -10); leaf(ctx, 1, -7, 7, 2.6, 0.35)
  },
  blueberry(ctx) {
    leaf(ctx, 0, -4, 10, 3.6, -0.6); leaf(ctx, 0, -4, 10, 3.6, -2.5)
    for (const [x, y] of [[-4.4, 0], [4.6, -0.4], [0.2, 5.4]]) { ball(ctx, x, y, 4.9, '#a9b6ff', '#3536a8'); oval(ctx, x + 0.4, y - 1.4, 1.5, 0.9, '#24247a') }
  },
  carrot(ctx) {
    for (const turn of [-1.95, -1.57, -1.2]) leaf(ctx, 0, -3, 10, 2.4, turn)
    ctx.fillStyle = run(ctx, -5, 0, 5, 0, '#ffad5c', '#e0620d')
    ctx.beginPath(); ctx.moveTo(-5, -3); ctx.quadraticCurveTo(0, -6, 5, -3); ctx.quadraticCurveTo(3.4, 6, 0, 11.4); ctx.quadraticCurveTo(-3.4, 6, -5, -3); ctx.fill()
    line(ctx, 'rgba(150,60,0,0.5)', 0.9, -3.4, 0.6, -0.8, 1); line(ctx, 'rgba(150,60,0,0.5)', 0.9, 3, 3.6, 0.8, 4)
  },
  sunflower(ctx) {
    for (let i = 0; i < 14; i++) leaf(ctx, 0, 0, 10.6, 2.6, (i / 14) * TAU, i % 2 ? '#ffe066' : '#ffc928', '#f59e0b')
    ball(ctx, 0, 0, 5, '#9a5c26', '#4a2409')
    for (let i = 0; i < 9; i++) oval(ctx, Math.cos(i * 2.4) * (1 + i * 0.35), Math.sin(i * 2.4) * (1 + i * 0.35), 0.5, 0.5, '#e0a458')
  },
}

// ── Plants in a bed, the ground at y = 14 ──────────────────────
const small = (ctx, id, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); FRUIT[id](ctx); ctx.restore() }
const seedlings = (ctx, s) => {
  for (const [x, y] of [[-10, 2], [1, -4], [10, 3], [-3, 11]]) {
    line(ctx, '#5aa63c', 1.3 * s, x, y, x, y - 5 * s)
    leaf(ctx, x, y - 4.4 * s, 6.4 * s, 2.3 * s, -0.55); leaf(ctx, x, y - 4.4 * s, 6.4 * s, 2.3 * s, -2.6)
  }
}
const bush = (ctx) => {
  for (const [x, y, r] of [[-8, 4, 8.5], [8, 4, 8.5], [0, -6, 9.5], [0, 7, 8]]) ball(ctx, x, y, r, '#8ed05b', '#2d7a37')
  for (let i = 0; i < 8; i++) leaf(ctx, (speck(i, 7) - 0.5) * 20, (speck(i, 8) - 0.5) * 20, 6, 2.2, speck(i, 9) * TAU, '#a6df72', '#4b9a42')
}
const PLANT = {
  tomato(ctx, ripe) { line(ctx, '#a9763f', 2, 0, 15, 0, -16); bush(ctx); if (ripe) for (const [x, y] of [[-8, 1], [7, -3], [0, 8], [-1, -9], [10, 8]]) small(ctx, 'tomato', x, y, 0.52) },
  blueberry(ctx, ripe) { bush(ctx); if (ripe) for (const [x, y] of [[-8, 2], [7, -2], [0, 9], [0, -9]]) small(ctx, 'blueberry', x, y, 0.62) },
  corn(ctx, ripe) {
    for (const x of [-10, 0, 10]) {
      const y = x ? 13 : 16
      line(ctx, '#5b9b3b', 2.4, x, y, x, y - 29)
      for (const [at, turn] of [[8, -0.7], [12, -2.4], [18, -0.8], [21, -2.3]]) leaf(ctx, x, y - at, 11, 2.7, turn)
      for (const t of [-1.9, -1.57, -1.2]) leaf(ctx, x, y - 28, 6, 1, t, '#f3dc8c', '#c79a35')
      if (ripe) small(ctx, 'corn', x + 2.6, y - 14, 0.62)
    }
  },
  wheat(ctx, ripe) {
    for (let i = 0; i < 11; i++) {
      const x = -14 + i * 2.8, y = 15 - (i % 3) * 3, top = y - 23 - speck(i, 3) * 4
      line(ctx, ripe ? '#cf9428' : '#6fae45', 1.3, x, y, x + 1, top)
      for (let j = 0; j < 4; j++) for (const side of [-1, 1]) oval(ctx, x + 1 + side * 1.4, top + j * 2.5, 1.1, 1.9, ripe ? (j % 2 ? '#f0b93a' : '#ffdd7a') : '#9ccf63', side * 0.5)
    }
  },
  pumpkin(ctx, ripe) {
    line(ctx, '#4d8a35', 2, -14, 10, 0, -4, 14, 4)
    for (const [x, y, t] of [[-12, 4, -2.4], [-6, -6, -1.9], [6, -7, -1.1], [13, 2, -0.5], [-10, 12, 2.7], [10, 12, 0.4]]) leaf(ctx, x * 0.6, y * 0.6, 13, 5.4, t)
    if (ripe) small(ctx, 'pumpkin', 0, 3, 1.28)
  },
  carrot(ctx, ripe) {
    for (const [x, y] of [[-10, 4], [1, -2], [10, 5], [-1, 12]]) {
      if (ripe) { ball(ctx, x, y + 1, 4.2, '#ffb366', '#dd650f'); oval(ctx, x, y + 4.4, 5, 1.6, 'rgba(60,32,14,0.9)') }
      for (const t of [-2.3, -1.9, -1.57, -1.2, -0.85]) leaf(ctx, x, y - 1, 12, 1.9, t)
    }
  },
  sunflower(ctx, ripe) {
    for (const [x, y, s] of [[-8, 15, 0.86], [8, 13, 1]]) {
      line(ctx, '#5b9b3b', 2.4, x, y, x, y - 22); leaf(ctx, x, y - 7, 9, 3.4, -0.5); leaf(ctx, x, y - 10, 9, 3.4, -2.7)
      if (ripe) small(ctx, 'sunflower', x, y - 23, s); else ball(ctx, x, y - 23, 4.2, '#b8dd6a', '#4d8a35')
    }
  },
}
export const drawCrop = (ctx, id, stage) => {
  if (stage > 0) oval(ctx, 1, 14, 15, 4, 'rgba(30,12,2,0.34)')
  if (stage < 2) seedlings(ctx, stage ? 1.45 : 0.8)
  else { if (stage === 2) { ctx.translate(0, 2.6); ctx.scale(0.84, 0.84) } PLANT[id](ctx, stage === 3) }
}

// ── Tools for the panel ────────────────────────────────────────
export const TOOL_ART = {
  hoe(ctx) { line(ctx, '#7c5128', 3, -8, 11, 6, -9); line(ctx, '#c58d52', 1.2, -8, 10.4, 5.6, -9); ctx.fillStyle = run(ctx, 0, -11, 0, 0, '#eef3fa', '#8693a8'); ctx.beginPath(); ctx.moveTo(4, -11); ctx.lineTo(9, -8); ctx.lineTo(4, 1); ctx.lineTo(-2, -3); ctx.fill() },
  water(ctx) {
    line(ctx, '#2f8fc4', 2.4, 4, -5, 13, -7, 8, 6)
    box(ctx, -5, -4, 13, 13, 3, run(ctx, -5, 0, 8, 0, '#8fdcff', '#2b85bd')); line(ctx, '#4db2e4', 3, -4, 5, -10, -3); oval(ctx, -10.6, -3.8, 1.6, 3.4, '#bfeaff', 0.7)
    for (const [x, y] of [[-11, 3], [-8.4, 7], [-12, 9]]) oval(ctx, x, y, 1.1, 1.7, '#7dd3fc')
  },
  seed(ctx) { oval(ctx, 0, 9, 10, 3.4, '#7b4c28'); line(ctx, '#5aa63c', 2.2, 0, 8, 0, -3); leaf(ctx, 0, -2, 11, 4.4, -0.6); leaf(ctx, 0, -2, 11, 4.4, -2.55); oval(ctx, -6, 9, 1.4, 1, '#f3d9a4'); oval(ctx, 5, 9.6, 1.4, 1, '#f3d9a4') },
  harvest(ctx) {
    line(ctx, '#8d5d2c', 2, -9, -1, 0, -19, 9, -1)
    ctx.save(); ctx.translate(-4, -3); ctx.scale(0.55, 0.55); FRUIT.tomato(ctx); ctx.restore(); ctx.save(); ctx.translate(4, -4); ctx.scale(0.6, 0.6); FRUIT.corn(ctx); ctx.restore()
    ctx.fillStyle = run(ctx, 0, -1, 0, 11, '#dba15c', '#96622c'); ctx.beginPath(); ctx.moveTo(-11, -1); ctx.lineTo(11, -1); ctx.lineTo(8, 11); ctx.lineTo(-8, 11); ctx.fill()
    for (const y of [2.6, 6.4]) line(ctx, 'rgba(90,50,14,0.45)', 1.2, -9.4, y, 9.4, y); box(ctx, -12, -2.6, 24, 3, 1.5, '#f0c07c')
  },
  sell(ctx) { oval(ctx, 0, 9.4, 10, 2.6, '#5ea24f'); line(ctx, '#7c5128', 3, 0, -4, 0, -11); line(ctx, '#7c5128', 3, -4, -11, 4, -11); ctx.fillStyle = run(ctx, -6, 0, 6, 0, '#eef3fa', '#8693a8'); ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, -4); ctx.lineTo(5.4, 4); ctx.quadraticCurveTo(0, 13, -5.4, 4); ctx.fill() },
}
