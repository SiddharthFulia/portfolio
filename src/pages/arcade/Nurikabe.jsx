// /codex/nurikabe — Nurikabe (Nikoli shading puzzle).
//
// Coming-soon stub. Solver approach: white "islands" (contiguous unshaded
// regions containing exactly one number, whose cell count equals that
// number) and one contiguous "sea" of shaded cells with no 2×2 block.
// Deduction rules (island-of-1 surrounds, unreachable seas, forced
// connections) will drive both the generator and hint system.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Shade cells so unshaded numbers form islands of exactly that many cells. All shaded cells connect into one sea; no 2×2 shaded block anywhere.' },
  { heading: 'Feel',   body: 'One number per island — no two islands can touch orthogonally. Islands of 1 are fully surrounded by sea. Perfect for logic-first players.' },
]

export default function Nurikabe() {
  return (
    <GameShell
      title="Nurikabe"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Nurikabe"
        tagline="Nikoli · shade islands and sea"
        blurb="Islands sized by their number clue, one connected sea, no 2×2 shaded block. Solver + generator being built — stub for now."
        icon="🏝️"
      />
    </GameShell>
  )
}
