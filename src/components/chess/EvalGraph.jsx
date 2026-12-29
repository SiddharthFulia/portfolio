// Evaluation over the game. When a move arrives the curve slides to its new
// shape instead of jumping; between moves nothing runs.
//
// Props:
//   history — Array<{score: { type: 'cp'|'mate', value: number } | null, depth }>
//   ply     — move being looked at (marks it on the curve), default the last

import { useEffect, useRef } from 'react'
import { whiteShare } from './EvalBar'
import { prefersStill } from './boardFx'

const W = 300
const H = 64

// The game starts even. Moves without a score take the value before them, so
// the line has no holes.
const values = (history) => {
  let last = 50
  return [50, ...history.map(e => { if (e?.score) last = whiteShare(e.score); return last })]
}

function shapes(ys, span) {
  const x = (i) => (span > 1 ? (i / (span - 1)) * W : W)
  const pts = ys.map((v, i) => `${x(i).toFixed(1)},${(H - (v / 100) * H).toFixed(1)}`)
  if (!pts.length) return ['', '', [W, H / 2]]
  const line = `M${pts.join('L')}`
  return [line, `${line}L${x(ys.length - 1).toFixed(1)},${H}L0,${H}Z`, pts.at(-1).split(',')]
}

export default function EvalGraph({ history }) {
  const lineRef = useRef(null)
  const areaRef = useRef(null)
  const dotRef = useRef(null)
  const shown = useRef(null)
  const key = values(history).map(v => v.toFixed(1)).join(' ')

  useEffect(() => {
    const target = key ? key.split(' ').map(Number) : []
    const draw = (ys, span) => {
      const [line, area, dot] = shapes(ys, span)
      lineRef.current?.setAttribute('d', line)
      areaRef.current?.setAttribute('d', area)
      dotRef.current?.setAttribute('cx', dot[0]); dotRef.current?.setAttribute('cy', dot[1])
    }
    const from = shown.current
    shown.current = target
    if (!from?.length || !target.length || prefersStill()) { draw(target, target.length); return }
    // New points start where the curve ended and travel from there.
    const start = target.map((_, i) => from[i] ?? from.at(-1))
    const t0 = performance.now()
    let raf
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 420)
      const e = 1 - (1 - p) ** 3
      draw(target.map((v, i) => start[i] + (v - start[i]) * e), Math.max(2, from.length + (target.length - from.length) * e))
      if (p < 1) raf = requestAnimationFrame(step)
      else draw(target, target.length)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [key])

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full overflow-hidden rounded-md" preserveAspectRatio="none" style={{ height: H, background: '#26262d' }}
      aria-label="Evaluation over the game" role="img">
      <path ref={areaRef} fill="#f4efe4" opacity="0.92" />
      <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="#8b8b96" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      <path ref={lineRef} fill="none" stroke="#f6b23c" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle ref={dotRef} r="3" fill="#f6b23c" />
    </svg>
  )
}
