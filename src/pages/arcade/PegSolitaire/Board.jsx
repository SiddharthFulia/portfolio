import { memo, useEffect, useRef, useState } from 'react'
import { AT, CENTRE, HOLES, landings } from './engine'

// Sunset across the full board, top to bottom; each peg keeps its colour.
const HUES = [['#ffe3a1', '#f3a52c'], ['#ffd2a0', '#f08533'], ['#ffc0a6', '#ee6540'], ['#ffb0ae', '#ec4657'], ['#ffa9c4', '#e53d80'], ['#fba8dc', '#d243ab'], ['#eaaef8', '#b04fd2']]
const spot = (h, x = 0, y = 0) => `translate(${HOLES[h][1] + 0.5 + x}px, ${HOLES[h][0] + 0.5 + y}px)`

const Hole = memo(function Hole({ h, peg, land, near, cursor, picked, can, lit, onPress }) {
  const [r, c] = HOLES[h]
  const what = `${peg ? 'peg' : 'empty'}${h === CENTRE ? ', centre' : ''}${land ? ', lands here' : can ? ', can jump' : ''}`
  return (
    <g role="button" aria-label={`Row ${r + 1}, column ${c + 1}, ${what}`} aria-pressed={peg ? picked : undefined} className="hole" transform={`translate(${c + 0.5} ${r + 0.5})`} onClick={(e) => { if (!e.detail) onPress(h) }}>
      <circle r="0.33" className="cup" />
      {h === CENTRE && <circle r="0.44" className="target" />}
      <circle r="0.17" className="landing" data-on={land || undefined} data-near={near || undefined} />
      {lit && <circle r="0.44" className="lit" />}
      {cursor && <rect x="-0.46" y="-0.46" width="0.92" height="0.92" rx="0.2" className="hole-cursor" />}
    </g>
  )
})

const Peg = memo(function Peg({ p, home, at, gone, hops, picked, dull, set }) {
  return (
    <g ref={(el) => set(p, el)} className="peg" data-gone={gone || undefined} data-picked={picked || undefined} data-dull={dull || undefined} style={{ transform: spot(at) }} aria-hidden="true">
      <g className="peg-hop" data-hop={hops ? hops % 2 : undefined}>
        <ellipse cx="0.03" cy="0.12" rx="0.35" ry="0.33" className="peg-shade" />
        <circle r="0.35" fill={`url(#peg-${HOLES[home][0]})`} />
        <ellipse cx="-0.09" cy="-0.15" rx="0.13" ry="0.08" transform="rotate(-28 -0.09 -0.15)" className="peg-shine" />
      </g>
    </g>
  )
})

// Tap a peg then a hole, or drag the peg there. The peg under the finger is
// moved directly, so dragging does not re-render.
export default function Board({ on, pegs, won, stuck, picked, cursor, lit, onPress, onPick, onJump }) {
  const table = useRef(null), marbles = useRef([]), drag = useRef(null)
  const [near, setNear] = useState(null)

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  useEffect(() => {
    const el = table.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])

  // A key can undo or deal while a finger is down: that ends the drag.
  useEffect(() => {
    const d = drag.current
    if (!d) return
    drag.current = null
    setNear(null)
    if (!d.el) return
    delete d.el.dataset.drag
    if (pegs[d.p]) d.el.style.transform = spot(pegs[d.p].at)
  }, [pegs])

  const where = (e) => { const b = table.current.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height].map((v) => v * 7.3 - 0.15) }
  const down = (e) => {
    if (won || drag.current || e.button) return
    const [x, y] = where(e), h = AT[`${Math.floor(y)},${Math.floor(x)}`]
    if (h == null) { onPick(null); return }
    e.currentTarget.setPointerCapture(e.pointerId)
    const goals = landings(on, h), p = pegs.findIndex((q) => !q.gone && q.at === h)
    drag.current = { id: e.pointerId, h, p, x, y, goals, el: goals.length ? marbles.current[p] : null, moved: false, near: null }
  }
  const move = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId || !d.el) return
    const [x, y] = where(e)
    if (!d.moved && Math.hypot(x - d.x, y - d.y) < 0.14) return
    if (!d.moved) { d.moved = true; d.el.dataset.drag = ''; onPick(d.h) }
    d.el.style.transform = spot(d.h, x - d.x, y - d.y)
    const goal = d.goals.find((g) => Math.hypot(HOLES[g][1] + 0.5 - x, HOLES[g][0] + 0.5 - y) < 0.85) ?? null
    if (goal !== d.near) { d.near = goal; setNear(goal) }
  }
  const end = (e, cancelled) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    setNear(null)
    if (!d.moved) { if (!cancelled) onPress(d.h); return }
    delete d.el.dataset.drag
    const goal = cancelled ? null : d.near
    d.el.style.transform = spot(goal ?? d.h)
    if (goal == null) onPick(null)
    else onJump(d.h, goal)
  }

  const goals = picked == null ? [] : landings(on, picked)
  const set = useRef((p, el) => { marbles.current[p] = el }).current
  return (
    <svg
      ref={table} viewBox="-0.15 -0.15 7.3 7.3" className="pegs" data-won={won || undefined} role="group" aria-label="Board, 33 holes in a cross"
      onPointerDown={down} onPointerMove={move} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}
    >
      <defs>
        {HUES.map(([light, deep], i) => <radialGradient key={i} id={`peg-${i}`} cx="0.36" cy="0.3" r="0.85"><stop offset="0" stopColor={light} /><stop offset="0.55" stopColor={deep} /><stop offset="1" stopColor={deep} stopOpacity="0.72" /></radialGradient>)}
        <radialGradient id="peg-dish" cx="0.5" cy="0.38" r="0.7"><stop offset="0" stopColor="#2b2a35" /><stop offset="0.7" stopColor="#1c1b24" /><stop offset="1" stopColor="#131219" /></radialGradient>
        <radialGradient id="peg-cup" cx="0.5" cy="0.62" r="0.62"><stop offset="0" stopColor="#1d1c26" /><stop offset="1" stopColor="#08080c" /></radialGradient>
      </defs>
      <circle cx="3.5" cy="3.5" r="3.63" fill="url(#peg-dish)" />
      <circle cx="3.5" cy="3.5" r="3.6" className="dish-rim" />
      {won && <circle cx="3.5" cy="3.5" r="0.5" className="ripple" />}
      {HOLES.map((_, h) => <Hole key={h} h={h} peg={on[h]} land={goals.includes(h)} near={near === h} cursor={cursor === h} lit={lit === h} picked={picked === h} can={on[h] && landings(on, h).length > 0} onPress={onPress} />)}
      {pegs.map((p, i) => <Peg key={p.home} p={i} {...p} picked={picked === p.at && !p.gone} dull={stuck} set={set} />)}
    </svg>
  )
}
