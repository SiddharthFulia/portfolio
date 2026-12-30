import { useEffect, useRef } from 'react'

// Tap and drag on an n x n board of cells. begin(cell, event) starts a stroke
// and paint(cell, strokeId) is called once for every cell the pointer meets,
// the first one included. Nothing is skipped on a fast swipe. Spread the result
// on the board element.
let strokes = 0
export default function usePaint(n, begin, paint) {
  const stroke = useRef(null), board = useRef(null)
  // To the browser a quick drag is a fling, and it then swallows the next tap
  // anywhere on the page. Cancelling the touch leaves the pointer events alone.
  useEffect(() => {
    const el = board.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    // The board may change its size during a stroke, when the note beside it does.
    const size = new ResizeObserver(() => { if (stroke.current) stroke.current.box = el.getBoundingClientRect() })
    size.observe(el)
    return () => { el.removeEventListener('touchstart', hold); size.disconnect() }
  }, [])

  const visit = (s, x, y) => {
    const c = Math.floor(((x - s.box.left) / s.box.width) * n), r = Math.floor(((y - s.box.top) / s.box.height) * n)
    if (r < 0 || c < 0 || r >= n || c >= n || s.seen.has(r * n + c)) return
    s.seen.add(r * n + c)
    paint(r * n + c, s.id)
  }
  const down = (e) => {
    if (stroke.current || (e.pointerType === 'mouse' && e.button === 1)) return
    const box = board.current.getBoundingClientRect()
    const s = { id: ++strokes, pointer: e.pointerId, box, x: e.clientX, y: e.clientY, seen: new Set() }
    const c = Math.floor(((e.clientX - box.left) / box.width) * n), r = Math.floor(((e.clientY - box.top) / box.height) * n)
    if (r < 0 || c < 0 || r >= n || c >= n || begin(r * n + c, e) === false) return
    board.current.setPointerCapture?.(e.pointerId)
    stroke.current = s
    visit(s, e.clientX, e.clientY)
  }
  const move = (e) => {
    const s = stroke.current
    if (!s || s.pointer !== e.pointerId) return
    const steps = Math.ceil(Math.hypot(e.clientX - s.x, e.clientY - s.y) / (s.box.width / n / 3))
    for (let k = 1; k <= steps; k++) visit(s, s.x + ((e.clientX - s.x) * k) / steps, s.y + ((e.clientY - s.y) * k) / steps)
    s.x = e.clientX; s.y = e.clientY
  }
  const up = (e) => { if (stroke.current?.pointer === e.pointerId) stroke.current = null }
  return { ref: board, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onContextMenu: (e) => e.preventDefault() }
}
