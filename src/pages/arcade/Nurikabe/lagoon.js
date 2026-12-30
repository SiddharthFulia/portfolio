// A lagoon from the air: deep sea all around, a ring of rocks, and inside it the
// sandbank of the puzzle. Painted once per size. Whatever the tide does inside
// the ring is in tide.js.
import { seeded } from '../../../components/arcade/canvasArt.js'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise.js'

export const RIM = 0.034 // of the board, for the rocks around the cells
export const SUN = [0.6, 0.8]
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
export const SAND = { damp: [213, 189, 142], dry: [250, 233, 190], wet: [176, 142, 96], grass: [122, 176, 66], deep: [70, 128, 48] }
export const SEA = { shallow: [140, 232, 210], mid: [44, 184, 188], deep: [13, 128, 158] }

// A palm from above, `r` long from the heart to the tip of a leaf.
export function palm(g, r, seed = 1) {
  const any = seeded(seed * 97 + 5), many = 9
  const leaf = (a, long, light, dark) => {
    g.save()
    g.rotate(a)
    const bend = (any() - 0.5) * 0.5 * long
    g.fillStyle = dark
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.4, -long * 0.24 + bend * 0.5, long, bend); g.quadraticCurveTo(long * 0.45, long * 0.2 + bend * 0.5, 0, 0); g.fill()
    g.fillStyle = light
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.4, -long * 0.24 + bend * 0.5, long, bend); g.quadraticCurveTo(long * 0.45, bend * 0.5, 0, 0); g.fill()
    // The leaf is cut into fingers.
    g.strokeStyle = 'rgba(16,52,20,0.45)'
    g.lineWidth = Math.max(0.5, r * 0.02)
    g.beginPath()
    for (let k = 2; k < 9; k++) { const t = k / 9, x = long * t, y = bend * t * t, w = long * 0.15 * Math.sin(Math.PI * Math.min(1, t * 1.05)); g.moveTo(x - w * 0.5, y); g.lineTo(x + w * 0.3, y - w); g.moveTo(x - w * 0.5, y); g.lineTo(x + w * 0.3, y + w * 0.9) }
    g.stroke()
    g.restore()
  }
  for (let layer = 0; layer < 2; layer++) for (let k = 0; k < many; k++) leaf(((k + layer * 0.5) / many) * Math.PI * 2 + (any() - 0.5) * 0.3, r * (layer ? 0.74 : 1) * (0.86 + any() * 0.2), layer ? '#a4d255' : '#6fae3c', layer ? '#5c9a35' : '#2f7434')
  g.fillStyle = '#5a3416'
  for (const [x, y] of [[-0.05, 0.05], [0.07, 0.03], [0, -0.07]]) { g.beginPath(); g.arc(x * r, y * r, r * 0.065, 0, 7); g.fill() }
}
// Its shadow, all in one colour, to lie on the ground beside it.
export function palmShade(g, r, seed = 1) {
  const any = seeded(seed * 97 + 5)
  g.fillStyle = 'rgba(40,46,20,0.4)'
  g.beginPath()
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + (any() - 0.5) * 0.3, long = r * 0.95, c = Math.cos(a), s = Math.sin(a); g.moveTo(0, 0); g.quadraticCurveTo(c * long * 0.5 - s * long * 0.17, s * long * 0.5 + c * long * 0.17, c * long, s * long); g.quadraticCurveTo(c * long * 0.5 + s * long * 0.17, s * long * 0.5 - c * long * 0.17, 0, 0) }
  g.fill()
}

// A round roof of palm leaves.
export function hut(g, r) {
  g.fillStyle = 'rgba(40,34,14,0.42)'; g.beginPath(); g.ellipse(r * 0.42 * SUN[0], r * 0.5 * SUN[1], r * 1.04, r * 1.04, 0, 0, 7); g.fill()
  const roof = g.createRadialGradient(-r * 0.3, -r * 0.36, r * 0.05, 0, 0, r)
  roof.addColorStop(0, '#ffe2a0'); roof.addColorStop(0.5, '#dca655'); roof.addColorStop(1, '#8f5a26')
  g.fillStyle = roof
  g.beginPath()
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2, d = r * (k % 2 ? 0.95 : 1.04); g.lineTo(Math.cos(a) * d, Math.sin(a) * d) }
  g.fill()
  g.strokeStyle = 'rgba(88,48,14,0.42)'
  g.lineWidth = Math.max(0.5, r * 0.03)
  g.beginPath()
  for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI * 2; g.moveTo(Math.cos(a) * r * (k % 3 ? 0.4 : 0.1), Math.sin(a) * r * (k % 3 ? 0.4 : 0.1)); g.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98) }
  for (const d of [0.42, 0.72]) { g.moveTo(r * d, 0); g.arc(0, 0, r * d, 0, 7) }
  g.stroke()
  g.fillStyle = '#7a4a1e'; g.beginPath(); g.arc(0, 0, r * 0.1, 0, 7); g.fill()
}

export function parasol(g, r) {
  g.fillStyle = 'rgba(60,46,20,0.4)'; g.beginPath(); g.ellipse(r * 0.6 * SUN[0], r * 0.7 * SUN[1], r, r, 0, 0, 7); g.fill()
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fff6e8' : '#ef4f4a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, (k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2); g.fill() }
  const light = g.createRadialGradient(-r * 0.4, -r * 0.5, 0, 0, 0, r * 1.1)
  light.addColorStop(0, 'rgba(255,255,255,0.45)'); light.addColorStop(0.55, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(70,10,20,0.32)')
  g.fillStyle = light; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 0.09, 0, 7); g.fill()
}

// A sailing boat from above, `r` half its length, bow towards +x.
export function boat(g, r, hull = ['#fff8ea', '#c9793a']) {
  g.fillStyle = 'rgba(4,40,60,0.36)'; g.beginPath(); g.ellipse(r * 0.1, r * 0.24, r * 0.98, r * 0.36, 0, 0, 7); g.fill()
  const shape = (k) => { g.beginPath(); g.moveTo(r * k, 0); g.bezierCurveTo(r * 0.5 * k, -r * 0.42 * k, -r * 0.6 * k, -r * 0.4 * k, -r * 0.92 * k, -r * 0.24 * k); g.lineTo(-r * 0.92 * k, r * 0.24 * k); g.bezierCurveTo(-r * 0.6 * k, r * 0.4 * k, r * 0.5 * k, r * 0.42 * k, r * k, 0) }
  g.fillStyle = hull[0]; shape(1); g.fill()
  g.strokeStyle = 'rgba(80,40,20,0.5)'; g.lineWidth = Math.max(0.7, r * 0.03); g.stroke()
  g.fillStyle = hull[1]; shape(0.8); g.fill()
  g.strokeStyle = 'rgba(70,30,8,0.4)'
  g.beginPath(); for (const y of [-0.16, -0.05, 0.06, 0.17]) { g.moveTo(-r * 0.68, r * y); g.lineTo(r * 0.5, r * y) } g.stroke()
  // Sails, filled by a wind from behind.
  g.fillStyle = 'rgba(40,20,10,0.3)'; g.beginPath(); g.moveTo(r * 0.32, r * 0.1); g.quadraticCurveTo(-r * 0.1, r * 0.72, -r * 0.62, r * 0.6); g.lineTo(r * 0.2, r * 0.06); g.fill()
  const sail = g.createLinearGradient(r * 0.2, 0, -r * 0.5, r * 0.5); sail.addColorStop(0, '#ffffff'); sail.addColorStop(1, '#dfe9ee')
  g.fillStyle = sail; g.beginPath(); g.moveTo(r * 0.26, 0); g.quadraticCurveTo(r * 0.02, r * 0.52, -r * 0.72, r * 0.42); g.quadraticCurveTo(-r * 0.2, r * 0.18, r * 0.26, 0); g.fill()
  g.fillStyle = '#f4574c'; g.beginPath(); g.moveTo(r * 0.9, 0); g.quadraticCurveTo(r * 0.7, r * 0.34, r * 0.24, r * 0.26); g.quadraticCurveTo(r * 0.5, r * 0.1, r * 0.9, 0); g.fill()
  g.fillStyle = '#5a3416'; g.beginPath(); g.arc(r * 0.26, 0, r * 0.055, 0, 7); g.fill()
}

// An island of its own somewhere on the sea: the same sand and the same water.
function islet(g, x, y, r, seed) {
  const n = makeNoise(seed), size = r * 2.5, res = Math.min(150, Math.ceil(size / 1.6))
  const map = painted(res, res, (i, j) => {
    const u = (i / res - 0.5) * 2.5, v = (j / res - 0.5) * 2.5, d = Math.hypot(u, v * 1.15) + (n.fine(u * 1.7 + 5, v * 1.7 + 5, 3) - 0.5) * 0.9, grain = n(i / 2.2, j / 2.2) - 0.5
    if (d > 0.62) { const t = (d - 0.62) / 0.5; const c = mix(SEA.shallow, SEA.mid, smooth(0, 0.6, t)); const foam = t < 0.07 ? 1 : 0; return [...mix(c, [255, 255, 255], foam * 0.85), 255 * (1 - smooth(0.35, 1, t)) * (1 - smooth(1, 1.24, Math.hypot(u, v)))] }
    const c = d > 0.38 ? mix(SAND.dry, SAND.wet, smooth(0.5, 0.62, d) * 0.7) : mix(SAND.deep, SAND.grass, 0.5 + grain)
    return [...mix(c, [120, 80, 40], Math.max(0, -grain) * 0.2), 255]
  })
  g.imageSmoothingQuality = 'high'
  g.drawImage(map, x - size / 2, y - size / 2, size, size)
  for (const [dx, dy, q, s] of [[-0.22, -0.1, 0.36, 3], [0.2, 0.12, 0.42, 5], [0.05, -0.3, 0.3, 8]]) {
    g.save(); g.translate(x + dx * r + q * r * 0.4 * SUN[0], y + dy * r + q * r * 0.4 * SUN[1]); palmShade(g, q * r, s); g.restore()
    g.save(); g.translate(x + dx * r, y + dy * r); palm(g, q * r, s); g.restore()
  }
}

// Rocks along the edge of the board, wet at the foot and lit from the top left.
function rocks(g, v, any) {
  const ring = v.size * RIM * 0.62, at = []
  for (const [x0, y0, dx, dy] of [[0, 0, 1, 0], [1, 0, 0, 1], [1, 1, -1, 0], [0, 1, 0, -1]]) for (let t = 0; t < 1;) {
    const q = v.size * (0.009 + any() ** 2 * 0.011), out = ring * (0.75 + any() * 0.5)
    at.push([v.x + (x0 + dx * t) * v.size + dy * out, v.y + (y0 + dy * t) * v.size - dx * out, q])
    t += (q / v.size) * (1.3 + any() * 0.8)
  }
  const stone = (x, y, q, tone, seed) => { const own = seeded(seed); g.fillStyle = tone; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, d = q * (0.8 + own() * 0.42); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.94) } g.fill() }
  g.fillStyle = 'rgba(240,255,252,0.62)'
  g.beginPath(); for (const [x, y, q] of at) { g.moveTo(x + q * 1.9, y); g.ellipse(x, y, q * 1.75, q * 1.6, 0, 0, 7) } g.fill()
  g.fillStyle = 'rgba(3,40,58,0.5)'
  g.beginPath(); for (const [x, y, q] of at) { g.moveTo(x + q * 1.6, y); g.arc(x + q * 0.45, y + q * 0.55, q * 1.15, 0, 7) } g.fill()
  at.forEach(([x, y, q], k) => { stone(x, y, q * 1.08, '#3d3a44', k + 9); stone(x - q * 0.08, y - q * 0.12, q * 0.9, k % 3 ? '#6b6470' : '#7d6f6b', k + 9); stone(x - q * 0.24, y - q * 0.3, q * 0.5, k % 3 ? '#a59a9e' : '#b9a698', k + 40) })
}

export default function lagoon(g, v, { n }) {
  const { w, h } = v, soft = makeNoise(17), fine = makeNoise(3), any = seeded(41), c = v.size / n, cx = v.x + v.size / 2, cy = v.y + v.size / 2, half = v.size * (0.5 + RIM)
  const step = 2.4
  g.imageSmoothingQuality = 'high'
  g.drawImage(painted(Math.ceil(w / step), Math.ceil(h / step), (i, j) => {
    const x = i * step, y = j * step, swell = soft.fine(x / 210 + y / 500, y / 120, 3), chop = fine.fine(x / 26 + y / 60, y / 9, 2) - 0.5
    // The sea floor comes up towards the ring.
    const dx = Math.max(0, Math.abs(x - cx) - half), dy = Math.max(0, Math.abs(y - cy) - half), off = Math.hypot(dx, dy) + (swell - 0.5) * c * 0.9
    let q = mix([7, 62, 104], [16, 104, 142], smooth(0.25, 0.8, swell))
    q = mix(q, SEA.mid, (1 - smooth(0, c * 1.25, off)) * 0.86)
    q = mix(q, SEA.shallow, (1 - smooth(0, c * 0.42, off)) * 0.6)
    return [...mix(q, chop > 0 ? [214, 246, 255] : [2, 34, 66], Math.abs(chop) * 0.3), 255]
  }), 0, 0, w, h)
  // Crests of small waves.
  g.lineCap = 'round'
  for (let k = 0; k < (w * h) / 5200; k++) {
    const x = any() * w, y = any() * h, l = 5 + any() * 16
    if (Math.abs(x - cx) < half + 4 && Math.abs(y - cy) < half + 4) continue
    g.strokeStyle = `rgba(226,250,255,${0.1 + any() * 0.28})`
    g.lineWidth = 0.8 + any()
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - l * 0.22, x + l, y); g.stroke()
  }
  const right = w - (v.x + v.size * (1 + RIM)), foot = v.side ? h - v.side.y - v.side.h : 0
  if (right > 180) {
    const top = v.side ? v.side.y : h * 0.3
    islet(g, w - right * 0.24, Math.max(60, top * 0.44), Math.min(right * 0.36, Math.max(top, 80) * 0.62), 6)
    if (foot > 110) islet(g, w - right * 0.9 + foot * 0.12, h - foot * 0.02, foot * 0.4, 23)
  }
  rocks(g, v, any)
}
