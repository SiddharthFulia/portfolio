// The place: stone steps with five arches, the river, the earth road and the
// yard the frogs come from. Every level it is another hour of the day.
//
//   const scene = makeScene(view)
//   scene.X(x), scene.Y(y)            where a spot of the rules is in the picture
//   scene.ground(ctx, i)              everything that stands still, place i
//   scene.water(ctx, i, now, lanes)   the light that runs on the river
//   scene.over(ctx, i, now)           what is above everything: leaves, rain, fireflies
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { wrap } from '../../../components/arcade/scenery'
import { CELL, H, HOMES, W } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
export const PLACES = [
  { name: 'the morning after the rain', stone: ['#f6d9ab', '#e6bb84', '#b67d4b', '#7d5038'], paint: ['#2b8f8a', '#d8455f'], road: ['#ad6146', '#94503a', '#c67d5b'], pool: '#a9dbe0', water: ['#3cb5a5', '#1f938d', '#146d70'], line: '#d6fff0', yard: ['#e9c58c', '#d8ab6d', '#b98550'], leaf: ['#3f9d52', '#2b7a45'], side: '20,34,40', lamp: 0, dark: 0 },
  { name: 'the hour of gold', stone: ['#ffd98c', '#f7ac55', '#c46a30', '#7e3a27'], paint: ['#1f7f7a', '#b8323f'], road: ['#a9532f', '#8c4027', '#cb7440'], pool: '#ffd27a', water: ['#e9b45a', '#5a9f7c', '#23666a'], line: '#ffeeb0', yard: ['#f5bd68', '#e09c49', '#b16f31'], leaf: ['#7f9a35', '#4f7430'], side: '52,22,18', lamp: 0.35, dark: 0, tint: ['#ff8f1f', 0.13] },
  { name: 'the evening of lamps', stone: ['#c995a4', '#a06c8b', '#6d4570', '#402950'], paint: ['#f0a13c', '#e0527c'], road: ['#784557', '#62364c', '#935a68'], pool: '#d98aa4', water: ['#a16a9c', '#4d5c92', '#243c6a'], line: '#ffc9b8', yard: ['#b98284', '#9c6877', '#724a62'], leaf: ['#4c7360', '#34544f'], side: '26,14,40', lamp: 1, dark: 0.12, tint: ['#4a2a78', 0.22] },
  { name: 'the night of the fireflies', stone: ['#76809f', '#566088', '#363d63', '#1f2445'], paint: ['#4fb3a2', '#c98a3c'], road: ['#4d4059', '#3d334b', '#645471'], pool: '#8fa6d0', water: ['#2f7a80', '#1a5264', '#0d3042'], line: '#cfe6ff', yard: ['#5f6483', '#4c5072', '#363a5a'], leaf: ['#2e6656', '#1f4a46'], side: '8,10,30', lamp: 1, dark: 0.2, tint: ['#141a52', 0.34], flies: true },
  { name: 'the great rain', stone: ['#b9c0b2', '#949c92', '#646d6a', '#3d4648'], paint: ['#2f7f86', '#b0503f'], road: ['#82604f', '#6b4d42', '#9b7660'], pool: '#b9ccd0', water: ['#5f9d96', '#3a7a7b', '#21565d'], line: '#e8fbf6', yard: ['#a9a78e', '#918f79', '#6c6c5f'], leaf: ['#4f8d5a', '#346b4b'], side: '16,26,30', lamp: 0.55, dark: 0.06, tint: ['#2f4a55', 0.2], rain: true },
]
const RANGOLI = ['#ffffff', '#ff5fa2', '#ffc42e', '#38b6a6', '#ff7a2b']

export default function makeScene(view) {
  const fit = {}
  const size = () => { fit.sx = Math.max(1, Math.min(1.5, view.w / W)); fit.sy = Math.max(1, Math.min(1.3, view.h / H)) }
  const X = (x) => W / 2 + (x - W / 2) * fit.sx, Y = (y) => H / 2 + (y - H / 2) * fit.sy
  size()
  const sheets = new Map()
  let stage = ''
  const sheet = (key, w, h, paint) => { // painted once for a size of the stage
    if (stage !== (stage = `${canvas.width}x${canvas.height}`)) sheets.clear()
    let c = sheets.get(key)
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * scale()); c.height = Math.ceil(h * scale())
      const g = c.getContext('2d'); g.scale(scale(), scale()); g.lineJoin = g.lineCap = 'round'
      paint(g); sheets.set(key, c)
    }
    return c
  }
  let canvas = null
  const scale = () => canvas.width / view.w

  /* ── The stone, the river, the road, the yard ────── */
  const disc = (g, color, x, y, rx, ry = rx, a = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill() }
  const box = (g, color, x, y, w, h, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
  const arch = (g, x, y0, y1, half) => { // five lobes, as in a palace
    const top = y0 + half * 0.62
    g.beginPath(); g.moveTo(x - half, y1); g.lineTo(x - half, top + 4)
    g.quadraticCurveTo(x - half, top - half * 0.34, x - half * 0.62, top - half * 0.28)
    g.quadraticCurveTo(x - half * 0.56, y0 + half * 0.02, x - half * 0.2, y0 + half * 0.1)
    g.quadraticCurveTo(x - half * 0.1, y0 - half * 0.06, x, y0 - half * 0.2)
    g.quadraticCurveTo(x + half * 0.1, y0 - half * 0.06, x + half * 0.2, y0 + half * 0.1)
    g.quadraticCurveTo(x + half * 0.56, y0 + half * 0.02, x + half * 0.62, top - half * 0.28)
    g.quadraticCurveTo(x + half, top - half * 0.34, x + half, top + 4); g.lineTo(x + half, y1); g.closePath()
  }
  const rangoli = (g, x, y, r, flat = 0.62) => {
    g.save(); g.translate(x, y); g.scale(1, flat)
    const ring = (n, at, rx, ry, color) => { g.fillStyle = color; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.2832); g.beginPath(); g.ellipse(0, -r * at, r * rx, r * ry, 0, 0, 7); g.fill(); g.restore() } }
    g.strokeStyle = RANGOLI[0]; g.lineWidth = Math.max(1.2, r * 0.05); g.beginPath(); g.arc(0, 0, r * 0.98, 0, 7); g.stroke()
    ring(16, 0.88, 0.045, 0.045, RANGOLI[0]); ring(12, 0.66, 0.13, 0.19, RANGOLI[1]); ring(12, 0.64, 0.06, 0.11, RANGOLI[0]); ring(8, 0.36, 0.12, 0.2, RANGOLI[2]); ring(8, 0.34, 0.05, 0.1, RANGOLI[4])
    g.fillStyle = RANGOLI[3]; g.beginPath(); g.arc(0, 0, r * 0.17, 0, 7); g.fill(); g.fillStyle = RANGOLI[0]; g.beginPath(); g.arc(0, 0, r * 0.07, 0, 7); g.fill()
    g.restore()
  }
  const banana = (g, p, x, y, a, long, flip = 1) => { // one big leaf with its slits
    g.save(); g.translate(x, y); g.rotate(a); g.scale(flip, 1)
    g.fillStyle = p.leaf[1]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.4, -long * 0.3, long, -long * 0.05); g.quadraticCurveTo(long * 0.45, long * 0.26, 0, 0); g.fill()
    g.fillStyle = p.leaf[0]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.4, -long * 0.3, long, -long * 0.05); g.quadraticCurveTo(long * 0.5, -long * 0.04, 0, 0); g.fill()
    g.strokeStyle = 'rgba(230,255,190,0.5)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.5, -long * 0.04, long, -long * 0.05); g.stroke()
    g.strokeStyle = 'rgba(0,30,24,0.28)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 1; i < 8; i++) { const t = i / 8 * long; g.moveTo(t, -long * 0.03); g.lineTo(t + long * 0.07, -long * 0.15 * Math.sin(i / 8 * 3.1)); g.moveTo(t, -long * 0.02); g.lineTo(t + long * 0.07, long * 0.11 * Math.sin(i / 8 * 3.1)) } g.stroke()
    g.restore()
  }
  const pot = (g, x, y, s, lamp) => { // marigolds in brass
    disc(g, 'rgba(20,10,30,0.3)', x + 3, y + 1, 13 * s, 4 * s)
    g.fillStyle = '#8c5a24'; g.beginPath(); g.moveTo(x - 9 * s, y - 13 * s); g.quadraticCurveTo(x - 14 * s, y - 2 * s, x - 6 * s, y); g.lineTo(x + 6 * s, y); g.quadraticCurveTo(x + 14 * s, y - 2 * s, x + 9 * s, y - 13 * s); g.fill()
    g.fillStyle = '#d9a03c'; g.beginPath(); g.moveTo(x - 9 * s, y - 13 * s); g.quadraticCurveTo(x - 13 * s, y - 3 * s, x - 6 * s, y); g.lineTo(x + 1 * s, y); g.quadraticCurveTo(x + 5 * s, y - 6 * s, x + 2 * s, y - 13 * s); g.fill()
    disc(g, '#2f7a45', x, y - 16 * s, 12 * s, 6 * s)
    for (const [dx, dy, c] of [[-8, -18, '#ff8a1f'], [0, -21, '#ffb52e'], [8, -18, '#ff8a1f'], [-4, -15, '#ffc93c'], [4, -15, '#ff9d24']]) { disc(g, '#c25a12', x + dx * s, y + dy * s + 0.8, 4.6 * s); disc(g, c, x + dx * s, y + dy * s, 4 * s); disc(g, '#ffe07a', x + dx * s - 1 * s, y + dy * s - 1 * s, 1.5 * s) }
    if (lamp) glow(g, x, y - 16 * s, 26 * s, '#ffb347', 0.25 * lamp)
  }
  const paintGround = (g, p) => {
    g.translate(-view.left, -view.top)
    const L = view.left, R = view.right, wide = view.w, any = seeded(29), y0 = view.top, wall = Y(2 * CELL), s = Math.min(fit.sx, fit.sy * 1.2), t = 40 * fit.sy
    const band = (color, a, b) => { g.fillStyle = color; g.fillRect(L, a, wide, b - a) }
    // The wall over the river.
    band(p.stone[1], y0, wall)
    for (let y = wall - 13, row = 0; y > y0 - 13; y -= 13, row++) { band('rgba(80,30,30,0.13)', y, y + 1.3); band('rgba(255,255,240,0.14)', y + 1.3, y + 2.6); for (let x = L - (row % 2) * 24 - any() * 6; x < R; x += 48) { g.fillStyle = 'rgba(80,30,30,0.11)'; g.fillRect(x, y, 1.3, 13); if (any() > 0.72) { g.fillStyle = any() > 0.5 ? 'rgba(255,245,215,0.16)' : 'rgba(90,40,40,0.1)'; g.fillRect(x + 1.3, y + 1.3, 46.7, 11.7) } } }
    const cap = Y(CELL * 0.62) // the cornice, with painted teeth under it
    band(p.stone[0], y0, y0 + 5); band(p.stone[2], cap - 5, cap - 3); band(p.stone[0], cap - 3, cap + 2.4); band('rgba(60,20,40,0.24)', cap + 2.4, cap + 6)
    const tooth = 13
    for (let x = L - wrap(L, tooth), i = 0; x < R; x += tooth, i++) { g.fillStyle = p.paint[wrap(Math.round(x / tooth), 2)]; g.beginPath(); g.moveTo(x, y0 + 5); g.lineTo(x + tooth, y0 + 5); g.lineTo(x + tooth / 2, y0 + 12.5); g.fill() }
    for (let c = -8; c < 25; c += 3) { // between two arches: a painted pillar
      const x = X((c + 2) * CELL), y1 = wall
      if (x < L - 30 || x > R + 30) continue
      box(g, p.stone[0], x - 7 * s, cap + 6, 14 * s, y1 - cap - 6); box(g, 'rgba(80,30,30,0.16)', x + 3 * s, cap + 6, 4 * s, y1 - cap - 6)
      box(g, p.stone[2], x - 9 * s, cap + 5, 18 * s, 3.4, 1.5); box(g, p.stone[2], x - 9 * s, y1 - 6, 18 * s, 6, 1)
      for (const [dy, r, color] of [[0.36, 3.6, p.paint[1]], [0.36, 1.5, '#ffe9b0'], [0.62, 2.6, p.paint[0]]]) { g.save(); g.translate(x, cap + 6 + (y1 - cap - 6) * dy); g.rotate(0.785); box(g, color, -r * s, -r * s, r * 2 * s, r * 2 * s); g.restore() }
    }
    for (let c = -8; c < 25; c += 3) {
      const x = X(c * CELL + CELL / 2), half = 21 * fit.sx, home = HOMES.includes(c)
      if (x < L - 40 || x > R + 40) continue
      g.fillStyle = p.stone[0]; arch(g, x, cap + 5, wall, half + 4); g.fill()
      g.fillStyle = p.paint[home ? 1 : 0]; arch(g, x, cap + 7.4, wall, half + 1.8); g.fill()
      if (!home) { g.fillStyle = p.stone[2]; arch(g, x, cap + 10, wall, half - 1); g.fill(); for (let y = cap + 24; y < wall; y += 7) for (let i = -3; i <= 3; i++) box(g, p.stone[3], x + i * 7 - 2 + (y / 7 % 2 < 1 ? 3 : 0), y, 4, 4, 1); continue }
      g.save(); arch(g, x, cap + 10, wall, half - 1); g.clip()
      const in0 = cap + 5, deep = in0 + (wall - in0) * 0.4
      g.fillStyle = p.stone[3]; g.fillRect(x - half, in0, half * 2, wall - in0)
      g.fillStyle = p.lamp ? 'rgba(255,190,100,0.34)' : 'rgba(255,225,170,0.24)'; g.beginPath(); g.moveTo(x - half * 0.8, deep); g.lineTo(x - half * 0.55, in0); g.lineTo(x + half * 0.55, in0); g.lineTo(x + half * 0.8, deep); g.fill()
      g.fillStyle = p.water[2]; g.fillRect(x - half, deep, half * 2, wall - deep); g.fillStyle = p.water[1]; g.fillRect(x - half, deep + 7, half * 2, wall - deep)
      g.fillStyle = p.line; g.globalAlpha = 0.35; g.fillRect(x - half, deep, half * 2, 1.4); g.globalAlpha = 1
      g.restore()
      if (p.lamp) { glow(g, x, cap + 16, 40 * s, '#ffb04a', 0.55 * p.lamp) }
    }
    // The river.
    const a = wall, b = Y(7 * CELL), river = g.createLinearGradient(0, a, 0, b)
    river.addColorStop(0, p.water[1]); river.addColorStop(0.45, p.water[0]); river.addColorStop(0.75, p.water[1]); river.addColorStop(1, p.water[2])
    g.fillStyle = river; g.fillRect(L, a, wide, b - a)
    for (const [h, al] of [[t * 0.55, 0.16], [t * 0.3, 0.2], [t * 0.12, 0.24]]) band(`rgba(${p.side},${al})`, a, a + h) // the shade of the wall
    for (const c of HOMES) { g.fillStyle = p.lamp ? '#ffb55a' : p.stone[0]; for (let i = 0; i < 5; i++) { g.globalAlpha = (p.lamp ? 0.34 : 0.16) * (1 - i / 5); const w = (17 - i * 2) * s * (1 + any() * 0.2); g.beginPath(); g.roundRect(X(c * CELL + 20) - w + any() * 4 - 2, a + 3 + i * 7, w * 2, 3.4, 1.7); g.fill() } g.globalAlpha = 1 }
    if (p.flies) { const mx = X(470); glow(g, mx, Y(170), 120, '#dfe9ff', 0.3); g.fillStyle = '#eef4ff'; for (let i = 0; i < 12; i++) { g.globalAlpha = 0.5 - Math.abs(i - 5) * 0.07; const w = 20 - Math.abs(i - 5) * 2.4; g.beginPath(); g.roundRect(mx - w + any() * 8 - 4, Y(108) + i * 10 * fit.sy, w * 2, 3.4, 1.7); g.fill() } g.globalAlpha = 1 }
    for (let i = 0; i < 46; i++) { const y = a + 12 + any() * (b - a - 22), w = 8 + any() * 26, x = L + any() * wide; g.globalAlpha = 0.05 + any() * 0.12; box(g, any() > 0.45 ? p.line : p.water[2], x, y, w, 2.2, 1.1) } g.globalAlpha = 1
    // The promenade between river and road, with patterns in chalk.
    const m = Y(8 * CELL), step = t * 0.15
    band(p.stone[3], b - step * 1.1, b); band(p.stone[2], b - step * 0.45, b + step * 0.4)
    band(p.line, b - step * 1.35, b - step * 1.1)
    band(p.stone[1], b, m); band(p.stone[0], b, b + 3)
    for (let x = L - wrap(L, 52), i = 0; x < R; x += 52, i++) { g.fillStyle = 'rgba(80,30,40,0.16)'; g.fillRect(x, b + 3, 1.4, m - b); g.fillRect(x, (b + m) / 2, 52, 1.3); if (any() > 0.6) { g.fillStyle = 'rgba(255,245,215,0.2)'; g.fillRect(x + 1.4, b + 3, 50.6, (m - b) / 2 - 3) } }
    for (const c of [-2, 1.5, 4.75, 11.25, 14.5, 18]) rangoli(g, X(c * CELL), (b + m) / 2 - 1, 15 * s)
    band(p.stone[2], m - 5, m); band(p.stone[3], m, m + 3)
    // The road: red earth after the rain, two ruts to a lane.
    const e = Y(13 * CELL)
    band(p.road[0], m + 3, e)
    g.fillStyle = p.road[1]
    for (const r of [9, 11]) { g.globalAlpha = 0.5; g.beginPath(); for (let x = L; x <= R + 40; x += 40) g.lineTo(x, Y(r * CELL) + any() * 5 - 2); for (let x = R + 40; x >= L - 40; x -= 40) g.lineTo(x, Y((r + 1) * CELL) + any() * 5 - 2); g.fill() }
    for (let i = 0; i < 46; i++) { const x = L + any() * wide, y = m + 12 + any() * (e - m - 22); g.globalAlpha = 0.14 + any() * 0.16; disc(g, any() > 0.45 ? p.road[1] : p.road[2], x, y, 18 + any() * 44, 4 + any() * 6) }
    for (let r = 8; r < 13; r++) for (const at of [0.68, 0.9]) for (let x = L - any() * 60; x < R; x += 70 + any() * 120) { g.globalAlpha = 0.2 + any() * 0.2; const y = Y((r + at) * CELL), w = 40 + any() * 60; g.strokeStyle = p.stone[3]; g.lineWidth = 2.4; g.setLineDash([3.4, 3]); g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + any() * 1.4); g.stroke() } // tyre marks
    g.setLineDash([]); g.lineCap = 'round'; g.globalAlpha = 1
    for (let r = 9; r < 13; r++) for (let x = L + any() * 20; x < R; x += 12 + any() * 26) { const y = Y(r * CELL) + any() * 4 - 1; if (any() > 0.42) { disc(g, 'rgba(40,14,24,0.25)', x + 1, y + 1.4, 3.4, 1.8); disc(g, p.road[2], x, y, 3 + any() * 1.6, 1.9) } else { g.strokeStyle = p.leaf[0]; g.lineWidth = 1.6; g.beginPath(); for (const d of [-3, 0, 3]) { g.moveTo(x + d * 0.4, y + 2); g.lineTo(x + d, y - 4 - any() * 3) } g.stroke() } }
    for (let i = 0; i < 90; i++) { const y = m + 8 + any() * (e - m - 14); disc(g, any() > 0.5 ? p.road[2] : p.road[1], L + any() * wide, y, 0.8 + any() * 1.6, 0.7 + any()) }
    for (const [x, r, w] of [[90, 8.4, 34], [430, 9.55, 44], [230, 10.5, 28], [565, 11.4, 36], [120, 12.45, 46], [390, 12.2, 24], [-70, 10, 40], [720, 9, 40]]) { // puddles hold the sky
      const px = X(x), py = Y(r * CELL), ry = 6.6 * fit.sy
      disc(g, p.road[1], px, py + 1.4, w * s + 5, ry + 3); disc(g, p.pool, px, py, w * s, ry); disc(g, p.pool, px + w * 0.7 * s, py + 2.4, w * 0.55 * s, ry * 0.7)
      g.globalAlpha = 0.6; disc(g, '#ffffff', px - w * 0.3 * s, py - ry * 0.35, w * 0.36 * s, 1.5); g.globalAlpha = 1
    }
    // The yard.
    band(p.stone[3], e - 2, e + 1); band(p.stone[0], e + 1, e + 4.6); band(p.stone[2], e + 4.6, e + 9); band('rgba(60,20,40,0.22)', e + 9, e + 12)
    band(p.yard[0], e + 9, view.bottom)
    const tile = 40 * s
    for (let y = e + 9, row = 0; y < view.bottom; y += tile * 0.62, row++) for (let x = L - wrap(L - W / 2, tile) - tile; x < R; x += tile) { const c = Math.round((x - W / 2) / tile); if (wrap(c + row, 2)) { g.fillStyle = p.yard[1]; g.fillRect(x, y, tile, tile * 0.62) } }
    g.strokeStyle = 'rgba(80,36,30,0.18)'; g.lineWidth = 1.2; g.beginPath(); for (let y = e + 9 + tile * 0.62; y < view.bottom; y += tile * 0.62) { g.moveTo(L, y); g.lineTo(R, y) } g.stroke()
    band('rgba(60,20,40,0.16)', e + 9, e + 13)
    g.globalAlpha = 0.8; rangoli(g, W / 2, Y(14.6 * CELL), Math.min(66 * s, (view.bottom - e) * 0.84), 0.58); g.globalAlpha = 1; disc(g, p.yard[0], W / 2, Y(14.6 * CELL), 30 * s, 17.4 * s)
    for (const c of [2.4, 5, 11, 13.6]) rangoli(g, X(c * CELL), Y(14.7 * CELL), 17 * s)
    for (const x of [-2, 0.45, 15.55, 18]) pot(g, X(x * CELL), Y(13.62 * CELL), 1.05 * s, p.lamp)
    if (p.dark) for (const [x, y] of [[X(18), Y(300)], [X(622), Y(300)], [W / 2, Y(300)]]) glow(g, x, y, 90 * s, '#ffb04a', 0.34 * p.lamp)
    g.translate(view.left, view.top)
  }
  const paintOver = (g, p) => { // leaves at the edges, and the shade beside the world
    g.translate(-view.left, -view.top)
    for (const [edge, out] of [[X(0), view.left], [X(W), view.right]]) {
      if (Math.abs(out - edge) < 3) continue
      const shade = g.createLinearGradient(edge, 0, out, 0); shade.addColorStop(0, `rgba(${p.side},0)`); shade.addColorStop(Math.min(0.9, 22 / Math.abs(out - edge)), `rgba(${p.side},0.5)`); shade.addColorStop(1, `rgba(${p.side},0.82)`)
      g.fillStyle = shade; g.fillRect(Math.min(edge, out), view.top, Math.abs(out - edge), view.h)
    }
    const s = Math.min(fit.sx, fit.sy * 1.2), y = view.bottom + 14
    for (const [x, d] of [[Math.min(X(0), view.left + 60) - 14, 1], [Math.max(X(W), view.right - 60) + 14, -1]]) for (const [a, l] of [[-1.35, 104], [-0.95, 116], [-0.5, 96], [-0.12, 74]]) banana(g, p, x, y, d > 0 ? a : -a, l * s, d)
    g.translate(view.left, view.top)
  }
  const strip = (g, p, seed) => { // light on the water, a piece that repeats
    const any = seeded(seed), h = 40 * fit.sy
    for (let i = 0; i < 9; i++) { const x = 20 + any() * 270, y = 6 + any() * (h - 12), w = 12 + any() * 26; g.globalAlpha = 0.2 + any() * 0.35; g.fillStyle = p.line; g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x, y - 3.4, x + w / 2, y); g.quadraticCurveTo(x, y + 0.6, x - w / 2, y); g.fill() }
  }
  const flies = Array.from({ length: 16 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.387 + 0.13) % 1, a: i * 2.1 }))
  const scene = {
    X, Y, fit, size,
    ground(ctx, i) { canvas = ctx.canvas; ctx.drawImage(sheet(`ground${i}`, view.w, view.h, (g) => paintGround(g, PLACES[i])), view.left, view.top, view.w, view.h) },
    water(ctx, i, now, lanes) {
      const p = PLACES[i], span = 320, h = 40 * fit.sy
      for (const lane of lanes) {
        if (lane.row > 6) continue
        const c = sheet(`strip${i}.${lane.row % 2}`, span, h, (g) => strip(g, p, 5 + lane.row % 2 * 8)), run = calm.matches ? 0 : now * lane.dir * lane.speed * 0.55 * fit.sx
        for (let x = view.left - wrap(view.left - run, span); x < view.right; x += span) ctx.drawImage(c, x, Y(lane.row * CELL), span, h)
      }
    },
    over(ctx, i, now) {
      const p = PLACES[i]
      ctx.drawImage(sheet(`over${i}`, view.w, view.h, (g) => paintOver(g, p)), view.left, view.top, view.w, view.h)
      if (p.flies) for (const f of flies) {
        const t = calm.matches ? 0 : now / 90, x = view.left + view.w * wrap(f.x + Math.sin(t * 0.5 + f.a) * 0.03, 1), y = view.top + view.h * wrap(f.y + Math.cos(t * 0.7 + f.a * 1.7) * 0.03, 1), on = 0.5 + 0.5 * Math.sin(t * 2.6 + f.a * 3)
        glow(ctx, x, y, 15, '#d8ff6a', 0.25 + on * 0.75); ctx.fillStyle = '#f6ffc4'; ctx.globalAlpha = 0.4 + on * 0.6; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 7); ctx.fill(); ctx.globalAlpha = 1
      }
      if (p.rain && !calm.matches) {
        ctx.strokeStyle = 'rgba(232,246,250,0.4)'; ctx.lineWidth = 1.3; ctx.beginPath()
        for (let j = 0; j < 70; j++) { const v = 13 + j % 5 * 2, y = view.top + wrap(j * 97.3 + now * v, view.h + 40) - 20, x = view.left + wrap(j * 61.7 - now * v * 0.16, view.w); ctx.moveTo(x, y); ctx.lineTo(x + 3.4, y - 20) }
        ctx.stroke()
        ctx.strokeStyle = 'rgba(235,250,252,0.5)'
        for (let j = 0; j < 22; j++) { const at = now / 26 + j * 0.37, round = Math.floor(at), t = at - round, q = Math.sin(round * 12.9 + j * 78.2) * 43758.5; ctx.globalAlpha = (1 - t) * 0.6; ctx.beginPath(); ctx.ellipse(view.left + (q - Math.floor(q)) * view.w, Y(90) + (q * 7.7 - Math.floor(q * 7.7)) * (view.bottom - Y(90)), 2 + t * 9, 1 + t * 3.6, 0, 0, 7); ctx.stroke() }
        ctx.globalAlpha = 1
      }
    },
    // Ahead of time, one step each call; true when there is nothing left.
    forget(i) { for (const key of sheets.keys()) if (/^\D+(\d)/.exec(key)[1] === String(i)) sheets.delete(key) },
    prepare(ctx, i) {
      canvas = ctx.canvas
      if (!sheets.has(`ground${i}`)) { scene.ground(ctx, i); return false }
      if (!sheets.has(`over${i}`)) { const c = sheet(`over${i}`, view.w, view.h, (g) => paintOver(g, PLACES[i])); ctx.drawImage(c, view.left, view.top, 1, 1); return false }
      return true
    },
  }
  return scene
}

// A lotus: `open` 0 is the bud that waits, 1 the flower. Its front half comes
// after whoever sits in it.
export function lotus(g, x, y, u, open, front) {
  g.save(); g.translate(x, y); g.scale(u, u); g.lineJoin = 'round'; g.lineWidth = 1.9; g.strokeStyle = '#6b1f4a'
  const petal = (a, long, wide, color) => { g.save(); g.rotate(a); g.fillStyle = color; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-wide, -long * 0.5, 0, -long); g.quadraticCurveTo(wide, -long * 0.5, 0, 0); g.fill(); g.stroke(); g.restore() }
  if (!front) {
    g.fillStyle = 'rgba(4,40,40,0.35)'; g.beginPath(); g.ellipse(0, 3, 19, 5.6, 0, 0, 7); g.fill()
    g.fillStyle = '#2f9d57'; g.beginPath(); g.ellipse(0, 1, 18, 5.2, 0, 0.32, 6.0); g.lineTo(0, 1); g.fill()
    for (const a of [-1, 1]) { petal(a * (0.18 + open * 0.78), 20, 7 + open * 2, '#ff8dbb'); petal(a * (0.08 + open * 0.38), 21 + open * 3, 7.6 + open * 2, '#ff6fa8') }
    petal(0, 22 + open * 3, 7.6, '#ff5fa2')
  } else if (open > 0.06) { for (const a of [-1.28, 1.28, -0.84, 0.84, 0]) petal(a * open, 13 + Math.abs(a) * 4, 6.6, a ? '#ffa6cb' : '#ffc4dc') }
  else { g.lineWidth = 1.4; petal(-0.24, 21, 11, '#ff8dbb'); petal(0.24, 21, 11, '#ff9ac4'); petal(0, 20, 9, '#ffc4dc') }
  g.restore()
}
export const placeOf = (level) => (level - 1) % PLACES.length
