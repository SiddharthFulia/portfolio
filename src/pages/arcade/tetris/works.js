// The glassworks at night: a furnace on the left, shelves with what was made on
// the right, and in the middle the steel mould the pieces fall into. Every level
// burns with another flame, as salts do: calcium, sodium, copper, and so on.
//
//   layout(wide, high)          what the stage shows: on an upright phone Hold and
//                               Next stand in one column, else left and right
//   paintWorks(g, view, plan)   all that stands still, painted once per size
//   drawFire(ctx, plan, flame, time)          the fire in the mouth of the furnace
//   drawGauge(ctx, flame, fill, time)         molten glass in the trough: lines to the next level
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { C } from './glass.js'
import { COLS, ROWS } from './engine.js'

export const W = COLS * C, H = ROWS * C, FLOOR = H + 6
const POST = 13 // width of the steel left and right of the well

// The light, its bright core, and the same light as "r,g,b".
const FLAMES = [
  ['#ff8b3d', '#ffe2b8', '255,139,61'],   // calcium
  ['#ffc02e', '#fff2c2', '255,192,46'],   // sodium
  ['#3ddc8c', '#d5ffe6', '61,220,140'],   // copper
  ['#3bb2ff', '#d6efff', '59,178,255'],   // copper and chlorine
  ['#b78aff', '#ece0ff', '183,138,255'],  // potassium
  ['#ff5b78', '#ffd8df', '255,91,120'],   // strontium
]
export const flameOf = (level) => FLAMES[(level - 1) % FLAMES.length]

/* ── Where things are ────────────────────────────── */
export function layout(wide, high) {
  const upright = wide / high < 0.86
  const [x, y, w, h] = upright ? [-16, -27, 432, 664] : [-152, -27, 604, 664]
  // A cell is a whole number of pixels, or every edge in the well is soft.
  const sharp = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (wide * high)))
  const px = Math.max(6, Math.floor(Math.min(wide / w, high / h) * C * sharp)), k = px / C, vw = (wide * sharp) / k, vh = (high * sharp) / k
  const snap = (v) => Math.round(v * k) / k
  return {
    upright,
    box: [snap(x - (vw - w) / 2), snap(y - (vh - h) * (upright ? 0.35 : 0.5)), vw, vh],
    hold: upright ? { x: 324, y: 0, w: 84, h: 92, cell: 18 } : { x: -140, y: 0, w: 112, h: 112, cell: 22 },
    next: upright ? { x: 324, y: 104, w: 84, cell: 18, small: 15, first: 62, more: 48 } : { x: 328, y: 0, w: 112, cell: 22, small: 18, first: 72, more: 56 },
  }
}
export const nextHeight = (box, n) => (n ? 32 + box.first + Math.max(0, n - 1) * box.more + 6 : 0)

/* ── Paint ───────────────────────────────────────── */
const down = (g, y, h, ...colors) => { const l = g.createLinearGradient(0, y, 0, y + h); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l }
const across = (g, x, w, ...colors) => { const l = g.createLinearGradient(x, 0, x + w, 0); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l }
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const soft = (g, x, y, r, rgb, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${rgb},${a})`); l.addColorStop(0.45, `rgba(${rgb},${a * 0.34})`); l.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2) }
const STEEL = ['#2a2f39', '#7d8696', '#525a68', '#1b1f27']
const rivet = (g, x, y, r = 2.4) => {
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(x + 0.5, y + 0.9, r + 0.4, 0, 7); g.fill()
  const l = g.createRadialGradient(x - r * 0.4, y - r * 0.5, 0, x, y, r); l.addColorStop(0, '#d7dde8'); l.addColorStop(1, '#5b6372'); g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
}

function wall(g, view) {
  const { left, top, w } = view, any = seeded(31)
  g.fillStyle = down(g, top, FLOOR - top, '#14151c', '#1e1c24', '#241d22'); g.fillRect(left, top, w, FLOOR - top)
  for (let y = Math.floor(top / 17) * 17, r = 0; y < FLOOR; y += 17, r++) {
    for (let x = Math.floor(left / 40) * 40 - (Math.abs(Math.round(y / 17)) % 2) * 20; x < view.right; x += 40) {
      const t = any()
      g.fillStyle = t > 0.82 ? 'rgba(255,214,180,0.035)' : t < 0.2 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.012)'
      g.fillRect(x + 1, y + 1, 38, 15)
      g.fillStyle = 'rgba(255,255,255,0.028)'; g.fillRect(x + 1, y + 1, 38, 0.8)
    }
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(left, y, w, 1)
  }
}

export const MOUTH = { x: -236, y: 432, r: 62 } // the opening of the furnace
function furnace(g, view) {
  const { x, y, r } = MOUTH, l = x - 128, right = x + 128, top = 268
  if (right < view.left) return
  // The flue, then the dome with its iron bands.
  g.fillStyle = across(g, x - 34, 68, '#17181f', '#4a4d59', '#33353f', '#121319'); g.fillRect(x - 34, view.top, 68, top - view.top + 30)
  for (let yy = view.top + 24; yy < top; yy += 74) { g.fillStyle = down(g, yy, 9, '#6d7280', '#23262e'); g.fillRect(x - 38, yy, 76, 9); rivet(g, x - 30, yy + 4.5, 1.8); rivet(g, x + 30, yy + 4.5, 1.8) }
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.moveTo(l - 14, FLOOR); g.lineTo(l - 12, top + 74); g.quadraticCurveTo(x, top - 46, right + 12, top + 74); g.lineTo(right + 14, FLOOR); g.fill()
  const dome = () => { g.beginPath(); g.moveTo(l, FLOOR); g.lineTo(l, top + 70); g.quadraticCurveTo(x - 118, top, x, top - 6); g.quadraticCurveTo(x + 118, top, right, top + 70); g.lineTo(right, FLOOR); g.closePath() }
  dome(); g.fillStyle = across(g, l, 256, '#3a2a2a', '#6b4a40', '#4a3230', '#1e1719'); g.fill()
  g.save(); dome(); g.clip()
  const any = seeded(8)
  for (let yy = top - 10, k = 0; yy < FLOOR; yy += 15, k++) for (let xx = x - 140 - (k % 2) * 17; xx < right; xx += 34) { const t = any(); g.fillStyle = t > 0.7 ? 'rgba(255,190,150,0.07)' : t < 0.3 ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.05)'; g.fillRect(xx + 1, yy + 1, 32, 13); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(xx, yy, 34, 1.1); g.fillRect(xx, yy, 1.1, 15) }
  g.fillStyle = down(g, top - 10, 130, 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'); g.fillRect(l, top - 10, 400, 130)
  g.restore()
  for (const yy of [top + 78, FLOOR - 26]) { g.fillStyle = down(g, yy, 12, '#747b8a', '#3b404b', '#1c1f26'); g.fillRect(l - 3, yy, 262, 12); for (let xx = x - 116; xx < right; xx += 29) rivet(g, xx, yy + 6, 2) }
  // The arch: wedge-shaped stones around the opening, black inside until the fire is drawn.
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 13) * Math.PI, b = a + Math.PI / 13 - 0.025, out = r + 21
    g.beginPath(); g.arc(x, y, out, a, b); g.arc(x, y, r + 1, b, a, true); g.closePath()
    g.fillStyle = i % 2 ? '#8a6150' : '#755043'; g.fill()
    g.strokeStyle = 'rgba(255,205,170,0.18)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, out - 0.8, a, b); g.stroke()
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#7b5547' : '#6b493d'; g.fillRect(s < 0 ? x - r - 21 : x + r + 1, y + i * 21 + 0.8, 20, 19.6) }
  g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.lineTo(x + r, y + 84); g.lineTo(x - r, y + 84); g.closePath(); g.fillStyle = '#120605'; g.fill()
  g.fillStyle = down(g, y + 84, 12, '#8b93a3', '#30343d'); g.fillRect(x - r - 26, y + 84, r * 2 + 52, 11)
}

// Blowpipes lean against the wall beside the furnace, where a wide stage shows it.
function pipes(g, view) {
  const from = MOUTH.x - 128 - 26
  for (let i = 0; i < 4; i++) {
    const foot = from - i * 34, head = foot - 22 - (i % 2) * 12, up = FLOOR - 268 - ((i * 37) % 50)
    if (head < view.left - 40) return
    g.lineCap = 'round'
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 6; g.beginPath(); g.moveTo(foot + 7, FLOOR + 6); g.lineTo(head + 12, up + 8); g.stroke()
    for (const [color, wide, off] of [['#2c313b', 5, 0], ['#7e8797', 1.8, -0.9]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(foot + off, FLOOR + 5); g.lineTo(head + off, up); g.stroke() }
    const [light, deep] = TINTS[(i * 2 + 1) % TINTS.length], l = g.createRadialGradient(head - 4, up - 8, 1, head, up - 2, 15)
    l.addColorStop(0, light); l.addColorStop(1, deep); g.globalAlpha = 0.62; g.fillStyle = l; g.beginPath(); g.ellipse(head, up - 2, 11, 14, -0.1, 0, 7); g.fill(); g.globalAlpha = 1
    g.lineCap = 'butt'
  }
}

// What was made here: vases, bottles, floats and bowls, dim against the wall.
const TINTS = [['#7fd6e6', '#1d5c70'], ['#f0a35c', '#7c3d14'], ['#b993ea', '#472a78'], ['#8fd79a', '#235c38'], ['#e8798a', '#701f34'], ['#e9ca74', '#77571a'], ['#8aa8ee', '#233f86']]
const FORMS = [
  [26, 58, (g, w, h) => { g.moveTo(-5, -h); g.lineTo(5, -h); g.bezierCurveTo(3, -h * 0.7, w / 2, -h * 0.62, w / 2, -h * 0.32); g.quadraticCurveTo(w / 2, 0, 0, 0); g.quadraticCurveTo(-w / 2, 0, -w / 2, -h * 0.32); g.bezierCurveTo(-w / 2, -h * 0.62, -3, -h * 0.7, -5, -h) }],
  [19, 66, (g, w, h) => { g.moveTo(-3.4, -h); g.lineTo(3.4, -h); g.lineTo(3.4, -h * 0.66); g.quadraticCurveTo(w / 2, -h * 0.56, w / 2, -h * 0.42); g.lineTo(w / 2, 0); g.lineTo(-w / 2, 0); g.lineTo(-w / 2, -h * 0.42); g.quadraticCurveTo(-w / 2, -h * 0.56, -3.4, -h * 0.66) }],
  [38, 38, (g, w) => { g.moveTo(w / 2, -w / 2); g.arc(0, -w / 2, w / 2, 0, Math.PI * 2) }],
  [46, 24, (g, w, h) => { g.moveTo(-w / 2, -h); g.lineTo(w / 2, -h); g.quadraticCurveTo(w * 0.36, 0, 8, 0); g.lineTo(-8, 0); g.quadraticCurveTo(-w * 0.36, 0, -w / 2, -h) }],
  [30, 30, (g, w, h) => { g.roundRect(-w / 2, -h, w, h, 5) }],
]
function shelves(g, view, x0) {
  const x1 = view.right + 10, any = seeded(19)
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x0, 40, x1 - x0, FLOOR - 40)
  for (let y = 146, k = 0; y < FLOOR - 20; y += 113, k++) {
    soft(g, (x0 + Math.min(x1, x0 + 340)) / 2, y - 30, 190, '255,196,140', 0.13)
    for (let x = x0 + 24 + (k % 2) * 12; x < x1 - 8;) {
      const [w, h, form] = FORMS[Math.floor(any() * FORMS.length)], [light, deep] = TINTS[Math.floor(any() * TINTS.length)], s = 0.86 + any() * 0.32, m = x + (w * s) / 2
      g.save(); g.translate(m, y); g.scale(s, s)
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(7, -1, w * 0.56, 3.6, 0, 0, 7); g.fill()
      g.beginPath(); form(g, w, h); g.closePath()
      g.fillStyle = across(g, -w / 2, w, light, deep, deep, light); g.globalAlpha = 0.5; g.fill()
      g.save(); g.clip()
      g.globalAlpha = 0.5; g.fillStyle = down(g, -h, h, 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0.5)', light); g.fillRect(-w, -h - 4, w * 2, h + 8)
      g.globalAlpha = 0.55; g.fillStyle = 'rgba(255,238,214,0.9)'; g.beginPath(); g.ellipse(-w * 0.27, -h * 0.5, 1.5, h * 0.24, 0.06, 0, 7); g.fill()
      g.restore(); g.globalAlpha = 0.45; g.lineWidth = 1; g.strokeStyle = light; g.stroke()
      g.restore()
      x += w * s + 9 + any() * 15
    }
    g.fillStyle = down(g, y, 8, '#6a5244', '#33261f', '#17110f'); g.fillRect(x0, y, x1 - x0, 8)
    g.fillStyle = 'rgba(255,214,170,0.35)'; g.fillRect(x0, y, x1 - x0, 1)
    g.fillStyle = down(g, y + 8, 20, 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0)'); g.fillRect(x0, y + 8, x1 - x0, 20)
  }
  for (let x = x0; x < x1; x += 168) { g.fillStyle = across(g, x, 9, '#1c1f27', '#6d7584', '#2a2e38'); g.fillRect(x, view.top, 9, FLOOR - view.top) }
}

function cabinet(g, { x, y, w }, h) {
  g.fillStyle = 'rgba(0,0,0,0.45)'; box(g, x - 3, y + 5, w + 12, h + 6, 10); g.fill()
  g.fillStyle = down(g, y - 5, h + 10, '#8d96a6', '#4d5563', '#2a2f39'); box(g, x - 5, y - 5, w + 10, h + 10, 10); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 4, y - 4.4, w - 8, 1)
  g.fillStyle = down(g, y, h, '#10131a', '#0a0c11'); box(g, x, y, w, h, 6); g.fill()
  g.save(); box(g, x, y, w, h, 6); g.clip()
  g.fillStyle = down(g, y, 22, 'rgba(0,0,0,0.7)', 'rgba(0,0,0,0)'); g.fillRect(x, y, w, 22)
  g.restore()
}

export function paintWorks(g, view, plan, previews) {
  const { left, right, top, bottom, w } = view
  wall(g, view)
  soft(g, MOUTH.x + 40, 380, 460, '255,150,90', 0.1)
  if (!plan.upright) { pipes(g, view); furnace(g, view) }
  shelves(g, view, plan.upright ? 318 : 352)

  // The floor of the hall, coming towards us.
  g.fillStyle = down(g, FLOOR, Math.max(50, bottom - FLOOR), '#2b2528', '#17141a', '#0c0b10'); g.fillRect(left, FLOOR, w, bottom - FLOOR)
  g.fillStyle = 'rgba(255,210,170,0.2)'; g.fillRect(left, FLOOR, w, 1)
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.4
  for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * 74, FLOOR); g.lineTo(W / 2 + i * 74 * 3.4, FLOOR + 300); g.stroke() }
  for (let y = FLOOR + 20, s = 26; y < bottom; y += s, s *= 1.4) { g.beginPath(); g.moveTo(left, y); g.lineTo(right, y); g.stroke() }

  // Above the mould: the girder, and the chute the pieces come out of.
  if (top < -60) { g.fillStyle = down(g, top, -60 - top, 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.15)'); g.fillRect(left, top, w, -60 - top) }
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(left, -18, w, 12)
  g.fillStyle = down(g, -46, 30, '#6f7889', '#3a404c', '#20242c'); g.fillRect(left, -46, w, 30)
  g.fillStyle = down(g, -46, 5, '#a3adbd', '#59616f'); g.fillRect(left, -46, w, 5)
  g.fillStyle = '#2b303a'; g.fillRect(left, -21, w, 5)
  for (let x = Math.floor(left / 46) * 46; x < right; x += 46) rivet(g, x + 9, -31, 2.6)

  // The mould. Its back wall is dark glass, every second column a little lighter.
  g.fillStyle = 'rgba(0,0,0,0.5)'; box(g, -POST - 5, -8, W + POST * 2 + 18, H + 24, 6); g.fill()
  g.fillStyle = down(g, 0, H, '#0d121a', '#0a0d14', '#080a10'); g.fillRect(0, -16, W, H + 16)
  for (let c = 1; c < COLS; c += 2) { g.fillStyle = 'rgba(190,214,255,0.026)'; g.fillRect(c * C, 0, C, H) }
  g.fillStyle = 'rgba(190,214,255,0.055)'
  for (let c = 1; c < COLS; c++) g.fillRect(c * C - 0.5, 0, 1, H)
  for (let r = 1; r < ROWS; r++) g.fillRect(0, r * C - 0.5, W, r % 5 ? 0.7 : 1.2)
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip()
  for (const [x, wide, a] of [[40, 46, 0.03], [104, 16, 0.022], [250, 70, 0.018]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x + 210, 0); g.lineTo(x + 210 + wide, 0); g.lineTo(x + wide - 170, H); g.lineTo(x - 170, H); g.fill() }
  for (const [x, d] of [[0, 1], [W, -1]]) { const l = g.createLinearGradient(x, 0, x + d * 16, 0); l.addColorStop(0, 'rgba(0,0,0,0.5)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(Math.min(x, x + d * 16), 0, 16, H) }
  g.fillStyle = down(g, 0, 26, 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0)'); g.fillRect(0, 0, W, 26)
  g.restore()
  for (const x of [-POST, W]) {
    g.fillStyle = across(g, x, POST, ...(x < 0 ? STEEL : [...STEEL].reverse())); g.fillRect(x, -16, POST, H + 22)
    g.fillStyle = '#06070a'; g.fillRect(x + POST / 2 - 1.8, 4, 3.6, H) // the channel the melted rows run down
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x + POST / 2 + 1.8, 4, 0.7, H)
    for (let y = 16; y < H; y += 146) { g.fillStyle = down(g, y, 13, '#8f98a8', '#3a404b'); g.fillRect(x - 1.5, y, POST + 3, 13); rivet(g, x + POST / 2, y + 6.5, 2.3) }
  }
  g.fillStyle = down(g, -46, 34, '#99a3b4', '#565e6c', '#2b303a')
  g.beginPath(); g.moveTo(74, -46); g.lineTo(226, -46); g.lineTo(214, -10); g.lineTo(86, -10); g.fill()
  g.fillStyle = '#090b10'; g.beginPath(); g.moveTo(88, -16); g.lineTo(212, -16); g.lineTo(214, -10); g.lineTo(86, -10); g.fill()
  rivet(g, 92, -34); rivet(g, 208, -34)

  // The trough under it, with a glass tube to look into.
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.ellipse(W / 2, H + 34, 196, 9, 0, 0, 7); g.fill()
  g.fillStyle = down(g, H, 34, '#8e97a7', '#4b5361', '#1f232b'); g.beginPath(); g.moveTo(-POST - 8, H); g.lineTo(W + POST + 8, H); g.lineTo(W + POST - 2, H + 33); g.lineTo(-POST + 2, H + 33); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(-POST - 7, H + 0.4, W + POST * 2 + 14, 1)
  g.fillStyle = '#07080b'; box(g, GAUGE.x - 2.5, GAUGE.y - 2.5, GAUGE.w + 5, GAUGE.h + 5, 9); g.fill()
  rivet(g, -4, H + 15); rivet(g, W + 4, H + 15)

  cabinet(g, plan.hold, plan.hold.h)
  if (previews) cabinet(g, plan.next, nextHeight(plan.next, previews))
}

/* ── What burns and flows ────────────────────────── */
export const GAUGE = { x: 14, y: H + 9, w: W - 28, h: 13 }
export function drawGauge(ctx, [hot, core], fill, time, still) {
  const { x, y, w, h } = GAUGE
  ctx.save()
  box(ctx, x, y, w, h, 6.5); ctx.clip()
  ctx.fillStyle = 'rgba(120,140,170,0.13)'; ctx.fillRect(x, y, w, h)
  if (fill > 0.002) {
    const to = x + w * fill
    ctx.fillStyle = hot; ctx.fillRect(x, y, w * fill, h)
    ctx.fillStyle = core; ctx.globalAlpha = 0.75
    ctx.beginPath(); ctx.moveTo(x, y + h)
    for (let i = 0; i <= 24; i++) { const at = x + (w * fill * i) / 24; ctx.lineTo(at, y + h * 0.52 + (still ? 0 : Math.sin(at * 0.09 + time * 0.0034) * 1.7 + Math.sin(at * 0.21 - time * 0.005) * 0.9)) }
    ctx.lineTo(to, y + h); ctx.fill()
    ctx.globalAlpha = 1
    glow(ctx, to, y + h / 2, 16, core, 0.9)
  }
  ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(x + 5, y + 2, w - 10, 1.6)
  ctx.fillStyle = 'rgba(5,7,12,0.75)'
  for (let i = 1; i < 10; i++) ctx.fillRect(x + (w * i) / 10 - 0.7, y, 1.4, h)
  ctx.restore()
}

export function drawFire(ctx, [hot, core], time, still) {
  const { x, y, r } = MOUTH, t = still ? 0 : time / 1000
  ctx.save()
  ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.lineTo(x + r, y + 84); ctx.lineTo(x - r, y + 84); ctx.closePath(); ctx.clip()
  glow(ctx, x, y + 70, 120, hot, 0.95)
  ctx.globalCompositeOperation = 'lighter'
  const tongue = (at, wide, high, color, a, speed) => {
    const sway = Math.sin(t * speed + at * 3) * 7, up = high * (0.86 + 0.16 * Math.sin(t * speed * 1.7 + at * 5)), cx = x + at * r, foot = y + 86
    ctx.globalAlpha = a; ctx.fillStyle = color
    ctx.beginPath(); ctx.moveTo(cx - wide, foot); ctx.bezierCurveTo(cx - wide * 1.1, foot - up * 0.5, cx - wide * 0.2 + sway * 0.5, foot - up * 0.6, cx + sway, foot - up); ctx.bezierCurveTo(cx + wide * 0.4 + sway * 0.4, foot - up * 0.55, cx + wide * 1.1, foot - up * 0.45, cx + wide, foot); ctx.fill()
  }
  for (const [at, wide, high, speed] of [[-0.66, 24, 74, 3.1], [-0.2, 30, 112, 2.6], [0.3, 28, 98, 3.4], [0.72, 22, 66, 2.9]]) tongue(at, wide, high, hot, 0.5, speed)
  for (const [at, wide, high, speed] of [[-0.42, 15, 56, 3.8], [0.06, 18, 74, 3.2], [0.5, 14, 52, 4.1]]) tongue(at, wide, high, core, 0.5, speed)
  ctx.globalAlpha = 1
  glow(ctx, x, y + 92, 74, core, 0.8)
  ctx.restore()
}
