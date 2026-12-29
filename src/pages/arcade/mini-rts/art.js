// MiniRts — everything that is drawn on the map: ground, gold and wood, the
// buildings and the people of both sides. 22 units to a tile, each function
// paints around 0,0. The tools beside the map show the same drawings.

import { speck } from '../../../components/arcade/sprite'

const TAU = Math.PI * 2
export const TEAMS = { player: ['#8ec5ff', '#2f6fe4', '#173a86'], enemy: ['#ffb1a6', '#dd3a3a', '#7a1420'] }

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
const stroke = (ctx, colour, width, pts) => {
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke()
}
const ball = (ctx, x, y, r, light, dark) => {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.1)
  g.addColorStop(0, light); g.addColorStop(1, dark)
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
}

// ── Ground ─────────────────────────────────────────────────────
// `kind(c, r)` is 0 grass, 1 forest, 2 rock, as the tiles lie on the picture.
export function drawGround(ctx, cols, rows, tile, kind) {
  const w = cols * tile, h = rows * tile
  box(ctx, 0, 0, w, h, run(ctx, 0, 0, w, h, '#4c8f4f', '#3b7a45', '#2f693f'))
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if ((c + r) % 2) box(ctx, c * tile, r * tile, tile, tile, 'rgba(8,40,20,0.10)')
    for (let i = 0; i < 5; i++) {
      const x = (c + speck(c, r, i)) * tile, y = (r + speck(r, c, i + 6)) * tile
      stroke(ctx, i % 2 ? 'rgba(196,232,140,0.28)' : 'rgba(8,44,22,0.30)', 0.8, [[x - 1, y - 2], [x, y], [x + 1.2, y - 2.6]])
    }
    if (kind(c, r) === 1) { ctx.fillStyle = 'rgba(10,54,30,0.42)'; ctx.beginPath(); ctx.arc((c + 0.5) * tile, (r + 0.6) * tile, tile * 0.78, 0, TAU); ctx.fill() }
    if (kind(c, r) === 2) { ctx.fillStyle = 'rgba(122,116,104,0.42)'; ctx.beginPath(); ctx.arc((c + 0.5) * tile, (r + 0.6) * tile, tile * 0.7, 0, TAU); ctx.fill() }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + 0.5) * tile + (speck(c, r, 30) - 0.5) * 5, y = (r + 0.5) * tile + (speck(r, c, 31) - 0.5) * 4
    if (kind(c, r) === 1) fir(ctx, x, y + 7, 0.85 + speck(c, r, 32) * 0.4)
    if (kind(c, r) === 2) rock(ctx, x, y + 6, 0.85 + speck(c, r, 33) * 0.35)
  }
}
function fir(ctx, x, y, s) {
  oval(ctx, x + 2 * s, y, 7 * s, 2.4 * s, 'rgba(4,24,12,0.42)')
  box(ctx, x - 1.1 * s, y - 4 * s, 2.2 * s, 4.4 * s, '#5d4027')
  for (const [w, top, foot] of [[7.4, -13, -3], [6, -17, -8], [4.2, -21, -13]]) {
    shape(ctx, [[x, y + top * s], [x + w * s, y + foot * s], [x - w * s, y + foot * s]], '#1f6b3f')
    shape(ctx, [[x, y + top * s], [x - w * s, y + foot * s], [x - w * 0.1 * s, y + foot * s]], '#43a05a')
  }
}
function rock(ctx, x, y, s) {
  oval(ctx, x + 2 * s, y, 9 * s, 2.8 * s, 'rgba(6,20,12,0.4)')
  shape(ctx, [[x - 9 * s, y], [x - 6 * s, y - 9 * s], [x, y - 14 * s], [x + 6 * s, y - 8 * s], [x + 9 * s, y]], '#6d7280')
  shape(ctx, [[x - 9 * s, y], [x - 6 * s, y - 9 * s], [x, y - 14 * s], [x - 1.5 * s, y - 6 * s], [x - 3 * s, y]], '#a5abb8')
  shape(ctx, [[x, y - 14 * s], [x + 6 * s, y - 8 * s], [x + 2.5 * s, y - 6 * s]], '#878d9b')
}

export function drawGold(ctx) {
  oval(ctx, 1, 6.5, 10, 3, 'rgba(6,20,12,0.4)')
  shape(ctx, [[-10, 6], [-8, -2], [-2, -6.5], [5, -4.5], [10, 1], [9, 6.5]], '#7a6238')
  for (const [x, y, r] of [[-5, 1.5, 3.4], [1.5, -2.4, 3.7], [5.4, 2.6, 3.3], [-0.6, 3.8, 3.1]]) {
    shape(ctx, [[x - r, y + r * 0.4], [x - r * 0.4, y - r], [x + r * 0.7, y - r * 0.7], [x + r, y + r * 0.5], [x, y + r]], '#e59b0b')
    shape(ctx, [[x - r, y + r * 0.4], [x - r * 0.4, y - r], [x + r * 0.7, y - r * 0.7], [x, y]], '#ffe27a')
  }
}
export function drawWood(ctx) {
  oval(ctx, 1, 6.5, 10.5, 2.8, 'rgba(6,20,12,0.4)')
  for (const [x, y] of [[-6, 3.6], [0.6, 3.6], [7, 3.6], [-2.8, -1.6], [3.8, -1.6], [0.5, -6.4]]) {
    ball(ctx, x, y, 3.5, '#b9743c', '#6b3c18')
    oval(ctx, x, y, 2.5, 2.5, '#eac48c'); oval(ctx, x, y, 1.2, 1.2, '#c18d52')
  }
}

// ── Buildings ──────────────────────────────────────────────────
// `size` is the edge of the plot in units, a building may be a little higher.
const plot = (ctx, h, team) => {
  ctx.fillStyle = 'rgba(94,74,48,0.62)'
  ctx.beginPath(); ctx.roundRect(-h + 1, -h + 1, h * 2 - 2, h * 2 - 2, 6); ctx.fill()
  ctx.strokeStyle = TEAMS[team][1]; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = 1
}
const flag = (ctx, x, y, team, s = 1) => {
  stroke(ctx, '#e8e2d2', 1.1 * s, [[x, y], [x, y - 12 * s]])
  shape(ctx, [[x, y - 12 * s], [x + 8.5 * s, y - 9.6 * s], [x, y - 7 * s]], TEAMS[team][1])
}
const wall = (ctx, x, y, w, h, light = '#efe4cc', dark = '#b59f7c') => {
  shape(ctx, [[x + w, y + h], [x + w, y + h * 0.35], [x + w + 4, y + h - 2], [x + w + 3, y + h + 1.5]], 'rgba(20,12,4,0.34)')
  box(ctx, x, y, w, h, run(ctx, x, 0, x + w, 0, light, dark))
}
const roof = (ctx, x, y, w, h, team, over = 2.5) => {
  shape(ctx, [[x - over, y], [x + w * 0.2, y - h], [x + w * 0.8, y - h], [x + w + over, y]], run(ctx, 0, y - h, 0, y, TEAMS[team][0], TEAMS[team][1], TEAMS[team][2]))
  box(ctx, x - over, y - 1, w + over * 2, 1.6, TEAMS[team][2])
}

export const HOUSES = {
  townhall(ctx, team) {
    plot(ctx, 33, team)
    wall(ctx, -22, -4, 44, 26); roof(ctx, -22, -4, 44, 13, team)
    wall(ctx, -8, -17, 16, 39, '#fff4dc', '#c9b48e'); roof(ctx, -8, -17, 16, 11, team, 3)
    flag(ctx, 0, -27, team)
    ctx.fillStyle = '#4a2f19'; ctx.beginPath(); ctx.moveTo(-4.5, 22); ctx.lineTo(-4.5, 13); ctx.arc(0, 13, 4.5, Math.PI, 0); ctx.lineTo(4.5, 22); ctx.fill()
    oval(ctx, 0, -8, 3.6, 3.6, '#5b4630'); oval(ctx, 0, -8, 2.7, 2.7, '#fff6d8')
    stroke(ctx, '#3b2a19', 0.8, [[0, -10], [0, -8], [1.6, -7.4]])
    for (const x of [-18, -12.5, 9.5, 15]) box(ctx, x, 5, 3.6, 5.4, '#ffd873')
  },
  farm(ctx, team) {
    plot(ctx, 22, team)
    for (let i = 0; i < 4; i++) { box(ctx, 1 + i * 4.8, 1, 3.3, 18, '#6f4d29'); for (let j = 0; j < 4; j++) oval(ctx, 2.6 + i * 4.8, 3.4 + j * 4.5, 1.7, 1.9, j % 2 ? '#f2c94c' : '#a5cf4f') }
    wall(ctx, -18, -5, 17, 21, '#e88a72', '#a5442f'); roof(ctx, -18, -5, 17, 10, team)
    box(ctx, -13, 6, 7.4, 10, '#fff1dc'); stroke(ctx, '#a5442f', 1, [[-13, 6], [-5.6, 16]]); stroke(ctx, '#a5442f', 1, [[-5.6, 6], [-13, 16]])
    wall(ctx, 5, -15, 8, 14, '#f0f2f6', '#9ca5b5'); oval(ctx, 9, -15, 4, 3, TEAMS[team][0])
  },
  barracks(ctx, team) {
    plot(ctx, 22, team)
    wall(ctx, -18, -4, 34, 21, '#c9cedb', '#7e8799'); roof(ctx, -18, -4, 34, 11, team)
    ctx.fillStyle = '#33291f'; ctx.beginPath(); ctx.moveTo(-5.4, 17); ctx.lineTo(-5.4, 9); ctx.arc(0, 9, 5.4, Math.PI, 0); ctx.lineTo(5.4, 17); ctx.fill()
    for (const x of [-15, 9.5]) box(ctx, x, 3, 4, 4.6, '#ffd873')
    stroke(ctx, '#f3f5fa', 1.7, [[-4.6, 3.6], [4.6, -4.6]]); stroke(ctx, '#f3f5fa', 1.7, [[4.6, 3.6], [-4.6, -4.6]])
    stroke(ctx, '#8a5a1e', 1.9, [[-4.9, 1.6], [-2.9, 3.8]]); stroke(ctx, '#8a5a1e', 1.9, [[4.9, 1.6], [2.9, 3.8]])
    flag(ctx, 13, -13, team, 0.85)
  },
  tower(ctx, team) {
    plot(ctx, 22, team)
    oval(ctx, 3, 15, 13, 4, 'rgba(20,12,4,0.34)')
    shape(ctx, [[-8, -12], [8, -12], [10, 16], [-10, 16]], run(ctx, -10, 0, 10, 0, '#e3e7ef', '#a3abbb', '#6c7587'))
    for (const [x, y] of [[-6, -4], [1, 1], [-4, 7], [3, 10]]) box(ctx, x, y, 4.4, 1.8, 'rgba(60,68,86,0.28)')
    box(ctx, -11, -18, 22, 7, run(ctx, -11, 0, 11, 0, '#eef1f6', '#8b94a6'))
    for (let i = 0; i < 4; i++) box(ctx, -11 + i * 6, -21.5, 4, 4, i < 2 ? '#e9edf4' : '#a4adbd')
    box(ctx, -1.6, -7, 3.2, 7, '#252b38')
    flag(ctx, 0, -20, team, 0.8)
  },
}
export function drawRuin(ctx, h) {
  ctx.fillStyle = 'rgba(48,40,32,0.55)'
  ctx.beginPath(); ctx.roundRect(-h + 1, -h + 1, h * 2 - 2, h * 2 - 2, 6); ctx.fill()
  for (let i = 0; i < 9; i++) rock(ctx, (speck(i, 1) - 0.5) * h * 1.4, (speck(i, 2) - 0.3) * h * 1.2, 0.35 + speck(i, 3) * 0.25)
}

// ── People ─────────────────────────────────────────────────────
// Looking to the right, the feet at y = 7.
const body = (ctx, team, x = 0, y = 0) => {
  box(ctx, x - 2.6, y + 4.4, 2, 3, '#3b2c22'); box(ctx, x + 0.8, y + 4.4, 2, 3, '#3b2c22')
  ctx.fillStyle = run(ctx, x - 4, 0, x + 4, 0, TEAMS[team][0], TEAMS[team][1])
  ctx.beginPath(); ctx.roundRect(x - 3.9, y - 2.2, 7.8, 7.8, 2.6); ctx.fill()
}
const face = (ctx, x, y) => { ball(ctx, x, y, 3.2, '#ffe6c8', '#e0a876'); oval(ctx, x + 1.5, y - 0.1, 0.6, 0.8, '#2a1a12') }

export const PEOPLE = {
  peasant(ctx, team) {
    stroke(ctx, '#7d5227', 1.4, [[3.4, 4.6], [7.6, -4.4]]); stroke(ctx, '#d8dee8', 1.7, [[5, -5.2], [7.6, -4.8], [9.6, -2.6]])
    body(ctx, team); face(ctx, 0.3, -4.6)
    oval(ctx, 0.2, -6, 5.2, 1.7, '#d99b2b'); ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(0.2, -6.3, 2.9, Math.PI, 0); ctx.fill()
  },
  sword(ctx, team) {
    stroke(ctx, '#eef2f8', 1.9, [[5, 2.6], [9.2, -6.6]]); stroke(ctx, '#a06a1f', 1.6, [[3.4, 1.4], [6.6, 3]])
    body(ctx, team); face(ctx, 0.4, -4.4)
    ctx.fillStyle = run(ctx, -4, 0, 4, 0, '#f2f5fa', '#8d97a9'); ctx.beginPath(); ctx.arc(0.1, -5, 4, Math.PI * 0.95, Math.PI * 2.02); ctx.fill()
    shape(ctx, [[-0.6, -8.6], [-3.2, -11.6], [1.4, -9.4]], TEAMS[team][1])
    shape(ctx, [[-7.6, -1.6], [-1.8, -1.6], [-2, 3], [-4.7, 6.2], [-7.4, 3]], '#dfe5ee'); shape(ctx, [[-6.6, -0.6], [-2.8, -0.6], [-3, 2.7], [-4.7, 4.8], [-6.4, 2.7]], TEAMS[team][1])
  },
  archer(ctx, team) {
    body(ctx, team); face(ctx, 0.5, -4.4)
    ctx.fillStyle = '#4c9a3b'; ctx.beginPath(); ctx.arc(0, -4.9, 4, Math.PI * 0.75, Math.PI * 1.95); ctx.lineTo(-1, -4); ctx.fill()
    shape(ctx, [[-2, -8.6], [-6.4, -6.2], [-3, -3.4]], '#3a7a2d')
    ctx.strokeStyle = '#8a5a26'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(3.2, 0, 6.6, -1.15, 1.15); ctx.stroke()
    stroke(ctx, 'rgba(255,255,255,0.85)', 0.6, [[5.9, -6], [4.2, 0], [5.9, 6]]); stroke(ctx, '#f2e7cf', 1, [[2, 0], [11, 0]])
  },
  cavalry(ctx, team) {
    for (const x of [-6, -3, 3.4, 6]) box(ctx, x, 3, 1.8, 5, '#5c3a20')
    ctx.fillStyle = run(ctx, 0, -2, 0, 5, '#b9804c', '#7d4f2a'); ctx.beginPath(); ctx.roundRect(-8, -1.6, 16, 6.4, 3.2); ctx.fill()
    shape(ctx, [[5, 1], [7.4, -7.4], [11.8, -5.6], [12, -3.2], [9, -2.4], [8.4, 2]], '#a56e3e'); stroke(ctx, '#4f2f17', 1.6, [[6.4, -6.6], [4.6, -1]]); stroke(ctx, '#4f2f17', 1.6, [[-7.6, 0], [-10, 4]])
    box(ctx, -3.6, -2.4, 6.4, 5, TEAMS[team][1])
    stroke(ctx, '#e9d9b4', 1.3, [[-3, -1], [13, -9.6]]); shape(ctx, [[15.6, -11], [12, -10.4], [13.2, -8]], '#f2f5fa')
    ctx.save(); ctx.translate(-0.6, -5.4); ctx.scale(0.8, 0.8); body(ctx, team); face(ctx, 0.4, -4.4)
    ctx.fillStyle = '#e4e9f1'; ctx.beginPath(); ctx.arc(0.1, -5, 4, Math.PI * 0.95, Math.PI * 2.02); ctx.fill(); shape(ctx, [[0, -8.6], [-4, -11], [1.6, -10]], TEAMS[team][1]); ctx.restore()
  },
}
