import { Button } from '../../ui'
import './puzzle.css'

// The row under every logic puzzle: what just happened, then the same buttons
// in the same order. A finished puzzle stays in view, with the result here.
export default function PuzzleBar({ game: p, status, onHint, onCheck, onSolution, children }) {
  const helped = p.revealed ? 'Solution shown' : p.hints ? `Solved with ${p.hints} ${p.hints === 1 ? 'hint' : 'hints'}` : 'Solved with no hints'
  return (
    <div className="px-3 pb-4 sm:px-5">
      <div role="status" aria-live="polite" className="mx-auto flex min-h-[52px] max-w-xl items-center justify-center text-center text-sm text-ink-2">
        {p.won ? (
          <span className="puzzle-won">
            <strong className="mr-2 text-base text-ink-1">{helped}</strong>
            {!p.revealed && <span className="tabular-nums">{p.rank === 'moves' ? `${p.result} moves, best ${p.bestResult}` : `${p.result}, best ${p.bestResult}`}</span>}
          </span>
        ) : p.message || status}
      </div>
      {children}
      <div className="flex flex-wrap justify-center gap-2 puzzle-buttons">
        <Button variant={p.won ? 'primary' : 'secondary'} onClick={p.newPuzzle}>New puzzle</Button>
        <Button onClick={p.undo} disabled={!p.canUndo}>Undo</Button>
        <Button onClick={p.redo} disabled={!p.canRedo}>Redo</Button>
        {onHint && <Button onClick={onHint} disabled={p.won}>Hint</Button>}
        {onCheck && <Button onClick={onCheck} disabled={p.won || !p.moves}>Check</Button>}
        {onSolution && <Button onClick={onSolution} disabled={p.won}>Show solution</Button>}
      </div>
    </div>
  )
}
