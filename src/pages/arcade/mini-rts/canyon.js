// The canyon: sand between red walls, palms, boulders, gold and dead trees. Seen from
// above at a slant, the sun on the left. `field` is { w, h, cols, rows, kind(c, r) } as it
// lies on the screen: on an upright phone it is turned.
//
//   paintGround(g, view, field)      the floor and the walls around it
//   paintRow(g, field, r)            what stands on row r: palms and boulders
//   drawNode(g, type, part, n)       gold or wood with `part` of it left, its foot at (0, 0)
//   hourOf(u)                        → { tint, night, u }
import { seeded } from '../../../components/arcade/canvasArt'
import { FOREST, ROCK, TILE } from './engine'

const { PI, sin, cos, min, max, floor, abs } = Math
const poly = (g, pts, color) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const oval = (g, x, y, rx, ry, color, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }
export const luck = (i, n) => { const v = sin(i * 127.1 + n * 311.7) * 43758.5453; return v - floor(v) }

/* ── Things that stand ───────────────────────────────── */
const palm = (g, x, y, s, n) => {
  const lean = (luck(n, 1) - 0.5) * 7 * s, top = [x + lean, y - 21 * s]
  oval(g, x + 8 * s, y - 0.6, 11 * s, 3.2 * s, 'rgba(70,24,40,0.28)')
  for (const [w, c] of [[3.4, '#6d4030'], [1.5, '#b07a4c']]) { g.strokeStyle = c; g.lineWidth = w * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - (w < 2 ? 0.7 : 0), y); g.quadraticCurveTo(x + lean * 0.2, y - 11 * s, ...top); g.stroke() }
  const leaves = 7, turn = luck(n, 2) * 0.8
  for (let i = 0; i < leaves; i++) { const a = -PI - 0.35 + turn * 0.4 + (i / (leaves - 1)) * (PI + 0.5), far = (12 + luck(n, i + 5) * 3) * s, ex = top[0] + cos(a) * far, ey = top[1] + sin(a) * far * 0.62 + 5 * s, mx = top[0] + cos(a) * far * 0.6, my = top[1] + sin(a) * far * 0.85 - 3.4 * s, lit = cos(a) < 0.15; g.fillStyle = lit ? '#8fae52' : '#4f7a4a'; g.beginPath(); g.moveTo(...top); g.quadraticCurveTo(mx, my - 2.2 * s, ex, ey); g.quadraticCurveTo(mx, my + 3.4 * s, ...top); g.fill(); g.strokeStyle = lit ? '#d3d97a' : '#7ca05a'; g.lineWidth = 0.6 * s; g.beginPath(); g.moveTo(...top); g.quadraticCurveTo(mx, my, ex, ey); g.stroke() }
  for (const [dx, dy] of [[-1.6, 1.4], [1.4, 1.8]]) oval(g, top[0] + dx * s, top[1] + dy * s, 1.3 * s, 1.3 * s, '#c9702c')
}
const cactus = (g, x, y, s, n) => {
  oval(g, x + 5 * s, y - 0.4, 7 * s, 2.2 * s, 'rgba(70,24,40,0.28)'); const arm = luck(n, 4) > 0.5 ? 1 : -1
  for (const [d, w, c] of [[0, 5, '#3f6b52'], [-1, 2, '#7fae72']]) { g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.lineWidth = w * s; g.beginPath(); g.moveTo(x + d * s, y - 2); g.lineTo(x + d * s, y - 17 * s); g.stroke(); g.lineWidth = w * 0.72 * s; g.beginPath(); g.moveTo(x + d * s, y - 7 * s); g.lineTo(x + (arm * 6 + d) * s, y - 8.4 * s); g.lineTo(x + (arm * 6 + d) * s, y - 14 * s); g.moveTo(x + d * s, y - 10 * s); g.lineTo(x + (-arm * 5 + d) * s, y - 11 * s); g.lineTo(x + (-arm * 5 + d) * s, y - 15 * s); g.stroke() }
  oval(g, x, y - 19.4 * s, 1.7 * s, 1.4 * s, '#f27a6a')
}
const boulder = (g, x, y, s, n) => {
  const p = Array.from({ length: 7 }, (_, i) => { const a = PI + (i / 6) * PI; return [x + cos(a) * (10.5 + luck(n, i) * 2) * s, y + sin(a) * (11 + luck(n, i + 9) * 6) * s] })
  poly(g, [[x + 4 * s, y + 1], [x + 21 * s, y - 3 * s], [x + 13 * s, y - 8 * s]], 'rgba(70,24,40,0.3)'); poly(g, [...p, [x + 8 * s, y + 2.6 * s], [x - 8 * s, y + 2.6 * s]], '#b5603f')
  poly(g, [p[0], p[1], p[2], [x - 2 * s, y - 5 * s], [x - 8 * s, y + 2.6 * s]], '#e39a66'); poly(g, [p[2], p[3], [x + 2 * s, y - 7 * s], [x - 2 * s, y - 5 * s]], '#f3bb84'); poly(g, [p[4], p[5], p[6], [x + 8 * s, y + 2.6 * s], [x + 2 * s, y - 7 * s]], '#8a4238'); g.strokeStyle = 'rgba(90,34,40,0.4)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 9 * s, y - 3 * s); g.lineTo(x + 9 * s, y - 2 * s); g.stroke()
}
export function paintRow(g, { cols, kind }, r) {
  for (let c = 0; c < cols; c++) {
    const k = kind(c, r), n = c * 31 + r * 57, x = (c + 0.5 + (luck(n, 11) - 0.5) * 0.4) * TILE, y = (r + 0.86) * TILE
    if (k === ROCK) boulder(g, x, y, 0.78 + luck(n, 12) * 0.34, n)
    else if (k === FOREST) { if (luck(n, 13) < 0.72) palm(g, x, y, 0.92 + luck(n, 12) * 0.32, n); else cactus(g, x, y, 0.9 + luck(n, 12) * 0.3, n) }
  }
}
export function drawNode(g, type, part, n) {
  if (type === 'gold') {
    oval(g, 5, 0.6, 14, 4, 'rgba(70,24,40,0.3)'); const p = [[-11, 1], [-10, -6], [-5, -11], [2, -13], [8, -9], [11, -3], [10, 2]]
    poly(g, p, '#8d5140'); poly(g, [p[0], p[1], p[2], [-3, -3], [-6, 2]], '#c98256'); poly(g, [p[2], p[3], [2, -5], [-3, -3]], '#dfa06c')
    const spots = [[-6, -5, 3.6], [1, -9, 3.4], [5, -3, 3.8], [-1, -1.6, 3], [7.4, -6.6, 2.4], [-8, -0.6, 2.2]]
    for (let i = 0; i < Math.ceil(part * 6); i++) { const [x, y, q] = spots[i]; poly(g, [[x - q, y], [x - q * 0.3, y - q], [x + q * 0.8, y - q * 0.6], [x + q, y + q * 0.4], [x - q * 0.2, y + q * 0.8]], '#e39a17'); poly(g, [[x - q, y], [x - q * 0.3, y - q], [x + q * 0.8, y - q * 0.6], [x, y]], '#ffe07a') }
    return
  }
  oval(g, 5, 0.6, 13, 3.6, 'rgba(70,24,40,0.3)'); const many = Math.ceil(part * 6), at = [[-4.4, -2.2], [1.4, -2.2], [7.2, -2.2], [-1.6, -6.6], [4.2, -6.6], [1.4, -11]]
  g.lineCap = 'round'; if (part > 0.34) { g.strokeStyle = '#6b4638'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8.6, 0); g.quadraticCurveTo(-9.4, -9, -7, -17); g.moveTo(-8.4, -10); g.lineTo(-13, -16); g.moveTo(-7.8, -13); g.lineTo(-3, -19); g.stroke(); g.strokeStyle = '#a97c60'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-9.5, -1); g.quadraticCurveTo(-10.2, -9, -7.9, -16); g.stroke() }
  for (let i = 0; i < many; i++) { const [x, y] = at[i]; oval(g, x + 1.2, y - 0.4, 3, 3, '#6b4030'); oval(g, x, y, 2.8, 2.8, '#e2b47a'); g.strokeStyle = '#a8703e'; g.lineWidth = 0.6; g.beginPath(); g.arc(x, y, 1.5 + (luck(n, i) - 0.5) * 0.4, 0, 7); g.stroke() }
}

/* ── The floor and the walls ─────────────────────────── */
export function paintGround(g, view, field) {
  const { w, h, cols, rows, kind } = field, { left, top, right, bottom } = view, any = seeded(31), l = g.createLinearGradient(left, top, right, bottom)
  l.addColorStop(0, '#edc68c'); l.addColorStop(0.5, '#dba76c'); l.addColorStop(1, '#c4854f'); g.fillStyle = l; g.fillRect(left - 4, top - 4, view.w + 8, view.h + 8)
  for (let i = 0; i < 46; i++) { const x = any() * w, y = any() * h, r = 24 + any() * 60, s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, i % 2 ? 'rgba(255,226,170,0.24)' : 'rgba(160,82,56,0.15)'); s.addColorStop(1, 'rgba(200,130,80,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2) }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { // stony ground, shade below the palms
    const k = kind(c, r), x = (c + 0.5) * TILE, y = (r + 0.5) * TILE; if (!k) continue
    const s = g.createRadialGradient(x, y + 3, 1, x, y + 3, TILE); s.addColorStop(0, k === ROCK ? 'rgba(146,66,52,0.42)' : 'rgba(118,112,52,0.4)'); s.addColorStop(1, 'rgba(146,90,52,0)'); g.fillStyle = s; g.fillRect(x - TILE, y - TILE + 3, TILE * 2, TILE * 2)
  }
  g.lineCap = 'round' // ripples of the wind
  for (let i = 0; i < 150; i++) { const x = any() * w, y = any() * h, long = 9 + any() * 20; if (kind(min(cols - 1, floor(x / TILE)), min(rows - 1, floor(y / TILE)))) continue; for (const [d, c] of [[0, 'rgba(150,82,54,0.26)'], [1, 'rgba(255,236,196,0.34)']]) { g.strokeStyle = c; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x, y + d); g.quadraticCurveTo(x + long * 0.3, y - 3 + d, x + long * 0.5, y + d); g.quadraticCurveTo(x + long * 0.75, y + 2.4 + d, x + long, y + d); g.stroke() } }
  for (let i = 0; i < 260; i++) { const x = any() * w, y = any() * h, r = 0.7 + any() * 1.7; oval(g, x + 0.8, y + 0.6, r, r * 0.6, 'rgba(90,36,40,0.3)'); oval(g, x, y, r, r * 0.66, ['#c07a50', '#f0cb95', '#a65f47'][i % 3]) }
  for (let i = 0; i < 70; i++) { const x = any() * w, y = any() * h; g.strokeStyle = i % 2 ? '#9d9a4c' : '#c9b25c'; g.lineWidth = 0.9; g.beginPath(); for (const a of [-2.3, -1.9, -1.5, -1.1, -0.8]) { g.moveTo(x, y); g.lineTo(x + cos(a) * 4.4, y + sin(a) * 4.4) } g.stroke() }
  for (const [x, y, s] of [[w * 0.36, h * 0.44, 1], [w * 0.68, h * 0.24, 0.8]]) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#fbeed6'; g.lineWidth = 1.6; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(i * 4.4, 0, 6 - i * 0.7, PI * 1.05, PI * 1.9); g.stroke() } oval(g, -7.6, 0.6, 4, 3.2, '#fbeed6'); oval(g, -8.8, 0.6, 1.1, 1.3, '#7a4038'); g.restore() } // bones
  walls(g, view, field)
}
// One layer of rock after the other: `far` is how much of the wall lies behind the edge.
function walls(g, view, { w, h }) {
  const { left, top, right, bottom } = view, BAND = ['#e8a26c', '#cf7a50', '#b9603f', '#d98a5c', '#9c4a39', '#c06a47', '#7f3a36'], edge = (x, n, big) => sin(x * 0.021 + n) * big + sin(x * 0.063 + n * 3) * big * 0.4 + (luck(floor(x / 17), n) - 0.5) * big * 0.8
  // The far wall stands behind the field; we look at its face.
  const foot = 1, high = max(0, foot - top), n = 6
  if (high > 6) {
    const xs = []; for (let x = left - 10; x <= right + 17; x += 17) xs.push(x)
    g.fillStyle = 'rgba(84,30,44,0.34)'; g.beginPath(); g.moveTo(left - 10, foot - 4); xs.forEach((x) => g.lineTo(x, foot + 7 + edge(x, 1, 3))); g.lineTo(right + 17, foot - 4); g.fill()
    for (let i = 0; i < n; i++) { const y0 = foot - (high * i) / n; g.fillStyle = BAND[i % 7]; g.beginPath(); g.moveTo(left - 10, top - 6); xs.forEach((x) => g.lineTo(x, y0 + (i ? edge(x, i + 2, 2.4) : edge(x, 1, 3)))); g.lineTo(right + 17, top - 6); g.fill(); g.strokeStyle = 'rgba(255,226,180,0.34)'; g.lineWidth = 0.9; g.beginPath(); xs.forEach((x, j) => { const y = y0 - high / n + 1 + edge(x, i + 3, 2.4); if (j) g.lineTo(x, y); else g.moveTo(x, y) }); g.stroke() }
    xs.forEach((x, j) => { if (luck(j, 21) < 0.55) { const wide = 5 + luck(j, 22) * 12, y1 = foot + edge(x, 1, 3); poly(g, [[x, y1], [x + wide * 0.35, top - 6], [x + wide, top - 6], [x + wide * 0.8, y1]], 'rgba(82,26,42,0.26)'); poly(g, [[x, y1], [x - 3, top - 6], [x + wide * 0.35, top - 6]], 'rgba(255,214,160,0.2)') } })
  }
  // At the sides and in front we see the rim from above, and the dark drop to the sand.
  const rim = (pts, inner) => { poly(g, [...pts, ...inner.map(([x, y, dx, dy]) => [x + dx * 7, y + dy * 7]).reverse()], 'rgba(84,30,44,0.34)'); poly(g, [...pts, ...inner.map(([x, y]) => [x, y]).reverse()], '#8a4238') }
  const ys = []; for (let y = top - 10; y <= bottom + 17; y += 17) ys.push(y)
  for (const [far, foot, dir, n, bands] of [[left, 0, 1, 5, ['#cf7a50', '#b9603f', '#e09a66', '#c06a47', '#d98a5c']], [right, w, -1, 7, ['#b9603f', '#d98a5c', '#c06a47', '#e8a26c', '#d98a5c']]]) {
    const wide = abs(far - foot), out = far - dir * 9
    if (wide < 5) continue
    rim([[out, top - 10], [out, bottom + 17]], ys.map((y) => [foot - dir + edge(y, n, 2.4), y, dir, 0]))
    const steps = wide > 30 ? 5 : 1
    for (let i = 0; i < steps; i++) { // terraces, each a little further back
      const x = (y) => foot - dir * (max(4, wide * 0.18) + (wide * 0.8 * i) / steps) + edge(y, n + i + 1, min(5, wide * 0.08))
      poly(g, [[out, top - 10], [out, bottom + 17], ...ys.map((y) => [x(y), y]).reverse()], bands[i]); g.strokeStyle = dir > 0 ? 'rgba(90,34,40,0.42)' : 'rgba(255,226,180,0.5)'; g.lineWidth = 1.4; g.beginPath(); ys.forEach((y, j) => { if (j) g.lineTo(x(y), y); else g.moveTo(x(y), y) }); g.stroke()
    }
    if (steps > 1) for (let i = 0; i < view.h / 70; i++) { const x = foot - dir * wide * (0.34 + luck(i, n) * 0.5), y = top + (i + luck(i, n + 1) * 0.8) * 70; if (i % 3 === 2) cactus(g, x, y, 0.8, i); else boulder(g, x, y, 0.5 + luck(i, n + 2) * 0.6, i + n) }
  }
  if (bottom > h + 4) {
    const xs = []; for (let x = left - 10; x <= right + 17; x += 17) xs.push(x)
    const low = bottom - h, layer = (part, color, k) => { g.fillStyle = color; g.beginPath(); g.moveTo(left - 10, bottom + 8); xs.forEach((x) => g.lineTo(x, h + low * part + edge(x, k, min(7, low * 0.16)))); g.lineTo(right + 17, bottom + 8); g.fill() }
    layer(0.02, 'rgba(84,30,44,0.4)', 9); layer(0.12, '#9c4a39', 9); layer(0.22, '#d98a5c', 10); if (low > 26) { layer(0.52, '#8a4238', 11); layer(0.6, '#c06a47', 12) }
    for (let i = 0; i < view.w / 60; i++) { const x = left + luck(i, 41) * view.w, y = h + low * (0.5 + luck(i, 42) * 0.4); if (low > 20) { if (i % 3) boulder(g, x, y, 0.5 + luck(i, 43) * 0.4, i); else cactus(g, x, y, 0.7, i) } }
  }
}

/* ── The hours ───────────────────────────────────────── */
const HOURS = [[0, [255, 214, 196], 0.15], [0.12, [255, 248, 236], 0], [0.46, [255, 250, 240], 0], [0.6, [255, 196, 158], 0.12], [0.7, [120, 128, 210], 1], [0.9, [116, 126, 210], 1], [1, [255, 214, 196], 0.15]]
export function hourOf(v) { const u = v - floor(v), i = HOURS.findIndex(([at]) => at > u), a = HOURS[i - 1], b = HOURS[i], k = (u - a[0]) / (b[0] - a[0]); return { u, tint: `rgb(${a[1].map((x, n) => Math.round(x + (b[1][n] - x) * k)).join()})`, night: a[2] + (b[2] - a[2]) * k } }
// A bird on the wind, seen from above; 14 wide.
export function drawBird(g, flap) { const f = sin(flap) * 1.6; g.beginPath(); g.moveTo(0, -1.6); g.quadraticCurveTo(-4, -4 - f, -9, -1 + f); g.quadraticCurveTo(-4, -1 - f * 0.4, 0, 1.8); g.quadraticCurveTo(4, -1 - f * 0.4, 9, -1 + f); g.quadraticCurveTo(4, -4 - f, 0, -1.6); g.fill() }
export function drawWeed(g, turn) { g.save(); g.rotate(turn); g.strokeStyle = '#8d6238'; g.lineWidth = 0.8; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(0, 0, 5, 2 + abs(sin(i * 1.1)) * 3, i * 0.6, 0, 7); g.stroke() } g.restore() }
