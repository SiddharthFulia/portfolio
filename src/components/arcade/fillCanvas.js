// For a scene without a fixed shape: the canvas is as large as its box and is
// drawn in the pixels of the page, sharp on a dense screen.
//
//   useEffect(() => fillCanvas(canvasRef.current, (w, h, k) => { … }), [])
//
// `onSize` gets the room and the scale `k` (for sprites) at the start and each
// time the window changes. A changed size clears the picture, so a game that
// does not draw every frame draws in there. Returns the clean-up.

const MOST = 2.4e6 // pixels: a 4K window must not cost more than it shows

export default function fillCanvas(canvas, onSize) {
  if (!canvas) return undefined
  let told = false // a new drawing on the same canvas has to hear the size too
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (w * h)))
    const across = Math.round(w * k), down = Math.round(h * k)
    if (told && canvas.width === across && canvas.height === down) return
    told = true
    canvas.width = across
    canvas.height = down
    canvas.getContext('2d').setTransform(across / w, 0, 0, down / h, 0, 0)
    onSize(w, h, k)
  }
  fit()
  const seen = new ResizeObserver(fit)
  seen.observe(canvas)
  return () => seen.disconnect()
}
