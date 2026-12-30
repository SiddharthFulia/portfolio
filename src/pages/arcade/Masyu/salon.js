// A jeweller's table: black marble with veins of gold, a strand of pearls, an
// oyster, and the tray of quilted velvet the necklace is made on, a cushion for
// each cell. Painted once per size. Chain and pearls are in necklace.js.
import { seeded } from '../../../components/arcade/canvasArt.js'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise.js'

export const PAD = 0.8 // cells from the middle of the outer cells to the edge of the board
export const GOLD = ['#fff3c2', '#eebf55', '#a86f1d', '#5c360c']
// Where the middles of the cells are.
export const frame = (v, n) => { const c = v.size / (n - 1 + 2 * PAD); return { c, x: v.x + PAD * c, y: v.y + PAD * c } }
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const glow = (g, x, y, r, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([at, tone]) => f.addColorStop(at, tone)); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r) }

// A pearl of radius r around 0,0, lit from the top left.
export function pearl(g, r, black) {
  g.save()
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip()
  const body = g.createRadialGradient(-r * 0.3, -r * 0.36, r * 0.04, -r * 0.08, -r * 0.1, r * 1.12)
  const tones = black ? [[0, '#9aa6b8'], [0.14, '#5d6680'], [0.42, '#23253a'], [0.78, '#0a0a14'], [1, '#2b2438']] : [[0, '#ffffff'], [0.3, '#fff8f3'], [0.58, '#efe0e2'], [0.82, '#c9afbd'], [1, '#8a6c82']]
  tones.forEach(([at, tone]) => body.addColorStop(at, tone))
  g.fillStyle = body; g.fillRect(-r, -r, 2 * r, 2 * r)
  // The colours that swim in its skin, and the velvet it reflects.
  g.globalCompositeOperation = black ? 'screen' : 'multiply'
  if (black) { glow(g, r * 0.34, -r * 0.2, r * 0.75, [[0, 'rgba(38,128,112,0.55)'], [1, 'rgba(38,128,112,0)']]); glow(g, -r * 0.36, r * 0.4, r * 0.8, [[0, 'rgba(96,58,156,0.55)'], [1, 'rgba(96,58,156,0)']]) } else { glow(g, -r * 0.5, r * 0.34, r * 0.7, [[0, 'rgba(206,238,226,0.8)'], [1, 'rgba(255,255,255,0)']]); glow(g, r * 0.42, -r * 0.24, r * 0.7, [[0, 'rgba(255,214,226,0.75)'], [1, 'rgba(255,255,255,0)']]) }
  g.globalCompositeOperation = 'screen'
  glow(g, r * 0.42, r * 0.56, r * 0.62, [[0, black ? 'rgba(206,120,160,0.55)' : 'rgba(255,190,206,0.6)'], [1, 'rgba(255,190,206,0)']])
  g.globalCompositeOperation = 'source-over'
  glow(g, -r * 0.34, -r * 0.4, r * 0.4, [[0, 'rgba(255,255,255,1)'], [0.34, 'rgba(255,255,255,0.86)'], [1, 'rgba(255,255,255,0)']])
  g.restore()
  g.strokeStyle = black ? 'rgba(232,206,230,0.8)' : 'rgba(84,32,62,0.55)'
  g.lineWidth = r * (black ? 0.06 : 0.045)
  g.beginPath(); g.arc(0, 0, r * 0.975, 0, 7); g.stroke()
}
export const pearlShade = (g, r) => { g.save(); g.translate(r * 0.3, r * 0.38); g.scale(1.12, 1); glow(g, 0, 0, r * 1.3, [[0, 'rgba(40,2,24,0.85)'], [0.6, 'rgba(40,2,24,0.5)'], [1, 'rgba(40,2,24,0)']]); g.restore() }

function marble(g, w, h) {
  const q = 2, a = makeNoise(21), b = makeNoise(64), d = makeNoise(5)
  g.imageSmoothingQuality = 'high'
  g.drawImage(painted(Math.ceil(w / q), Math.ceil(h / q), (i, j) => {
    const x = i * q, y = j * q, u = x / 260 + y / 520, v = y / 210 - x / 700, warp = a.fine(u * 1.6, v * 1.6, 4), cloud = b.fine(u * 2 + warp, v * 2, 3)
    let tone = mix([15, 12, 19], [48, 40, 54], smooth(0.36, 0.78, cloud))
    const ridge = Math.abs(a.fine(u + warp * 1.7 + 3, v * 1.5 + warp, 4) - 0.5), fade = smooth(0.4, 0.66, d.fine(u * 1.1, v * 1.4, 2))
    tone = mix(tone, [214, 160, 78], (1 - smooth(0, 0.016 + fade * 0.012, ridge)) * (0.25 + fade * 0.75))
    tone = mix(tone, [140, 92, 48], (1 - smooth(0, 0.07, ridge)) * 0.3 * fade)
    const thin = Math.abs(b.fine(u * 2.3 + warp * 2, v * 2.1 + 7, 4) - 0.5)
    tone = mix(tone, [226, 218, 224], (1 - smooth(0, 0.008, thin)) * 0.34 * smooth(0.46, 0.64, d.fine(u * 2 + 9, v * 2, 2)))
    return [...tone, 255]
  }), 0, 0, w, h)
  // A lamp above it, mirrored in the polish.
  glow(g, w * 0.78, h * 0.3, Math.max(w, h) * 0.55, [[0, 'rgba(255,226,214,0.24)'], [0.5, 'rgba(255,200,200,0.08)'], [1, 'rgba(255,200,200,0)']])
}

// An oyster, `r` from its middle to its rim, with mother of pearl inside.
function oyster(g, x, y, r) {
  const n = makeNoise(14), any = seeded(8), size = r * 2.4, res = Math.ceil(size / 1.5)
  const rim = (a) => 0.8 + 0.12 * Math.cos(a - 0.9) + 0.05 * Math.sin(a * 5 + 1) + (n(a * 3 + 20, 4) - 0.5) * 0.12
  g.save(); g.translate(x, y)
  g.save(); g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = r * 0.3; g.shadowOffsetX = r * 0.14; g.shadowOffsetY = r * 0.2; g.fillStyle = '#2a2228'; g.beginPath(); for (let k = 0; k < 90; k++) { const a = (k / 90) * Math.PI * 2, d = rim(a) * r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.86) } g.fill(); g.restore()
  g.drawImage(painted(res, res, (i, j) => {
    const u = (i / res - 0.5) * 2.4, v = (j / res - 0.5) * 2.4 / 0.86, a = Math.atan2(v, u), d = Math.hypot(u, v) / rim(a < 0 ? a + Math.PI * 2 : a)
    if (d > 1) return [0, 0, 0, 0]
    const edge = 255 * (1 - smooth(0.985, 1, d))
    if (d > 0.8) { const f = n.fine(a * 9 + 40, d * 26, 3), t = (d - 0.8) / 0.2; return [...mix(mix([196, 178, 172], [84, 66, 72], smooth(0.3, 0.7, f)), [44, 34, 42], t * 0.55), edge] }
    // Pastel colours in bands around the hinge, brighter towards the light.
    const h = n.fine(u * 2 + 5, v * 2, 3) * 5 + d * 3, wave = (k) => 0.5 + 0.5 * Math.sin(h * 2 + k), lit = 0.72 + 0.3 * smooth(-0.8, 0.9, u * 0.5 + v * 0.7) - smooth(0.6, 0.8, d) * 0.28
    return [(214 + 41 * wave(0)) * lit, (206 + 40 * wave(2.2)) * lit, (214 + 41 * wave(4.1)) * lit, 255]
  }), -size / 2, -size / 2, size, size)
  // The scar where the oyster held on, folds of the shell.
  glow(g, r * 0.34, -r * 0.2, r * 0.26, [[0, 'rgba(120,84,130,0.5)'], [1, 'rgba(120,84,130,0)']])
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = r * 0.012
  for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-r * 0.02, r * 0.02, r * (0.62 - k * 0.09), r * (0.52 - k * 0.08), 0.1, 2.4 + any(), 4.6 + any() * 0.5); g.stroke() }
  g.translate(-r * 0.12, r * 0.14); pearlShade(g, r * 0.27); pearl(g, r * 0.27, false)
  g.restore()
}

// A strand of pearls that comes in from the side, the largest in the middle.
function strand(g, points, r) {
  const [a, b, c, d] = points, at = (t) => { const s = 1 - t; return [0, 1].map((k) => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k]) }
  const list = []
  let t = 0
  while (t < 1) { const q = r * (0.62 + 0.38 * Math.sin(Math.PI * t)); list.push([...at(t), q]); const [x, y] = at(t); while (t < 1) { t += 0.004; const [u, v] = at(t); if (Math.hypot(u - x, v - y) > q * 1.98) break } }
  for (const [x, y, q] of list) { g.save(); g.translate(x, y); pearlShade(g, q); g.restore() }
  for (const [x, y, q] of list) { g.save(); g.translate(x, y); pearl(g, q, false); g.restore() }
}

function tray(g, v, n) {
  const { c, x, y } = frame(v, n), { size } = v, r = size * 0.035
  const metal = (inset, w, tones) => { const f = g.createLinearGradient(v.x, v.y, v.x + size, v.y + size); tones.forEach((tone, k) => f.addColorStop(k / (tones.length - 1), tone)); g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.roundRect(v.x + inset, v.y + inset, size - 2 * inset, size - 2 * inset, r); g.stroke() }
  g.save(); g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = size * 0.04; g.shadowOffsetX = size * 0.01; g.shadowOffsetY = size * 0.02; g.fillStyle = '#4a1430'; g.beginPath(); g.roundRect(v.x, v.y, size, size, r); g.fill(); g.restore()
  g.save()
  g.beginPath(); g.roundRect(v.x, v.y, size, size, r); g.clip()
  const q = Math.max(1, size / 620), nap = makeNoise(2), brush = makeNoise(33), res = Math.ceil(size / q)
  g.imageSmoothingQuality = 'high'
  g.drawImage(painted(res, res, (i, j) => {
    const px = v.x + i * q, py = v.y + j * q, u = (px - x) / c + 0.5, w = (py - y) / c + 0.5, grain = nap(i * 0.9, j * 0.9) - 0.5, stroke = brush.fine(px / 90 + py / 300, py / 60, 3) - 0.5
    const on = u >= 0 && w >= 0 && u <= n && w <= n
    let a, b, deep
    if (on) { a = (u % 1) * 2 - 1; b = (w % 1) * 2 - 1; deep = Math.max(smooth(0.9, 1, Math.abs(a)), smooth(0.9, 1, Math.abs(b))) } else {
      // The roll around the cushions.
      const l = PAD - 0.5, near = Math.min(u + l, n + l - u, w + l, n + l - w) / l, side = u < 0 ? [-1, 0] : u > n ? [1, 0] : w < 0 ? [0, -1] : [0, 1], t = 1 - near * 2
      a = side[0] * t; b = side[1] * t; deep = smooth(0.8, 1, Math.abs(t))
    }
    // Velvet is brightest where one looks along it, and towards the lamp.
    const lamp = -(a * Math.abs(a) * 0.5 + b * Math.abs(b) * 0.62), edge = (a * a + b * b) * 0.1
    const t = 0.47 + lamp * 0.36 + edge + stroke * 0.34 + grain * 0.13
    let tone = t < 0.5 ? mix([112, 34, 70], [178, 82, 118], t * 2) : mix([178, 82, 118], [246, 172, 190], (t - 0.5) * 2)
    tone = mix(tone, [70, 14, 42], deep * 0.62)
    return [...tone, 255]
  }), v.x, v.y, size, size)
  // A small gold stud where four cushions meet.
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) { const sx = x + (j - 0.5) * c, sy = y + (i - 0.5) * c, s = Math.max(1, c * 0.026); glow(g, sx + s * 0.4, sy + s * 0.6, s * 3, [[0, 'rgba(50,4,28,0.8)'], [1, 'rgba(50,4,28,0)']]); g.fillStyle = GOLD[2]; g.beginPath(); g.arc(sx, sy, s, 0, 7); g.fill(); g.fillStyle = GOLD[0]; g.beginPath(); g.arc(sx - s * 0.25, sy - s * 0.3, s * 0.5, 0, 7); g.fill() }
  g.restore()
  const e = Math.max(4, size * 0.011)
  metal(e / 2, e, [GOLD[0], GOLD[1], GOLD[2], GOLD[1], GOLD[0], GOLD[2], GOLD[3]])
  metal(e * 0.25, e * 0.2, ['#fffbe6', GOLD[1], GOLD[2], '#fff3c2', GOLD[2]])
  metal(e * 1.05, e * 0.24, [GOLD[3], GOLD[3], '#fff0b8'])
}

export default function salon(g, v, { n }) {
  const { w, h } = v, end = v.x + v.size
  marble(g, w, h)
  if (v.side && v.side.x > end && v.side.w > 200) {
    const over = v.side.y, under = h - v.side.y - v.side.h, sx = v.side.x + v.side.w * 0.5
    if (over > 90) oyster(g, sx + v.side.w * 0.16, over * 0.5, Math.min(over * 0.48, 96))
    if (under > 60) {
      strand(g, [[w + 14, h - under * 0.86], [w - v.side.w * 0.4, h - under * 0.1], [sx - v.side.w * 0.1, h - under * 0.98], [end + (w - end) * 0.14, h + 16]], Math.min(17, under * 0.1))
      for (const [px, py, black] of [[0.74, 0.24, true], [0.64, 0.1, false]]) { const r = Math.min(17, under * 0.095); g.save(); g.translate(end + (w - end) * px, h - under * py - r * 0.4); pearlShade(g, r); pearl(g, r, black); g.restore() }
    }
  }
  tray(g, v, n)
}
