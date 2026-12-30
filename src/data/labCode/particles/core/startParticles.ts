// The field without a framework: it lives on a canvas until stop() is called.
const DRIFTING = 100 // that many are always there, also when nobody presses

type Options = {
  mode?: 'attract' | 'repel' | 'spawn' | 'trail'
  colors?: string[]
  limit?: number
  size?: number
  gravity?: number
  lines?: boolean
}
type Well = { x: number; y: number; life: number }
type Particle = Well & { vx: number; vy: number; color: string; radius: number; fade: number }

export function startParticles(canvas: HTMLCanvasElement, {
  mode = 'attract',
  colors = ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600'],
  limit = 800,
  size = 3,
  gravity = 50,
  lines = false,
}: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ended = new AbortController()
  const pointer = { x: 0, y: 0, moved: false }
  const particles: Particle[] = []
  let wells: Well[] = [] // where somebody pressed: they pull or push for three seconds
  let width = 0
  let height = 0
  let dense = 1 // pixels of the screen per pixel of CSS
  let before = 0
  let frame = 0

  function add(x: number, y: number, pace: number) {
    const angle = Math.random() * 2 * Math.PI
    particles.push({
      x, y, vx: Math.cos(angle) * pace, vy: Math.sin(angle) * pace,
      color: colors[Math.floor(Math.random() * colors.length)],
      radius: size * (0.5 + Math.random()),
      life: 1, fade: 0.002 + Math.random() * 0.005,
    })
    if (particles.length > limit) particles.shift()
  }
  const drift = () => add(Math.random() * width, Math.random() * height, Math.random())

  function press(event: PointerEvent) {
    follow(event)
    if (mode === 'trail' || calm) return
    if (mode !== 'spawn') wells.push({ x: pointer.x, y: pointer.y, life: 1 })
    for (let i = 0; i < (mode === 'spawn' ? 40 : 15); i++) add(pointer.x, pointer.y, 1 + Math.random() * 4)
  }
  function follow(event: PointerEvent) {
    pointer.x = event.offsetX
    pointer.y = event.offsetY
    pointer.moved = true
  }

  function move(p: Particle, step: number) {
    for (const well of wells) {
      const dx = well.x - p.x
      const dy = well.y - p.y
      const distance = Math.hypot(dx, dy) + 1
      // Gravity has no limit close to its middle. Without one here, particles would shoot off the field.
      const pull = Math.min(0.6, (gravity * 400) / distance ** 2) * (mode === 'repel' ? -1 : 1)
      p.vx += (dx / distance) * pull * step
      p.vy += (dy / distance) * pull * step
    }
    p.vx *= 0.99 ** step
    p.vy *= 0.99 ** step
    p.x += p.vx * step
    p.y += p.vy * step
    p.life -= p.fade * step
  }

  function drawParticle(p: Particle) {
    ctx.globalAlpha = p.life * 0.95
    ctx.fillStyle = ctx.shadowColor = p.color
    ctx.shadowBlur = p.radius * p.life * 3 * dense
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.radius * p.life, 0, 2 * Math.PI)
    ctx.fill()
  }

  function drawLines(step: number) {
    ctx.strokeStyle = colors[0]
    ctx.lineWidth = 0.5
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const [a, b] = [particles[i], particles[j]]
        const near = 1 - ((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / 4000
        if (near <= 0) continue
        ctx.globalAlpha = near * a.life * b.life * 0.04 * step
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
  }

  function drawWell(well: Well) {
    ctx.globalAlpha = well.life * 0.5
    ctx.strokeStyle = mode === 'repel' ? '#ff4444' : '#44aaff'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(well.x, well.y, 55 - well.life * 40, 0, 2 * Math.PI)
    ctx.stroke()
  }

  function draw(now: number) {
    if (!calm) frame = requestAnimationFrame(draw)
    // At most 100 pictures a second: with more of them the veil below gets so thin that a
    // canvas, which only knows whole steps of brightness, rounds it away.
    if (now - before < 10) return
    // 1 at 60 pictures a second, so everything is as fast on a 120 Hz screen
    const step = Math.min((now - before) / 16.7, 3)
    before = now
    // A veil instead of an empty canvas: what was there fades and leaves a tail.
    ctx.fillStyle = `rgb(0 0 0 / ${1 - 0.88 ** step})`
    ctx.fillRect(0, 0, width, height)

    if (particles.length < DRIFTING) drift()
    if (mode === 'trail' && pointer.moved) {
      for (let i = 0; i < 5 * step; i++) add(pointer.x + Math.random() * 10 - 5, pointer.y + Math.random() * 10 - 5, Math.random())
    }
    pointer.moved = false

    // Backwards, because the ones that are gone are taken out on the way.
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      move(p, step)
      const outside = p.x < -50 || p.x > width + 50 || p.y < -50 || p.y > height + 50
      if (p.life <= 0 || outside) particles.splice(i, 1)
      else drawParticle(p)
    }
    ctx.shadowBlur = 0
    // Every pair is looked at, so a big crowd goes without lines.
    if (lines && particles.length < 300) drawLines(step)

    for (const well of wells) well.life -= 0.005 * step
    wells = wells.filter((well) => well.life > 0)
    wells.forEach(drawWell)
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
    while (particles.length < DRIFTING) drift()
    before = 0 // a new size empties the canvas, so the next picture must not be left out
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  })
  watcher.observe(canvas)

  const { signal } = ended // one signal takes all listeners away again
  canvas.addEventListener('pointerdown', press, { signal })
  canvas.addEventListener('pointermove', follow, { signal })
  canvas.style.touchAction = mode === 'trail' ? 'none' : 'pan-y' // else a finger scrolls the page

  return {
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      ended.abort()
    },
  }
}
