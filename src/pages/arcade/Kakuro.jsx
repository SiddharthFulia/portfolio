// /codex/kakuro — Kakuro (cross-sums).
//
// Coming-soon stub. Rules: fill each white cell with digit 1-9 so every
// run (horizontal or vertical) sums to the clue printed in its adjacent
// black cell, with no digit repeating inside a single run. Solver:
// precomputed sum-decomposition tables for run length + target, then
// constraint propagation across intersecting runs (a cell participates
// in exactly one horizontal + one vertical run).

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Fill white cells with digits 1–9 so every horizontal or vertical run adds up to the clue at its start, with no digit repeated inside the same run.' },
  { heading: 'Feel',   body: 'A run of 2 summing to 3 must be {1,2}. A run of 3 summing to 6 must be {1,2,3}. Intersect the possible sets across each cell\'s row-run and column-run to lock in digits.' },
]

export default function Kakuro() {
  return (
    <GameShell
      title="Kakuro"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Kakuro"
        tagline="Cross-sums · Sudoku's arithmetic cousin"
        blurb="Fill runs with digits 1–9 that sum to the clue and never repeat. Solver + puzzle generator in progress."
        icon="➕"
      />
    </GameShell>
  )
}
