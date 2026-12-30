import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { AT, CENTRE, HOLES, landings } from './engine'
import makePainter, { EDGE } from './painter'

const ACROSS = 7 + EDGE * 2

// A hole for fingers, clicks and screen readers. What one sees the painter draws.
const Hole = memo(function Hole({ h, sweet, land, picked, can, onPress }) {
  const [r, c] = HOLES[h], at = (v) => `${((EDGE + v) / ACROSS) * 100}%`
  const what = `${sweet ? 'macaron' : 'empty'}${h === CENTRE ? ', centre' : ''}${land ? ', lands here' : can ? ', can jump' : ''}`
  return <Button variant="bare" tabIndex={-1} aria-label={`Row ${r + 1}, column ${c + 1}, ${what}`} aria-pressed={sweet ? picked : undefined} className="peg-hole" style={{ left: at(c), top: at(r) }} onClick={(e) => { if (!e.detail) onPress(h) }} />
})

// Tap a sweet and then a hole, or drag it there. What is under the finger goes
// straight to the painter, so dragging does not re-render.
export default function Board({ stage, canvas, card, puzzle, on, pegs, won, stuck, picked, cursor, lit, onPress, onPick, onJump }) {
  const table = useRef(null), painter = useRef(null), drag = useRef(null)
  const [near, setNear] = useState(null)

  useEffect(() => {
    painter.current = makePainter({ stage: stage.current, canvas: canvas.current, board: table.current, card: card.current })
    return () => painter.current.stop()
  }, [stage, canvas, card])

  // A key can undo or deal while a finger is down: that ends the drag.
  useEffect(() => {
    const d = drag.current
    if (!d) return
    drag.current = null
    setNear(null)
    painter.current.drop(d.p)
  }, [pegs])

  const goals = useMemo(() => (picked == null ? [] : landings(on, picked)), [on, picked])
  useEffect(() => { painter.current.show({ puzzle, pegs, goals, picked, near, cursor, lit, won, stuck }) }, [puzzle, pegs, goals, picked, near, cursor, lit, won, stuck])

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  useEffect(() => {
    const el = table.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])

  const where = (e) => { const b = table.current.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height].map((v) => v * ACROSS - EDGE) }
  const down = (e) => {
    if (won || drag.current || e.button) return
    const [x, y] = where(e), h = AT[`${Math.floor(y)},${Math.floor(x)}`]
    if (h == null) { onPick(null); return }
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, h, p: pegs.findIndex((q) => !q.gone && q.at === h), x, y, goals: landings(on, h), moved: false, near: null }
  }
  const move = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId || !d.goals.length) return
    const [x, y] = where(e)
    if (!d.moved && Math.hypot(x - d.x, y - d.y) < 0.14) return
    if (!d.moved) { d.moved = true; onPick(d.h) }
    painter.current.drag(d.p, HOLES[d.h][1] + 0.5 + x - d.x, HOLES[d.h][0] + 0.5 + y - d.y)
    const goal = d.goals.find((g) => Math.hypot(HOLES[g][1] + 0.5 - x, HOLES[g][0] + 0.5 - y) < 0.85) ?? null
    if (goal !== d.near) { d.near = goal; setNear(goal) }
  }
  const end = (e, cancelled) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    setNear(null)
    if (!d.moved) { if (!cancelled) onPress(d.h); return }
    if (cancelled || d.near == null) { painter.current.drop(d.p); onPick(null) } else onJump(d.h, d.near)
  }

  return (
    <div
      ref={table} className="peg-board" data-won={won || undefined} role="group" aria-label="Plate, 33 holes in a cross"
      onPointerDown={down} onPointerMove={move} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}
    >
      {HOLES.map((_, h) => <Hole key={h} h={h} sweet={on[h]} land={goals.includes(h)} picked={picked === h} can={on[h] && landings(on, h).length > 0} onPress={onPress} />)}
    </div>
  )
}
