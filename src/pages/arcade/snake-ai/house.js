// The greenhouse at night: a wall of boards with leaves, a large terrarium under a warm
// lamp, small glass boxes on shelves, and two slates for the net and the progress.
//
//   layoutOf(w, h, n) → { small, wide, hero, crowd, net, chart }
//   paintHouse(g, w, h, box)          everything that stands still
//   paintBed(g, size, cells)          the moss inside of a box, without its frame
import { seeded } from '../../../components/arcade/canvasArt'

const { PI, sin, cos, min, max, floor, ceil, round } = Math
const oval = (g, x, y, rx, ry, color, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fill() }
const plate = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }

// The small boxes as large as `n` of them fit into w x h, with a shelf under each row.
function pack(n, w, h, gap, shelf) {
  let best = { size: 0, cols: 1, rows: 1 }
  for (let cols = 1; cols <= n; cols++) { const rows = ceil(n / cols), size = floor(min((w - gap * (cols - 1)) / cols, h / rows - shelf)); if (size > best.size) best = { size, cols, rows } }
  return best
}
export function layoutOf(w, h, n) {
  const wide = w > h * 1.05, small = min(w, h) < 480, pad = small ? 8 : 16, head = small ? 22 : 30, gap = small ? 5 : 9, shelf = small ? 6 : 12, box = { small, wide, head, gap, shelf }
  if (wide && w < 480) { // a low phone: the slates lie on top, where the goal stands until the first touch
    const low = 88, size = floor(min(h - low - head - pad * 2.5, (w - pad * 3) * 0.56)), y = round((h + low + head + pad - size) / 2), x = pad * 2 + size, over = w - x - pad, all = w - pad * 2
    return { ...box, hero: { x: pad, y, size }, crowd: { x, y, w: over, h: size, ...pack(n, over, size, gap, shelf) }, net: { x: pad, y: pad, w: all * 0.58 - gap / 2, h: low }, chart: { x: pad + all * 0.58 + gap / 2, y: pad, w: all * 0.42 - gap / 2, h: low } }
  }
  if (wide) {
    const size = floor(min(h - pad - (small ? 66 : pad + head), (w - pad * 3) * 0.55)), x = pad * 2 + size, over = w - x - pad, low = small ? 92 : min(214, max(150, h * 0.3)), hero = { x: pad, y: small ? min(h - pad - size, max(62, round((h - size + head) / 2))) : round((h - size + head) / 2), size }
    const room = { x, y: hero.y, w: over, h: hero.y + size - low - pad * 0.8 - hero.y }
    return { ...box, hero, crowd: { ...room, ...pack(n, over, room.h, gap, shelf) }, net: { x, y: hero.y + size - low, w: over * 0.55 - gap / 2, h: low }, chart: { x: x + over * 0.55 + gap / 2, y: hero.y + size - low, w: over * 0.45 - gap / 2, h: low } }
  }
  const low = small ? max(92, h * 0.19) : 190, over = w - pad * 2, size = floor(min(over, (h - low - head * 2 - pad * 3) * 0.68)), y = pad + head * 2 + size, room = h - y - low - pad * 1.4
  return { ...box, hero: { x: round((w - size) / 2), y: head, size }, crowd: { x: pad, y, w: over, h: room, ...pack(n, over, room, gap, shelf) }, net: { x: pad, y: h - pad - low, w: over * 0.58 - gap / 2, h: low }, chart: { x: pad + over * 0.58 + gap / 2, y: h - pad - low, w: over * 0.42 - gap / 2, h: low } }
}
export const placeOf = ({ crowd, gap, shelf }, n, i) => { const { x, y, w, h, size, cols, rows } = crowd, used = cols * (size + gap) - gap, step = min(size + shelf + gap, h / rows); return [round(x + (w - used) / 2 + (i % cols) * (size + gap)), round(y + (h - rows * step) / 2 + floor(i / cols) * step)] }

/* ── Leaves ──────────────────────────────────────────── */
function fern(g, x, y, long, a, tone) {
  g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = tone[0]; g.lineWidth = max(1, long * 0.02); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.5, -long * 0.12, long, long * 0.1); g.stroke()
  for (let i = 1; i < 15; i++) { const u = i / 15, px = long * u, py = -long * 0.24 * u * (1 - u) + long * 0.1 * u * u, l = long * 0.24 * sin(PI * (0.16 + u * 0.82)); for (const q of [-1, 1]) oval(g, px + cos(q * 1.05) * l * 0.5, py + sin(q * 1.05) * l * 0.5, l * 0.52, l * 0.13, q < 0 ? tone[1] : tone[0], q * 1.05) }
  g.restore()
}
function broad(g, x, y, r, a, tone) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = tone[0]; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.2, -r * 0.62, r * 0.9, -r * 0.5, r * 1.3, 0); g.bezierCurveTo(r * 0.9, r * 0.5, r * 0.2, r * 0.62, 0, 0); g.fill()
  g.fillStyle = tone[1]; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.2, -r * 0.62, r * 0.9, -r * 0.5, r * 1.3, 0); g.quadraticCurveTo(r * 0.6, -r * 0.04, 0, 0); g.fill()
  g.strokeStyle = tone[2]; g.lineWidth = max(0.8, r * 0.035); g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 1.24, 0); for (let i = 1; i < 5; i++) for (const q of [-1, 1]) { g.moveTo(r * 0.24 * i, 0); g.lineTo(r * (0.24 * i + 0.2), q * r * 0.3 * (1 - i * 0.12)) } g.stroke(); g.restore()
}

/* ── The bed of moss ─────────────────────────────────── */
export function paintBed(g, size, cells) {
  const u = size / cells, any = seeded(17), fine = size > 220
  g.fillStyle = '#24401f'; g.fillRect(0, 0, size, size)
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) { g.fillStyle = (x + y) % 2 ? '#2b4c24' : '#31552a'; g.beginPath(); g.roundRect(x * u + (fine ? 0.6 : 0), y * u + (fine ? 0.6 : 0), u - (fine ? 1.2 : 0), u - (fine ? 1.2 : 0), fine ? u * 0.16 : 0); g.fill() }
  if (fine) {
    for (let i = 0; i < 60; i++) { const x = any() * size, y = any() * size, r = u * (0.8 + any() * 1.9), s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, i % 3 ? 'rgba(124,160,66,0.2)' : 'rgba(18,38,20,0.34)'); s.addColorStop(1, 'rgba(60,90,40,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2) }
    for (let i = 0; i < 520; i++) { const x = any() * size, y = any() * size; g.fillStyle = ['rgba(160,196,92,0.34)', 'rgba(14,32,16,0.4)', 'rgba(96,136,58,0.42)'][i % 3]; g.beginPath(); g.arc(x, y, u * (0.02 + any() * 0.045), 0, 7); g.fill() }
    for (let i = 0; i < 26; i++) { const x = any() * size, y = any() * size; g.strokeStyle = 'rgba(150,190,86,0.4)'; g.lineWidth = u * 0.025; g.beginPath(); for (const a of [-2.2, -1.8, -1.4, -1]) { g.moveTo(x, y); g.lineTo(x + cos(a) * u * 0.2, y + sin(a) * u * 0.2) } g.stroke() }
    for (let i = 0; i < 9; i++) { const x = any() * size, y = any() * size; oval(g, x + u * 0.03, y + u * 0.04, u * 0.08, u * 0.06, 'rgba(6,16,8,0.5)'); oval(g, x, y, u * 0.075, u * 0.06, '#d8cfa8'); oval(g, x - u * 0.02, y - u * 0.02, u * 0.03, u * 0.02, '#fff6d6') }
  }
  const warm = g.createRadialGradient(size * 0.46, size * 0.36, 0, size * 0.5, size * 0.5, size * 0.78); warm.addColorStop(0, 'rgba(255,214,140,0.3)'); warm.addColorStop(0.45, 'rgba(255,196,110,0.06)'); warm.addColorStop(1, 'rgba(4,12,12,0.6)'); g.fillStyle = warm; g.fillRect(0, 0, size, size)
}

/* ── What stands still ───────────────────────────────── */
export const wood = (g, x, y, w, h, [lit, mid, dark]) => { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, lit); l.addColorStop(0.25, mid); l.addColorStop(1, dark); g.fillStyle = l; g.fillRect(x, y, w, h) }
const LEAF = ['#1d4a35', '#2c6b46', '#4f8f58'], DEEP = ['#12302a', '#1a4236', '#2a5a45']
export function paintHouse(g, w, h, box) {
  const any = seeded(5), { hero, crowd, small, gap, shelf } = box, plank = small ? 26 : 46
  for (let x = 0, i = 0; x < w; x += plank, i++) { g.fillStyle = ['#12221f', '#142622', '#10201d'][i % 3]; g.fillRect(x, 0, plank, h); g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x, 0, 1.4, h); g.fillStyle = 'rgba(170,220,190,0.05)'; g.fillRect(x + 1.4, 0, 1.2, h); g.strokeStyle = 'rgba(160,210,180,0.035)'; g.lineWidth = 1; for (let j = 0; j < 3; j++) { const gx = x + 6 + any() * (plank - 12); g.beginPath(); g.moveTo(gx, 0); g.bezierCurveTo(gx + 5, h * 0.3, gx - 5, h * 0.6, gx + 2, h); g.stroke() } }
  const pool = (x, y, r, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(255,190,104,${a})`); l.addColorStop(0.5, `rgba(255,160,80,${a * 0.28})`); l.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h) }
  pool(hero.x + hero.size / 2, hero.y + hero.size * 0.35, hero.size * 0.95, 0.34); pool(crowd.x + crowd.w / 2, crowd.y + crowd.h / 2, max(crowd.w, crowd.h) * 0.62, 0.13)
  const s = small ? 0.55 : 1
  for (const [x, y, l, a] of [[w * 0.995, 0, 170, 2.5], [w, h * 0.16, 130, 2.9], [w * 0.9, 0, 120, 1.9], [0, h, 150, -0.6], [0, h * 0.84, 120, -0.2], [w, h, 140, -2.5]]) fern(g, x, y, l * s, a, DEEP)
  for (const [x, y, r, a] of [[w, 0, 70, 2.2], [w * 0.95, 0, 62, 1.7], [0, h, 64, -1], [0, 0, 58, 0.7], [w, h, 60, -2.2]]) broad(g, x, y, r * s, a, LEAF)
  // the big terrarium: a frame of wood with brass at the corners, and its shadow on the wall
  const f = max(5, hero.size * 0.018), X = hero.x - f, Y = hero.y - f, S = hero.size + f * 2
  g.save(); g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 26; g.shadowOffsetY = 12; plate(g, X, Y, S, S, f * 1.4, '#3a2414'); g.restore()
  const l = g.createLinearGradient(X, Y, X + S, Y + S); l.addColorStop(0, '#a8703c'); l.addColorStop(0.5, '#6e4220'); l.addColorStop(1, '#41240f'); plate(g, X, Y, S, S, f * 1.4, l); g.strokeStyle = 'rgba(255,220,160,0.35)'; g.lineWidth = 1; g.beginPath(); g.roundRect(X + 1, Y + 1, S - 2, S - 2, f * 1.3); g.stroke()
  const c = f * 3.4; for (const [x, y] of [[X, Y], [X + S - c, Y], [X, Y + S - c], [X + S - c, Y + S - c]]) { const b = g.createLinearGradient(x, y, x + c, y + c); b.addColorStop(0, '#ffe5a0'); b.addColorStop(0.5, '#c99a3c'); b.addColorStop(1, '#7a5416'); plate(g, x, y, c, c, f, b); oval(g, x + (x > X ? c * 0.7 : c * 0.3), y + (y > Y ? c * 0.7 : c * 0.3), f * 0.28, f * 0.28, '#5a3a0e') }
  // the shelves, each with its shadow
  if (crowd.size > 12) for (let r = 0; r < crowd.rows; r++) { const y = placeOf(box, 0, r * crowd.cols)[1] + crowd.size, t = max(3, shelf * 0.6); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(crowd.x - gap * 0.6, y + t, crowd.w + gap * 1.2, t * 1.4); wood(g, crowd.x - gap, y, crowd.w + gap * 2, t, ['#b98048', '#7d4c26', '#48290f']) }
  // slates
  for (const q of [box.net, box.chart]) { g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 14; g.shadowOffsetY = 6; plate(g, q.x, q.y, q.w, q.h, 10, '#5a3a20'); g.restore(); plate(g, q.x + 3, q.y + 3, q.w - 6, q.h - 6, 8, '#132320'); g.strokeStyle = 'rgba(255,220,160,0.2)'; g.lineWidth = 1; g.beginPath(); g.roundRect(q.x + 0.5, q.y + 0.5, q.w - 1, q.h - 1, 10); g.stroke() }
}
// The glass and the lamp over the large bed.
export function paintGlass(g, size) {
  const l = g.createLinearGradient(0, 0, size, size); l.addColorStop(0, 'rgba(255,255,255,0.16)'); l.addColorStop(0.16, 'rgba(255,255,255,0.02)'); l.addColorStop(0.17, 'rgba(255,255,255,0.09)'); l.addColorStop(0.25, 'rgba(255,255,255,0.01)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, size, size)
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = size * 0.012; g.strokeRect(0, 0, size, size)
}
