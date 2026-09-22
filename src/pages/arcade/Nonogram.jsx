// /codex/nonogram — Nonogram / Picross (logic image puzzle).
//
// Coming-soon stub. The full build will render row + column clue rails
// with a paintable N×M canvas. Solver: constraint-satisfaction on each
// line independently, propagating overlaps until fixpoint; backtracking
// for the rare cases where per-line inference stalls. Generator inverts
// a black-and-white pixel art source into row/col run lengths.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Fill cells so that each row and column matches its run-length clues. A clue like "3 1" means a run of 3 filled cells then a run of 1, separated by at least one empty cell.' },
  { heading: 'Feel',   body: 'The image reveals itself as you commit cells. Classic technique: overlap the leftmost and rightmost placements of each run to find guaranteed-filled cells.' },
]

export default function Nonogram() {
  return (
    <GameShell
      title="Nonogram"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Nonogram"
        tagline="Picross · reveal the image by logic"
        blurb="Fill cells so every row and column matches its run-length clues. Pixel-art solver + generator in progress."
        icon="🖼️"
      />
    </GameShell>
  )
}
