// The greenhouse in the morning: white iron and glass, a potting bench, the
// garden outside in three seasons, and on the sill every flower that has grown.
// All of it stands still and is painted once per season and size of the stage.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { drawFlower, drawPot } from './flowers.js'
import { W } from './rules.js'

const TAU = Math.PI * 2
export const SILL = 392, BENCH = 486
export const SEASONS = [
  { name: 'Late winter', from: 0, hue: '#7cc4dd', sky: ['#a9d3e4', '#dcecf0', '#f6efe4'], far: '#b7ccd3', near: ['#dfeaec', '#a9c2c4'], ground: '#eef4f4', sun: '#fff4d8', leaf: null, snow: true },
  { name: 'Spring', from: 5, hue: '#8fd070', sky: ['#9fd6ee', '#d3eef2', '#fbf6dc'], far: '#b9dcc0', near: ['#a8d89a', '#7cba7c'], ground: '#bfe3a2', sun: '#fff6cf', leaf: ['#f7c6da', '#fde4ee', '#e79dbd'] },
  { name: 'Summer', from: 10, hue: '#f2b34e', sky: ['#7ec3e4', '#cfeaea', '#ffeab8'], far: '#a7cfa5', near: ['#7fbf6e', '#4f9a58'], ground: '#a5d07c', sun: '#ffe9a0', leaf: ['#6fb35c', '#9ad06f', '#4d934a'] },
]
export const seasonOf = (level) => Math.floor(level / 5)

const fade = (g, y0, y1, stops) => { const s = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }
const across = (g, x0, x1, stops) => { const s = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }

function tree(g, x, y, h, p, next) {
  g.strokeStyle = p.snow ? '#8fa3a8' : '#8a7f6a'; g.lineCap = 'round'
  const branch = (bx, by, a, l, w) => {
    const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l
    g.lineWidth = w; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a) * l * 0.5 + 3, by + Math.sin(a) * l * 0.5, ex, ey); g.stroke()
    if (p.snow && w > 1) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = w * 0.4; g.beginPath(); g.moveTo(bx - 1, by); g.lineTo(ex - 1, ey - 1); g.stroke(); g.strokeStyle = '#8fa3a8' }
    if (l < h * 0.13) { if (p.leaf) for (let i = 0; i < 7; i++) { g.fillStyle = p.leaf[Math.floor(next() * 3)]; g.globalAlpha = 0.72; g.beginPath(); g.arc(ex + (next() - 0.5) * h * 0.24, ey + (next() - 0.5) * h * 0.2, h * (0.03 + next() * 0.035), 0, TAU); g.fill(); g.globalAlpha = 1 } return }
    for (const t of [-0.5, 0.42]) branch(ex, ey, a + t + (next() - 0.5) * 0.3, l * (0.62 + next() * 0.14), w * 0.62)
  }
  branch(x, y, -Math.PI / 2, h * 0.34, h * 0.042)
}
function outside(g, v, p, next) {
  g.fillStyle = fade(g, v.top, SILL, [[0, p.sky[0]], [0.55, p.sky[1]], [1, p.sky[2]]]); g.fillRect(v.left, v.top, v.w, SILL - v.top)
  const sun = [v.left + v.w * 0.78, v.top + (SILL - v.top) * 0.24]
  glow(g, ...sun, 330, p.sun, 0.8); glow(g, ...sun, 120, '#ffffff', 0.9)
  g.fillStyle = p.far; g.beginPath(); g.moveTo(v.left, SILL); for (let x = v.left; x <= v.right; x += 8) g.lineTo(x, 300 + Math.sin(x / 110) * 16 + Math.sin(x / 47 + 2) * 7); g.lineTo(v.right, SILL); g.fill()
  for (let x = v.left; x < v.right; x += 34 + next() * 30) tree(g, x, 342, 62 + next() * 40, { ...p, leaf: p.leaf }, next)
  g.fillStyle = fade(g, 330, SILL, [[0, p.near[0]], [1, p.near[1]]]); g.beginPath(); g.moveTo(v.left, SILL); for (let x = v.left; x <= v.right; x += 8) g.lineTo(x, 338 + Math.sin(x / 150 + 1) * 9); g.lineTo(v.right, SILL); g.fill()
  for (const [x, h] of [[v.left + v.w * 0.17, 190], [v.left + v.w * 0.9, 170]]) tree(g, x, 372, h, p, next)
  // a hedge and the path to the door
  for (let x = v.left; x < v.right; x += 9) { g.fillStyle = p.snow ? '#9db8b5' : next() > 0.5 ? '#6fae68' : '#5c9c5c'; g.beginPath(); g.arc(x, 380 + next() * 6, 9 + next() * 5, 0, TAU); g.fill(); if (p.snow) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, 372 + next() * 3, 8, 3.6, 0, 0, TAU); g.fill() } }
  // the glass keeps the garden soft
  g.fillStyle = 'rgba(236,247,242,0.34)'; g.fillRect(v.left, v.top, v.w, SILL - v.top)
  if (p.snow) for (let i = 0; i < 90; i++) { const x = v.left + next() * v.w, y = SILL - next() ** 3 * 90; glow(g, x, y, 12 + next() * 16, '#ffffff', 0.4) }
}
const bar = (g, x, y, w, h, flat) => { // white iron, lit from the right
  g.fillStyle = 'rgba(62,98,92,0.22)'; g.fillRect(x + (flat ? 0 : -w * 0.5), y + (flat ? h : 0), w, h > w ? h : h * 0.7)
  g.fillStyle = flat ? fade(g, y, y + h, [[0, '#ffffff'], [0.5, '#e6eee9'], [1, '#a9beb6']]) : across(g, x, x + w, [[0, '#a9beb6'], [0.45, '#eef4f0'], [1, '#ffffff']]); g.fillRect(x, y, w, h)
}
function iron(g, v) {
  const mid = W / 2, gap = 98
  g.lineCap = 'butt'
  for (let x = mid % gap - gap * 2; x < v.right; x += gap) if (x > v.left - 6) bar(g, x - 3.5, v.top, 7, SILL - v.top)
  for (const y of [168, 280]) bar(g, v.left, y, v.w, 5, true)
  // the fan over the middle
  for (const [colour, width, off] of [['rgba(62,98,92,0.22)', 8, 3], ['#b7cac2', 8, 0], ['#f7fbf8', 5.5, 0.6]]) { g.strokeStyle = colour; g.lineWidth = width; for (const r of [gap, gap * 2]) { g.beginPath(); g.arc(mid - off, 168 + off * 0.5, r, Math.PI, 0); g.stroke() } }
  bar(g, v.left, 12, v.w, 13, true)
  for (let x = mid % gap - gap * 2; x < v.right; x += gap / 2) { g.fillStyle = '#8fa89f'; g.beginPath(); g.arc(x, 18, 2, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 0.5, 17.4, 0.9, 0, TAU); g.fill() }
  // light that lies on the panes
  g.save(); g.globalCompositeOperation = 'lighter'
  for (const [x, w, a] of [[-60, 46, 0.09], [60, 20, 0.07], [330, 70, 0.08], [520, 26, 0.09]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x + 150, v.top); g.lineTo(x + 150 + w, v.top); g.lineTo(x + w - 60, SILL); g.lineTo(x - 60, SILL); g.fill() }
  g.restore()
}
// `grown`: which flowers stand on the sill, and how many heads each has.
function sill(g, v, grown) {
  g.fillStyle = fade(g, SILL, SILL + 11, [[0, '#ffffff'], [0.25, '#eef3ef'], [1, '#b4c6be']]); g.fillRect(v.left, SILL, v.w, 11)
  grown.forEach((heads, i) => {
    const x = 27 + i * 39, k = 0.52
    g.save(); g.translate(x, SILL - 46 * k + 1); g.scale(k, k); if (!heads) g.globalAlpha = 0.72
    drawPot(g, 24, true); if (heads) drawFlower(g, i, 1, heads); drawPot(g, 24); g.restore()
  })
  g.fillStyle = 'rgba(228,242,236,0.42)'; g.fillRect(v.left, SILL - 74, v.w, 74) // they stand further back than what one plays with
}
function bench(g, v, next) {
  g.fillStyle = fade(g, SILL + 11, BENCH, [[0, '#8fb0a2'], [0.2, '#a9c6b8'], [1, '#9dbcae']]); g.fillRect(v.left, SILL + 11, v.w, BENCH - SILL - 11)
  for (let x = v.left - (v.left % 34) - 34; x < v.right; x += 34) { g.fillStyle = 'rgba(52,88,76,0.35)'; g.fillRect(x, SILL + 11, 1.6, BENCH - SILL - 11); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + 1.6, SILL + 11, 1.2, BENCH - SILL - 11) }
  g.fillStyle = 'rgba(40,72,62,0.25)'; g.fillRect(v.left, SILL + 11, v.w, 5)
  // under the bench
  g.fillStyle = fade(g, BENCH, BENCH + 180, [[0, '#33483f'], [1, '#1d2c27']]); g.fillRect(v.left, BENCH, v.w, v.bottom - BENCH)
  const floor = BENCH + 96
  if (v.bottom > floor) {
    g.fillStyle = fade(g, floor, floor + 120, [[0, '#7d8f86'], [1, '#aebcb3']]); g.fillRect(v.left, floor, v.w, v.bottom - floor)
    g.strokeStyle = 'rgba(38,58,50,0.45)'; g.lineWidth = 1.4
    for (let y = floor, h = 13; y < v.bottom; y += h, h *= 1.32) { g.beginPath(); g.moveTo(v.left, y); g.lineTo(v.right, y); g.stroke() }
    for (let x = -12; x <= 12; x++) { g.beginPath(); g.moveTo(W / 2 + x * 56, floor); g.lineTo(W / 2 + x * 120, floor + 150); g.stroke() }
  }
  for (const [x, half] of [[64, 24], [122, 18], [470, 26], [532, 20], [v.left + 24, 19], [v.right - 28, 22]]) for (let n = 0; n < 3; n++) { g.save(); g.translate(x, floor - 46 - n * 15); g.scale(half / 24, 1); drawPot(g, 24, true); drawPot(g, 24); g.restore() }
  g.fillStyle = '#4c6a7a'; g.beginPath(); g.roundRect(268, floor - 50, 56, 50, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(274, floor - 46, 5, 42) // a watering can
  g.strokeStyle = '#4c6a7a'; g.lineWidth = 6; g.beginPath(); g.moveTo(322, floor - 16); g.lineTo(356, floor - 52); g.stroke(); g.lineWidth = 4.4; g.beginPath(); g.arc(270, floor - 28, 20, Math.PI * 0.55, Math.PI * 1.5); g.stroke(); g.fillStyle = '#5d8093'; g.beginPath(); g.ellipse(358, floor - 55, 9, 4, -0.7, 0, TAU); g.fill()
  g.fillStyle = 'rgba(16,30,25,0.42)'; g.fillRect(v.left, BENCH, v.w, floor - BENCH) // in the shade
  g.fillStyle = fade(g, BENCH, BENCH + 26, [[0, 'rgba(8,18,14,0.7)'], [1, 'rgba(8,18,14,0)']]); g.fillRect(v.left, BENCH + 12, v.w, 26)
  // the top: planks from the side, light on their edge
  g.fillStyle = fade(g, BENCH - 7, BENCH, [[0, '#f0dcba'], [1, '#d9bd92']]); g.fillRect(v.left, BENCH - 7, v.w, 7)
  g.fillStyle = fade(g, BENCH, BENCH + 13, [[0, '#c9a878'], [1, '#8d6c44']]); g.fillRect(v.left, BENCH, v.w, 13)
  for (let i = 0; i < v.w / 9; i++) { const x = v.left + next() * v.w; g.fillStyle = next() > 0.5 ? 'rgba(92,60,28,0.35)' : 'rgba(255,240,212,0.35)'; g.fillRect(x, BENCH + 1.5 + next() * 9.5, 12 + next() * 46, 0.8) }
  for (let x = v.left + 60; x < v.right; x += 146) { g.fillStyle = 'rgba(66,42,18,0.65)'; g.fillRect(x, BENCH, 1.4, 13); g.fillStyle = '#7b8b86'; g.beginPath(); g.arc(x - 6, BENCH + 6.5, 1.7, 0, TAU); g.arc(x + 7, BENCH + 6.5, 1.7, 0, TAU); g.fill() }
  for (let i = 0; i < 46; i++) { const x = v.left + next() * v.w; g.fillStyle = next() > 0.4 ? '#6b4a2a' : '#4a321c'; g.beginPath(); g.ellipse(x, BENCH - 2.4 - next() * 2.6, 1 + next() * 2, 0.8 + next() * 0.8, 0, 0, TAU); g.fill() } // crumbs of soil
}
// Plants that frame the picture left and right: they stand close to the eye.
function near(g, v, side, next) {
  const edge = side < 0 ? v.left : v.right
  for (let i = 0; i < 15; i++) {
    const y = BENCH + 34 - i * 11 - next() * 22, len = 62 + next() * 60, a = (side < 0 ? -0.5 : Math.PI + 0.5) + (next() - 0.5) * 1.5 * -side - side * 0.1, w = 15 + next() * 13, dark = i < 7
    g.save(); g.translate(edge + side * 34, y); g.rotate(a)
    g.fillStyle = dark ? '#1f5a43' : i % 3 ? '#2f7a55' : '#4a9a63'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -w, len * 0.8, -w * 0.8, len, 0); g.bezierCurveTo(len * 0.8, w * 0.8, len * 0.3, w, 0, 0); g.fill()
    g.strokeStyle = 'rgba(206,240,206,0.5)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.94, 0); g.stroke(); g.lineWidth = 0.6
    for (let k = 1; k < 7; k++) { const x = (k / 7) * len; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 11, -w * 0.62 * Math.sin((k / 7) * Math.PI)); g.moveTo(x, 0); g.lineTo(x + 11, w * 0.62 * Math.sin((k / 7) * Math.PI)); g.stroke() }
    g.restore()
  }
}
// A basket hangs from the beam in each upper corner, where there is room.
function basket(g, x, y, next) {
  g.strokeStyle = '#5d6f68'; g.lineWidth = 1.3; for (const d of [-24, 0, 24]) { g.beginPath(); g.moveTo(x, y - 58); g.lineTo(x + d, y); g.stroke() }
  g.fillStyle = '#8a6a42'; g.beginPath(); g.moveTo(x - 27, y); g.quadraticCurveTo(x, y + 44, x + 27, y); g.fill()
  for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(52,32,12,0.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 24 + i * 6, y); g.quadraticCurveTo(x - 12 + i * 3, y + 24, x, y + 26); g.stroke() }
  for (let i = 0; i < 46; i++) { const a = next() * Math.PI, r = 14 + next() * 24, lx = x + Math.cos(a) * r * 1.1, ly = y - 5 + (next() - 0.35) * 26 + Math.abs(Math.cos(a)) * 12; g.fillStyle = ['#3d8a58', '#6bb468', '#2c6b48'][i % 3]; g.save(); g.translate(lx, ly); g.rotate(next() * TAU); g.beginPath(); g.ellipse(0, 0, 7, 3.4, 0, 0, TAU); g.fill(); g.restore(); if (i % 5 === 0) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(lx, ly - 3, 2.6, 0, TAU); g.fill(); g.fillStyle = '#ffd35c'; g.beginPath(); g.arc(lx, ly - 3, 1, 0, TAU); g.fill() } }
}

export function paintHouse(g, v, season, grown) {
  const p = SEASONS[season], next = seeded(season * 37 + 9)
  outside(g, v, p, next)
  iron(g, v)
  sill(g, v, grown)
  bench(g, v, next)
  if (v.left < -40) for (const side of [-1, 1]) { basket(g, side < 0 ? v.left + 46 : v.right - 46, 92, next); near(g, v, side, next) }
  if (v.top < -60) for (const x of [70, W - 70]) basket(g, x, v.top + 92, next)
  // morning light falls in from the right
  g.save(); g.globalCompositeOperation = 'lighter'
  for (const [x, w, a] of [[620, 70, 0.07], [480, 44, 0.05], [340, 90, 0.05]]) { const s = g.createLinearGradient(0, v.top, 0, BENCH); s.addColorStop(0, `rgba(255,240,196,${a * 1.6})`); s.addColorStop(1, 'rgba(255,240,196,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(x, v.top); g.lineTo(x + w, v.top); g.lineTo(x + w - 260, BENCH); g.lineTo(x - 300, BENCH); g.fill() }
  g.restore()
}
