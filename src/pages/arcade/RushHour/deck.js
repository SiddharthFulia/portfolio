// The place of Rush Hour: the top deck of a car park after the rain, from
// straight above. One square is 100 units, the car park itself is 0 to 600.
//
//   layout(wide, high, row)       what is seen, and where the pay station stands
//   paintDeck(g, view, plan)      everything that never moves
//   paintBeam(g)                  the light of the headlamps on the wet ground, BEAM x 100 units
//   drawBoom(ctx, plan, up)       the bar at the way out: 0 closed, 1 open
import { glow, seeded } from '../../../components/arcade/canvasArt.js'

export const LOT = 600, KERB = 16, BEAM = 900
const slab = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

// `row` is the row of the way out. The booth stands where the lane leaves less
// room, the pay station on the other side; on a phone it stands under the lot.
export function layout(wide, high, row) {
  const upright = wide < high * 1.12
  if (upright) {
    const need = high < 480 ? 122 : 160, px = Math.min((wide - 8) / 6.74, (high - need - 22) / 6.32) / 100
    const w = wide / px, h = high / px, spare = high - need - 632 * px, top = Math.max(8, Math.min(72, spare * 0.62))
    const x = Math.min(-KERB - 2, -(w - 658) / 2), y = -KERB - top / px, under = LOT + KERB + 12, edge = 9 / px
    return { upright, row, box: [x, y, w, h], station: { x: x + edge, y: under, w: w - edge * 2, h: y + h - under - edge } }
  }
  // Beside it the station needs 250 px, however wide the car park could be.
  const low = high < 430, px = Math.min(high * (low ? 0.922 : 0.865) / 632, (wide - 276) / 728), top = low ? 14 : (high - 632 * px) * 0.62, w = wide / px, h = high / px, down = row < 3
  // The station is never wider than it is easy to read.
  const side = Math.min(330 / px, w - 632 - 96 - 24 / px), all = 632 + 78 + side, left = Math.max(10 / px, (w - all) * (low ? 0.3 : 0.4))
  const x = -KERB - left, y = -KERB - top / px, sx = LOT + KERB + 62, gap = low ? 4 : 10
  return { upright, row, down, box: [x, y, w, h], station: down ? { x: sx, y: row * 100 + 114, w: side, h: LOT - gap - row * 100 - 114 } : { x: sx, y: gap, w: side, h: row * 100 - 14 - gap } }
}
export const puddles = (plan) => [[128, 338, 78], [442, 118, 58], [386, 520, 84], ...(plan.upright ? [] : [[1010, plan.down ? 120 : 484, 74]])]

/* ── The city, far below and out of focus ──────────── */
const soft = (g, x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = a * 0.5; g.beginPath(); g.arc(x, y, r * 1.35, 0, 7); g.fill(); g.globalAlpha = 1; glow(g, x, y, r * 4, c, a * 0.42) }
function city(g, { left, top, right, bottom, w, h }) {
  const night = g.createLinearGradient(left, top, right, bottom)
  night.addColorStop(0, '#0c1633'); night.addColorStop(0.5, '#0a1024'); night.addColorStop(1, '#150e26')
  g.fillStyle = night; g.fillRect(left, top, w, h)
  const any = seeded(41)
  // Roofs with a few lit panes, all along the edge of the picture.
  for (let x = left - 60; x < right; x += 128) for (let y = top - 50; y < bottom; y += 112) {
    if (x > 60 && y > 60 && y < 480) continue
    const rw = 84 + any() * 34, rh = 72 + any() * 30, c = ['#1a2548', '#141d3c', '#221f44', '#18283f'][Math.floor(any() * 4)]
    g.globalAlpha = 0.85; g.fillStyle = c; slab(g, x, y, rw, rh, 7); g.fill(); g.globalAlpha = 0.4; g.fillStyle = '#050917'; slab(g, x + 12, y + 12, rw - 24, rh - 24, 6); g.fill(); g.globalAlpha = 1
    for (let i = 0; i < 5; i++) soft(g, x + 10 + any() * (rw - 20), y + (any() < 0.5 ? 6 : rh - 6), 1.8 + any() * 1.6, any() < 0.8 ? '#ffce85' : '#8fd4ff', 0.2 + any() * 0.35)
  }
  // Two avenues under the walls: lamps, white lights that come, red ones that go.
  const avenue = (x0, y0, dx, dy, far) => {
    g.save(); g.translate(x0, y0); g.rotate(Math.atan2(dy, dx))
    for (let d = -20; d < far; d += 26) { glow(g, d, 0, 62, '#e08a3a', 0.24); glow(g, d, 0, 34, '#ffb35c', 0.13) }
    for (let d = 14; d < far; d += 74) { soft(g, d, -25, 4.6, '#ffc27a', 0.72); soft(g, d + 37, 25, 4.6, '#ffc27a', 0.6) }
    for (let d = any() * 30; d < far; d += 34 + any() * 60) { const c = any() < 0.88 ? '#fff3dc' : '#8fd4ff'; soft(g, d, -10, 2.7, c, 0.72); soft(g, d, -4.4, 2.7, c, 0.72) }
    for (let d = any() * 30; d < far; d += 30 + any() * 56) { soft(g, d, 5.4, 2.7, '#ff4a3c', 0.78); soft(g, d, 11, 2.7, '#ff4a3c', 0.78) }
    g.restore()
  }
  avenue(left, -KERB - 34, 1, 0, w); avenue(-KERB - 38, top, 0, 1, h); avenue(left, LOT + KERB + 32, 1, 0, w)
  for (let i = 0; i < w / 60; i++) { const x = left + any() * w, y = any() < 0.7 ? top + any() * Math.max(10, -KERB - top) : bottom - any() * 40; soft(g, x, y, 5 + any() * 7, ['#ffb35c', '#ff7a55', '#7fd0ff', '#ff5f8c', '#79e0c4'][Math.floor(any() * 5)], 0.1 + any() * 0.18) }
}

/* ── The deck ──────────────────────────────────────── */
function asphalt(g, x, y, w, h, seed) {
  g.fillStyle = '#1b212b'; g.fillRect(x, y, w, h)
  const any = seeded(seed)
  for (let i = 0; i < 26; i++) { const r = 60 + any() * 130; glow(g, x + any() * w, y + any() * h, r, any() < 0.5 ? '#0a0e16' : '#2f3947', 0.42) }
  for (let i = 0; i < (w * h) / 46; i++) {
    const v = any(), s = 0.7 + any() * 1.7
    g.fillStyle = v < 0.5 ? 'rgba(4,7,13,0.36)' : v < 0.985 ? 'rgba(168,186,212,0.12)' : 'rgba(226,238,255,0.24)'
    g.fillRect(x + any() * w, y + any() * h, s, s)
  }
  // Cracks that were filled with tar.
  g.lineCap = 'round'
  for (let i = 0; i < 6; i++) { let cx = x + any() * w, cy = y + any() * h, a = any() * 6.3; g.strokeStyle = 'rgba(5,8,13,0.55)'; g.lineWidth = 1.4 + any() * 1.4; g.beginPath(); g.moveTo(cx, cy); for (let k = 0; k < 9; k++) { a += (any() - 0.5) * 1.1; cx += Math.cos(a) * 17; cy += Math.sin(a) * 17; g.lineTo(cx, cy) } g.stroke() }
  g.lineCap = 'butt'
}
function blob(g, x, y, r, seed, grow = 0) {
  const any = seeded(seed), n = 13, at = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, far = r * (0.74 + Math.sin(a * 2 + seed) * 0.16 + any() * 0.3) + grow; return [x + Math.cos(a) * far * 1.18, y + Math.sin(a) * far * 0.74] })
  g.beginPath()
  at.forEach((p, i) => { const q = at[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const o = at[n - 1]; g.moveTo((o[0] + p[0]) / 2, (o[1] + p[1]) / 2) } g.quadraticCurveTo(p[0], p[1], m[0], m[1]) })
  g.closePath()
}
// Water: the night sky in it, and the lamps, drawn long and broken by the wind.
function puddle(g, x, y, r, seed) {
  for (const [grow, k] of [[15, 0.18], [9, 0.26], [4, 0.36]]) { g.fillStyle = `rgba(5,8,14,${k})`; blob(g, x, y, r, seed, grow); g.fill() }
  g.save(); blob(g, x, y, r, seed); g.clip()
  const sky = g.createLinearGradient(x - r, y - r * 0.7, x + r * 0.8, y + r * 0.7)
  sky.addColorStop(0, '#41658f'); sky.addColorStop(0.4, '#203757'); sky.addColorStop(1, '#0b1426')
  g.fillStyle = sky; g.fillRect(x - r * 1.6, y - r * 1.2, r * 3.2, r * 2.4)
  const any = seeded(seed + 5), lamp = (cx, cy, wide, high, c, a) => {
    glow(g, cx, cy, high * 0.9, c, a * 0.8)
    const turn = any() * 6, sway = 0.2 + any() * 0.12
    for (let v = -high / 2, i = 0; v < high / 2; v += 3.6, i++) { const near = 1 - Math.abs(v * 2) / high, half = wide * (0.3 + near * 0.7) * (0.8 + any() * 0.35); g.globalAlpha = a * (0.3 + near * 0.7); g.fillStyle = c; g.beginPath(); g.ellipse(cx + Math.sin(turn + v * sway) * wide * 0.7, cy + v, half, 1.7, Math.sin(turn + v * sway) * 0.12, 0, 7); g.fill() }
    g.globalAlpha = 1
  }
  const dx = (any() - 0.5) * r * 0.7, dy = (any() - 0.5) * r * 0.2
  lamp(x + dx - r * 0.3, y + dy - r * 0.08, r * 0.11, r * 0.8, '#ffdca0', 0.9)
  lamp(x + dx + r * 0.38, y + dy + r * 0.12, r * 0.05, r * 0.5, any() < 0.5 ? '#ff8a5c' : '#8fd4ff', 0.6)
  lamp(x - dx + r * 0.1, y + r * 0.3, r * 0.035, r * 0.3, '#ffb35c', 0.5)
  g.lineWidth = 0.9; for (let k = 0; k < 9; k++) { const py = y - r * 0.6 + any() * r * 1.2, px = x - r + any() * r * 1.5, far = 10 + any() * 26; g.strokeStyle = `rgba(200,224,250,${0.08 + any() * 0.14})`; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + far / 2, py - 2.2, px + far, py); g.stroke() }
  g.restore()
  const rim = g.createLinearGradient(x - r, y - r * 0.7, x + r, y + r * 0.7); rim.addColorStop(0, 'rgba(4,6,12,0.7)'); rim.addColorStop(0.5, 'rgba(140,170,206,0.08)'); rim.addColorStop(1, 'rgba(206,228,252,0.55)')
  g.strokeStyle = rim; g.lineWidth = 1.3; blob(g, x, y, r, seed); g.stroke()
}
// Road paint, worn by tyres.
function worn(g, paint, x, y, w, h, seed, many = 60) {
  const c = document.createElement('canvas'), k = 2; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
  const p = c.getContext('2d'); p.scale(k, k); paint(p)
  p.globalCompositeOperation = 'destination-out'
  const any = seeded(seed)
  for (let i = 0; i < many; i++) { p.globalAlpha = 0.3 + any() * 0.6; p.beginPath(); p.ellipse(any() * w, any() * h, 0.6 + any() * 2.6, 0.5 + any() * 1.3, any() * 3, 0, 7); p.fill() }
  g.drawImage(c, x, y, w, h)
}
function chevron(p, x, y, s) { p.beginPath(); p.moveTo(x, y - s); p.lineTo(x + s * 0.42, y - s); p.lineTo(x + s * 1.1, y); p.lineTo(x + s * 0.42, y + s); p.lineTo(x, y + s); p.lineTo(x + s * 0.68, y); p.closePath(); p.fill() }

// A low wall of concrete, wet on top.
function wall(g, x, y, w, h) {
  g.fillStyle = '#5d6878'; g.fillRect(x, y, w, h)
  const flat = w > h, any = seeded(Math.round(x + y * 3 + w)), lit = flat ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0)
  lit.addColorStop(0, 'rgba(236,244,255,0.62)'); lit.addColorStop(0.2, 'rgba(236,244,255,0.1)'); lit.addColorStop(0.8, 'rgba(6,10,20,0.12)'); lit.addColorStop(1, 'rgba(6,10,20,0.62)')
  g.fillStyle = lit; g.fillRect(x, y, w, h)
  for (let i = 0; i < (w * h) / 26; i++) { g.fillStyle = any() < 0.5 ? 'rgba(8,12,22,0.2)' : 'rgba(240,248,255,0.16)'; g.fillRect(x + any() * w, y + any() * h, 0.8 + any() * 1.6, 0.8 + any()) }
  g.fillStyle = 'rgba(6,10,20,0.6)'
  if (flat) for (let k = 150; k < w; k += 150) g.fillRect(x + k, y, 1.4, h); else for (let k = 150; k < h; k += 150) g.fillRect(x, y + k, w, 1.4)
}
const hazard = (g, x, y, w, h) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#f2b632'; g.fillRect(x, y, w, h); g.fillStyle = '#15171c'; for (let k = -h; k < w + h; k += 14) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + 7, y + h); g.lineTo(x + k + 7 + h, y); g.lineTo(x + k + h, y); g.fill() } g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y, w, 1.6); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, y + h - 2, w, 2); g.restore() }

/* ── The booth, and the island it stands on ────────── */
function booth(g, plan) {
  const lane = plan.row * 100, y0 = plan.down ? lane - 164 : lane + 112, by = plan.down ? lane - 148 : lane + 132, bx = 664, bw = 148, bh = 116
  // The island
  g.fillStyle = 'rgba(2,4,10,0.5)'; slab(g, 624, y0 + 6, 226, 156, 22); g.fill()
  g.fillStyle = '#6a7482'; slab(g, 618, y0, 226, 152, 20); g.fill(); g.fillStyle = '#48515e'; slab(g, 625, y0 + 7, 212, 138, 15); g.fill()
  const any = seeded(8); for (let i = 0; i < 420; i++) { g.fillStyle = any() < 0.5 ? 'rgba(8,12,22,0.25)' : 'rgba(230,240,255,0.14)'; g.fillRect(627 + any() * 208, y0 + 9 + any() * 134, 1 + any() * 1.6, 1 + any()) }
  // Light out of its windows, on all sides
  glow(g, bx + bw / 2, by + bh / 2, 172, '#ffc46a', 0.75)
  g.save(); g.globalCompositeOperation = 'lighter'
  const to = plan.down ? 1 : -1, wy = plan.down ? by + bh : by, warm = g.createLinearGradient(0, wy, 0, wy + to * 118); warm.addColorStop(0, 'rgba(255,190,96,0.5)'); warm.addColorStop(1, 'rgba(255,190,96,0)')
  g.fillStyle = warm; for (const [a, b] of [[14, 66], [80, 134]]) for (const e of [0, 5, 10, 15]) { g.globalAlpha = 0.3; g.beginPath(); g.moveTo(bx + a + e * 0.5, wy); g.lineTo(bx + b - e * 0.5, wy); g.lineTo(bx + b + 26 - e * 1.8, wy + to * 118); g.lineTo(bx + a - 26 + e * 1.8, wy + to * 118); g.fill() }
  g.globalAlpha = 1
  g.restore()
  // Two bollards
  for (const x of [638, 826]) { const y = plan.down ? lane - 26 : lane + 126; g.fillStyle = 'rgba(2,4,10,0.5)'; g.beginPath(); g.arc(x + 4, y + 6, 8, 0, 7); g.fill(); g.fillStyle = '#f2b632'; g.beginPath(); g.arc(x, y, 7.6, 0, 7); g.fill(); g.fillStyle = '#15171c'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#f7d98c'; g.beginPath(); g.arc(x - 0.6, y - 0.8, 3, 0, 7); g.fill() }
  // The roof
  for (const [d, a] of [[17, 0.16], [11, 0.22], [5, 0.3]]) { g.fillStyle = `rgba(1,3,8,${a})`; slab(g, bx + d * 0.5, by + d, bw, bh, 9); g.fill() }
  const roof = g.createLinearGradient(bx, by, bx + bw, by + bh); roof.addColorStop(0, '#3d72c4'); roof.addColorStop(0.5, '#23509a'); roof.addColorStop(1, '#17366d')
  g.fillStyle = '#8fa3bd'; slab(g, bx, by, bw, bh, 9); g.fill(); g.fillStyle = roof; slab(g, bx + 5, by + 5, bw - 10, bh - 10, 5); g.fill()
  g.save(); g.clip()
  for (let x = bx + 5; x < bx + bw; x += 17.2) { g.fillStyle = 'rgba(3,8,22,0.34)'; g.fillRect(x, by, 1.4, bh); g.fillStyle = 'rgba(214,232,255,0.2)'; g.fillRect(x + 1.4, by, 1.2, bh) }
  g.fillStyle = 'rgba(2,6,18,0.36)'; g.fillRect(bx, by + 5, bw, 5); g.fillRect(bx + 5, by, 4, bh)
  for (let i = 0; i < 60; i++) { const x = bx + any() * bw, y = by + any() * bh, r = 0.6 + any() * 1.5; g.fillStyle = `rgba(232,242,255,${0.25 + any() * 0.4})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  g.restore()
  g.fillStyle = 'rgba(2,6,18,0.4)'; g.font = '800 74px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', bx + 45, by + bh / 2 + 7); g.fillStyle = '#f4f8ff'; g.fillText('P', bx + 43, by + bh / 2 + 4)
  // Cooler with its fan, and a pane that is lit from below
  g.fillStyle = 'rgba(2,6,18,0.45)'; slab(g, bx + 88, by + 24, 42, 38, 4); g.fill(); g.fillStyle = '#c6d0dc'; slab(g, bx + 84, by + 18, 42, 38, 4); g.fill(); g.fillStyle = '#28313d'; g.beginPath(); g.arc(bx + 105, by + 37, 14, 0, 7); g.fill(); g.strokeStyle = '#8d99a8'; g.lineWidth = 1.4; for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(bx + 105, by + 37); g.lineTo(bx + 105 + Math.cos(a * 1.05) * 13, by + 37 + Math.sin(a * 1.05) * 13); g.stroke() } g.beginPath(); g.arc(bx + 105, by + 37, 8, 0, 7); g.stroke()
  glow(g, bx + 106, by + 84, 40, '#ffd48a', 0.6); g.fillStyle = '#ffe2a6'; slab(g, bx + 86, by + 72, 40, 24, 3); g.fill(); g.strokeStyle = '#51617a'; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(bx + 106, by + 72); g.lineTo(bx + 106, by + 96); g.stroke()
}
function mast(g, x, y, color) {
  glow(g, x, y, 130, color, 0.5); glow(g, x, y, 46, '#fff6e0', 0.85)
  g.fillStyle = 'rgba(2,4,10,0.6)'; g.beginPath(); g.arc(x + 5, y + 8, 11, 0, 7); g.fill()
  g.fillStyle = '#39434f'; g.beginPath(); g.arc(x, y, 11.5, 0, 7); g.fill(); g.strokeStyle = '#aebccb'; g.lineWidth = 1.6; g.stroke()
  g.fillStyle = '#fff3d0'; g.beginPath(); g.arc(x, y, 6.6, 0, 7); g.fill()
}

export function paintDeck(g, view, plan) {
  const { left, top, right, bottom, w } = view, { row, upright, down } = plan, lane = row * 100, K = KERB
  city(g, view)
  // The slab over the city: its shade first.
  const x1 = right + 20, y1 = upright ? bottom + 20 : LOT + K
  for (const [d, a] of [[34, 0.16], [22, 0.22], [10, 0.34]]) { g.fillStyle = `rgba(1,2,8,${a})`; g.fillRect(-K - d * 0.4, -K - d * 0.4, x1 + K + d, y1 + K + d) }
  g.save(); g.beginPath(); g.rect(-K, -K, x1 + K, y1 + K); g.clip()
  asphalt(g, -K, -K, x1 + K, y1 + K, 17)
  // The lamps on the wet ground
  g.save(); g.globalCompositeOperation = 'lighter'
  glow(g, 40, 40, 620, '#c98f4a', 0.34); glow(g, 20, 20, 300, '#ffc67c', 0.26); glow(g, 470, 660, 420, '#3a62a8', 0.3)
  if (!upright) { glow(g, 1010, down ? 20 : 580, 420, '#c98f4a', 0.3); glow(g, 860, 330, 360, '#3a62a8', 0.24) }
  g.restore()
  puddles(plan).forEach(([x, y, r], i) => puddle(g, x, y, r, 61 + i * 7))

  // Every square is marked by a cross of worn paint.
  for (let r = 0; r <= 6; r++) for (let c = 0; c <= 6; c++) {
    if (r === 0 || c === 0 || r === 6 || c === 6) continue
    worn(g, (p) => { p.fillStyle = 'rgba(232,240,250,0.74)'; p.fillRect(0, 12.2, 28, 3.6); p.fillRect(12.2, 0, 3.6, 28) }, c * 100 - 14, r * 100 - 14, 28, 28, r * 7 + c, 26)
  }
  for (let k = 1; k < 6; k++) for (const [x, y, ww, hh] of [[k * 100 - 1.8, 0, 3.6, 16], [k * 100 - 1.8, 584, 3.6, 16], [0, k * 100 - 1.8, 16, 3.6], [584, k * 100 - 1.8, 16, 3.6]]) { if (x === 584 && (k === row || k === row + 1)) continue; g.fillStyle = 'rgba(232,240,250,0.5)'; g.fillRect(x, y, ww, hh) }

  // The lane out
  if (upright) worn(g, (p) => { p.fillStyle = 'rgba(255,205,84,0.95)'; chevron(p, 2, 30, 24) }, 640, lane + 20, 34, 60, 5, 34)
  else {
    for (const y of [lane - 3, lane + 99]) worn(g, (p) => { p.fillStyle = 'rgba(232,240,250,0.7)'; p.fillRect(0, 0, 640, 4) }, 640, y, 640, 4, y, 90)
    worn(g, (p) => { p.fillStyle = 'rgba(255,205,84,0.92)'; p.font = '800 58px Poppins, sans-serif'; p.textBaseline = 'middle'; p.textAlign = 'left'; p.fillText('OUT', 0, 33); chevron(p, 138, 30, 26); chevron(p, 176, 30, 26); if (w > 1090) chevron(p, 214, 30, 26) }, 662, lane + 20, 250, 60, 5, 260)
  }

  // Inner shade of the walls, then the walls with the gap in the right one.
  for (const [d, a] of [[16, 0.2], [9, 0.26], [4, 0.36]]) { g.fillStyle = `rgba(2,4,10,${a})`; g.fillRect(0, 0, upright ? LOT : LOT, d); g.fillRect(0, 0, d * 0.7, LOT); g.fillRect(LOT + K, 0, d * 0.7, lane - 6); g.fillRect(LOT + K, lane + 106, d * 0.7, LOT - lane - 106) }
  g.restore()
  wall(g, -K, -K, x1 + K, K); if (!upright) wall(g, -K, LOT, x1 + K, K); else wall(g, -K, LOT, LOT + K * 2, K)
  wall(g, -K, -K, K, LOT + K * 2)
  wall(g, LOT, -K, K, lane + K - 6); wall(g, LOT, lane + 106, K, LOT - lane - 106 + K)
  hazard(g, LOT, lane - 26, K, 22); hazard(g, LOT, lane + 104, K, 22)
  // A handrail along the edge of the roof.
  g.strokeStyle = 'rgba(3,6,14,0.55)'; g.lineWidth = 3; const rail = (o) => { g.beginPath(); g.moveTo(x1, -K + 4 + o); g.lineTo(-K + 4 + o, -K + 4 + o); g.lineTo(-K + 4 + o, upright ? LOT + K - 4 : LOT + K - 4 + o); if (!upright) g.lineTo(x1, LOT + K - 4 + o); g.stroke() }
  rail(2.2); g.strokeStyle = '#b6c4d6'; g.lineWidth = 1.8; rail(0)

  if (!upright) booth(g, plan)
  if (upright && top > -46) { /* no room for a mast */ } else mast(g, -K + 8, -K + 8, '#ffc67c')
  if (!upright && right > 1040) mast(g, Math.min(right - 60, 1016), down ? -K + 8 : LOT + 8, '#ffc67c')

  const dusk = g.createRadialGradient(300, 300, 330, 300, 300, Math.max(w, bottom - top) * 0.86)
  dusk.addColorStop(0, 'rgba(3,5,14,0)'); dusk.addColorStop(1, 'rgba(3,5,14,0.6)'); g.fillStyle = dusk; g.fillRect(left, top, w, bottom - top)
}

/* ── The headlamps ─────────────────────────────────── */
export function paintBeam(g) {
  const any = seeded(23), far = g.createLinearGradient(0, 0, BEAM, 0)
  for (const [at, k] of [[0, 1], [0.05, 0.92], [0.2, 0.6], [0.45, 0.34], [0.75, 0.14], [1, 0]]) far.addColorStop(at, `rgba(255,236,190,${k})`)
  g.save(); g.fillStyle = far
  for (const y of [26, 74]) for (let i = 0; i < 12; i++) { const k = i / 11; g.globalAlpha = 0.05 + (1 - k) * 0.035; g.beginPath(); g.moveTo(-4, y - 2 - k * 9); g.lineTo(BEAM, y - 4 - k * 110); g.lineTo(BEAM, y + 4 + k * 110); g.lineTo(-4, y + 2 + k * 9); g.fill() }
  g.globalAlpha = 1
  // The wet ground glitters in it.
  for (let i = 0; i < 1500; i++) { const x = any() ** 1.2 * BEAM, y = 50 + (any() - 0.5) * Math.min(90, 60 + x * 0.16), a = (1 - x / BEAM) * (0.1 + any() * 0.42); g.fillStyle = `rgba(255,248,224,${a})`; g.fillRect(x, y, 0.8 + any() * 4, 0.6 + any() * 0.7) }
  g.globalCompositeOperation = 'destination-in'
  const edge = g.createLinearGradient(0, 0, 0, 100); edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(0.16, '#000'); edge.addColorStop(0.84, '#000'); edge.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = edge; g.fillRect(-4, 0, BEAM + 4, 100)
  g.restore()
}

/* ── The bar at the way out ────────────────────────── */
export function drawBoom(ctx, plan, up) {
  const { row, upright, down } = plan, lane = row * 100, x = upright ? 630 : 632, way = upright || down ? 1 : -1, foot = way > 0 ? lane - 7 : lane + 107
  const a = up * 1.36, long = 118 * Math.cos(a), high = Math.sin(a), wide = 7 + high * 3
  ctx.save(); ctx.translate(x, foot); ctx.scale(1, way)
  // Its shade slides away as it goes up.
  ctx.fillStyle = `rgba(1,3,8,${0.5 - high * 0.24})`; ctx.beginPath(); ctx.roundRect(-wide / 2 + 4 + high * 16, way * 6 + high * way * 14, wide, long, 3); ctx.fill()
  ctx.beginPath(); ctx.roundRect(-wide / 2, 0, wide, long + 2, 3); ctx.fillStyle = '#f7f9fc'; ctx.fill()
  ctx.save(); ctx.clip(); ctx.fillStyle = '#e0263f'; for (let k = 0; k < 4; k++) ctx.fillRect(-6, (16 + k * 29) * Math.cos(a), 14, 14.5 * Math.cos(a))
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-wide / 2, 0, 1.6, long + 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(wide / 2 - 2, 0, 2, long + 2)
  ctx.restore()
  if (high > 0.2) { ctx.fillStyle = '#f7f9fc'; ctx.beginPath(); ctx.arc(0, long + 1, wide / 2 + 0.6, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(10,16,28,0.5)'; ctx.lineWidth = 1; ctx.stroke() }
  // Motor box with the signal: a red bar, or a green arrow.
  ctx.fillStyle = 'rgba(1,3,8,0.5)'; ctx.beginPath(); ctx.roundRect(-11, -24 + way * 5, 30, 30, 5); ctx.fill()
  ctx.fillStyle = '#ecb23a'; ctx.beginPath(); ctx.roundRect(-15, -27, 30, 30, 5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-12, way > 0 ? -26 : 0.6, 24, 1.8)
  ctx.fillStyle = '#10151d'; ctx.beginPath(); ctx.arc(0, -12, 11, 0, 7); ctx.fill()
  const open = up > 0.5, light = open ? '#4be08a' : '#ff4a4f'
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -12, open ? 62 : 48, light, 0.62); ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = light; ctx.scale(1, way)
  if (open) { ctx.beginPath(); ctx.moveTo(6.4, way * -12); ctx.lineTo(-3.6, way * -12 - 6.2); ctx.lineTo(-3.6, way * -12 + 6.2); ctx.fill() } else ctx.fillRect(-6.4, way * -12 - 2.1, 12.8, 4.2)
  ctx.restore()
}
