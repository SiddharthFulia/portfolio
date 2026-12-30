// /codex/slitherlink: one loop between the dots, each number counts its sides.
import { memo } from 'react'
import { U } from '../../../components/arcade/puzzle/loop/LoopBoard'
import LoopGame from '../../../components/arcade/puzzle/loop/LoopGame'
import * as engine from './engine'
import './slither.css'

const RULES = [
  { heading: 'Goal', body: 'Draw one closed loop along the edges between the dots. It never crosses itself, never branches, and there is only one of it.' },
  { heading: 'Numbers', body: 'A number says how many of the four sides of its cell the loop uses. Cells without a number can have any count. A number dims when it has what it needs and turns red when it can no longer come out right.' },
  { heading: 'Where to start', body: 'A 0 has no lines at all, so cross out its sides. A 3 in a corner always uses the two sides on the corner. Two 3s side by side share a line and each has one on the far side too. A line that reaches a dot must leave it again.' },
  { heading: 'Mouse and touch', body: 'Drag from dot to dot to draw. Drag back to take the last step away, or start on a line to rub it out.\nTap an edge for a line, tap again for a cross, and once more to clear it. Crosses are your own notes: the loop does not go here. The Cross button or the right mouse button sets them straight away.' },
  { heading: 'Keyboard', body: 'The arrow keys move over the dots. Hold Shift with an arrow to draw that way, or to rub out. X switches between lines and crosses.\nZ undoes, Y redoes, H gives a hint, N deals a new puzzle and R starts this one again.' },
  { heading: 'Difficulty', body: 'Every puzzle has exactly one answer and never needs a guess.\nEasy is 5×5 and gives way one number at a time. Medium is 7×7 and needs you to think a few steps ahead. Hard is 8×8, with longer chains of “if this, then that”.' },
]

const Cell = memo(function Cell({ x, y, number, state, label }) {
  return (
    <g role="img" aria-label={label}>
      <rect x={x} y={y} width={U} height={U} fill="none" />
      {number >= 0 && <text x={x + U / 2} y={y + U / 2} className="slither-number" data-state={state || undefined}>{number}</text>}
    </g>
  )
})

function Cells({ puzzle: { n, clues }, states, marks, lines }) {
  const bare = Array.from(lines.degree, (k, v) => (k ? '' : `M${(v % (n + 1)) * U} ${Math.floor(v / (n + 1)) * U}h0`)).join('')
  return (
    <>
      <path className="slither-guide" d={Array.from({ length: n + 1 }, (_, i) => `M0 ${i * U}H${n * U}M${i * U} 0V${n * U}`).join('')} />
      {clues.map((k, i) => {
        const r = Math.floor(i / n), c = i % n, drawn = engine.sides(n, i).filter((e) => marks[e] === 1).length
        return <Cell key={i} x={c * U} y={r * U} number={k} state={states[i]} label={`Row ${r + 1}, column ${c + 1}: ${k < 0 ? 'no number' : k}, ${drawn} drawn`} />
      })}
      <path className="slither-dots" d={bare} />
    </>
  )
}

const cellAt = (n, i) => [((i % n) + 0.5) * U, (Math.floor(i / n) + 0.5) * U]

export default function Slitherlink() {
  return <LoopGame title="Slitherlink" goal="Draw one closed loop. A number says how many of its sides are line." slug="slitherlink" rules={RULES} engine={engine} Cells={Cells} pad={0.45} cellAt={cellAt} />
}
