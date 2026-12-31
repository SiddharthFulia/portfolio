// What the player wants, from the keys and from a finger.
//
//   const steer = makeSteer(area, { rules, cell })  rules() of the game, cell(): px a cell of the own loom has
//   steer.read(now, well) -> { b, col }           once for every picture; `well` of the own prediction
//
// A finger may be anywhere on the screen. Pulled sideways it takes the piece along, from
// where the piece is. A tap turns, a flick down drops, a slow pull down lets it fall faster.
const LEFT = 1, RIGHT = 2, DOWN = 4, DROP = 8, TURN = 16, BACK = 32
const KEYS = { ArrowLeft: LEFT, KeyA: LEFT, ArrowRight: RIGHT, KeyD: RIGHT, ArrowDown: DOWN, KeyS: DOWN, ArrowUp: TURN, KeyW: TURN, KeyX: TURN, KeyZ: BACK, KeyQ: BACK, Space: DROP, Enter: DROP }
const TAP = { ms: 260, px: 12 }, FLICK = { ms: 300, px: 42 }
const PRESS_MS = 26                 // so long a tap is held, and so long nothing after it, that the server hears two taps as two

export default function makeSteer(area, { rules, cell }) {
  const held = new Map(), taps = []
  let finger = null, tap = 0, tapAt = -Infinity, fresh = 0 // fresh: keys that went down since the last picture, some may be up again
  const writes = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable || e.target?.closest?.('[role="dialog"]')

  const press = (e) => {
    const b = KEYS[e.code]
    if (!b || e.ctrlKey || e.metaKey || e.altKey || writes(e) || (e.code === 'Enter' && e.target?.closest?.('button, a'))) return
    e.preventDefault()
    if (!e.repeat) { held.set(e.code, b); fresh |= b }
  }
  const release = (e) => held.delete(e.code)
  const down = (e) => {
    if (finger || e.button > 0 || e.target.closest?.('button, a')) return
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), piece: null, pulls: false, sinks: false }
    area.setPointerCapture?.(e.pointerId)
  }
  const move = (e) => {
    if (e.pointerId !== finger?.id) return
    finger.x = e.clientX; finger.y = e.clientY
  }
  const up = (e) => {
    if (e.pointerId !== finger?.id) return
    const { x0, y0, at } = finger, ms = performance.now() - at, dx = e.clientX - x0, dy = e.clientY - y0
    if (ms < TAP.ms && Math.hypot(dx, dy) < TAP.px) taps.push(TURN)
    else if (ms < FLICK.ms && dy > FLICK.px && dy > Math.abs(dx) * 1.6) taps.push(DROP)
    finger = null
  }
  const cancel = (e) => { if (e.pointerId === finger?.id) finger = null }
  const drop = () => { held.clear(); taps.length = 0; finger = null; fresh = 0 }

  area.addEventListener('pointerdown', down)
  area.addEventListener('pointermove', move)
  area.addEventListener('pointerup', up)
  area.addEventListener('pointercancel', cancel)
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', drop)

  return {
    read(now, well) {
      let b = fresh, col = 0
      fresh = 0
      for (const bit of held.values()) b |= bit
      if (now - tapAt >= PRESS_MS * 2) { tap = taps.shift() ?? 0; if (tap) tapAt = now }
      if (tap && now - tapAt < PRESS_MS) b |= tap
      if (finger && well && well.kind < rules().look.NONE) {
        const px = Math.max(20, cell()), here = well.x + rules().MIDDLE[well.kind][well.turn]
        // A new piece: the finger holds it from where both are now, it does not jump to the finger.
        if (finger.piece !== well.n) Object.assign(finger, { piece: well.n, from: finger.x, col: here, fromY: finger.y, sinks: false, pulls: false })
        const dx = finger.x - finger.from, dy = finger.y - finger.fromY, ms = now - finger.at
        if (!finger.pulls && Math.abs(dx) > px * 0.45 && Math.abs(dx) > Math.abs(dy) * 0.8) finger.pulls = true
        if (finger.pulls) col = Math.max(1, Math.min(rules().look.W, finger.col + Math.round(dx / px) + 1))
        if (ms > FLICK.ms && dy > px * 1.1 && dy > Math.abs(dx)) finger.sinks = true
        if (finger.sinks) b |= DOWN
      }
      return { b, col }
    },
    dispose() {
      area.removeEventListener('pointerdown', down)
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerup', up)
      area.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', drop)
    },
  }
}
