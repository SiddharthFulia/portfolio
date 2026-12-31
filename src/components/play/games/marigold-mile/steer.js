// What the player wants: keys, a swipe in one of four ways, or the mouse, which points at
// a lane and jumps with a click. Every press waits until the one before it was let go.
//
//   const steer = makeSteer(area)
//   steer.read(now, lane) → { b }     the input of the rules; lane: where the own runner is
import { JUMP, LEFT, RIGHT, SLIDE } from '../../shared/games/marigold-mile.js'

const KEYS = { ArrowLeft: LEFT, KeyA: LEFT, ArrowRight: RIGHT, KeyD: RIGHT, ArrowUp: JUMP, KeyW: JUMP, Space: JUMP, ArrowDown: SLIDE, KeyS: SLIDE, ShiftLeft: SLIDE, ShiftRight: SLIDE }
const FAR = 24, WAIT = 17, MOST = 3 // px for a swipe; ms a press is held, and let go; presses that wait

export default function makeSteer(area) {
  const waiting = [], fingers = new Map()
  let b = 0, until = 0, aim = null, moved = 0
  const press = (bit) => { if (waiting.length < MOST) waiting.push(bit) }
  const writes = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable
  const onKey = (e) => {
    const bit = KEYS[e.code]
    if (!bit || e.ctrlKey || e.metaKey || e.altKey || writes(e) || e.target.closest?.('[role="dialog"]')) return
    if (e.code === 'Space' && e.target?.closest?.('button, a, [role="button"]')) return // it belongs to the button
    e.preventDefault()
    if (e.repeat) return
    aim = null
    moved = 0
    press(bit)
  }
  const mouse = (e) => { const box = area.getBoundingClientRect(), k = (e.clientX - box.left) / box.width; aim = k < (aim === 0 ? 0.43 : 0.39) ? 0 : k > (aim === 2 ? 0.57 : 0.61) ? 2 : 1 }
  const down = (e) => {
    if (e.target.closest?.('button')) return
    if (e.pointerType === 'mouse') { mouse(e); press(e.button === 2 ? SLIDE : JUMP); return }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, did: 0 })
    area.setPointerCapture?.(e.pointerId)
  }
  const move = (e) => {
    if (e.pointerType === 'mouse') { moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (aim !== null || moved > 14) mouse(e); return }
    const f = fingers.get(e.pointerId)
    if (!f) return
    const dx = e.clientX - f.x, dy = e.clientY - f.y, flat = Math.abs(dx) > Math.abs(dy), did = flat ? (dx > 0 ? RIGHT : LEFT) : dy > 0 ? SLIDE : JUMP
    if (did === f.did) { f.x = e.clientX; f.y = e.clientY; return } // still the same swipe, however long
    if (Math.max(Math.abs(dx), Math.abs(dy)) < FAR) return
    press(did)
    Object.assign(f, { x: e.clientX, y: e.clientY, did })
  }
  const up = (e) => fingers.delete(e.pointerId)
  const drop = () => { waiting.length = 0; fingers.clear(); b = 0; aim = null; moved = 0 }
  const menu = (e) => e.preventDefault()
  const all = [[window, 'keydown', onKey], [window, 'blur', drop], [area, 'pointerdown', down], [area, 'pointermove', move], [area, 'pointerup', up], [area, 'pointercancel', up], [area, 'contextmenu', menu]]
  all.forEach(([on, name, f]) => on.addEventListener(name, f))

  return {
    read(now, lane) {
      if (now < until) return { b }
      until = now + WAIT
      if (b) { b = 0; return { b } }
      // Two different presses go out together, two of the same one after the other.
      while (waiting.length && !(b & waiting[0])) b |= waiting.shift()
      if (!b && aim !== null && aim !== lane) b = aim > lane ? RIGHT : LEFT
      return { b }
    },
    dispose() { all.forEach(([on, name, f]) => on.removeEventListener(name, f)) },
  }
}
