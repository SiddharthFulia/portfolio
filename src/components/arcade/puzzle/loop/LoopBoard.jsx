import { memo, useCallback, useEffect, useMemo, useRef } from 'react'
import { CROSS, DIRS, LINE } from './grid.js'
import usePen from './usePen'

export const U = 40 // one cell, in drawing units
const BEND = 0.62 // how much of each half edge a corner uses

// The line is drawn point by point: each point owns the halves of its own edges.
// Two halves at a right angle become a curve, so the loop bends like a cord.
function halves(mask, v, cols) {
  const x = (v % cols) * U, y = Math.floor(v / cols) * U
  const at = (d, k) => `${x + (DIRS[d][1] * U * k) / 2} ${y + (DIRS[d][0] * U * k) / 2}`
  const dirs = [0, 1, 2, 3].filter((d) => mask & (1 << d))
  if (dirs.length === 2 && dirs[1] - dirs[0] !== 2) return `M${at(dirs[0], 1)}L${at(dirs[0], BEND)}Q${x} ${y} ${at(dirs[1], BEND)}L${at(dirs[1], 1)}`
  return dirs.map((d) => `M${at(d, 1)}L${x} ${y}`).join('')
}
const Piece = memo(function Piece({ d, bad }) { return <path d={d} data-bad={bad || undefined} /> })

const ends = (g, e) => g.ends[e].map((v) => [(v % g.cols) * U, Math.floor(v / g.cols) * U])
const edgePath = (g, e) => { const [[a, b], [c, d]] = ends(g, e); return `M${a} ${b}L${c} ${d}` }
const crossPath = (g, e, s = 3.6) => { const [[a, b], [c, d]] = ends(g, e), x = (a + c) / 2, y = (b + d) / 2; return `M${x - s} ${y - s}l${2 * s} ${2 * s}m0 ${-2 * s}l${-2 * s} ${2 * s}` }

// The board both loop games share. `pad` is the margin around the outer points,
// in cells. `children` (cells and clues) sit under the line, `over` on top of it.
// `note` is what a hint or a check points at: { edges, wrong, dot, cell }.
export default function LoopBoard({ g, marks, lines, won, tool, note, cursor, pad, label, play, tick, children, over, cellAt, className }) {
  const svg = useRef(null), ghost = useRef(null)
  const w = (g.cols - 1 + 2 * pad) * U, h = (g.rows - 1 + 2 * pad) * U

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. Pointer events still come through when it is stopped.
  // A solved board lets go again, so the page scrolls from it.
  useEffect(() => {
    if (won) return undefined
    const el = svg.current, hold = (e) => { if (e.cancelable) e.preventDefault() }
    el.addEventListener('touchstart', hold, { passive: false })
    return () => el.removeEventListener('touchstart', hold)
  }, [won])

  const spot = useCallback((e) => {
    const box = svg.current.getBoundingClientRect(), k = w / U / box.width
    return [(e.clientX - box.left) * k - pad, (e.clientY - box.top) * k - pad]
  }, [w, pad])
  const aim = useCallback((e) => { ghost.current?.setAttribute('d', e < 0 ? '' : edgePath(g, e)) }, [g])
  const touched = (e) => { const [x, y] = spot(e).map(Math.round); cursor.point(Math.min(g.rows - 1, Math.max(0, y)), Math.min(g.cols - 1, Math.max(0, x))) }
  const pen = usePen({ g, marks, tool, off: won, spot, play, tick, aim })

  // A loop that closed while something is still open, or a point where lines branch.
  const loose = useMemo(() => new Set(won ? [] : lines.rings.flat()), [won, lines])
  const pieces = g.out.map((out, v) => out.reduce((m, e, d) => (e >= 0 && marks[e] === LINE ? m | (1 << d) : m), 0))
  const paths = pieces.map((mask, v) => (mask ? halves(mask, v, g.cols) : ''))
  const crosses = marks.map((m, e) => (m === CROSS ? crossPath(g, e) : '')).join('')
  const loop = won ? lines.rings[0] : null
  const wrong = note?.wrong || [], hue = (list, mark) => list.filter((e) => marks[e] === mark)

  return (
    <svg
      ref={svg} viewBox={`0 0 ${w} ${h}`} className={`loop-board ${className}`} role="group" aria-label={label}
      data-won={won || undefined} {...pen} onPointerDown={(e) => { touched(e); pen.onPointerDown(e) }}
    >
      <g transform={`translate(${pad * U} ${pad * U})`}>
        <filter id="loop-soft" filterUnits="userSpaceOnUse" x={-U} y={-U} width={w + U} height={h + U}><feGaussianBlur stdDeviation="3.6" /></filter>
        {children}
        {loop && <path className="loop-inside" d={`M${loop.map((v) => `${(v % g.cols) * U} ${Math.floor(v / g.cols) * U}`).join('L')}Z`} />}
        <path ref={ghost} className="loop-ghost" />
        {!won && <path className="loop-crosses" d={crosses} />}
        {note?.edges && <path key={note.edges.join()} className="loop-new" d={note.edges.map((e) => edgePath(g, e)).join('')} />}
        <path className="loop-glow" filter="url(#loop-soft)" d={paths.join('')} />
        <g className="loop-line">
          {paths.map((d, v) => d && <Piece key={v} d={d} bad={lines.degree[v] > 2 || loose.has(v)} />)}
        </g>
        {loop && <g className="loop-lap">{loop.map((v, i) => <path key={v} d={paths[v]} style={{ animationDelay: `${Math.round((i * 1100) / loop.length)}ms` }} />)}</g>}
        <path className="loop-wrong" d={hue(wrong, LINE).map((e) => edgePath(g, e)).join('')} />
        <path className="loop-wrong is-cross" d={hue(wrong, CROSS).map((e) => crossPath(g, e, 4.6)).join('')} />
        {over}
        {note?.dot !== undefined && <circle className="loop-ring" cx={(note.dot % g.cols) * U} cy={Math.floor(note.dot / g.cols) * U} r="9" />}
        {note?.cell !== undefined && <circle className="loop-ring" cx={cellAt(note.cell)[0]} cy={cellAt(note.cell)[1]} r="17" />}
        {cursor.on && !won && <circle className="loop-cursor" cx={cursor.c * U} cy={cursor.r * U} r="8" />}
      </g>
    </svg>
  )
}
