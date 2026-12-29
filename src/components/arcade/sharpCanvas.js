// Draws a game in its own units (W x H) at the size the board really has on
// screen, so a big board is sharp and not a small picture blown up.
//
//   useEffect(() => sharpCanvas(canvasRef.current, W, H, redraw), [])
//
// The game keeps drawing in 0..W and 0..H and never reads canvas.width.
// Resizing clears a canvas, so a game that does not draw every frame passes
// `redraw`. A game that calls setTransform() itself has to start from the
// scale in `canvas.dataset.k`. Returns the clean-up.

const MOST = 2.4e6 // pixels: a 4K window must not cost more than it shows

export default function sharpCanvas(canvas, W, H, redraw) {
  if (!canvas) return undefined
  const fit = () => {
    const wide = canvas.clientWidth
    if (!wide) return
    const k = Math.min((wide / W) * Math.min(window.devicePixelRatio || 1, 2), Math.sqrt(MOST / (W * H)))
    const w = Math.round(W * k), h = Math.round(H * k)
    if (canvas.width === w && canvas.height === h) return
    canvas.width = w
    canvas.height = h
    canvas.dataset.k = w / W
    canvas.getContext('2d').setTransform(w / W, 0, 0, h / H, 0, 0)
    redraw?.()
  }
  fit()
  const seen = new ResizeObserver(fit)
  seen.observe(canvas)
  return () => seen.disconnect()
}
