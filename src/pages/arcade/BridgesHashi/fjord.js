// Skerries in a cold sea at blue hour, seen from above: snow on dark rock, red
// cabins, a few pines and boats, and beside the board a harbour with its
// lighthouse. Painted once per puzzle and size. Bridges, numbers and every light
// are in lamps.js.
import { seeded } from '../../../components/arcade/canvasArt.js'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise.js'

export const PAD = 0.12 // cells of water around the outer islands
export const R = 0.4 // of an island, in cells
// The size of a cell and the middle of the first one.
export const frame = (v, { n }) => { const c = v.size / (n + 2 * PAD); return { c, x: v.x + (0.5 + PAD) * c, y: v.y + (0.5 + PAD) * c } }
// On which side of its island a cabin stands: always in a corner, where no bridge comes.
export const cabinAt = (i) => (i * 7 + 3) % 5 < 3 ? 1 : -1

// The outline of an island: uneven, but the same for the same number.
function outline(g, r, seed, dy = 0, wild = 0.07) {
  const any = seeded(seed * 53 + 11), many = 14, pts = Array.from({ length: many }, (_, k) => { const a = (k / many) * Math.PI * 2, d = r * (1 - wild + any() * wild * 2); return [Math.cos(a) * d, Math.sin(a) * d + dy] })
  g.beginPath()
  pts.forEach((p, k) => { const q = pts[(k + 1) % many], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (k) g.quadraticCurveTo(p[0], p[1], mx, my); else { const z = pts[many - 1]; g.moveTo((z[0] + p[0]) / 2, (z[1] + p[1]) / 2); g.quadraticCurveTo(p[0], p[1], mx, my) } })
  g.closePath()
}

// Rock with snow on it, `r` wide and `deep` high, around 0,0.
export function skerry(g, r, seed, deep = r * 0.24) {
  g.fillStyle = 'rgba(2,8,26,0.5)'; g.save(); g.translate(r * 0.08, deep * 1.5); outline(g, r * 1.12, seed); g.fill(); g.restore()
  for (const [k, a] of [[1.2, 0.1], [1.11, 0.24]]) { g.strokeStyle = `rgba(196,222,255,${a})`; g.lineWidth = Math.max(0.7, r * 0.045); outline(g, r * k, seed, deep); g.stroke() }
  const rock = g.createLinearGradient(-r, 0, r, r); rock.addColorStop(0, '#59617c'); rock.addColorStop(0.55, '#343b55'); rock.addColorStop(1, '#1d2338')
  g.fillStyle = rock
  for (let k = 0; k <= 5; k++) { outline(g, r * 1.02, seed, (deep * (5 - k)) / 5); g.fill() }
  const snow = g.createLinearGradient(-r * 0.7, -r, r * 0.6, r); snow.addColorStop(0, '#ffffff'); snow.addColorStop(0.55, '#e9f0fc'); snow.addColorStop(1, '#b9c8e6')
  g.fillStyle = snow; outline(g, r * 0.97, seed, -deep * 0.12); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = Math.max(0.5, r * 0.03); outline(g, r * 0.95, seed, -deep * 0.14); g.stroke()
}

export function pine(g, h) {
  g.fillStyle = 'rgba(40,60,110,0.32)'; g.beginPath(); g.ellipse(h * 0.2, h * 0.03, h * 0.36, h * 0.1, 0, 0, 7); g.fill()
  for (let k = 0; k < 3; k++) {
    const y = -h * 0.16 - k * h * 0.25, w = h * (0.3 - k * 0.07)
    g.fillStyle = k % 2 ? '#1f4a47' : '#173c3e'; g.beginPath(); g.moveTo(-w, y + h * 0.12); g.quadraticCurveTo(0, y + h * 0.2, w, y + h * 0.12); g.lineTo(0, y - h * 0.3); g.closePath(); g.fill()
    g.fillStyle = 'rgba(240,247,255,0.92)'; g.beginPath(); g.moveTo(-w * 0.82, y + h * 0.05); g.quadraticCurveTo(-w * 0.2, y - h * 0.04, w * 0.1, y - h * 0.06); g.lineTo(0, y - h * 0.3); g.closePath(); g.fill()
  }
}

// A red cabin with snow on its roof, `s` wide; `lit` for its windows.
export function cabin(g, s, wall = ['#c8372f', '#8f1f22'], lit = false) {
  if (!lit) { g.fillStyle = 'rgba(30,48,96,0.35)'; g.beginPath(); g.moveTo(-s * 0.44, 0); g.lineTo(s * 0.5, 0); g.lineTo(s * 0.86, s * 0.16); g.lineTo(-s * 0.1, s * 0.16); g.fill() }
  const f = g.createLinearGradient(-s / 2, 0, s / 2, 0); f.addColorStop(0, wall[0]); f.addColorStop(1, wall[1])
  g.fillStyle = f; g.fillRect(-s * 0.46, -s * 0.48, s * 0.92, s * 0.5)
  g.strokeStyle = 'rgba(60,6,10,0.4)'; g.lineWidth = Math.max(0.4, s * 0.018); g.beginPath(); for (let k = 1; k < 8; k++) { g.moveTo(-s * 0.46 + (s * 0.92 * k) / 8, -s * 0.48); g.lineTo(-s * 0.46 + (s * 0.92 * k) / 8, 0) } g.stroke()
  g.fillStyle = '#f4f1ea'; g.fillRect(-s * 0.48, -s * 0.48, s * 0.06, s * 0.5); g.fillRect(s * 0.42, -s * 0.48, s * 0.06, s * 0.5)
  for (const x of [-0.22, 0.2]) {
    g.fillStyle = '#f4f1ea'; g.fillRect(s * (x - 0.13), -s * 0.38, s * 0.26, s * 0.28)
    g.fillStyle = lit ? '#ffcf5c' : '#24365e'; g.fillRect(s * (x - 0.095), -s * 0.345, s * 0.19, s * 0.21)
    g.fillStyle = '#f4f1ea'; g.fillRect(s * (x - 0.012), -s * 0.345, s * 0.024, s * 0.21)
  }
  const roof = g.createLinearGradient(0, -s, 0, -s * 0.4); roof.addColorStop(0, '#ffffff'); roof.addColorStop(1, '#c4d2ec')
  g.fillStyle = roof; g.beginPath(); g.moveTo(-s * 0.4, -s * 0.92); g.lineTo(s * 0.4, -s * 0.92); g.quadraticCurveTo(s * 0.46, -s * 0.9, s * 0.62, -s * 0.44); g.quadraticCurveTo(0, -s * 0.36, -s * 0.62, -s * 0.44); g.quadraticCurveTo(-s * 0.46, -s * 0.9, -s * 0.4, -s * 0.92); g.fill()
  g.fillStyle = '#6d7288'; g.fillRect(s * 0.16, -s * 1.08, s * 0.13, s * 0.2); g.fillStyle = '#fff'; g.fillRect(s * 0.14, -s * 1.11, s * 0.17, s * 0.06)
}

// A rowing boat from above, `r` half its length.
export function dinghy(g, r, tone = '#d9a45b') {
  const hull = (k) => { g.beginPath(); g.moveTo(r * k, 0); g.quadraticCurveTo(r * 0.3 * k, -r * 0.46 * k, -r * 0.86 * k, -r * 0.3 * k); g.lineTo(-r * 0.86 * k, r * 0.3 * k); g.quadraticCurveTo(r * 0.3 * k, r * 0.46 * k, r * k, 0) }
  g.fillStyle = 'rgba(2,8,26,0.5)'; g.save(); g.translate(r * 0.08, r * 0.2); hull(1.06); g.fill(); g.restore()
  g.fillStyle = '#f7f3ea'; hull(1); g.fill(); g.fillStyle = tone; hull(0.86); g.fill(); g.fillStyle = 'rgba(52,26,10,0.55)'; hull(0.7); g.fill()
  g.fillStyle = tone; for (const x of [-0.5, -0.05, 0.36]) g.fillRect(r * x, -r * 0.3, r * 0.14, r * 0.6)
}

function sea(g, w, h) {
  const n = makeNoise(31), q = 2.5
  g.imageSmoothingQuality = 'high'
  g.drawImage(painted(Math.ceil(w / q), Math.ceil(h / q), (i, j) => {
    const x = i * q, y = j * q, deep = n.fine(x / 300, y / 210, 4), wave = n(x / 30 + n(x / 60, y / 60) * 3, y / 8), sky = 1 - smooth(0, 1.05, Math.hypot((x / w - 0.16) * 0.9, y / h - 0.05)), t = 0.2 + deep * 0.34 + sky * 0.42 + (wave - 0.5) * 0.19, rose = sky * sky * (0.5 + deep * 0.6)
    return [12 + 38 * t + 74 * rose, 26 + 74 * t + 24 * rose, 62 + 106 * t + 34 * rose, 255]
  }), 0, 0, w, h)
  // Light on the crests.
  const any = seeded(77)
  g.lineCap = 'round'
  for (let k = 0; k < (w * h) / 1500; k++) { const x = any() * w, y = any() * h, l = 5 + any() * 15; g.strokeStyle = `rgba(${any() < 0.3 ? '255,206,214' : '178,206,250'},${0.05 + any() * 0.13})`; g.lineWidth = 0.7 + any() * 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 1.6, x + l, y); g.stroke() }
}
// Drift ice: flat pieces of white in the open water.
function floe(g, x, y, r, seed) {
  g.save(); g.translate(x, y); g.scale(1, 0.72)
  g.fillStyle = 'rgba(2,10,30,0.4)'; outline(g, r, seed, r * 0.22, 0.2); g.fill()
  g.fillStyle = '#8fb0dc'; outline(g, r, seed, r * 0.12, 0.2); g.fill()
  const f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, '#f8fbff'); f.addColorStop(1, '#c3d5f0'); g.fillStyle = f; outline(g, r, seed, 0, 0.2); g.fill()
  g.restore()
}

// Where the light comes from: the lamp of the lighthouse beside the board, or a
// point past the upper right corner where there is no room for it.
export function lampAt(v) {
  const wide = v.side && v.side.x > v.x + v.size, left = v.x + v.size, high = wide ? v.side.y : 0
  if (!wide || high < 190) return { x: v.w * 1.06, y: -v.h * 0.05, s: 0 }
  const s = Math.min(high * 0.86, (v.w - left) * 0.94, 400)
  return { x: left + (v.w - left) / 2 - s * 0.02, y: high / 2 - s * 0.3 + 6, s }
}

function harbour(g, { x, y, s }) {
  g.save(); g.translate(x, y + s * 0.42)
  // The land, wider than high.
  g.save(); g.scale(1, 0.78); skerry(g, s * 0.44, 8, s * 0.075); g.restore()
  // A jetty with boats.
  const jetty = (x0, y0, len) => { g.fillStyle = 'rgba(2,8,26,0.45)'; g.fillRect(x0 + 3, y0 + 5, s * 0.05, len); for (let k = 0; k < len; k += 5) { g.fillStyle = k % 10 ? '#8d6a4a' : '#a07c58'; g.fillRect(x0, y0 + k, s * 0.05, 4.2) } g.fillStyle = 'rgba(245,250,255,0.85)'; g.fillRect(x0, y0, s * 0.014, len) }
  jetty(-s * 0.17, s * 0.3, s * 0.2); jetty(s * 0.13, s * 0.31, s * 0.17)
  for (const [bx, by, a, tone] of [[-0.24, 0.45, 1.5, '#4f8fc4'], [-0.07, 0.47, 1.65, '#d9a45b'], [0.23, 0.45, 1.45, '#d8574b']]) { g.save(); g.translate(s * bx, s * by); g.rotate(a); dinghy(g, s * 0.055, tone); g.restore() }
  for (const [px, py, ph] of [[-0.34, -0.12, 0.15], [-0.27, -0.2, 0.17], [0.27, -0.17, 0.17], [0.34, -0.08, 0.14], [-0.385, -0.02, 0.12]]) { g.save(); g.translate(s * px, s * py); pine(g, s * ph); g.restore() }
  // The lighthouse, a tower with two red bands.
  const w = s * 0.075, t = s * 0.42
  g.fillStyle = 'rgba(36,54,104,0.35)'; g.beginPath(); g.moveTo(-w, -s * 0.0); g.lineTo(w, 0); g.lineTo(s * 0.34, s * 0.12); g.lineTo(s * 0.27, s * 0.13); g.fill()
  g.fillStyle = '#7d86a2'; g.beginPath(); g.ellipse(0, 0, w * 1.5, w * 0.55, 0, 0, 7); g.fill()
  const shell = g.createLinearGradient(-w, 0, w, 0); shell.addColorStop(0, '#ffffff'); shell.addColorStop(0.45, '#eef1fa'); shell.addColorStop(1, '#8b98bd')
  const band = g.createLinearGradient(-w, 0, w, 0); band.addColorStop(0, '#e8584c'); band.addColorStop(0.5, '#c9352f'); band.addColorStop(1, '#6e1620')
  const wide = (k) => w * (1 - k * 0.36), ring = (a, b, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(-wide(a), -t * a); g.quadraticCurveTo(0, -t * a + w * 0.3, wide(a), -t * a); g.lineTo(wide(b), -t * b); g.quadraticCurveTo(0, -t * b + w * 0.26, -wide(b), -t * b); g.fill() }
  ring(0, 0.86, shell); ring(0.2, 0.42, band); ring(0.62, 0.8, band)
  g.fillStyle = '#24365e'; for (const k of [0.1, 0.5]) { g.beginPath(); g.roundRect(-w * 0.12, -t * k - w * 0.2, w * 0.24, w * 0.42, w * 0.12); g.fill() }
  g.fillStyle = '#2a3146'; g.beginPath(); g.ellipse(0, -t * 0.86, wide(0.86) * 1.45, w * 0.24, 0, 0, 7); g.fill(); g.fillRect(-wide(0.9) * 0.72, -t * 1.03, wide(0.9) * 1.44, t * 0.16)
  g.fillStyle = '#31456f'; g.fillRect(-wide(0.9) * 0.6, -t * 1.01, wide(0.9) * 1.2, t * 0.12)
  g.fillStyle = '#c9352f'; g.beginPath(); g.moveTo(-wide(0.9) * 0.95, -t * 1.02); g.quadraticCurveTo(0, -t * 1.24, wide(0.9) * 0.95, -t * 1.02); g.fill()
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-wide(0.9) * 0.8, -t * 1.05); g.quadraticCurveTo(-wide(0.9) * 0.1, -t * 1.24, wide(0.9) * 0.4, -t * 1.1); g.quadraticCurveTo(0, -t * 1.08, -wide(0.9) * 0.8, -t * 1.05); g.fill()
  for (const [bx, by, bs, tone] of TOWN) { g.save(); g.translate(s * bx, s * by); cabin(g, s * bs, tone); g.restore() }
  g.restore()
}
// The houses of the harbour, from the back to the front.
export const TOWN = [[-0.18, -0.03, 0.13, ['#d9a233', '#a16d1a']], [0.2, -0.02, 0.14], [-0.28, 0.13, 0.15], [0.07, 0.16, 0.16, ['#e9e4d8', '#a9acbd']], [0.29, 0.14, 0.14, ['#d9a233', '#a16d1a']], [-0.1, 0.2, 0.15]]

export default function fjord(g, v, puzzle) {
  const { c, x, y } = frame(v, puzzle), { n, isles } = puzzle, any = seeded(5), left = v.x + v.size
  sea(g, v.w, v.h)
  const lamp = lampAt(v)
  // Drift ice where nothing else is.
  for (let k = 0, put = 0; k < 90 && put < 16; k++) {
    const r = 5 + any() * 14, px = any() * v.w, py = any() * v.h
    if (px > v.x - r - 4 && px < left + r + 4 && py > v.y - r - 4 && py < v.y + v.tall + r + 4) continue
    if (v.side && px > v.side.x - r && py > v.side.y - r && py < v.side.y + v.side.h + r) continue
    if (lamp.s && Math.hypot(px - lamp.x, (py - lamp.y - lamp.s * 0.42) * 1.1) < lamp.s * 0.62) continue
    floe(g, px, py, r, k + 2); put++
  }
  if (lamp.s) harbour(g, lamp)

  // The waters of the puzzle: a little deeper, with a speck of light on every
  // crossing, so that one sees which islands are in line.
  const pool = g.createRadialGradient(v.x + v.size / 2, v.y + v.tall / 2, v.size * 0.2, v.x + v.size / 2, v.y + v.tall / 2, v.size * 0.75); pool.addColorStop(0, 'rgba(6,18,50,0.42)'); pool.addColorStop(1, 'rgba(6,18,50,0)')
  g.fillStyle = pool; g.fillRect(0, 0, v.w, v.h)
  const taken = new Set(isles.map(([r, k]) => r * n + k))
  for (let i = 0; i < n * n; i++) if (!taken.has(i)) { g.fillStyle = 'rgba(196,220,255,0.3)'; g.beginPath(); g.ellipse(x + (i % n) * c, y + Math.floor(i / n) * c, Math.max(1, c * 0.028), Math.max(0.8, c * 0.018), 0, 0, 7); g.fill() }
  isles.forEach(([r, k], i) => {
    const seed = r * 17 + k * 5 + 1, way = cabinAt(i)
    g.save(); g.translate(x + k * c, y + r * c)
    skerry(g, c * R, seed, c * 0.09)
    g.save(); g.translate(way * c * 0.265, -c * 0.2); cabin(g, c * 0.23); g.restore()
    if (seed % 3) { g.save(); g.translate(-way * c * 0.29, -c * 0.16); pine(g, c * 0.22); g.restore() }
    if (seed % 5 === 0 && c > 44) { g.save(); g.translate(-way * c * 0.38, c * 0.36); g.rotate(way * 0.7); dinghy(g, c * 0.1, ['#d9a45b', '#4f8fc4', '#d8574b'][seed % 3]); g.restore() }
    g.restore()
  })
}
