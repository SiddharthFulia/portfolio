// Under a finger held on a small cell: the cells around it, enlarged, above the
// finger. `children` is drawn in units of a cell, like the board; `at` is the
// cell in the middle, [column, row]; `place` where the finger is, in percent of
// the box the loupe stands in.
const SEEN = 3.4 // cells from side to side

export default function Loupe({ at: [c, r], place: [left, top], children }) {
  return (
    <div className="loupe" aria-hidden="true" style={{ left: `${left}%`, top: `${top}%` }} data-side={left < 30 ? 'left' : left > 70 ? 'right' : undefined}>
      <svg viewBox={`${c + 0.5 - SEEN / 2} ${r + 0.5 - SEEN / 2} ${SEEN} ${SEEN}`}>
        {children}
        <rect x={c} y={r} width="1" height="1" rx="0.06" className="loupe-aim" />
      </svg>
    </div>
  )
}
