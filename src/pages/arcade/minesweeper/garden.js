// The place of Minesweeper: a corner of a moss garden after the rain, seen from
// above. The board is a court of raked gravel under slabs, with bamboo laid
// around it. All of it stands still and is painted once per size.
//
//   paintGarden(g, W, H, board)     moss, boulders, a basin, a maple; `board`
//                                   { x, y, w, h } is where the court lies
//   paintKerb(g, w, h, wide)        the bamboo around a court of w x h
import { glow, seeded } from '../../../components/arcade/canvasArt'

const REDS = ['#c5371f', '#a92a1c', '#dc5a28', '#8f2019']
const calmMoss = ['#34461f', '#2b3b1a', '#40562a', '#263416', '#4a6230']

// Seven lobes, the middle one the longest. A shadow has no veins.
const LOBES = [0.5, 0.74, 0.94, 1.06, 0.94, 0.74, 0.5].map((far, i) => [far, -Math.PI / 2 + (i - 3) * 0.7])
function paintLeaf(g, x, y, size, turn, tone, shadow) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size)
  const leaf = new Path2D(), dot = (a, d) => [Math.cos(a) * d, Math.sin(a) * d]
  leaf.moveTo(0, 0.34)
  for (const [far, a] of LOBES) {
    leaf.lineTo(...dot(a - 0.35, 0.36)); leaf.quadraticCurveTo(...dot(a - 0.3, far * 0.66), ...dot(a, far)); leaf.quadraticCurveTo(...dot(a + 0.3, far * 0.66), ...dot(a + 0.35, 0.36))
  }
  leaf.closePath()
  g.fillStyle = g.strokeStyle = tone; g.lineCap = 'round'; g.fill(leaf)
  g.lineWidth = 0.09; g.beginPath(); g.moveTo(0, 0.2); g.quadraticCurveTo(0.03, 0.6, 0.16, 0.92); g.stroke()
  if (!shadow) {
    g.lineWidth = 0.045; g.strokeStyle = 'rgba(255, 206, 160, 0.4)'; g.beginPath()
    for (const [far, a] of LOBES) { g.moveTo(0, 0.2); g.lineTo(...dot(a, far * 0.72)) }
    g.stroke()
  }
  g.restore()
}

function moss(g, W, H, next) {
  const soil = g.createLinearGradient(0, 0, W, H)
  soil.addColorStop(0, '#3a4e24'); soil.addColorStop(0.5, '#2a3a1b'); soil.addColorStop(1, '#1a2612')
  g.fillStyle = soil; g.fillRect(0, 0, W, H)
  const area = W * H
  for (let i = 0, n = Math.min(240, area / 3600); i < n; i++) glow(g, next() * W, next() * H, 26 + next() * 74, calmMoss[Math.floor(next() * 5)], 0.5)
  // Cushions of moss: thousands of small dabs, a lit one beside a dark one.
  for (let i = 0; i < 10; i++) {
    const dark = new Path2D(), lit = new Path2D()
    for (let k = 0, n = Math.min(1500, area / 520); k < n; k++) { const x = next() * W, y = next() * H, s = 0.6 + next() * 1; lit.moveTo(x + s, y); lit.arc(x, y, s, 0, 7); dark.moveTo(x + s * 1.9, y + s); dark.arc(x + s * 0.9, y + s, s, 0, 7) }
    g.fillStyle = 'rgba(8, 16, 4, 0.34)'; g.fill(dark)
    g.fillStyle = `hsl(${76 + i * 3} ${32 + (i % 4) * 5}% ${24 + (i % 5) * 4.5}% / 0.62)`; g.fill(lit)
  }
}

function boulder(g, x, y, rx, ry, seed) {
  const next = seeded(seed), turn = next() * 3, rim = Array.from({ length: 13 }, () => 0.86 + next() * 0.24)
  const shape = (k, dx = 0, dy = 0) => {
    const p = new Path2D(), at = rim.map((r, i) => { const a = (i / 13) * Math.PI * 2; return [x + dx + Math.cos(a) * rx * r * k, y + dy + Math.sin(a + turn * 0.02) * ry * r * k] })
    at.forEach(([ax, ay], i) => { const [bx, by] = at[(i + 1) % 13], mx = (ax + bx) / 2, my = (ay + by) / 2; if (i) p.quadraticCurveTo(ax, ay, mx, my); else p.moveTo(mx, my) })
    const [ax, ay] = at[0], [bx, by] = at[1]; p.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2)
    return p
  }
  for (const [d, a] of [[0.3, 0.16], [0.2, 0.2], [0.1, 0.28]]) { g.fillStyle = `rgba(6, 12, 2, ${a})`; g.fill(shape(1.02, rx * d, ry * d * 1.25)) }
  const body = shape(1), tone = g.createRadialGradient(x - rx * 0.45, y - ry * 0.55, rx * 0.08, x, y, rx * 1.25)
  for (const [at, c] of [[0, '#a3aaa2'], [0.35, '#747c76'], [0.75, '#434a46'], [1, '#242a27']]) tone.addColorStop(at, c)
  g.save(); g.fillStyle = tone; g.fill(body); g.clip(body)
  for (let i = 0; i < 9; i++) { const a = next() * 7, d = next() * 0.8; g.fillStyle = next() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)'; g.beginPath(); g.ellipse(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, rx * (0.16 + next() * 0.24), ry * (0.1 + next() * 0.16), next() * 3, 0, 7); g.fill() }
  for (let i = 0; i < rx * 2.2; i++) { const a = next() * 7, d = Math.sqrt(next()); g.fillStyle = next() > 0.5 ? 'rgba(240,246,232,0.14)' : 'rgba(0,0,0,0.2)'; g.fillRect(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 1.6, 1.6) }
  for (let i = 0; i < 4; i++) { const a = next() * 7, d = 0.2 + next() * 0.5, r = rx * (0.05 + next() * 0.08); g.fillStyle = 'rgba(178, 192, 140, 0.32)'; g.beginPath(); g.ellipse(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, r, r * 0.8, 0, 0, 7); g.fill() }
  // Moss climbs up on the side away from the light.
  for (let i = 0; i < rx * 1.7; i++) { const a = 0.1 + next() * 1.7, d = 0.8 + next() * 0.28; g.fillStyle = calmMoss[Math.floor(next() * 5)]; g.beginPath(); g.arc(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, 1.5 + next() * 3, 0, 7); g.fill() }
  g.restore()
}

// A flat stone to step on.
function step(g, x, y, r, seed) {
  const next = seeded(seed), p = new Path2D()
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, d = r * (0.88 + next() * 0.2); p.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.86) }
  p.closePath()
  g.lineJoin = 'round'
  g.save(); g.translate(r * 0.09, r * 0.13); g.fillStyle = 'rgba(6, 12, 2, 0.5)'; g.fill(p); g.lineWidth = r * 0.16; g.strokeStyle = 'rgba(6, 12, 2, 0.25)'; g.stroke(p); g.restore()
  const tone = g.createLinearGradient(x - r, y - r, x + r, y + r)
  tone.addColorStop(0, '#8b918b'); tone.addColorStop(1, '#4e5551')
  g.fillStyle = g.strokeStyle = tone; g.lineWidth = r * 0.12; g.fill(p); g.stroke(p)
  g.save(); g.clip(p)
  for (let i = 0; i < r * 2; i++) { g.fillStyle = next() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.17)'; g.fillRect(x + (next() - 0.5) * r * 2, y + (next() - 0.5) * r * 2, 1.7, 1.7) }
  g.restore()
}

// The water basin: a hollowed stone, still water, a ladle of bamboo across it.
function basin(g, x, y, r) {
  boulder(g, x, y, r, r * 0.94, 61)
  const cx = x - r * 0.04, cy = y - r * 0.03
  g.fillStyle = 'rgba(0, 0, 0, 0.5)'; g.beginPath(); g.arc(cx, cy, r * 0.6, 0, 7); g.fill()
  const water = g.createRadialGradient(cx + r * 0.16, cy + r * 0.2, r * 0.05, cx, cy, r * 0.58)
  for (const [at, c] of [[0, '#3f6a68'], [0.6, '#1e3d3f'], [1, '#0b1a1b']]) water.addColorStop(at, c)
  g.fillStyle = water; g.beginPath(); g.arc(cx + 1.5, cy + 2, r * 0.56, 0, 7); g.fill()
  g.save(); g.beginPath(); g.arc(cx + 1.5, cy + 2, r * 0.56, 0, 7); g.clip()
  g.fillStyle = 'rgba(220, 240, 236, 0.3)'; g.beginPath(); g.ellipse(cx - r * 0.2, cy - r * 0.26, r * 0.26, r * 0.09, -0.6, 0, 7); g.fill()
  g.strokeStyle = 'rgba(210, 236, 232, 0.22)'; g.lineWidth = 1.4; for (const k of [0.16, 0.28, 0.4]) { g.beginPath(); g.arc(cx + r * 0.16, cy + r * 0.16, r * k, 0, 7); g.stroke() }
  g.restore()
  const ladle = (tone, dx, dy) => { g.strokeStyle = tone; g.lineWidth = r * 0.085; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * 1.16 + dx, y + r * 0.62 + dy); g.lineTo(x + r * 0.3 + dx, y - r * 0.42 + dy); g.stroke(); g.fillStyle = tone; g.beginPath(); g.arc(x + r * 0.38 + dx, y - r * 0.48 + dy, r * 0.17, 0, 7); g.fill() }
  ladle('rgba(4, 10, 2, 0.42)', r * 0.08, r * 0.11)
  ladle('#c9a95a', 0, 0)
  g.fillStyle = '#4c3a14'; g.beginPath(); g.arc(x + r * 0.38, y - r * 0.48, r * 0.115, 0, 7); g.fill()
  paintLeaf(g, cx + r * 0.1, cy + r * 0.26, r * 0.15, 0.7, REDS[2])
}

// A maple reaches in from outside; its shadow lies on the moss.
function maple(g, x, y, size, dir) {
  const next = seeded(17), twigs = [], leaves = []
  const grow = (x, y, a, far, wide, deep) => {
    const ex = x + Math.cos(a) * far, ey = y + Math.sin(a) * far
    twigs.push([x, y, (x + ex) / 2 + (next() - 0.5) * far * 0.2, (y + ey) / 2 + (next() - 0.5) * far * 0.2, ex, ey, wide])
    if (deep < 3) for (let i = 0; i < (deep ? 6 : 3); i++) leaves.push([x + (ex - x) * next() + (next() - 0.5) * size * 0.2, y + (ey - y) * next() + (next() - 0.5) * size * 0.2, size * (0.055 + next() * 0.035), next() * 7, REDS[Math.floor(next() * 4)]])
    if (deep) for (const turn of [-0.55 - next() * 0.3, 0.1 + next() * 0.2, 0.6 + next() * 0.3]) grow(ex, ey, a + turn, far * (0.55 + next() * 0.15), wide * 0.6, deep - 1)
  }
  grow(x, y, dir, size * 0.42, size * 0.035, 3)
  g.lineCap = 'round'
  for (const shadow of [true, false]) {
    g.save(); if (shadow) g.translate(size * 0.07, size * 0.1)
    for (const [ax, ay, mx, my, bx, by, w] of twigs) { g.strokeStyle = shadow ? 'rgba(6, 12, 2, 0.3)' : '#2c1d14'; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke() }
    for (const [lx, ly, s, turn, tone] of leaves) paintLeaf(g, lx, ly, s, turn, shadow ? 'rgba(6, 12, 2, 0.26)' : tone, shadow)
    g.restore()
  }
}

export function paintGarden(g, W, H, board) {
  const next = seeded(23), { x, y, w, h } = board, left = x, right = W - x - w, over = y, under = H - y - h, small = Math.min(W, H)
  moss(g, W, H, next)
  // The things stand where the board leaves them room, never under it.
  if (right > 150) {
    const r = Math.min(46, right * 0.12), many = Math.floor(right / (r * 2.05))
    for (let i = 0; i <= many; i++) step(g, x + w + r * (1.5 + i * 2.1), H - r * (0.95 + (i % 2) * 0.75), r * (0.9 + (i * 7 % 3) * 0.07), 40 + i)
  }
  else if (under > 70 && W > 700) for (let i = 0; i < 4; i++) step(g, W - 44 - i * 82, H - 30 - (i % 2) * 26, 34 + (i % 3) * 3, 40 + i)
  if (left > 60) { boulder(g, left * 0.36, H * 0.84, Math.min(left * 0.5, 96), Math.min(left * 0.44, 78), 7); boulder(g, left * 0.82, H * 0.94, Math.min(left * 0.24, 44), Math.min(left * 0.2, 36), 12) }
  if (under > 40 && right <= 150) boulder(g, W * 0.06, H - 6, Math.min(64, under * 0.8), Math.min(52, under * 0.7), 7)
  if (left > 130) basin(g, left * 0.46, H * 0.24, Math.min(left * 0.34, 92))
  // Leaves that fell already.
  for (let i = 0, n = Math.min(34, (W * H) / 26000); i < n; i++) { const lx = next() * W, ly = next() * H, s = 7 + next() * 5, turn = next() * 7; paintLeaf(g, lx + 2, ly + 3, s, turn, 'rgba(6, 12, 2, 0.35)', true); paintLeaf(g, lx, ly, s, turn, REDS[i % 4]) }
  if (right > 90 || over > 40) maple(g, W + 6, -4, Math.max(190, Math.min(420, Math.max(right * 1.05, small * 0.42))), Math.PI * 0.78)
  const dusk = g.createRadialGradient(W * 0.36, H * 0.3, small * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.78)
  dusk.addColorStop(0, 'rgba(4, 10, 6, 0)'); dusk.addColorStop(1, 'rgba(4, 10, 6, 0.55)')
  g.fillStyle = dusk; g.fillRect(0, 0, W, H)
  // The court lies a little lower than the moss: a dark line where they meet.
  for (const [d, a] of [[14, 0.12], [9, 0.16], [5, 0.24]]) { g.fillStyle = `rgba(4, 8, 2, ${a})`; g.beginPath(); g.roundRect(x - d + 3, y - d + 5, w + d * 2, h + d * 2, 8 + d); g.fill() }
}

export function paintKerb(g, w, h, wide) {
  const next = seeded(3), r = wide * 0.38
  g.fillStyle = '#1b2412'; g.fillRect(0, 0, w, h)
  const pole = (x, y, long, turn) => {
    g.save(); g.translate(x, y); g.rotate(turn)
    g.fillStyle = 'rgba(0, 0, 0, 0.5)'; g.beginPath(); g.roundRect(0, -r + 2, long, r * 2 + 1, r); g.fill()
    const tone = g.createLinearGradient(0, -r, 0, r)
    for (const [at, c] of turn ? [[0, '#6f7a35'], [0.4, '#a9ab5a'], [0.72, '#d6cf86'], [1, '#8a8a42']] : [[0, '#b3b061'], [0.28, '#e2da96'], [0.62, '#a3a455'], [1, '#5c662b']]) tone.addColorStop(at, c)
    g.fillStyle = tone; g.beginPath(); g.roundRect(0, -r, long, r * 2, r); g.fill()
    for (let at = 26 + next() * 30; at < long - 14; at += 58 + next() * 26) { g.fillStyle = 'rgba(52, 58, 18, 0.75)'; g.fillRect(at, -r, 1.5, r * 2); g.fillStyle = 'rgba(248, 244, 196, 0.6)'; g.fillRect(at + 1.6, -r, 1.5, r * 2) }
    g.restore()
  }
  const mid = wide / 2
  pole(mid, 1, h - 2, Math.PI / 2); pole(w - mid, 1, h - 2, Math.PI / 2)
  pole(1, mid, w - 2, 0); pole(1, h - mid, w - 2, 0)
  // Black cord holds the corners.
  for (const [x, y] of [[mid, mid], [w - mid, mid], [mid, h - mid], [w - mid, h - mid]]) for (const turn of [0.785, -0.785]) { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#17140e'; g.fillRect(-wide * 0.56, -wide * 0.15, wide * 1.12, wide * 0.3); g.fillStyle = 'rgba(255, 255, 255, 0.14)'; g.fillRect(-wide * 0.5, -wide * 0.13, wide, 1); g.restore() }
}
