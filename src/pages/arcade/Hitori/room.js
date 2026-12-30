// A tea room in the late afternoon: straw mats, light through a paper window, a
// bowl of tea, a fan, and the red tray the tiles lie in. Painted once per size.
// The tiles are in tiles.js.
import { seeded } from '../../../components/arcade/canvasArt.js'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise.js'

export const RIM = 0.036 // of the board, for the edge of the tray
export const GOLD = ['#fbe6a4', '#d9a94a', '#8d5f1c']

const plate = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

// Straw mats, sewn into a dark cloth where two of them meet.
function mats(g, w, h, seam) {
  const any = seeded(77), n = makeNoise(12), rib = 5
  const straw = (x0, y0, x1, y1, across) => {
    g.save()
    g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip()
    g.drawImage(painted(Math.ceil((x1 - x0) / 4), Math.ceil((y1 - y0) / 4), (x, y) => { const t = n.fine(x / 60 + x0, y / 26, 3), b = n(x / 5 + 40, y / 1.4) - 0.5; return [168 + t * 34 + b * 18, 152 + t * 32 + b * 16, 88 + t * 24 + b * 12, 255] }), x0, y0, x1 - x0, y1 - y0)
    const long = across ? y1 - y0 : x1 - x0, wide = across ? x1 - x0 : y1 - y0
    for (let k = 0; k < wide / rib; k++) {
      const at = k * rib, dark = 0.13 + any() * 0.12
      g.fillStyle = `rgba(84,70,22,${dark})`
      if (across) g.fillRect(x0 + at, y0, 1.3, long); else g.fillRect(x0, y0 + at, long, 1.3)
      g.fillStyle = `rgba(255,246,196,${0.1 + any() * 0.14})`
      if (across) g.fillRect(x0 + at + 2, y0, 1.6, long); else g.fillRect(x0, y0 + at + 2, long, 1.6)
      // Single straws a little darker or greener than their neighbours.
      for (let j = 0; j < long / 260; j++) { const p = any() * long, l = 20 + any() * 90; g.fillStyle = any() < 0.5 ? 'rgba(98,104,40,0.2)' : 'rgba(255,238,170,0.22)'; if (across) g.fillRect(x0 + at, y0 + p, rib - 1, l); else g.fillRect(x0 + p, y0 + at, l, rib - 1) }
    }
    g.restore()
  }
  const { x, y, wide } = seam
  if (x != null) { straw(0, 0, x, h, false); straw(x + wide, 0, w, h, true) } else { straw(0, 0, w, y, false); straw(0, y + wide, w, h, true) }
  // The cloth.
  g.save()
  const [bx, by, bw, bh] = x != null ? [x, 0, wide, h] : [0, y, w, wide]
  g.shadowColor = 'rgba(30,20,4,0.55)'; g.shadowBlur = 7; g.fillStyle = '#26352f'; g.fillRect(bx, by, bw, bh)
  g.shadowColor = 'transparent'
  g.beginPath(); g.rect(bx, by, bw, bh); g.clip()
  g.strokeStyle = 'rgba(202,178,104,0.5)'
  g.lineWidth = 1.1
  const step = wide * 1.05
  for (let k = 0; k < Math.max(bw, bh) / step + 1; k++) {
    const cx = x != null ? bx + wide / 2 : k * step + step / 2, cy = x != null ? k * step + step / 2 : by + wide / 2, r = wide * 0.31
    for (const q of [1, 0.55]) { g.beginPath(); g.moveTo(cx, cy - r * q); g.lineTo(cx + r * q, cy); g.lineTo(cx, cy + r * q); g.lineTo(cx - r * q, cy); g.closePath(); g.stroke() }
  }
  g.restore()
}

// Low sun through the paper window: one patch of light with the bars of the
// window in it and the shadow of a bamboo outside; the rest of the room is dim.
function light(g, w, h) {
  const q = 3, W = Math.ceil(w / q), H = Math.ceil(h / q), pane = Math.max(150, w * 0.16), tall = pane * 0.72, shade = document.createElement('canvas')
  shade.width = W; shade.height = H
  const s = shade.getContext('2d'), any = seeded(9)
  s.filter = 'blur(2.2px)'
  const leaf = (x, y, r, a) => { s.save(); s.translate(x, y); s.rotate(a); s.beginPath(); s.moveTo(0, 0); s.quadraticCurveTo(r * 0.35, -r * 0.25, r, 0); s.quadraticCurveTo(r * 0.35, r * 0.25, 0, 0); s.fill(); s.restore() }
  for (const [sx, sy, dir, many] of [[W * 1.02, H * 0.3, 2.75, 9], [W * 0.99, H * 0.86, -2.55, 8], [W * 0.05, H * 0.98, -0.7, 7]]) {
    let x = sx, y = sy
    for (let k = 0; k < many; k++) {
      const nx = x + Math.cos(dir) * 22, ny = y + Math.sin(dir) * 22
      s.lineWidth = 2; s.beginPath(); s.moveTo(x, y); s.lineTo(nx, ny); s.stroke()
      x = nx; y = ny
      for (let j = 0; j < 3; j++) leaf(x, y, 22 + any() * 24, dir + (any() - 0.5) * 2.4)
    }
  }
  const px = s.getImageData(0, 0, W, H).data, mid = [(w * 0.7 + h * 0.46 * 0.42) / pane, (h * 0.46 - w * 0.7 * 0.16) / tall]
  g.drawImage(painted(W, H, (i, j) => {
    const x = i * q, y = j * q, u = (x + y * 0.42) / pane - mid[0], v = (y - x * 0.16) / tall - mid[1], a = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2, b = Math.abs(((v % 1) + 1) % 1 - 0.5) * 2
    const inside = (1 - smooth(2.42, 2.58, Math.abs(u))) * (1 - smooth(2.4, 2.62, Math.abs(v)))
    const lit = inside * (1 - smooth(0.84, 0.98, a)) * (1 - smooth(0.82, 0.97, b)) * (1 - px[(j * W + i) * 4 + 3] / 255 * 0.7)
    return lit > 0.5 ? [255, 214, 138, (lit - 0.5) * 120] : [48, 24, 26, (0.5 - lit) * 330 + smooth(0.5, 1.1, Math.hypot(x / w - 0.6, y / h - 0.4)) * 40]
  }), 0, 0, w, h)
}

// A bowl of whisked green tea, seen from above.
function tea(g, x, y, r) {
  const any = seeded(5)
  g.save()
  g.translate(x, y)
  g.save(); g.shadowColor = 'rgba(24,10,2,0.75)'; g.shadowBlur = r * 0.4; g.shadowOffsetX = r * 0.2; g.shadowOffsetY = r * 0.3; g.fillStyle = '#1d1512'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore()
  const glaze = g.createLinearGradient(-r, -r, r, r); glaze.addColorStop(0, '#8a5a3c'); glaze.addColorStop(0.35, '#3a241c'); glaze.addColorStop(0.75, '#1a1010'); glaze.addColorStop(1, '#5a3626')
  g.fillStyle = glaze
  g.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, d = r * (1 + Math.sin(a * 3 + 1) * 0.012 + Math.sin(a * 5) * 0.008); g.lineTo(Math.cos(a) * d, Math.sin(a) * d) } g.fill()
  g.strokeStyle = 'rgba(255,214,170,0.5)'; g.lineWidth = r * 0.03; g.beginPath(); g.arc(0, 0, r * 0.95, 3.5, 5.3); g.stroke()
  const inside = g.createRadialGradient(r * 0.1, r * 0.14, r * 0.4, 0, 0, r * 0.87); inside.addColorStop(0, '#2a1a14'); inside.addColorStop(1, '#0d0807')
  g.fillStyle = inside; g.beginPath(); g.arc(0, 0, r * 0.87, 0, 7); g.fill()
  const froth = g.createRadialGradient(-r * 0.12, -r * 0.16, r * 0.05, 0, 0, r * 0.74); froth.addColorStop(0, '#c4dc7a'); froth.addColorStop(0.62, '#93b84a'); froth.addColorStop(0.92, '#5c8226'); froth.addColorStop(1, '#3a5716')
  g.fillStyle = froth; g.beginPath(); g.arc(r * 0.02, r * 0.03, r * 0.73, 0, 7); g.fill()
  for (let k = 0; k < 130; k++) { const a = any() * 7, d = Math.sqrt(any()) * r * 0.68, b = r * (0.008 + any() ** 3 * 0.035); g.fillStyle = any() < 0.6 ? 'rgba(232,246,176,0.5)' : 'rgba(70,104,26,0.3)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, b, 0, 7); g.fill() }
  g.lineCap = 'round'
  for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(236,248,190,0.24)'; g.lineWidth = r * 0.025; g.beginPath(); g.arc(0, 0, r * (0.2 + k * 0.12), k * 1.4, k * 1.4 + 2.6); g.stroke() }
  g.restore()
}

// An open fan with waves on it, `r` long, from its rivet at x,y.
function fan(g, x, y, r, from, to) {
  const folds = 22, at = (k) => from + ((to - from) * k) / folds
  g.save()
  g.translate(x, y)
  g.save(); g.shadowColor = 'rgba(24,10,2,0.7)'; g.shadowBlur = r * 0.09; g.shadowOffsetX = r * 0.04; g.shadowOffsetY = r * 0.06; g.fillStyle = '#5a3a1c'; g.beginPath(); g.arc(0, 0, r, from, to); g.arc(0, 0, r * 0.42, to, from, true); g.fill(); g.restore()
  for (let k = 0; k <= folds; k += 1) { g.strokeStyle = k % 2 ? '#a9763c' : '#7d5226'; g.lineWidth = r * 0.02; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(at(k)) * r * 0.5, Math.sin(at(k)) * r * 0.5); g.stroke() }
  g.save()
  g.beginPath(); g.arc(0, 0, r, from, to); g.arc(0, 0, r * 0.42, to, from, true); g.clip()
  const paper = g.createRadialGradient(0, 0, r * 0.4, 0, 0, r); paper.addColorStop(0, '#f8efdc'); paper.addColorStop(0.45, '#f0c9b8'); paper.addColorStop(1, '#d2503c')
  g.fillStyle = paper; g.fillRect(-r, -r, 2 * r, 2 * r)
  // A gold sun half behind gold clouds.
  const mid = (from + to) / 2, sx = Math.cos(mid - 0.34) * r * 0.76, sy = Math.sin(mid - 0.34) * r * 0.76
  const sun = g.createRadialGradient(sx - r * 0.04, sy - r * 0.05, 0, sx, sy, r * 0.16); sun.addColorStop(0, GOLD[0]); sun.addColorStop(1, GOLD[1])
  g.fillStyle = sun; g.beginPath(); g.arc(sx, sy, r * 0.15, 0, 7); g.fill()
  g.strokeStyle = 'rgba(255,240,196,0.75)'; g.lineWidth = r * 0.012
  for (const [d, a] of [[0.56, -0.5], [0.64, 0.42], [0.86, 0.1], [0.72, 0.72], [0.9, -0.76]]) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, r * (d + k * 0.028), mid + a - 0.16 + k * 0.03, mid + a + 0.16 - k * 0.05); g.stroke() }
  for (let k = 0; k < folds; k++) { g.fillStyle = k % 2 ? 'rgba(60,10,6,0.2)' : 'rgba(255,248,226,0.2)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, at(k), at(k + 1)); g.fill() }
  g.restore()
  g.strokeStyle = GOLD[1]; g.lineWidth = r * 0.018; g.beginPath(); g.arc(0, 0, r * 0.992, from, to); g.stroke()
  g.fillStyle = GOLD[1]; g.beginPath(); g.arc(0, 0, r * 0.03, 0, 7); g.fill()
  g.restore()
}

function tray(g, v) {
  const e = v.size * RIM, x = v.x - e, y = v.y - e, s = v.size + 2 * e, r = v.size * 0.035
  g.save(); g.shadowColor = 'rgba(28,10,2,0.85)'; g.shadowBlur = e * 1.7; g.shadowOffsetX = e * 0.55; g.shadowOffsetY = e * 0.9; g.fillStyle = '#5c0d0c'; plate(g, x, y, s, s, r); g.fill(); g.restore()
  const red = g.createLinearGradient(x, y, x + s, y + s); red.addColorStop(0, '#e2513a'); red.addColorStop(0.3, '#bb2a1e'); red.addColorStop(0.7, '#8f1713'); red.addColorStop(1, '#b32c1f')
  g.fillStyle = red; plate(g, x, y, s, s, r); g.fill()
  g.lineWidth = Math.max(1, e * 0.09)
  g.strokeStyle = 'rgba(255,214,186,0.75)'; plate(g, x + g.lineWidth, y + g.lineWidth, s - 2 * g.lineWidth, s - 2 * g.lineWidth, r * 0.94); g.stroke()
  // Light that runs along the polished edge.
  const shine = g.createLinearGradient(x, y, x + s, y + s * 0.4); shine.addColorStop(0.05, 'rgba(255,240,222,0)'); shine.addColorStop(0.16, 'rgba(255,240,222,0.85)'); shine.addColorStop(0.3, 'rgba(255,240,222,0.05)'); shine.addColorStop(0.62, 'rgba(255,240,222,0)'); shine.addColorStop(0.74, 'rgba(255,240,222,0.5)'); shine.addColorStop(0.84, 'rgba(255,240,222,0)')
  g.strokeStyle = shine; g.lineWidth = e * 0.2; plate(g, x + e * 0.36, y + e * 0.36, s - e * 0.72, s - e * 0.72, r * 0.8); g.stroke()
  g.strokeStyle = GOLD[1]; g.lineWidth = Math.max(1, e * 0.08); plate(g, x + e * 0.66, y + e * 0.66, s - e * 1.32, s - e * 1.32, r * 0.55); g.stroke()
  // The well, black lacquer.
  const well = g.createLinearGradient(v.x, v.y, v.x + v.size, v.y + v.size); well.addColorStop(0, '#0c0607'); well.addColorStop(0.5, '#1d1012'); well.addColorStop(1, '#2c181a')
  g.fillStyle = well; plate(g, v.x - e * 0.18, v.y - e * 0.18, v.size + e * 0.36, v.size + e * 0.36, r * 0.4); g.fill()
}

export default function room(g, v) {
  const { w, h } = v, end = v.x + v.size * (1 + RIM), wide = Math.max(18, Math.min(30, w * 0.026)), beside = v.side && v.side.x > end
  mats(g, w, h, beside ? { x: Math.max(end + 6, (end + v.side.x - wide) / 2), wide } : { y: Math.min(h - wide, v.y + v.size * (1 + RIM) + Math.max(4, ((v.side?.y ?? h) - v.y - v.size * (1 + RIM) - wide) / 2)), wide })
  if (beside && v.side.w > 200) {
    const over = v.side.y, under = h - v.side.y - v.side.h
    if (over > 90) tea(g, v.side.x + v.side.w * 0.7, over * 0.5, Math.min(over * 0.36, 78))
    if (under > 70) fan(g, v.side.x + v.side.w * 0.5, h + under * 0.32, Math.min(under * 1.16, v.side.w * 0.86), -Math.PI * 0.84, -Math.PI * 0.16)
  }
  light(g, w, h)
  tray(g, v)
}
export const cup = (v) => (v.side && v.side.x > v.x + v.size && v.side.w > 200 && v.side.y > 90 ? [v.side.x + v.side.w * 0.7, v.side.y * 0.5, Math.min(v.side.y * 0.36, 78)] : null)
