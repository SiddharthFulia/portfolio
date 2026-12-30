// The Mandelbrot set without a framework: click to fall in, drag to move, until stop() is called.
const HOME = { x: -0.75, y: 0, depth: 0 } // the middle of the picture, and how many steps in
const CLOSER = 0.35 // what is left of the width after one step
const DEEPEST = 26  // further in, numbers run out of digits and the picture turns to blocks

type View = typeof HOME

export function startMandelbrot(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: false })!
  const ended = new AbortController()
  let view = HOME
  let hold: { x: number; y: number; moved: boolean } | null = null // where the pointer went down, and whether it has moved since
  let row = 0
  let dense = 1 // pixels of the screen per pixel of CSS
  let frame = 0

  // Width of one pixel in the plane. At the start the whole set fits in, on any shape of canvas.
  const pixel = () => (Math.max(4 / canvas.width, 2.5 / canvas.height)) * CLOSER ** view.depth
  const wave = (angle: number) => 128 + 127 * Math.sin(angle)

  function drawRow() {
    const line = ctx.createImageData(canvas.width, 1)
    // The further in, the longer the points take to run away. With too few rounds all would be black.
    const most = 80 + 40 * view.depth + 3 * view.depth ** 2
    const step = pixel()
    const cy = view.y + (row - canvas.height / 2) * step
    for (let i = 0; i < canvas.width; i++) {
      const cx = view.x + (i - canvas.width / 2) * step
      // Square the point, add where it began, again and again. The colour says how soon it runs
      // away. The black ones never do: they are the set.
      let [x, y, n] = [0, 0, 0]
      while (x * x + y * y < 4 && n < most) {
        const next = x * x - y * y + cx
        y = 2 * x * y + cy
        x = next
        n++
      }
      const t = (n / most) * Math.PI
      if (n < most) line.data.set([wave(3 * t), wave(5 * t + 2), wave(7 * t + 4)], i * 4)
      line.data[i * 4 + 3] = 255
    }
    ctx.putImageData(line, 0, row++)
  }

  function draw() {
    // Hundreds of millions of sums would freeze the page. So it works for 12 ms and lets go until the next frame.
    const until = performance.now() + 12
    while (row < canvas.height && performance.now() < until) drawRow()
    if (row < canvas.height) frame = requestAnimationFrame(draw)
  }

  function go(next: View) {
    const before = { ...view, pixel: pixel() }
    view = next
    // Until all rows are new, the old picture stands in for them, stretched to its new place.
    const scale = before.pixel / pixel()
    const x = (before.x - view.x) / pixel() + (canvas.width / 2) * (1 - scale)
    const y = (before.y - view.y) / pixel() + (canvas.height / 2) * (1 - scale)
    ctx.globalCompositeOperation = 'copy' // and black around it
    ctx.drawImage(canvas, x, y, canvas.width * scale, canvas.height * scale)
    row = 0
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }

  function zoom(steps: number, x = view.x, y = view.y) {
    const depth = Math.min(view.depth + steps, DEEPEST)
    go(depth > 0 ? { x, y, depth } : HOME)
  }

  function press(event: PointerEvent) {
    canvas.setPointerCapture(event.pointerId)
    hold = { x: event.offsetX, y: event.offsetY, moved: false }
  }
  function drag(event: PointerEvent) {
    if (!hold) return
    const dx = Math.round((event.offsetX - hold.x) * dense)
    const dy = Math.round((event.offsetY - hold.y) * dense)
    if (!hold.moved && Math.hypot(dx, dy) < 5 * dense) return // a click may tremble
    hold = { x: event.offsetX, y: event.offsetY, moved: true }
    go({ ...view, x: view.x - dx * pixel(), y: view.y - dy * pixel() })
  }
  function release(event: PointerEvent) {
    const x = view.x + (event.offsetX * dense - canvas.width / 2) * pixel()
    const y = view.y + (event.offsetY * dense - canvas.height / 2) * pixel()
    if (hold && !hold.moved) zoom(1, x, y)
    hold = null
  }

  const { signal } = ended // one signal takes all listeners away again
  canvas.addEventListener('pointerdown', press, { signal })
  canvas.addEventListener('pointermove', drag, { signal })
  canvas.addEventListener('pointerup', release, { signal })
  canvas.addEventListener('pointercancel', () => { hold = null }, { signal })

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    dense = Math.min(devicePixelRatio, 2)
    canvas.width = canvas.clientWidth * dense
    canvas.height = canvas.clientHeight * dense
    row = 0
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  })
  watcher.observe(canvas)

  return {
    closer: () => zoom(1),
    back: () => zoom(-1),
    home: () => go(HOME),
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      ended.abort()
    },
  }
}
