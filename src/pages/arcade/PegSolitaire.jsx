// /codex/peg-solitaire — English peg solitaire.
//
// Coming-soon stub. Board = 33-hole cross with 32 pegs and one empty
// centre. Move: jump a peg orthogonally over a neighbour into an empty
// hole; jumped peg is removed. Goal: end with a single peg in the
// centre. Solver: bitboard-based IDA* with symmetry pruning. Human
// approach: package plays + solve back-to-front.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Jump pegs over adjacent pegs into empty holes, removing the jumped peg each time. Finish with a single peg in the centre.' },
  { heading: 'Feel',   body: 'Backward-planning (place, then reverse-jump) is easier than forward-play. Classic "packages" like the L-move and 3-move purge chunks of pegs cleanly.' },
]

export default function PegSolitaire() {
  return (
    <GameShell
      title="Peg Solitaire"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Peg Solitaire"
        tagline="English board · one peg in the centre"
        blurb="Jump pegs over pegs until one remains. Bitboard-based solver + IDA* solution playback coming next."
        icon="🎯"
      />
    </GameShell>
  )
}
