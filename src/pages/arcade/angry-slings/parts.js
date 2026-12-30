// What stands and flies in the wood: the sling with its temper, its stones,
// beams of timber and blocks of stone, and jars full of fireflies.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { sprite } from '../../../components/arcade/sprite'
import { GROUND_Y, SLING_X, SLING_Y, STONES } from './rules.js'

const TAU = Math.PI * 2, MOON = [-0.55, -0.835]
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
let kept = {}, scale = 0
export const useScale = (k) => { if (k !== scale) { scale = k; kept = {} } }
const art = (key, w, h, draw) => (kept[key] ??= sprite(scale, w, h, draw))
const put = (ctx, s) => ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h)

/* ── Blocks ──────────────────────────────────────────────────── */
// Long ones are beams, the others are cut stone.
export const matterOf = (b) => (Math.max(b.w, b.h) / Math.min(b.w, b.h) > 2.2 ? 'wood' : 'stone')

const beamArt = (l, d, seed) => (g) => { // lies along x
  const next = seeded(seed * 31 + 7), top = -d / 2
  const s = g.createLinearGradient(0, top, 0, -top); s.addColorStop(0, '#b98552'); s.addColorStop(0.5, '#96653a'); s.addColorStop(1, '#6b4323')
  g.save(); g.beginPath(); g.roundRect(-l / 2, top, l, d, Math.min(2.4, d / 4)); g.clip()
  g.fillStyle = s; g.fillRect(-l / 2, top, l, d)
  for (let i = 0; i < d * 1.3; i++) {
    const y = top + next() * d, bend = (next() - 0.5) * 2.4
    g.strokeStyle = next() > 0.36 ? `rgba(58,30,12,${0.22 + next() * 0.3})` : 'rgba(240,196,140,0.3)'; g.lineWidth = 0.35 + next() * 0.65
    g.beginPath(); g.moveTo(-l / 2, y); g.bezierCurveTo(-l / 6, y + bend, l / 6, y - bend, l / 2, y + bend * 0.3); g.stroke()
  }
  for (let i = 0; i < l / 58; i++) { // knots
    const x = (next() - 0.5) * (l - 22), y = (next() - 0.5) * d * 0.45, r = Math.min(3.4, d * 0.19)
    for (const [k, c] of [[1.5, 'rgba(70,38,16,0.42)'], [1, '#5a341a'], [0.45, '#2f190b']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * 1.35 * k, r * k, 0, 0, TAU); g.fill() }
  }
  // the sawn ends are lighter
  for (const e of [-1, 1]) { const w = Math.min(3.4, l * 0.05), x = e < 0 ? -l / 2 : l / 2 - w; g.fillStyle = '#d3a470'; g.fillRect(x, top, w, d); g.fillStyle = 'rgba(80,44,18,0.5)'; g.fillRect(e < 0 ? x + w : x - 0.6, top, 0.7, d) }
  g.restore()
}
const stoneArt = (w, h, seed) => (g) => {
  const next = seeded(seed * 53 + 11), rim = []
  const side = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 11)); for (let i = 0; i < n; i++) { const t = (i + 0.18 + next() * 0.4) / n; rim.push([x0 + (x1 - x0) * t + (next() - 0.5) * 0.9, y0 + (y1 - y0) * t + (next() - 0.5) * 0.9]) } }
  const a = w / 2 - 0.4, b = h / 2 - 0.4; side(-a, -b, a, -b); side(a, -b, a, b); side(a, b, -a, b); side(-a, b, -a, -b)
  g.beginPath(); rim.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath()
  const s = g.createLinearGradient(-a, -b, a * 0.6, b); s.addColorStop(0, '#a5afac'); s.addColorStop(0.55, '#7f8a8b'); s.addColorStop(1, '#586266')
  g.fillStyle = s; g.fill(); g.save(); g.clip()
  for (let i = 0; i < (w * h) / 16; i++) { g.fillStyle = next() > 0.5 ? 'rgba(40,50,54,0.3)' : 'rgba(226,238,232,0.26)'; const r = 0.4 + next() * 0.9; g.fillRect((next() - 0.5) * w, (next() - 0.5) * h, r, r) }
  for (let i = 0; i < 3 + (w * h) / 700; i++) { g.fillStyle = next() > 0.5 ? 'rgba(48,58,62,0.16)' : 'rgba(220,232,226,0.13)'; g.beginPath(); g.ellipse((next() - 0.5) * w, (next() - 0.5) * h, 3 + next() * w * 0.18, 2 + next() * h * 0.12, next() * 3, 0, TAU); g.fill() }
  g.strokeStyle = 'rgba(30,38,42,0.5)'; g.lineWidth = 0.8 // a chiselled margin
  g.strokeRect(-a + 2.8, -b + 2.8, w - 6.4, h - 6.4)
  g.fillStyle = 'rgba(92,140,78,0.75)'; for (let i = 0; i < w / 5; i++) { disc(g, (next() - 0.5) * w, -b + next() * 1.8, 0.9 + next() * 1.9); g.fill() } // moss
  g.restore()
}
// Cracks grow with what a block has gone through. Its strength stays the same.
function cracks(ctx, b, i, much) {
  const next = seeded(i * 97 + 41)
  ctx.strokeStyle = 'rgba(18,10,6,0.75)'; ctx.lineWidth = 0.9; ctx.lineJoin = 'round'
  for (let n = 0; n < Math.min(5, much); n++) {
    let x = (next() - 0.5) * b.w * 0.8, y = (next() > 0.5 ? -0.5 : 0.5) * b.h
    const steps = 4, dy = -Math.sign(y) * Math.min(b.h, 26) * 0.2
    ctx.beginPath(); ctx.moveTo(x, y)
    for (let k = 0; k < steps; k++) { x = Math.max(-b.w / 2, Math.min(b.w / 2, x + (next() - 0.5) * Math.min(12, b.w * 0.5))); y += dy; ctx.lineTo(x, y) }
    ctx.stroke()
  }
}
export function drawBlock(ctx, b, i, x, y, turn, lit) {
  const { w, h } = b, wood = matterOf(b) === 'wood'
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn)
  if (!wood) put(ctx, art(`s${i} ${w} ${h}`, w + 2, h + 2, stoneArt(w, h, i + 1)))
  else if (w >= h) put(ctx, art(`b${i} ${w} ${h}`, w + 2, h + 2, beamArt(w, h, i + 1)))
  else { ctx.rotate(Math.PI / 2); put(ctx, art(`b${i} ${w} ${h}`, h + 2, w + 2, beamArt(h, w, i + 1))); ctx.rotate(-Math.PI / 2) }
  if (b.hurt > 5) cracks(ctx, b, i, Math.floor(b.hurt / 5))
  // The night on it, and the moon on the edges that look at it, however it lies.
  ctx.fillStyle = lit ? 'rgba(8,20,34,0.2)' : 'rgba(8,20,34,0.34)'; ctx.fillRect(-w / 2, -h / 2, w, h)
  const c = Math.cos(turn), s = Math.sin(turn), e = 0.8
  for (const [nx, ny, x0, y0, x1, y1] of [[0, -1, -w / 2, -h / 2 + e, w / 2, -h / 2 + e], [1, 0, w / 2 - e, -h / 2, w / 2 - e, h / 2], [0, 1, w / 2, h / 2 - e, -w / 2, h / 2 - e], [-1, 0, -w / 2 + e, h / 2, -w / 2 + e, -h / 2]]) {
    const at = (nx * c - ny * s) * MOON[0] + (nx * s + ny * c) * MOON[1]
    ctx.strokeStyle = at > 0 ? `rgba(224,244,232,${at * 0.62})` : `rgba(3,8,14,${-at * 0.5})`; ctx.lineWidth = at > 0 ? 1.5 : 2.6
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke()
  }
  ctx.restore()
}
export function shadeUnder(ctx, x, w, low) { // a thing close to the ground darkens it
  const near = Math.max(0, 1 - (GROUND_Y - low) / 60)
  if (near <= 0) return
  ctx.fillStyle = `rgba(2,8,10,${0.5 * near})`; ctx.beginPath(); ctx.ellipse(x + w * 0.14, GROUND_Y + 1.6, w * 0.62 + 3, 3.4, 0, 0, TAU); ctx.fill()
}

/* ── Stones ──────────────────────────────────────────────────── */
const STONE_ART = {
  pebble: (r) => (g) => {
    const s = g.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.1, 0, 0, r); s.addColorStop(0, '#e6ece6'); s.addColorStop(0.5, '#a9b4b2'); s.addColorStop(1, '#4d5a60')
    g.fillStyle = s; disc(g, 0, 0, r); g.fill(); g.save(); g.clip()
    g.strokeStyle = 'rgba(250,252,244,0.85)'; g.lineWidth = r * 0.17; g.beginPath(); g.arc(-r * 0.5, r * 1.25, r * 1.45, -1.9, -0.2); g.stroke(); g.lineWidth = r * 0.07; g.beginPath(); g.arc(-r * 0.5, r * 1.25, r * 1.8, -1.9, -0.2); g.stroke()
    const next = seeded(5); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(40,52,58,0.4)'; g.fillRect((next() - 0.5) * r * 2, (next() - 0.5) * r * 2, 0.8, 0.8) }
    g.restore()
  },
  // A chip of flint: its edge points where it flies.
  flint: (r) => (g) => {
    const p = [[r * 1.5, 0], [r * 0.1, -r * 0.86], [-r, -r * 0.62], [-r * 0.8, r * 0.1], [-r * 0.94, r * 0.7], [r * 0.2, r * 0.8]], mid = [-r * 0.1, -r * 0.06]
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; g.fillStyle = ['#8fa3b4', '#c8d6de', '#6f8292', '#3d4b5a', '#2b3744', '#1f2934'][i]; g.strokeStyle = g.fillStyle; g.lineWidth = 0.5; g.beginPath(); g.moveTo(...mid); g.lineTo(...a); g.lineTo(...b); g.closePath(); g.fill(); g.stroke() })
    g.strokeStyle = '#ffb648'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(...p[1]); g.lineTo(...p[0]); g.lineTo(...p[5]); g.stroke()
  },
  boulder: (r) => (g) => {
    const next = seeded(23), rim = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return [Math.cos(a) * r * (1 + next() * 0.07), Math.sin(a) * r * (0.9 + next() * 0.07)] })
    const mid = [-r * 0.26, -r * 0.3]
    rim.forEach((a, i) => { const b = rim[(i + 1) % 12], t = Math.max(0, Math.min(1, 0.5 - (Math.cos((i + 0.5) / 12 * TAU) * 0.55 + Math.sin((i + 0.5) / 12 * TAU) * 0.8) * 0.45 + (next() - 0.5) * 0.12)); g.fillStyle = `rgb(${66 + t * 116},${74 + t * 112},${78 + t * 100})`; g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; g.beginPath(); g.moveTo(...mid); g.lineTo(...a); g.lineTo(...b); g.closePath(); g.fill(); g.stroke() })
    for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(${88 + next() * 40},${138 + next() * 30},72,0.85)`; const a = -2.3 + next() * 1.8, q = r * (0.72 + next() * 0.2); disc(g, Math.cos(a) * q, Math.sin(a) * q * 0.92, 1.2 + next() * 2.4); g.fill() }
    g.strokeStyle = 'rgba(20,26,30,0.6)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(r * 0.1, r * 0.1); g.lineTo(r * 0.4, r * 0.3); g.lineTo(r * 0.44, r * 0.6); g.stroke()
  },
}
export function drawStone(ctx, kind, x, y, turn = 0, size = 1) {
  const { r } = STONES[kind]
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); if (size !== 1) ctx.scale(size, size)
  put(ctx, art(kind, r * 3.4, r * 2.6, STONE_ART[kind](r)))
  ctx.restore()
}

/* ── Jars ────────────────────────────────────────────────────── */
const jarShape = (g, r) => { g.beginPath(); g.moveTo(-r * 0.52, -r * 0.8); g.bezierCurveTo(-r * 0.5, -r * 0.5, -r * 0.95, -r * 0.5, -r * 0.95, -r * 0.05); g.lineTo(-r * 0.9, r * 0.72); g.quadraticCurveTo(-r * 0.86, r, -r * 0.6, r); g.lineTo(r * 0.6, r); g.quadraticCurveTo(r * 0.86, r, r * 0.9, r * 0.72); g.lineTo(r * 0.95, -r * 0.05); g.bezierCurveTo(r * 0.95, -r * 0.5, r * 0.5, -r * 0.5, r * 0.52, -r * 0.8); g.closePath() }
const jarArt = (r) => (g) => {
  jarShape(g, r)
  const s = g.createLinearGradient(-r, 0, r, 0); s.addColorStop(0, 'rgba(214,246,232,0.5)'); s.addColorStop(0.24, 'rgba(190,236,220,0.12)'); s.addColorStop(0.72, 'rgba(190,236,220,0.08)'); s.addColorStop(1, 'rgba(120,190,186,0.42)')
  g.fillStyle = s; g.fill(); g.strokeStyle = 'rgba(226,250,240,0.9)'; g.lineWidth = 1; g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = r * 0.13; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * 0.66, -r * 0.12); g.lineTo(-r * 0.62, r * 0.5); g.stroke()
  g.lineWidth = r * 0.07; g.beginPath(); g.moveTo(r * 0.7, r * 0.1); g.lineTo(r * 0.67, r * 0.62); g.stroke()
  g.fillStyle = '#c89058'; g.beginPath(); g.roundRect(-r * 0.5, -r * 1.22, r, r * 0.46, r * 0.1); g.fill(); g.fillStyle = '#8d5c30'; g.fillRect(-r * 0.5, -r * 0.9, r, r * 0.12); g.fillStyle = 'rgba(255,232,190,0.7)'; g.fillRect(-r * 0.42, -r * 1.2, r * 0.7, r * 0.08)
  g.strokeStyle = '#e8d9b4'; g.lineWidth = r * 0.12; g.beginPath(); g.moveTo(-r * 0.56, -r * 0.7); g.quadraticCurveTo(0, -r * 0.6, r * 0.56, -r * 0.7); g.stroke()
}
export const FLIES = 4
export function drawJar(ctx, j, i, y, t, calm) {
  const { x, r } = j, tick = calm ? 40 * i : t
  ctx.save(); ctx.translate(x, y)
  if (j.sway) ctx.rotate(Math.sin(tick * 0.35) * j.sway * 0.12)
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, 0, r * 2.4, '#ffb43a', 0.34 + 0.05 * Math.sin(tick * 0.05 + i)); glow(ctx, 0, r * 0.1, r * 1.15, '#ffe27a', 0.42)
  for (let n = 0; n < FLIES; n++) {
    const a = tick * (0.021 + n * 0.006) + n * 1.9 + i, fx = Math.sin(a) * r * 0.56, fy = Math.cos(a * 1.37 + n) * r * 0.5 + r * 0.14
    glow(ctx, fx, fy, r * 0.52, '#fff29a', 0.75 + 0.25 * Math.sin(tick * 0.11 + n * 2)); ctx.fillStyle = '#fffbe0'; disc(ctx, fx, fy, Math.max(1.1, r * 0.09)); ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'
  put(ctx, art(`jar${r}`, r * 2.4, r * 2.7, jarArt(r)))
  ctx.restore()
}
export const jarLight = (ctx, x, y, r, strength = 1) => glow(ctx, x, y, 40 + r * 5, '#ff9d2e', 0.3 * strength)

/* ── The sling ───────────────────────────────────────────────── */
const TIPS = [[-17, -19], [17, -16]] // where the bands are tied, seen from SLING_X, SLING_Y
const slingArt = (g) => { // 0,0 is the middle of the fork
  const bark = g.createLinearGradient(-20, 0, 20, 0); bark.addColorStop(0, '#c79a68'); bark.addColorStop(0.3, '#94653c'); bark.addColorStop(1, '#442a18')
  g.lineJoin = 'round'
  g.beginPath(); g.moveTo(-9, 62)
  g.bezierCurveTo(-10, 46, -13, 36, -12, 22); g.bezierCurveTo(-13, 10, -22, 2, -22.5, -20); g.quadraticCurveTo(-17, -25, -12.4, -20); g.bezierCurveTo(-12, -6, -6, 2, 0.5, 4)
  g.bezierCurveTo(7, 2, 11.6, -4, 12.4, -17); g.quadraticCurveTo(17, -22, 22, -17); g.bezierCurveTo(22, 2, 13, 10, 12.4, 22); g.bezierCurveTo(13, 36, 10, 48, 12, 62); g.closePath()
  g.fillStyle = bark; g.fill(); g.strokeStyle = 'rgba(24,12,6,0.8)'; g.lineWidth = 1; g.stroke()
  g.save(); g.clip()
  const next = seeded(9)
  for (let i = 0; i < 24; i++) { const x = (next() - 0.5) * 26, y = 8 + next() * 40; g.strokeStyle = next() > 0.4 ? 'rgba(40,20,8,0.4)' : 'rgba(240,206,160,0.3)'; g.lineWidth = 0.6 + next() * 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1.6, y + 9, x, y + 16 + next() * 14); g.stroke() }
  g.restore()
  for (const [x, y] of TIPS) { g.fillStyle = '#7a2f22'; g.save(); g.translate(x, y + 5); g.rotate(x < 0 ? -0.12 : 0.12); g.beginPath(); g.roundRect(-5.6, -3.4, 11.2, 6.8, 2); g.fill(); g.strokeStyle = 'rgba(255,200,170,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-5, -1); g.lineTo(5, -1); g.moveTo(-5, 1.6); g.lineTo(5, 1.6); g.stroke(); g.restore() }
  g.strokeStyle = 'rgba(226,246,232,0.55)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-8.4, 58); g.bezierCurveTo(-9.4, 46, -12.2, 36, -11.2, 22); g.bezierCurveTo(-12, 11, -21, 2, -21.7, -18); g.stroke()
  g.fillStyle = '#5a9a4c'; for (const [x, y, a] of [[21, 4, -0.6], [25, 1, 0.1]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(0, -4.4, 7, 0); g.quadraticCurveTo(0, 3.6, -6, 0); g.fill(); g.restore() } // it still grows
}
// One band: the more it is pulled, the thinner it gets.
function band(ctx, i, [px, py], pull) {
  const x = SLING_X + TIPS[i][0], y = SLING_Y + TIPS[i][1] + 4, wide = 5.4 - pull * 2.6
  ctx.lineCap = 'round'
  for (const [c, w] of [['#2c0f0b', wide + 1.4], [i ? '#c04a34' : '#8f3324', wide]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); if (pull < 0.02) ctx.quadraticCurveTo((x + px) / 2, Math.max(y, py) + 5, px, py); else ctx.lineTo(px, py); ctx.stroke() }
  ctx.strokeStyle = 'rgba(255,190,160,0.5)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x, y - wide * 0.3); if (pull < 0.02) ctx.quadraticCurveTo((x + px) / 2, Math.max(y, py) + 4, px, py - 1); else ctx.lineTo(px, py - wide * 0.3); ctx.stroke()
}
export function slingBehind(ctx, pouch, pull) { band(ctx, 1, pouch, pull) }
// `mood`: { look: [x, y] where it looks, angry 0..1, glad 0..1, sad 0..1, shut 0..1 }
export function slingBefore(ctx, pouch, pull, mood, lean, holds) {
  ctx.fillStyle = 'rgba(2,8,10,0.5)'; ctx.beginPath(); ctx.ellipse(SLING_X + 7, GROUND_Y + 1.6, 22, 3.6, 0, 0, TAU); ctx.fill()
  ctx.save(); ctx.translate(SLING_X, SLING_Y + 60); ctx.rotate(lean); ctx.translate(0, -60)
  put(ctx, art('sling', 64, 130, slingArt))
  const { look, angry, glad, sad, shut } = mood, far = Math.hypot(...look) || 1
  for (const side of [-1, 1]) {
    const x = side * 5.6, y = 20
    if (glad > 0.5) { ctx.strokeStyle = '#1c0d06'; ctx.lineWidth = 1.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + 1.6, 3.7, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); continue }
    ctx.fillStyle = '#1c0d06'; disc(ctx, x, y, 5.5); ctx.fill()
    const s = ctx.createRadialGradient(x - 1, y - 1.4, 0.5, x, y, 5); s.addColorStop(0, '#fffbe6'); s.addColorStop(1, '#f1d58c'); ctx.fillStyle = s; disc(ctx, x, y, 4.7); ctx.fill()
    ctx.fillStyle = '#20100a'; disc(ctx, x + (look[0] / far) * 1.9, y + (look[1] / far) * 1.7, 2.2); ctx.fill(); ctx.fillStyle = '#ffffff'; disc(ctx, x + (look[0] / far) * 1.9 - 0.8, y + (look[1] / far) * 1.7 - 0.9, 0.75); ctx.fill()
    if (shut > 0) { ctx.save(); disc(ctx, x, y, 5.3); ctx.clip(); ctx.fillStyle = '#8a5c36'; ctx.fillRect(x - 6, y - 6, 12, 12 * shut); ctx.restore() }
  }
  // Brows, heavy as bark: they come down when it pulls.
  const down = (1 - glad) * (2.4 + angry * 2.6) - sad * 4.6
  ctx.lineCap = 'round'; ctx.strokeStyle = '#2a160b'; ctx.lineWidth = 3.4
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(side * 11, 13.4 - glad * 3 + sad * 2.4 - angry * 0.6); ctx.lineTo(side * 1.8, 11.6 - glad * 3 + down); ctx.stroke() }
  ctx.strokeStyle = '#20100a'; ctx.lineWidth = 1.8; ctx.beginPath()
  const bow = glad * 4.4 - sad * 3 - angry * 1.4 - 0.8; ctx.moveTo(-4.6, 31.4); ctx.quadraticCurveTo(0, 31.4 + bow, 4.6, 31.4); ctx.stroke()
  ctx.restore()
  band(ctx, 0, pouch, pull)
  // the leather that holds the stone
  const [px, py] = pouch, a = Math.atan2(SLING_Y - py, SLING_X - px), r = holds ? STONES[holds].r : 7
  ctx.save(); ctx.translate(px, py); ctx.rotate(pull > 0.02 ? a : -Math.PI / 2)
  ctx.strokeStyle = '#4a2412'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, r + 0.6, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke(); ctx.strokeStyle = '#a5663a'; ctx.lineWidth = 2.8; ctx.stroke()
  ctx.restore()
}
