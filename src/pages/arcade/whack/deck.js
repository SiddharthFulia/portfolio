// The deck of the ship: planks, hatches, the rail and the sea behind it. All of
// it lies in one drawing of w x h pixels that shows 25 hatches; before the ship
// sails into the squall the picture is the part around the first nine, larger.
import { makeNoise, painted, smooth } from '../../../components/arcade/noise'
import { pick } from '../../../components/arcade/scenery'

const TAU = Math.PI * 2
const oval = (g, x, y, rx, ry, turn = 0, a = 0, b = TAU) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, a, b) }
const fade = (g, x0, y0, x1, y1, ...stops) => {
  const l = g.createLinearGradient(x0, y0, x1, y1)
  stops.forEach(([at, c]) => l.addColorStop(at, c))
  return l
}

// Where everything is. `near` is the part of the drawing that fills the stage at first.
export function layDeck(w, h) {
  const rail = Math.max(48, h * 0.185), side = Math.max(12, w * 0.045)
  const px = (w - 2 * side) / 5, py = (h - rail - h * 0.03) / 5
  const s = Math.min(px * 0.97, py * 1.08) / 120
  const holes = Array.from({ length: 25 }, (_, i) => [side + px * ((i % 5) + 0.5), rail + py * (Math.floor(i / 5) + 0.755)])
  const k = Math.min(w / (px * 3.12), h / (py * 3.04 + rail * 0.9)), nw = w / k, nh = h / k
  return { w, h, rail, side, px, py, s, holes, sea: rail * 0.56, posts: Math.max(4, Math.round(w / (px * 0.98))), near: { k, x: (w - nw) / 2, y: rail + py * 3.03 - nh, w: nw, h: nh } }
}
// Which hatch is meant by a spot of the drawing.
export function holeAt(lay, x, y, wide) {
  const c = Math.floor((x - lay.side) / lay.px), r = Math.floor((y - lay.rail) / lay.py)
  const [a, b] = wide ? [0, 4] : [1, 3], col = Math.max(a, Math.min(b, c)), row = Math.max(0, Math.min(wide ? 4 : 2, r))
  return row * 5 + col
}

let grain = null
const wood = () => {
  if (grain) return grain
  const n = makeNoise(5), knots = Array.from({ length: 9 }, (_, i) => [pick(i + 40) * 700, pick(i + 60) * 190, 5 + pick(i + 80) * 7])
  grain = painted(700, 190, (x, y) => {
    let bend = 0, eye = 0
    for (const [kx, ky, r] of knots) {
      const dx = (x - kx) / 3.4, dy = y - ky, d = Math.hypot(dx, dy) / r
      if (d < 4) { bend += Math.sign(dy) * r * 0.85 * Math.exp(-d * 1.1); eye = Math.max(eye, 1 - smooth(0.4, 1.1, d)) }
    }
    const yy = y - bend + n(x / 150, y / 50) * 9
    const streak = n.fine(x / 95, yy / 2.7, 4), wide = n(x / 210 + 9, yy / 11), pore = n(x / 13, yy / 0.9) > 0.8 ? 0.13 : 0
    const v = Math.max(0, streak * 0.75 + wide * 0.35 - pore - eye * 0.5)
    return [150 + v * 88, 104 + v * 80, 66 + v * 66, 255]
  })
  return grain
}

function planks(g, lay) {
  const { w, h, rail, py } = lay, high = py / 3.1, img = wood()
  g.fillStyle = '#b98556'
  g.fillRect(0, rail * 0.9, w, h)
  for (let r = 0, y = rail - high * 0.3; y < h; r++, y += high) {
    let x = -pick(r + 3) * lay.px * 2.4
    for (let c = 0; x < w; c++) {
      const id = r * 31 + c, long = lay.px * (2.1 + pick(id) * 1.6), tone = pick(id + 9)
      const sw = Math.min(690, (long / high) * 26), sx = pick(id + 5) * (700 - sw), sy = Math.floor(pick(id + 7) * 160)
      g.drawImage(img, sx, sy, sw, 28, x, y, long, high)
      g.fillStyle = tone < 0.5 ? `rgba(86,46,24,${(0.5 - tone) * 0.42})` : `rgba(255,226,178,${(tone - 0.5) * 0.36})`
      g.fillRect(x, y, long, high)
      // Rounded a little by a hundred years of scrubbing.
      g.fillStyle = fade(g, 0, y, 0, y + high, [0, 'rgba(255,240,208,0.34)'], [0.16, 'rgba(255,240,208,0.05)'], [0.75, 'rgba(60,28,14,0)'], [1, 'rgba(60,28,14,0.32)'])
      g.fillRect(x, y, long, high)
      const nail = high * 0.05
      for (const nx of [x + high * 0.22, x + long - high * 0.22]) for (const ny of [y + high * 0.28, y + high * 0.72]) {
        g.fillStyle = 'rgba(50,24,12,0.6)'; oval(g, nx, ny, nail * 1.25, nail * 1.25); g.fill()
        g.fillStyle = 'rgba(214,160,106,0.75)'; oval(g, nx, ny + nail * 0.3, nail * 0.8, nail * 0.7); g.fill()
      }
      g.fillStyle = 'rgba(38,18,12,0.82)'
      g.fillRect(x + long - high * 0.02, y, high * 0.045, high)
      x += long
    }
    g.fillStyle = 'rgba(34,17,14,0.85)'
    g.fillRect(0, y - high * 0.025, w, high * 0.055)
    g.fillStyle = 'rgba(255,236,200,0.22)'
    g.fillRect(0, y + high * 0.032, w, high * 0.022)
  }
}

// Water that stands on the wood, with the sky in it.
function puddle(g, x, y, r, seed) {
  const n = 9, spots = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = r * (0.7 + pick(seed + i) * 0.45); return [x + Math.cos(a) * k * 1.9, y + Math.sin(a) * k * 0.5] })
  const mid = (i) => { const [a, b] = [spots[i % n], spots[(i + 1) % n]]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
  const round = () => { g.beginPath(); g.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...spots[i], ...mid(i)); g.closePath() }
  g.save()
  round(); g.strokeStyle = 'rgba(70,34,20,0.16)'; g.lineWidth = r * 0.22; g.stroke()
  g.fillStyle = 'rgba(74,36,20,0.4)'; g.fill(); g.clip()
  const sky = g.createLinearGradient(x - r, y - r * 0.5, x + r, y + r * 0.5)
  sky.addColorStop(0, 'rgba(255,240,206,0.62)'); sky.addColorStop(0.28, 'rgba(196,226,226,0.3)'); sky.addColorStop(0.5, 'rgba(130,180,190,0.06)'); sky.addColorStop(1, 'rgba(130,180,190,0.16)')
  g.fillStyle = sky; g.fillRect(x - r * 2.4, y - r, r * 4.8, r * 2)
  g.strokeStyle = 'rgba(255,250,232,0.7)'; g.lineWidth = Math.max(0.6, r * 0.05); g.lineCap = 'round'
  oval(g, x - r * 0.4, y - r * 0.08, r * 0.8, r * 0.18, -0.06, Math.PI * 1.05, Math.PI * 1.6); g.stroke()
  g.restore()
}

const BRASS = [[0, '#fff3c0'], [0.22, '#eebf5c'], [0.5, '#b9802c'], [0.75, '#7c4c17'], [1, '#d9a24a']]

export function hatch(g, x, y, s, open = true) {
  g.save()
  g.translate(x, y); g.scale(s, s)
  const dark = g.createRadialGradient(7, 9, 30, 7, 9, 74)
  dark.addColorStop(0, 'rgba(32,12,10,0.62)'); dark.addColorStop(0.62, 'rgba(32,12,10,0.34)'); dark.addColorStop(1, 'rgba(32,12,10,0)')
  g.save(); g.translate(0, 5); g.scale(1, 0.42); g.fillStyle = dark; g.fillRect(-90, -90, 190, 190); g.restore()
  g.fillStyle = '#5b3310'; oval(g, 0, 6.5, 55.5, 19); g.fill()
  g.fillStyle = fade(g, -50, 0, 50, 8, [0, '#c08a3b'], [0.4, '#8d5a1f'], [1, '#53300d']); oval(g, 0, 4.5, 55.5, 19); g.fill()
  g.fillStyle = fade(g, -46, -16, 42, 16, ...BRASS); oval(g, 0, 0, 55.5, 19); g.fill()
  g.strokeStyle = 'rgba(255,248,214,0.75)'; g.lineWidth = 1.1; oval(g, 0, 0.6, 54.4, 18, 0, Math.PI * 0.95, Math.PI * 1.7); g.stroke()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.26, bx = Math.cos(a) * 49.4, by = Math.sin(a) * 15.8
    g.fillStyle = 'rgba(70,38,8,0.75)'; oval(g, bx + 0.5, by + 0.7, 2.7, 1.8); g.fill()
    g.fillStyle = '#ffe49a'; oval(g, bx - 0.2, by - 0.2, 2, 1.25); g.fill()
  }
  if (open) {
    // The wall of the shaft behind, then the water that slaps in it.
    g.save()
    oval(g, 0, 0, 43, 12.5); g.fillStyle = '#071a20'; g.fill(); g.clip()
    g.fillStyle = fade(g, 0, -12, 0, 4, [0, '#7a4a20'], [0.6, '#3f2412'], [1, '#1a1210']); g.fillRect(-44, -13, 88, 18)
    g.strokeStyle = 'rgba(18,8,6,0.7)'; g.lineWidth = 1
    for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 10, -13); g.lineTo(i * 9.4, 2); g.stroke() }
    g.fillStyle = fade(g, -34, -4, 34, 12, [0, '#2f8c96'], [0.4, '#135560'], [1, '#062a33']); oval(g, 0, 8, 42, 11); g.fill()
    g.strokeStyle = 'rgba(190,244,240,0.55)'; g.lineWidth = 1.1
    oval(g, -11, 4.6, 17, 3, 0, Math.PI * 0.95, Math.PI * 1.75); g.stroke()
    oval(g, 16, 6.4, 10, 1.9, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke()
    g.restore()
    g.strokeStyle = 'rgba(50,26,6,0.85)'; g.lineWidth = 1.6; oval(g, 0, 0, 43, 12.5); g.stroke()
  } else lid(g)
  g.restore()
}

// The cover of a hatch, in the units of the hatch.
export function lid(g) {
  g.fillStyle = '#4a2811'; oval(g, 0, 0, 49, 15.6); g.fill()
  g.save()
  oval(g, 0, -3.4, 49, 15.6); g.fillStyle = '#a8683a'; g.fill(); g.clip()
  for (let i = -4; i <= 4; i++) {
    g.fillStyle = i % 2 ? '#b87545' : '#9d5f34'; g.fillRect(i * 11 - 5.5, -22, 11, 40)
    g.fillStyle = 'rgba(40,18,8,0.75)'; g.fillRect(i * 11 - 6, -22, 1, 40)
  }
  g.fillStyle = fade(g, -40, -16, 40, 12, [0, 'rgba(255,232,190,0.5)'], [0.5, 'rgba(255,232,190,0)'], [1, 'rgba(40,16,8,0.45)']); g.fillRect(-50, -20, 100, 34)
  g.fillStyle = fade(g, -48, 0, 48, 0, ...BRASS); g.fillRect(-50, -6.6, 100, 5.6)
  g.restore()
  g.strokeStyle = fade(g, -46, -16, 42, 16, ...BRASS); g.lineWidth = 3; oval(g, 0, -3.4, 48, 15); g.stroke()
  g.strokeStyle = '#5a350d'; g.lineWidth = 3.4; oval(g, 0, -1.6, 8, 4.4); g.stroke()
  g.strokeStyle = '#ffd98a'; g.lineWidth = 1.8; oval(g, -0.3, -2.4, 8, 4.4); g.stroke()
}

function rope(g, points, wide) {
  g.lineCap = g.lineJoin = 'round'
  const line = () => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
  g.strokeStyle = '#6d4a26'; g.lineWidth = wide; line()
  g.strokeStyle = '#d8b27a'; g.lineWidth = wide * 0.66; line()
  g.strokeStyle = 'rgba(96,62,28,0.85)'; g.lineWidth = wide * 0.66
  g.setLineDash([wide * 0.16, wide * 0.42]); line(); g.setLineDash([])
}

function coil(g, x, y, r) {
  g.fillStyle = 'rgba(36,14,8,0.4)'; oval(g, x + r * 0.16, y + r * 0.16, r * 1.12, r * 0.5); g.fill()
  for (let i = 0; i < 4; i++) {
    const k = r * (1 - i * 0.2), pts = Array.from({ length: 41 }, (_, j) => { const a = (j / 40) * TAU + i; return [x + Math.cos(a) * k, y - i * r * 0.05 + Math.sin(a) * k * 0.42] })
    rope(g, pts, r * 0.24)
  }
  rope(g, [[x + r * 0.9, y + r * 0.1], [x + r * 1.5, y + r * 0.32], [x + r * 1.9, y + r * 0.2]], r * 0.2)
}

function barrel(g, x, y, r) {
  g.fillStyle = 'rgba(36,14,8,0.42)'; oval(g, x + r * 0.4, y + r * 0.1, r * 1.2, r * 0.42); g.fill()
  const high = r * 2.1
  g.beginPath(); g.moveTo(x - r * 0.82, y - high); g.quadraticCurveTo(x - r * 1.2, y - high / 2, x - r * 0.82, y); g.quadraticCurveTo(x, y + r * 0.42, x + r * 0.82, y); g.quadraticCurveTo(x + r * 1.2, y - high / 2, x + r * 0.82, y - high); g.closePath()
  g.fillStyle = fade(g, x - r, 0, x + r, 0, [0, '#c98a4e'], [0.3, '#a5642f'], [0.7, '#6d3b1a'], [1, '#3f1f0e']); g.fill()
  g.save(); g.clip()
  g.strokeStyle = 'rgba(40,18,8,0.5)'; g.lineWidth = r * 0.04
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * r * 0.24, y - high); g.quadraticCurveTo(x + i * r * 0.36, y - high / 2, x + i * r * 0.24, y + r * 0.3); g.stroke() }
  g.strokeStyle = fade(g, x - r, 0, x + r, 0, [0, '#e2e6ea'], [0.3, '#8b929c'], [1, '#33373e']); g.lineWidth = r * 0.17
  for (const v of [0.16, 0.8]) { g.beginPath(); g.moveTo(x - r * 1.2, y - high * (1 - v)); g.quadraticCurveTo(x, y - high * (1 - v) + r * 0.46, x + r * 1.2, y - high * (1 - v)); g.stroke() }
  g.restore()
  g.fillStyle = '#7a4522'; oval(g, x, y - high, r * 0.82, r * 0.3); g.fill()
  g.fillStyle = fade(g, x - r, y - high, x + r, y - high, [0, '#d99e60'], [1, '#8a5228']); oval(g, x, y - high, r * 0.7, r * 0.23); g.fill()
}

function railing(g, lay) {
  const { w, rail, sea, posts } = lay, u = rail / 100, top = sea, foot = rail * 0.98
  // Rigging that goes up into the sails.
  g.lineCap = 'round'
  for (const at of [0.3, 0.7]) {
    const x = w * at, lines = [-46, -23, 0, 23, 46].map((d) => [x + d * u * 1.35, x + d * u * 0.55])
    g.strokeStyle = '#3b2a20'; g.lineWidth = 2.6 * u
    for (const [a, b] of lines) { g.beginPath(); g.moveTo(a, top + 4 * u); g.lineTo(b, -4 * u); g.stroke() }
    g.strokeStyle = '#6e5239'; g.lineWidth = 1.5 * u
    for (let i = 0; i < 5; i++) { const f = i / 4.4; g.beginPath(); g.moveTo(lines[0][0] + (lines[0][1] - lines[0][0]) * f, top * (1 - f)); g.quadraticCurveTo(x, top * (1 - f) + 2.4 * u, lines[4][0] + (lines[4][1] - lines[4][0]) * f, top * (1 - f)); g.stroke() }
  }
  // Painted boards under the cap.
  g.fillStyle = fade(g, 0, top, 0, foot, [0, '#123b4a'], [0.25, '#1f5a69'], [0.8, '#174756'], [1, '#0b2630'])
  g.fillRect(0, top + 6 * u, w, foot - top - 6 * u)
  g.fillStyle = 'rgba(4,16,22,0.55)'
  g.fillRect(0, top + 25 * u, w, 1.5 * u)
  g.fillStyle = 'rgba(180,232,236,0.16)'
  g.fillRect(0, top + 26.5 * u, w, 1.2 * u)
  g.fillStyle = '#d8b15e'
  g.fillRect(0, top + 15 * u, w, 2.4 * u)
  g.fillStyle = 'rgba(60,34,6,0.6)'
  g.fillRect(0, top + 17.4 * u, w, 0.9 * u)
  for (let i = 0; i <= posts; i++) {
    const x = (i / posts) * w, b = 7 * u
    g.fillStyle = 'rgba(4,14,20,0.4)'; g.fillRect(x + b * 0.4, top + 7 * u, b * 1.5, foot - top - 7 * u)
    g.fillStyle = fade(g, x - b, 0, x + b, 0, [0, '#3a8390'], [0.3, '#25616f'], [1, '#0f333f'])
    g.fillRect(x - b, top + 6 * u, b * 2, foot - top - 6 * u)
  }
  // The cap: red wood under ten coats of varnish.
  g.fillStyle = 'rgba(4,14,20,0.5)'; g.fillRect(0, top + 8 * u, w, 5 * u)
  g.fillStyle = fade(g, 0, top - 6 * u, 0, top + 9 * u, [0, '#f2b27a'], [0.14, '#c0683a'], [0.5, '#8f3f22'], [0.55, '#6e2c18'], [1, '#431710'])
  g.fillRect(0, top - 6 * u, w, 15 * u)
  g.fillStyle = 'rgba(255,236,204,0.75)'; g.fillRect(0, top - 5.4 * u, w, 1.1 * u)
  g.fillStyle = 'rgba(255,214,170,0.28)'
  for (let i = 0; i < 26; i++) { const x = pick(i + 300) * w; g.fillRect(x, top - 3 * u + pick(i + 330) * 4 * u, 20 * u + pick(i + 360) * 60 * u, 0.7 * u) }
  // Belaying pins with their ropes.
  for (let i = 0; i < posts; i++) {
    const x = ((i + 0.5) / posts) * w
    if (i % 2) { lantern(g, x, top + 12 * u, u); continue }
    for (const d of [-16, 0, 16]) {
      const X = x + d * u
      if (d) rope(g, Array.from({ length: 17 }, (_, j) => { const a = (j / 16) * TAU; return [X + Math.sin(a) * 6 * u, top + (22 - Math.cos(a) * 13) * u] }), 2.7 * u)
      g.fillStyle = fade(g, X - 2 * u, 0, X + 2 * u, 0, [0, '#ffe7b0'], [0.4, '#c98f3a'], [1, '#6b4313'])
      g.beginPath(); g.roundRect(X - 1.5 * u, top - 16 * u, 3 * u, 32 * u, 1.5 * u); g.fill()
      oval(g, X, top - 16 * u, 2.6 * u, 3.4 * u); g.fill()
    }
  }
  // The beam at the foot and the shade the whole rail throws on the deck.
  g.fillStyle = fade(g, 0, foot - 7 * u, 0, foot + 3 * u, [0, '#c98d55'], [0.4, '#8c5730'], [1, '#4a2713'])
  g.fillRect(0, foot - 7 * u, w, 10 * u)
  g.fillStyle = fade(g, 0, foot + 3 * u, 0, foot + 34 * u, [0, 'rgba(38,16,18,0.66)'], [0.45, 'rgba(38,16,18,0.3)'], [1, 'rgba(38,16,18,0)'])
  g.fillRect(0, foot + 3 * u, w, 31 * u)
}

function lantern(g, x, y, u) {
  g.strokeStyle = '#4b3212'; g.lineWidth = 1.6 * u
  g.beginPath(); g.moveTo(x, y - 6 * u); g.lineTo(x, y + 2 * u); g.stroke()
  const light = g.createRadialGradient(x, y + 14 * u, 0, x, y + 14 * u, 30 * u)
  light.addColorStop(0, 'rgba(255,196,92,0.5)'); light.addColorStop(1, 'rgba(255,196,92,0)')
  g.fillStyle = light; g.fillRect(x - 30 * u, y - 16 * u, 60 * u, 60 * u)
  g.fillStyle = fade(g, x - 6 * u, 0, x + 6 * u, 0, [0, '#ffe9ad'], [0.5, '#ffc255'], [1, '#d6822a'])
  g.beginPath(); g.roundRect(x - 5.5 * u, y + 6 * u, 11 * u, 15 * u, 2.4 * u); g.fill()
  g.fillStyle = '#fff8dc'; oval(g, x - 0.6 * u, y + 14 * u, 1.9 * u, 4 * u); g.fill()
  g.fillStyle = fade(g, x - 8 * u, 0, x + 8 * u, 0, ...BRASS)
  g.beginPath(); g.moveTo(x - 7.5 * u, y + 7 * u); g.lineTo(x - 3 * u, y + 1 * u); g.lineTo(x + 3 * u, y + 1 * u); g.lineTo(x + 7.5 * u, y + 7 * u); g.closePath(); g.fill()
  g.fillRect(x - 7 * u, y + 20 * u, 14 * u, 3.4 * u)
  g.fillRect(x - 0.7 * u, y + 7 * u, 1.4 * u, 13 * u)
}

// Everything that stands still. Above the rail it is left open for the sea.
export function paintDeck(g, lay, covered) {
  const { w, h, rail, px, py, s, holes, side } = lay
  planks(g, lay)
  for (let i = 0; i < 16; i++) {
    const c = i % 4, r = Math.floor(i / 4)
    if (pick(i + 21) > 0.35) puddle(g, side + px * (c + 1 + (pick(i + 2) - 0.5) * 0.3), rail + py * (r + 0.93 + pick(i + 4) * 0.16), 15 * s + pick(i + 6) * 20 * s, i * 13)
  }
  coil(g, side + px * 3.0, rail + py * 1.99, 25 * s)
  coil(g, side + px * 1.02, rail + py * 3.99, 25 * s)
  coil(g, side + px * 4.96, rail + py * 2.98, 23 * s)
  // Sun from the upper left, the shade of the rigging across the wood.
  g.save()
  g.beginPath(); g.rect(0, rail, w, h); g.clip()
  g.lineCap = 'round'
  for (const [x0, lean] of [[w * 0.2, 0.62], [w * 0.62, 0.62]]) for (const [wide, a] of [[7, 0.05], [4, 0.07]]) {
    g.strokeStyle = `rgba(44,18,20,${a})`; g.lineWidth = wide * s
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(x0 + i * px * 0.1, rail); g.lineTo(x0 + i * px * 0.2 + h * lean, h); g.stroke() }
    for (let i = 1; i < 12; i++) { const f = i / 12, y = rail + (h - rail) * f; g.beginPath(); g.moveTo(x0 + h * lean * f, y); g.lineTo(x0 + px * (0.4 + 0.4 * f) + h * lean * f, y + 4 * s); g.stroke() }
  }
  const sun = g.createRadialGradient(w * 0.16, rail, 0, w * 0.16, rail, Math.hypot(w, h) * 0.95)
  sun.addColorStop(0, 'rgba(255,216,140,0.42)'); sun.addColorStop(0.36, 'rgba(255,200,130,0.12)'); sun.addColorStop(0.62, 'rgba(60,22,40,0.08)'); sun.addColorStop(1, 'rgba(38,14,40,0.5)')
  g.fillStyle = sun; g.fillRect(0, rail, w, h)
  g.restore()
  railing(g, lay)
  barrel(g, side * 0.42, rail + py * 0.62, 21 * s)
  barrel(g, w - side * 0.36, rail + py * 0.5, 23 * s)
  barrel(g, w - side * 1.2, rail + py * 0.3, 17 * s)
  holes.forEach(([x, y], i) => hatch(g, x, y, s, !covered(i)))
}

// The strip of world behind the rail. `tilt` is the roll of the ship, `rough`
// how far the squall has come, 0 to 1.
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
export function drawSea(g, lay, t, tilt, rough) {
  const { w, sea } = lay, line = sea * (0.6 + tilt * 0.12)
  g.fillStyle = fade(g, 0, 0, 0, line, [0, mix([96, 178, 214], [64, 78, 104], rough)], [0.55, mix([196, 222, 214], [112, 124, 142], rough)], [1, mix([255, 214, 156], [168, 164, 160], rough)])
  g.fillRect(0, 0, w, sea)
  const sx = w * 0.17, sy = line - sea * 0.3
  const sun = g.createRadialGradient(sx, sy, 0, sx, sy, sea * 1.9)
  sun.addColorStop(0, `rgba(255,250,224,${1 - rough * 0.75})`); sun.addColorStop(0.1, `rgba(255,238,184,${0.85 - rough * 0.6})`); sun.addColorStop(1, 'rgba(255,214,150,0)')
  g.fillStyle = sun; g.fillRect(0, 0, sx + sea * 2, sea)
  // Banks of cloud, low and dark once the wind gets up.
  for (let i = 0; i < 7; i++) {
    const x = ((pick(i + 70) * 1.4 * w + t * 0.004 * (1 + rough * 3)) % (w * 1.5)) - w * 0.25, y = line * (0.2 + pick(i + 80) * 0.5), r = sea * (0.5 + pick(i + 90) * 0.8)
    const c = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    c.addColorStop(0, rough > 0.5 ? `rgba(70,80,102,${0.3 + rough * 0.4})` : `rgba(255,246,232,${0.7 - rough * 0.5})`); c.addColorStop(1, 'rgba(255,246,232,0)')
    g.save(); g.translate(x, y); g.scale(r * 2.6, r * 0.4); g.fillStyle = c; g.fillRect(-1, -1, 2, 2); g.restore()
  }
  g.fillStyle = mix([112, 142, 160], [92, 102, 122], rough)
  g.beginPath(); g.moveTo(w * 0.78, line + 1); g.quadraticCurveTo(w * 0.81, line - sea * 0.12, w * 0.84, line - sea * 0.13); g.quadraticCurveTo(w * 0.88, line - sea * 0.24, w * 0.91, line - sea * 0.1); g.quadraticCurveTo(w * 0.95, line - sea * 0.06, w * 0.98, line + 1); g.fill()
  g.fillStyle = fade(g, 0, line, 0, sea, [0, mix([132, 196, 196], [92, 116, 132], rough)], [0.3, mix([48, 142, 158], [44, 76, 96], rough)], [1, mix([14, 88, 110], [16, 44, 62], rough)])
  g.fillRect(0, line, w, sea - line + 1)
  for (let r = 0; r < 6; r++) {
    const f = r / 6, y = line + (sea - line) * (f * f * 0.85 + 0.04), step = sea * (0.5 + f * 1.4), go = t * (0.006 + f * 0.014)
    g.strokeStyle = `rgba(240,252,250,${0.16 + f * 0.24 + rough * 0.18})`; g.lineWidth = Math.max(0.6, sea * 0.014 * (1 + f * 1.6))
    g.beginPath()
    for (let x = -step + (go % step); x < w + step; x += step) {
      const up = Math.sin(t / 700 + x / step + r * 2) * sea * 0.012 * (1 + rough * 2)
      g.moveTo(x, y + up); g.quadraticCurveTo(x + step * 0.22, y + up - sea * 0.05 * (0.5 + f) * (1 + rough), x + step * 0.44, y + up)
    }
    g.stroke()
  }
  g.fillStyle = `rgba(255,236,186,${0.75 * (1 - rough)})`
  for (let i = 0; i < 26; i++) {
    const f = (i / 26), y = line + (sea - line) * f, wide = sea * (0.1 + f * 0.5) * (0.5 + 0.5 * Math.sin(t / 240 + i * 2.3))
    g.fillRect(sx - wide / 2 + Math.sin(i * 5 + t / 900) * sea * 0.24 * f, y, wide, Math.max(0.7, sea * 0.016))
  }
}

// Signal flags on a line along the upper edge: the round is won. `come` is how far
// the line has been let down, over 1 for a moment, `t` the time for the wind.
const FLAGS = [['#d8343f', '#fff6de'], ['#1f4f9e', '#ffd23f'], ['#fff6de', '#1f4f9e'], ['#ffc02e', '#d8343f'], ['#1c8a6a', '#fff6de']]
export function bunting(g, w, h, come, t) {
  const high = Math.max(26, Math.min(58, h * 0.085)), n = Math.max(7, Math.round(w / (high * 1.15))), each = w / n
  const rope = (x) => { const half = ((x / w) * 2) % 1; return -high * 0.1 + high * 1.1 * half * (1 - half) - (1 - come) * high * 2.4 }
  g.strokeStyle = 'rgba(58,32,16,0.9)'; g.lineWidth = Math.max(1.5, high * 0.05); g.lineJoin = 'round'
  g.beginPath(); for (let i = 0; i <= n * 3; i++) g.lineTo((i / (n * 3)) * w, rope((i / (n * 3)) * w)); g.stroke()
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * each, [a, b] = FLAGS[i % FLAGS.length], half = each * 0.4, wind = Math.sin(t / 330 - i * 0.8) * high * 0.09
    g.save()
    g.translate(x, rope(x))
    g.beginPath(); g.moveTo(-half, 0); g.lineTo(half, 0); g.quadraticCurveTo(half * 0.5 + wind * 0.4, high * 0.55, wind, high); g.quadraticCurveTo(-half * 0.5 + wind * 0.4, high * 0.55, -half, 0); g.closePath()
    g.fillStyle = a; g.fill()
    g.strokeStyle = 'rgba(40,18,14,0.55)'; g.lineWidth = Math.max(1, high * 0.03); g.stroke()
    g.clip()
    g.fillStyle = b
    if (i % 3 === 0) g.fillRect(-half, high * 0.3, half * 2, high * 0.2)
    else if (i % 3 === 1) { oval(g, wind * 0.3, high * 0.32, high * 0.14, high * 0.14); g.fill() } else g.fillRect(-half * 0.2 + wind * 0.3, 0, half * 0.4, high)
    g.fillStyle = `rgba(255,255,255,${0.1 + 0.1 * Math.sin(t / 330 - i * 0.8)})`; g.fillRect(-half, 0, half, high)
    g.restore()
  }
}
