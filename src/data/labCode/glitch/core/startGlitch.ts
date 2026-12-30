// The broken text without a framework: it flickers on a canvas until stop() is called.
type Options = {
  text?: string
  damage?: number
  size?: number
  font?: string
  color?: string
  split?: string[]
  background?: string
}

export function startGlitch(canvas: HTMLCanvasElement, {
  text = 'GLITCH',
  damage = 50,
  size = 120,
  font = 'Courier New, monospace',
  color = '#ffffff',
  split = ['#ff0040', '#00ffff'],
  background = '#0a0a0a',
}: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const force = calm ? 0 : damage / 100
  let width = 0
  let height = 0
  let dense = 1 // pixels of the screen per pixel of CSS
  let before = 0
  let frame = 0

  const happens = (odds: number) => Math.random() < odds * force
  const offset = (range: number) => (Math.random() - 0.5) * range * force

  function drawGhosts() {
    // Two pale copies pushed apart in opposite ways, like an old screen whose colours don't meet.
    const [x, y] = [offset(20), offset(10)]
    ctx.globalAlpha = 0.53
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = split[0]
    ctx.fillText(text, width / 2 + x, height / 2 + y)
    ctx.fillStyle = split[1]
    ctx.fillText(text, width / 2 - x, height / 2 - y)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    if (!happens(0.3)) return
    // A tear: one strip of the picture is drawn again a little to the side.
    const top = Math.random() * height
    const tall = 5 + Math.random() * 30 * force
    ctx.drawImage(canvas, 0, top * dense, canvas.width, tall * dense, offset(40), top, width, tall)
  }

  function draw(now: number) {
    if (!calm) frame = requestAnimationFrame(draw)
    // Damage lasts for one picture. On a very fast screen that would be too short to see.
    if (now - before < 10) return
    before = now

    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
    if (happens(0.1)) drawGhosts()

    ctx.fillStyle = color
    ctx.shadowColor = split[0]
    ctx.shadowBlur = (4 + 3 * force * Math.sin(now / 170)) * dense // shadows ignore scale()
    ctx.fillText(text, width / 2, height / 2)
    ctx.shadowBlur = 0

    if (happens(0.05)) { // a pale bar across the screen
      ctx.fillStyle = split[0]
      ctx.globalAlpha = 0.12
      ctx.fillRect(0, Math.random() * height, width, 2 + Math.random() * 8)
    }
    ctx.fillStyle = '#fff'
    ctx.globalAlpha = 0.05 * force
    for (let i = 0; i < 50 * force; i++) ctx.fillRect(Math.random() * width, Math.random() * height, 2, 1)
    ctx.globalAlpha = 1
  }

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `bold ${size}px ${font}`
    // Too wide for the canvas? Then it shrinks until 16 px are left on each side.
    const fits = Math.min(1, (width - 32) / ctx.measureText(text).width)
    ctx.font = `bold ${Math.floor(size * fits)}px ${font}`
    before = 0 // a new size empties the canvas, so the next picture must not be left out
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
