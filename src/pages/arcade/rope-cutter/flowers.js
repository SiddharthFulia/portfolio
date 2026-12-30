// Fifteen flowers that grow from bulbs, one for each level, drawn upwards from
// the soil at 0,0. `grow` goes from 0 (bare soil) to 1 (in bloom), `heads` is
// how many of them come up: the more water, the more.
import { seeded } from '../../../components/arcade/canvasArt'

const TAU = Math.PI * 2
const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)))
const over = (t) => (t <= 0 ? 0 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2)

// A petal from 0,0 upwards.
const petal = (g, len, wide, tip = 0.5) => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-wide, -len * 0.3, -wide * tip * 1.3, -len * 0.86, 0, -len); g.bezierCurveTo(wide * tip * 1.3, -len * 0.86, wide, -len * 0.3, 0, 0) }
const shade = (g, y0, y1, a, b) => { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, a); s.addColorStop(1, b); return s }
const ring = (g, n, turn, draw) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(turn + (i / n) * TAU); draw(i); g.restore() } }
const line = 'rgba(40,20,40,0.28)'

const HEADS = {
  star(g, q, { a, b, c }) {
    ring(g, 6, 0.2, () => { petal(g, q, q * 0.46); g.fillStyle = shade(g, 0, -q, b, a); g.fill(); g.strokeStyle = line; g.lineWidth = 0.6; g.stroke() })
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, q * 0.2, 0, TAU); g.fill()
  },
  trumpet(g, q, f) {
    HEADS.star(g, q, { ...f, c: f.b })
    g.fillStyle = shade(g, -q * 0.5, q * 0.5, '#ffb648', f.c); g.beginPath()
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, r = q * (0.43 + (i % 2) * 0.06); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) }
    g.fill(); g.fillStyle = '#b85a10'; g.beginPath(); g.arc(0, 0, q * 0.24, 0, TAU); g.fill(); g.fillStyle = '#ffe08a'; ring(g, 3, 0, () => { g.beginPath(); g.arc(0, -q * 0.1, q * 0.06, 0, TAU); g.fill() })
  },
  lily(g, q, { a, b, c }) {
    ring(g, 6, 0, (i) => { petal(g, q * (i % 2 ? 1.05 : 1.18), q * 0.42, 0.3); g.fillStyle = shade(g, 0, -q * 1.1, b, a); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = q * 0.07; g.beginPath(); g.moveTo(0, -q * 0.2); g.lineTo(0, -q * 0.85); g.stroke(); g.fillStyle = c; for (const [x, y] of [[-0.1, 0.34], [0.12, 0.42], [-0.06, 0.54], [0.08, 0.26]]) { g.beginPath(); g.arc(x * q, -y * q, q * 0.035, 0, TAU); g.fill() } })
    ring(g, 6, 0.5, () => { g.strokeStyle = '#d9f0c0'; g.lineWidth = q * 0.05; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(q * 0.08, -q * 0.3, 0, -q * 0.55); g.stroke(); g.fillStyle = '#a3441c'; g.beginPath(); g.ellipse(0, -q * 0.58, q * 0.1, q * 0.045, 0, 0, TAU); g.fill() })
  },
  cup(g, q, { a, b, c }) {
    for (const [x, turn, w, dark] of [[-0.24, -0.26, 0.6, 1], [0.24, 0.26, 0.6, 1], [0, 0, 0.7, 1]]) { g.save(); g.translate(x * q * 0.5, 0); g.rotate(turn); petal(g, q * 1.5, q * w, 0.62); g.fillStyle = shade(g, 0, -q * 1.5, b, dark ? b : a); g.fill(); g.restore() }
    if (c) { g.fillStyle = c; g.beginPath(); g.ellipse(0, -q * 1.06, q * 0.16, q * 0.34, 0, 0, TAU); g.fill() }
    for (const side of [-1, 1]) { g.save(); g.translate(side * q * 0.2, q * 0.08); g.rotate(side * 0.16); petal(g, q * 1.42, q * 0.66, 0.66); g.fillStyle = shade(g, 0, -q * 1.4, b, a); g.fill(); g.strokeStyle = line; g.lineWidth = 0.6; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = q * 0.06; g.beginPath(); g.moveTo(-side * q * 0.1, -q * 0.3); g.quadraticCurveTo(-side * q * 0.2, -q * 0.7, -side * q * 0.05, -q * 1.1); g.stroke(); g.restore() }
  },
  bell(g, q, { a, b, c, checks }) { // hangs down
    g.rotate(Math.PI)
    if (!checks) { ring(g, 3, -0.5, (i) => { g.rotate((i - 1) * -1.62 * 1); petal(g, q * 1.5, q * 0.52, 0.56); g.fillStyle = shade(g, 0, -q * 1.5, b, a); g.fill(); g.strokeStyle = 'rgba(70,110,90,0.4)'; g.lineWidth = 0.6; g.stroke() }) }
    else {
      g.beginPath(); g.moveTo(-q * 0.3, 0); g.bezierCurveTo(-q * 0.95, -q * 0.2, -q * 0.8, -q, -q * 0.72, -q * 1.42); g.lineTo(-q * 0.36, -q * 1.22); g.lineTo(0, -q * 1.46); g.lineTo(q * 0.36, -q * 1.22); g.lineTo(q * 0.72, -q * 1.42); g.bezierCurveTo(q * 0.8, -q, q * 0.95, -q * 0.2, q * 0.3, 0); g.closePath()
      g.fillStyle = shade(g, 0, -q * 1.4, b, a); g.fill(); g.save(); g.clip(); g.fillStyle = c
      for (let y = 0; y < 7; y++) for (let x = -4; x < 4; x++) if ((x + y) % 2 === 0) g.fillRect(x * q * 0.22, -y * q * 0.22 - q * 0.2, q * 0.2, q * 0.2)
      g.restore(); g.strokeStyle = line; g.lineWidth = 0.7; g.stroke()
    }
    g.rotate(-Math.PI); g.fillStyle = '#5c8f3e'; g.beginPath(); g.ellipse(0, 0, q * 0.34, q * 0.24, 0, 0, TAU); g.fill()
  },
  iris(g, q, { a, b, c }) {
    for (const t of [-0.42, 0.42, 0]) { g.save(); g.rotate(t); petal(g, q * 1.35, q * 0.62, 0.8); g.fillStyle = shade(g, 0, -q * 1.3, b, a); g.fill(); g.strokeStyle = line; g.lineWidth = 0.6; g.stroke(); g.restore() }
    for (const t of [Math.PI - 1.05, Math.PI + 1.05, Math.PI]) { g.save(); g.rotate(t); petal(g, q * 1.2, q * 0.66, 0.95); g.fillStyle = shade(g, 0, -q * 1.2, a, b); g.fill(); g.strokeStyle = line; g.stroke(); g.fillStyle = c; petal(g, q * 0.66, q * 0.16, 0.6); g.fill(); g.restore() }
  },
  globe(g, q, { a, b }) {
    g.fillStyle = b; g.globalAlpha *= 0.5; g.beginPath(); g.arc(0, 0, q * 1.1, 0, TAU); g.fill(); g.globalAlpha *= 2
    for (let i = 0; i < 74; i++) { const r = q * 1.3 * Math.sqrt((i + 0.5) / 74), t = i * 2.39996, s = q * 0.2; g.save(); g.translate(Math.cos(t) * r, Math.sin(t) * r); g.rotate(t); g.fillStyle = i % 3 ? a : b; for (let k = 0; k < 5; k++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -s * 0.7, s * 0.3, s * 0.75, 0, 0, TAU); g.fill() } g.fillStyle = '#fbe9ff'; g.beginPath(); g.arc(0, 0, s * 0.2, 0, TAU); g.fill(); g.restore() }
  },
  dahlia(g, q, { a, b, c }) {
    for (const [n, len, w, k] of [[16, 1.3, 0.24, 0], [14, 1.04, 0.24, 0.35], [11, 0.76, 0.22, 0.7], [7, 0.46, 0.18, 1]]) ring(g, n, k * 1.3, () => { petal(g, q * len, q * w, 0.9); g.fillStyle = shade(g, 0, -q * len, b, a); g.fill(); g.strokeStyle = line; g.lineWidth = 0.6; g.stroke() })
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, q * 0.16, 0, TAU); g.fill()
  },
  flame(g, q, { a, b, c }) {
    for (const [t, l, w] of [[-0.95, 1.2, 0.46], [0.95, 1.2, 0.46], [-0.42, 1.45, 0.5], [0.42, 1.45, 0.5], [0, 1.3, 0.48], [2.3, 0.8, 0.42], [-2.3, 0.8, 0.42]]) { g.save(); g.rotate(t); petal(g, q * l, q * w, 0.85); g.fillStyle = shade(g, 0, -q * l, a, b); g.fill(); g.strokeStyle = line; g.lineWidth = 0.6; g.stroke(); g.restore() }
    g.fillStyle = c; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(Math.cos(i * 2.4) * q * 0.34, Math.sin(i * 2.4) * q * 0.34 - q * 0.2, q * 0.06, 0, TAU); g.fill() }
  },
}

// how: one head on a stem, a spike of many, or a spray on a stem that bends over
const FLOWERS = [
  { head: 'bell', a: '#ffffff', b: '#dcebe2', high: 46, q: 9, bent: true, leaf: 5 },
  { head: 'cup', a: '#c49cf2', b: '#7a48c2', c: '#ffb02e', high: 26, q: 12, leaf: 4 },
  { head: 'star', how: 'spike', many: 5, a: '#8db9ff', b: '#2e63d6', c: '#fff2b8', high: 42, q: 8, leaf: 7 },
  { head: 'trumpet', a: '#fff08a', b: '#f7c325', c: '#f08a1a', high: 54, q: 15, leaf: 6 },
  { head: 'star', how: 'spike', many: 26, a: '#ffc0dd', b: '#e0609f', c: '#fff0f6', high: 52, q: 6.4, wide: 9, leaf: 10 },
  { head: 'cup', a: '#ff8a70', b: '#c8232c', high: 52, q: 15, leaf: 11 },
  { head: 'bell', a: '#bb6690', b: '#6d2549', c: 'rgba(255,214,232,0.4)', checks: true, high: 54, q: 12, bent: true, leaf: 4 },
  { head: 'bell', how: 'spray', many: 7, a: '#a9b4ff', b: '#4c55d0', c: 'rgba(255,255,255,0)', checks: true, high: 56, q: 5.6, leaf: 6 },
  { head: 'iris', a: '#a58bff', b: '#4f2fb5', c: '#ffd23e', high: 58, q: 15, leaf: 7 },
  { head: 'globe', a: '#dba6fb', b: '#8a3fc9', high: 66, q: 14, leaf: 7 },
  { head: 'cup', how: 'spray', many: 6, a: '#ffe48f', b: '#f0952a', high: 54, q: 6.4, leaf: 5 },
  { head: 'lily', a: '#ffd3e5', b: '#e8558f', c: '#a32a3e', high: 60, q: 17, leaf: 8 },
  { head: 'star', how: 'spike', many: 11, a: '#ffb088', b: '#e0452f', c: '#fff1c9', high: 74, q: 9.4, wide: 7, leaf: 7 },
  { head: 'dahlia', a: '#ff8fb4', b: '#8e1f5c', c: '#ffd76b', high: 54, q: 15, leaf: 12 },
  { head: 'flame', a: '#ffcf4a', b: '#e8431e', c: '#a81f10', high: 66, q: 15, leaf: 15 },
]
export const hueOf = (i) => FLOWERS[i].b

const LEAN = [0, -0.3, 0.32, -0.58], TALL = [1, 0.8, 0.84, 0.6]
function leaves(g, f, grow, next) {
  const n = 5
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, t = over(span(grow, 0.05 + i * 0.05, 0.5 + i * 0.05)), len = f.high * (0.62 + next() * 0.34) * t, out = side * (8 + next() * 18) * t, w = f.leaf * (0.7 + next() * 0.4)
    if (t <= 0) continue
    g.fillStyle = shade(g, 0, -len, '#2f6a3a', i % 3 ? '#7fbb58' : '#5fa04c'); g.beginPath(); g.moveTo(side * -1.5, 0)
    g.bezierCurveTo(out * 0.1 - w * 0.5, -len * 0.5, out * 0.55 - w * 0.4, -len * 0.9, out, -len); g.bezierCurveTo(out * 0.7 + w * 0.5, -len * 0.75, out * 0.2 + w * 0.6, -len * 0.4, side * -1.5 + 3, 0); g.fill()
    g.strokeStyle = 'rgba(226,246,190,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(out * 0.1, -len * 0.5, out * 0.5, -len * 0.85, out, -len); g.stroke()
  }
}
function stalk(g, f, grow, late) {
  const up = over(span(grow, 0.12 + late, 0.66 + late)), open = over(span(grow, 0.5 + late, 0.9 + late)), high = f.high * up
  if (up <= 0) return
  const bend = f.bent || f.how === 'spray' ? high * 0.26 : 0
  g.strokeStyle = '#4f8a3e'; g.lineWidth = f.how === 'spike' || f.head === 'dahlia' || f.head === 'flame' ? 3 : 2.2; g.lineCap = 'round'
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(0, -high * 0.5, 0, -high * 0.8, bend * 0.4, -high * (bend ? 0.98 : 0.9)); if (bend) g.quadraticCurveTo(bend * 0.8, -high * 1.06, bend, -high * 0.94); else g.lineTo(0, -high); g.stroke()
  if (open <= 0) return
  const head = (x, y, q, turn = 0) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(open, open); HEADS[f.head](g, q, f); g.restore() }
  if (f.how === 'spike') for (let i = 0; i < f.many; i++) { const k = i / f.many, side = f.many > 12 ? Math.sin(i * 2.4) : i % 2 ? 0.8 : -0.8; head(side * (f.wide ?? 8) * (1 - k * 0.5), -high * (0.42 + k * 0.62), f.q * (1.1 - k * 0.45), side * 0.5) }
  else if (f.how === 'spray') for (let i = 0; i < f.many; i++) { const k = i / (f.many - 1); head(bend * (k * 1.05 - 0.02) + (f.checks ? 0 : (i % 2 ? -1 : 1) * 3), -high * (0.6 + Math.sin(k * 1.9) * 0.44) + (f.checks ? 2 : 0), f.q * (1.1 - k * 0.3), f.checks ? 0 : 0.3 - (i % 2) * 0.6) }
  else head(bend, -high * (bend ? 0.94 : 1), f.q, bend ? 0.12 : 0)
}
export function drawFlower(g, i, grow, heads = 4) {
  const f = FLOWERS[i], next = seeded(i * 17 + 3), many = Math.max(1, Math.min(4, heads))
  leaves(g, f, grow, next)
  for (let n = many - 1; n >= 0; n--) { g.save(); g.translate(LEAN[n] * 9, 0); g.rotate(LEAN[n] * (f.how === 'spike' ? 0.8 : 1)); g.scale(TALL[n], TALL[n]); if (n % 2) g.scale(-1, 1); stalk(g, f, grow, n * 0.045); g.restore() }
}
// A flower pot of burnt clay. 0,0 is the middle of its rim, `half` how wide it is open.
export function drawPot(g, half, back = false) {
  const low = half * 0.68, high = 46, top = 11
  if (back) { // what lies behind the plant: the inside of the rim and the soil
    g.fillStyle = '#7a3318'; g.beginPath(); g.ellipse(0, 0, half + 4, 7.5, 0, 0, TAU); g.fill()
    g.fillStyle = shade(g, -4, 7, '#3a2415', '#5a3b22'); g.beginPath(); g.ellipse(0, 1.6, half, 5.8, 0, 0, TAU); g.fill()
    const next = seeded(4); for (let i = 0; i < 18; i++) { g.fillStyle = next() > 0.5 ? '#7a5533' : '#24160c'; const a = next() * TAU, r = Math.sqrt(next()); g.fillRect(Math.cos(a) * r * half * 0.9, 1.6 + Math.sin(a) * r * 4.6, 1.8, 1.2) }
    return
  }
  const side = g.createLinearGradient(-half - 4, 0, half + 4, 0); [[0, '#a34a26'], [0.28, '#dd8252'], [0.45, '#e8935f'], [0.75, '#b9582f'], [1, '#7f3517']].forEach(([at, c]) => side.addColorStop(at, c))
  g.fillStyle = side
  g.beginPath(); g.moveTo(-half, top); g.lineTo(-low, high); g.quadraticCurveTo(0, high + 5, low, high); g.lineTo(half, top); g.fill()
  g.fillStyle = 'rgba(60,16,4,0.32)'; g.beginPath(); g.moveTo(-half, top); g.quadraticCurveTo(0, top + 9, half, top); g.lineTo(half * 0.985, top + 6); g.quadraticCurveTo(0, top + 15, -half * 0.985, top + 6); g.fill()
  g.fillStyle = side; g.beginPath(); g.moveTo(-half - 4, 0); g.lineTo(-half - 3, top); g.quadraticCurveTo(0, top + 9.5, half + 3, top); g.lineTo(half + 4, 0); g.quadraticCurveTo(0, 14.5, -half - 4, 0); g.fill()
  g.strokeStyle = 'rgba(255,226,196,0.75)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-half - 3.6, 0.6); g.quadraticCurveTo(0, 14.8, half + 3.6, 0.6); g.stroke()
  const next = seeded(9); for (let i = 0; i < 26; i++) { g.fillStyle = next() > 0.6 ? 'rgba(255,232,206,0.28)' : 'rgba(90,30,10,0.2)'; g.fillRect((next() - 0.5) * low * 1.8, top + 9 + next() * 26, 1 + next() * 2.4, 0.8 + next()) }
}
