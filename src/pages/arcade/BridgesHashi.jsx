// /codex/bridges-hashi — Bridges (Hashiwokakero).
//
// Coming-soon stub. Nodes are numbered islands; player draws straight
// horizontal/vertical bridges between them. Each pair of islands can
// have 0, 1 or 2 bridges; total bridges at every island equals its
// number; bridges never cross; final graph is connected. Solver uses
// island-degree constraints ("terminal 1s only bridge one way", "an
// island of 8 in a 4-neighbour interior forces 2 bridges each way"),
// then connectivity + backtrack.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Connect numbered islands with horizontal / vertical bridges so the count at each island matches its number. Up to two bridges per pair. Bridges never cross. The final graph must be connected.' },
  { heading: 'Feel',   body: 'A 1 next to a 1 can never bridge (would disconnect). An 8 in a 4-neighbour interior forces 2 bridges each way. Great for degree-based reasoning.' },
]

export default function BridgesHashi() {
  return (
    <GameShell
      title="Bridges (Hashi)"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Bridges (Hashi)"
        tagline="Nikoli · connect the islands"
        blurb="Straight bridges between islands, matching every degree, non-crossing, fully connected. Graph solver in progress."
        icon="🌉"
      />
    </GameShell>
  )
}
