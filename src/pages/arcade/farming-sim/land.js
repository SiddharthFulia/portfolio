// The place: a field between a lane and a meadow, hills behind it, and the sky.
//
//   planOf(shape)                 where things are: 'wide', 'mid', 'low', or 'tall' for an upright phone
//   place(plan, u, v)  → [x, y, size]    a spot of the field; u to the right, v to the front, in beds
//   bedAt(plan, x, y)  → bed or -1
//   paintSky(g, view, light)      paintNight(…, sun) after the light      paintLand(g, view, plan, season)  in steps: a generator
//   paintBed(g, plan, i, look, season)        look: grass, dry, wet
//   lightOf(time, weather)        time 0 morning, 0.55 evening, 0.8 night
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { across, oval, shape, soft } from '../tower-defense/solid'
import { tone } from '../city-builder/houses'
import { COLS, ROWS } from './engine'

export const MID = 500 // the middle of the field
const BACK = 0.74      // how large the last row is, against the first
const LEAN = (1 / BACK - 1) / ROWS
const PLANS = {
  wide: { box: [180, 0, 640, 600], back: 198, front: 534 },
  tall: { box: [180, 0, 640, 730], back: 204, front: 676 },
  mid: { box: [180, 50, 640, 522], back: 198, front: 534 },
  low: { box: [180, 100, 640, 466], back: 198, front: 534 },
}
export const HORIZON = 122, LANE = 163
export const planOf = (kind) => { const p = PLANS[kind]; return { ...p, kind, deep: (p.front - p.back) / (1 - BACK) } }
export const place = (plan, u, v) => { const s = 1 / (1 + LEAN * (ROWS - v)); return [MID + (u - COLS / 2) * 100 * s, plan.front - plan.deep * (1 - s), s] }
export const bedAt = (plan, x, y) => {
  const s = 1 - (plan.front - y) / plan.deep, v = ROWS - (1 / s - 1) / LEAN, u = (x - MID) / 100 / s + COLS / 2
  return u >= 0 && u < COLS && v >= 0 && v < ROWS ? Math.floor(v) * COLS + Math.floor(u) : -1
}

/* ── The hours ─────────────────────────────────────────── */
const mix = (a, b, t) => a + (b - a) * t
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`
//            time  sky above        sky below         light on the land   night
const HOURS = [
  [0.00, [142, 178, 214], [255, 214, 176], [255, 226, 200], 0.15],
  [0.07, [116, 178, 226], [244, 232, 208], [255, 244, 226], 0],
  [0.30, [86, 164, 226], [206, 232, 240], [255, 255, 250], 0],
  [0.46, [104, 164, 214], [250, 226, 178], [255, 238, 204], 0],
  [0.56, [118, 124, 184], [255, 164, 96], [255, 194, 142], 0.25],
  [0.64, [62, 62, 126], [214, 112, 122], [186, 132, 172], 0.75],
  [0.72, [22, 34, 92], [98, 112, 186], [104, 120, 196], 1],
  [0.90, [28, 42, 104], [112, 126, 194], [106, 122, 198], 1],
  [0.96, [88, 112, 172], [236, 160, 150], [204, 168, 188], 0.6],
  [1.00, [142, 178, 214], [255, 214, 176], [255, 226, 200], 0.15],
]
const GREY = { sun: 0, cloud: 0.55, rain: 0.85 }
export function lightOf(time, weather, grey = GREY[weather]) {
  const t = ((time % 1) + 1) % 1, i = Math.max(1, HOURS.findIndex((h) => h[0] >= t)), a = HOURS[i - 1], b = HOURS[i], u = (t - a[0]) / (b[0] - a[0])
  const dull = (c, to) => { const m = (c[0] + c[1] + c[2]) / 3; return blend(c, to.map((v) => (v * m) / 200), grey * (1 - 0.6 * mix(a[4], b[4], u))) }
  const sun = blend(a[3], b[3], u), land = blend(sun, sun.map((v, n) => v * [0.72, 0.77, 0.86][n]), grey)
  // The light is laid over the whole picture: the sky is painted so much brighter.
  const sky = (c) => c.map((v, n) => Math.min(255, (v * 255) / land[n]))
  return { t, top: sky(dull(blend(a[1], b[1], u), [150, 160, 176])), low: sky(dull(blend(a[2], b[2], u), [178, 186, 196])), land, night: mix(a[4], b[4], u), grey }
}

let starry = null
export function paintSky(g, view, light) {
  const l = g.createLinearGradient(0, view.top, 0, HORIZON)
  l.addColorStop(0, css(light.top)); l.addColorStop(1, css(light.low))
  g.fillStyle = l; g.fillRect(view.left, view.top, view.w, HORIZON + 6 - view.top)
  // The sun goes over from the left to the right in 0.6 of a day, then the moon.
  const day = light.t < 0.62, u = day ? light.t / 0.62 : (light.t - 0.62) / 0.38, x = view.left + view.w * (0.06 + u * 0.88), high = Math.min(100, HORIZON - view.top - 14), y = HORIZON - Math.sin(u * Math.PI) * high + 4, seen = 1 - light.grey
  if (day) { glow(g, x, y, 120, '#ffe9a8', 0.75 * seen); glow(g, x, y, 34, '#fffbe6', seen); oval(g, x, y, 11, 11, css([255, 250, 226], seen)) }
  return [x, y, day]
}
// Moon and stars shine through the light that is laid over the picture.
export function paintNight(g, view, light, [x, y, day]) {
  const clear = light.night * (1 - light.grey)
  if (clear < 0.3) return
  starry ??= (() => { const any = seeded(5); return Array.from({ length: 80 }, () => [any(), any() ** 1.5, 0.4 + any() * 0.8]) })()
  g.fillStyle = '#fffdf0'
  for (const [u, v, r] of starry) { g.globalAlpha = Math.min(1, (clear - 0.3) * 1.3 * r * (1.1 - v)); g.beginPath(); g.arc(view.left + u * view.w, view.top + v * (HORIZON - 52 - view.top), r * 0.85, 0, 7); g.fill() }
  const seen = day ? 0 : clear * Math.max(0, Math.min(1, (HORIZON - 40 - y) / 24))
  if (seen) {
    glow(g, x, y, 62, '#c9d6ff', 0.4 * seen)
    g.globalAlpha = seen; g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(x, y, 11, 0.6, 3.9); g.arc(x + 5.2, y - 3.6, 9.4, 3.62, 0.88, true); g.fill()
  }
  g.globalAlpha = 1
}

/* ── The seasons ───────────────────────────────────────── */
export const LOOK = {
  spring: { far: ['#a9cbd4', '#86b3bd'], hill: ['#b7d98c', '#83b765'], near: ['#a5d06a', '#7fb550'], meadow: ['#a8d264', '#86bb4c', '#5f9a3c'], tuft: ['rgba(226,246,150,0.5)', 'rgba(44,98,34,0.4)'], flowers: ['#fff6e2', '#ffd6e6', '#ffe27a', '#e9c8ff'], crown: ['#ffe9ef', '#f7b7cb', '#c9799b'], lane: ['#ead3a4', '#c9a878'] },
  summer: { far: ['#a5c6d0', '#7fa9b4'], hill: ['#cfd27c', '#93ab4c'], near: ['#bccb5c', '#8cab43'], meadow: ['#c0cd5a', '#93b244', '#678d34'], tuft: ['rgba(250,246,160,0.5)', 'rgba(62,92,28,0.4)'], flowers: ['#ffe066', '#ff9d5c', '#fff4d0', '#f2685c'], crown: ['#c3dc6c', '#6fa03e', '#36652f'], lane: ['#f0d59c', '#cfa869'] },
  autumn: { far: ['#b9b6bd', '#928fa3'], hill: ['#e0b26a', '#b97a3c'], near: ['#cfa650', '#a57d39'], meadow: ['#d3b45c', '#b08f42', '#7d6a32'], tuft: ['rgba(255,232,150,0.5)', 'rgba(96,62,24,0.4)'], flowers: ['#ffd27a', '#e9683c', '#c14d2a', '#fff0c4'], crown: ['#ffcf6a', '#e07f2c', '#96401e'], lane: ['#e2c391', '#b98d5c'] },
  winter: { far: ['#c6d3e4', '#a4b6cf'], hill: ['#f3f7fc', '#ccdaea'], near: ['#eef3fa', '#c9d7e8'], meadow: ['#f6f9fd', '#dfe9f4', '#b9cbe0'], tuft: ['rgba(255,255,255,0.8)', 'rgba(104,128,164,0.4)'], flowers: ['#ffffff'], crown: null, lane: ['#e6e3e2', '#c3c2cb'] },
}

/* ── Trees and buildings ───────────────────────────────── */
const twig = (g, x, y, long, turn, w, any, snow) => {
  const x1 = x + Math.cos(turn) * long, y1 = y + Math.sin(turn) * long
  g.strokeStyle = '#6b5142'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke()
  if (snow) { g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = w * 0.55; g.beginPath(); g.moveTo(x, y - w * 0.4); g.lineTo(x1, y1 - w * 0.4); g.stroke() }
  if (long < 5) return
  for (const side of [-1, 1]) twig(g, x1, y1, long * (0.62 + any() * 0.16), turn + side * (0.3 + any() * 0.35), w * 0.66, any, snow)
}
export function paintTree(g, x, y, size, season, seed) {
  const any = seeded(seed * 977 + 3), colors = LOOK[season].crown
  for (let i = 0; i < 3; i++) any()
  g.save(); g.translate(x, y); g.scale(size, size)
  soft(g, 13, 1, 34, 9, '24,34,20', 0.5)
  if (!colors) { twig(g, 0, 2, 17, -1.57 + (any() - 0.5) * 0.12, 4.6, any, true); g.restore(); return }
  g.fillStyle = across(g, -4, 0, 4, 0, '#a5794f', '#6b472d', '#3f2a20')
  g.beginPath(); g.moveTo(-5.4, 2); g.quadraticCurveTo(-2.4, -6, -2.6, -20); g.lineTo(2.8, -20); g.quadraticCurveTo(2.6, -6, 6, 2); g.fill()
  // Clumps of leaves from the dark inside to the light upper left.
  const clumps = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.28 + any(), d = i ? 12 + any() * 5 : 0; return [Math.cos(a) * d * 1.12, -36 + Math.sin(a) * d * 0.86, 11 + any() * 4] })
  for (const [cx, cy, r] of clumps) oval(g, cx, cy + 2, r * 1.06, r, colors[2])
  const light = [tone(colors[2], 0.22), colors[1], tone(colors[0], -0.22), colors[0]]
  for (let i = 0; i < 520; i++) {
    const [cx, cy, r] = clumps[Math.floor(any() * 9)], a = any() * 6.28, d = Math.sqrt(any()) * r * 1.04, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d
    // How far this leaf looks to the sun: by its clump, and by the whole crown.
    const sun = (-px * 0.45 - (py + 36) * 0.75) / 26 - (Math.cos(a) * 0.45 + Math.sin(a) * 0.9) * (d / r) * 0.62 + (any() - 0.5) * 0.55
    if (sun < -0.62) continue
    oval(g, px, py, 1.1 + any() * 1.1, 0.8 + any() * 0.6, light[sun > 0.72 ? 3 : sun > 0.3 ? 2 : sun > -0.2 ? 1 : 0], any() * 3)
  }
  g.restore()
}
const bush = (g, x, y, r, season, any) => {
  const [lit, mid, dark] = season === 'winter' ? ['#ffffff', '#d5e2ef', '#8fa7c2'] : season === 'autumn' ? ['#e9b45c', '#b5702c', '#6f3f20'] : ['#b9d868', '#6ba043', '#35652f']
  soft(g, x + r * 0.4, y, r * 1.5, r * 0.4, '24,34,20', 0.45)
  oval(g, x, y - r * 0.6, r, r * 0.68, dark)
  for (let i = 0; i < 40; i++) { const a = any() * 6.28, d = Math.sqrt(any()), px = Math.cos(a) * d * r, py = Math.sin(a) * d * r * 0.66; oval(g, x + px, y - r * 0.6 + py, r * 0.17, r * 0.12, -px * 0.4 - py > r * 0.24 * any() + r * 0.1 ? lit : py < r * 0.3 ? mid : dark, any() * 3) }
}
const barn = (g, x, y, s, snow) => { // the gable looks to the left front, the long side to the right
  g.save(); g.translate(x, y); g.scale(s, s)
  soft(g, 34, 2, 84, 13, '24,28,20', 0.55)
  shape(g, [[-34, 0], [-34, -34], [14, -34], [14, 0]], across(g, -34, 0, 14, 0, '#d9543f', '#b93a2c'))
  shape(g, [[14, 0], [14, -34], [66, -40], [66, -7]], across(g, 14, 0, 66, 0, '#8f2b26', '#6d1f22'))
  shape(g, [[-34, -34], [-26, -52], [-10, -64], [6, -52], [14, -34]], across(g, 0, -64, 0, -34, '#e2654a', '#c64535'))
  g.strokeStyle = 'rgba(80,12,10,0.35)'; g.lineWidth = 0.7
  g.beginPath(); for (let i = -30; i < 14; i += 4) { g.moveTo(i, 0); g.lineTo(i, -34 - Math.max(0, 28 - Math.abs(i + 10) * 1.15)) } for (let i = 18; i < 66; i += 4.6) { const k = (i - 14) / 52; g.moveTo(i, -7 * k); g.lineTo(i, -34 - 6 * k) } g.stroke()
  const roof = snow ? ['#ffffff', '#d3e0ee'] : ['#7d828e', '#4f5564']
  shape(g, [[14, -34], [6, -52], [58, -60], [66, -40]], across(g, 6, -60, 40, -36, ...roof)); shape(g, [[6, -52], [-10, -64], [42, -72], [58, -60]], across(g, 0, -72, 30, -54, snow ? '#ffffff' : '#a2a7b2', roof[0]))
  g.strokeStyle = snow ? '#ffffff' : '#3e4352'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-37, -32); g.lineTo(-27.5, -53.4); g.lineTo(-10, -66.4); g.lineTo(7, -53); g.lineTo(16, -32.6); g.stroke()
  g.strokeStyle = '#fff4e4'; g.lineWidth = 1.6; g.strokeRect(-20.5, -23, 21, 23); g.beginPath(); g.moveTo(-10, -23); g.lineTo(-10, 0); g.moveTo(-20, -22.5); g.lineTo(-10.4, -0.6); g.moveTo(-10.4, -22.5); g.lineTo(-20, -0.6); g.moveTo(-9.6, -22.5); g.lineTo(0, -0.6); g.moveTo(0, -22.5); g.lineTo(-9.6, -0.6); g.stroke()
  g.fillStyle = '#3a1a1c'; g.fillRect(-15, -50, 10, 11); g.strokeRect(-15, -50, 10, 11); g.fillStyle = '#e9c05c'; g.fillRect(-14.4, -43, 8.8, 4)
  g.fillStyle = '#4a1b20'; for (const wx of [28, 46]) { const k = (wx - 14) / 52; g.fillRect(wx, -25 - 6 * k, 8, 9); g.lineWidth = 1; g.strokeRect(wx, -25 - 6 * k, 8, 9) }
  g.restore()
}
const house = (g, x, y, s, snow) => {
  g.save(); g.translate(x, y); g.scale(s, s)
  soft(g, 24, 2, 56, 10, '24,28,20', 0.5)
  shape(g, [[-22, 0], [-22, -25], [18, -25], [18, 0]], across(g, -22, 0, 18, 0, '#fff3da', '#ecd2a8')); shape(g, [[18, 0], [18, -25], [30, -39], [42, -28], [42, -4]], '#c9a884')
  shape(g, [[-27, -23], [-14, -42], [30, -42], [18, -23]], across(g, 0, -42, 0, -23, ...(snow ? ['#ffffff', '#d9e5f1'] : ['#7a9a6a', '#54744f'])))
  shape(g, [[18, -23], [30, -42], [46, -27], [42, -25], [30, -38.5], [20.5, -23]], snow ? '#e9f0f8' : '#41593f')
  shape(g, [[-6, -39], [-6, -51], [1, -51], [1, -39]], across(g, -6, 0, 1, 0, '#c47a5c', '#8e4b39')); g.fillStyle = snow ? '#fff' : '#d9a287'; g.fillRect(-7, -52.6, 9, 2.4)
  g.fillStyle = '#7a4a34'; g.fillRect(-4, -15, 8, 15); g.fillStyle = '#4d7893'
  for (const wx of [-17, 8]) { g.fillRect(wx, -17, 7, 8); g.strokeStyle = '#fffdf2'; g.lineWidth = 1.1; g.strokeRect(wx, -17, 7, 8); g.beginPath(); g.moveTo(wx + 3.5, -17); g.lineTo(wx + 3.5, -9); g.stroke() }
  g.restore()
}
const MILL_TOP = -62
const mill = (g, x, y, s, snow) => {
  g.save(); g.translate(x, y); g.scale(s, s)
  soft(g, 20, 1, 46, 8, '24,28,20', 0.5)
  shape(g, [[-15, 0], [-9.4, -52], [9.4, -52], [15, 0]], across(g, -15, 0, 15, 0, '#fff6e2', '#ecd9b8', '#b39a80'))
  g.strokeStyle = 'rgba(120,96,70,0.25)'; g.lineWidth = 0.6; g.beginPath(); for (let i = 1; i < 9; i++) { const w = 15 - (i / 9) * 5.6; g.moveTo(-w, -i * 5.8); g.quadraticCurveTo(0, -i * 5.8 + 2, w, -i * 5.8) } g.stroke()
  shape(g, [[-12, -51], [-7, -64], [0, -70], [7, -64], [12, -51]], across(g, -12, 0, 12, 0, ...(snow ? ['#ffffff', '#cfdceb'] : ['#b9583c', '#6e2e29'])))
  g.fillStyle = '#6b4230'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-4, -10); g.arc(0, -10, 4, Math.PI, 0); g.lineTo(4, 0); g.fill(); g.fillStyle = '#4d7893'; g.fillRect(-2.4, -34, 4.8, 7)
  g.restore()
}
export function drawSails(g, turn, s) {
  g.save(); g.translate(0, MILL_TOP * s); g.scale(s, s)
  for (let i = 0; i < 4; i++) {
    g.save(); g.rotate(turn + (i * Math.PI) / 2)
    g.fillStyle = '#6b4a34'; g.fillRect(-0.9, -44, 1.8, 44)
    g.fillStyle = 'rgba(255,250,234,0.95)'; g.fillRect(0.9, -42, 8.6, 31)
    g.strokeStyle = '#c0a582'; g.lineWidth = 0.5; g.beginPath(); for (let k = 0; k <= 6; k++) { g.moveTo(0.9, -42 + k * 5.16); g.lineTo(9.5, -42 + k * 5.16) } g.moveTo(5, -42); g.lineTo(5, -11); g.stroke()
    g.restore()
  }
  oval(g, 0, 0, 3, 3, '#5a3a2a'); g.restore()
}
const bale = (g, x, y, r) => {
  soft(g, x + r * 0.7, y, r * 1.9, r * 0.45, '24,28,20', 0.5)
  g.fillStyle = across(g, x, y - r * 1.9, x, y, '#f3d680', '#b98a38'); g.beginPath(); g.moveTo(x, y - r * 1.84); g.lineTo(x + r * 1.7, y - r * 1.9); g.ellipse(x + r * 1.7, y - r * 0.98, r * 0.62, r * 0.92, 0, -1.57, 1.57); g.lineTo(x, y); g.fill()
  oval(g, x, y - r * 0.92, r * 0.72, r * 0.92, '#e9c468'); g.strokeStyle = '#a87a30'; g.lineWidth = 0.8
  for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(x, y - r * 0.92, r * 0.72 * i / 5, r * 0.92 * i / 5, 0, 0, 7); g.stroke() }
}

/* ── The land ──────────────────────────────────────────── */
export const POND = [868, 372, 62, 25]
export const spotsOf = (view, plan) => {
  const wide = view.left < 90
  return { wide, barn: wide ? [96, 150, 1] : [222, 144, 0.62], mill: wide ? [902, 122, 1.02] : [772, 124, 0.72], house: view.left < 20 ? [240, 142, 0.72] : null, pond: view.right > 940 && plan.kind !== 'tall', lamp: wide ? [128, 128] : [241, 130] }
}
export function* paintLand(g, view, plan, season) {
  const { left, right, bottom, w } = view, look = LOOK[season], any = seeded(29), snow = season === 'winter', spots = spotsOf(view, plan)
  const ridge = (y, swing, step, phase, colors, deep) => {
    g.fillStyle = across(g, 0, y - swing, 0, y + deep, ...colors)
    g.beginPath(); g.moveTo(left, HORIZON + 40)
    const top = (x) => y - swing * (0.5 + 0.32 * Math.sin(x / step + phase) + 0.18 * Math.sin(x / step * 2.3 + phase * 2))
    for (let x = left; x <= right + 8; x += 8) g.lineTo(x, top(x))
    g.lineTo(right + 8, HORIZON + 40); g.fill()
    return top
  }
  ridge(100, 42, 110, 0.6, look.far, 26)
  g.globalAlpha = 0.75; ridge(108, 28, 74, 2.6, [look.far[1], look.hill[0]], 20); g.globalAlpha = 1
  const hill = ridge(118, 32, 150, 4.2, look.hill, 24)
  // Strips of other people's fields on the hill, hedges and small trees.
  for (let x = left - 20; x < right; x += 34 + any() * 30) {
    const y = hill(x) + 4 + any() * 9, long = 24 + any() * 30, c = snow ? 'rgba(170,190,214,0.45)' : ['rgba(236,206,110,0.6)', 'rgba(120,164,78,0.5)', 'rgba(196,150,92,0.5)'][Math.floor(any() * 3)]
    shape(g, [[x, y], [x + long, y - 1.5], [x + long + 9, y + 5], [x + 5, y + 7]], c)
  }
  for (let x = left; x < right; x += 9 + any() * 24) { const y = hill(x) + 1 + any() * 12, r = 1.8 + any() * 2.6; oval(g, x + r * 0.4, y + r * 0.5, r * 1.2, r * 0.5, 'rgba(30,50,40,0.25)'); oval(g, x, y - r * 0.4, r, r, look.crown ? look.crown[2] : '#8a9ab4'); oval(g, x - r * 0.3, y - r * 0.7, r * 0.6, r * 0.6, look.crown ? look.crown[1] : '#f4f8fc') }
  yield
  const mist = g.createLinearGradient(0, 84, 0, HORIZON + 4); mist.addColorStop(0, 'rgba(255,250,235,0)'); mist.addColorStop(1, 'rgba(255,248,226,0.4)'); g.fillStyle = mist; g.fillRect(left, 84, w, HORIZON - 80)

  // The meadow, lighter where it is far away.
  const m = g.createLinearGradient(0, HORIZON - 4, 0, bottom); m.addColorStop(0, look.meadow[0]); m.addColorStop(0.45, look.meadow[1]); m.addColorStop(1, look.meadow[2])
  g.fillStyle = m
  g.beginPath(); g.moveTo(left, bottom); for (let x = left; x <= right + 10; x += 10) g.lineTo(x, HORIZON - 5 + Math.sin(x / 60) * 2.4 + Math.sin(x / 23) * 0.8); g.lineTo(right + 10, bottom); g.fill()
  for (let i = 0; i < 60; i++) { const y = HORIZON + any() ** 0.8 * (bottom - HORIZON), k = (y - 60) / 500; soft(g, left + any() * w, y, 90 * k + 30, 22 * k + 6, i % 2 ? '255,250,170' : snow ? '120,150,190' : '40,84,30', i % 2 ? 0.16 : 0.14) }
  yield
  if (spots.mill) mill(g, ...spots.mill, snow)
  if (spots.house) house(g, ...spots.house, snow)
  const back = []
  for (let x = left + 16; x < right; x += 40 + any() * 44) { if ([spots.barn, spots.mill, spots.house].some((s) => s && Math.abs(x - s[0] - 10) < 62 * s[2])) continue; back.push([x, 134 + any() * 8, 0.62 + any() * 0.3]) }
  for (const [i, [x, y, s]] of back.entries()) { paintTree(g, x, y, s, season, i + 2); yield }
  barn(g, ...spots.barn, snow)

  // The lane with its two tracks.
  const lane = (y, thick, color) => { g.strokeStyle = color; g.lineWidth = thick; g.beginPath(); for (let x = left - 10; x <= right + 10; x += 10) g.lineTo(x, y + Math.sin(x / 90) * 1.6); g.stroke() }
  lane(LANE + 1, 29, snow ? 'rgba(130,150,180,0.35)' : 'rgba(60,74,26,0.35)'); lane(LANE, 26, look.lane[1]); lane(LANE - 1.4, 21, look.lane[0]); lane(LANE - 6, 3.4, look.lane[1]); lane(LANE + 7, 4, look.lane[1])
  for (let i = 0; i < w * 0.5; i++) { const x = left + any() * w, y = LANE - 11 + any() * 23; oval(g, x, y, 0.7 + any() * 1.3, 0.5 + any() * 0.5, any() > 0.5 ? 'rgba(255,246,220,0.6)' : 'rgba(110,80,48,0.35)') }

  const gate = place(plan, 5.6, -0.15)
  shape(g, [[gate[0] - 17, gate[1] + 4], [gate[0] - 12, LANE + 9], [gate[0] + 26, LANE + 9], [gate[0] + 17, gate[1] + 4]], look.lane[0])
  // The field: trodden earth between the beds, with grass growing in.
  const edge = (o, dy = 0) => [[-o, -o * 0.9], [COLS + o, -o * 0.9], [COLS + o, ROWS + o * 0.8], [-o, ROWS + o * 0.8]].map(([u, v]) => { const [x, y] = place(plan, u, v); return [x, y + dy] })
  const [, y0] = place(plan, 0, 0), [, y1] = place(plan, 0, ROWS)
  shape(g, edge(0.16, 3), 'rgba(40,48,18,0.3)')
  shape(g, edge(0.13), across(g, 0, y0, 0, y1, ...(snow ? ['#e6ebf2', '#cdd8e6'] : ['#c9ac76', '#b18e58', '#a37e4b'])))
  for (let i = 0; i < 1500; i++) {
    const u = any() * 6.3 - 0.15, v = any() * 6.2 - 0.1, [x, y, s] = place(plan, u, v), n = any()
    if (n < 0.45) oval(g, x, y, (0.7 + any() * 1.5) * s, (0.5 + any() * 0.6) * s, n < 0.22 ? 'rgba(255,240,204,0.5)' : 'rgba(84,56,28,0.35)')
    else tuft(g, x, y, s * 0.72, look, any)
    if (i % 300 === 299) yield
  }
  // Grass, taller towards the front, and flowers in groups.
  const inField = (x, y) => { const s = 1 - (plan.front - y) / plan.deep; return y > y0 - 10 && y < y1 + 9 && Math.abs(x - MID) < 312 * s + 4 }
  const blades = []
  for (let i = 0; i < 2600; i++) { const y = LANE + 15 + any() ** 0.85 * (bottom - LANE - 4), x = left + any() * w; if (!inField(x, y)) blades.push([x, y, 0]) }
  for (let i = 0; i < 46; i++) { const y = LANE + 24 + any() * (bottom - LANE - 20), x = left + any() * w, c = 1 + Math.floor(any() * look.flowers.length); for (let k = 0; k < 9; k++) { const fx = x + (any() - 0.5) * 46, fy = y + (any() - 0.5) * 18; if (!inField(fx, fy)) blades.push([fx, fy, c]) } }
  yield
  if (spots.pond) pond(g, look, snow, any)
  blades.sort((a, b) => a[1] - b[1])
  const wet = (x, y) => spots.pond && ((x - POND[0]) / (POND[2] + 7)) ** 2 + ((y - POND[1]) / (POND[3] + 5)) ** 2 < 1
  for (const [n, [x, y, c]] of blades.entries()) {
    if (n % 260 === 259) yield
    if (wet(x, y)) continue
    const k = 0.45 + (y - 150) / 520
    if (!c) tuft(g, x, y, k * 1.25, look, any)
    else if (!snow) { g.strokeStyle = '#5f9040'; g.lineWidth = 0.7 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 7 * k); g.stroke(); const f = look.flowers[c - 1]; for (let p = 0; p < 5; p++) oval(g, x + Math.cos(p * 1.256) * 1.5 * k, y - 7 * k + Math.sin(p * 1.256) * 1.1 * k, 1.2 * k, 0.95 * k, f); oval(g, x, y - 7 * k, 0.8 * k, 0.65 * k, '#f0a93a') }
  }
  // What frames the picture on wide screens.
  if (spots.wide) {
    const [lx] = place(plan, 0, 3)
    for (const [x, y, s, seed] of [[Math.max(left + 34, lx - 176), 300, 1.35, 31], [Math.max(left + 52, lx - 150), 470, 1.9, 32], [Math.min(right - 40, 962), 246, 1.15, 33], [Math.min(right - 46, 950), 530, 1.9, 34]]) { yield; paintTree(g, x, y, s, season, seed) }
    for (let x = left - 30; x < 20; x += 78) { yield; paintTree(g, x, 230 + any() * 260, 1.3 + any() * 0.5, season, Math.round(x) + 900) }
    for (let x = right + 20; x > 1010; x -= 78) { yield; paintTree(g, x, 230 + any() * 260, 1.3 + any() * 0.5, season, Math.round(x) + 900) }
    if (!snow) { bale(g, 178, 236, 13); bale(g, 150, 250, 14) }
    for (const [x, y, r] of [[30, 562, 22], [196, 590, 15], [812, 588, 17], [980, 596, 24]]) bush(g, x, y, r, season, any)
  }
  fence(g, view, plan, snow)
}
const tuft = (g, x, y, k, look, any) => {
  const n = any(), h = (4 + any() * 4) * k
  g.strokeStyle = look.tuft[n > 0.52 ? 0 : 1]; g.lineWidth = 0.9 * k; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x - 2.4 * k, y - h * 0.7); g.quadraticCurveTo(x - 1 * k, y - h * 0.4, x - 0.4 * k, y); g.moveTo(x, y); g.lineTo(x + 0.4 * k, y - h); g.moveTo(x + 0.4 * k, y); g.quadraticCurveTo(x + 1.4 * k, y - h * 0.4, x + 2.8 * k, y - h * 0.66); g.stroke()
}
const pond = (g, look, snow, any) => {
  const [x, y, rx, ry] = POND
  oval(g, x, y + 2.6, rx + 8, ry + 6, snow ? 'rgba(130,150,180,0.4)' : 'rgba(70,84,34,0.4)'); oval(g, x, y, rx + 5, ry + 4, snow ? '#ffffff' : '#d9c08c')
  oval(g, x, y, rx, ry, across(g, 0, y - ry, 0, y + ry, ...(snow ? ['#e6f1fa', '#b7cfe4'] : ['#a9dbe2', '#5bb0c4', '#2f86a2'])))
  if (snow) return
  for (let i = 0; i < 24; i++) { const a = 2.4 + any() * 2.6, px = x + Math.cos(a) * (rx + 2), py = y + Math.sin(a) * (ry + 1), h = 12 + any() * 10; g.strokeStyle = i % 2 ? '#6d9a45' : '#9dbf5a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + 1, py - h * 0.6, px + (any() - 0.5) * 7, py - h); g.stroke(); if (i % 4 === 0) { g.strokeStyle = '#7a4a2c'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(px, py - h - 1); g.lineTo(px, py - h - 6); g.stroke() } }
  for (const [px, py] of [[-32, 9], [-22, 14], [34, 11]]) { oval(g, x + px, y + py, 7, 2.8, '#5d9a4c'); oval(g, x + px - 1, y + py - 0.6, 5, 1.7, '#8cc264') }
}
const fence = (g, view, plan, snow) => {
  const [, y] = place(plan, 0, -0.17), post = (x, base, k) => { shape(g, [[x - 1.7 * k, base], [x - 1.7 * k, base - 13 * k], [x, base - 15 * k], [x + 1.7 * k, base - 13 * k], [x + 1.7 * k, base]], across(g, x - 2 * k, 0, x + 2 * k, 0, '#e0c196', '#9a6f45')); if (snow) oval(g, x, base - 14.6 * k, 2.4 * k, 1.3 * k, '#fff') }
  const [x0] = place(plan, -0.2, 0), [x1] = place(plan, 6.2, 0)
  for (const [dy, c] of [[-4.4, '#8f6640'], [-5, '#d3ae7c'], [-9.4, '#8f6640'], [-10, '#d3ae7c']]) { g.strokeStyle = c; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x0, y + dy); g.lineTo(x1, y + dy); g.stroke() }
  for (let i = 0; i <= 14; i++) post(x0 + ((x1 - x0) * i) / 14, y + 0.6, 0.92)
}

/* ── Beds ──────────────────────────────────────────────── */
export const bedBox = (plan, i) => { const c = i % COLS, r = Math.floor(i / COLS), a = place(plan, c, r), b = place(plan, c + 1, r + 1), l = place(plan, c, r + 1); return [Math.min(a[0], l[0]) - 4, a[1] - 16, Math.max(b[0], place(plan, c + 1, r)[0]) + 4, b[1] + 8] }
const outline = (g, plan, i, dy = 0, m = 0.055) => {
  const c = i % COLS, r = Math.floor(i / COLS), any = seeded(i * 31 + 7), points = []
  const side = [[m, m, 1 - m, m], [1 - m, m, 1 - m, 1 - m], [1 - m, 1 - m, m, 1 - m], [m, 1 - m, m, m]]
  for (const [u0, v0, u1, v1] of side) for (let k = 0; k < 5; k++) { const t = 0.09 + (k / 4) * 0.82, o = (any() - 0.5) * 0.022; points.push(place(plan, c + mix(u0, u1, t) + (v1 - v0 ? o : 0), r + mix(v0, v1, t) + (u1 - u0 ? o * 1.5 : 0))) }
  g.beginPath(); points.forEach(([x, y], k) => { const [nx, ny] = points[(k + 1) % points.length]; const mx = (x + nx) / 2, my = (y + ny) / 2 + dy; if (k) g.quadraticCurveTo(x, y + dy, mx, my); else g.moveTo(mx, my) }); const [x, y] = points[0], [nx, ny] = points[1]; g.quadraticCurveTo(x, y + dy, (x + nx) / 2, (y + ny) / 2 + dy); g.closePath()
}
const SOIL = { dry: ['#c18f5a', '#a87443', '#8a5a33', '#5f3b22'], wet: ['#8a5f40', '#694429', '#4c2f1f', '#2f1c13'] }
export function paintBed(g, plan, i, kind, season) {
  const c = i % COLS, r = Math.floor(i / COLS), any = seeded(i * 53 + 11), look = LOOK[season], snow = season === 'winter', at = (u, v) => place(plan, c + u, r + v)
  for (let k = 0; k < 4; k++) any()
  const [, y0] = at(0, 0), [, y1, s] = at(0, 1)
  if (kind === 'grass') {
    outline(g, plan, i, 2.4); g.fillStyle = 'rgba(40,52,16,0.35)'; g.fill()
    outline(g, plan, i); g.fillStyle = across(g, 0, y0, 0, y1, look.meadow[0], look.meadow[1]); g.fill()
    const tufts = Array.from({ length: snow ? 16 : 52 }, () => [0.1 + any() * 0.8, 0.12 + any() * 0.84]).sort((a, b) => a[1] - b[1])
    tufts.forEach(([u, v], k) => { const [x, y, z] = at(u, v); tuft(g, x, y, z * 1.6, look, any); if (!snow && k % 13 === 5) { oval(g, x, y - 6 * z, 1.9 * z, 1.6 * z, look.flowers[(i + k) % look.flowers.length]); oval(g, x, y - 6 * z, 0.7 * z, 0.6 * z, '#f0a93a') } })
    return
  }
  const [lit, mid, low, deep] = SOIL[kind]
  outline(g, plan, i, 4.6 * s); g.fillStyle = 'rgba(38,22,10,0.45)'; g.fill()
  outline(g, plan, i, 3.2 * s); g.fillStyle = deep; g.fill()
  outline(g, plan, i); g.fillStyle = across(g, 0, y0, 0, y1, mid, low); g.fill()
  g.save(); outline(g, plan, i); g.clip()
  for (let k = 0; k < 4; k++) { // ridges that run towards us, their left side in the light
    const u = 0.14 + k * 0.24, p = (du, v) => at(u + du, v).slice(0, 2)
    shape(g, [p(-0.105, 0), p(-0.02, 0), p(-0.02, 1), p(-0.105, 1)], lit); shape(g, [p(-0.02, 0), p(0.05, 0), p(0.05, 1), p(-0.02, 1)], mid); shape(g, [p(0.05, 0), p(0.12, 0), p(0.12, 1), p(0.05, 1)], deep)
  }
  for (let k = 0; k < 90; k++) { const [x, y, z] = at(any(), any()), n = any(), q = (0.8 + any() * 1.9) * z; oval(g, x + q * 0.3, y + q * 0.35, q, q * 0.6, deep); oval(g, x, y, q, q * 0.62, n > 0.6 ? lit : n > 0.25 ? mid : low) }
  if (kind === 'wet') for (let k = 0; k < 16; k++) { const [x, y, z] = at(0.04 + Math.floor(any() * 4) * 0.24 + 0.08 * any(), any()); oval(g, x, y, 2.6 * z, 0.8 * z, 'rgba(178,214,240,0.32)') }
  if (snow) for (let k = 0; k < 60; k++) { const [x, y, z] = at(0.1 + Math.floor(any() * 4) * 0.24 + (any() - 0.5) * 0.1, any()); oval(g, x, y, (2 + any() * 3) * z, (1 + any()) * z, 'rgba(255,255,255,0.7)') }
  g.restore()
}
