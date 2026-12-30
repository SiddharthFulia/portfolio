// The place: a sunny valley with a river, and the streets one lays in it.
//
//   paintLand(g, view)            all that never changes, painted once
//   riverLine(view)               the middle of the river on the picture
//   drawRoad(g, [up, right, down, left])      a tile of street
//   hourOf(t)                     the light: 0 morning, 0.5 afternoon, 0.85 night, 1 morning
import { seeded } from '../../../components/arcade/canvasArt.js'
import { bank, H, TILE, W } from './engine.js'
import { drawTree, tone } from './houses.js'

const mix = (a, b, t) => a + (b - a) * t
//            t     light over everything  shadow: long, dark   sun  lamps
const HOURS = [
  [0.00, [255, 224, 206], 1.50, 0.22, 0.5, 0.25],
  [0.10, [255, 243, 226], 1.10, 0.28, 0.9, 0.00],
  [0.28, [255, 255, 250], 0.70, 0.32, 1.0, 0.00],
  [0.50, [255, 250, 232], 0.90, 0.32, 1.0, 0.00],
  [0.64, [255, 216, 160], 1.70, 0.28, 0.7, 0.20],
  [0.72, [236, 168, 164], 1.90, 0.18, 0.2, 0.70],
  [0.80, [108, 116, 188], 0.60, 0.12, 0.0, 1.00],
  [0.93, [104, 118, 196], 0.60, 0.12, 0.0, 1.00],
  [1.00, [255, 224, 206], 1.50, 0.22, 0.5, 0.25],
]
export const hourOf = (time) => {
  const t = ((time % 1) + 1) % 1, i = Math.max(1, HOURS.findIndex((h) => h[0] >= t)), a = HOURS[i - 1], b = HOURS[i], u = (t - a[0]) / (b[0] - a[0])
  return { light: a[1].map((v, n) => mix(v, b[1][n], u)), long: mix(a[2], b[2], u), dark: mix(a[3], b[3], u), sun: mix(a[4], b[4], u), lamps: mix(a[5], b[5], u) }
}

/* ── The river ─────────────────────────────────────────── */
export const riverAt = (view, y) => view.place((bank(y / TILE - 0.5) + 1.5) * TILE, y)
export const riverLine = (view) => {
  const far = view.turned ? Math.max(view.right - H, -view.left) : Math.max(view.bottom - H, -view.top), points = []
  for (let y = -far - 40; y <= H + far + 40; y += 10) points.push(riverAt(view, y))
  return points
}
export const trace = (g, points) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))) }

const ellipse = (g, x, y, rx, ry, fill, turn = 0) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }
const cloud = (g, x, y, rx, ry, color, strength) => {
  g.save(); g.translate(x, y); g.scale(1, ry / rx)
  const l = g.createRadialGradient(0, 0, 0, 0, 0, rx)
  l.addColorStop(0, `rgba(${color},${strength})`); l.addColorStop(1, `rgba(${color},0)`)
  g.fillStyle = l; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore()
}

export function paintLand(g, view) {
  const { left, top, right, bottom, w, h, turned } = view, any = seeded(23), at = () => [left + any() * w, top + any() * h]
  const base = g.createLinearGradient(left, top, right, bottom)
  base.addColorStop(0, '#d2de8a'); base.addColorStop(0.5, '#bdd37a'); base.addColorStop(1, '#a2c26c')
  g.fillStyle = base; g.fillRect(left, top, w, h)
  for (let i = 0; i < 46; i++) { const [x, y] = at(), r = 40 + any() * 90; cloud(g, x, y, r, r * 0.6, ['235,232,150', '140,184,92', '206,222,134', '122,172,92'][i % 4], 0.34) }
  // Meadows: grass that lies in rows, flowers, and tufts.
  for (let i = 0; i < 900; i++) {
    const [x, y] = at(), n = any()
    g.strokeStyle = n > 0.5 ? 'rgba(92,136,58,0.42)' : 'rgba(250,250,196,0.6)'; g.lineWidth = 0.6
    g.beginPath(); g.moveTo(x - 1.3, y - 1.6); g.lineTo(x - 0.4, y); g.lineTo(x + 0.3, y - 2.3); g.moveTo(x + 0.5, y); g.lineTo(x + 1.6, y - 1.5); g.stroke()
  }
  for (let i = 0; i < 60; i++) { const [x, y] = at(), color = ['#fff6d6', '#ffd95e', '#f6a5b0', '#c9a4e0'][i % 4]; for (let j = 0; j < 6; j++) ellipse(g, x + any() * 15 - 7, y + any() * 9 - 4, 0.75, 0.65, color) }

  // Fields where the picture goes on beside the land that is for sale.
  const [mw, mh] = turned ? [H, W] : [W, H], strips = [[left, top, -8 - left, h], [mw + 8, top, right - mw - 8, h], [0, top, mw, -26 - top], [0, mh + 8, mw, bottom - mh - 8]]
  for (const [fx, fy, fw, fh] of strips) {
    if (fw < 40 || fh < 40) continue
    g.save(); g.beginPath(); g.rect(fx, fy, fw, fh); g.clip()
    const size = 74
    // Whole fields at the side of the map, cut only by the edge of the picture.
    const cols = Math.ceil(fw / size), lines = Math.ceil(fh / (size * 0.8)), x0 = fx < 0 ? fx + fw - cols * size : fx, y0 = fy < 0 && fh < h ? fy + fh - lines * size * 0.8 : fy
    for (let line = 0; line < lines; line++) for (let col = 0; col < cols; col++) {
      const x = x0 + col * size, y = y0 + line * size * 0.8
      const [c, d] = [['#e9c963', '#d3a946'], ['#b9cf6a', '#94b64f'], ['#d9b487', '#b98d5e'], ['#d8aa94', '#b98371'], ['#9cc565', '#79a84d']][Math.floor(any() * 5)], fieldW = size - 6, fieldH = size * 0.8 - 6
      g.fillStyle = tone(d, -0.18); g.beginPath(); g.roundRect(x, y + 1.6, fieldW, fieldH, 5); g.fill()
      g.fillStyle = c; g.beginPath(); g.roundRect(x, y, fieldW, fieldH, 5); g.fill()
      g.save(); g.clip(); g.strokeStyle = d; g.lineWidth = 2; g.beginPath(); const lean = any() * 20 - 10; for (let i = -10; i < fieldW + 10; i += 5) { g.moveTo(x + i, y); g.lineTo(x + i + lean, y + fieldH) } g.stroke(); g.restore()
      if (any() > 0.62) { g.save(); g.translate(x + any() * fieldW, y + fieldH * 0.9); g.scale(1.15, 1.15); drawTree(g, Math.floor(any() * 8)); g.restore() }
    }
    g.restore()
  }

  // The river, from its dry bank to the deep middle.
  const line = riverLine(view)
  g.lineJoin = 'round'; g.lineCap = 'butt'
  for (const [width, color] of [[60, 'rgba(120,140,62,0.35)'], [54, '#f2e2b4'], [49, '#e2c98e'], [44, '#cdb27a'], [42, '#a5dcd0'], [39, '#6cc5c6'], [33, '#48acbc'], [24, '#3796b0'], [12, '#2f87a6']]) { g.strokeStyle = color; g.lineWidth = width; trace(g, line); g.stroke() }
  for (let i = 3; i < line.length - 3; i++) for (const side of [-1, 1]) { // stones and reeds along it
    const [x, y] = line[i], [nx, ny] = line[i + 1], d = Math.hypot(nx - x, ny - y), out = 20 + any() * 7, px = x - ((ny - y) / d) * out * side, py = y + ((nx - x) / d) * out * side, n = any()
    if (n > 0.8) { ellipse(g, px + 0.6, py + 0.7, 2.2, 1.2, 'rgba(70,60,60,0.3)'); ellipse(g, px, py, 1.3 + any(), 1 + any() * 0.5, '#cfc6b8'); ellipse(g, px - 0.4, py - 0.4, 0.8, 0.4, '#f4efe4') } else if (n > 0.62) { g.lineWidth = 0.7; for (let j = 0; j < 5; j++) { g.strokeStyle = j % 2 ? '#6f9a45' : '#8fb552'; g.beginPath(); g.moveTo(px + j - 2, py + 1); g.lineTo(px + j - 2 + any() * 2 - 1, py - 3 - any() * 3); g.stroke() } }
  }
  // Where the land that is for sale ends.
  g.strokeStyle = 'rgba(255,253,228,0.6)'; g.lineWidth = 1; g.setLineDash([5, 6]); g.strokeRect(-1, -1, mw + 2, mh + 2); g.setLineDash([])
}

/* ── Streets ───────────────────────────────────────────── */
export function drawRoad(g, arms) {
  const ends = [[0, -10.5], [10.5, 0], [0, 10.5], [-10.5, 0]].filter((_, i) => arms[i]), n = ends.length, corner = n === 2 && !(arms[0] && arms[2]) && !(arms[1] && arms[3])
  const way = () => {
    g.beginPath()
    if (corner) { g.moveTo(...ends[0]); g.quadraticCurveTo(0, 0, ...ends[1]) } else if (n === 2) { g.moveTo(...ends[0]); g.lineTo(...ends[1]) } else if (n) for (const e of ends) { g.moveTo(...e); g.lineTo(0, 0) } else { g.moveTo(-3, 0); g.lineTo(3, 0) }
  }
  g.lineCap = n < 2 ? 'round' : 'butt'; g.lineJoin = 'round'
  const paint = (w, color, dy = 0) => { g.save(); g.translate(0, dy); g.strokeStyle = color; g.lineWidth = w; way(); g.stroke(); if (n > 2) { g.fillStyle = color; g.fillRect(-w / 2, -w / 2, w, w) } g.restore() }
  paint(18.6, 'rgba(92,96,58,0.35)', 0.8)
  paint(18, '#efe5cf')
  paint(13.2, '#c9bda6')
  paint(12.4, '#7f8794')
  paint(9.4, '#8a92a0')
  g.lineCap = 'butt'; g.lineWidth = 0.8; g.strokeStyle = '#fff8e2'
  if (n > 2) { // a zebra crossing at every arm
    g.lineWidth = 2.2; g.setLineDash([1.3, 1.2])
    for (const [x, y] of ends) { const v = x ? Math.sign(x) * 8 : 0, u = y ? Math.sign(y) * 8 : 0; g.beginPath(); if (x) { g.moveTo(v, -5.6); g.lineTo(v, 5.8) } else { g.moveTo(-5.6, u); g.lineTo(5.8, u) } g.stroke() }
  } else if (n) { g.setLineDash([3.2, 3.5]); g.lineDashOffset = corner ? 1.2 : -2.2; way(); g.stroke() }
  g.setLineDash([]); g.lineDashOffset = 0
}
export const LAMP = 11
export function drawLamp(g) {
  ellipse(g, 1.6, 0.3, 2.4, 0.7, 'rgba(50,50,60,0.3)')
  g.strokeStyle = '#4a5468'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -LAMP); g.stroke()
  g.fillStyle = '#4a5468'; g.beginPath(); g.moveTo(-1.7, -LAMP); g.lineTo(0, -LAMP - 1.8); g.lineTo(1.7, -LAMP); g.fill()
  ellipse(g, 0, -LAMP + 0.5, 1.2, 0.8, '#fff3c9')
}
