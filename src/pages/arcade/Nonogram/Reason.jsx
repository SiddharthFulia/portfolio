import { ring, span } from '../../../components/arcade/puzzle/pencil'

// Why a step is right, drawn on the board in blue: where a run can lie in its
// line, and the cells that follow from it. Two places for one run stand on the
// two sides of the line, so one sees where they meet. A Check rings what is
// wrong in red.
export default function Reason({ w, h, line, spans = [], cells = [], wrong = [], open = false }) {
  const row = line < h, at = row ? line : line - h
  const foot = (k) => (spans.length === 2 && k === 1 && spans[0][1] > spans[1][0] ? 1 : 0)
  const lines = spans.map(([from, to], k) => {
    const side = foot(k), out = at + (side ? 1.13 : -0.13), dir = side ? -0.17 : 0.17
    return row ? span(from + 0.06, out, to - 0.06, out, dir, k + at) : span(out, from + 0.06, out, to - 0.06, dir, k + at)
  })
  return (
    <svg className="ng-reason" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {open && cells.map((i) => <rect key={i} className="ng-open" x={(i % w) + 0.12} y={Math.floor(i / w) + 0.12} width="0.76" height="0.76" rx="0.1" />)}
      {lines.map((d, k) => <g key={d} style={{ '--turn': `${k * 160}ms` }}><path className="ng-halo" d={d} /><path className="ng-span pencil-once" pathLength="1" strokeDasharray="1 1" d={d} /></g>)}
      {wrong.map((i) => <path key={i} className="ng-wrong pencil-once" pathLength="1" strokeDasharray="1 1" d={ring((i % w) + 0.5, Math.floor(i / w) + 0.5, 0.52, i)} />)}
    </svg>
  )
}
