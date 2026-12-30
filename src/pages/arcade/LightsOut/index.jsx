// /codex/lights-out: a house at night. A press switches the light in that window
// and in the ones beside it; when all are dark, the street sleeps.
import { useEffect } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import useCursor from '../../../components/arcade/puzzle/useCursor'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import Bells from './Bells'
import { deal, press, solve, solved, start } from './engine'
import Street from './Street'
import './lights.css'

const RULES = [
  { heading: 'Goal', body: 'Switch off the light in every window of the house.' },
  { heading: 'Pressing', body: 'A press switches the light in that window and in the ones above, below, left and right of it: lit ones go dark, dark ones light up. The order of presses never matters, and pressing the same window twice cancels out.' },
  { heading: 'A method that works', body: 'Go down floor by floor: press directly below every lit window of the top row, then do the same for the next row, and so on. Only the bottom row is left. Press a few windows in the top row and go down again until it clears too.' },
  { heading: 'Controls', body: 'Click or tap a window, or move with the arrow keys and press Enter.\nZ undoes, Y redoes, H gives a hint, N builds a new house.' },
  { heading: 'Difficulty', body: 'Easy is a house of 4×4 windows, Medium 5×5 and Hard 6×6. Every house can go dark, and the sign beside it says how many presses that needs at least.' },
]
const CONTROLS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Press' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]

export default function LightsOut() {
  const game = usePuzzle({ slug: 'lights-out', deal, start, solved, rank: 'moves' })
  const { puzzle: { n, fewest }, marks: lights, won } = game
  const cursor = useCursor(n, n)

  const flip = (i) => { if (!won) game.play((now) => press(n, now, i)) }
  const hint = () => {
    const todo = solve(n, lights)
    game.hint((now) => press(n, now, todo[0]), todo.length > 1 ? `Pressed row ${Math.floor(todo[0] / n) + 1}, column ${(todo[0] % n) + 1}. ${todo.length - 1} to go.` : '')
  }
  usePuzzleKeys(game, {
    onHint: hint,
    more: (key, e) => { if (!cursor.key(key, e) && key === 'enter' && cursor.on) { e.preventDefault(); flip(cursor.r * n + cursor.c) } },
  })
  // An arrow that is held goes on from window to window.
  const { key: move } = cursor
  useEffect(() => {
    const onKey = (e) => { if (e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('[role="dialog"]')) move(e.key.toLowerCase(), e) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [move])

  return (
    <GameShell title="Lights Out" goal="Switch every light off." rules={RULES} controls={CONTROLS} {...game.shell}>
      <Street n={n} lights={lights} won={won} cursor={cursor} onPress={(r, c) => { cursor.point(r, c); flip(r * n + c) }}>
        <Bells game={game} status={`The house can go dark in ${fewest} presses.`} onHint={hint} />
      </Street>
    </GameShell>
  )
}
