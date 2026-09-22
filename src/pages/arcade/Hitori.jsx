// /codex/hitori — Hitori (Nikoli shading).
//
// Coming-soon stub. Rules: shade cells so no number repeats in any row
// or column; shaded cells never touch orthogonally; unshaded cells form
// one connected region. Solver uses graph connectivity + duplicate-scan
// constraints and iterative deduction ("this cell must be shaded because
// shading the other duplicate would isolate the north corner", etc.).

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Shade cells so no number appears twice in any row or column. Shaded cells never touch each other orthogonally. All unshaded cells stay connected as one region.' },
  { heading: 'Feel',   body: 'Corner triples, "middle of a triple stays" and "sandwiched duplicate must shade both neighbours" are the go-to opening deductions.' },
]

export default function Hitori() {
  return (
    <GameShell
      title="Hitori"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Hitori"
        tagline="Nikoli · remove duplicates by shading"
        blurb="Shade cells so no number repeats per row/column, no two shaded cells touch, and unshaded stays connected. Full puzzle build incoming."
        icon="⬛"
      />
    </GameShell>
  )
}
