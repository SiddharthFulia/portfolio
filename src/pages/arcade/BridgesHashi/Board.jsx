import { memo, useEffect, useRef } from 'react'
import { laneTo, net } from './engine'
import { PAD } from './fjord'

const Isle = memo(function Isle({ r, c, k, have, i, n, picked, onPress }) {
  const to = have > k ? `${have - k} too many` : have === k ? 'complete' : `${k - have} still needed`, pct = (v) => `${((v + PAD) / (n + 2 * PAD)) * 100}%`
  return (
    <div
      role="button" aria-label={`Island ${k}, row ${r + 1}, column ${c + 1}, ${to}`} aria-pressed={picked}
      className="isle" style={{ left: pct(c), top: pct(r), width: `${100 / (n + 2 * PAD)}%` }} onClick={(e) => { if (!e.detail) onPress(i) }}
    />
  )
})

// The clear sheet over the picture (fjord.js, lamps.js). Drag from an island
// towards another, or tap one and then the other. Where the finger is goes into
// `pull` and straight to the picture, so dragging does not render anything here.
export default function Board({ field, puzzle, marks, have, won, picked, pull, wake, onAim, onPress, onPick, onBuild }) {
  const { n, isles } = puzzle, g = net(puzzle), drag = useRef(null)

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  useEffect(() => {
    const el = field.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [field])

  const drop = () => { drag.current = null; pull.current = null; onAim(null); wake() }
  // A key can undo or deal while a finger is down: that ends the drag.
  useEffect(() => { if (drag.current) drop() }, [puzzle, marks]) // eslint-disable-line react-hooks/exhaustive-deps

  const spot = (e) => {
    const b = field.current.getBoundingClientRect()
    return [(e.clientY - b.top) / b.height, (e.clientX - b.left) / b.width].map((v) => v * (n + PAD * 2) - 0.5 - PAD)
  }
  const down = (e) => {
    if (won || drag.current || e.button) return
    const [y, x] = spot(e)
    let i = -1, near = 0.75
    isles.forEach(([r, c], j) => { const d = Math.hypot(r - y, c - x); if (d < near) { near = d; i = j } })
    // Pressing a bridge itself adds the second one, or takes it away.
    const hit = i < 0 ? g.lanes.findIndex((l, k) => marks[k] && (l.across ? Math.abs(l.r1 - y) < 0.4 && x > l.c1 && x < l.c2 : Math.abs(l.c1 - x) < 0.4 && y > l.r1 && y < l.r2)) : -1
    if (hit >= 0) { onBuild(hit); return }
    if (i < 0) { onPick(null); return }
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, i, moved: false, lane: null }
  }
  const move = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const [y, x] = spot(e), [r, c] = isles[d.i], dy = y - r, dx = x - c, far = Math.hypot(dy, dx)
    if (!d.moved && far < 0.5) return
    if (!d.moved) { d.moved = true; onPick(d.i) }
    pull.current = { i: d.i, x, y }
    const lane = far < 0.5 ? -1 : Math.abs(dy) > Math.abs(dx) ? laneTo(g, d.i, Math.sign(dy), 0) : laneTo(g, d.i, 0, Math.sign(dx))
    if (lane !== d.lane) { d.lane = lane; onAim(lane) }
    wake()
  }
  const end = (e, cancelled) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drop()
    if (cancelled) { onPick(null); return }
    if (!d.moved) { onPress(d.i); return }
    onPick(null)
    if (d.lane >= 0) onBuild(d.lane, d.i)
  }

  return (
    <div
      ref={field} className="hashi" data-won={won || undefined} role="group" aria-label={`Map, ${n} by ${n}, ${isles.length} islands`}
      onPointerDown={down} onPointerMove={move} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}
    >
      {isles.map(([r, c, k], i) => <Isle key={i} i={i} r={r} c={c} k={k} n={n} have={have[i]} picked={picked === i} onPress={onPress} />)}
    </div>
  )
}
