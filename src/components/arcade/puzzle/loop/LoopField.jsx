import { useCallback, useEffect, useRef } from 'react'
import { LINE } from './grid.js'
import usePen from './usePen'

// What one touches of a loop puzzle: a clear sheet over the picture, `pad` cells
// wider than the outer points on each side, and the board in words.
//   say(i)     what a cell holds, and how much of it is done
export default function LoopField({ field, g, n, marks, won, tool, cursor, pad, label, play, tick, aim, say }) {
  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. Pointer events still come through when it is stopped.
  // A solved board lets go again, so the page scrolls from it.
  useEffect(() => {
    if (won) return undefined
    const el = field.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [won, field])

  // Measured once per stroke, because asking makes the browser lay out, and again
  // when the board changes its size under the finger (a note beside it got shorter).
  const box = useRef(null)
  useEffect(() => {
    const size = new ResizeObserver(() => { box.current = null })
    size.observe(field.current)
    return () => size.disconnect()
  }, [field])
  const spot = useCallback((e) => {
    if (e.type === 'pointerdown' || !box.current || e.pointerType === 'mouse') box.current = field.current.getBoundingClientRect()
    const k = (g.cols - 1 + 2 * pad) / box.current.width
    return [(e.clientX - box.current.left) * k - pad, (e.clientY - box.current.top) * k - pad]
  }, [g, pad, field])
  const pen = usePen({ g, marks, tool, off: won, spot, play, tick, aim })
  const touched = (e) => { const [x, y] = spot(e).map(Math.round); cursor.point(Math.min(g.rows - 1, Math.max(0, y)), Math.min(g.cols - 1, Math.max(0, x))) }
  return (
    <div ref={field} className="loop-field" role="group" aria-label={label} data-won={won || undefined} {...pen} onPointerDown={(e) => { touched(e); pen.onPointerDown(e) }}>
      <table className="sr-only">
        <caption>{marks.filter((m) => m === LINE).length} drawn</caption>
        <tbody>{Array.from({ length: n }, (_, r) => <tr key={r}><th scope="row">Row {r + 1}</th>{Array.from({ length: n }, (_, c) => <td key={c}>{say(r * n + c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
