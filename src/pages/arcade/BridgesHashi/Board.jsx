import { memo, useEffect, useRef, useState } from 'react'
import { blocked, laneTo, net } from './engine'

const R = 0.4 // island radius, in cells
const PAD = 0.12 // water left round the edge

// The ring round an island: one piece for each bridge it needs.
const pieces = (k, on) => Array.from({ length: on }, (_, j) => (j === on - 1 ? `0.76 ${k}` : '0.76 0.24')).join(' ')

const Lane = memo(function Lane({ lane, v, tone, aim }) {
  const { across, r1, c1, r2, c2 } = lane, gap = R + 0.07
  const ends = across ? { x1: c1 + gap, x2: c2 - gap, y1: r1, y2: r2 } : { x1: c1, x2: c2, y1: r1 + gap, y2: r2 - gap }
  return (
    <g className="lane" data-v={v} data-tone={tone} data-across={across || undefined}>
      {aim && <line {...ends} className="lane-aim" />}
      <line {...ends} className="plank" />
      <line {...ends} className="plank plank-b" />
    </g>
  )
})

const Isle = memo(function Isle({ r, c, k, have, i, picked, near, cursor, cut, lit, onPress }) {
  const state = have > k ? 'over' : have === k ? 'done' : undefined
  const to = have > k ? `${have - k} too many` : have === k ? 'complete' : `${k - have} still needed`
  return (
    <g
      role="button" aria-label={`Island ${k}, row ${r + 1}, column ${c + 1}, ${to}`} aria-pressed={picked}
      className="isle" data-state={state} data-picked={picked || undefined} data-near={near || undefined} data-cut={cut || undefined} data-lit={lit || undefined}
      style={{ '--wait': `${(r + c) * 45}ms` }} onClick={(e) => { if (!e.detail) onPress(i) }}
    >
      <g className="isle-body">
        <circle cx={c} cy={r} r={R + 0.22} className="isle-glow" />
        <circle cx={c} cy={r} r={R - 0.05} className="isle-face" />
        <circle cx={c} cy={r} r={R - 0.05} className="isle-lamp" />
        <circle cx={c} cy={r} r={R} pathLength={k} strokeDasharray={k > 1 ? '0.76 0.24' : undefined} className="isle-ring" transform={`rotate(-90 ${c} ${r})`} />
        {have > 0 && <circle cx={c} cy={r} r={R} pathLength={k} strokeDasharray={have < k ? pieces(k, have) : undefined} className="isle-ring isle-ring-on" transform={`rotate(-90 ${c} ${r})`} />}
        <text x={c} y={r} dy="0.02" className="isle-n">{k}</text>
      </g>
      {cursor && <circle cx={c} cy={r} r={R + 0.14} className="isle-cursor" />}
    </g>
  )
})

// Drag from an island towards another, or tap one and then the other. The
// line to the finger is moved directly, so dragging does not re-render.
export default function Board({ puzzle, marks, won, picked, cursor, wrong, focus, cut, onPress, onPick, onBuild }) {
  const { n, isles } = puzzle, g = net(puzzle)
  const map = useRef(null), drag = useRef(null), rope = useRef(null)
  const [target, setAim] = useState(null) // the lane a drag would build on
  const aim = target < g.lanes.length ? target : null // a new map may have fewer lanes

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  useEffect(() => {
    const el = map.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [])

  // A key can undo or deal while a finger is down: that ends the drag.
  useEffect(() => {
    if (!drag.current) return
    drag.current = null
    rope.current.setAttribute('d', '')
    setAim(null)
  }, [puzzle, marks])

  const spot = (e) => {
    const b = map.current.getBoundingClientRect()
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
    rope.current.setAttribute('d', `M${c} ${r}L${x} ${y}`)
    const lane = far < 0.5 ? -1 : Math.abs(dy) > Math.abs(dx) ? laneTo(g, d.i, Math.sign(dy), 0) : laneTo(g, d.i, 0, Math.sign(dx))
    if (lane !== d.lane) { d.lane = lane; setAim(lane) }
  }
  const end = (e, cancelled) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    rope.current.setAttribute('d', '')
    setAim(null)
    if (cancelled) { onPick(null); return }
    if (!d.moved) { onPress(d.i); return }
    onPick(null)
    if (d.lane >= 0) onBuild(d.lane)
  }

  const open = (e) => (marks[e] > 0 || !blocked(g, marks, e))
  const shown = aim != null ? [aim] : picked == null ? [] : g.around[picked].filter(open)
  const near = new Set(shown.filter((e) => e >= 0).flatMap((e) => [g.lanes[e].a, g.lanes[e].b]))
  return (
    <svg
      ref={map} viewBox={`${-0.5 - PAD} ${-0.5 - PAD} ${n + PAD * 2} ${n + PAD * 2}`} className="hashi" data-won={won || undefined} role="group" aria-label={`Map, ${n} by ${n}, ${isles.length} islands`}
      onPointerDown={down} onPointerMove={move} onPointerUp={(e) => end(e)} onPointerCancel={(e) => end(e, true)}
    >
      <defs>
        <pattern id="hashi-sea" width="1" height="1" x="-0.5" y="-0.5" patternUnits="userSpaceOnUse"><circle cx="0.5" cy="0.5" r="0.035" className="sea-dot" /></pattern>
        <radialGradient id="hashi-lamp"><stop offset="0" stopColor="#fff6dc" /><stop offset="0.55" stopColor="#ffd985" /><stop offset="1" stopColor="rgb(var(--accent-c))" /></radialGradient>
        <radialGradient id="hashi-glow"><stop offset="0.4" stopColor="rgb(var(--accent-c))" stopOpacity="0.5" /><stop offset="1" stopColor="rgb(var(--accent-c))" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="-0.5" y="-0.5" width={n} height={n} fill="url(#hashi-sea)" />
      {g.lanes.map((lane, e) => (
        <Lane key={e} lane={lane} v={marks[e]} aim={!won && shown.includes(e)} tone={wrong?.includes(e) ? 'wrong' : focus?.e === e ? 'focus' : aim != null && !open(e) && aim === e ? 'wrong' : undefined} />
      ))}
      <path ref={rope} className="rope" />
      {isles.map(([r, c, k], i) => (
        <Isle
          key={i} i={i} r={r} c={c} k={k} have={g.around[i].reduce((s, e) => s + marks[e], 0)}
          picked={picked === i} near={picked !== i && near.has(i)} cursor={cursor === i} cut={cut.includes(i)} lit={focus?.at === i} onPress={onPress}
        />
      ))}
    </svg>
  )
}
