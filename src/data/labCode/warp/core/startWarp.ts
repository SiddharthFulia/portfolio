// The starfield without a framework: it draws on a canvas until stop() is called.
const DEPTH = 2000 // how far away a star begins

type Star = { x: number; y: number; z: number }
type Options = { stars?: number; cruise?: number; warp?: number }

export function startWarp(canvas: HTMLCanvasElement, { stars = 1000, cruise = 4, warp = 50 }: Options = {}) {
  const ctx = canvas.getContext('2d')!
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const sky = Array.from({ length: stars }, () => place({ x: 0, y: 0, z: 0 }, Math.random() * DEPTH))
  let width = 0
  let height = 0
  let speed = cruise // now
  let goal = cruise  // where it is heading
  let before = 0
  let frame = 0

  function place(star: Star, z: number) {
    star.x = Math.random() - 0.5
    star.y = Math.random() - 0.5
    star.z = z
    return star
  }

  function draw(now: number) {
    // 1 at 60 pictures a second, so the flight is as fast on a 120 Hz screen
    const step = before ? Math.min((now - before) / 16.7, 3) : 1
    before = now
    speed += (goal - speed) * 0.05 * step
    const heat = Math.max(0, (speed - cruise) / (warp - cruise))

    ctx.fillStyle = '#000010'
    ctx.fillRect(0, 0, width, height)
    for (const star of sky) {
      const last = star.z
      star.z -= speed * step
      if (star.z <= 0) {
        place(star, DEPTH)
        continue
      }
      // Dividing by the distance is all the perspective there is. The line from
      // where the star was to where it is now grows with the speed.
      const light = 1 - star.z / DEPTH
      ctx.strokeStyle = `rgb(${255 - 155 * heat} ${255 - 105 * heat} 255 / ${0.25 + 0.75 * light})`
      ctx.lineWidth = Math.max(0.8, light * 2.8)
      ctx.beginPath()
      ctx.moveTo(width * (0.5 + (star.x * DEPTH) / last), height * (0.5 + (star.y * DEPTH) / last))
      ctx.lineTo(width * (0.5 + (star.x * DEPTH) / star.z), height * (0.5 + (star.y * DEPTH) / star.z))
      ctx.stroke()
    }
    if (!calm) frame = requestAnimationFrame(draw)
  }

  // Runs once at the start as well, so the first picture has the right size.
  const size = new ResizeObserver(() => {
    const dense = Math.min(devicePixelRatio, 2)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    ctx.lineCap = 'round' // a slow star is a dot
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  })
  size.observe(canvas)

  return {
    engage(on: boolean) { goal = on ? warp : cruise },
    stop() {
      cancelAnimationFrame(frame)
      size.disconnect()
    },
  }
}
