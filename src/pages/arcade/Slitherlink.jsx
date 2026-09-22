// /codex/slitherlink — Slitherlink (Nikoli loop puzzle).
//
// Coming-soon stub. The full implementation will render an N×M grid of
// dot-vertices; the player draws a single closed loop between dots so
// that every numbered cell has exactly that many edges of the loop as
// its border. Zero-cells force *no* surrounding edges, threes have only
// one non-loop edge, twos need clever local deduction. The solver /
// generator will be constraint-propagation based (edge-count parity
// around every vertex must be 0 or 2) with a backtracking finisher.
//
// Kept as a stub so the arcade grid shows the game slot without shipping
// unfinished gameplay. Full puzzle work-in-progress.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Draw a single closed loop between the dots so it never crosses or branches. Every numbered cell must have exactly that many edges of the loop as part of its border.' },
  { heading: 'Clues',  body: '0 = no loop edges around this cell. 3 = exactly one edge missing. Corners with 3s and adjacent 3s in a row give the strongest openings for deduction.' },
  { heading: 'Feel',   body: 'Pure logic — no guessing needed. Standard techniques: even-parity at every vertex, no isolated edge, forced turns from 3-in-corners.' },
]

export default function Slitherlink() {
  return (
    <GameShell
      title="Slitherlink"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Slitherlink"
        tagline="Nikoli loop puzzle · draw one closed circuit"
        blurb="A single closed loop between vertices, obeying every numbered cell. Full implementation coming soon — the solver + generator are being wired up."
        icon="➰"
      />
    </GameShell>
  )
}
