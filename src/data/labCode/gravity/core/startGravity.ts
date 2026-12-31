// The bodies without a framework: they pull on each other on a canvas until stop() is called.
const STEP = 1 / 60 // seconds between two moves
const TRAIL = 120   // moves a trail reaches back

type Options = { pull?: number; most?: number }
type Body = {
  x: number; y: number; vx: number; vy: number
  mass: number; color: string; trail: [number, number][]
}

export function startGravity(canvas: HTMLCanvasElement, { pull = 500, most = 12 }: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let bodies: Body[] = []
  let paused = calm
  let width = 0
  let height = 0
  let due = 0 // seconds that have passed and not been moved yet
  let before = 0
  let frame = 0

  function add(x: number, y: number, mass = 10 + Math.random() * 30) {
    if (bodies.length >= most) return
    const color = `hsl(${Math.random() * 360} 80% 60% / `
    bodies.push({ x, y, vx: Math.random() * 60 - 30, vy: Math.random() * 60 - 30, mass, color, trail: [] })
  }
  function restart() {
    bodies = []
    add(width * 0.3, height * 0.4, 40)
    add(width * 0.7, height * 0.6, 35)
    add(width * 0.5, height * 0.25, 20)
    add(width * 0.4, height * 0.7, 25)
  }

  function move() {
    // Every pair once. The force is the same on both, so the light one moves more than the heavy one.
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const [a, b] = [bodies[i], bodies[j]]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const distance = Math.hypot(dx, dy)
        if (distance < 5) continue // so close the pull has no limit and would fling them away
        // Divided by the square of the distance, and once more to make dx and dy a direction.
        const force = (pull * STEP) / distance ** 3
        a.vx += dx * force * b.mass
        a.vy += dy * force * b.mass
        b.vx -= dx * force * a.mass
        b.vy -= dy * force * a.mass
      }
    }
    for (const body of bodies) {
      body.x += body.vx * STEP
      body.y += body.vy * STEP
      if (body.x < 0 || body.x > width) body.vx *= -0.8
      if (body.y < 0 || body.y > height) body.vy *= -0.8
      body.x = Math.min(Math.max(body.x, 0), width)
      body.y = Math.min(Math.max(body.y, 0), height)
      body.trail.push([body.x, body.y])
      if (body.trail.length > TRAIL) body.trail.shift()
    }
  }

  function drawField() {
    // Short lines that point to where something would fall from there.
    ctx.strokeStyle = 'rgb(100 180 255 / 0.24)'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    for (let x = 0; x < width; x += 60) {
      for (let y = 0; y < height; y += 60) {
        let [fx, fy] = [0, 0]
        for (const body of bodies) {
          const distance = Math.max(Math.hypot(body.x - x, body.y - y), 10)
          fx += (body.x - x) * body.mass / distance ** 3
          fy += (body.y - y) * body.mass / distance ** 3
        }
        const long = Math.min(3000, 20 / Math.hypot(fx, fy)) // 20 px at most
        ctx.moveTo(x, y)
        ctx.lineTo(x + fx * long, y + fy * long)
      }
    }
    ctx.stroke()
  }

  function drawBody({ x, y, mass, color, trail }: Body) {
    for (let i = 1; i < trail.length; i++) {
      const fresh = i / trail.length
      ctx.strokeStyle = `${color}${fresh * 0.8})`
      ctx.lineWidth = Math.max(0.5, fresh * 2)
      ctx.beginPath()
      ctx.moveTo(...trail[i - 1])
      ctx.lineTo(...trail[i])
      ctx.stroke()
    }
    const radius = Math.sqrt(mass) * 1.5
    const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 2.5)
    glow.addColorStop(0, `${color}0.5)`)
    glow.addColorStop(1, `${color}0)`)
    for (const [size, fill] of [[radius * 2.5, glow], [radius, `${color}1)`]] as const) {
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.arc(x, y, size, 0, 2 * Math.PI)
      ctx.fill()
    }
  }

  function draw(now: number) {
    // Always the same small step, more of them when a picture took longer. With steps as long as
    // the pictures, the same start would end differently on every screen.
    if (!paused) due += Math.min((now - before) / 1000, 0.1)
    before = now
    for (; due >= STEP; due -= STEP) move()
    ctx.clearRect(0, 0, width, height)
    drawField()
    bodies.forEach(drawBody)
    frame = requestAnimationFrame(draw)
  }

  const drop = (event: MouseEvent) => add(event.offsetX, event.offsetY)
  canvas.addEventListener('click', drop)

  // Runs once at the start as well, so the first picture has the right size.
  const watcher = new ResizeObserver(() => {
    const dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    if (!bodies.length) restart()
  })
  watcher.observe(canvas)
  frame = requestAnimationFrame(draw)

  return {
    paused, // true at the start for people who asked for less movement
    pause(on: boolean) { paused = on },
    restart,
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      canvas.removeEventListener('click', drop)
    },
  }
}
