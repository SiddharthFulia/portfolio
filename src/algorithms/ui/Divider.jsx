// The bar between two parts of the desk. It can be dragged, moved by the arrow keys
// (Shift for larger steps), and goes back to its usual place with Enter or two clicks.
//
//   <Divider label="Question and code" name="--split" value={0.47} usual={0.47} least={0.25} most={0.7} onDone={keep} />
//     name   a variable of the element around it, the share of its width. With `flat` the
//            bar lies, and the share is that of the lower part
//
// While it moves it writes that variable itself. React hears of it once, at the end.
import { useRef } from 'react'

export default function Divider({ label, name, value, usual, least, most, flat = false, onDone }) {
  const bar = useRef(null), now = useRef(value), frame = useRef(0)
  const put = (x) => {
    now.current = Math.min(most, Math.max(least, x))
    bar.current.parentElement.style.setProperty(name, now.current)
    bar.current.setAttribute('aria-valuenow', Math.round(now.current * 100))
  }
  const done = () => onDone(now.current)
  const onPointerDown = (e) => {
    if (e.button) return
    e.preventDefault()
    const el = bar.current, box = el.parentElement.getBoundingClientRect(), own = el.getBoundingClientRect()
    const off = flat ? e.clientY - own.bottom : e.clientX - own.left // it stays under the same spot of the finger
    el.setPointerCapture(e.pointerId)
    el.dataset.moving = ''
    let at = null
    const move = (ev) => {
      at = flat ? (box.bottom - (ev.clientY - off)) / box.height : (ev.clientX - off - box.left) / box.width
      frame.current ||= requestAnimationFrame(() => { frame.current = 0; put(at) })
    }
    const end = () => {
      cancelAnimationFrame(frame.current); frame.current = 0
      for (const [kind, f] of hears) el.removeEventListener(kind, f)
      delete el.dataset.moving
      if (at !== null) { put(at); done() }
    }
    const hears = [['pointermove', move], ['pointerup', end], ['pointercancel', end]]
    for (const [kind, f] of hears) el.addEventListener(kind, f)
  }
  const onKeyDown = (e) => {
    const more = flat ? 'ArrowUp' : 'ArrowRight', less = flat ? 'ArrowDown' : 'ArrowLeft', step = e.shiftKey ? 0.1 : 0.02
    const to = { [more]: now.current + step, [less]: now.current - step, Home: least, End: most, Enter: usual }[e.key]
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    put(to); done()
  }
  now.current = value
  return (
    <div
      ref={bar} className="alg-divider" data-flat={flat || undefined} role="separator" tabIndex={0} aria-label={label} aria-orientation={flat ? 'horizontal' : 'vertical'}
      aria-valuemin={Math.round(least * 100)} aria-valuemax={Math.round(most * 100)} aria-valuenow={Math.round(value * 100)} title="Drag it, or use the arrow keys. Two clicks set it back."
      onPointerDown={onPointerDown} onKeyDown={onKeyDown} onDoubleClick={() => { put(usual); done() }}
    ><i aria-hidden /></div>
  )
}
