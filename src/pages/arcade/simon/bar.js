// The bar at night: what stands still behind and under the glasses.
import { makeNoise, painted } from '../../../components/arcade/noise'
import { pick } from '../../../components/arcade/scenery'
import { KINDS, SLANT, wideOf } from './glass'

const ORDER = { 4: ['martini', 'wine', 'flute', 'tumbler'], 6: ['martini', 'wine', 'flute', 'tumbler', 'coupe', 'tiki'] }
const fade = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => l.addColorStop(at, c)); return l }

// Where every glass stands. An upright phone gets half of them on a shelf.
export function layBar(w, h, count) {
  const two = w < h * 1.02, rows = two ? 2 : 1, each = count / rows
  const counter = h * (two ? 0.72 : 0.67), front = h * 0.925, floor = two ? h * 0.845 : h * 0.815, shelf = h * 0.455
  const names = ORDER[count], disc = count === 6 ? 0.2 : 0.25 // radius of the light under a glass
  // All in one scale, as large as the fullest row allows. A slim glass takes less room.
  const need = (name) => Math.max(wideOf(name) * KINDS[name].high, disc * 2.1) + 0.05, rowOf = (i) => Math.floor(i / each)
  const long = Array.from({ length: rows }, (_, r) => names.reduce((sum, name, i) => sum + (rowOf(i) === r ? need(name) : 0), 0))
  const scale = Math.min(two ? h * 0.285 : h * 0.555, ...long.map((l) => (w * 0.97) / l))
  const air = long.map((l) => Math.min(scale * 0.24, (w * 0.97 - l * scale) / each)), from = long.map((l, r) => (w - l * scale - air[r] * each) / 2)
  const glasses = names.map((name, i) => {
    const row = rowOf(i), wide = need(name) * scale + air[row], x = from[row] + wide / 2, tall = scale * KINDS[name].high
    from[row] += wide
    return { name, tint: KINDS[name].tint, x, y: two && row === 0 ? shelf : floor, w: tall * (wideOf(name) + 0.03), h: tall, row }
  })
  return { w, h, two, counter, front, floor, shelf, disc, scale, glasses, sign: { x: w / 2, y: two ? h * 0.085 : h * 0.115, size: Math.min(h * 0.085, w * 0.085, 64) } }
}
export function glassAt(lay, x, y) {
  const row = lay.two && y > (lay.shelf + lay.floor - lay.scale) / 2 ? 1 : 0
  let best = 0, far = Infinity
  lay.glasses.forEach((g, i) => { const d = Math.abs(g.x - x); if ((!lay.two || g.row === row) && d < far) { far = d; best = i } })
  return best
}

// Bottles on lit shelves, out of focus: drawn small and scaled up.
function wall(w, h, lay) {
  const k = 9, c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = Math.ceil(w / k)
  c.height = Math.ceil(h / k)
  g.scale(c.width / w, c.height / h)
  g.fillStyle = fade(g, 0, 0, 0, lay.counter, [0, '#1b0f16'], [0.55, '#2c161c'], [1, '#1a0d12'])
  g.fillRect(0, 0, w, h)
  const far = h * 0.2, shelves = lay.two ? [0.3, 0.5, 0.7] : [0.31, 0.62]
  shelves.forEach((at, r) => {
    const y = h * at, high = lay.two ? h * 0.13 : h * 0.235
    for (let i = 0; i < 4; i++) {
      const x = w * (0.02 + i * 0.32), r = Math.min(h * 0.42, w * 0.42), l = g.createRadialGradient(x, y, 0, x, y, r)
      l.addColorStop(0, `rgba(255,152,62,${lay.two ? 0.34 : 0.5})`); l.addColorStop(0.5, `rgba(226,92,44,${lay.two ? 0.1 : 0.16})`); l.addColorStop(1, 'rgba(200,70,40,0)')
      g.fillStyle = l; g.fillRect(x - h * 0.5, y - h * 0.5, h, h)
    }
    let x = -20
    for (let i = 0; x < w; i++) {
      const id = r * 97 + i, bw = high * (0.2 + pick(id) * 0.14), bh = high * (0.62 + pick(id + 9) * 0.36), hue = ['#7a3d10', '#c8761c', '#1f5b45', '#7c1f2a', '#e0a548', '#25505f', '#b0482a', '#f3cf86'][Math.floor(pick(id + 5) * 8)]
      g.globalAlpha = 0.85
      g.fillStyle = fade(g, x, 0, x + bw, 0, [0, '#1a0c0c'], [0.3, hue], [0.65, hue], [1, '#1a0c0c'])
      g.fillRect(x, y - bh * 0.66, bw, bh * 0.66); g.fillRect(x + bw * 0.34, y - bh, bw * 0.32, bh * 0.4)
      g.fillStyle = 'rgba(255,238,208,0.6)'; g.fillRect(x + bw * 0.14, y - bh * 0.42, bw * 0.72, bh * 0.2)
      g.globalAlpha = 1
      x += bw * (1.16 + pick(id + 3) * 0.7)
    }
    g.fillStyle = '#e9a050'; g.fillRect(0, y, w, far * 0.03)
    g.fillStyle = '#20100e'; g.fillRect(0, y + far * 0.03, w, far * 0.09)
  })
  return c
}

export function paintBar(g, lay) {
  const { w, h, counter, front, floor, shelf } = lay, far = wall(w, h, lay)
  g.imageSmoothingQuality = 'high'
  g.save(); g.beginPath(); g.rect(0, 0, w, counter); g.clip()
  g.drawImage(far, 0, 0, w, h)
  // Lamps out of focus.
  for (let i = 0; i < 30; i++) {
    const x = pick(i + 11) * w, y = pick(i + 31) * counter * 0.94, r = h * (0.012 + pick(i + 51) * 0.034), hue = ['255,178,92', '255,122,72', '92,214,200', '255,224,170', '255,96,120'][Math.floor(pick(i + 71) * 5)]
    const l = g.createRadialGradient(x, y, r * 0.5, x, y, r)
    l.addColorStop(0, `rgba(${hue},${0.1 + pick(i + 91) * 0.16})`); l.addColorStop(0.86, `rgba(${hue},${0.16 + pick(i + 91) * 0.2})`); l.addColorStop(1, `rgba(${hue},0)`)
    g.fillStyle = l; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  }
  // A quiet place for the sign, and the edges fall into the dark.
  const { sign } = lay, hush = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  hush.addColorStop(0, 'rgba(12,6,10,0.86)'); hush.addColorStop(0.6, 'rgba(12,6,10,0.6)'); hush.addColorStop(1, 'rgba(12,6,10,0)')
  g.save(); g.translate(sign.x, sign.y); g.scale(Math.min(w * 0.6, sign.size * 7), sign.size * 2.3); g.fillStyle = hush; g.fillRect(-1, -1, 2, 2); g.restore()
  g.fillStyle = fade(g, 0, 0, w, 0, [0, 'rgba(8,4,8,0.72)'], [0.22, 'rgba(8,4,8,0)'], [0.78, 'rgba(8,4,8,0)'], [1, 'rgba(8,4,8,0.72)']); g.fillRect(0, 0, w, counter)
  g.fillStyle = fade(g, 0, counter * 0.86, 0, counter, [0, 'rgba(8,4,8,0)'], [1, 'rgba(8,4,8,0.55)']); g.fillRect(0, counter * 0.86, w, counter * 0.14)
  g.restore()

  // The counter: black stone, polished until the bar stands in it upside down.
  const n = makeNoise(11), stone = painted(280, 90, (x, y) => {
    const v = n.fine(x / 60, y / 18, 5), vein = Math.max(0, 1 - Math.abs(n.fine(x / 74 + 5, y / 22 + 3, 4) - 0.5) * 34)
    return [22 + v * 16 + vein * 62, 17 + v * 12 + vein * 44, 20 + v * 14 + vein * 34, 255]
  })
  g.drawImage(stone, 0, counter, w, front - counter)
  g.save(); g.beginPath(); g.rect(0, counter, w, front - counter); g.clip()
  g.globalAlpha = 0.34
  g.translate(0, counter * 2); g.scale(1, -1); g.drawImage(far, 0, 0, w, h)
  g.restore()
  g.fillStyle = fade(g, 0, counter, 0, front, [0, 'rgba(255,190,120,0.2)'], [0.05, 'rgba(10,5,8,0.15)'], [0.5, 'rgba(10,5,8,0.05)'], [1, 'rgba(6,3,6,0.66)']); g.fillRect(0, counter, w, front - counter)
  g.fillStyle = 'rgba(255,214,166,0.45)'; g.fillRect(0, counter - 0.5, w, 1)

  // The edge of the counter: a brass rail with room for a lamp for each note.
  const edge = Math.max(9, h * 0.026)
  g.fillStyle = fade(g, 0, front, 0, front + edge, [0, '#ffe9b0'], [0.14, '#d9a24a'], [0.5, '#8d5a1e'], [0.85, '#5a350f'], [1, '#c98f3d']); g.fillRect(0, front, w, edge)
  g.fillStyle = fade(g, 0, 0, w, 0, [0, 'rgba(10,4,4,0.7)'], [0.3, 'rgba(255,244,210,0.18)'], [0.5, 'rgba(10,4,4,0)'], [0.72, 'rgba(255,244,210,0.22)'], [1, 'rgba(10,4,4,0.7)']); g.fillRect(0, front, w, edge)
  g.fillStyle = fade(g, 0, front + edge, 0, h, [0, '#120908'], [0.3, '#3a1d13'], [1, '#170b09']); g.fillRect(0, front + edge, w, h)
  for (let i = 1; i < 14; i++) { g.fillStyle = 'rgba(8,3,3,0.7)'; g.fillRect((i / 14) * w, front + edge, 2, h) }

  if (lay.two) { // a glass shelf on brass brackets
    const deep = lay.scale * 0.1
    for (const x of [w * 0.09, w * 0.91]) { g.fillStyle = fade(g, x - 5, 0, x + 5, 0, [0, '#ffe3a0'], [0.4, '#c98f3d'], [1, '#5a350f']); g.fillRect(x - 4, shelf + deep * 0.4, 8, deep * 1.7) }
    g.fillStyle = fade(g, 0, shelf - deep, 0, shelf + deep * 0.7, [0, 'rgba(190,226,226,0.1)'], [1, 'rgba(190,226,226,0.26)']); g.fillRect(w * 0.03, shelf - deep, w * 0.94, deep * 1.7)
    g.fillStyle = fade(g, 0, shelf + deep * 0.7, 0, shelf + deep * 1.1, [0, '#e4fbf6'], [0.3, '#7fc3b8'], [1, '#1f5450']); g.fillRect(w * 0.03, shelf + deep * 0.7, w * 0.94, deep * 0.4)
  }
  // The round lights the glasses stand on, still off.
  for (const { x, y, tint } of lay.glasses) {
    const r = lay.scale * lay.disc, ry = r * SLANT * 1.15
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.ellipse(x, y + 2, r * 1.12, ry * 1.2, 0, 0, 7); g.fill()
    g.fillStyle = fade(g, x - r, 0, x + r, 0, [0, '#ffe6ab'], [0.35, '#c2893a'], [1, '#6a4114']); g.beginPath(); g.ellipse(x, y, r * 1.06, ry * 1.1, 0, 0, 7); g.fill()
    g.fillStyle = `rgb(${tint.map((v) => Math.round(34 + v * 0.16)).join(',')})`; g.beginPath(); g.ellipse(x, y, r * 0.96, ry * 0.97, 0, 0, 7); g.fill()
  }
}

// What a light under a glass does to its place: the disc, a pool on the stone
// with rays in it, and a shimmer on the wall. Drawn with `screen` over the bar.
export function paintLight(size, tint) {
  const c = document.createElement('canvas'), s = Math.ceil(size), g = c.getContext('2d'), [r, b, l] = tint
  c.width = s * 2
  c.height = s * 2
  g.translate(s, s)
  const air = g.createRadialGradient(0, -s * 0.22, 0, 0, -s * 0.22, s * 0.78)
  air.addColorStop(0, `rgba(${r},${b},${l},0.5)`); air.addColorStop(0.45, `rgba(${r},${b},${l},0.16)`); air.addColorStop(1, `rgba(${r},${b},${l},0)`)
  g.fillStyle = air; g.fillRect(-s, -s, s * 2, s * 2)
  g.save(); g.scale(1, 0.24)
  const pool = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.92)
  pool.addColorStop(0, `rgba(255,255,255,0.95)`); pool.addColorStop(0.2, `rgba(${r},${b},${l},0.85)`); pool.addColorStop(0.5, `rgba(${r},${b},${l},0.3)`); pool.addColorStop(1, `rgba(${r},${b},${l},0)`)
  g.fillStyle = pool; g.beginPath(); g.arc(0, 0, s * 0.92, 0, 7); g.fill()
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 26; i++) { // rays bent by the foot
    const a = (i / 26) * Math.PI * 2 + pick(i) * 0.2, far = s * (0.45 + pick(i + 7) * 0.42), wide = 0.02 + pick(i + 3) * 0.05
    const ray = g.createRadialGradient(0, 0, s * 0.2, 0, 0, far)
    ray.addColorStop(0, `rgba(${r},${b},${l},0.5)`); ray.addColorStop(1, `rgba(${r},${b},${l},0)`)
    g.fillStyle = ray; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, far, a - wide, a + wide); g.closePath(); g.fill()
  }
  g.restore()
  return c
}

// Letters bent from a glass tube.
export function neon(text, size, rgb, k) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = `600 ${size}px Poppins, sans-serif`
  g.font = font
  const wide = g.measureText(text).width, pad = size * 0.9
  c.width = Math.ceil((wide + pad * 2) * k)
  c.height = Math.ceil(size * 2.8 * k)
  g.scale(k, k)
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  const x = (wide + pad * 2) / 2, y = size * 1.4, [r, b, l] = rgb, tube = Math.max(1.6, size * 0.055)
  g.shadowColor = `rgba(${r},${b},${l},0.9)`
  for (const [blur, a] of [[size * 0.8, 0.5], [size * 0.3, 0.8]]) { g.shadowBlur = blur * k; g.strokeStyle = `rgba(${r},${b},${l},${a})`; g.lineWidth = tube * 1.5; g.strokeText(text, x, y) }
  g.shadowBlur = 0
  g.strokeStyle = `rgb(${r},${b},${l})`; g.lineWidth = tube * 1.35; g.strokeText(text, x, y)
  g.strokeStyle = `rgb(${[r, b, l].map((v) => Math.round(v + (255 - v) * 0.8)).join(',')})`; g.lineWidth = tube * 0.6; g.strokeText(text, x, y)
  return c
}
