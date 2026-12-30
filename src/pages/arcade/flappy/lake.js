// The lake: one evening, one night and the morning after it. The further the
// bird gets, the later it is. Sky, hills and shore are painted once per hour
// and copied; only the water moves by itself.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { pick, wrap } from '../../../components/arcade/scenery'
import { GOAL, WATER } from './rules.js'

export const SHORE = 498
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// sky from top to horizon · hills from far to near · the mist between them ·
// the water from the shore to the front · paper and wood of the lanterns
export const HOURS = [
  { from: 0,  sky: ['#35397a', '#a5528f', '#f58a72', '#ffd195'], hills: ['#b56a93', '#7d4a83', '#472f68'], mist: '#f7a58b', water: ['#e2958a', '#75508c', '#241f52'], paper: ['#d9b9bd', '#a37e95'], wood: '#3b1733', lamp: { x: 0.74, y: 400, r: 44, color: '#fff0c2', halo: '#ffb765' }, cloud: ['#ffc9a3', '#8f4c87'], stars: 0 },
  { from: 8,  sky: ['#191f57', '#553784', '#b25592', '#f29a92'], hills: ['#734b93', '#4a3777', '#28235a'], mist: '#b9659a', water: ['#a75f97', '#4c3c80', '#171841'], paper: ['#b9a3c4', '#7b6796'], wood: '#2c1638', lamp: null, cloud: ['#d77f9f', '#4a3179'], stars: 45 },
  { from: 18, sky: ['#070d2e', '#112a5a', '#26588a', '#74a8bd'], hills: ['#2f5a84', '#1d3f69', '#0f2549'], mist: '#4d8aaa', water: ['#3d7596', '#1b426d', '#091433'], paper: ['#9fb4cb', '#5d7799'], wood: '#16203f', lamp: { x: 0.7, y: 132, r: 30, color: '#f6f3df', halo: '#a9cfe6' }, cloud: ['#3d6e95', '#173762'], stars: 130 },
  { from: 32, sky: ['#040820', '#0a2140', '#11485a', '#2c8078'], hills: ['#1c5160', '#12374b', '#081e33'], mist: '#2c7f7b', water: ['#23716f', '#123f55', '#050d22'], paper: ['#93bdb8', '#4d7f86'], wood: '#0d2338', lamp: null, cloud: ['#1d5a66', '#0c2c42'], stars: 170, aurora: true },
  { from: GOAL, sky: ['#39559b', '#8f7cbd', '#f0a0ad', '#ffe0ba'], hills: ['#9d86b8', '#6f6aa6', '#474d87'], mist: '#f5bcb8', water: ['#ecb4b6', '#8a78ac', '#37457f'], paper: ['#efd3d6', '#b79bb6'], wood: '#4a2347', lamp: { x: 0.32, y: 440, r: 34, color: '#fff6d8', halo: '#ffcf9d' }, cloud: ['#ffd3c4', '#a184bb'], stars: 12 },
  { from: 70, sky: ['#3f9bd4', '#83c9e6', '#c9ecea', '#fff2cc'], hills: ['#93c6cd', '#63a5b3', '#357c92'], mist: '#dcf2e4', water: ['#b3e0e0', '#55a7b8', '#1c6a86'], paper: ['#fff1dc', '#d9c3b4'], wood: '#7a2836', lamp: { x: 0.76, y: 150, r: 34, color: '#fffbe6', halo: '#fff0b5' }, cloud: ['#ffffff', '#bfe0ea'], stars: 0 },
]
export const hourOf = (score) => HOURS.findLastIndex((h) => score % 100 >= h.from)

/* ── The sky ───────────────────────────────────────── */
function puffs(g, x, y, w, h, [light, shade], seed) {
  // A long flat cloud, lit from below where the light is.
  const next = seeded(seed)
  for (const [color, dy, strong] of [[shade, -h * 0.35, 0.5], [light, h * 0.2, 0.55]]) {
    for (let i = 0; i < 16; i++) {
      const at = next() * 2 - 1, r = h * (1.1 - Math.abs(at) * 0.75) * (0.7 + next() * 0.6)
      g.save()
      g.translate(x + at * w, y + dy + (next() - 0.5) * h * 0.5)
      g.scale(4.2, 1)
      glow(g, 0, 0, r, color, strong)
      g.restore()
    }
  }
}

function aurora(g, view) {
  const next = seeded(23)
  g.globalCompositeOperation = 'lighter'
  for (const [y, color, high] of [[250, '#2fd6a0', 210], [190, '#38b9d8', 170], [150, '#8d63e0', 120]]) {
    const a = next() * 6, b = next() * 6
    for (let x = view.left; x < view.right; x += 5) {
      const foot = y + Math.sin(x / 118 + a) * 34 + Math.sin(x / 47 + b) * 10
      const strong = 0.05 + 0.13 * (0.5 + 0.5 * Math.sin(x / 71 + b * 2)) * (0.6 + 0.4 * Math.sin(x / 9 + a))
      const c = g.createLinearGradient(0, foot - high, 0, foot + 14)
      c.addColorStop(0, `${color}00`); c.addColorStop(0.85, color); c.addColorStop(1, `${color}00`)
      g.globalAlpha = Math.max(0, strong)
      g.fillStyle = c
      g.fillRect(x, foot - high, 5.4, high + 14)
    }
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
}

function paintSky(g, view, n) {
  const { sky, lamp, cloud, stars, aurora: lights } = HOURS[n], next = seeded(41)
  const c = g.createLinearGradient(0, view.top, 0, SHORE)
  sky.forEach((color, i) => c.addColorStop([0, 0.42, 0.76, 1][i], color))
  g.fillStyle = c
  g.fillRect(view.left, view.top, view.w, view.h)
  g.fillStyle = '#ffffff'
  for (let i = 0; i < stars * view.w / 480; i++) {
    const y = next() ** 1.5 * 380, big = next()
    g.globalAlpha = (0.25 + next() * 0.65) * (1 - y / 460)
    g.beginPath(); g.arc(view.left + next() * view.w, y, big > 0.95 ? 1.5 : big > 0.7 ? 0.9 : 0.55, 0, 7); g.fill()
  }
  g.globalAlpha = 1
  if (lights) aurora(g, view)
  if (lamp) {
    const x = view.left + view.w * lamp.x
    glow(g, x, lamp.y, 330, lamp.halo, 0.55)
    glow(g, x, lamp.y, 120, lamp.halo, 0.8)
    g.fillStyle = lamp.color
    g.beginPath(); g.arc(x, lamp.y, lamp.r, 0, 7); g.fill()
    if (n === 2) { // the seas of the moon
      g.fillStyle = 'rgba(120,150,175,0.28)'
      for (const [dx, dy, r] of [[-9, -7, 8], [6, 4, 10], [-6, 13, 5], [13, -12, 4]]) { g.beginPath(); g.arc(x + dx, lamp.y + dy, r, 0, 7); g.fill() }
    }
  }
  const many = Math.max(3, Math.round(view.w / 210))
  for (let i = 0; i < many; i++) puffs(g, view.left + (i + next() * 0.8) * view.w / many, 120 + next() * 250, 70 + next() * 80, 9 + next() * 10, cloud, 100 + i * 17)
}

/* ── Hills and shore: strips that repeat ───────────── */
const LAYERS = [
  { wide: 1500, high: 250, slow: 0.03 },
  { wide: 1300, high: 180, slow: 0.07 },
  { wide: 1200, high: 96, slow: 0.16 },
]
const ridge = (layer, x) => {
  const { wide, high } = LAYERS[layer], a = (x / wide) * Math.PI * 2
  if (layer === 0) return high * (0.5 + 0.2 * Math.sin(a * 2 + 1) + 0.15 * Math.sin(a * 5 + 2.2) + 0.09 * Math.abs(Math.sin(a * 6.5)) + 0.03 * Math.sin(a * 17))
  if (layer === 1) return high * (0.46 + 0.22 * Math.sin(a * 3 + 4) + 0.12 * Math.sin(a * 7 + 0.4) + 0.04 * Math.sin(a * 19))
  return high * (0.34 + 0.15 * Math.sin(a * 2 + 2) + 0.1 * Math.sin(a * 5 + 5) + 0.05 * Math.sin(a * 11))
}

function pine(g, x, y, h) {
  g.beginPath()
  g.moveTo(x, y - h)
  for (let i = 1; i <= 4; i++) { const w = h * 0.075 * i + 1; g.lineTo(x + w * 1.25, y - h + h * i / 4.4); g.lineTo(x + w * 0.62, y - h + h * i / 4.4) }
  g.lineTo(x + 1, y + 2); g.lineTo(x - 1, y + 2)
  for (let i = 4; i >= 1; i--) { const w = h * 0.075 * i + 1; g.lineTo(x - w * 0.62, y - h + h * i / 4.4); g.lineTo(x - w * 1.25, y - h + h * i / 4.4) }
  g.closePath()
  g.fill()
}

function house(g, x, y, w, h, wall, lit) {
  g.fillStyle = wall
  g.fillRect(x, y - h, w, h + 3)
  g.beginPath(); g.moveTo(x - 4, y - h); g.lineTo(x + w * 0.5, y - h - w * 0.42); g.lineTo(x + w + 4, y - h); g.fill()
  for (let i = 0; i < Math.floor(w / 9); i++) {
    glow(g, x + 6 + i * 9, y - h * 0.5, 10, '#ffb84d', 0.55 * lit)
    g.fillStyle = '#ffe1a0'
    g.globalAlpha = 0.35 + 0.65 * lit
    g.fillRect(x + 4 + i * 9, y - h * 0.5 - 3, 4, 5.5)
    g.globalAlpha = 1
  }
}

function paintLayer(g, layer, n) {
  const { hills, mist, stars } = HOURS[n], { wide, high } = LAYERS[layer], next = seeded(layer * 77 + 5), color = hills[layer]
  const c = g.createLinearGradient(0, 0, 0, high)
  c.addColorStop(0, color); c.addColorStop(0.35, color); c.addColorStop(1, layer === 2 ? color : mist)
  g.fillStyle = c
  g.beginPath(); g.moveTo(-6, high + 2)
  for (let x = -6; x <= wide + 6; x += 3) g.lineTo(x, high - ridge(layer, x))
  g.lineTo(wide + 6, high + 2); g.fill()
  if (layer === 0) return
  // The strip is painted a little further on both sides, so no tree is cut.
  const many = layer === 1 ? 190 : 120
  for (let i = 0; i < many; i++) {
    const x = next() * wide, h = layer === 1 ? 6 + next() * 9 : 15 + next() * 26
    if (layer === 2 && x > 380 && x < 640) continue
    g.fillStyle = color
    for (const turn of [-wide, 0, wide]) if (x + turn > -30 && x + turn < wide + 30) pine(g, x + turn, high - ridge(layer, x) + 3, h)
  }
  if (layer === 2) {
    const lit = stars ? 1 : n ? 0.25 : 0.7
    for (const [x, w, h] of [[398, 27, 13], [440, 20, 17], [470, 36, 12], [520, 22, 20], [552, 30, 13], [596, 21, 15]]) house(g, x, high - 9 - pick(x) * 7, w, h, color, lit)
    g.fillStyle = color
    g.fillRect(-6, high - 11, wide + 12, 13)
  }
}

/* ── All of it ─────────────────────────────────────── */
export function makeLake(view, canvas) {
  let strips = {}, scale = 0, ready = -1
  const strip = (layer, n) => {
    const key = `${layer}-${n}`
    if (!strips[key]) {
      const { wide, high } = LAYERS[layer], k = canvas.width / view.w, c = document.createElement('canvas')
      c.width = Math.ceil(wide * k) + 1
      c.height = Math.ceil(high * k)
      const g = c.getContext('2d')
      g.scale(k, k)
      paintLayer(g, layer, n)
      strips[key] = c
    }
    return strips[key]
  }
  // Where a strip ends and starts again, both pieces are cut at the same whole pixel of the screen:
  // while the next hour fades in, an overlap or a gap would show as an upright line.
  const hills = (ctx, n, far) => {
    const shift = ctx.getTransform().e
    LAYERS.forEach(({ wide, high, slow }, layer) => {
      const c = strip(layer, n), from = -wrap(calm.matches ? 0 : far * slow, wide) + Math.floor(view.left / wide) * wide
      for (let x = from; x < view.right; x += wide) {
        const at = x * scale + shift, cut = Math.ceil(at), w = Math.ceil(at + wide * scale) - cut
        if (x + wide > view.left) ctx.drawImage(c, cut - at, 0, w, c.height, (cut - shift) / scale, SHORE + 2 - high, w / scale, c.height / scale)
      }
    })
  }
  const paint = (ctx, n, far) => {
    view.stamp(ctx, `sky${n % 2}`, n, (g) => paintSky(g, view, n))
    hills(ctx, n, far)
    const { water, lamp } = HOURS[n], c = ctx.createLinearGradient(0, SHORE, 0, Math.max(view.bottom, 660))
    c.addColorStop(0, water[0]); c.addColorStop(0.32, water[1]); c.addColorStop(1, water[2])
    ctx.fillStyle = c
    ctx.fillRect(view.left, SHORE, view.w, view.bottom - SHORE)
    if (!lamp) return
    // The light of sun and moon lies on the water in short strokes.
    const x = view.left + view.w * lamp.x
    ctx.fillStyle = lamp.color
    for (let y = SHORE + 3, i = 0; y < view.bottom; y += 7 + i * 0.5, i++) {
      const w = (lamp.r * 0.55 + i * 2.4) * (0.55 + 0.45 * pick(i + 3))
      ctx.globalAlpha *= 0.93
      ctx.beginPath(); ctx.ellipse(x + (pick(i) - 0.5) * 22, y, w, 1.5 + i * 0.09, 0, 0, 7); ctx.fill()
    }
  }

  return {
    // Hour `a`, and over it hour `b` as far as `t` (0 to 1).
    draw(ctx, a, b, t, far, time) {
      const now = canvas.width / view.w
      if (now !== scale) { scale = now; strips = {}; ready = -1 }
      paint(ctx, a, far)
      ctx.globalAlpha = 1
      if (t > 0) { ctx.globalAlpha = t; paint(ctx, b, far); ctx.globalAlpha = 1 }
      // Small waves: the nearer, the longer and the faster.
      ctx.fillStyle = '#ffffff'
      const span = view.w + 160
      for (let i = 0; i < 46; i++) {
        const deep = pick(i + 5) ** 1.3, y = SHORE + 6 + deep * (view.bottom - SHORE - 6)
        const x = view.left - 80 + wrap(pick(i) * span - far * (0.2 + deep * 0.9) - (calm.matches ? 0 : time * 5), span)
        ctx.globalAlpha = 0.05 + 0.1 * pick(i + 60)
        ctx.beginPath(); ctx.ellipse(x, y, 10 + deep * 34, 0.7 + deep * 1.3, 0, 0, 7); ctx.fill()
      }
      ctx.globalAlpha = 1
      for (const key in strips) { const n = +key.split('-')[1]; if (n !== a && n !== b && n !== (a + 1) % HOURS.length) delete strips[key] }
    },
    // Paints the next hour ahead of time, one part per call.
    prepare(ctx, n) {
      for (let layer = 0; layer < 3; layer++) if (!strips[`${layer}-${n}`]) { strip(layer, n); return }
      if (ready === n) return
      ready = n
      ctx.globalAlpha = 0
      view.stamp(ctx, `sky${n % 2}`, n, (g) => paintSky(g, view, n))
      ctx.globalAlpha = 1
    },
  }
}

/* ── What floats on it ─────────────────────────────── */
export function drawLeaf(ctx, x, y, size, flower) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size * 0.34)
  ctx.fillStyle = 'rgba(6,14,34,0.35)'
  ctx.beginPath(); ctx.arc(0.08, 0.28, 1.03, 0, 7); ctx.fill()
  ctx.fillStyle = '#2f7f6b'
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1, 0.5, Math.PI * 2 + 0.06); ctx.fill()
  ctx.fillStyle = '#4fa983'
  ctx.beginPath(); ctx.moveTo(-0.05, -0.05); ctx.arc(-0.05, -0.05, 0.84, 0.62, Math.PI * 2 - 0.1); ctx.fill()
  ctx.restore()
  if (!flower) return
  ctx.save()
  ctx.translate(x - size * 0.2, y - size * 0.16)
  for (const [a, color] of [[-1.05, '#f7a9c4'], [1.05, '#f7a9c4'], [-0.55, '#ffc7d9'], [0.55, '#ffc7d9'], [0, '#ffe3ec']]) {
    ctx.fillStyle = color
    ctx.beginPath(); ctx.ellipse(Math.sin(a) * size * 0.2, -Math.cos(a) * size * 0.2, size * 0.1, size * 0.24, a, 0, 7); ctx.fill()
  }
  ctx.restore()
}

// Rings on the water, seen from the side.
export function drawRing(ctx, x, y, r, strength, width = 1.6) {
  ctx.globalAlpha = strength
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = width
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, 7); ctx.stroke()
  ctx.globalAlpha = 1
}
export const FRONT = WATER + 4
