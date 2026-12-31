// What the player wants: keys or the thumb as on Thin Floor, or the mouse. One goes to
// where the mouse points, as fast as it is far; a click throws the tin.
import makeKeys from '../thin-floor/steer.js'

const NEAR = 0.35, FULL = 1.5 // metres: here one stands still, and from here on one runs

export default function makeSteer(area, { onStick, toFloor }) {
  const keys = makeKeys(area, { onStick }), mouse = { x: 0, y: 0, here: false, leads: false, down: false }
  const place = (e) => { const box = area.getBoundingClientRect(); mouse.x = e.clientX - box.left; mouse.y = e.clientY - box.top }
  const move = (e) => { if (e.pointerType !== 'mouse') return; place(e); mouse.here = mouse.leads = true }
  const down = (e) => { if (e.pointerType !== 'mouse' || e.button || e.target.closest?.('button')) return; place(e); mouse.here = mouse.leads = mouse.down = true }
  const up = (e) => { if (e.pointerType === 'mouse') mouse.down = false }
  const away = () => { mouse.here = mouse.down = false }
  const on = [['pointermove', move], ['pointerdown', down], ['pointerup', up], ['pointerleave', away]]
  on.forEach(([name, f]) => area.addEventListener(name, f))
  window.addEventListener('blur', away)
  return {
    /** at: where the own figure stands, { x, y } in the rules' metres. */
    read(at) {
      const wish = keys.read()
      if (wish.x || wish.y) mouse.leads = false
      else if (mouse.leads && mouse.here && at) {
        const to = toFloor(mouse.x, mouse.y)
        if (to) {
          const dx = to[0] - at.x, dy = to[1] - at.y, d = Math.hypot(dx, dy), k = d < NEAR ? 0 : Math.min(1, d / FULL)
          if (k) { wish.x = Math.round((dx / d) * k * 127); wish.y = Math.round((dy / d) * k * 127) }
        }
      }
      return { x: wish.x, y: wish.y, b: (wish.b & 1) | (mouse.down ? 1 : 0) }
    },
    hold: (on_) => keys.hold(1, on_),
    dispose() { keys.dispose(); on.forEach(([name, f]) => area.removeEventListener(name, f)); window.removeEventListener('blur', away) },
  }
}
