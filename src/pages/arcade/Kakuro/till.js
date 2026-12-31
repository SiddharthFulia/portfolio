// The front of an old cash register: green enamel with gold lines, a frame of
// polished brass around the number wheels, a plate for the keys. Painted once
// per puzzle and size. What turns, rings and opens is in wheels.js.
import { makeNoise, painted, smooth } from '../../../components/arcade/noise.js'

export const RIM = 0.34 // cells of brass around the board
export const GOLD = ['#fff4c4', '#f0c766', '#b98229', '#6e4511', '#341d05']
// The size of a cell and where the first one stands.
export const frame = (v, { w }) => ({ c: v.size / w, x: v.x, y: v.y })
export const brass = (g, x0, y0, x1, y1, stops = [0, 1, 2, 1, 0, 2, 3]) => { const f = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((k, i) => f.addColorStop(i / (stops.length - 1), GOLD[k])); return f }
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

// A plate of brass with a raised edge.
export function plate(g, x, y, w, h, r, edge) {
  g.save(); g.shadowColor = 'rgba(0,10,6,0.85)'; g.shadowBlur = edge * 2.4; g.shadowOffsetY = edge * 0.8; g.fillStyle = GOLD[3]; box(g, x, y, w, h, r); g.fill(); g.restore()
  g.fillStyle = brass(g, x, y, x + w, y + h); box(g, x, y, w, h, r); g.fill()
  g.lineWidth = Math.max(1, edge * 0.16)
  g.strokeStyle = 'rgba(255,250,220,0.9)'; box(g, x + g.lineWidth, y + g.lineWidth, w - 2 * g.lineWidth, h - 2 * g.lineWidth, r); g.stroke()
  g.strokeStyle = GOLD[4]; g.lineWidth = Math.max(0.8, edge * 0.1); box(g, x, y, w, h, r); g.stroke()
}
// A row of small beads along a rectangle, as on a picture frame.
function beads(g, x, y, w, h, q) {
  const put = (a, b) => { const f = g.createRadialGradient(a - q * 0.35, b - q * 0.4, 0, a, b, q); f.addColorStop(0, '#fffbe0'); f.addColorStop(0.45, GOLD[1]); f.addColorStop(1, GOLD[3]); g.fillStyle = f; g.beginPath(); g.arc(a, b, q, 0, 7); g.fill() }
  const nx = Math.round(w / (q * 2.5)), ny = Math.round(h / (q * 2.5))
  for (let k = 0; k <= nx; k++) { put(x + (w * k) / nx, y); put(x + (w * k) / nx, y + h) }
  for (let k = 1; k < ny; k++) { put(x, y + (h * k) / ny); put(x + w, y + (h * k) / ny) }
}
// A curl of leaves in relief, `s` high, growing to the right (or left with -1).
function curl(g, x, y, s, way = 1, up = 1) {
  g.save(); g.translate(x, y); g.scale(way, up); g.lineCap = 'round'
  const spiral = (cx, cy, r, from, turns, wide) => { for (const [dx, dy, tone, thick] of [[s * 0.02, s * 0.035, 'rgba(0,12,8,0.7)', 1.25], [0, 0, GOLD[3], 1.15], [0, 0, GOLD[2], 0.8], [-s * 0.008, -s * 0.012, GOLD[0], 0.24]]) for (let k = 0; k < 40; k++) { const t = k / 40, q = (k + 1) / 40, a = from + t * turns, b = from + q * turns, d = r * (1 - t * 0.86), e = r * (1 - q * 0.86); g.strokeStyle = tone; g.lineWidth = Math.max(0.6, wide * thick * (0.35 + Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1)) * 0.75)); g.beginPath(); g.moveTo(cx + Math.cos(a) * d + dx, cy + Math.sin(a) * d + dy); g.lineTo(cx + Math.cos(b) * e + dx, cy + Math.sin(b) * e + dy); g.stroke() } }
  const leaf = (px, py, a, l) => { for (const [dx, dy, tone, k] of [[s * 0.02, s * 0.035, 'rgba(0,12,8,0.6)', 1.05], [0, 0, GOLD[3], 1.05], [0, 0, GOLD[1], 0.86]]) { g.save(); g.translate(px + dx, py + dy); g.rotate(a); g.fillStyle = tone; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3 * k, -l * 0.34 * k, l * 0.75 * k, -l * 0.26 * k, l * k, 0); g.bezierCurveTo(l * 0.7 * k, l * 0.1 * k, l * 0.3 * k, l * 0.16 * k, 0, 0); g.fill(); g.restore() } }
  spiral(s * 0.6, 0, s * 0.42, Math.PI, -4.9, s * 0.1)
  spiral(s * 1.42, -s * 0.05, s * 0.3, Math.PI * 0.85, 4.6, s * 0.08)
  leaf(s * 0.94, s * 0.16, 0.5, s * 0.42); leaf(s * 0.9, -s * 0.2, -0.8, s * 0.36); leaf(s * 1.62, s * 0.16, 0.25, s * 0.5); leaf(s * 0.24, -s * 0.2, -2, s * 0.3)
  g.restore()
}
const rosette = (g, x, y, r) => {
  g.save(); g.translate(x, y)
  for (const [dx, dy, tone, k] of [[r * 0.07, r * 0.1, 'rgba(0,10,6,0.6)', 1], [0, 0, GOLD[3], 1], [0, 0, GOLD[2], 0.86], [-r * 0.03, -r * 0.04, GOLD[1], 0.62]]) { g.fillStyle = tone; for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.55 + dx, Math.sin(a) * r * 0.55 + dy, r * 0.42 * k, r * 0.2 * k, a, 0, 7); g.fill() } }
  const f = g.createRadialGradient(-r * 0.08, -r * 0.1, 0, 0, 0, r * 0.26); f.addColorStop(0, '#fffbe0'); f.addColorStop(0.5, GOLD[1]); f.addColorStop(1, GOLD[3]); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r * 0.25, 0, 7); g.fill()
  g.restore()
}

function enamel(g, w, h) {
  const n = makeNoise(4), skin = makeNoise(19), q = 2.5
  g.imageSmoothingQuality = 'high'
  g.drawImage(painted(Math.ceil(w / q), Math.ceil(h / q), (i, j) => {
    const x = i * q, y = j * q, soft = n.fine(x / 320, y / 260, 3), peel = skin(x / 5, y / 5) - 0.5
    const lamp = 1 - smooth(0, 0.95, Math.hypot(x / w - 0.72, y / h - 0.16)), gloss = Math.max(0, 1 - Math.abs((x + y * 0.5) / w - 1.02) * 9) * 0.16
    const t = 0.16 + soft * 0.24 + lamp * 0.42 + peel * 0.05 + gloss
    return [10 + 62 * t, 40 + 116 * t, 32 + 88 * t, 255]
  }), 0, 0, w, h)
}
const line = (g, x, y, w, h, r) => { for (const [d, tone, wide] of [[1.2, 'rgba(0,14,10,0.7)', 1.6], [0, '#d8ab4c', 1.5]]) { g.strokeStyle = tone; g.lineWidth = wide; box(g, x + d, y + d, w, h, r); g.stroke() } }

// The bell stands here, if there is room for one: x, y of its foot and its size.
export const bellAt = (v) => (v.side && v.side.x > v.x + v.size && v.side.w > 200 && v.side.y > 84 ? [v.side.x + v.side.w / 2, v.side.y - 22, Math.min(74, v.side.y - 34)] : null)

export default function till(g, v, puzzle) {
  const { w, h } = v, { c, x, y } = frame(v, puzzle), e = c * RIM, wide = v.side && v.side.x > v.x + v.size
  enamel(g, w, h)
  const pad = Math.max(5, Math.min(12, w * 0.011))
  if (wide) line(g, pad, pad, w - 2 * pad, h - 2 * pad, 14)

  // Brass around the wheels.
  plate(g, x - e, y - e, v.size + 2 * e, v.tall + 2 * e, e * 0.7, e * 0.5)
  g.save(); g.shadowColor = 'rgba(40,20,0,0.8)'; g.shadowBlur = 2; g.shadowOffsetY = 1; beads(g, x - e * 0.52, y - e * 0.52, v.size + e * 1.04, v.tall + e * 1.04, Math.max(1.4, e * 0.13)); g.restore()
  const well = g.createLinearGradient(0, y, 0, y + v.tall); well.addColorStop(0, '#04100c'); well.addColorStop(1, '#0d231b')
  g.fillStyle = well; box(g, x - e * 0.14, y - e * 0.14, v.size + e * 0.28, v.tall + e * 0.28, c * 0.1); g.fill()
  g.strokeStyle = GOLD[4]; g.lineWidth = Math.max(1, e * 0.08); g.stroke()

  // Squares without a number: enamel with a small brass flower.
  const { sol } = puzzle, named = (i) => (i % puzzle.w < puzzle.w - 1 && sol[i + 1]) || sol[i + puzzle.w]
  sol.forEach((s, i) => {
    if (s || named(i)) return
    const px = x + (i % puzzle.w) * c, py = y + Math.floor(i / puzzle.w) * c, m = c * 0.035, f = g.createLinearGradient(px, py, px + c, py + c)
    f.addColorStop(0, '#1d5140'); f.addColorStop(1, '#0f3327')
    g.fillStyle = f; box(g, px + m, py + m, c - 2 * m, c - 2 * m, c * 0.1); g.fill()
    g.strokeStyle = 'rgba(150,216,186,0.26)'; g.lineWidth = Math.max(0.7, c * 0.012); g.stroke()
    g.globalAlpha = 0.62; rosette(g, px + c / 2, py + c / 2, c * 0.2); g.globalAlpha = 1
  })

  if (!v.side) return
  if (wide && v.side.w > 200) {
    const { x: sx, y: sy, w: sw, h: sh } = v.side, bell = bellAt(v), foot = h - sy - sh
    if (bell) {
      const [bx, by, s] = bell
      curl(g, bx - s * 0.72, by - s * 0.42, s * 0.62, -1); curl(g, bx + s * 0.72, by - s * 0.42, s * 0.62, 1)
      plate(g, bx - s * 0.72, by - 3, s * 1.44, 12, 5, 5)
    }
    if (foot > 60) {
      const cy = h - foot * 0.5 + 4, s = Math.min(foot * 0.5, 62)
      line(g, sx, cy - foot * 0.3, sw, foot * 0.6, 10)
      curl(g, sx + sw / 2 - s * 0.42, cy, s, -1, -1); curl(g, sx + sw / 2 + s * 0.42, cy, s, 1, -1); rosette(g, sx + sw / 2, cy, s * 0.46)
    }
  }
  // The plate the keys stand on, and the slot the paper comes out of.
  if (v.tools) {
    const { x: tx, y: ty, w: tw, h: th } = v.tools, o = wide ? 8 : 3
    plate(g, tx - o, ty - o, tw + 2 * o, th + 2 * o, 14, 8)
    g.fillStyle = 'rgba(18,42,32,0.94)'; box(g, tx - o + 5, ty - o + 5, tw + 2 * o - 10, th + 2 * o - 10, 10); g.fill()
    g.strokeStyle = GOLD[4]; g.lineWidth = 1; g.stroke()
    if (wide) { plate(g, v.side.x - 6, v.side.y - 9, v.side.w + 12, 15, 5, 5); g.fillStyle = '#100a04'; box(g, v.side.x + 2, v.side.y - 3, v.side.w - 4, 5, 2.5); g.fill() }
  }
}
