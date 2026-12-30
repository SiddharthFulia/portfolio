// The waves without a framework: they run across a canvas until stop() is called.
// A shape gets how far the wave is through its turn, 0 to 1, and gives its height, -1 to 1.
const SHAPES = {
  sine: (turn: number) => Math.sin(2 * Math.PI * turn),
  triangle: (turn: number) => Math.abs(4 * turn - 2) - 1,
  square: (turn: number) => (turn < 0.5 ? 0.8 : -0.8),
  sawtooth: (turn: number) => 2 * turn - 1,
}

type Options = {
  shape?: keyof typeof SHAPES
  amplitude?: number
  frequency?: number
  speed?: number
  layers?: number
  color?: string
  background?: string
  grid?: boolean
}

export function startWave(canvas: HTMLCanvasElement, {
  shape = 'sine',
  amplitude = 90,
  frequency = 2,
  speed = 1.5,
  layers = 3,
  color = '#22d3ee',
  background = '#0a0a1a',
  grid = true,
}: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let width = 0
  let height = 0
  let dense = 1 // pixels of the screen per pixel of CSS
  let frame = 0

  function drawGrid() {
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgb(255 255 255 / 0.04)'
    ctx.beginPath()
    for (let x = 0; x < width; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, height) }
    for (let y = 0; y < height; y += 40) { ctx.moveTo(0, y); ctx.lineTo(width, y) }
    ctx.stroke()
    ctx.fillStyle = 'rgb(255 255 255 / 0.1)'
    ctx.fillRect(0, height / 2, width, 1)
  }

  function drawLayer(i: number, time: number) {
    // Each layer is lower, narrower and paler than the one before, and a little ahead of it.
    const tall = amplitude * (1 - i * 0.2)
    const narrow = 0.02 * frequency * (1 + i * 0.3)
    const opacity = 1 - i * 0.18

    const line = new Path2D()
    for (let x = 0; x < width + 2; x += 2) {
      const turn = ((x * narrow + time + i * 0.5) / (2 * Math.PI)) % 1
      line.lineTo(x, height / 2 + tall * SHAPES[shape](turn))
    }
    const below = new Path2D(line)
    below.lineTo(width, height)
    below.lineTo(0, height)

    ctx.fillStyle = ctx.strokeStyle = ctx.shadowColor = color
    ctx.globalAlpha = 0.1 * opacity
    ctx.fill(below)
    ctx.globalAlpha = opacity
    ctx.lineWidth = 2.5 - i * 0.5
    ctx.stroke(line)
    // The glow is the same line once more, with a shadow. Shadows ignore scale().
    ctx.shadowBlur = 12 * opacity * dense
    ctx.stroke(line)
    ctx.shadowBlur = 0
    ctx.globalAlpha = 1
  }

  function draw(now: number) {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
    if (grid) drawGrid()
    // The place of a wave comes from the clock, so it runs as fast on every screen.
    for (let i = 0; i < layers; i++) drawLayer(i, (now / 1000) * 1.2 * speed)
    if (!calm) frame = requestAnimationFrame(draw)
  }

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  })
  watcher.observe(canvas)

  return {
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
    },
  }
}
