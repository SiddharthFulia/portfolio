// The wall behind the cartridge: pieces of the game's own art, painted in
// shades of the stage colour. Two sheets slide past like a conveyor.
import { artFor } from './art'
import { DRAW_ONCE } from './cart'
import { paletteFor, tonal } from './palettes'

// x, y (0..1 of the sheet), radius (of its shorter side), turn, which piece
const WIDE = [
  [0.035, 0.2, 0.15, -0.3, 0], [0.3, 0.13, 0.085, 0.5, 1], [0.255, 0.86, 0.16, 0.25, 0], [0.02, 0.8, 0.1, -0.6, 2],
  [0.665, 0.2, 0.11, 0.3, 2], [0.97, 0.13, 0.13, -0.25, 1], [0.745, 0.84, 0.13, -0.35, 1], [0.985, 0.72, 0.16, 0.4, 0], [0.4, 0.42, 0.06, 0.9, 2], [0.615, 0.6, 0.06, -0.7, 0],
]
const TALL = [
  [0.95, 0.1, 0.17, 0.35, 0], [0.04, 0.3, 0.15, -0.3, 1], [0.95, 0.36, 0.13, -0.5, 2], [0.02, 0.5, 0.11, 0.5, 2],
  [0.93, 0.68, 0.16, 0.3, 1], [0.03, 0.86, 0.18, -0.2, 0], [0.9, 0.95, 0.12, 0.6, 0],
]

export function drawScenery(canvas, game, theme, w, h, bleed) {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  const W = Math.round(w * (1 + bleed * 2) * dpr), H = Math.round(h * dpr)
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
  const c = canvas.getContext('2d', DRAW_ONCE), { bits } = artFor(game.slug), p = tonal(paletteFor(game.slug), theme)
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H)
  const tall = w < 1180, side = tall ? w : Math.min(w, h)
  for (const [x, y, r, rot, i] of tall ? TALL : WIDE) {
    c.save(); c.translate((x + bleed) * w * dpr, y * H); c.rotate(rot); c.scale(r * side * dpr, r * side * dpr)
    bits[i % bits.length](c, p); c.restore()
  }
}
