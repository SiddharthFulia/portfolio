// IdleMiner — everything that is drawn: the cave, the miner and what can be
// bought. Things to buy fill about 24 units around 0,0 and stand both in the
// panel and on the ledges of the cave.

import { speck } from '../../../components/arcade/sprite'

const TAU = Math.PI * 2

const run = (ctx, x0, y0, x1, y1, ...stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
const box = (ctx, x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() }
const oval = (ctx, x, y, rx, ry, fill, turn = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill() }
const shape = (ctx, pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill() }
const line = (ctx, colour, width, ...d) => {
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(d[0], d[1]); for (let i = 2; i < d.length; i += 2) ctx.lineTo(d[i], d[i + 1]); ctx.stroke()
}
const ball = (ctx, x, y, r, light, dark) => {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.1)
  g.addColorStop(0, light); g.addColorStop(1, dark)
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
}
export const glow = (ctx, x, y, r, rgb, strong) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${rgb},${strong})`); g.addColorStop(1, `rgba(${rgb},0)`)
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

// ── Things to buy ──────────────────────────────────────────────
// The hand holds a pickaxe at 0,0; `long` is the length of its handle.
export function drawPickaxe(ctx, light, dark, long = 21) {
  line(ctx, '#5d3a1c', 3.2, 0, 3, 0, -long); line(ctx, '#b77d45', 1.4, -0.4, 3, -0.4, -long)
  ctx.fillStyle = run(ctx, 0, -long - 4, 0, -long + 5, light, dark)
  ctx.beginPath(); ctx.moveTo(-12, -long + 6); ctx.quadraticCurveTo(-7, -long - 4.5, 0, -long - 4.5); ctx.quadraticCurveTo(7, -long - 4.5, 12, -long + 6); ctx.quadraticCurveTo(5, -long + 0.5, 0, -long + 0.8); ctx.quadraticCurveTo(-5, -long + 0.5, -12, -long + 6); ctx.fill()
  box(ctx, -2.2, -long - 4.8, 4.4, 6.4, 1, dark)
}
export const METALS = { wooden: ['#e8bd8c', '#8d5c32'], stone: ['#ccd3de', '#747d8c'], iron: ['#f4f8ff', '#8793a8'], gold: ['#ffe68a', '#d18f0b'], diamond: ['#d3fbff', '#22a5c9'] }
const pick = (id) => (ctx) => { ctx.save(); ctx.translate(-6.4, 9); ctx.rotate(0.62); drawPickaxe(ctx, ...METALS[id], 17); ctx.restore() }

const head = (ctx, x, y, s, helmet) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ball(ctx, 0, 1, 7, '#ffe2bd', '#d59a68'); oval(ctx, -2.4, 1.4, 0.9, 1.2, '#2b1a10'); oval(ctx, 2.8, 1.4, 0.9, 1.2, '#2b1a10')
  oval(ctx, 0, 6.4, 5.4, 3.8, '#7a4a26'); oval(ctx, 0.2, 5, 2, 0.8, '#c46a55')
  ctx.fillStyle = run(ctx, 0, -9, 0, 0, helmet[0], helmet[1]); ctx.beginPath(); ctx.arc(0, -1, 7.8, Math.PI, 0); ctx.fill(); box(ctx, -9, -2.2, 18, 2.6, 1.3, helmet[1])
  ball(ctx, 0, -5, 2.4, '#ffffff', '#ffd34d'); ctx.restore()
}
const YELLOW = ['#ffdd63', '#dc930f']

export const TIER_ART = {
  wooden: pick('wooden'), stone: pick('stone'), iron: pick('iron'), gold: pick('gold'), diamond: pick('diamond'),
  'shaft-1': (ctx) => head(ctx, 0, 0, 1.2, YELLOW),
  'shaft-2': (ctx) => { head(ctx, -5.4, -3, 0.7, ['#ffb27a', '#d9560f']); head(ctx, 5.8, -3, 0.7, ['#9fd0ff', '#2f6fe4']); head(ctx, 0, 2.6, 0.92, YELLOW) },
  'shaft-3': (ctx) => {
    line(ctx, '#7f8a9e', 1.7, -8, 11, -1.6, -10, 1.6, -10, 8, 11); line(ctx, '#aeb8c8', 1.2, -6.4, 5, 4.4, 0, -4, -3, 2.6, -7); line(ctx, '#aeb8c8', 1.2, 6.4, 5, -4.4, 0, 4, -3)
    ball(ctx, 0, -10, 2.8, '#ffd34d', '#b8740a'); line(ctx, '#e8edf5', 1, 0, -8, 0, 7); shape(ctx, [[-3, 6], [3, 6], [0, 12]], '#dfe6f0')
  },
  drill: (ctx) => {
    box(ctx, -11, -6, 12, 11, 2.6, run(ctx, 0, -6, 0, 5, '#ffb35c', '#d2640f')); box(ctx, -9, -4, 5, 4.4, 1, '#a9ddf5')
    shape(ctx, [[1, -5.6], [12, -0.6], [1, 4.6]], run(ctx, 0, -5, 0, 5, '#f4f8ff', '#7d899e')); line(ctx, '#5c677a', 1, 3.6, -4, 2.8, 3.2); line(ctx, '#5c677a', 1, 6.8, -2.6, 6.2, 1.6)
    box(ctx, -12, 5, 14, 5.4, 2.7, '#2c313d'); for (const x of [-9, -5, -1]) oval(ctx, x, 7.7, 1.5, 1.5, '#8b95a8')
  },
  quarry: (ctx) => {
    for (const [w, y, a, b] of [[12, 6, '#8e7bc4', '#54448c'], [9, 0.6, '#a996dd', '#66559f'], [5.6, -4.8, '#c6b7f2', '#8371bd']]) shape(ctx, [[-w, y + 5], [-w + 2, y], [w - 2, y], [w, y + 5]], run(ctx, 0, y, 0, y + 5, a, b))
    shape(ctx, [[-2.6, -4.8], [0, -11], [2.8, -4.8]], '#7de8f7'); shape(ctx, [[0, -11], [2.8, -4.8], [0.4, -4.8]], '#2ba7c4'); shape(ctx, [[6, 0.6], [7.8, -4], [9.6, 0.6]], '#ffd34d')
  },
  refinery: (ctx) => {
    for (const [x, h] of [[-8, 18], [-2.4, 14]]) { box(ctx, x, 10 - h, 4, h, 0.8, run(ctx, x, 0, x + 4, 0, '#ffd0cd', '#a94a4f')); box(ctx, x, 12.5 - h, 4, 2, 0, '#fff') }
    box(ctx, -11, 1, 22, 10, 1.4, run(ctx, 0, 1, 0, 11, '#e8a3a6', '#8f3b45')); shape(ctx, [[2.6, 1], [2.6, -5], [7, 1]], '#c9666c'); shape(ctx, [[7, 1], [7, -5], [11, 1]], '#c9666c')
    for (const x of [-8.6, -3.4, 1.8, 7]) box(ctx, x, 4, 3, 3, 0.6, '#ffd873')
  },
  core: (ctx) => {
    glow(ctx, 0, 0, 13, '240,120,255', 0.65); ball(ctx, 0, 0, 7.6, '#ffe9ff', '#a21caf'); oval(ctx, -2, -1, 2.6, 1.6, 'rgba(255,255,255,0.4)'); oval(ctx, 2, 3, 2.2, 1.2, 'rgba(90,10,110,0.5)')
    ctx.strokeStyle = '#ffd6ff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 12, 3.8, -0.35, -0.45, Math.PI + 0.45); ctx.stroke()
  },
}

// ── The cave ───────────────────────────────────────────────────
// Ledges for what is owned are in the upper part, `plan` tells where: see
// planCave(). The ground where the miner stands is at plan.floor.
export function planCave(w, h, count) {
  const cols = w > h * 0.95 ? count / 2 : count / 3, rows = count / cols
  const step = Math.min((w * 0.86) / cols, (h * 0.5) / rows)
  const left = w / 2 - (step * cols) / 2, top = h * 0.035
  return {
    step, cols, rows, floor: h * 0.9, man: Math.min(h * 0.4, w * 0.42),
    ledge: (r) => top + (r + 1) * step * 0.98,
    spot: (i) => [left + ((i % cols) + 0.5) * step, top + (Math.floor(i / cols) + 1) * step * 0.98 - step * 0.36],
  }
}
export function drawCave(ctx, w, h, plan) {
  ctx.fillStyle = run(ctx, 0, 0, 0, h, '#4a2f22', '#33201b', '#1d1218'); ctx.fillRect(0, 0, w, h)
  // Rock: flat facets, lighter where the lamps are.
  const grid = Math.max(34, Math.min(w, h) / 11)
  for (let y = 0; y < h / grid + 1; y++) for (let x = 0; x < w / grid + 1; x++) {
    const cx = (x + speck(x, y, 1) - 0.5) * grid, cy = (y + speck(x, y, 2) - 0.5) * grid, r = grid * (0.45 + speck(x, y, 3) * 0.4)
    const pts = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + speck(x, i, y); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8] })
    shape(ctx, pts, speck(x, y, 4) > 0.5 ? 'rgba(255,196,140,0.055)' : 'rgba(0,0,0,0.13)')
    shape(ctx, [pts[3], pts[4], pts[5], [cx, cy]], 'rgba(255,214,170,0.05)')
  }
  // Veins of gold and a few stones of colour.
  for (let v = 0; v < 5; v++) {
    let x = speck(v, 20) * w, y = h * (0.12 + v * 0.17)
    ctx.beginPath(); ctx.moveTo(x, y)
    for (let i = 0; i < 6; i++) { x += grid * (0.4 + speck(v, i, 21) * 0.6); y += (speck(v, i, 22) - 0.5) * grid * 0.8; ctx.lineTo(x, y) }
    ctx.strokeStyle = 'rgba(120,70,6,0.7)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#e2a21c'; ctx.lineWidth = 2.6; ctx.stroke()
  }
  for (let i = 0; i < 16; i++) {
    const x = speck(i, 30) * w, y = speck(i, 31) * h * 0.86, s = 5 + speck(i, 32) * 6, [a, b] = [['#a5f3fc', '#0e7490'], ['#f5d0fe', '#a21caf'], ['#fde68a', '#d97706']][i % 3]
    shape(ctx, [[x - s * 0.6, y + s * 0.6], [x - s * 0.4, y - s * 0.5], [x + s * 0.1, y - s], [x + s * 0.6, y - s * 0.2], [x + s * 0.5, y + s * 0.6]], b); shape(ctx, [[x - s * 0.4, y - s * 0.5], [x + s * 0.1, y - s], [x, y + s * 0.4]], a)
  }
  // Ledges with a hollow for each thing.
  for (let r = 0; r < plan.rows; r++) {
    const y = plan.ledge(r)
    for (let c = 0; c < plan.cols; c++) {
      const [x, my] = plan.spot(r * plan.cols + c), s = plan.step * 0.42
      ctx.fillStyle = run(ctx, 0, my - s, 0, y, '#140c10', '#2a1b19')
      ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s, my); ctx.quadraticCurveTo(x - s, my - s * 1.05, x, my - s * 1.05); ctx.quadraticCurveTo(x + s, my - s * 1.05, x + s, my); ctx.lineTo(x + s, y); ctx.fill()
      ctx.strokeStyle = 'rgba(255,206,150,0.14)'; ctx.lineWidth = 1.5; ctx.stroke()
    }
    const half = (plan.cols * plan.step) / 2 + 8
    box(ctx, w / 2 - half, y - 1, half * 2, plan.step * 0.09 + 3, 3, run(ctx, 0, y, 0, y + plan.step * 0.09, '#a97445', '#5f3c20'))
    for (let c = 0; c <= plan.cols; c++) box(ctx, w / 2 - half + 10 + (c * (half * 2 - 26)) / plan.cols, y + 1, 6, plan.step * 0.16, 1, '#4d2f19')
  }
  // Props, floor and rails.
  const { floor } = plan
  ctx.fillStyle = run(ctx, 0, floor, 0, h, '#6a4630', '#2b1a14')
  ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, floor)
  for (let i = 0; i <= 14; i++) ctx.lineTo((i / 14) * w, floor + (speck(i, 40) - 0.5) * 6)
  ctx.lineTo(w, h); ctx.fill()
  for (let i = 0; i < 40; i++) oval(ctx, speck(i, 41) * w, floor + 6 + speck(i, 42) * (h - floor), 2 + speck(i, 43) * 4, 1.6 + speck(i, 43) * 1.8, i % 2 ? 'rgba(255,210,160,0.14)' : 'rgba(0,0,0,0.24)')
  const rail = floor + (h - floor) * 0.52
  for (let x = 6; x < w; x += 26) box(ctx, x, rail - 3, 10, 12, 2, '#4a2e1a')
  line(ctx, '#c4ccd9', 2.4, 0, rail - 1, w, rail - 1); line(ctx, '#8893a6', 2.4, 0, rail + 7, w, rail + 7)
  const beam = Math.max(9, w * 0.016)
  for (const x of [w * 0.012, w * 0.988 - beam]) { box(ctx, x, 0, beam, floor + 4, 2, run(ctx, x, 0, x + beam, 0, '#96653a', '#57361c')); box(ctx, x - 2, floor - 2, beam + 4, 8, 2, '#3f2614') }
}

// The boulder of ore he hits, `s` high.
export function drawOre(ctx, s) {
  oval(ctx, 0, 0, s * 0.62, s * 0.1, 'rgba(0,0,0,0.45)')
  shape(ctx, [[-0.56, 0], [-0.62, -0.42], [-0.36, -0.84], [0.06, -1], [0.44, -0.78], [0.6, -0.34], [0.56, 0]].map(([x, y]) => [x * s, y * s]), run(ctx, -s * 0.5, -s, s * 0.5, 0, '#a77c58', '#6b4833', '#3c2620'))
  shape(ctx, [[-0.36, -0.84], [0.06, -1], [-0.04, -0.62], [-0.4, -0.5]].map(([x, y]) => [x * s, y * s]), 'rgba(255,224,186,0.26)')
  shape(ctx, [[0.44, -0.78], [0.6, -0.34], [0.56, 0], [0.24, 0], [0.18, -0.5]].map(([x, y]) => [x * s, y * s]), 'rgba(0,0,0,0.22)')
  for (const [x, y, r] of [[-0.36, -0.36, 0.13], [-0.1, -0.68, 0.11], [0.12, -0.3, 0.15], [0.32, -0.6, 0.1], [-0.12, -0.1, 0.09], [0.4, -0.14, 0.08]]) {
    shape(ctx, [[-1, 0.3], [-0.5, -0.8], [0.5, -0.9], [1, 0.1], [0.3, 0.9]].map(([u, v]) => [(x + u * r) * s, (y + v * r) * s]), '#d98f0a')
    shape(ctx, [[-1, 0.3], [-0.5, -0.8], [0.5, -0.9], [0, 0.1]].map(([u, v]) => [(x + u * r) * s, (y + v * r) * s]), '#ffe27a')
  }
}

// The miner without his arms, 100 high, looking to the right, feet at 0,0.
export function drawMiner(ctx) {
  oval(ctx, 0, 0, 24, 5, 'rgba(0,0,0,0.45)')
  for (const x of [-11, 3]) { box(ctx, x, -24, 10, 21, 3, '#28406f'); box(ctx, x - 1, -7, 14, 7.6, 3.4, '#33231c') }
  box(ctx, -16, -58, 32, 38, 11, run(ctx, -16, 0, 16, 0, '#e06a4a', '#a83a2a'))
  box(ctx, -12, -45, 25, 26, 6, run(ctx, -12, 0, 13, 0, '#4f7ac6', '#2c4a86')); for (const x of [-9, 7]) box(ctx, x, -57, 4.6, 15, 1, '#2c4a86'); for (const x of [-6.8, 9.2]) oval(ctx, x, -44, 1.7, 1.7, '#ffd34d')
  ball(ctx, 3, -72, 15.5, '#ffe2bd', '#d59a68'); oval(ctx, 16, -69, 4.6, 3.8, '#f0b888')
  oval(ctx, 9, -73, 1.9, 2.6, '#2b1a10'); shape(ctx, [[-9, -68], [2, -63], [16, -64], [14, -55], [4, -50], [-7, -57]], '#7a4a26')
  ctx.fillStyle = run(ctx, 0, -94, 0, -76, ...YELLOW); ctx.beginPath(); ctx.arc(2, -77, 17.5, Math.PI, 0); ctx.fill(); box(ctx, -17, -79.5, 42, 5, 2.5, '#c57f0a')
  box(ctx, 9, -91, 9, 9, 3, '#5a5f6e'); ball(ctx, 17.4, -86.5, 4.6, '#ffffff', '#ffd34d')
}
export function drawArm(ctx) { line(ctx, '#a83a2a', 9.5, 0, 0, 15, 5); line(ctx, '#e06a4a', 6.5, 0, -0.6, 15, 4.4); ball(ctx, 19, 6, 5.6, '#ffe2bd', '#d59a68') }
export function drawCart(ctx) {
  shape(ctx, [[-22, -26], [22, -26], [16, -6], [-16, -6]], run(ctx, 0, -26, 0, -6, '#8c97ab', '#4a5366')); box(ctx, -24, -29, 48, 5, 2, '#b4bdcc')
  for (const [x, y, r] of [[-14, -30, 6], [-3, -33, 7.6], [9, -31, 6.6], [16, -29, 4.6]]) ball(ctx, x, y, r, '#ffe98f', '#d18f0b')
  for (const x of [-10, 10]) { ball(ctx, x, -3, 5.4, '#737d90', '#262b36'); oval(ctx, x, -3, 1.8, 1.8, '#c4ccd9') }
}
