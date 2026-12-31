// Where the player wants the mallet: the mouse, a finger or the keys.
//
//   const steer = makeSteer(canvas, { toTable, along })
//     toTable(px, py) → [x, y] on the table under a place of the screen
//     along() → [[x, y], [x, y]] what "right" and "up" on the screen are on the table
//   steer.read(dt, mallet) → [x, y] or null before the player did anything
//   steer.again()            the table moved under a hand that rests on it
const KEYS = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1] }
const LIFT = 54 // px: the mallet lies above the finger, so that one sees it

export default function makeSteer(canvas, { toTable, along, stay }) {
  let wish = null, finger = null, speed = 0
  let under = null // the place of the canvas under a hand that rests there
  const held = new Set()
  const writes = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable

  const point = (e) => {
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top
    const lift = e.pointerType === 'mouse' ? 0 : LIFT * Math.max(0.2, Math.min(1, (box.height - y) / 110))
    under = e.target === canvas ? [x, y - lift] : null
    wish = toTable(x, y - lift)
  }
  const down = (e) => {
    if (e.pointerType === 'mouse') { point(e); return }
    if (finger !== null) return
    finger = e.pointerId
    canvas.setPointerCapture?.(e.pointerId)
    point(e)
  }
  const move = (e) => { if (e.pointerType === 'mouse' || e.pointerId === finger) point(e) }
  const up = (e) => { if (e.pointerId === finger) finger = under = null }
  const press = (e) => {
    if (!KEYS[e.code] || e.ctrlKey || e.metaKey || e.altKey || writes(e)) return
    e.preventDefault()
    held.add(e.code)
  }
  const release = (e) => held.delete(e.code)
  const drop = () => { held.clear(); finger = under = null }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('keydown', press)
  window.addEventListener('keyup', release)
  window.addEventListener('blur', drop)

  return {
    read(dt, mallet) {
      let x = 0, y = 0
      for (const code of held) { x += KEYS[code][0]; y += KEYS[code][1] }
      if (!x && !y) speed = 0
      else {
        const [right, ahead] = along(), n = Math.hypot(x, y)
        speed = Math.min(3, Math.max(1.1, speed + 11 * dt))
        under = null
        wish ??= [mallet.x, mallet.y]
        wish = stay([wish[0] + ((right[0] * x + ahead[0] * y) / n) * speed * dt, wish[1] + ((right[1] * x + ahead[1] * y) / n) * speed * dt])
      }
      return wish
    },
    again() { if (under) wish = toTable(...under) },
    dispose() {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', drop)
    },
  }
}
