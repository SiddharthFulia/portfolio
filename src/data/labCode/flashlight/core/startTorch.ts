const ABOVE_FINGER = 50 // px: a finger hides what it points at

// Moves the dark, with the light in its middle, after the pointer. The room holds the dark
// as its last child. lag: ms the light is behind, which makes it a torch in a hand.
export function startTorch(room: HTMLElement, { lag = 90 }: { lag?: number } = {}) {
  const dark = room.lastElementChild as HTMLElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const at = { x: room.clientWidth / 2, y: room.clientHeight * 0.42 }
  const goal = { ...at }
  let before = 0
  let frame = 0

  function draw(now: number) {
    // The share of the way that is done in this time, however many pictures a second there are.
    const step = calm || !lag ? 1 : 1 - Math.exp(-Math.min(Math.max(now - before, 1), 50) / lag)
    before = now
    at.x += (goal.x - at.x) * step
    at.y += (goal.y - at.y) * step
    dark.style.translate = `${at.x}px ${at.y}px`
    const arrived = Math.hypot(goal.x - at.x, goal.y - at.y) < 0.3
    frame = arrived ? 0 : requestAnimationFrame(draw)
  }

  function aim(x: number, y: number) {
    goal.x = x
    goal.y = y
    if (frame) return
    before = performance.now()
    frame = requestAnimationFrame(draw)
  }

  function follow(event: PointerEvent) {
    const box = room.getBoundingClientRect()
    aim(event.clientX - box.left, event.clientY - box.top - (event.pointerType === 'touch' ? ABOVE_FINGER : 0))
  }

  // People who move through the page with the keyboard need the light as well.
  function focus(event: FocusEvent) {
    const target = event.target as HTMLElement
    if (!target.matches(':focus-visible')) return
    const [box, own] = [room.getBoundingClientRect(), target.getBoundingClientRect()]
    aim(own.left + own.width / 2 - box.left, own.top + own.height / 2 - box.top)
  }

  room.addEventListener('pointermove', follow)
  room.addEventListener('pointerdown', follow)
  room.addEventListener('focusin', focus)

  return {
    stop() {
      cancelAnimationFrame(frame)
      room.removeEventListener('pointermove', follow)
      room.removeEventListener('pointerdown', follow)
      room.removeEventListener('focusin', focus)
    },
  }
}
