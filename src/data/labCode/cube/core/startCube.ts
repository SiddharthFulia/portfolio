const PULL = 0.4 // degrees the cube turns for every pixel you drag
const FADE = 0.95 // of the swing that is left after a sixtieth of a second

// Turns the first element inside the scene. A drag gives it a swing that fades, and after
// `wait` ms it turns by itself again, `speed` degrees a second.
export function startCube(scene: HTMLElement, { speed = 18, wait = 3000 }: { speed?: number; wait?: number } = {}) {
  const cube = scene.firstElementChild as HTMLElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const idle = { x: calm ? 0 : -speed / 120, y: calm ? 0 : speed / 60 }
  const angle = { x: -25, y: 45 }
  const swing = { ...idle } // degrees per picture, at 60 pictures a second
  const drag = { x: 0, y: 0 } // px since the last picture
  let last: { x: number; y: number } | null = null // where the pointer was, while it holds the cube
  let released = -wait
  let before = performance.now()
  let frame = requestAnimationFrame(draw)

  function draw(now: number) {
    const step = Math.min(Math.max(now - before, 1) / 16.7, 3)
    before = now
    if (last) {
      const turned = { x: -drag.y * PULL, y: drag.x * PULL }
      angle.x += turned.x
      angle.y += turned.y
      // The swing is an average of the last pictures: on a fast screen every second one comes
      // before the pointer has moved again. A hand that rests leaves none.
      swing.x += (turned.x / step - swing.x) * (1 - 0.7 ** step)
      swing.y += (turned.y / step - swing.y) * (1 - 0.7 ** step)
      drag.x = drag.y = 0
    } else {
      // Turning by itself is a swing too, only one that doesn't fade.
      const goal = now - released > wait ? idle : { x: 0, y: 0 }
      const left = calm ? 0 : FADE ** step
      swing.x = goal.x + (swing.x - goal.x) * left
      swing.y = goal.y + (swing.y - goal.y) * left
      angle.x += swing.x * step
      angle.y += swing.y * step
    }
    cube.style.transform = `rotateX(${angle.x}deg) rotateY(${angle.y}deg)`
    frame = requestAnimationFrame(draw)
  }

  function press(event: PointerEvent) {
    last = { x: event.clientX, y: event.clientY }
    scene.setPointerCapture(event.pointerId) // the drag goes on outside of the scene
  }

  function move(event: PointerEvent) {
    if (!last) return
    drag.x += event.clientX - last.x
    drag.y += event.clientY - last.y
    last = { x: event.clientX, y: event.clientY }
  }

  function release() {
    last = null
    released = performance.now()
  }

  scene.addEventListener('pointerdown', press)
  scene.addEventListener('pointermove', move)
  scene.addEventListener('lostpointercapture', release)

  return {
    stop() {
      cancelAnimationFrame(frame)
      scene.removeEventListener('pointerdown', press)
      scene.removeEventListener('pointermove', move)
      scene.removeEventListener('lostpointercapture', release)
    },
  }
}
