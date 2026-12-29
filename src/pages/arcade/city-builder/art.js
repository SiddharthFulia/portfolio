// CityBuilder — everything that is drawn on the map. 20 units to a tile, each
// function paints a tile around 0,0. Houses stand on the lower edge of their
// tile and may be higher than it. The rail shows the same drawings.

import { speck } from '../../../components/arcade/sprite'

const TAU = Math.PI * 2
const FOOT = 8 // where a house stands

const run = (ctx, x0, y0, x1, y1, ...stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
const box = (ctx, x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h) }
const oval = (ctx, x, y, rx, ry, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill() }
const shape = (ctx, pts, fill) => {
  ctx.fillStyle = fill
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill()
}
// A plain block: front wall, flat roof, shadow to the right.
const block = (ctx, x, w, h, light, dark, roof, depth = 4) => {
  shape(ctx, [[x + w, FOOT], [x + w, FOOT - h * 0.55], [x + w + 3.4, FOOT - 1.5], [x + w + 2.4, FOOT + 1]], 'rgba(6,20,12,0.32)')
  box(ctx, x, FOOT - h, w, h, run(ctx, x, 0, x + w, 0, light, dark))
  box(ctx, x, FOOT - h - depth, w, depth, roof)
  box(ctx, x, FOOT - h, w, 0.7, 'rgba(0,0,0,0.22)')
}
const windows = (ctx, x, y, cols, rows, dx, dy, w, h, lit, dim) => {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) box(ctx, x + c * dx, y + r * dy, w, h, (r * 3 + c * 5) % 4 ? lit : dim)
}

// ── Ground ─────────────────────────────────────────────────────
// `wet(c, r)` tells the water tiles, as they lie on the picture.
export function drawGround(ctx, cols, rows, tile, wet) {
  const w = cols * tile, h = rows * tile
  box(ctx, 0, 0, w, h, run(ctx, 0, 0, w, h, '#5b9e58', '#448a4c', '#347544'))
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if ((c + r) % 2) box(ctx, c * tile, r * tile, tile, tile, 'rgba(10,50,26,0.10)')
    for (let i = 0; i < 4; i++) box(ctx, (c + speck(c, r, i)) * tile, (r + speck(r, c, i + 6)) * tile, 1.3, 0.8, i % 2 ? 'rgba(214,240,160,0.30)' : 'rgba(10,54,28,0.26)')
  }
  const river = (grow, round, fill) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!wet(c, r)) continue
      ctx.roundRect(c * tile - grow, r * tile - grow, tile + grow * 2, tile + grow * 2, round)
      if (wet(c + 1, r)) ctx.rect(c * tile + tile / 2, r * tile - grow, tile, tile + grow * 2)
      if (wet(c, r + 1)) ctx.rect(c * tile - grow, r * tile + tile / 2, tile + grow * 2, tile)
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) ctx.rect(c * tile - grow, r * tile - grow, tile + grow * 2, tile + grow * 2)
    }
    ctx.fill()
  }
  river(3.6, 9, 'rgba(8,46,24,0.35)')
  river(2.4, 8, '#d8c58d')
  river(0.4, 7, run(ctx, 0, 0, w, h, '#3aa8c9', '#1c7ea6'))
  // The deep middle: one shape over all tiles, so no seams show between them.
  ctx.fillStyle = 'rgba(8,64,104,0.28)'
  ctx.beginPath()
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!wet(c, r)) continue
    const x0 = wet(c - 1, r) || c === 0 ? 0 : 5, x1 = wet(c + 1, r) || c === cols - 1 ? tile : tile - 5
    const y0 = wet(c, r - 1) || r === 0 ? 0 : 5, y1 = wet(c, r + 1) || r === rows - 1 ? tile : tile - 5
    ctx.rect(c * tile + x0, r * tile + y0, x1 - x0, y1 - y0)
  }
  ctx.fill()
}

export function drawTrees(ctx, seed) {
  const n = 1 + Math.floor(speck(seed, 3) * 2.4)
  for (let i = 0; i < n; i++) {
    const x = -5 + speck(seed, i, 1) * 10, y = -2 + i * 3.4 + speck(seed, i, 2) * 2, r = 3.2 + speck(seed, i, 4) * 1.5
    oval(ctx, x + 1.2, y + r + 1, r, r * 0.42, 'rgba(6,30,14,0.36)')
    box(ctx, x - 0.6, y + r - 1.6, 1.2, 2.8, '#6b4a2b')
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 0.4, x, y, r * 1.1)
    g.addColorStop(0, '#a5d86a'); g.addColorStop(1, '#2f7a3a')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
  }
}

// ── Roads and power ────────────────────────────────────────────
// `to` = [up, right, down, left]: is there a road as well.
export function drawRoad(ctx, to) {
  const [up, right, down, left] = to
  const arms = (half, colour) => {
    ctx.fillStyle = colour
    ctx.beginPath(); ctx.roundRect(-half, -half, half * 2, half * 2, 3)
    if (up) ctx.rect(-half, -10.05, half * 2, 10.1)
    if (down) ctx.rect(-half, 0, half * 2, 10.05)
    if (left) ctx.rect(-10.05, -half, 10.1, half * 2)
    if (right) ctx.rect(0, -half, 10.05, half * 2)
    ctx.fill()
  }
  arms(8.6, '#c6c2b4')
  arms(7, '#4a4e5a')
  arms(5.8, '#565b68')
  ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 0.9; ctx.setLineDash([2.6, 2.4])
  const straight = to.filter(Boolean).length < 3
  ctx.beginPath()
  if (up) { ctx.moveTo(0, -10); ctx.lineTo(0, straight ? 0 : -7) }
  if (down) { ctx.moveTo(0, 10); ctx.lineTo(0, straight ? 0 : 7) }
  if (left) { ctx.moveTo(-10, 0); ctx.lineTo(straight ? 0 : -7, 0) }
  if (right) { ctx.moveTo(10, 0); ctx.lineTo(straight ? 0 : 7, 0) }
  ctx.stroke(); ctx.setLineDash([])
}

export const WIRE_Y = -8
export function drawPylon(ctx) {
  oval(ctx, 1.5, 8, 5.5, 1.9, 'rgba(6,30,14,0.36)')
  ctx.strokeStyle = '#39404f'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(-4.5, 8); ctx.lineTo(-0.8, -10); ctx.lineTo(0.8, -10); ctx.lineTo(4.5, 8); ctx.moveTo(-3.5, 3); ctx.lineTo(2.6, -1.4); ctx.moveTo(3.5, 3); ctx.lineTo(-2.6, -1.4); ctx.stroke()
  ctx.strokeStyle = '#c3cad8'; ctx.lineWidth = 0.7; ctx.stroke()
  ctx.strokeStyle = '#39404f'; ctx.lineWidth = 1.7
  ctx.beginPath(); ctx.moveTo(-6, WIRE_Y + 1.6); ctx.lineTo(6, WIRE_Y + 1.6); ctx.stroke()
  for (const x of [-5.6, 5.6]) oval(ctx, x, WIRE_Y + 1, 1.2, 1.5, '#fbbf24')
}

// ── Zones ──────────────────────────────────────────────────────
const LOTS = { r: ['#4ade80', '#8fdc9a'], c: ['#60a5fa', '#9cc4f8'], i: ['#eab308', '#e8cf74'] }
export function drawLot(ctx, zone) {
  const [line, fill] = LOTS[zone]
  ctx.fillStyle = fill; ctx.globalAlpha = 0.34
  ctx.beginPath(); ctx.roundRect(-9, -9, 18, 18, 3.4); ctx.fill()
  ctx.globalAlpha = 0.95; ctx.strokeStyle = line; ctx.lineWidth = 1.1; ctx.setLineDash([3, 2])
  ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1
}
// The ground under a house: paving in place of the dashed plot.
export function drawYard(ctx, zone) {
  ctx.fillStyle = { r: '#6fb06a', c: '#a9b3c4', i: '#b5ab8e' }[zone]
  ctx.beginPath(); ctx.roundRect(-9.4, -9.4, 18.8, 18.8, 2.6); ctx.fill()
  ctx.strokeStyle = LOTS[zone][0]; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.8; ctx.stroke(); ctx.globalAlpha = 1
}

const ROOFS = [['#e06a4e', '#a83a2c'], ['#4f7fc4', '#2f5490'], ['#d79a3c', '#9c6520']]
const house = (ctx, x, w, h, roof) => {
  shape(ctx, [[x + w, FOOT], [x + w, FOOT - h], [x + w + 3, FOOT - 1], [x + w + 2, FOOT + 1]], 'rgba(6,20,12,0.32)')
  box(ctx, x, FOOT - h, w, h, run(ctx, x, 0, x + w, 0, '#fff6e2', '#dcc8a4'))
  shape(ctx, [[x - 1.4, FOOT - h + 0.5], [x + w * 0.24, FOOT - h - 5], [x + w * 0.76, FOOT - h - 5], [x + w + 1.4, FOOT - h + 0.5]], run(ctx, 0, FOOT - h - 5, 0, FOOT - h, ...ROOFS[roof]))
  box(ctx, x + w * 0.42, FOOT - 3.6, w * 0.2, 3.6, '#7a4b2a')
  box(ctx, x + 1.2, FOOT - h + 1.6, 2, 2, '#ffd873'); box(ctx, x + w - 3.2, FOOT - h + 1.6, 2, 2, '#8fb8d8')
}
const GLASS = ['#ffe9a3', '#5f86ad']

// Three sizes of each, two of every size.
export const HOUSES = {
  r: [
    (ctx, v) => { house(ctx, -5.5, 11, 6.4, v); box(ctx, 2.6, FOOT - 14.2, 1.7, 3.6, '#8a5a44') },
    (ctx, v) => { house(ctx, -8.4, 8.6, 9, v); house(ctx, 0.4, 7.8, 6, (v + 1) % 3) },
    (ctx, v) => {
      block(ctx, -7, 13, 19, ...(v ? ['#f3dcc0', '#c69a77'] : ['#e9edf4', '#a7b2c4']), v ? '#b9694c' : '#7d8aa0')
      windows(ctx, -5.4, FOOT - 17, 4, 4, 2.9, 3.9, 1.8, 2.4, ...GLASS)
      box(ctx, -1.8, FOOT - 3.2, 3, 3.2, '#5b4636'); box(ctx, 1.6, FOOT - 25.4, 3, 3, '#6b7280')
    },
  ],
  c: [
    (ctx, v) => {
      block(ctx, -7, 13, 7.4, '#fdfdfd', '#c9d3e2', '#8fa1bd', 2.6)
      box(ctx, -5.6, FOOT - 4.2, 5.4, 3, '#7fc4ec'); box(ctx, 1.4, FOOT - 4.4, 3, 4.4, '#33415c')
      for (let i = 0; i < 6; i++) box(ctx, -7.6 + i * 2.4, FOOT - 7, 2.4, 2.2, i % 2 ? '#ffffff' : v ? '#ef5a6f' : '#2f7fe0')
    },
    (ctx, v) => {
      block(ctx, -7.4, 13.6, 13, '#dbe7f7', '#8fa9cc', '#5d7597')
      windows(ctx, -6, FOOT - 11.4, 4, 2, 3.1, 3.9, 2.2, 2.7, ...GLASS)
      box(ctx, -6.2, FOOT - 3.4, 11, 3.4, '#5aaee6'); box(ctx, -5, FOOT - 15.8, 9, 2, v ? '#f43f5e' : '#fbbf24')
    },
    (ctx, v) => {
      block(ctx, -6, 11.4, 25, ...(v ? ['#8fe0f2', '#1f6f9e'] : ['#a9c6ff', '#2f4fa8']), v ? '#d6f5fc' : '#dfe8ff', 3)
      for (let i = 0; i < 7; i++) box(ctx, -6, FOOT - 23 + i * 3.3, 11.4, 0.7, 'rgba(255,255,255,0.32)')
      for (let i = 1; i < 4; i++) box(ctx, -6 + i * 2.85, FOOT - 25, 0.5, 25, 'rgba(8,24,60,0.32)')
      box(ctx, -0.6, FOOT - 34, 1, 6, '#dfe8ff'); oval(ctx, -0.1, FOOT - 34, 1, 1, '#ff5a6c')
    },
  ],
  i: [
    (ctx) => {
      block(ctx, -7.6, 14, 6, '#e6d9b6', '#ab9767', '#8d7a4e', 0)
      for (let i = 0; i < 3; i++) shape(ctx, [[-7.6 + i * 4.67, FOOT - 6], [-7.6 + i * 4.67, FOOT - 10.4], [-2.93 + i * 4.67, FOOT - 6]], i % 2 ? '#7c8798' : '#94a0b3')
      box(ctx, -5.6, FOOT - 4, 4.4, 4, '#5a4a2d'); box(ctx, 1.4, FOOT - 4, 3.6, 2, '#ffd873')
    },
    (ctx) => {
      block(ctx, 2.4, 3, 17, '#d3694c', '#8f3a28', '#5d2418', 1)
      block(ctx, -8.4, 13, 8.6, '#d9ccaa', '#9d8a5d', '#7b6b47', 3)
      windows(ctx, -7, FOOT - 7, 4, 1, 3, 0, 2, 2, '#ffd873', '#6d6347'); box(ctx, -6.6, FOOT - 3.6, 5, 3.6, '#54452b')
      box(ctx, 2.4, FOOT - 16, 3, 1.6, '#f4e7d0')
    },
    (ctx) => {
      for (const x of [-7.6, -2.6]) { block(ctx, x, 3.2, 21, '#e2e6ee', '#8a93a5', '#4b5261', 1); box(ctx, x, FOOT - 19.4, 3.2, 1.9, '#ef5a4a') }
      block(ctx, -8.8, 17, 9.6, '#cfd5df', '#808a9d', '#5b6475', 3)
      windows(ctx, -7.4, FOOT - 8, 5, 1, 3, 0, 2, 2.1, '#ffd873', '#59627a')
      box(ctx, -7, FOOT - 4, 6, 4, '#3f4757')
      oval(ctx, 5, FOOT - 9.6, 3.6, 1.6, '#f0f3f8'); box(ctx, 1.4, FOOT - 9.6, 7.2, 6, run(ctx, 1, 0, 9, 0, '#eef1f6', '#8d97a9'))
    },
  ],
}
// Where smoke leaves a factory of each size.
export const CHIMNEYS = [[], [[3.9, FOOT - 18]], [[-6, FOOT - 22], [-1, FOOT - 22]]]

export function drawRubble(ctx) {
  oval(ctx, 0, 3, 9, 5.4, 'rgba(40,34,28,0.55)')
  for (const [x, y, r, col] of [[-4, 2, 3.4, '#8b857c'], [3, 4, 3.8, '#79736b'], [1, -1, 3, '#a19a8f'], [-6, 5, 2.2, '#6a645c'], [6, 0, 2.2, '#8f887d']]) {
    shape(ctx, [[x - r, y + r * 0.5], [x - r * 0.6, y - r * 0.6], [x + r * 0.3, y - r * 0.8], [x + r, y], [x + r * 0.6, y + r * 0.6]], col)
    shape(ctx, [[x - r * 0.6, y - r * 0.6], [x + r * 0.3, y - r * 0.8], [x, y - r * 0.1]], 'rgba(255,255,255,0.22)')
  }
}

export function drawFlame(ctx) {
  for (const [s, col] of [[1, '#ef4444'], [0.68, '#fb923c'], [0.38, '#fef08a']]) {
    ctx.fillStyle = col
    ctx.beginPath(); ctx.moveTo(0, -11 * s); ctx.bezierCurveTo(9 * s, -3 * s, 8 * s, 8, 0, 8); ctx.bezierCurveTo(-8 * s, 8, -8 * s, -1 * s, -2.5 * s, -4 * s); ctx.bezierCurveTo(-2 * s, -7 * s, -1 * s, -9 * s, 0, -11 * s); ctx.fill()
  }
}

export function drawBolt(ctx) {
  ctx.fillStyle = 'rgba(16,14,20,0.82)'
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill()
  shape(ctx, [[1.4, -3.9], [-2.6, 0.7], [-0.2, 0.7], [-1.4, 3.9], [2.6, -0.8], [0.2, -0.8]], '#fde047')
}

// ── For the rail ───────────────────────────────────────────────
export const PICTURES = {
  bulldoze(ctx) {
    oval(ctx, 0, 8.4, 10, 2, 'rgba(0,0,0,0.4)')
    ctx.fillStyle = '#2b303c'; ctx.beginPath(); ctx.roundRect(-9, 2.6, 13, 5.8, 2.9); ctx.fill()
    for (const x of [-6, -2.5, 1]) oval(ctx, x, 5.5, 1.5, 1.5, '#8b93a5')
    box(ctx, -8, -2.4, 11, 5.4, run(ctx, 0, -2, 0, 3, '#ffd34d', '#dd8f10'))
    box(ctx, -7.4, -8, 6, 5.8, '#f4b32a'); box(ctx, -6.4, -7, 4, 3.6, '#a9ddf5'); box(ctx, -8, -9, 7.2, 1.3, '#8a5608')
    ctx.strokeStyle = '#8a93a5'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(2, 1); ctx.lineTo(7, 3); ctx.stroke()
    shape(ctx, [[6.6, -2.6], [8.6, -1.6], [8, 5], [10.4, 8.4], [6.6, 8.4]], '#cdd5e2')
  },
  road(ctx) { drawRoad(ctx, [false, true, false, true]) },
  power(ctx) { drawPylon(ctx) },
  'zone-r': (ctx) => { ctx.translate(-0.5, 1); HOUSES.r[0](ctx, 0) },
  'zone-c': (ctx) => { ctx.translate(-0.5, 0); HOUSES.c[0](ctx, 0) },
  'zone-i': (ctx) => { ctx.translate(0, 2); ctx.scale(0.86, 0.86); HOUSES.i[1](ctx) },
}
