// A drawing kept as a picture, so gradients and soft edges cost nothing while
// the game runs. `draw(ctx)` paints around 0,0 in the units of the game; `k` is
// the scale of the canvas (sharpCanvas leaves it in canvas.dataset.k).
export function sprite(k, w, h, draw) {
  const img = document.createElement('canvas')
  img.width = Math.max(1, Math.ceil(w * k))
  img.height = Math.max(1, Math.ceil(h * k))
  const ctx = img.getContext('2d')
  ctx.scale(k, k)
  ctx.translate(w / 2, h / 2)
  draw(ctx)
  return { img, w, h }
}

export const put = (ctx, s, x, y) => ctx.drawImage(s.img, x - s.w / 2, y - s.h / 2, s.w, s.h)

// The same turned (`angle`) or mirrored (`flip`).
export const putTurned = (ctx, s, x, y, angle, flip = 1) => {
  ctx.save()
  ctx.translate(x, y)
  if (angle) ctx.rotate(angle)
  if (flip < 0) ctx.scale(-1, 1)
  ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h)
  ctx.restore()
}

// Always the same "random" numbers for a tile, so a meadow does not flicker.
export const speck = (a, b, c = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453
  return n - Math.floor(n)
}
