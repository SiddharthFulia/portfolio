// /codex/rush-hour — Rush Hour sliding-block puzzle.
//
// Coming-soon stub. 6×6 grid with the red target car facing the exit.
// Horizontal cars slide left/right; vertical cars slide up/down. Goal:
// slide blocking cars aside so the red car can drive out. Solver: BFS
// on board states (Zobrist-hashed), returning the minimum move
// sequence for hint mode. Levels ordered by minimum-move count.

import GameShell from '../../components/arcade/GameShell'
import PuzzleStub from './_PuzzleStub'

const RULES = [
  { heading: 'Goal',   body: 'Slide the red car out through the exit on the right edge. Other cars block the way — slide them along their own axis to clear a path.' },
  { heading: 'Feel',   body: 'Every car moves only along its own orientation. Puzzles are ranked by minimum moves to solve (BFS-optimal). Great for depth-first planning practice.' },
]

export default function RushHour() {
  return (
    <GameShell
      title="Rush Hour"
      category="Puzzle"
      status="idle"
      rules={RULES}
      onRestart={() => {}}
      onPause={() => {}}
    >
      <PuzzleStub
        title="Rush Hour"
        tagline="Sliding-block traffic escape"
        blurb="Slide cars aside to free the red one out of gridlock. BFS-optimal solver + hint system + level packs incoming."
        icon="🚗"
      />
    </GameShell>
  )
}
