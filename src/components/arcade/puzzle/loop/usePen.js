import { useRef } from 'react'
import { across, CROSS } from './grid.js'

const TURN = 0.6 // how far past a point, in cells, before the pen moves on to the next

// Mouse and finger on a loop board. Dragging from point to point draws (or, when
// it starts along what is already there, erases); going back over the last step
// takes it away again. A tap marks the nearest edge: line, cross, empty. The
// right button always means crosses. `spot(e)` turns an event into board units.
export default function usePen({ g, marks, tool, off, spot, play, tick, aim }) {
  const stroke = useRef(null), count = useRef(0)

  // The edge nearest to a point, or -1 where that would be a guess.
  const nearest = ([x, y]) => {
    const c = Math.min(g.cols - 1, Math.max(0, Math.round(x))), r = Math.min(g.rows - 1, Math.max(0, Math.round(y)))
    const dx = x - c, dy = y - r, side = Math.abs(dx), rise = Math.abs(dy)
    if (Math.max(side, rise) < 0.14 || (Math.min(side, rise) > 0.4 && Math.abs(side - rise) < 0.1)) return -1
    const wide = dx > 0 ? 1 : 3, tall = dy > 0 ? 2 : 0, out = g.out[r * g.cols + c]
    const [first, second] = side > rise ? [wide, tall] : [tall, wide]
    return out[first] >= 0 ? out[first] : Math.min(side, rise) > 0.14 ? out[second] : -1
  }
  const put = (s, e, mark) => {
    if (s.marks[e] === mark) return
    s.marks = s.marks.slice()
    s.marks[e] = mark
    play(s.marks, s.id)
    tick(mark)
  }

  const down = (e) => {
    if (off || stroke.current || e.button === 1) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const at = spot(e), c = Math.min(g.cols - 1, Math.max(0, Math.round(at[0]))), r = Math.min(g.rows - 1, Math.max(0, Math.round(at[1])))
    stroke.current = { pointer: e.pointerId, id: ++count.current, from: at, point: r * g.cols + c, mark: e.button === 2 ? CROSS : tool, marks, trail: [], erase: null }
    aim(-1)
  }
  const move = (e) => {
    const s = stroke.current
    if (!s) { if (e.pointerType === 'mouse' && !off) aim(nearest(spot(e))); return }
    if (s.pointer !== e.pointerId) return
    if (off) { stroke.current = null; return } // that step solved it
    for (const step of e.nativeEvent.getCoalescedEvents?.() ?? [e]) walk(s, spot(step))
    walk(s, spot(e))
  }
  // Steps towards the pointer one edge at a time, so a fast flick skips nothing.
  const walk = (s, [x, y]) => {
    for (;;) {
      const dx = x - (s.point % g.cols), dy = y - Math.floor(s.point / g.cols)
      const ways = [[Math.abs(dx), dx > 0 ? 1 : 3], [Math.abs(dy), dy > 0 ? 2 : 0]].filter(([far]) => far > TURN).sort((a, b) => b[0] - a[0])
      const way = ways.find(([, d]) => g.out[s.point][d] >= 0)
      if (!way) return
      const e = g.out[s.point][way[1]], last = s.trail[s.trail.length - 1]
      s.point = across(g, e, s.point)
      if (last?.e === e) { s.trail.pop(); put(s, e, last.was); continue }
      const was = s.marks[e]
      s.erase ??= was === s.mark
      s.trail.push({ e, was })
      if (!s.erase) put(s, e, s.mark)
      else if (was === s.mark) put(s, e, 0)
    }
  }
  const up = (e) => {
    const s = stroke.current
    if (!s || s.pointer !== e.pointerId) return
    stroke.current = null
    if (s.trail.length || e.type === 'pointercancel') return
    const edge = nearest(s.from), was = s.marks[edge]
    if (edge >= 0) put(s, edge, s.mark === CROSS ? (was === CROSS ? 0 : CROSS) : (was + 1) % 3)
  }
  return {
    onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up,
    onPointerLeave: () => aim(-1), onContextMenu: (e) => e.preventDefault(),
  }
}
