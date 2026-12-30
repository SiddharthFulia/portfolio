// What the canvas games share when they draw: words, light, still pictures,
// pixel art and sparks.
//
// A board is drawn at the size it has on screen (sharpCanvas.js), so all sizes
// here are in the units of the game. Anything that is the same in every frame
// is painted once and then copied: a big board has to stay at 60 frames.

// Canvas pixels per unit of the game.
const scaleOf = (ctx) => Number(ctx.canvas.dataset.k) || 1

const sheet = (w, h, k = 1) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * k))
  c.height = Math.max(1, Math.round(h * k))
  const g = c.getContext('2d')
  g.setTransform(c.width / w, 0, 0, c.height / h, 0, 0)
  return [c, g]
}

// The same row of numbers in 0..1 every time: stars, tufts of grass, windows.
export const seeded = (seed) => () => {
  seed = (seed * 16807 + 11) % 2147483647
  return seed / 2147483647
}

// Words are never below 12 px on screen, however small the board is.
export const textSize = (ctx, size) => Math.max(size, 12 * Math.min(window.devicePixelRatio || 1, 2) / scaleOf(ctx))
export const boardFont = (ctx, size, weight = 700) => `${weight} ${textSize(ctx, size)}px Poppins, sans-serif`

// Words on the board: dark edge, centred on x, and never over the side. A board
// that begins left of 0 says so in canvas.dataset.left.
export const say = (ctx, text, x, y, color, size = 15, weight = 700) => {
  ctx.font = boardFont(ctx, size, weight)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const half = ctx.measureText(text).width / 2 + 6, from = Number(ctx.canvas.dataset.left) || 0, to = from + ctx.canvas.width / scaleOf(ctx)
  const at = Math.max(from + half, Math.min(to - half, x))
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(3, size / 5)
  ctx.strokeStyle = 'rgba(4,5,14,0.75)'
  ctx.strokeText(text, at, y)
  ctx.fillStyle = color
  ctx.fillText(text, at, y)
}

// A still picture behind the game, painted once per board size.
//   const sky = backdrop((g) => { … in units of the game … })
//   each frame: sky(ctx, W, H)
export const backdrop = (paint) => {
  let own = null
  return (ctx, W, H) => {
    const { width, height } = ctx.canvas
    if (own?.width !== width || own.height !== height) {
      const g = sheet(W, H, width / W)
      own = g[0]
      paint(g[1])
    }
    ctx.drawImage(own, 0, 0, W, H)
  }
}

// Small pictures that are used again and again, each painted once per board size.
//   const stamp = stamps()
//   stamp(ctx, 'brick-3', x, y, 58, 22, (g) => { … from 0,0 to 58,22 … })
export const stamps = () => {
  let k = 0
  const made = new Map()
  return (ctx, key, x, y, w, h, paint) => {
    if (k !== scaleOf(ctx)) { k = scaleOf(ctx); made.clear() }
    let c = made.get(key)
    if (!c) {
      const s = sheet(w, h, k)
      c = s[0]
      paint(s[1])
      made.set(key, c)
    }
    // On whole canvas pixels, or the copy would be a little soft.
    ctx.drawImage(c, Math.round(x * k) / k, Math.round(y * k) / k, c.width / k, c.height / k)
  }
}

// Soft light around x, y. `color` is #rrggbb.
const lamps = new Map()
export const glow = (ctx, x, y, r, color, strength = 1) => {
  let c = lamps.get(color)
  if (!c) {
    const s = sheet(64, 64)
    c = s[0]
    const g = s[1].createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, color)
    g.addColorStop(0.35, `${color}66`)
    g.addColorStop(1, `${color}00`)
    s[1].fillStyle = g
    s[1].fillRect(0, 0, 64, 64)
    lamps.set(color, c)
  }
  const was = ctx.globalAlpha
  ctx.globalAlpha = was * strength
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2)
  ctx.globalAlpha = was
}

// Stars of three sizes, for a backdrop.
export const stars = (g, w, h, count, seed = 7, tints = ['#ffffff', '#cdd8ff', '#ffe9c9']) => {
  const next = seeded(seed)
  for (let i = 0; i < count; i++) {
    const x = next() * w, y = next() * h, big = next()
    const r = big > 0.94 ? 1.5 : big > 0.7 ? 0.95 : 0.6
    g.globalAlpha = 0.25 + next() * 0.6
    g.fillStyle = tints[Math.floor(next() * tints.length)]
    if (big > 0.94) glow(g, x, y, 7, g.fillStyle, 0.5)
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  g.globalAlpha = 1
}

// Pixel art. A row holds the left half of the figure and is mirrored, unless
// `whole` is set; each letter is a colour of `colours`, a dot is empty.
export const pixelArt = (rows, colours, whole = false) => {
  const full = whole ? rows : rows.map((r) => r + [...r].reverse().join(''))
  const [c, g] = sheet(full[0].length, full.length)
  full.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!colours[ch]) return
    g.fillStyle = colours[ch]
    g.fillRect(x, y, 1, 1)
  }))
  return c
}

// Pixel art centred on x, y with `unit` game units per pixel, edges kept crisp.
export const putPixels = (ctx, art, x, y, unit) => {
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(art, x - art.width * unit / 2, y - art.height * unit / 2, art.width * unit, art.height * unit)
  ctx.imageSmoothingEnabled = true
}

// Sparks flying apart in a flash, for t from 0 to 1.
export const burst = (ctx, x, y, t, size, color, sparks = 10) => {
  if (t < 0 || t >= 1) return
  const out = 1 - (1 - t) ** 3
  glow(ctx, x, y, size * (0.5 + out * 0.7), color, (1 - t) * 0.8)
  ctx.globalAlpha = 1 - t
  ctx.fillStyle = color
  for (let i = 0; i < sparks; i++) {
    const a = (i / sparks) * Math.PI * 2 + (i % 3) * 0.25
    const d = size * out * (0.55 + ((i * 7) % 5) / 9)
    const s = Math.min(5, size * 0.12) * (1 - t) + 0.6
    ctx.fillRect(x + Math.cos(a) * d - s / 2, y + Math.sin(a) * d - s / 2, s, s)
  }
  ctx.globalAlpha = 1
}
