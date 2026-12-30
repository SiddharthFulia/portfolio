// A meadow seen from high above, in the light of a low sun at the top left: the
// mown squares of the puzzle in the middle of tall grass, trees and flowers.
// Painted once per size; the fence, the numbers and the sheep are in fence.js.
import { seeded } from '../../../components/arcade/canvasArt.js'
import { makeNoise, painted, smooth } from '../../../components/arcade/noise.js'

export const PAD = 0.45 // cells around the outer posts
export const SUN = [0.72, 0.7] // which way shadows fall

// Where things are, in pixels: `c` is one cell, 0,0 the first post.
export const frame = (v, n) => { const c = v.size / (n + 2 * PAD); return { c, x: v.x + PAD * c, y: v.y + PAD * c } }

// The barn stands at the bottom right, where a wide stage leaves room: its middle,
// its size, and the door the sheep come out of. Null on a phone.
export function barnAt(v, n) {
  const { c, x } = frame(v, n), right = v.w - x - (n + 0.34) * c, foot = v.side ? v.h - v.side.y - v.side.h : v.h * 0.25
  return right > 180 && foot > 120 ? { x: v.w - right * 0.2, y: v.h - foot * 0.36, w: right * 0.52, h: foot * 0.62, door: [v.w - right * 0.43, v.h - foot * 0.33] } : null
}

// Many short blades of one colour as one path.
function blades(g, any, many, spot, { long = 7, wide = 1.1, lean = 1.2, colour }) {
  g.strokeStyle = colour
  g.lineWidth = wide
  g.beginPath()
  for (let k = 0; k < many; k++) {
    const [x, y] = spot(), a = -Math.PI / 2 + (any() - 0.5) * 2 * lean, l = long * (0.5 + any() * 0.8), bend = (any() - 0.5) * l * 0.6
    g.moveTo(x, y)
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + bend, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l)
  }
  g.stroke()
}

export function flower(g, x, y, r, [petal, heart], turn = 0, petals = 5) {
  g.fillStyle = petal
  g.beginPath()
  for (let k = 0; k < petals; k++) {
    const a = turn + (k / petals) * Math.PI * 2, px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62
    g.moveTo(px + r * 0.46, py)
    g.arc(px, py, r * 0.46, 0, 7)
  }
  g.fill()
  g.fillStyle = heart
  g.beginPath(); g.arc(x, y, r * 0.36, 0, 7); g.fill()
}
export const FLOWERS = [['#fffaf0', '#f5b83a'], ['#ffd34e', '#c97a14'], ['#ef5a46', '#4a1310'], ['#8fb2ff', '#eef3ff'], ['#f7a8c4', '#b8406e']]

// The crown of a tree from above: clumps of leaves, the lit ones last.
export function crown(g, x, y, r, seed, [dark, mid, light, glint]) {
  const any = seeded(seed)
  const blob = (dx, dy, far, tone, blur) => {
    const turn = any
    g.fillStyle = tone
    if (blur) { g.shadowColor = tone; g.shadowBlur = blur }
    g.beginPath()
    for (let k = 0; k < 15; k++) { const a = (k / 15) * Math.PI * 2, q = r * (0.16 + turn() * 0.1), d = r * far - q * 0.6; g.moveTo(x + dx + Math.cos(a) * d + q, y + dy + Math.sin(a) * d); g.arc(x + dx + Math.cos(a) * d, y + dy + Math.sin(a) * d, q, 0, 7) }
    g.moveTo(x + dx + r * far * 0.86, y + dy)
    g.arc(x + dx, y + dy, r * far * 0.86, 0, 7)
    g.fill()
    g.shadowBlur = 0
  }
  blob(r * 0.62 * SUN[0], r * 0.66 * SUN[1], 0.98, 'rgba(8,24,10,0.5)', r * 0.14)
  blob(0, 0, 1, dark)
  const clumps = Array.from({ length: 170 }, () => { const a = any() * Math.PI * 2, d = Math.sqrt(any()) * 0.9; return { u: Math.cos(a) * d, v: Math.sin(a) * d, q: 0.1 + any() * 0.1 } })
  const lit = (o) => -(o.u * 0.72 + o.v * 0.7) + (o.q - 0.15) * 2.4
  clumps.sort((a, b) => lit(a) - lit(b))
  for (const o of clumps) {
    const l = lit(o) + (any() - 0.5) * 0.5
    g.fillStyle = l > 0.62 ? glint : l > 0.12 ? light : l > -0.42 ? mid : dark
    g.beginPath(); g.arc(x + o.u * r, y + o.v * r, o.q * r, 0, 7); g.fill()
    g.strokeStyle = 'rgba(10,26,10,0.16)'
    g.lineWidth = Math.max(0.6, r * 0.012)
    g.beginPath(); g.arc(x + o.u * r, y + o.v * r, o.q * r, -0.3, 2); g.stroke()
  }
}
const OAK = ['#1f4420', '#35672b', '#5a8f36', '#8fb84a'], LIME = ['#2f5520', '#4f7d2a', '#7fa83a', '#b8cf58'], ROSY = ['#5a2a3a', '#9a4a5e', '#d87f8e', '#ffc0c0']

// The roof of the barn the sheep live in.
function barn(g, { x, y, w, h }) {
  const turn = -0.16
  g.save()
  g.translate(x, y)
  g.rotate(turn)
  g.fillStyle = 'rgba(8,22,10,0.5)'
  g.shadowColor = 'rgba(8,22,10,0.5)'; g.shadowBlur = h * 0.08
  g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2 + h * 0.36, -h * 0.14); g.lineTo(w / 2 + h * 0.36, h * 0.86); g.lineTo(-w / 2 + h * 0.36, h * 0.86); g.lineTo(-w / 2, h / 2); g.fill()
  g.shadowBlur = 0
  for (const [side, a, b] of [[-1, '#d9694a', '#b84a36'], [1, '#9c3a30', '#7e2c29']]) {
    const top = side < 0 ? -h / 2 : 0, light = g.createLinearGradient(0, top, 0, top + h / 2)
    light.addColorStop(0, a); light.addColorStop(1, b)
    g.fillStyle = light
    g.fillRect(-w / 2, top, w, h / 2)
    const rows = 7, tile = h / 2 / rows
    for (let r = 0; r < rows; r++) for (let k = -1; k < w / tile / 1.3 + 1; k++) {
      const tx = -w / 2 + (k + (r % 2) / 2) * tile * 1.3
      g.save(); g.beginPath(); g.rect(-w / 2, top, w, h / 2); g.clip()
      g.strokeStyle = 'rgba(50,10,10,0.3)'; g.lineWidth = 1
      g.beginPath(); g.arc(tx + tile * 0.65, top + r * tile + tile * 0.3, tile * 0.66, 0.1, Math.PI - 0.1); g.stroke()
      g.restore()
    }
  }
  g.fillStyle = '#f0a07c'; g.fillRect(-w / 2, -h * 0.018, w, h * 0.036)
  g.fillStyle = 'rgba(255,236,200,0.5)'; g.fillRect(-w / 2, -h / 2, w, 1.5); g.fillRect(-w / 2, -h / 2, 1.5, h)
  // A chimney with a shadow of its own.
  g.fillStyle = 'rgba(40,8,10,0.45)'; g.beginPath(); g.moveTo(w * 0.2, -h * 0.3); g.lineTo(w * 0.2 + h * 0.36, -h * 0.02); g.lineTo(w * 0.2 + h * 0.36, h * 0.12); g.lineTo(w * 0.2 + h * 0.12, h * -0.12); g.fill()
  g.fillStyle = '#e9dcc4'; g.fillRect(w * 0.2 - h * 0.02, -h * 0.32, h * 0.16, h * 0.16)
  g.fillStyle = '#3a2620'; g.fillRect(w * 0.2 + h * 0.015, -h * 0.285, h * 0.09, h * 0.09)
  g.restore()
}

export default function meadow(g, v, { n }) {
  const { w, h } = v, { c, x: x0, y: y0 } = frame(v, n), any = seeded(29), soft = makeNoise(11), fine = makeNoise(5)
  const s = Math.max(0.6, Math.min(1.15, c / 88)), side = n * c, rim = c * 0.34
  const inMown = (x, y, more = 0) => x > x0 - rim - more && x < x0 + side + rim + more && y > y0 - rim - more && y < y0 + side + rim + more
  const mix = (a, b, t) => a.map((q, k) => q + (b[k] - q) * t)

  // Tall grass: broad patches, and a warmer light towards the sun.
  const step = 2.5, tall = painted(Math.ceil(w / step), Math.ceil(h / step), (i, j) => {
    const x = i * step, y = j * step, patch = soft.fine(x / 170, y / 170, 3), grain = fine.fine(x / 9, y / 9, 2), warm = 1 - smooth(0, Math.hypot(w, h) * 0.8, Math.hypot(x, y))
    let q = mix([38, 78, 34], [92, 136, 50], smooth(0.3, 0.72, patch) * 0.75 + (grain - 0.5) * 0.7)
    q = mix(q, [186, 184, 74], warm * 0.24 * patch)
    return [...q, 255]
  })
  g.imageSmoothingQuality = 'high'
  g.drawImage(tall, 0, 0, w, h)
  const out = () => { for (let k = 0; k < 9; k++) { const x = any() * w, y = any() * h; if (!inMown(x, y)) return [x, y] } return [-20, -20] }
  const room = (w * h - (side + 2 * rim) ** 2) / 1000
  for (const [colour, many, long] of [['rgba(20,48,20,0.5)', 26, 9], ['rgba(58,104,40,0.8)', 20, 8], ['rgba(122,160,64,0.55)', 16, 8], ['rgba(196,204,108,0.42)', 9, 9]]) blades(g, any, room * many, out, { colour, long: long * s, wide: 1.25 * s })

  // Flowers stand in families.
  for (let k = 0; k < room / 14; k++) {
    const [fx, fy] = out(), kind = FLOWERS[Math.floor(any() ** 1.5 * FLOWERS.length)]
    for (let m = 0; m < 4 + any() * 9; m++) {
      const x = fx + (any() - 0.5) * 74 * s, y = fy + (any() - 0.5) * 56 * s, r = (2.1 + any() * 1.7) * s
      if (inMown(x, y, 4)) continue
      g.fillStyle = 'rgba(10,30,12,0.4)'; g.beginPath(); g.arc(x + r * 0.7, y + r * 0.8, r * 0.9, 0, 7); g.fill()
      flower(g, x, y, r, kind, any() * 6)
    }
  }

  // The mown part, a chessboard of light and dark as a mower leaves it.
  g.save()
  g.beginPath()
  const edge = (t) => (soft(t / 14, 3.3) - 0.5) * c * 0.11, turns = [[0, 1], [1, 0], [0, -1], [-1, 0]], full = side + 2 * rim
  let px = x0 - rim, py = y0 - rim, run = 0
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (let t = 0; t < full; t += 7) { const e = edge(run += 7); g.lineTo(px + dx * t + dy * e, py + dy * t - dx * e); if (t + 7 >= full) { px += dx * full; py += dy * full } }
  g.closePath()
  g.shadowColor = 'rgba(14,34,14,0.55)'; g.shadowBlur = 10 * s
  g.fillStyle = '#3f7331'
  g.fill()
  g.shadowBlur = 0
  g.clip()
  const lawn = painted(Math.ceil(full / 2), Math.ceil(full / 2), (i, j) => {
    const x = i * 2 - rim, y = j * 2 - rim, inside = x > 0 && y > 0 && x < side && y < side, light = inside && (Math.floor(x / c) + Math.floor(y / c)) % 2
    const grain = fine(x / (light ? 9 : 2.4), y / (light ? 2.4 : 9)) - 0.5, patch = soft.fine(x / 120, y / 120, 2) - 0.5
    return [...mix(mix(inside ? (light ? [66, 117, 47] : [50, 98, 41]) : [58, 106, 42], [24, 60, 26], Math.max(0, -grain) * 0.55 + Math.max(0, -patch) * 0.3), [112, 152, 66], Math.max(0, grain) * 0.3 + Math.max(0, patch) * 0.12), 255]
  })
  g.drawImage(lawn, x0 - rim, y0 - rim, full, full)
  g.restore()
  // Tall grass hangs over the edge of the mown part.
  const rimSpot = () => { const t = any() * full, [dx, dy] = turns[Math.floor(any() * 4)], off = (any() - 0.35) * 7 * s; return dx ? [x0 + side / 2 + dx * (full / 2 + off), y0 - rim + t] : [x0 - rim + t, y0 + side / 2 + dy * (full / 2 + off)] }
  blades(g, any, full * 0.5, rimSpot, { colour: 'rgba(28,62,26,0.75)', long: 9 * s, wide: 1.4 * s })
  blades(g, any, full * 0.42, rimSpot, { colour: 'rgba(110,152,60,0.8)', long: 10 * s, wide: 1.2 * s })

  // What stands around: only where the board leaves room.
  const right = w - (x0 + side + rim), low = h - (y0 + side + rim)
  if (right > 180) {
    const mid = x0 + side + rim + right / 2, tall = v.side ? v.side.y : h * 0.25, r = Math.min(right * 0.24, Math.max(tall, 90) * 0.62)
    crown(g, w - r * 0.42, r * 0.5, r * 1.16, 7, OAK)
    crown(g, w - r * 2.15, -r * 0.12, r * 0.74, 3, LIME)
    const home = barnAt(v, n)
    if (home) barn(g, home)
    crown(g, mid - right * 0.27, h + r * 0.05, r * 0.6, 12, OAK)
    crown(g, mid - right * 0.42, h - r * 0.42, r * 0.34, 15, ROSY)
  } else if (low > 60) {
    crown(g, w + c * 0.1, h - low * 0.12, c * 1.5, 7, OAK)
    crown(g, -c * 0.1, h + c * 0.1, c * 1.1, 3, LIME)
  }
  if (x0 - rim > 26) { crown(g, -c * 0.12, h * 0.9, c * 0.62, 21, LIME); crown(g, -c * 0.2, h * 0.06, c * 0.55, 23, OAK) }

  // Pegs where posts can go.
  for (let r = 0; r <= n; r++) for (let k = 0; k <= n; k++) {
    const x = x0 + k * c, y = y0 + r * c, q = Math.max(2.6, c * 0.052)
    g.fillStyle = 'rgba(10,28,12,0.55)'; g.beginPath(); g.ellipse(x + q * 0.9, y + q * 0.9, q * 1.35, q * 1.05, 0.78, 0, 7); g.fill()
    const top = g.createRadialGradient(x - q * 0.4, y - q * 0.4, 0, x, y, q * 1.1)
    top.addColorStop(0, '#fff3d2'); top.addColorStop(1, '#c79a5c')
    g.fillStyle = top; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill()
  }
}
