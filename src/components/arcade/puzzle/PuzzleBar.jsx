import { Check, Eye, Lightbulb, Plus, Redo2, Undo2 } from 'lucide-react'
import { Button } from '../../ui'
import NewBest from '../NewBest'
import { EndChip } from '../scoreboard/EndLine'
import './puzzle.css'

// `name` is what fits under the icon on a phone, `full` what it really does.
export const Tool = ({ icon: Icon, name, full = name, ...rest }) => (
  <Button className="puzzle-tool" data-wide={full === name ? undefined : ''} aria-label={full} icon={<Icon size={18} strokeWidth={2.2} aria-hidden="true" />} {...rest}>
    {full === name ? name : <><span className="puzzle-full">{full}</span><span className="puzzle-short">{name}</span></>}
  </Button>
)

// What stands beside every logic puzzle, or under it on a phone: what just
// happened, the tools of that puzzle (`children`), then the same buttons in the
// same order. A finished puzzle stays in view, with the result here.
//   note     more about the result, once it is solved
//   action   a button that belongs to the line of text
export default function PuzzleBar({ game: p, status, note, action, onHint, onCheck, onSolution, children }) {
  const helped = p.revealed ? 'Solution shown' : p.hints ? `Solved with ${p.hints} ${p.hints === 1 ? 'hint' : 'hints'}` : 'Solved with no hints'
  return (
    <div className="puzzle-bar">
      <div className="puzzle-status">
        <div role="status" aria-live="polite">
          {p.won ? (
            <div className="puzzle-won">
              <NewBest row />
              <p>
                <strong>{helped}</strong>
                {!p.revealed && <span>{p.rank === 'moves' ? `${p.result} moves, best ${p.bestResult}` : `${p.result}, best ${p.bestResult}`}</span>}
                {!p.revealed && note && <span>{note}</span>}
              </p>
            </div>
          ) : p.message || status}
        </div>
        {action}
      </div>
      {children}
      <div className="puzzle-buttons">
        {p.won && <EndChip />}
        <Tool icon={Undo2} name="Undo" onClick={p.undo} disabled={!p.canUndo} />
        <Tool icon={Redo2} name="Redo" onClick={p.redo} disabled={!p.canRedo} />
        {onHint && <Tool icon={Lightbulb} name="Hint" onClick={onHint} disabled={p.won} />}
        {onCheck && <Tool icon={Check} name="Check" onClick={onCheck} disabled={p.won || !p.moves} />}
        <Tool icon={Plus} name="New" full="New puzzle" variant={p.won ? 'primary' : 'secondary'} onClick={p.newPuzzle} />
        {onSolution && <Tool icon={Eye} name="Solution" full="Show solution" onClick={onSolution} disabled={p.won} />}
      </div>
    </div>
  )
}
