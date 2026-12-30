// The place: a clearing on the floor of an old wood, as wide as a table. The
// road runs from a hole in the earth to a castle with toadstool roofs.
//
//   paintForest(g, view)       all that stands still, painted once
//   drawCastle(g, lit)         around its gate; `lit` windows of WINDOWS are bright
//   hourOf(t)                  the light at t = 0 (morning) … 0.9 (night) … 1
//   makeCanopy()               the spots of sun that wander over the ground
import { seeded } from '../../../components/arcade/canvasArt.js'
import { H, POINTS, W } from './engine.js'
import { across, drum, egg, oval, soft } from './solid.js'

const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t

/* ── The hours: ten waves are one day ──────────────────── */
//            t     light over everything  shadow: long, dark   sun  lamps
const HOURS = [
  [0.00, [255, 236, 214], 1.35, 0.34, 0.75, 0.10],
  [0.22, [255, 252, 244], 0.85, 0.40, 1.00, 0.00],
  [0.48, [255, 240, 206], 1.05, 0.40, 1.00, 0.00],
  [0.64, [255, 204, 150], 1.60, 0.34, 0.70, 0.30],
  [0.76, [188, 146, 176], 1.60, 0.22, 0.20, 0.75],
  [0.86, [104, 116, 186], 0.90, 0.20, 0.00, 1.00],
  [0.95, [112, 124, 192], 0.90, 0.20, 0.00, 1.00],
  [1.00, [255, 236, 214], 1.35, 0.34, 0.75, 0.10],
]
export const hourOf = (time) => {
  const t = ((time % 1) + 1) % 1, i = Math.max(1, HOURS.findIndex((h) => h[0] >= t)), a = HOURS[i - 1], b = HOURS[i], u = (t - a[0]) / (b[0] - a[0])
  return { light: a[1].map((v, n) => mix(v, b[1][n], u)), long: mix(a[2], b[2], u), dark: mix(a[3], b[3], u), sun: mix(a[4], b[4], u), lamps: mix(a[5], b[5], u) }
}

/* ── Things that grow ──────────────────────────────────── */
const blade = (g, x, y, h, lean, w, color) => {
  g.fillStyle = color
  g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x + lean * 0.3 - w * 0.6, y - h * 0.6, x + lean, y - h); g.quadraticCurveTo(x + lean * 0.4 + w * 0.8, y - h * 0.5, x + w, y); g.fill()
}
const tuft = (g, x, y, size, any, tones) => { for (let i = 0; i < 5; i++) blade(g, x + (i - 2) * size * 0.16, y + Math.abs(i - 2) * 0.3, size * (0.6 + any() * 0.5), (i - 2) * size * 0.2 + any() * 2 - 1, size * 0.07 + 0.3, tones[Math.floor(any() * tones.length)]) }
const fern = (g, x, y, size, any, dark) => {
  const fronds = 7
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI * (0.08 + (0.84 * ((i * 3) % fronds)) / (fronds - 1)), long = size * (0.75 + any() * 0.35), ex = Math.cos(a) * long, ey = Math.sin(a) * long * 0.8 + long * 0.16
    const cx = ex * 0.45, cy = ey * 0.75 - long * 0.3, lit = Math.cos(a) < 0.2
    const at = (t) => [2 * (1 - t) * t * cx + t * t * ex, 2 * (1 - t) * t * cy + t * t * ey]
    g.strokeStyle = dark ? '#142a1c' : '#3c5f2b'; g.lineWidth = size * 0.03
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cx, y + cy, x + ex, y + ey); g.stroke()
    for (let j = 2; j < 15; j++) {
      const t = j / 15, [px, py] = at(t), [qx, qy] = at(t + 0.02), d = Math.atan2(qy - py, qx - px), leaf = size * 0.2 * Math.sin(Math.PI * (0.25 + t * 0.75))
      for (const side of [-1, 1]) {
        g.fillStyle = dark ? (side > 0 ? '#11261a' : '#1a3622') : lit ? (side > 0 ? '#5c8b38' : '#83b04a') : side > 0 ? '#35602c' : '#4f7f36'
        const b = d + side * 1.05, tx = px + Math.cos(b) * leaf, ty = py + Math.sin(b) * leaf * 0.85, w = size * 0.028
        g.beginPath(); g.moveTo(x + px - Math.cos(d) * w, y + py - Math.sin(d) * w); g.quadraticCurveTo(x + px + Math.cos(b - side * 0.5) * leaf * 0.6, y + py + Math.sin(b - side * 0.5) * leaf * 0.55, x + tx, y + ty); g.lineTo(x + px + Math.cos(d) * w, y + py + Math.sin(d) * w); g.fill()
      }
    }
  }
}
// The cap of a toadstool: roof of the castle, and what grows around the clearing.
const cap = (g, x, y, r, h, [lit, middle, dark], spots = true) => {
  oval(g, x, y, r * 0.94, r * 0.3, '#7d6a5a')
  oval(g, x, y - r * 0.04, r * 0.86, r * 0.22, '#e9d8bb')
  const skin = g.createRadialGradient(x - r * 0.4, y - h * 0.8, r * 0.05, x - r * 0.1, y - h * 0.3, r * 1.25)
  skin.addColorStop(0, lit); skin.addColorStop(0.4, middle); skin.addColorStop(1, dark)
  g.fillStyle = skin
  const dome = () => { g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 0.98, y - h * 0.72, x - r * 0.5, y - h, x, y - h); g.bezierCurveTo(x + r * 0.5, y - h, x + r * 0.98, y - h * 0.72, x + r, y); g.quadraticCurveTo(x, y + r * 0.34, x - r, y) }
  dome(); g.fill()
  if (!spots) return
  g.save(); dome(); g.clip()
  for (const [u, v, s] of [[-0.52, 0.3, 0.17], [-0.12, 0.7, 0.15], [0.3, 0.42, 0.18], [-0.12, 0.12, 0.13], [0.72, 0.2, 0.12], [-0.84, 0.08, 0.1], [0.36, 0.84, 0.09]]) { oval(g, x + u * r, y - v * h + 0.7, s * r, s * r * 0.72, 'rgba(90,10,20,0.35)'); oval(g, x + u * r, y - v * h, s * r, s * r * 0.72, u < 0.2 ? '#fff7ea' : '#ecd9cd') }
  g.restore()
}
const CORAL = ['#ff9d78', '#dc4634', '#701420']
const toadstool = (g, x, y, size, any, skin = CORAL) => {
  const lean = any() * 4 - 2
  g.fillStyle = across(g, x - size * 0.16, 0, x + size * 0.2, 0, '#fff6e6', '#d8c6aa', '#8b7763')
  g.beginPath(); g.moveTo(x - size * 0.17, y); g.quadraticCurveTo(x - size * 0.06, y - size * 0.4, x + lean - size * 0.11, y - size * 0.8); g.lineTo(x + lean + size * 0.11, y - size * 0.8); g.quadraticCurveTo(x + size * 0.1, y - size * 0.4, x + size * 0.19, y); g.quadraticCurveTo(x, y + size * 0.12, x - size * 0.17, y); g.fill()
  cap(g, x + lean, y - size * 0.72, size * 0.52, size * 0.46, skin, skin === CORAL)
}
const rock = (g, x, y, r, any, mossy) => {
  const tones = [['#c9c6bd', '#87857f', '#3d3f45'], ['#b9b8b6', '#77787b', '#34373f']][any() > 0.5 ? 0 : 1]
  g.save(); g.translate(x, y)
  egg(g, 0, [0, 0, r * 0.3], [r, r * 0.8, r * 0.75], tones)
  if (mossy) { egg(g, 0, [-r * 0.18, -r * 0.1, r * 0.62], [r * 0.72, r * 0.52, r * 0.46], ['#a9c95e', '#5d8a38', '#2c4f26']) }
  g.restore()
}
const leaf = (g, x, y, size, turn, [light, dark]) => {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size * 0.72)
  g.fillStyle = 'rgba(16,22,8,0.35)'; g.beginPath(); g.ellipse(0.14, 0.24, 1, 0.5, 0, 0, 7); g.fill()
  g.fillStyle = across(g, -0.6, -0.5, 0.6, 0.5, light, dark)
  g.beginPath(); g.moveTo(-1.1, 0); g.bezierCurveTo(-0.5, -0.75, 0.5, -0.65, 1.1, 0); g.bezierCurveTo(0.5, 0.65, -0.5, 0.75, -1.1, 0); g.fill()
  g.strokeStyle = 'rgba(60,24,8,0.55)'; g.lineWidth = 0.09
  g.beginPath(); g.moveTo(-1.35, 0.04); g.lineTo(0.95, 0); for (const t of [-0.5, 0, 0.5]) { g.moveTo(t, 0); g.lineTo(t + 0.32, -0.36); g.moveTo(t, 0); g.lineTo(t + 0.32, 0.36) } g.stroke()
  g.restore()
}
const LEAVES = [['#f0b04a', '#a75a18'], ['#dd7a3a', '#8a3416'], ['#c8a05a', '#6e4a22'], ['#e8c867', '#a07a24']]

/* ── The ground ────────────────────────────────────────── */
export const roadLine = (view) => {
  const list = [[-14, POINTS[0].y], ...POINTS.filter((p, i) => { const a = POINTS[i - 1], b = POINTS[i + 1]; return !a || !b || (a.x !== b.x && a.y !== b.y) }).map((p) => [p.x, p.y]), [W + 26, POINTS.at(-1).y]]
  return list.map(([x, y]) => view.place(x, y))
}
export const trace = (g, line, round = 15) => {
  g.beginPath(); g.moveTo(...line[0])
  for (let i = 1; i < line.length - 1; i++) g.arcTo(...line[i], ...line[i + 1], round)
  g.lineTo(...line.at(-1))
}
// Small lanterns on the outer side of every bend.
export const lanternsOf = (view) => {
  const line = roadLine(view)
  return line.slice(2, -2).map(([x, y], i) => {
    const a = line[i + 1], b = line[i + 3], ox = Math.sign(2 * x - a[0] - b[0]), oy = Math.sign(2 * y - a[1] - b[1])
    return [x + ox * 15.5, y + oy * 15.5 + 2]
  })
}
export const holeOf = (view) => view.place(-2, POINTS[0].y)
export const gateOf = (view) => (view.turned ? view.place(W + 2, POINTS.at(-1).y) : [W + 28, POINTS.at(-1).y - 6])

const along = (line, gap) => {
  const out = []
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], far = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / far, dy = (by - ay) / far
    for (let d = 0; d < far; d += gap) out.push([ax + dx * d, ay + dy * d, dx, dy])
  }
  return out
}
const nearRoad = (line, x, y) => line.reduce((best, b, i) => {
  if (!i) return best
  const a = line[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.min(best, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t))
}, 999)

const road = (g, line, any) => {
  g.lineJoin = 'round'; g.lineCap = 'round'
  const pass = (w, color, dx = 0, dy = 0) => { g.save(); g.translate(dx, dy); g.strokeStyle = color; g.lineWidth = w; trace(g, line); g.stroke(); g.restore() }
  pass(46, 'rgba(20,34,14,0.16)'); pass(41, 'rgba(20,30,12,0.22)')
  pass(35, '#3b2a1a')                       // the edge that lies in shade
  pass(31, '#7b5c3c', 0.9, 1.5)
  pass(27, '#94734c', 0.7, 1.3)
  pass(19, 'rgba(196,160,112,0.42)', 0.6, 1.2)
  pass(8, 'rgba(226,192,142,0.24)', 0.6, 1.2)
  for (const [x, y, dx, dy] of along(line, 1.5)) {
    const s = (any() - 0.5) * 29, px = x - dy * s, py = y + dx * s, r = 0.4 + any() * 0.8
    oval(g, px, py, r, r * 0.7, any() > 0.5 ? 'rgba(64,42,24,0.4)' : 'rgba(236,206,160,0.36)')
  }
  for (const [x, y] of along(line, 21)) soft(g, x + any() * 16 - 8, y + any() * 16 - 8, 8 + any() * 8, 5 + any() * 5, any() > 0.5 ? '74,48,26' : '222,184,130', 0.32)
  // Two worn lines, and stones that were pushed to the sides.
  for (const [x, y, dx, dy] of along(line, 4.6)) for (const side of [-1, 1]) {
    const s = side * (11.5 + any() * 3.6), px = x - dy * s + any() * 2, py = y + dx * s + any() * 2
    if (any() < 0.3 || nearRoad(line, px, py) < 9) continue
    const r = 1.2 + any() ** 3 * 3.6, tone = Math.floor(any() * 3)
    oval(g, px + 0.6, py + r * 0.55, r * 1.05, r * 0.7, 'rgba(38,24,12,0.5)')
    oval(g, px, py, r, r * 0.74, ['#8f877a', '#a3988a', '#7a746c'][tone])
    oval(g, px - r * 0.25, py - r * 0.24, r * 0.6, r * 0.36, ['#c9bfae', '#dcd0bc', '#b3aa9c'][tone])
  }
}

export function paintForest(g, view) {
  const { left, top, right, bottom, w, h } = view, any = seeded(41), line = roadLine(view)
  g.fillStyle = across(g, left, top, right, bottom, '#7f9a45', '#5f8238', '#3f6630', '#2c4f2b')
  g.fillRect(left, top, w, h)
  const place = () => [left + any() * w, top + any() * h], area = (w * h) / 1000
  for (let i = 0; i < area * 0.42; i++) { const [x, y] = place(), r = 18 + any() * 46; soft(g, x, y, r, r * 0.7, ['176,190,84', '32,70,38', '118,96,46', '70,122,58', '24,58,44'][i % 5], 0.3) }
  // Litter, then moss and grass from the back to the front.
  for (let i = 0; i < area * 9; i++) { const [x, y] = place(); oval(g, x, y, 0.5 + any() * 1.1, 0.4 + any() * 0.5, ['rgba(60,40,18,0.4)', 'rgba(200,196,110,0.4)', 'rgba(22,48,22,0.4)', 'rgba(168,120,62,0.4)'][i % 4], any() * 3) }
  const spots = Array.from({ length: Math.round(area * 7) }, place).sort((a, b) => a[1] - b[1])
  for (const [x, y] of spots) {
    if (nearRoad(line, x, y) < 17) continue
    const shade = (x - left) / w * 0.5 + (y - top) / h * 0.5 + any() * 0.35, tones = shade < 0.45 ? ['#a4bb55', '#7f9f41', '#5b7f34'] : shade < 0.8 ? ['#83a546', '#5c8338', '#416a30'] : ['#5f8a3a', '#3f6a30', '#2c5229']
    if (any() > 0.62) tuft(g, x, y, 4 + any() * 4, any, tones)
    else { oval(g, x + 0.6, y + 0.7, 2.2 + any() * 2, 1.4 + any(), 'rgba(18,40,18,0.26)'); oval(g, x, y, 1.8 + any() * 1.8, 1.1 + any() * 0.9, tones[1]); oval(g, x - 0.5, y - 0.4, 1 + any(), 0.6 + any() * 0.4, tones[0]) }
  }
  for (let i = 0; i < area * 0.13; i++) { // clover, and here and there a flower
    const [x, y] = place()
    if (nearRoad(line, x, y) < 24) continue
    for (let j = 0; j < 5; j++) { const px = x + any() * 12 - 6, py = y + any() * 7 - 3.5; for (const a of [0.5, 2.6, 4.7]) oval(g, px + Math.cos(a) * 1.2, py + Math.sin(a), 1.2, 1, j % 2 ? '#8dbb4c' : '#6ea044') }
    if (i % 3) for (let j = 0; j < 3; j++) { const px = x + any() * 12 - 6, py = y + any() * 8 - 5; oval(g, px + 0.4, py + 1, 1.5, 0.9, 'rgba(18,40,18,0.4)'); for (let k = 0; k < 5; k++) oval(g, px + Math.cos(k * 1.26) * 1.1, py + Math.sin(k * 1.26) * 0.85, 0.85, 0.7, i % 2 ? '#fdf6ff' : '#ffe6f0'); oval(g, px, py, 0.7, 0.6, '#f3b73c') }
  }
  road(g, line, any)
  for (const [x, y, dx, dy] of along(line, 3.4)) for (const side of [-1, 1]) { // grass hangs over the edge
    const s = side * (16 + any() * 3), px = x - dy * s, py = y + dx * s
    if (nearRoad(line, px, py) > 14.5 && any() > 0.25) tuft(g, px, py + 1.5, 4 + any() * 4, any, ['#94b04c', '#6b9440', '#487233'])
  }
  for (let i = 0; i < area * 0.17; i++) { const [x, y] = place(); leaf(g, x, y, 2.6 + any() * 2.6, any() * 6, LEAVES[i % 4]) }
  for (let i = 0; i < area * 0.035; i++) { const [x, y] = place(); if (nearRoad(line, x, y) > 24) for (let j = 0; j < 3; j++) toadstool(g, x + j * 5 - 5, y + (j % 2) * 2.4, 5 + any() * 4, any, ['#ffe9c4', '#cf9350', '#6b4020']) }

  // Around the clearing it grows high.
  const [w0, h0] = view.turned ? [H, W] : [W, H], out = [], [gx, gy] = gateOf(view), [bx, by] = holeOf(view)
  const add = (x, y) => { if (x > left - 20 && x < right + 20 && y > top - 10 && y < bottom + 26 && Math.hypot(x - gx, (y - gy + (view.turned ? 24 : 4)) * 0.8) > 52 && Math.hypot(x - bx, y - by) > 34 && nearRoad(line, x, y) > 22) out.push([x, y]) }
  for (let x = left; x < right + 20; x += 15) { for (let y = -4; y > top - 10; y -= 17) add(x + any() * 11, y - any() * 7); for (let y = h0 + 16; y < bottom + 24; y += 15) add(x + any() * 11, y + any() * 7) }
  for (let y = 0; y < h0 + 14; y += 17) { for (let x = -14; x > left - 20; x -= 17) add(x - any() * 9, y + any() * 9); for (let x = w0 + 14; x < right + 20; x += 17) add(x + any() * 9, y + any() * 9) }
  out.sort((a, b) => a[1] - b[1])
  for (const [x, y] of out) {
    const roll = any(), far = Math.max(-x, x - w0, -y, y - h0), size = 19 + Math.min(18, far * 0.32) + any() * 9
    soft(g, x + size * 0.2, y + 1, size * 0.8, size * 0.34, '8,22,10', 0.55)
    if (roll < 0.66) fern(g, x, y, size, any, far > 70)
    else if (roll < 0.8) rock(g, x, y, size * 0.4, any, any() > 0.35)
    else if (roll < 0.84) { toadstool(g, x + 7, y - 2, size * 0.55, any); toadstool(g, x - 3, y + 1, size * (0.7 + any() * 0.4), any) } else tuft(g, x, y, size * 0.8, any, ['#7ea443', '#517b36', '#33582a'])
  }

  hole(g, ...holeOf(view), any)
  for (const [x, y] of lanternsOf(view)) lantern(g, x, y)
  const [lx, ly] = [left + w * 0.42, top + h * 0.4], edge = g.createRadialGradient(lx, ly, Math.min(w, h) * 0.42, lx, ly, Math.max(w, h) * 0.74)
  edge.addColorStop(0, 'rgba(6,20,14,0)'); edge.addColorStop(1, 'rgba(6,20,14,0.5)')
  g.fillStyle = edge
  g.fillRect(left, top, w, h)
}

const hole = (g, x, y, any) => {
  soft(g, x, y, 40, 30, '20,12,6', 0.8)
  for (let i = 0; i < 13; i++) { const a = Math.PI * (0.96 + i * 0.09), r = 25; rock(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.82 + 2, 6 + any() * 4, any, i % 3 === 0) }
  oval(g, x, y, 21, 17, '#2a1a10')
  oval(g, x + 1, y + 1.5, 18.5, 14.5, across(g, x, y - 14, x, y + 15, '#030203', '#0d0709', '#2a1812'))
  g.lineCap = 'round'
  for (const [dx, bend, long] of [[-13, -4, 15], [-6, 3, 11], [3, -2, 13], [10, 5, 17], [15, 2, 9]]) for (const [w, c] of [[2.6, '#24160c'], [1.4, '#8d6743']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + dx, y - 17 + Math.abs(dx) * 0.32); g.quadraticCurveTo(x + dx + bend, y - 10, x + dx + bend * 0.4, y - 17 + long); g.stroke() }
}
export const LAMP = 13 // how high the light of a lantern hangs
const lantern = (g, x, y) => {
  soft(g, x + 3, y + 0.6, 8, 3.4, '10,16,8', 0.5)
  g.strokeStyle = '#2a1a10'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 9); g.stroke()
  g.strokeStyle = '#8f643c'; g.lineWidth = 1.2; g.stroke()
  g.fillStyle = '#ffdf8c'; g.beginPath(); g.roundRect(x - 2.4, y - 14.6, 4.8, 5.4, 1.6); g.fill()
  g.strokeStyle = '#3a2413'; g.lineWidth = 0.8; g.stroke()
  cap(g, x, y - 14, 4.2, 3.6, CORAL, false)
}

/* ── The castle ────────────────────────────────────────── */
const STONE = ['#fff4dc', '#e3d1b0', '#a48d72', '#665447']
// x, y, how wide: from the last one to be dark to the first
const PANES = [[0, -61, 2.6], [-20.5, -30, 2.2], [20.5, -34, 2.3], [-6.4, -24.6, 1.9], [6.4, -24.6, 1.9], [0, -48, 2.2], [-20.5, -18, 1.9], [20.5, -21, 2], [-16.6, -24, 1.6], [16.6, -28, 1.6]]
export const WINDOWS = PANES.length
export function drawCastle(g, lit) {
  soft(g, 6, 2, 46, 15, '10,18,8', 0.6)
  const seeds = seeded(3)
  const tower = (x, y, r, h, capR, capH) => {
    drum(g, x, y, r, h, STONE, null, 0.92)
    g.save(); g.beginPath(); g.rect(x - r, y - h, r * 2, h + r); g.clip()
    for (let j = 0; j < h / 4; j++) for (let i = 0; i < 3; i++) if (seeds() > 0.45) { g.fillStyle = seeds() > 0.5 ? 'rgba(255,250,236,0.4)' : 'rgba(92,70,52,0.24)'; g.fillRect(x - r + 1 + seeds() * (r * 1.7), y - j * 4 - 2, 3 + seeds() * 2, 2) }
    g.restore()
    oval(g, x, y - h + 0.6, r * 1.02, r * 0.5, 'rgba(60,40,30,0.45)')
    cap(g, x, y - h + 1.5, capR, capH, CORAL)
  }
  tower(0, -14, 9.5, 46, 16, 17)
  tower(-20.5, -2, 8.4, 32, 13.5, 14)
  tower(20.5, -2, 9, 36, 14.4, 15)
  // The front wall with the gate.
  g.fillStyle = across(g, -15, 0, 15, 0, '#fff2d6', '#dcc7a3', '#9a8267'); g.fillRect(-15, -24, 30, 25)
  for (let i = 0; i < 5; i++) { g.fillStyle = across(g, -15, 0, 15, 0, '#fffaf0', '#e2d0b0', '#ab9477'); g.fillRect(-15 + i * 6.6, -28.5, 3.8, 5); g.fillStyle = 'rgba(80,56,40,0.35)'; g.fillRect(-15 + i * 6.6, -24, 3.8, 0.8) }
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? 'rgba(255,250,236,0.5)' : 'rgba(92,70,52,0.22)'; g.fillRect(-14 + seeds() * 25, -22 + seeds() * 20, 3 + seeds() * 2, 1.8) }
  const arch = (r, top, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(-r, 2); g.lineTo(-r, top); g.arc(0, top, r, Math.PI, 0); g.lineTo(r, 2); g.closePath(); g.fill() }
  arch(9.4, -9, '#7f6650'); arch(7.6, -9, across(g, 0, -17, 0, 2, '#2b120c', '#8a3c14', lit ? '#ffb347' : '#3a1c10'))
  g.strokeStyle = 'rgba(24,12,8,0.8)'; g.lineWidth = 1
  g.beginPath(); for (const x of [-5, -1.7, 1.7, 5]) { g.moveTo(x, -16.4 + Math.abs(x) * 0.45); g.lineTo(x, -9) } g.moveTo(-7, -11); g.lineTo(7, -11); g.stroke()
  PANES.forEach(([x, y, r], i) => {
    const on = i < lit
    if (on) soft(g, x, y, r * 4, r * 4, '255,190,90', 0.5)
    g.fillStyle = '#6b5340'; g.beginPath(); g.roundRect(x - r - 0.8, y - r * 1.3 - 0.8, r * 2 + 1.6, r * 2.6 + 1.6, r); g.fill()
    g.fillStyle = on ? across(g, 0, y - r, 0, y + r, '#fff3b8', '#ffb13d') : '#1d1620'; g.beginPath(); g.roundRect(x - r, y - r * 1.3, r * 2, r * 2.6, r * 0.9); g.fill()
    if (!on) { g.strokeStyle = 'rgba(50,34,28,0.75)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x + r, y + r); g.lineTo(x + r + 2, y + r + 3.4); g.lineTo(x + r + 1, y + r + 6); g.stroke() }
  })
  for (const [x, y, r] of [[-28, 1, 4], [-10.6, 2, 3], [29.6, 1, 4.4], [12, 2.4, 2.8]]) { oval(g, x, y, r, r * 0.6, '#3c6430'); oval(g, x - 0.6, y - 0.8, r * 0.78, r * 0.44, '#86ad4a') }
}
export const FLAGS = [[0, -76], [-20.5, -46], [20.5, -51]] // where their poles stand

export const drawLeaf = (g, i) => leaf(g, 0, 0, 3.4, 0, LEAVES[i])

// Sun through the leaves, on a canvas a quarter as sharp; the board lets it drift.
export const makeCanopy = () => {
  const c = document.createElement('canvas'), any = seeded(77)
  c.width = 420; c.height = 300
  const g = c.getContext('2d')
  for (let i = 0; i < 64; i++) { const x = any() * 420, y = any() * 300, r = 9 + any() * 24; soft(g, x, y, r, r * (0.5 + any() * 0.3), '255,240,176', 0.26 + any() * 0.3) }
  return c
}
