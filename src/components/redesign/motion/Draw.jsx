// Drawings and charts that build themselves once their data is there.
//
//   <Draw on={data}><svg>…</svg></Draw>      wraps one element, adds nothing
//
// Inside, mark what takes part:
//   data-draw          a line that is drawn from its start (path, line, circle …)
//   data-grow          a bar that grows from its foot;  data-grow="x" from the left
//   data-pop           a dot or mark that lands
// Order is document order; the whole build stays under 600 ms however many
// parts there are. `on` changes: it builds again.
import { Children, cloneElement, useCallback, useLayoutEffect, useRef } from 'react'
import { onScreen, play, still } from './play'

function build(root, { lines = 520, room = 260 } = {}) {
  const share = (list, part) => list.slice(0, 160).forEach((el, i) => part(el, (i / Math.max(1, Math.min(list.length, 160) - 1)) * room))
  const all = (sel) => [...(root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)]
  share(all('[data-draw]'), (el, d) => {
    let length = 0
    try { length = el.getTotalLength() } catch { return }
    if (!length) return
    play(el, [{ strokeDasharray: `${length} ${length}`, strokeDashoffset: length }, { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0 }], { duration: lines, delay: d * 0.3, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', id: 'draw' })
  })
  share(all('[data-grow]'), (el, d) => {
    const x = el.dataset.grow === 'x'
    play(el, [{ scale: x ? '0 1' : '1 0' }, { scale: '1 1' }], { duration: 340, delay: d, id: 'draw' })
  })
  share(all('[data-pop]'), (el, d) => {
    play(el, [{ scale: 0, opacity: 0 }, { opacity: 1, offset: 0.4 }, { scale: 1, opacity: 1 }], { duration: 300, delay: 80 + d, easing: 'cubic-bezier(0.34, 1.5, 0.64, 1)', id: 'draw' })
  })
}

export default function Draw({ on = true, children }) {
  const child = Children.only(children)
  const inner = child.ref
  const host = useRef(null)
  const set = useCallback((el) => {
    host.current = el
    if (typeof inner === 'function') inner(el)
    else if (inner) inner.current = el
  }, [inner])
  useLayoutEffect(() => {
    if (!host.current || on == null || on === false || still()) return undefined
    return onScreen(host.current, () => host.current && build(host.current))
  }, [on])
  return cloneElement(child, { ref: set })
}
