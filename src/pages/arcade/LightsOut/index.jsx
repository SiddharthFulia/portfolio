// /codex/lights-out: press a light, it and its neighbours flip. All off wins.
import GameShell from '../../../components/arcade/GameShell'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import PuzzleStage from '../../../components/arcade/puzzle/PuzzleStage'
import useCursor from '../../../components/arcade/puzzle/useCursor'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import { deal, press, solve, solved, start } from './engine'
import './lights.css'

const RULES = [
  { heading: 'Goal', body: 'Turn every light off.' },
  { heading: 'Pressing', body: 'A press flips that light and the ones above, below, left and right of it. The order of presses never matters, and pressing the same light twice cancels out.' },
  { heading: 'A method that works', body: 'Chase the lights: press directly below every lit cell in the top row, then do the same for the next row, and so on. Only the bottom row is left. Press a few lights in the top row and chase again until it clears too.' },
  { heading: 'Controls', body: 'Click or tap a light, or move with the arrow keys and press Enter.\nZ undoes, Y redoes, H gives a hint, N deals a new board.' },
  { heading: 'Difficulty', body: 'Easy is 4×4, Medium 5×5 and Hard 6×6. Every board can be solved, and the fewest presses needed is shown next to the buttons.' },
]

export default function LightsOut() {
  const game = usePuzzle({ slug: 'lights-out', deal, start, solved, rank: 'moves' })
  const { puzzle: { n, fewest }, marks: lights, won } = game
  const cursor = useCursor(n, n)

  const flip = (i) => { if (won) return; game.sfx.pop(); game.play((now) => press(n, now, i)) }
  const hint = () => {
    const todo = solve(n, lights)
    game.hint((now) => press(n, now, todo[0]), todo.length > 1 ? `Pressed row ${Math.floor(todo[0] / n) + 1}, column ${(todo[0] % n) + 1}. ${todo.length - 1} to go.` : '')
  }
  usePuzzleKeys(game, {
    onHint: hint,
    more: (key, e) => { if (!cursor.key(key, e) && key === 'enter' && cursor.on) { e.preventDefault(); flip(cursor.r * n + cursor.c) } },
  })

  const board = (
    <div role="grid" aria-label="Lights" className="lights" style={{ '--n': n }} data-won={won || undefined}>
      {Array.from({ length: n }, (_, r) => (
        <div role="row" key={r} className="contents">
          {Array.from({ length: n }, (_, c) => {
            const i = r * n + c
            return (
              <button
                type="button" role="gridcell" key={c} className="light" tabIndex={-1}
                data-on={lights[i] ? '' : undefined} data-cursor={cursor.on && cursor.r === r && cursor.c === c ? '' : undefined}
                aria-label={`Row ${r + 1}, column ${c + 1}, ${lights[i] ? 'on' : 'off'}`}
                onClick={() => { cursor.point(r, c); flip(i) }}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
  return (
    <GameShell title="Lights Out" goal="Switch every light off." rules={RULES} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Press' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <PuzzleStage board={board}>
        <PuzzleBar game={game} onHint={hint} status={`This board can be cleared in ${fewest} presses.`} />
      </PuzzleStage>
    </GameShell>
  )
}
