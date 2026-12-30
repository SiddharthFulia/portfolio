// The four halls. Somebody has walled up their great window with blocks of
// glass. What stands throws its colour on the floor, and every block that
// breaks lets the light of that hour in.
//
//   HALLS                      name, colours, the view outside
//   paintHall(g, view, hall, rows)      all that stands still, painted once
//   makeLight(view)            the light that falls in, on a small canvas
import { seeded } from '../../../components/arcade/canvasArt'
import { BRICK_GAP, BRICK_H, BRICK_LEFT, BRICK_TOP, BRICK_W, FLOOR, W } from './rules.js'
import { COLS } from './levels.js'

const down = (g, y, h, colors) => {
  const l = g.createLinearGradient(0, y, 0, y + h)
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c))
  return l
}
const soft = (g, x, y, r, rgb, strength) => {
  const l = g.createRadialGradient(x, y, 0, x, y, r)
  l.addColorStop(0, `rgba(${rgb},${strength})`)
  l.addColorStop(0.45, `rgba(${rgb},${strength * 0.36})`)
  l.addColorStop(1, `rgba(${rgb},0)`)
  g.fillStyle = l
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
// A line of hills, roofs or trees from left to right, filled down to `foot`.
const ridge = (g, x, w, foot, color, points) => {
  g.fillStyle = color
  g.beginPath()
  g.moveTo(x, foot)
  points.forEach(([at, y]) => g.lineTo(x + at * w, y))
  g.lineTo(x + w, foot)
  g.fill()
}
const hills = (seed, y, high, n = 60) => {
  const any = seeded(seed), a = any() * 6, b = any() * 6
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [t, y - high * (0.5 + 0.3 * Math.sin(a + t * 7.3) + 0.2 * Math.sin(b + t * 17))] })
}
const cloud = (g, x, y, w, color) => {
  g.fillStyle = color
  g.beginPath()
  for (const [dx, dy, r] of [[-0.36, 0, 0.07], [-0.2, -0.05, 0.12], [0.02, -0.1, 0.17], [0.22, -0.05, 0.12], [0.38, 0, 0.07]]) { g.moveTo(x + (dx + r) * w, y + dy * w); g.arc(x + dx * w, y + dy * w, r * w, 0, 7) }
  g.rect(x - 0.36 * w, y - 0.04 * w, 0.74 * w, 0.11 * w)
  g.fill()
}

/* What one sees through the gaps. It stays darker than the ball and calmer than
   the blocks, whatever the hour. */
const morning = (g, x, y, w, h) => {
  g.fillStyle = down(g, y, h, ['#2f3566', '#6b4a78', '#b4646a', '#d98a58']); g.fillRect(x, y, w, h)
  soft(g, x + w * 0.7, y + h * 0.8, w * 0.42, '255,214,140', 0.62)
  g.fillStyle = '#ffe6ae'; g.beginPath(); g.arc(x + w * 0.7, y + h * 0.8, 21, 0, 7); g.fill()
  for (const [a, b, c] of [[0.2, 0.3, 170], [0.47, 0.5, 130], [0.88, 0.24, 150]]) cloud(g, x + w * a, y + h * b, c, 'rgba(255,196,160,0.3)')
  ridge(g, x, w, y + h, '#7a4c68', hills(5, y + h * 0.9, h * 0.22))
  ridge(g, x, w, y + h, '#4a3458', hills(9, y + h * 0.98, h * 0.2))
}
const sea = (g, x, y, w, h) => {
  const line = y + h * 0.6
  g.fillStyle = down(g, y, h * 0.6, ['#1c5f8c', '#3b93ab', '#7fc3bd']); g.fillRect(x, y, w, h)
  for (const [a, b, c] of [[0.16, 0.28, 190], [0.56, 0.16, 160], [0.86, 0.36, 180]]) cloud(g, x + w * a, y + h * b, c, 'rgba(224,248,244,0.42)')
  g.fillStyle = down(g, line, h * 0.4, ['#2f8a9c', '#17536f', '#0f3c56']); g.fillRect(x, line, w, y + h - line)
  const any = seeded(4)
  g.fillStyle = 'rgba(200,246,238,0.32)'
  for (let i = 0; i < 90; i++) { const t = any() ** 1.6, wide = 6 + t * 26; g.fillRect(x + any() * (w - wide), line + 2 + t * (y + h - line - 4), wide, 0.8 + t) }
  g.fillStyle = '#eafaf3'; g.beginPath(); g.moveTo(x + w * 0.31, line - 1); g.lineTo(x + w * 0.31, line - 33); g.quadraticCurveTo(x + w * 0.345, line - 14, x + w * 0.342, line - 1); g.fill()
  g.fillStyle = '#c4e4de'; g.beginPath(); g.moveTo(x + w * 0.306, line - 1); g.lineTo(x + w * 0.306, line - 27); g.lineTo(x + w * 0.286, line - 1); g.fill()
  g.fillStyle = '#123a50'; g.beginPath(); g.moveTo(x + w * 0.28, line); g.lineTo(x + w * 0.352, line); g.lineTo(x + w * 0.338, line + 7); g.lineTo(x + w * 0.29, line + 7); g.fill()
}
const evening = (g, x, y, w, h) => {
  g.fillStyle = down(g, y, h, ['#33235c', '#732f6e', '#bd4a67', '#e8805a']); g.fillRect(x, y, w, h)
  soft(g, x + w * 0.28, y + h * 0.92, w * 0.4, '255,170,110', 0.5)
  for (const [a, b, c] of [[0.7, 0.4, 210], [0.38, 0.24, 140]]) cloud(g, x + w * a, y + h * b, c, 'rgba(255,150,140,0.24)')
  const any = seeded(21), roofs = [[0, y + h * 0.8]]
  for (let t = 0; t < 1;) {
    const wide = 0.02 + any() * 0.035, top = y + h * (0.86 - any() * 0.2), tower = any() > 0.72
    if (tower) roofs.push([t, top - h * 0.1], [t + wide / 2, top - h * 0.24], [t + wide, top - h * 0.1])
    else roofs.push([t, top], [t + wide * 0.5, top - (any() > 0.5 ? h * 0.05 : 0)], [t + wide, top])
    t += wide
  }
  ridge(g, x, w, y + h, '#4b2350', roofs.map(([t, v]) => [Math.min(1, t), v]))
  g.fillStyle = 'rgba(255,214,140,0.75)'
  for (let i = 0; i < 46; i++) g.fillRect(x + 6 + any() * (w - 12), y + h * (0.9 + any() * 0.08), 1.8, 2.4)
  g.strokeStyle = 'rgba(45,18,52,0.7)'; g.lineWidth = 1.6
  for (const [a, b, s] of [[0.52, 0.3, 7], [0.555, 0.24, 6], [0.58, 0.33, 5]]) { const px = x + w * a, py = y + h * b; g.beginPath(); g.moveTo(px - s, py - s * 0.4); g.quadraticCurveTo(px - s * 0.4, py - s * 0.5, px, py); g.quadraticCurveTo(px + s * 0.4, py - s * 0.5, px + s, py - s * 0.4); g.stroke() }
}
const moon = (g, x, y, w, h) => {
  g.fillStyle = down(g, y, h, ['#0b1238', '#182a62', '#33508c']); g.fillRect(x, y, w, h)
  const any = seeded(13)
  for (let i = 0; i < 120; i++) { g.globalAlpha = 0.25 + any() * 0.6; g.fillStyle = '#e8eeff'; g.beginPath(); g.arc(x + any() * w, y + any() ** 1.4 * h * 0.8, any() > 0.9 ? 1.5 : 0.8, 0, 7); g.fill() }
  g.globalAlpha = 1
  for (let i = 0; i < 46; i++) { // northern lights
    const t = i / 45, px = x + w * (0.03 + t * 0.5), py = y + h * (0.34 + 0.1 * Math.sin(t * 9) - t * 0.1), l = g.createLinearGradient(0, py, 0, py + h * 0.42)
    l.addColorStop(0, 'rgba(96,240,190,0)'); l.addColorStop(0.3, `rgba(96,240,190,${0.1 + 0.1 * Math.sin(t * 23) ** 2})`); l.addColorStop(1, 'rgba(90,150,240,0)')
    g.fillStyle = l; g.fillRect(px, py, w * 0.022, h * 0.42)
  }
  soft(g, x + w * 0.78, y + h * 0.34, 130, '190,210,255', 0.5)
  g.fillStyle = '#eef3ff'; g.beginPath(); g.arc(x + w * 0.78, y + h * 0.34, 27, 0, 7); g.fill()
  g.fillStyle = 'rgba(150,170,220,0.5)'
  for (const [a, b, r] of [[-9, -6, 5], [7, 4, 7], [-4, 11, 4], [10, -11, 3]]) { g.beginPath(); g.arc(x + w * 0.78 + a, y + h * 0.34 + b, r, 0, 7); g.fill() }
  ridge(g, x, w, y + h, '#223a72', Array.from({ length: 13 }, (_, i) => [i / 12, y + h * (i % 2 ? 0.66 : 0.88) - any() * h * 0.08]))
  ridge(g, x, w, y + h, '#141f4a', hills(3, y + h * 0.99, h * 0.16))
}

// `glass`: light, middle and shade of a block, by the hits it takes when new:
// the more, the deeper. `lit` is the light that comes in.
export const HALLS = [
  {
    name: 'Morning hall', hue: '#f3b14c', lit: '255,205,140', stone: ['#7a5278', '#432c58', '#21173a'], view: morning,
    glass: [['#fff0b8', '#ffc648', '#d98a1c'], ['#ffd09a', '#ff8d3a', '#c4520f'], ['#ffb0a0', '#f2564f', '#a81f33'], ['#ff9fc4', '#d5367c', '#861450'], ['#dfa2f2', '#9239b0', '#55186e'], ['#b4acff', '#5749c8', '#2c2184'], ['#a4c0f0', '#335a9e', '#152f62']],
  },
  {
    name: 'Sea hall', hue: '#3fc4c0', lit: '196,244,236', stone: ['#34778a', '#164656', '#0a2432'], view: sea,
    glass: [['#fbfff0', '#cdeeb4', '#84b86a'], ['#c8fff0', '#52dcb6', '#138a74'], ['#a6f0ff', '#1fb0d0', '#0a6a8c'], ['#a4cdff', '#2b7ae0', '#113f92'], ['#b2b4ff', '#4a4bd0', '#242386'], ['#c8a8f4', '#6a35ac', '#381668'], ['#9fb4d4', '#33507c', '#152744']],
  },
  {
    name: 'Evening hall', hue: '#f2708a', lit: '255,176,140', stone: ['#8c3c66', '#4e224f', '#260f30'], view: evening,
    glass: [['#fff2cf', '#ffd27c', '#e09a3a'], ['#ffd0b4', '#ff8562', '#cc4532'], ['#ffb4c8', '#ef4678', '#a01648'], ['#f8a6ee', '#c232ac', '#701264'], ['#d0a4ff', '#7e35d0', '#451484'], ['#b0a8f8', '#4c3cb4', '#251a70'], ['#a8b0dc', '#3a4488', '#1a204c']],
  },
  {
    name: 'Moon hall', hue: '#9d8cff', lit: '186,204,255', stone: ['#4b5a9e', '#232d64', '#101538'], view: moon,
    glass: [['#ffffff', '#dde6ff', '#9aa8d8'], ['#e6ecff', '#a9bcff', '#6178d0'], ['#d2f8ff', '#62c4ee', '#1f74ac'], ['#dcc6ff', '#9a6cf6', '#5530b4'], ['#f6b8f4', '#c247c8', '#6e1a7c'], ['#b0b4ff', '#4c50d0', '#232582'], ['#a0b4d8', '#3a4f88', '#182448']],
  },
]

/* ── What stands still ───────────────────────────── */
export const windowOf = (rows) => [BRICK_LEFT - 9, BRICK_TOP - 9, W - BRICK_LEFT * 2 + 18, rows * (BRICK_H + BRICK_GAP) + 14]

// Large blocks of stone, seen only by their joints.
function ashlar(g, x0, y0, x1, y1) {
  for (let y = y0, r = 0; y < y1; y += 58, r++) {
    g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x0, y, x1 - x0, 1.4)
    g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x0, y + 1.4, x1 - x0, 1)
    g.fillStyle = 'rgba(0,0,0,0.1)'
    for (let x = Math.floor(x0 / 132) * 132 + (r % 2) * 66; x < x1; x += 132) g.fillRect(x, y, 1.4, 58)
  }
}
// Three shallow arches under the window: enough to make the wall a wall, and
// nothing in it that could be taken for a ball.
function niches(g, hall, y) {
  const w = 216, gap = (W - 3 * w) / 4
  for (let i = 0; i < 3; i++) {
    const x = gap + i * (w + gap), r = w / 2, path = (grow) => { g.beginPath(); g.moveTo(x - grow, FLOOR); g.lineTo(x - grow, y + r); g.arc(x + r, y + r, r + grow, Math.PI, 0); g.lineTo(x + w + grow, FLOOR); g.closePath() }
    path(9); g.fillStyle = 'rgba(255,255,255,0.045)'; g.fill()
    g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.2; g.stroke()
    path(0); g.fillStyle = down(g, y, FLOOR - y, ['rgba(4,2,16,0.34)', 'rgba(4,2,16,0.14)', 'rgba(4,2,16,0.3)']); g.fill()
    g.save(); path(0); g.clip()
    path(0); g.strokeStyle = 'rgba(4,2,16,0.3)'; g.lineWidth = 16; g.stroke()
    g.restore()
    path(0.8); g.strokeStyle = `rgba(${hall.lit},0.16)`; g.lineWidth = 1.2; g.stroke()
  }
}
const arch = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w * 0.62); g.quadraticCurveTo(x, y + w * 0.12, x + w / 2, y); g.quadraticCurveTo(x + w, y + w * 0.12, x + w, y + w * 0.62); g.lineTo(x + w, y + h); g.closePath() }

// A tall narrow window of small coloured panes, in the aisles and above the beam.
function lancet(g, hall, x, y, w, h, seed) {
  g.fillStyle = 'rgba(0,0,0,0.42)'; arch(g, x - 7, y - 9, w + 14, h + 14); g.fill()
  g.fillStyle = `rgba(${hall.lit},0.24)`; arch(g, x - 3, y - 4, w + 6, h + 7); g.fill()
  g.save()
  arch(g, x, y, w, h); g.clip()
  const any = seeded(seed), across = 2, size = w / across
  for (let r = 0; r * size < h; r++) for (let c = 0; c < across; c++) {
    const [light, mid, deep] = hall.glass[Math.floor(any() * 5)]
    g.fillStyle = [mid, mid, light, deep][Math.floor(any() * 4)]
    g.globalAlpha = 0.24 + any() * 0.24
    g.fillRect(x + c * size, y + r * size, size - 1.6, size - 1.6)
  }
  g.globalAlpha = 1
  g.fillStyle = down(g, y, h, ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.42)'])
  g.fillRect(x, y, w, h)
  g.restore()
}

// A round pillar; `lit` is the side the window is on.
function pillar(g, hall, x, w, top, lit) {
  const [light, mid, dark] = hall.stone, l = g.createLinearGradient(lit < 0 ? x : x + w, 0, lit < 0 ? x + w : x, 0)
  l.addColorStop(0, light); l.addColorStop(0.16, light); l.addColorStop(0.5, mid); l.addColorStop(1, dark)
  g.fillStyle = l
  g.fillRect(x, top, w, FLOOR - top)
  g.fillStyle = 'rgba(0,0,0,0.16)'
  for (let k = 1; k < 4; k++) g.fillRect(x + (w * k) / 4 - 1, top, 2, FLOOR - top)
  for (const [y, h, out] of [[0, 15, 9], [15, 7, 4], [FLOOR - 24, 24, 9], [FLOOR - 34, 10, 4]]) {
    g.fillStyle = down(g, y, h, [light, mid, dark])
    g.fillRect(x - (lit < 0 ? 0 : out), y, w + out, h)
  }
}

export const AWAY = 300 // height of the vanishing point of the floor
const depth = (d) => 1 / (1 - 0.06 * d)
export const onFloor = (x, d) => [W / 2 + (x - W / 2) * depth(d), AWAY + (FLOOR - AWAY) * depth(d)]

export function paintHall(g, view, hall, rows) {
  const { left, right, top, bottom, w } = view, [light, mid, dark] = hall.stone, [wx, wy, ww, wh] = windowOf(rows)
  g.fillStyle = mid; g.fillRect(left, top, w, FLOOR - top)
  g.fillStyle = down(g, 0, FLOOR, [light, mid, mid, dark]); g.fillRect(left, 0, w, FLOOR)
  if (top < 0) { g.fillStyle = down(g, top, -top, [dark, mid]); g.fillRect(left, top, w, -top) }
  ashlar(g, left, Math.floor(top / 58) * 58, right, FLOOR)
  niches(g, hall, Math.max(338, wy + wh + 46))

  // Above the beam: only high windows see this much of the hall.
  for (let k = -3; k <= 3; k++) if (top < -70) lancet(g, hall, W / 2 + k * 118 - 27, -236, 54, 192, 40 + k)
  g.fillStyle = down(g, -16, 16, [light, mid, dark]); g.fillRect(left, -16, w, 16)
  g.fillStyle = `rgba(${hall.lit},0.75)`; g.fillRect(0, -2.4, W, 2.4)
  g.fillStyle = down(g, 0, 16, ['rgba(0,0,0,0.42)', 'rgba(0,0,0,0)']); g.fillRect(0, 0, W, 16)

  // The window: a deep frame, its lower edge in the light, and the view.
  g.fillStyle = dark; g.fillRect(wx - 11, wy - 11, ww + 22, wh + 22)
  g.fillStyle = light; g.fillRect(wx - 11, wy + wh + 1, ww + 22, 10)
  g.fillStyle = `rgba(${hall.lit},0.5)`; g.fillRect(wx - 11, wy + wh + 1, ww + 22, 1.6)
  g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(wx - 11, wy - 11, ww + 22, 1.4)
  g.save()
  g.beginPath(); g.rect(wx, wy, ww, wh); g.clip()
  hall.view(g, wx, wy, ww, wh)
  g.fillStyle = down(g, wy, 13, ['rgba(5,4,16,0.55)', 'rgba(5,4,16,0)']); g.fillRect(wx, wy, ww, 13)
  g.restore()

  // The aisles left and right, and the pillars the ball bounces off.
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : W, far = side < 0 ? left : right
    if (Math.abs(far - edge) > 14) {
      const l = g.createLinearGradient(edge, 0, far, 0)
      l.addColorStop(0, 'rgba(4,4,14,0.3)'); l.addColorStop(1, 'rgba(4,4,14,0.62)')
      g.fillStyle = l; g.fillRect(Math.min(edge, far), top, Math.abs(far - edge), FLOOR - top)
    }
    for (let at = 0, k = 0; at < Math.abs(far - edge); at += 92, k++) {
      const x = edge + side * at, near = side < 0 ? x - 34 : x
      if (Math.abs(far - edge) - at > 60) lancet(g, hall, side < 0 ? x - 82 : x + 44, 84, 38, 380, 70 + k * 3 + side)
      pillar(g, hall, near, 34, 0, -side)
    }
    const l = g.createLinearGradient(edge, 0, edge - side * 18, 0)
    l.addColorStop(0, 'rgba(0,0,0,0.42)'); l.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = l; g.fillRect(Math.min(edge, edge - side * 18), 0, 18, FLOOR)
    g.fillStyle = `rgba(${hall.lit},0.8)`; g.fillRect(side < 0 ? -2.4 : W, 0, 2.4, FLOOR)
  }

  // The floor: polished slabs that come towards us.
  g.fillStyle = down(g, FLOOR, Math.max(60, bottom - FLOOR), [mid, dark, '#07060f']); g.fillRect(left, FLOOR, w, bottom - FLOOR)
  g.save()
  g.beginPath(); g.rect(left, FLOOR, w, bottom - FLOOR); g.clip()
  g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.6
  for (let x = -1200; x <= 2000; x += 80) { g.beginPath(); g.moveTo(...onFloor(x, 0)); g.lineTo(...onFloor(x, 14)); g.stroke() }
  for (let d = 1; d < 14; d++) { const y = onFloor(0, d)[1]; g.beginPath(); g.moveTo(left, y); g.lineTo(right, y); g.stroke() }
  g.restore()
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(left, FLOOR - 1.4, w, 1.4)
  g.fillStyle = `rgba(${hall.lit},0.32)`; g.fillRect(left, FLOOR, w, 1.4)
}

/* ── The light that falls in ─────────────────────── */
// `open(r, c)` is 0 for a block that stands and 1 for a gap; `glass(r, c)` the
// colour of the block.
export function makeLight(view) {
  const c = document.createElement('canvas'), k = 0.8
  let g = null
  return {
    paint(hall, rows, open, glass) {
      const w = Math.ceil(view.w * k), h = Math.ceil(view.h * k)
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; g = c.getContext('2d') }
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, w, h)
      g.setTransform(k, 0, 0, k, -view.left * k, -view.top * k)
      g.globalCompositeOperation = 'lighter'
      const deep = Math.min(rows * 0.95, 0.94 * (1 - (FLOOR - AWAY) / (view.bottom - AWAY)) / 0.06)
      const [, wy, , wh] = windowOf(rows), sill = wy + wh + 1, falls = new Path2D(), rays = [], patch = `rgba(${hall.lit},0.5)`, beam = g.createLinearGradient(0, sill, 0, FLOOR)
      falls.rect(view.left, sill, view.w, FLOOR - sill)
      beam.addColorStop(0, `rgba(${hall.lit},0.06)`); beam.addColorStop(0.5, `rgba(${hall.lit},0.036)`); beam.addColorStop(1, `rgba(${hall.lit},0.012)`)
      for (let r = 0; r < rows; r++) for (let col = 0; col < COLS; col++) {
        const x = BRICK_LEFT + col * (BRICK_W + BRICK_GAP) - 2, y = BRICK_TOP + r * (BRICK_H + BRICK_GAP), light = open(r, col)
        const d0 = ((rows - 1 - r) / rows) * deep + 0.02, d1 = d0 + (deep / rows) * 0.86
        // The sun stands to the left: the light leans to the right on its way down.
        const lean = 16 + (rows - r) * 7, a = onFloor(x + lean + 3, d0), b = onFloor(x + lean + 59, d0), e = onFloor(x + lean + 59, d1), f = onFloor(x + lean + 3, d1)
        g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...e); g.lineTo(...f)
        if (light < 1) { g.globalAlpha = 0.3 * (1 - light); g.fillStyle = glass(r, col); g.fill() }
        if (light > 0) { g.globalAlpha = light; g.fillStyle = patch; g.fill(); rays.push([light, x, y, onFloor(x + lean, d1), onFloor(x + lean + 62, d1)]) }
      }
      g.save()
      g.clip(falls)
      g.fillStyle = beam
      for (const [light, x, y, e, f] of rays) { g.globalAlpha = light; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 62, y); g.lineTo(...f); g.lineTo(...e); g.fill() }
      g.restore()
      g.globalAlpha = 1
    },
    draw(ctx, strength) {
      if (!g) return
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = strength
      ctx.drawImage(c, view.left, view.top, view.w, view.h)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    },
  }
}
