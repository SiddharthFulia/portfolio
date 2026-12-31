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
const GOES_ON = 150                 // ms a piece still has, after the finger is up, to get to where it was pulled
const PRESS_MS = 26                 // so long a tap is held, and so long nothing after it, that the server hears two taps as two

export default function makeSteer(area, { rules, cell }) {
  const held = new Map(), taps = []
  let finger = null, after = null, tap = 0, tapAt = -Infinity, fresh = 0 // fresh: keys that went down since the last picture, some may be up again
  const writes = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable || e.target?.closest?.('[role="dialog"]')

  // The column the finger has pulled the piece to, from 1; 0 while it doesn't pull sideways.
  const pulled = () => {
    const px = Math.max(20, cell()), dx = finger.x - finger.from
    if (Math.abs(dx) > px * 0.45 && Math.abs(dx) > Math.abs(finger.y - finger.fromY) * 0.8) finger.pulls = true
    return finger.pulls ? Math.max(1, Math.min(rules().look.W, finger.col + Math.round(dx / px) + 1)) : 0
  }

  const press = (e) => {
    const b = KEYS[e.code]
    // Space and Enter on a focused button belong to the button.
    if (!b || e.ctrlKey || e.metaKey || e.altKey || writes(e) || (b === DROP && e.target?.closest?.('button, a, [role="button"]'))) return
    e.preventDefault()
    if (e.repeat) return
    fresh |= b
    if (b !== DROP) held.set(e.code, b)               // held over the start it must not drop the first piece
  }
  const release = (e) => held.delete(e.code)
  const down = (e) => {
    if (finger || e.button > 0 || e.target.closest?.('button, a')) return
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), piece: null, pulls: false, sinks: false }
    after = null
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
    else if (finger.piece > 0) {                      // a quick pull: the finger is gone before the piece is there
      finger.x = e.clientX; finger.y = e.clientY
      after = { piece: finger.piece, col: pulled(), till: performance.now() + GOES_ON }
    }
    finger = null
  }
  const cancel = (e) => { if (e.pointerId === finger?.id) finger = null }
  const drop = () => { held.clear(); taps.length = 0; finger = after = null; fresh = 0 }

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
      if (!well) return { b, col }
      const falls = well.kind < rules().look.NONE, here = falls ? well.x + rules().MIDDLE[well.kind][well.turn] : -1
      if (finger && !falls) finger.piece ??= -1
      if (finger && falls) {
        // A new piece: the finger holds it from where both are now, it does not jump to the finger.
        // The first one it holds from where it came down.
        const first = finger.piece === null
        if (finger.piece !== well.n) Object.assign(finger, { piece: well.n, col: here, from: first ? finger.x0 : finger.x, fromY: first ? finger.y0 : finger.y, sinks: false, pulls: false })
        const dy = finger.y - finger.fromY
        col = pulled()
        if (now - finger.at > FLICK.ms && dy > Math.max(20, cell()) * 1.1 && dy > Math.abs(finger.x - finger.from)) finger.sinks = true
        if (finger.sinks) b |= DOWN
      }
      if (after && (now > after.till || well.n !== after.piece || here === after.col - 1)) after = null
      if (after) col = after.col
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
