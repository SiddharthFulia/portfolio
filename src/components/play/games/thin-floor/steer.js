// What the player wants: the keys, or a stick that appears wherever the thumb lands on
// the left. A tap on the right half jumps, beside the two buttons there.
//
//   const steer = makeSteer(area, { onStick })    onStick(null or { x, y, dx, dy } in pixels of the area)
//   steer.read() → { x, y, b }                    the input of the rules
//   steer.hold(1 or 2, true or false)             the buttons for jump and push
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }
const DOES = { Space: 1, ShiftLeft: 2, ShiftRight: 2, KeyE: 2 }
const FULL = 44, FAR = 62 // px: how far for full speed, and where the stick comes along

export default function makeSteer(area, { onStick }) {
  const held = new Set(), taps = new Map()
  let stick = null, does = 0
  const writes = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable
  const place = (e) => { const box = area.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top, box.width] }

  const down = (e) => {
    if (e.pointerType === 'mouse' || e.target.closest?.('button')) return // the buttons have their own
    const [x, y, wide] = place(e)
    if (x < wide * 0.55 && !stick) { stick = { id: e.pointerId, x, y, dx: 0, dy: 0 }; onStick(stick) } else if (x >= wide * 0.55) taps.set(e.pointerId, 1)
    area.setPointerCapture?.(e.pointerId)
  }
  const move = (e) => {
    if (e.pointerId !== stick?.id) return
    const [x, y] = place(e)
    let dx = x - stick.x, dy = y - stick.y
    const d = Math.hypot(dx, dy)
    if (d > FAR) { stick.x += dx * (1 - FAR / d); stick.y += dy * (1 - FAR / d); dx *= FAR / d; dy *= FAR / d }
    stick.dx = dx
    stick.dy = dy
    onStick(stick)
  }
  const up = (e) => { taps.delete(e.pointerId); if (e.pointerId === stick?.id) { stick = null; onStick(null) } }
  const press = (e) => {
    if (!(e.code in KEYS || e.code in DOES) || e.ctrlKey || e.metaKey || e.altKey || writes(e)) return
    // Space on a focused button belongs to the button.
    if (e.code === 'Space' && e.target?.closest?.('button, a, [role="button"]')) return
    e.preventDefault()
    held.add(e.code)
  }
  const release = (e) => held.delete(e.code)
  const drop = () => { held.clear(); taps.clear(); does = 0; if (stick) { stick = null; onStick(null) } }

  area.addEventListener('pointerdown', down)
  area.addEventListener('pointermove', move)
  area.addEventListener('pointerup', up)
  area.addEventListener('pointercancel', up)
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', drop)

  return {
    read() {
      let x = 0, y = 0, b = does | (taps.size ? 1 : 0)
      for (const code of held) { if (KEYS[code]) { x += KEYS[code][0]; y += KEYS[code][1] } else b |= DOES[code] }
      if (stick && !x && !y) { x = stick.dx / FULL; y = -stick.dy / FULL }
      const n = Math.max(1, Math.hypot(x, y))
      return { x: Math.round((x / n) * 127), y: Math.round((y / n) * 127), b }
    },
    hold(bit, on) { does = on ? does | bit : does & ~bit },
    dispose() {
      area.removeEventListener('pointerdown', down)
      area.removeEventListener('pointermove', move)
      area.removeEventListener('pointerup', up)
      area.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', drop)
    },
  }
}
