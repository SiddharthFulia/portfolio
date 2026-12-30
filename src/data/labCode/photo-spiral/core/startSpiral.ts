// Pictures on a spiral, seen from inside, without a framework. Runs until stop() is called.
// The stage holds one element with all the pictures in it, and `repeat` says after how many they repeat.
const EYE = 0.9       // from the eye to the stage, in radii of the tube
const TALL = 1.25     // height of a picture, in widths
const TURN = 0.08     // radians a second, of itself
const DIVE = 3        // pictures a second that go by, of themselves
const SCROLLED = 0.06 // pictures that go by for every px the page scrolls

type Options = { round?: number; speed?: number; repeat?: number }
type Place = { angle: number; far: number; at: number }

export function startSpiral(stage: HTMLElement, { round = 14, speed = 1, repeat = 1 }: Options = {}) {
  const tube = stage.firstElementChild as HTMLElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ended = new AbortController()
  let [radius, rise, top, frame, time] = [0, 0, 0, 0, 0]
  let [turn, deep] = [0, 0] // where the tube is: radians, and pictures that went by
  let [spin, dive] = [0, 0] // the same for every second
  let held: Place | null = null // where the finger is, from the middle of the stage

  // Cut the tube open and it is a wall of tiles that hangs a little crooked: at the end of a turn every row
  // meets the next one. That makes one long spiral, and all the angles follow from it.
  const slant = Math.atan(TALL / round)
  const step = (2 * Math.PI * Math.cos(slant) ** 2) / round // from one picture to the next

  function measure() {
    radius = Math.max(stage.clientWidth, stage.clientHeight) * 0.55
    const width = (2 * Math.PI * radius * Math.cos(slant)) / round
    const height = width * TALL
    rise = width * Math.sin(slant)
    stage.style.perspective = `${radius * EYE}px`
    stage.style.setProperty('--radius', `${radius}px`)
    ;([...tube.children] as HTMLElement[]).forEach((picture, i) => {
      // One row stands in front of the stage, so that its ragged start is never seen.
      const place = `translate3d(0, ${radius}px, ${height - i * rise}px)`
      Object.assign(picture.style, {
        width: `${width}px`, height: `${height}px`, margin: `${-height / 2}px ${-width / 2}px`,
        transform: `rotate(${i * step}rad) ${place} rotateX(90deg) rotate(${slant}rad) scale(0.975)`,
      })
    })
    draw()
  }

  function draw() {
    // After `repeat` pictures the spiral looks the same again, only turned. So it goes back by as many and
    // turns on, which nobody sees, and never comes to an end.
    const passed = Math.floor(deep / repeat) * repeat
    deep -= passed
    turn += passed * step
    tube.style.transform = `translateZ(${deep * rise}px) rotate(${turn}rad)`
  }

  function run(now: number) {
    const dt = Math.min((now - time) / 1000, 0.05)
    time = now
    const was = top
    top = stage.getBoundingClientRect().top
    deep += (was - top) * SCROLLED
    if (!held) {
      // What the hand gave it runs out, and its own slow movement comes back.
      const back = 1 - Math.exp(-2 * dt)
      spin += (TURN * speed - spin) * back
      dive += (DIVE * speed - dive) * back
      turn += spin * dt
      deep += dive * dt
    }
    draw()
    frame = requestAnimationFrame(run)
  }

  const place = (event: PointerEvent): Place => {
    const box = stage.getBoundingClientRect()
    const [x, y] = [event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2]
    // Close to the middle a px is a long way down the tube, so it counts as further out.
    return { angle: Math.atan2(y, x), far: Math.max(Math.hypot(x, y), radius / 4), at: event.timeStamp }
  }

  function drag(event: PointerEvent) {
    if (!held) return
    const now = place(event)
    // The picture under the finger stays there: around the middle that is a turn, and away from it, by the
    // rule of perspective, a way through the tube.
    const turned = Math.atan2(Math.sin(now.angle - held.angle), Math.cos(now.angle - held.angle))
    const went = (radius * EYE * radius * (1 / held.far - 1 / now.far)) / rise
    const dt = Math.max(now.at - held.at, 1) / 1000
    spin += (turned / dt - spin) * 0.3
    dive += (went / dt - dive) * 0.3
    turn += turned
    deep += went
    held = now
    if (calm) draw()
  }

  function drop(event: PointerEvent) {
    if (held && event.timeStamp - held.at > 80) [spin, dive] = [0, 0] // it was held still, so it doesn't fly on
    held = null
  }

  const { signal } = ended
  stage.addEventListener('pointerdown', (event) => {
    stage.setPointerCapture(event.pointerId)
    held = place(event)
    ;[spin, dive] = [0, 0]
  }, { signal })
  stage.addEventListener('pointermove', drag, { signal })
  for (const name of ['pointerup', 'pointercancel'] as const) stage.addEventListener(name, drop, { signal })

  // Runs once at the start as well, so everything gets its place.
  const watcher = new ResizeObserver(measure)
  watcher.observe(stage)
  if (!calm) {
    top = stage.getBoundingClientRect().top
    time = performance.now()
    frame = requestAnimationFrame(run)
  }
  return {
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      ended.abort()
    },
  }
}
