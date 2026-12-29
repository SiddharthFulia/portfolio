// The calm version: one quiet drawing of all three bodies on a 2D canvas.
// Same grains, no motion, no WebGL. The Moon is caught as its edge lets go.
import { LIGHT } from './noise'
import palette from './palette'

const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const SHADES = 14

export default function drawStill(canvas, grains) {
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (!w || !h) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = w * dpr; canvas.height = h * dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.scale(dpr, dpr)
  const c = palette()
  const r = Math.min(w / 3.1, h / 2.5)
  // Where each body sits, relative to the middle of the box
  const spots = [
    { x: w / 2 - r * 0.42, y: h / 2 + r * 0.14, r: r * 0.98, dot: 1.5 },
    { x: w / 2 + r * 0.98, y: h / 2 - r * 0.66, r: r * 0.4, dot: 0.8 },
    { x: w / 2 + r * 1.02, y: h / 2 + r * 0.72, r: r * 0.36, dot: 0.7 },
  ]
  const ramp = (warm) => Array.from({ length: SHADES }, (_, i) => css(mix(c.dark, mix(c.lit, c.warm, warm * 0.62), i / (SHADES - 1))))
  const tones = [0, 0.45, 0.85].map(ramp)
  const glow = [css(c.ember), css(c.hot)]

  spots.forEach((s, b) => {
    const { pos, nrm, meta } = grains.bodies[b]
    const every = b === 0 ? 1 : 2
    const size = Math.max(s.dot, (s.r * 2.7) / Math.sqrt(grains.n / every))
    for (let i = 0; i < grains.n; i += every) {
      const nx = nrm[i * 4] / 127, ny = nrm[i * 4 + 1] / 127, nz = nrm[i * 4 + 2] / 127
      const thin = meta[i * 4 + 2] > 127
      const order = grains.seed[i * 4] / 65535, dice = grains.seed[i * 4 + 2] / 65535, dice2 = grains.seed[i * 4 + 3] / 65535
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]
      const away = b === 0 ? Math.max(0, 1 - order / 0.17) : 0
      if (!thin && nz < 0 && !away) continue
      // Ring grains behind the globe
      if (thin && b === 1 && z < 0 && x * x + y * y < 0.34) continue
      if (away) {
        const k = away * (0.1 + dice * dice2 * 0.9)
        x += k * 0.62 + Math.sin(y * 7) * k * 0.12; y += k * 0.4 + Math.sin(x * 8 + 1) * k * 0.14; z += k * 0.2
        ctx.fillStyle = glow[away > 0.25 && dice > 0.45 ? 1 : 0]
        ctx.globalAlpha = 1 - away * 0.55
      } else {
        const d = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
        const sun = (thin ? 0.35 + 0.65 * Math.abs(d) : Math.max(0, d)) * (meta[i * 4 + 3] / 255)
        const v = Math.min(1, sun ** 0.8 * (meta[i * 4] / 255) * 1.12)
        const warm = meta[i * 4 + 1] / 255
        ctx.fillStyle = tones[warm > 0.65 ? 2 : warm > 0.22 ? 1 : 0][Math.round(v * (SHADES - 1))]
        ctx.globalAlpha = 1
      }
      const g = size * (0.72 + 0.56 * dice2) * (away ? 0.8 : 1)
      ctx.fillRect(s.x + x * s.r, s.y - y * s.r, g, g)
    }
  })
}
