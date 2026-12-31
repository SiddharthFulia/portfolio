// What the player wants. Keys or the left thumb drive. The gun points where the mouse is;
// or the right thumb pulls it round and fires when it lets go, a tap fires straight away;
// or Q and E turn it. Until one of these has been used, it points where one drives.
//
//   const steer = makeSteer(area, { onStick, onAim, toFloor })
//   steer.read(at, dt) → { x, y, a, b }      at: the own place, { x, y, a }, in the rules' metres
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }
const TURNS = { KeyQ: 1, Comma: 1, KeyE: -1, Period: -1 }, QUICK = 3.4 // radians a second
const FULL = 44, FAR = 62, LEAST = 16 // px: full speed, where the stick comes along, and how far the right thumb has to pull

export default function makeSteer(area, { onStick, onAim, toFloor }) {
  const held = new Set(), mouse = { x: 0, y: 0 }
  let left = null, right = null, by = '', angle = 0, shots = 0, down = 0
  const writes = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable
  const place = (e) => { const box = area.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top, box.width] }
  const pull = (s, e) => {
    const [x, y] = place(e)
    let dx = x - s.x, dy = y - s.y
    const d = Math.hypot(dx, dy)
    if (d > FAR) { s.x += dx * (1 - FAR / d); s.y += dy * (1 - FAR / d); dx *= FAR / d; dy *= FAR / d }
    s.dx = dx; s.dy = dy
  }

  const press = (e) => {
    if (e.target.closest?.('button')) return
    const [x, y, wide] = place(e)
    if (e.pointerType === 'mouse') { if (!e.button) { mouse.x = x; mouse.y = y; by = 'mouse'; shots++ } return }
    if (x < wide * 0.5 ? left : right) return
    const s = { id: e.pointerId, x, y, dx: 0, dy: 0, far: false }
    if (x < wide * 0.5) { left = s; onStick(s) } else { right = s; onAim(s) }
    area.setPointerCapture?.(e.pointerId)
  }
  const move = (e) => {
    if (e.pointerType === 'mouse') { [mouse.x, mouse.y] = place(e); by = 'mouse'; return }
    if (e.pointerId === left?.id) { pull(left, e); onStick(left) }
    if (e.pointerId !== right?.id) return
    pull(right, e)
    if (Math.hypot(right.dx, right.dy) > LEAST) { right.far = true; by = 'thumb'; angle = Math.atan2(-right.dy, right.dx) }
    onAim(right)
  }
  const up = (e) => {
    if (e.pointerId === left?.id) { left = null; onStick(null) }
    if (e.pointerId !== right?.id) return
    // Pulled and brought back to the middle: thought better of it.
    if (e.type === 'pointerup' && (!right.far || Math.hypot(right.dx, right.dy) > LEAST)) shots++
    right = null
    onAim(null)
  }
  const keyDown = (e) => {
    if (!(e.code in KEYS || e.code in TURNS || e.code === 'Space') || e.ctrlKey || e.metaKey || e.altKey || writes(e)) return
    if (e.code === 'Space' && e.target?.closest?.('button, a, [role="button"]')) return
    e.preventDefault()
    if (e.code === 'Space' && !e.repeat) shots++
    held.add(e.code)
  }
  const keyUp = (e) => held.delete(e.code)
  const drop = () => { held.clear(); left = right = null; shots = down = 0; onStick(null); onAim(null) }

  const on = [['pointerdown', press], ['pointermove', move], ['pointerup', up], ['pointercancel', up]], far = [['keydown', keyDown], ['keyup', keyUp], ['blur', drop]]
  on.forEach(([name, f]) => area.addEventListener(name, f))
  far.forEach(([name, f]) => window.addEventListener(name, f))
  return {
    read(at, dt) {
      let x = 0, y = 0, turn = 0
      for (const code of held) { if (KEYS[code]) { x += KEYS[code][0]; y += KEYS[code][1] } if (TURNS[code]) turn += TURNS[code] }
      if (left && !x && !y) { x = left.dx / FULL; y = -left.dy / FULL }
      if (turn) { if (by !== 'keys') { by = 'keys'; angle = at.a } angle += turn * QUICK * dt }
      if (by === 'mouse') { const to = toFloor(mouse.x, mouse.y); if (to && Math.hypot(to[0] - at.x, to[1] - at.y) > 0.15) angle = Math.atan2(to[1] - at.y, to[0] - at.x) } else if (!by) angle = Math.hypot(x, y) > 0.2 ? Math.atan2(y, x) : at.a
      // Every press is a button that goes down for a moment, however quickly they follow each other.
      let b = 0
      if (down > 0) { down -= dt; b = down > 0.03 ? 1 : 0 } else if (shots) { shots = Math.min(2, shots) - 1; down = 0.07; b = 1 }
      const n = Math.max(1, Math.hypot(x, y))
      return { x: Math.round((x / n) * 127), y: Math.round((y / n) * 127), a: Math.atan2(Math.sin(angle), Math.cos(angle)), b }
    },
    dispose() { on.forEach(([name, f]) => area.removeEventListener(name, f)); far.forEach(([name, f]) => window.removeEventListener(name, f)) },
  }
}
