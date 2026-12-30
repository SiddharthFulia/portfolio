// /codex/masyu: one loop through the cells, shaped by white and black pearls.
import { memo } from 'react'
import { U } from '../../../components/arcade/puzzle/loop/LoopBoard'
import LoopGame from '../../../components/arcade/puzzle/loop/LoopGame'
import * as engine from './engine'
import './masyu.css'

const RULES = [
  { heading: 'Goal', body: 'String every pearl on one closed loop. The loop goes through the middles of cells, never crosses itself and never branches. It does not have to visit every cell.' },
  { heading: 'White pearls', body: 'The loop goes straight through a white pearl, and turns in the cell just before it, just after it, or both.' },
  { heading: 'Black pearls', body: 'The loop turns on a black pearl, and runs straight through the next cell on both sides.' },
  { heading: 'Where to start', body: 'Look at the border. A white pearl there can only be passed along the edge. A black pearl on the border or next to it must send a line inwards. When three white pearls sit next to each other, the loop crosses their row at each of them.' },
  { heading: 'Mouse and touch', body: 'Drag from cell to cell to draw. Drag back to take the last step away, or start on a line to rub it out.\nTap between two cells for a line, tap again for a cross, and once more to clear it. Crosses are your own notes: the loop does not go here. The Cross button or the right mouse button sets them straight away.' },
  { heading: 'Keyboard', body: 'The arrow keys move over the cells. Hold Shift with an arrow to draw that way, or to rub out. X switches between lines and crosses.\nZ undoes, Y redoes, H gives a hint, N deals a new puzzle and R starts this one again.' },
  { heading: 'Difficulty', body: 'Every puzzle has exactly one answer and never needs a guess. A pearl dims when it is strung as it should be and turns red when it no longer can be.\nEasy is 6×6 and gives way one pearl at a time. Medium is 8×8 and needs you to think a few steps ahead. Hard is 9×9, with longer chains of “if this, then that”.' },
]
const NAMES = ['up', 'right', 'down', 'left'], KIND = ['no pearl', 'white pearl', 'black pearl']

const Cell = memo(function Cell({ x, y, label }) {
  return <rect role="img" aria-label={label} x={x} y={y} width={U} height={U} />
})

function Cells({ puzzle: { n, clues }, marks }) {
  const g = engine.board(n)
  return (
    <g className="masyu-cells">
      {clues.map((kind, i) => {
        const r = Math.floor(i / n), c = i % n, arms = NAMES.filter((_, d) => marks[g.out[i][d]] === 1)
        return <Cell key={i} x={(c - 0.5) * U} y={(r - 0.5) * U} label={`Row ${r + 1}, column ${c + 1}: ${KIND[kind]}, ${arms.length ? `line ${arms.join(' and ')}` : 'no line'}`} />
      })}
      <rect className="masyu-frame" x={-U / 2} y={-U / 2} width={n * U} height={n * U} rx="7" />
    </g>
  )
}

const Pearl = memo(function Pearl({ x, y, kind, state, delay }) {
  return (
    <g transform={`translate(${x} ${y})`} className="pearl" data-kind={KIND[kind].split(' ')[0]} data-state={state || undefined}>
      <circle r="12.5" className="pearl-body" />
      <ellipse cx="-4" cy="-5" rx="3.6" ry="2.4" transform="rotate(-38 -4 -5)" className="pearl-shine" />
      {delay !== undefined && <circle r="24" className="pearl-gleam" style={{ animationDelay: `${delay}ms` }} />}
    </g>
  )
})

// Pearls sit on top of the cord, as if threaded on it.
function Clues({ puzzle: { n, clues }, states, loop }) {
  return (
    <>
      <defs>
        <radialGradient id="pearl-white" cx="36%" cy="30%" r="78%"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#ece9f2" /><stop offset="1" stopColor="#a9a7c2" /></radialGradient>
        <radialGradient id="pearl-black" cx="36%" cy="30%" r="78%"><stop offset="0" stopColor="#5a5a72" /><stop offset="0.45" stopColor="#23232f" /><stop offset="1" stopColor="#0b0b11" /></radialGradient>
        <radialGradient id="pearl-halo"><stop offset="0.3" stopColor="#ffffff" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
      </defs>
      {clues.map((kind, i) => kind > 0 && (
        <Pearl key={i} x={(i % n) * U} y={Math.floor(i / n) * U} kind={kind} state={states[i]} delay={loop ? Math.round((loop.indexOf(i) * 1100) / loop.length) : undefined} />
      ))}
    </>
  )
}

const cellAt = (n, i) => [(i % n) * U, Math.floor(i / n) * U]

export default function Masyu() {
  return <LoopGame title="Masyu" goal="Thread every pearl on one closed loop." slug="masyu" rules={RULES} engine={engine} Cells={Cells} Clues={Clues} pad={0.62} cellAt={cellAt} />
}
