// The game of life without a framework: it runs on a canvas until stop() is called.
type Options = { columns?: number; rows?: number; speed?: number; color?: string }

export function startLife(canvas: HTMLCanvasElement, { columns = 90, rows = 68, speed = 10, color = '#22d3ee' }: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ended = new AbortController()
  const random = () => (Math.random() > 0.72 ? 1 : 0)
  let cells: Uint8Array = seed(random) // one long row, 1 is alive
  let brush: number | null = null // what a stroke of the pointer paints: 1, 0 or nothing
  let timer: ReturnType<typeof setInterval> | undefined

  function seed(alive: () => number) {
    return Uint8Array.from({ length: columns * rows }, alive)
  }
  function show(next: Uint8Array) {
    cells = next
    draw()
  }

  function step() {
    // map() builds a new board from the old one. Changed in place, a cell would count
    // neighbours that are already a step ahead.
    show(cells.map((alive, i) => {
      const column = i % columns
      const row = Math.floor(i / columns)
      let around = -alive
      for (let r = row - 1; r <= row + 1; r++) {
        for (let c = column - 1; c <= column + 1; c++) {
          // The board has no edge: past the right side comes the left one.
          around += cells[((r + rows) % rows) * columns + ((c + columns) % columns)]
        }
      }
      return around === 3 || (alive && around === 2) ? 1 : 0
    }))
  }

  function draw() {
    const side = canvas.width / columns
    const gap = Math.max(1, Math.round(side / 10))
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = color
    cells.forEach((alive, i) => {
      if (!alive) return
      // From one rounded edge to the next, so the cells are sharp at every width of the canvas.
      const [x, y] = [i % columns, Math.floor(i / columns)]
      const [left, top] = [Math.round(x * side), Math.round(y * side)]
      ctx.fillRect(left, top, Math.round((x + 1) * side) - left - gap, Math.round((y + 1) * side) - top - gap)
    })
  }

  function play(on: boolean) {
    clearInterval(timer)
    if (on) timer = setInterval(step, 1000 / speed)
  }

  function paint(event: PointerEvent) {
    const column = Math.floor((event.offsetX / canvas.clientWidth) * columns)
    const row = Math.floor((event.offsetY / canvas.clientHeight) * rows)
    if (column < 0 || column >= columns || row < 0 || row >= rows) return
    const i = row * columns + column
    brush ??= cells[i] ? 0 : 1 // the first cell decides whether the stroke draws or wipes
    cells[i] = brush
    draw()
  }
  function press(event: PointerEvent) {
    canvas.setPointerCapture(event.pointerId)
    paint(event)
  }
  const drag = (event: PointerEvent) => { if (brush !== null) paint(event) }
  const release = () => { brush = null }

  const { signal } = ended // one signal takes all listeners away again
  canvas.addEventListener('pointerdown', press, { signal })
  canvas.addEventListener('pointermove', drag, { signal })
  canvas.addEventListener('pointerup', release, { signal })
  canvas.addEventListener('pointercancel', release, { signal })

  // Runs once at the start as well, so the first picture has the right size.
  canvas.style.aspectRatio = `${columns} / ${rows}`
  const watcher = new ResizeObserver(() => {
    const dense = Math.min(devicePixelRatio, 2)
    canvas.width = canvas.clientWidth * dense
    canvas.height = canvas.clientHeight * dense
    draw()
  })
  watcher.observe(canvas)
  play(!calm)

  return {
    playing: !calm,
    play,
    step,
    shuffle: () => show(seed(random)),
    clear: () => show(seed(() => 0)),
    stop() {
      clearInterval(timer)
      watcher.disconnect()
      ended.abort()
    },
  }
}
