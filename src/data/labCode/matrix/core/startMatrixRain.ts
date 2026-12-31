// The rain without a framework: it draws on a canvas until stop() is called.
const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

type Options = { color?: string; size?: number; speed?: number }

export function startMatrixRain(canvas: HTMLCanvasElement, { color = '#00ff41', size = 14, speed = 20 }: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let drops: number[] = [] // one per column: the row its tip has reached
  let width = 0
  let height = 0
  let due = 0 // rows the rain still has to fall
  let before = 0
  let frame = 0

  function write(color: string, column: number, row: number) {
    ctx.fillStyle = color
    ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], column * size, row * size)
  }

  function fall() {
    // Nothing is ever erased. Each step lays a thin black veil over the whole picture,
    // so a glyph gets darker the older it is. That is all there is to the trails.
    ctx.fillStyle = 'rgb(0 0 0 / 0.06)'
    ctx.fillRect(0, 0, width, height)
    drops = drops.map((row, column) => {
      write('#fff', column, row)
      write(color, column, row - 1)
      // A column waits for a random moment to begin again, or the rain would fall in waves.
      return row * size > height && Math.random() > 0.975 ? 1 : row + 1
    })
  }

  function draw(now: number) {
    // By the clock and not by the frame. After a while in a hidden tab it doesn't catch up.
    due += Math.min((now - before) / 1000, 0.1) * speed
    before = now
    for (; due >= 1; due--) fall()
    frame = requestAnimationFrame(draw)
  }

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    const dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    ctx.font = `${size}px monospace`
    drops = Array.from({ length: Math.ceil(width / size) }, () => Math.random() * -50)
    if (calm) for (let row = 0; row < 60; row++) fall() // a still picture of the rain
  })
  watcher.observe(canvas)
  if (!calm) frame = requestAnimationFrame(draw)

  return {
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
    },
  }
}
