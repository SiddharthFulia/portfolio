// The board of a table game: the canvas of its scene, and everything a mouse, a
// finger or the keys do to it.
//
//   <Desk box={BOX} spots={SPOTS} scene={sceneRef} make={makeScene} state={…} can={can} onDown onUp />
//
//   box      { x, y, w, h } the part of the world the board shows, in its units
//   spots    [[x, y], …] the places a piece can stand on
//   make     (canvas, box) => scene, with scene.set(state), .point(…), .close()
//   state    what the scene shows; a new object is a change
//   can(i)   whether a press on spot i means something now
//   near     (i) => weight: a spot that is likelier meant is found from further away
//   find     (x, y) => i, instead of reach and near
//   onDown(i, by)          a press begins: 'mouse', 'touch' or 'keys'
//   onUp(i, dragged)       it ends over spot i, -1 for none
//
// The scene hears where the pointer is, scene.point({ x, y, spot, down, by }),
// so a move of the mouse draws no React.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fitBoard } from '../fitBoard'
import useGameKeys from '../useGameKeys'
import { clearShelf } from './bakery'
import './tabletop.css'

const WAYS = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }

export default function Desk({ box, spots, reach = 0.5, scene, make, state, can, near, find, onDown, onUp, start = 0, label, name, className = '', children }) {
  const canvas = useRef(null), held = useRef(null), cursor = useRef(start)
  const [tells, setTells] = useState(''), [lost, setLost] = useState(0)

  useLayoutEffect(() => {
    const s = make(canvas.current, box)
    scene.current = s
    return () => { s.close(); scene.current = null }
  }, [make, box, scene, lost])
  useLayoutEffect(() => { scene.current.set(state) }, [state, scene, lost])
  // A device short of memory may empty all canvases. Then the scene is made anew.
  useEffect(() => {
    const c = canvas.current, again = () => { clearShelf(); setLost((n) => n + 1) }
    c.addEventListener('contextrestored', again)
    return () => c.removeEventListener('contextrestored', again)
  }, [])

  const spotAt = (x, y) => {
    if (find) return find(x, y)
    let best = -1, least = reach
    spots.forEach(([sx, sy], i) => { const far = Math.hypot(sx - x, sy - y) * (near?.(i) ?? 1); if (far < least) { least = far; best = i } })
    return best
  }
  const place = (e) => { const [x, y] = scene.current.stage.at(e); return { x, y, spot: spotAt(x, y) } }
  const byOf = (e) => (e.pointerType === 'mouse' ? 'mouse' : 'touch')

  const pointer = {
    onPointerDown: (e) => {
      if (e.button > 0 || held.current) return
      const p = place(e)
      held.current = { id: e.pointerId, x: p.x, y: p.y, far: 0 }
      e.currentTarget.setPointerCapture?.(e.pointerId)
      scene.current.point({ ...p, down: true, by: byOf(e) })
      onDown?.(p.spot, byOf(e))
    },
    onPointerMove: (e) => {
      const h = held.current
      if (h ? h.id !== e.pointerId : e.pointerType !== 'mouse') return
      const p = place(e)
      if (h) h.far = Math.max(h.far, Math.hypot(p.x - h.x, p.y - h.y))
      scene.current.point({ ...p, down: !!h, by: byOf(e), dragged: h && h.far > 0.3 })
      canvas.current.parentElement.style.cursor = !h && p.spot >= 0 && can?.(p.spot) ? 'pointer' : 'default'
    },
    onPointerUp: (e) => {
      const h = held.current
      if (h?.id !== e.pointerId) return
      held.current = null
      const p = place(e)
      onUp?.(p.spot, h.far > 0.3)
      scene.current.point(e.pointerType === 'mouse' ? { ...p, down: false, by: 'mouse' } : null)
    },
    onPointerCancel: () => { held.current = null; onUp?.(-1, true); scene.current.point(null) },
    onPointerLeave: () => { if (!held.current) scene.current.point(null) },
    onMouseDown: (e) => e.preventDefault(), // the keys stay with the game
  }

  // The keys: a mark that goes from place to place, to the nearest that way.
  useGameKeys((k, e) => {
    if (e.target.closest?.('.game-rail, .game-bar, .game-more, .game-foot, .table-end') && !(k in WAYS)) return
    const way = WAYS[k]
    if (way) {
      if (e.target.closest?.('[role="tablist"], [role="slider"]')) return
      const [x, y] = spots[cursor.current]
      let best = -1, least = Infinity
      if (scene.current.pointed === 'keys') {
        spots.forEach(([sx, sy], i) => {
          const along = (sx - x) * way[0] + (sy - y) * way[1], aside = Math.abs((sx - x) * way[1] + (sy - y) * way[0])
          if (along < 0.1 || aside > along * 1.8) return
          const cost = along + aside * 2.2
          if (cost < least) { least = cost; best = i }
        })
      } else best = cursor.current
      if (best < 0) return
      cursor.current = best
      scene.current.point({ x: spots[best][0], y: spots[best][1], spot: best, by: 'keys' })
      setTells(name?.(best) ?? '')
    } else if ((k === 'enter' || k === ' ') && !e.target.closest?.('button, a')) {
      e.preventDefault()
      const i = cursor.current
      if (scene.current.pointed !== 'keys') { scene.current.point({ x: spots[i][0], y: spots[i][1], spot: i, by: 'keys' }); setTells(name?.(i) ?? ''); return }
      onDown?.(i, 'keys')
      onUp?.(i, false)
    }
  })
  useEffect(() => { const s = scene.current; return () => s?.point(null) }, [scene])

  return (
    <div data-board className={`tt-board ${className}`} style={fitBoard(box.w, box.h)} role="group" aria-label={label} {...pointer}>
      <canvas ref={canvas} className="tt-canvas" aria-hidden="true" />
      <p className="sr-only" role="status">{tells}</p>
      {children}
    </div>
  )
}
