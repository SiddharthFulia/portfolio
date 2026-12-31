const REST = -0.7 // the angle of a needle that nothing pulls at
const RIPPLE = 900 // ms a click runs through the field

type Options = {
  reach?: number // px around the button where it starts to lean
  pull?: number  // 0 to 1, how far it goes along
  gap?: number   // px between two needles
  onNear?: (near: boolean) => void
}

// The stage holds a canvas, and after it the element that leans towards the pointer.
export function startMagnet(stage: HTMLElement, { reach = 190, pull = 0.35, gap = 34, onNear = () => {} }: Options = {}) {
  const [canvas, button] = stage.children as unknown as [HTMLCanvasElement, HTMLElement]
  const ctx = canvas.getContext('2d')!
  const now = { x: 0, y: 0, power: 0, leanX: 0, leanY: 0 } // what is on the screen
  const goal = { ...now } // and where it is heading
  let width = 0
  let height = 0
  let near = false
  let clicked = -RIPPLE
  let before = 0
  let frame = 0

  function draw(time: number) {
    const ring = (time - clicked) / RIPPLE
    ctx.clearRect(0, 0, width, height)
    for (let y = ((height % gap) + gap) / 2; y < height; y += gap) {
      for (let x = ((width % gap) + gap) / 2; x < width; x += gap) {
        const [dx, dy] = [now.x - x, now.y - y]
        const far = Math.hypot(dx, dy) || 1
        let glow = now.power * Math.exp(-((far / 170) ** 2))
        if (ring < 1) {
          const edge = Math.hypot(x - width / 2, y - height / 2) - ring * width * 0.6
          glow = Math.min(1, glow + (1 - ring) * Math.exp(-((edge / 46) ** 2)))
        }
        // Two directions are mixed as arrows and not as angles: an angle would take the
        // long way round between 359 and 1 degree.
        const s = now.power / (1 + (far / 260) ** 2)
        const angle = Math.atan2(Math.sin(REST) * (1 - s) + (dy / far) * s, Math.cos(REST) * (1 - s) + (dx / far) * s)
        const length = 6 + 7 * glow
        ctx.strokeStyle = `rgb(${120 + 131 * glow} ${126 + 40 * glow} ${150 - 80 * glow} / ${0.34 + 0.66 * glow})`
        ctx.lineWidth = 2 + 1.4 * glow
        ctx.beginPath()
        ctx.moveTo(x - Math.cos(angle) * length, y - Math.sin(angle) * length)
        ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length)
        ctx.stroke()
      }
    }
  }

  function tick(time: number) {
    const step = before ? Math.min((time - before) / 16.7, 3) : 1 // 1 at 60 pictures a second
    before = time
    let left = 0
    for (const key of Object.keys(now) as (keyof typeof now)[]) {
      now[key] += (goal[key] - now[key]) * (1 - 0.86 ** step)
      left += Math.abs(goal[key] - now[key]) * (key === 'power' ? 50 : 1)
    }
    draw(time)
    button.style.translate = `${now.leanX}px ${now.leanY}px`
    frame = 0
    if (left > 0.3 || time - clicked < RIPPLE) wake()
    else before = 0 // everything has arrived, so the loop sleeps until the pointer moves
  }

  function wake() {
    frame ||= requestAnimationFrame(tick)
  }

  function setNear(is: boolean) {
    if (is !== near) onNear(is)
    near = is
  }

  function move(event: PointerEvent) {
    const box = stage.getBoundingClientRect()
    goal.x = event.clientX - box.left
    goal.y = event.clientY - box.top
    if (now.power < 0.02) Object.assign(now, { x: goal.x, y: goal.y }) // the field starts where you come in
    goal.power = 1

    const x = goal.x - width / 2
    const y = goal.y - height / 2
    const far = Math.hypot(x, y)
    const strength = far < reach ? (1 - far / reach) * pull + 0.12 : 0
    goal.leanX = x * strength
    goal.leanY = y * strength
    setNear(far < reach)
    wake()
  }

  function leave() {
    Object.assign(goal, { power: 0, leanX: 0, leanY: 0 })
    setNear(false)
    wake()
  }

  const size = new ResizeObserver(() => {
    const dense = Math.min(devicePixelRatio, 2)
    width = stage.clientWidth
    height = stage.clientHeight
    canvas.width = width * dense
    canvas.height = height * dense
    ctx.scale(dense, dense)
    ctx.lineCap = 'round'
    draw(performance.now()) // a new size has emptied the canvas
  })
  size.observe(stage)

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!calm) {
    stage.addEventListener('pointermove', move)
    stage.addEventListener('pointerdown', move)
    stage.addEventListener('pointerleave', leave)
  }

  return {
    ripple() {
      if (calm) return
      clicked = performance.now()
      wake()
    },
    stop() {
      cancelAnimationFrame(frame)
      size.disconnect()
      stage.removeEventListener('pointermove', move)
      stage.removeEventListener('pointerdown', move)
      stage.removeEventListener('pointerleave', leave)
    },
  }
}
