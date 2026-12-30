// The net without a framework: it lives on a canvas until stop() is called.
type Options = { count?: number; reach?: number; push?: number }
type Dot = {
  x: number; y: number; vx: number; vy: number
  driftX: number; driftY: number; radius: number; color: string
}

export function startNet(canvas: HTMLCanvasElement, { count = 140, reach = 130, push = 120 }: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ended = new AbortController()
  const pointer = { x: -9999, y: -9999 } // far away is the same as not there
  let dots: Dot[] = []
  let width = 0
  let height = 0
  let before = 0
  let frame = 0

  function move(dot: Dot, step: number) {
    const dx = dot.x - pointer.x
    const dy = dot.y - pointer.y
    const distance = Math.hypot(dx, dy) || 1
    if (distance < push) {
      const force = (1.2 * step * (1 - distance / push)) / distance
      dot.vx += dx * force
      dot.vy += dy * force
    }
    // Every dot has a slow drift of its own and comes back to it when a push wears off.
    dot.vx += (dot.driftX - dot.vx) * 0.03 * step
    dot.vy += (dot.driftY - dot.vy) * 0.03 * step
    dot.x += dot.vx * step
    dot.y += dot.vy * step
    if (dot.x < 0 || dot.x > width) { dot.vx *= -1; dot.driftX *= -1 }
    if (dot.y < 0 || dot.y > height) { dot.vy *= -1; dot.driftY *= -1 }
    dot.x = Math.min(Math.max(dot.x, 0), width)
    dot.y = Math.min(Math.max(dot.y, 0), height)
  }

  function draw(now: number) {
    // 1 at 60 pictures a second, so the net is as lively on a 120 Hz screen
    const step = before ? Math.min((now - before) / 16.7, 3) : 1
    before = now
    // A veil instead of an empty canvas: what was there fades and leaves soft trails.
    ctx.fillStyle = `rgb(3 7 18 / ${1 - 0.82 ** step})`
    ctx.fillRect(0, 0, width, height)

    for (const dot of dots) {
      if (!calm) move(dot, step)
      ctx.fillStyle = dot.color
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, dot.radius, 0, 2 * Math.PI)
      ctx.fill()
    }
    // Every pair once: the inner loop starts behind the outer one.
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const near = 1 - Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) / reach
        if (near <= 0) continue
        ctx.strokeStyle = `rgb(100 210 255 / ${near * 0.6})`
        ctx.lineWidth = near * 1.2
        ctx.beginPath()
        ctx.moveTo(dots[i].x, dots[i].y)
        ctx.lineTo(dots[j].x, dots[j].y)
        ctx.stroke()
      }
    }
    if (!calm) frame = requestAnimationFrame(draw)
  }

  const follow = (event: PointerEvent) => { pointer.x = event.offsetX; pointer.y = event.offsetY }
  const forget = () => { pointer.x = pointer.y = -9999 }
  // One signal takes all listeners away again.
  const { signal } = ended
  canvas.addEventListener('pointerdown', follow, { signal })
  canvas.addEventListener('pointermove', follow, { signal })
  canvas.addEventListener('pointerleave', forget, { signal })
  canvas.addEventListener('pointercancel', forget, { signal })

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    const dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    if (!dots.length) {
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0,
        vy: 0,
        driftX: (Math.random() - 0.5) * 0.6, // px per picture
        driftY: (Math.random() - 0.5) * 0.6,
        radius: 1 + Math.random() * 2,
        color: `hsl(${180 + Math.random() * 60} 90% 65%)`,
      }))
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  })
  watcher.observe(canvas)

  return {
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      ended.abort()
    },
  }
}
