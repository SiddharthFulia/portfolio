import { memo } from 'react'
import { crossing, shading } from '../../../components/arcade/puzzle/pencil'

// The marks of one row, drawn by hand. Both kinds are always there, and what is
// not on goes back along its own way: that is what undo looks like. `turns` says
// how long each changed cell waits for the one before it, in ms.
export const MarkRow = memo(function MarkRow({ r, w, line, turns }) {
  const wait = turns ? turns.split(',') : null
  return [...line].map((mark, c) => {
    const on = (kind) => (mark === kind ? '' : undefined), seed = r * w + c
    return (
      <g key={c} style={wait?.[c] > 0 ? { '--turn': `${wait[c]}ms` } : undefined}>
        <path className="pencil ng-soft" pathLength="1" d={shading(c, r, seed, 7, 0.12)} data-on={on('1')} />
        <path className="pencil ng-hard" pathLength="1" d={shading(c, r, seed + 300, 12, 0.07)} data-on={on('1')} />
        <path className="pencil ng-cross" pathLength="1" d={crossing(c, r, seed)} data-on={on('2')} />
      </g>
    )
  })
})

// The same without any drawing, for the loupe.
export const StillMarks = memo(function StillMarks({ w, h, marks }) {
  return (
    <>
      <path className="loupe-rules" d={Array.from({ length: w + 1 }, (_, c) => `M${c} 0V${h}`).join('') + Array.from({ length: h + 1 }, (_, r) => `M0 ${r}H${w}`).join('')} />
      {marks.map((mark, i) => mark > 0 && <path key={i} className={mark === 1 ? 'loupe-fill' : 'loupe-cross'} d={(mark === 1 ? shading : crossing)(i % w, Math.floor(i / w), i, mark === 1 ? 9 : undefined)} />)}
    </>
  )
})
