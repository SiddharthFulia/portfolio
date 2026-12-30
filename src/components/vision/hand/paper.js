// A canvas in CSS pixels that stays sharp and follows the size of its box.
//   const { ctx, W, H } = clean(canvas)
export function clean(canvas, wipe = true) {
  const W = canvas.clientWidth, H = canvas.clientHeight, k = Math.min(2, window.devicePixelRatio || 1)
  const w = Math.round(W * k), h = Math.round(H * k), ctx = canvas.getContext('2d')
  const fresh = canvas.width !== w || canvas.height !== h
  if (fresh) { canvas.width = w; canvas.height = h }
  ctx.setTransform(k, 0, 0, k, 0, 0)
  if (wipe && !fresh) ctx.clearRect(0, 0, W, H)
  return { ctx, W, H, fresh }
}
