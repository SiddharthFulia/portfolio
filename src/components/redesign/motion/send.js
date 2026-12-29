import { EASE, inView, play, still } from './play'

/** A copy of what was clicked (a suggestion, a preset, a file) travels to the
    place it goes to, which answers with a small nudge. Purely visual. */
export function send(from, to, { nudge = true } = {}) {
  if (!from || !to || still()) return
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  if (!inView(a) || !inView(b)) return
  const copy = from.cloneNode(true)
  copy.removeAttribute('id')
  copy.setAttribute('aria-hidden', 'true')
  copy.setAttribute('data-mo-ghost', '')
  copy.inert = true
  Object.assign(copy.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 1200, pointerEvents: 'none', transition: 'none' })
  document.body.append(copy)
  const x = b.left + Math.min(b.width / 2, a.width / 2 + 12) - (a.left + a.width / 2)
  const y = b.top + Math.min(b.height / 2, 28) - (a.top + a.height / 2)
  const run = copy.animate([
    { translate: '0 0', scale: 1, opacity: 1 },
    { opacity: 0.9, offset: 0.7 },
    { translate: `${x}px ${y}px`, scale: 0.8, opacity: 0 },
  ], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' })
  const away = () => copy.remove()
  run.onfinish = away
  run.oncancel = away
  if (nudge) play(to, [{ scale: 1 }, { scale: 1, offset: 0.4 }, { scale: 1.012, offset: 0.65 }, { scale: 1 }], { duration: 620, easing: EASE, id: 'nudge' })
}
