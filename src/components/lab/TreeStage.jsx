// The tree drawing of the BST, red-black and heap demos. A node keeps its key,
// so when the tree changes it glides to its new place and its lines follow.
//
//   nodes  [{ key, x, y, text, fill, stroke, lit, note }]   lit = glow, note = small text above
//   edges  [{ key, x1, y1, x2, y2 }]
import { useEffect, useState } from 'react'

const QUERY = '(max-width: 640px)'
export function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(QUERY).matches)
  useEffect(() => {
    const mq = window.matchMedia(QUERY)
    const on = () => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

const MOVE = '[transition:transform_420ms_cubic-bezier(0.22,1,0.36,1),d_420ms_cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'

export default function TreeStage({ nodes, edges, w, h, minWidth = 0, r = 22, empty = 'The tree is empty', label }) {
  return (
    <div className='flex min-h-[320px] w-full overflow-x-auto rounded-2xl bg-bg p-3 sm:min-h-[420px]'>
      <svg role='img' aria-label={label} viewBox={`0 0 ${w} ${h}`} className='m-auto h-auto max-h-[620px] w-full select-none' style={{ minWidth }}>
        {edges.map((e) => {
          const d = `M${e.x1} ${e.y1}L${e.x2} ${e.y2}`
          return <path key={e.key} d={d} className={MOVE} style={{ d: `path("${d}")` }} stroke='#4b5566' strokeWidth='2' fill='none' />
        })}
        {nodes.map((n) => (
          <g key={n.key} className={MOVE} style={{ transform: `translate(${n.x}px, ${n.y}px)` }}>
            {n.lit && <circle r={r + 7} fill={n.stroke} opacity='0.28' />}
            <circle r={r} fill={n.fill} stroke={n.stroke} strokeWidth={n.lit ? 3 : 2} style={{ transition: 'fill 0.3s, stroke 0.3s' }} />
            <text y='5' textAnchor='middle' fill='#fff' fontSize='15' fontWeight='650'>{n.text}</text>
            {n.note != null && <text y={-r - 7} textAnchor='middle' fill='#a3adbd' fontSize='12'>{n.note}</text>}
          </g>
        ))}
        {!nodes.length && <text x={w / 2} y={h / 2} textAnchor='middle' fill='#a3adbd' fontSize='17'>{empty}</text>}
      </svg>
    </div>
  )
}
