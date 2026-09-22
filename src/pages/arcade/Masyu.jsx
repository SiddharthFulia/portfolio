// /codex/masyu — Masyu (Nikoli loop puzzle with white and black pearls).
//
// Coming-soon stub. Loop rules: single closed loop through cell centres
// (never crosses); at every white pearl the loop goes straight AND
// turns in the previous OR next cell; at every black pearl the loop
// turns AND goes straight in BOTH neighbouring cells. Solver: local
// pearl-forced deductions first (edge cell pearls, corner pearls,
// adjacent pearls) then constraint propagation.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Draw a single closed loop through the centres of cells. The loop never crosses itself.' },
  { heading: 'Pearls', body: 'White pearl (○) — loop goes straight through, and turns in the cell just before or just after. Black pearl (●) — loop turns in the pearl cell, then goes straight for at least one cell on each side.' },
]

export default function Masyu() {
  return (
    <GameShell
      title="Masyu"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Masyu"
        tagline="Nikoli · loop past the pearls"
        blurb="White pearls demand a straight-through with a nearby turn; black pearls demand a turn with two straight neighbours. Solver/generator coming."
        icon="⚪"
      />
    </GameShell>
  )
}
