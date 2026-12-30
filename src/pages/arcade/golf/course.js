// Nine lanes of felt between beams of oak, on a promenade by the sea, seen from
// straight above. A round is one day: hole 1 lies in the morning sun, hole 9
// under lanterns. Everything here stands still and is painted once per hole.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { H, HOLES, W } from './rules.js'

const TAU = Math.PI * 2
export const IN = [40, 40, W - 80, H - 80] // the felt, from beam to beam

// Where the shadows fall (long in the morning and in the evening), what colour
// the light has, and what the lane stands on.
export const DAY = [
  { ground: 'garden', shade: [-10, 6],  tint: ['#ffcf8f', 0.36], sun: [560, 60, '#ffd98f', 0.34], felt: 'stripes' },
  { ground: 'garden', shade: [-7, 6],   tint: ['#ffe9c2', 0.24], sun: [470, 40, '#ffe9b0', 0.26], felt: 'checker' },
  { ground: 'beach',  shade: [-4, 6],   tint: ['#fff6e2', 0.12], sun: [380, 30, '#fff3cf', 0.24], felt: 'waves' },
  { ground: 'garden', shade: [-1.5, 5], tint: ['#ffffff', 0],    sun: [330, 40, '#fffbe6', 0.24], felt: 'diagonal' },
  { ground: 'beach',  shade: [2.5, 5],  tint: ['#dff1ff', 0.22], sun: [240, 40, '#f4fbff', 0.22], felt: 'stripes' },
  { ground: 'pier',   shade: [5, 6],    tint: ['#fff0cf', 0.2],  sun: [180, 40, '#fff0c4', 0.24], felt: 'checker' },
  { ground: 'pier',   shade: [8, 6],    tint: ['#ffd590', 0.36], sun: [90, 60, '#ffd27a', 0.32], felt: 'rings' },
  { ground: 'beach',  shade: [12, 6],   tint: ['#ff9f6b', 0.5],  sun: [50, 90, '#ff9a55', 0.42], felt: 'diagonal' },
  { ground: 'pier',   shade: [5, 5],    tint: ['#4d5aa8', 0.74], sun: null, lanterns: true, felt: 'rings' },
]
const FELT = { garden: ['#4fb564', '#36994f'], beach: ['#3cb287', '#25936f'], pier: ['#46ad5a', '#2c8f4b'] }
export const LANTERNS = [[34, 34], [W / 2, 30], [W - 34, 34], [34, H - 34], [W / 2, H - 30], [W - 34, H - 34]]

const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
const across = (g, x0, y0, x1, y1, stops) => { const s = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }

// What stands up throws a shadow as long as it is high: one shape from all the
// places between its foot and the end of the shadow, so that it has one tone.
const cast = (g, shape, [sx, sy], high = 1, tone = 'rgba(6,28,30,0.36)') => {
  const n = Math.max(3, Math.ceil(Math.hypot(sx, sy) * high / 1.5))
  g.fillStyle = tone; g.beginPath()
  for (let i = 0; i <= n; i++) shape((sx * high * i) / n, (sy * high * i) / n)
  g.fill()
}

/* ── Oak ─────────────────────────────────────────────────────── */
// A beam from a to b. `wide` is its width, `off` moves it sideways.
function beam(g, x1, y1, x2, y2, wide, seed) {
  const far = Math.hypot(x2 - x1, y2 - y1), next = seeded(seed + 3)
  g.save(); g.translate(x1, y1); g.rotate(Math.atan2(y2 - y1, x2 - x1))
  g.fillStyle = across(g, 0, -wide / 2, 0, wide / 2, [[0, '#e3b272'], [0.18, '#cf9854'], [0.8, '#b57b3c'], [1, '#7c4d20']])
  g.beginPath(); g.roundRect(-wide / 2, -wide / 2, far + wide, wide, Math.min(2.4, wide / 3)); g.fill(); g.clip()
  for (let i = 0; i < wide * 1.5; i++) {
    const y = (next() - 0.5) * wide, bend = (next() - 0.5) * 2
    g.strokeStyle = next() > 0.4 ? 'rgba(94,54,18,0.42)' : 'rgba(255,226,170,0.35)'; g.lineWidth = 0.3 + next() * 0.6
    g.beginPath(); g.moveTo(-wide, y); g.bezierCurveTo(far * 0.3, y + bend, far * 0.6, y - bend, far + wide, y + bend * 0.4); g.stroke()
  }
  for (let x = 90 + next() * 40; x < far - 40; x += 120 + next() * 50) { // joints
    g.fillStyle = 'rgba(60,32,10,0.65)'; g.fillRect(x, -wide / 2, 0.9, wide); g.fillStyle = 'rgba(255,232,186,0.4)'; g.fillRect(x + 0.9, -wide / 2, 0.7, wide)
  }
  g.restore()
}
const brass = (g, x, y, r = 1.7) => {
  g.fillStyle = 'rgba(40,20,4,0.5)'; disc(g, x + 0.4, y + 0.7, r); g.fill()
  g.fillStyle = '#f2cf7a'; disc(g, x, y, r); g.fill(); g.fillStyle = '#8c6320'; g.fillRect(x - r * 0.75, y - 0.25, r * 1.5, 0.5)
}

// The beams in the middle are planks on edge; the frame lies outside of the
// line that the ball bounces off, so that it rests against the wood.
const inner = (hole) => hole.walls.slice(4)
const rectAt = (g, x, y, w, h) => { g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath() }
function frameShade(g, shade) {
  const [x, y, w, h] = IN
  cast(g, (dx, dy) => { rectAt(g, x - 12 + dx, y - 12 + dy, w + 24, 12); rectAt(g, x - 12 + dx, y + h + dy, w + 24, 12); rectAt(g, x - 12 + dx, y - 12 + dy, 12, h + 24); rectAt(g, x + w + dx, y - 12 + dy, 12, h + 24) }, shade, 1.1)
}
function frame(g) {
  const [x, y, w, h] = IN
  beam(g, x - 6, y - 6, x + w + 6, y - 6, 12, 1); beam(g, x - 6, y + h + 6, x + w + 6, y + h + 6, 12, 2)
  beam(g, x - 6, y - 1, x - 6, y + h + 1, 12, 3); beam(g, x + w + 6, y - 1, x + w + 6, y + h + 1, 12, 4)
  // the light catches the upper edge of the wood
  g.strokeStyle = 'rgba(255,238,204,0.5)'; g.lineWidth = 0.8; g.strokeRect(x - 11.4, y - 11.4, w + 22.8, h + 22.8)
  g.strokeStyle = 'rgba(50,26,8,0.6)'; g.lineWidth = 1; g.strokeRect(x - 0.4, y - 0.4, w + 0.8, h + 0.8)
  for (const [cx, cy, sx, sy] of [[x - 6, y - 6, 1, 1], [x + w + 6, y - 6, -1, 1], [x - 6, y + h + 6, 1, -1], [x + w + 6, y + h + 6, -1, -1]]) {
    // brackets of brass
    g.fillStyle = across(g, cx - 6, cy - 6, cx + 8, cy + 8, [[0, '#ffe7a6'], [0.5, '#d3a245'], [1, '#8f6420']])
    g.beginPath(); g.moveTo(cx - 5 * sx, cy - 5 * sy); g.lineTo(cx + 17 * sx, cy - 5 * sy); g.lineTo(cx + 17 * sx, cy + 1 * sy); g.lineTo(cx + 2 * sx, cy + 2 * sy); g.lineTo(cx + 1 * sx, cy + 17 * sy); g.lineTo(cx - 5 * sx, cy + 17 * sy); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(80,50,8,0.6)'; g.lineWidth = 0.6; g.stroke()
    for (const [ox, oy] of [[-1.5, -1.5], [12, -2], [-2, 12]]) brass(g, cx + ox * sx, cy + oy * sy, 1.5)
  }
}

/* ── Felt, sand, water, stone ────────────────────────────────── */
function felt(g, hole, day, cup) {
  const [x, y, w, h] = IN, [light, deep] = FELT[day.ground], next = seeded(hole.par * 91 + hole.start[1])
  g.fillStyle = across(g, x, y, x + w * 0.3, y + h, [[0, light], [1, deep]]); g.fillRect(x, y, w, h)
  // brushed one way and the other: only the light on it differs
  const a = 'rgba(240,255,200,0.1)', b = 'rgba(0,40,24,0.09)'
  if (day.felt === 'stripes') for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(x + i * 40, y, 40, h) }
  if (day.felt === 'checker') for (let i = 0; i < 14; i++) for (let k = 0; k < 9; k++) { g.fillStyle = (i + k) % 2 ? a : b; g.fillRect(x + i * 40, y + k * 40, 40, 40) }
  if (day.felt === 'diagonal') for (let i = -9; i < 15; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(x + i * 42, y); g.lineTo(x + (i + 1) * 42, y); g.lineTo(x + (i + 1) * 42 + h * 0.8, y + h); g.lineTo(x + i * 42 + h * 0.8, y + h); g.fill() }
  if (day.felt === 'rings') for (let i = 17; i >= 0; i--) { g.fillStyle = i % 2 ? '#ffffff' : deep; g.globalAlpha = i % 2 ? 0.055 : 0.24; disc(g, cup[0], cup[1], 34 + i * 34); g.fill() }
  if (day.felt === 'waves') for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? a : b; g.beginPath(); g.moveTo(x, y + k * 36); for (let i = 0; i <= w; i += 10) g.lineTo(x + i, y + k * 36 + Math.sin(i / 34) * 9); for (let i = w; i >= 0; i -= 10) g.lineTo(x + i, y + (k + 1) * 36 + Math.sin(i / 34) * 9); g.fill() }
  g.globalAlpha = 1
  for (let i = 0; i < 5200; i++) { // the fibres
    const px = x + next() * w, py = y + next() * h, l = 1.4 + next() * 2
    g.strokeStyle = i % 2 ? 'rgba(214,255,190,0.16)' : 'rgba(0,44,22,0.17)'; g.lineWidth = 0.55
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + (next() - 0.4) * l, py - l); g.stroke()
  }
  // shorter round the cup
  g.fillStyle = 'rgba(226,255,190,0.13)'; disc(g, cup[0], cup[1], 40); g.fill()
  g.strokeStyle = 'rgba(0,50,24,0.16)'; g.lineWidth = 1.2; disc(g, cup[0], cup[1], 40); g.stroke()
}

function mat(g, [x, y]) {
  g.fillStyle = 'rgba(0,30,20,0.35)'; g.beginPath(); g.roundRect(x - 16, y - 21, 34, 44, 4); g.fill()
  g.fillStyle = '#1f2a2c'; g.beginPath(); g.roundRect(x - 17, y - 22, 34, 44, 4); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 0.7
  for (let i = -18; i <= 18; i += 3) { g.beginPath(); g.moveTo(x - 14, y + i); g.lineTo(x + 14, y + i); g.stroke() }
  g.strokeStyle = '#f6efe0'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x - 14, y - 19, 28, 38, 3); g.stroke()
}

function bunker(g, { x, y, r }, [sx, sy], n) {
  const next = seeded(n * 71 + 5), far = Math.hypot(sx, sy) || 1, ux = sx / far, uy = sy / far
  g.fillStyle = 'rgba(0,46,24,0.4)'; disc(g, x, y, r + 2.6); g.fill()
  g.save(); disc(g, x, y, r); g.clip()
  g.fillStyle = '#efd193'; g.fillRect(x - r, y - r, r * 2, r * 2)
  g.fillStyle = 'rgba(120,76,24,0.5)'; g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.arc(x + ux * 6, y + uy * 6, r, 0, TAU, true); g.fill('evenodd') // the edge throws its shade in
  for (let i = r - 5; i > 3; i -= 5) { g.strokeStyle = 'rgba(150,102,40,0.3)'; g.lineWidth = 1.1; disc(g, x, y, i); g.stroke(); g.strokeStyle = 'rgba(255,250,224,0.6)'; g.lineWidth = 0.9; disc(g, x - ux * 1.1, y - uy * 1.1, i); g.stroke() }
  for (let i = 0; i < r * 9; i++) { const a = next() * TAU, q = Math.sqrt(next()) * r; g.fillStyle = next() > 0.5 ? 'rgba(128,84,30,0.42)' : 'rgba(255,255,240,0.6)'; g.fillRect(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.9, 0.9) }
  g.restore()
}

function pond(g, w, [sx, sy], n) {
  const next = seeded(n * 53 + 9), edge = 6
  g.fillStyle = '#6f6a62'; g.beginPath(); g.roundRect(w.x - edge, w.y - edge, w.w + edge * 2, w.h + edge * 2, 5); g.fill()
  const stone = (x, y, a, b) => { const v = 176 + next() * 44; g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.beginPath(); g.roundRect(x + 0.4, y + 0.4, a - 0.8, b - 0.8, 1.4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1.2, y + 1, a - 2.4, 0.8) }
  for (let x = w.x - edge; x < w.x + w.w + edge - 1;) { const l = Math.min(13 + next() * 9, w.x + w.w + edge - x); stone(x, w.y - edge, l, edge); stone(x, w.y + w.h, l, edge); x += l }
  for (let y = w.y; y < w.y + w.h - 1;) { const l = Math.min(13 + next() * 9, w.y + w.h - y); stone(w.x - edge, y, edge, l); stone(w.x + w.w, y, edge, l); y += l }
  g.save(); g.beginPath(); g.rect(w.x, w.y, w.w, w.h); g.clip()
  const deep = g.createRadialGradient(w.x + w.w / 2, w.y + w.h / 2, 8, w.x + w.w / 2, w.y + w.h / 2, Math.max(w.w, w.h) * 0.66)
  deep.addColorStop(0, '#0a6794'); deep.addColorStop(0.7, '#1c93b8'); deep.addColorStop(1, '#5cc9d3')
  g.fillStyle = deep; g.fillRect(w.x, w.y, w.w, w.h)
  for (let i = 0; i < (w.w * w.h) / 700; i++) { g.fillStyle = next() > 0.5 ? 'rgba(210,240,230,0.2)' : 'rgba(4,50,76,0.24)'; g.beginPath(); g.ellipse(w.x + next() * w.w, w.y + next() * w.h, 2 + next() * 4, 1.4 + next() * 2.4, next() * 3, 0, TAU); g.fill() }
  cast(g, (dx, dy) => { rectAt(g, w.x - 12 + dx, w.y - 12 + dy, w.w + 24, 12); rectAt(g, w.x - 12 + dx, w.y + w.h + dy, w.w + 24, 12); rectAt(g, w.x - 12 + dx, w.y - 12 + dy, 12, w.h + 24); rectAt(g, w.x + w.w + dx, w.y - 12 + dy, 12, w.h + 24) }, [sx, sy], 0.8, 'rgba(2,34,56,0.45)')
  g.restore()
}
// A lily or two, only drawn: the ball sinks beside them just the same.
function lilies(g, w, n) {
  const next = seeded(n * 17 + 3)
  for (let i = 0; i < Math.round((w.w * w.h) / 5200); i++) {
    const x = w.x + 14 + next() * (w.w - 28), y = w.y + 12 + next() * (w.h - 24), r = 5 + next() * 4, a = next() * TAU
    g.fillStyle = 'rgba(0,36,56,0.35)'; disc(g, x + 1.6, y + 2.2, r); g.fill()
    g.fillStyle = '#4e9e54'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a, a + TAU - 0.5); g.fill()
    g.strokeStyle = 'rgba(220,255,190,0.4)'; g.lineWidth = 0.6; for (let k = 1; k < 7; k++) { const q = a + (k * (TAU - 0.5)) / 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * r * 0.86, y + Math.sin(q) * r * 0.86); g.stroke() }
    if (i % 2) continue
    for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#ffffff' : '#ffd9e6'; g.beginPath(); g.ellipse(x + Math.cos(k * 0.9) * 2, y + Math.sin(k * 0.9) * 2, 2.4, 1.1, k * 0.9, 0, TAU); g.fill() }
    g.fillStyle = '#ffd34d'; disc(g, x, y, 1.1); g.fill()
  }
}

function rock(g, { x, y, r }, [sx, sy], n) {
  const next = seeded(n * 131 + 17), k = 13, far = Math.hypot(sx, sy) || 1
  const rim = Array.from({ length: k }, (_, i) => { const a = (i / k) * TAU + next() * 0.2, q = r * (0.95 + next() * 0.06); return [x + Math.cos(a) * q, y + Math.sin(a) * q, a] })
  const top = [x - (sx / far) * r * 0.24, y - (sy / far) * r * 0.24]
  const mid = rim.map(([, , a]) => { const q = r * (0.5 + next() * 0.14); return [top[0] + Math.cos(a) * q, top[1] + Math.sin(a) * q] })
  const tone = (nx, ny, up) => { const v = Math.max(0, Math.min(1, 0.5 - (nx * sx + ny * sy) / far * 0.42 + up + (next() - 0.5) * 0.09)); return `rgb(${84 + v * 134},${86 + v * 126},${94 + v * 108})` }
  g.fillStyle = '#5c5f69'; g.beginPath(); rim.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill()
  rim.forEach(([ax, ay, a], i) => {
    const j = (i + 1) % k, [bx, by] = rim[j], c = Math.cos(a + 0.24), d = Math.sin(a + 0.24)
    g.fillStyle = tone(c, d, 0); g.strokeStyle = g.fillStyle; g.lineWidth = 0.5
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(...mid[j]); g.lineTo(...mid[i]); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = tone(c * 0.4, d * 0.4, 0.2); g.strokeStyle = g.fillStyle
    g.beginPath(); g.moveTo(...mid[i]); g.lineTo(...mid[j]); g.lineTo(...top); g.closePath(); g.fill(); g.stroke()
  })
  for (let i = 0; i < r * 3; i++) { const a = next() * TAU, q = Math.sqrt(next()) * r * 0.9; g.fillStyle = next() > 0.5 ? 'rgba(30,32,40,0.35)' : 'rgba(255,255,255,0.4)'; g.fillRect(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.9, 0.9) }
  for (let i = 0; i < 9; i++) { const a = Math.atan2(sy, sx) + (next() - 0.5) * 1.6, q = r * (0.72 + next() * 0.2); g.fillStyle = `rgba(${70 + next() * 40},${120 + next() * 30},60,0.7)`; disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 1 + next() * 2); g.fill() } // moss
}

/* ── What the lane stands on ─────────────────────────────────── */
function bush(g, x, y, r, seed, shade, petals) {
  const next = seeded(seed * 7 + 1)
  cast(g, (dx, dy) => { g.moveTo(x + dx + r, y + dy); g.arc(x + dx, y + dy, r, 0, TAU) }, shade, 1.5)
  for (const [tone, size, lift] of [['#1d5a34', 1, 0], ['#2f7d42', 0.8, 0.14], ['#56a955', 0.52, 0.32]]) {
    g.fillStyle = tone
    for (let i = 0; i < 11; i++) { const a = next() * TAU, q = r * size * 0.62; disc(g, x + Math.cos(a) * q - shade[0] * lift * 0.6, y + Math.sin(a) * q - shade[1] * lift * 0.6, r * size * 0.4); g.fill() }
  }
  if (petals) for (let i = 0; i < 9; i++) { const a = next() * TAU, q = next() * r * 0.85; g.fillStyle = petals; disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 1.7); g.fill(); g.fillStyle = '#ffe28a'; disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 0.6); g.fill() }
}
function parasol(g, x, y, r, [one, two], shade) {
  cast(g, (dx, dy) => { g.moveTo(x + dx + r, y + dy); g.arc(x + dx, y + dy, r, 0, TAU) }, shade, 2.4)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, b = ((i + 1) / 10) * TAU
    g.fillStyle = i % 2 ? one : two; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.quadraticCurveTo(x + Math.cos((a + b) / 2) * r * 0.93, y + Math.sin((a + b) / 2) * r * 0.93, x + Math.cos(b) * r, y + Math.sin(b) * r); g.fill()
    const lit = -(Math.cos((a + b) / 2) * shade[0] + Math.sin((a + b) / 2) * shade[1]) / (Math.hypot(...shade) || 1)
    g.fillStyle = lit > 0 ? `rgba(255,255,255,${lit * 0.24})` : `rgba(20,20,50,${-lit * 0.22})`; g.fill()
  }
  g.fillStyle = '#f8f2e2'; disc(g, x, y, 2.6); g.fill()
}
function towel(g, x, y, turn, colours, shade) {
  g.save(); g.translate(x, y); g.rotate(turn)
  g.fillStyle = 'rgba(70,50,20,0.3)'; g.fillRect(-15 + shade[0] * 0.12, -29 + 2, 30, 58)
  colours.forEach((c, i) => { g.fillStyle = c; g.fillRect(-15 + (i * 30) / colours.length, -29, 30 / colours.length + 0.3, 58) })
  g.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = -14; i < 15; i += 2.5) { g.fillRect(i, -31.5, 0.9, 3); g.fillRect(i, 28.5, 0.9, 3) }
  g.restore()
}
function sea(g, x, y, w, h, next) {
  g.fillStyle = across(g, x, y, x + w * 0.2, y + h, [[0, '#49b9c6'], [1, '#15789b']]); g.fillRect(x, y, w, h)
  g.strokeStyle = 'rgba(232,252,250,0.42)'; g.lineWidth = 1.1; g.lineCap = 'round'
  for (let i = 0; i < (w * h) / 330; i++) { const px = x + next() * w, py = y + next() * h, l = 4 + next() * 9; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + l / 2, py - 2.4, px + l, py); g.stroke() }
}

function ground(g, area, day, n) {
  const { left, top, w, h } = area, right = left + w, bottom = top + h, next = seeded(n * 37 + 41), { shade } = day
  if (day.ground === 'garden') {
    g.fillStyle = '#d8c39b'; g.fillRect(left, top, w, h) // gravel
    for (let i = 0; i < (w * h) / 26; i++) { const x = left + next() * w, y = top + next() * h; if (x > 34 && x < W - 34 && y > 34 && y < H - 34) continue; g.fillStyle = ['rgba(120,92,56,0.5)', 'rgba(255,248,230,0.7)', 'rgba(168,140,100,0.6)'][i % 3]; disc(g, x, y, 0.7 + next()); g.fill() }
    const petals = ['#ff8fb0', '#ffffff', '#ffb84d', '#d6a2ff']
    const row = (x, y, i) => bush(g, x, y, 11 + next() * 5, i + n * 9, shade, next() > 0.45 ? petals[Math.floor(next() * 4)] : null)
    let i = 0
    for (let x = left - 10; x < right + 20; x += 24) { if (top < 20) row(x, Math.min(8, 8 - next() * 6), i++); if (bottom > H - 20) row(x, Math.max(H - 6, H - 6 + next() * 6), i++) }
    for (let y = 12; y < H; y += 24) { row(6 - next() * 6, y, i++); row(W - 6 + next() * 6, y, i++) }
    for (let x = left; x < right; x += 27) for (let y = top; y < bottom; y += 27) if (x < -14 || x > W + 14 || y < -14 || y > H + 14) row(x + next() * 12, y + next() * 12, i++)
  }
  if (day.ground === 'beach') {
    g.fillStyle = '#efd8a6'; g.fillRect(left, top, w, h)
    for (let i = 0; i < 60; i++) { const x = left + next() * w, y = top + next() * h, l = 24 + next() * 50; g.strokeStyle = i % 2 ? 'rgba(170,124,64,0.28)' : 'rgba(255,250,228,0.65)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 5, x + l, y); g.stroke() }
    for (let i = 0; i < (w * h) / 60; i++) { g.fillStyle = i % 2 ? 'rgba(150,104,48,0.4)' : 'rgba(255,255,246,0.7)'; g.fillRect(left + next() * w, top + next() * h, 0.9, 0.9) }
    if (left < -46) { sea(g, left, top, -46 - left, h, next); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; g.beginPath(); for (let y = top; y <= bottom; y += 8) g.lineTo(-46 + Math.sin(y / 23 + n) * 5, y); g.stroke() }
    const things = [[-14, 86, 0], [W + 62, 96, 1], [W + 58, 300, 2], [150, -14, 1], [470, H + 26, 0], [W + 150, 210, 3], [W + 190, 60, 0], [W + 170, 370, 1], [320, -40, 2], [120, H + 60, 3]]
    things.forEach(([x, y, kind], i) => {
      if (kind < 2) parasol(g, x, y, 32, [['#f05a4a', '#fff5e4'], ['#1f8fb0', '#fff5e4'], ['#f5b335', '#fff5e4']][(i + n) % 3], shade)
      else towel(g, x, y, (next() - 0.5) * 0.8, [['#ffffff', '#f05a4a', '#ffffff', '#f05a4a', '#ffffff'], ['#1f8fb0', '#f5e7c6', '#1f8fb0'], ['#f5b335', '#fff5e4', '#f5b335', '#fff5e4']][(i + n) % 3], shade)
    })
    for (let i = 0; i < 26; i++) { // shells and starfish along the beams
      const side = i % 4, x = side < 2 ? 30 + next() * (W - 60) : side === 2 ? 4 + next() * 18 : W - 22 + next() * 18, y = side > 1 ? 20 + next() * (H - 40) : side ? 4 + next() * 18 : H - 22 + next() * 18
      if (i % 5 === 0) { g.fillStyle = '#e8764f'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.628 + i, q = k % 2 ? 1.8 : 5.2; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } g.fill() } else { g.fillStyle = ['#fff', '#ffd6c4', '#e9c6a0'][i % 3]; g.beginPath(); g.ellipse(x, y, 2.6, 1.9, i, 0, TAU); g.fill(); g.strokeStyle = 'rgba(140,90,50,0.6)'; g.lineWidth = 0.5; g.stroke() }
    }
  }
  if (day.ground === 'pier') {
    const from = Math.max(left, -78), to = Math.min(right, W + 78)
    sea(g, left, top, w, h, next)
    if (left < -78 || right > W + 78) { g.fillStyle = 'rgba(2,40,60,0.45)'; g.fillRect(-78 + shade[0] * 2, top, W + 156, h) }
    for (let y = Math.floor(top / 21) * 21; y < bottom; y += 21) {
      const v = next() * 26
      g.fillStyle = `rgb(${176 + v},${138 + v},${94 + v * 0.8})`; g.fillRect(from, y, to - from, 20)
      g.fillStyle = 'rgba(255,240,212,0.35)'; g.fillRect(from, y, to - from, 0.9); g.fillStyle = 'rgba(52,30,12,0.6)'; g.fillRect(from, y + 19.6, to - from, 1.4)
      for (let i = 0; i < 7; i++) { const x = from + next() * (to - from), l = 40 + next() * 120; g.strokeStyle = 'rgba(92,58,26,0.36)'; g.lineWidth = 0.5 + next() * 0.5; const py = y + 2 + next() * 16; g.beginPath(); g.moveTo(x, py); g.quadraticCurveTo(x + l / 2, py + (next() - 0.5) * 4, Math.min(to, x + l), py); g.stroke() }
      for (const x of [-70, 14, W - 14, W + 70]) { if (x < from || x > to) continue; g.fillStyle = 'rgba(40,24,12,0.7)'; disc(g, x, y + 6, 1); g.fill(); disc(g, x, y + 14, 1); g.fill() }
    }
    for (const x of [-72, W + 72]) for (let y = -20; y < H + 60; y += 110) { // posts with rope
      if (x < left - 12 || x > right + 12) continue
      cast(g, (dx, dy) => { g.moveTo(x + dx + 8, y + dy); g.arc(x + dx, y + dy, 8, 0, TAU) }, shade, 2.4)
      g.strokeStyle = '#e8d9b4'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (x < 0 ? -7 : 7), y + 55, x, y + 110); g.stroke()
      g.fillStyle = '#7b5530'; disc(g, x, y, 8); g.fill(); g.strokeStyle = 'rgba(40,20,6,0.5)'; g.lineWidth = 0.8; disc(g, x, y, 5); g.stroke(); disc(g, x, y, 2.4); g.stroke(); g.strokeStyle = 'rgba(255,230,190,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 7.4, 3, 4.8); g.stroke()
    }
    // a life ring and crates between lane and rail
    if (left < -40) { const [x, y] = [-42, 300]; cast(g, (dx, dy) => { g.moveTo(x + dx + 19, y + dy); g.arc(x + dx, y + dy, 19, 0, TAU) }, shade, 0.7); g.lineWidth = 9; g.strokeStyle = '#fbf6ea'; disc(g, x, y, 15); g.stroke(); g.strokeStyle = '#e2503c'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, y, 15, i * 1.571 + 0.45, i * 1.571 + 1.15); g.stroke() } }
    if (right > W + 40) for (const [x, y, s] of [[W + 40, 100, 34], [W + 34, 140, 26]]) { cast(g, (dx, dy) => rectAt(g, x - s / 2 + dx, y - s / 2 + dy, s, s), shade, 1.8); g.fillStyle = '#a97440'; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeStyle = '#6d4520'; g.lineWidth = 2; g.strokeRect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2); for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - s / 2, y - s / 2 + (i * s) / 4); g.lineTo(x + s / 2, y - s / 2 + (i * s) / 4); g.lineWidth = 0.9; g.stroke() } }
  }
}

function lantern(g, x, y, shade, lit) {
  cast(g, (dx, dy) => { g.moveTo(x + dx + 6, y + dy); g.arc(x + dx, y + dy, 6, 0, TAU) }, shade, 1.8)
  g.fillStyle = '#2b3238'; g.beginPath(); g.roundRect(x - 6.5, y - 6.5, 13, 13, 3); g.fill()
  g.fillStyle = lit ? '#fff3c0' : '#c9d6d2'; g.beginPath(); g.roundRect(x - 4.2, y - 4.2, 8.4, 8.4, 1.6); g.fill()
  g.strokeStyle = '#2b3238'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 4.2, y); g.lineTo(x + 4.2, y); g.moveTo(x, y - 4.2); g.lineTo(x, y + 4.2); g.stroke()
}

// `area`: the part of the world that the stage shows.
export function paintCourse(g, n, area, cup) {
  const hole = HOLES[n], day = DAY[n], { shade } = day, [x, y, w, h] = IN
  ground(g, area, day, n)
  cast(g, (dx, dy) => rectAt(g, x - 12 + dx, y - 12 + dy, w + 24, h + 24), shade, 1.2)

  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  felt(g, hole, day, cup)
  mat(g, hole.start)
  hole.sand.forEach((q, i) => bunker(g, q, shade, i + n))
  hole.water.forEach((q, i) => pond(g, q, shade, i + n))
  hole.water.forEach((q, i) => lilies(g, q, i + n))
  ;(hole.boulders || []).forEach((b) => cast(g, (dx, dy) => { g.moveTo(b.x + dx + b.r, b.y + dy); g.arc(b.x + dx, b.y + dy, b.r, 0, TAU) }, shade, 1.5))
  inner(hole).forEach(([x1, y1, x2, y2]) => { const up = x1 === x2; cast(g, (dx, dy) => (up ? rectAt(g, x1 - 3 + dx, Math.min(y1, y2) - 3 + dy, 6, Math.abs(y2 - y1) + 6) : rectAt(g, Math.min(x1, x2) - 3 + dx, y1 - 3 + dy, Math.abs(x2 - x1) + 6, 6)), shade, 1.7) })
  frameShade(g, shade)
  ;(hole.boulders || []).forEach((b, i) => rock(g, b, shade, i + 1))
  inner(hole).forEach(([x1, y1, x2, y2], i) => { beam(g, x1, y1, x2, y2, 6, i + 11); brass(g, x2, y2, 1.4); brass(g, x1, y1 < 45 ? 47 : y1 > H - 45 ? H - 47 : y1, 1.4) })
  g.restore()
  frame(g)
  LANTERNS.forEach(([lx, ly]) => lantern(g, lx, ly, shade, day.lanterns))

  const [tint, much] = day.tint
  if (much) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = much; g.fillStyle = tint; g.fillRect(area.left, area.top, area.w, area.h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  g.globalCompositeOperation = day.lanterns ? 'lighter' : 'soft-light'
  if (day.sun) { const [sx, sy, colour, strength] = day.sun; glow(g, sx, sy, 430, colour, strength * 1.8) }
  if (day.lanterns) for (const [lx, ly] of LANTERNS) { glow(g, lx, ly, 170, '#c9822e', 0.55); glow(g, lx, ly, 46, '#ffd98a', 0.7) }
  g.globalCompositeOperation = 'source-over'
}

/* ── Shadows of what one does not see ────────────────────────── */
// Leaves over the garden, a palm on the beach, a string of pennants on the pier.
export function overhead(kind) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 520
  const g = c.getContext('2d'), next = seeded(kind.length * 19)
  g.fillStyle = '#04281e'
  if (kind === 'garden') for (let i = 0; i < 230; i++) { const a = next() * TAU, q = Math.sqrt(next()) * 230; g.save(); g.translate(290 + Math.cos(a) * q * 1.2, 250 + Math.sin(a) * q); g.rotate(next() * TAU); g.beginPath(); g.ellipse(0, 0, 9 + next() * 11, 5 + next() * 5, 0, 0, TAU); g.fill(); g.restore() }
  if (kind === 'beach') for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + next() * 0.3, long = 180 + next() * 60
    g.save(); g.translate(300, 255); g.rotate(a)
    for (let k = 0; k < 26; k++) { const x = (k / 26) * long, l = 54 * Math.sin(((k + 3) / 30) * Math.PI) + 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + l * 0.62, s * l * 0.8); g.lineTo(x + 7, 0); g.fill() } }
    g.fillRect(0, -2, long, 4); g.restore()
  }
  if (kind === 'pier') for (const [y0, sag] of [[130, 70], [330, 60]]) {
    const at = (t) => [t * 640, y0 + Math.sin(t * Math.PI) * sag]
    g.strokeStyle = '#04281e'; g.lineWidth = 2.4; g.beginPath(); for (let t = 0; t <= 1.01; t += 0.05) g.lineTo(...at(t)); g.stroke()
    for (let i = 0; i < 13; i++) { const [x, y] = at((i + 0.5) / 13); g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.lineTo(x + 2, y + 34); g.fill() }
  }
  return c
}
