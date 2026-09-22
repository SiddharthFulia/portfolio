// /codex/lights-out — Lights Out (parity puzzle).
//
// Coming-soon stub. Every click toggles the pressed cell and its 4-neigh
// neighbours. Goal: turn every light off starting from a scrambled board.
// Solver = linear algebra mod 2 over GF(2) — build the 25×25 (or NxN)
// adjacency matrix, Gauss-eliminate and solve for the press vector.
// Chase-the-lights (row-by-row propagation) is the human algorithm.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Turn every light off. Each click toggles the pressed cell and its four orthogonal neighbours.' },
  { heading: 'Feel',   body: 'Order of clicks doesn\'t matter (pure parity). "Chase the lights" — press directly below any lit cell in row 1, repeat down to row N, then use the last-row pattern to fix any leftovers.' },
]

export default function LightsOut() {
  return (
    <GameShell
      title="Lights Out"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Lights Out"
        tagline="Parity puzzle · toggle to darkness"
        blurb="Every click toggles the cell + its four neighbours. Solve the scrambled board — pure GF(2) linear algebra under the hood."
        icon="💡"
      />
    </GameShell>
  )
}
