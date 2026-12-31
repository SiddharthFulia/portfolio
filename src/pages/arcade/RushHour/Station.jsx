import { memo } from 'react'
import { Eye, Lightbulb, Plus, Redo2, Undo2 } from 'lucide-react'
import NewBest from '../../../components/arcade/NewBest'
import { EndChip } from '../../../components/arcade/scoreboard/EndLine'
import useLater from '../../../components/arcade/useLater'
import { Button } from '../../../components/ui'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const Key = memo(function Key({ icon: Icon, name, full = name, ...rest }) {
  return <Button variant="bare" className="rh-key" aria-label={full} title={full} {...rest}><Icon size={19} strokeWidth={2.2} aria-hidden="true" /><span>{name}</span></Button>
})

// The pay station beside the lane: what just happened stands on its display, the
// keys are under it. Whoever drives out gets a ticket with the result.
export default memo(function Station({ goal, says, title, notes, took, won, canUndo, canRedo, onUndo, onRedo, onHint, onNew, onSolution, onNext }) {
  const over = useLater(won, calm.matches ? 0 : 900)
  return (
    <div className="rh-box" data-over={over || undefined}>
      <div className="rh-display" role="status" aria-live="polite">
        {over ? (
          <div className="rh-ticket">
            <div className="rh-words">
              <strong>{title}</strong>
              {notes.map((n) => <span key={n}>{n}</span>)}
              {took && <span className="rh-took">{took}</span>}
            </div>
            <NewBest row />
          </div>
        ) : <>{goal && <p className="game-says">{goal}</p>}<p key={says}>{says}</p></>}
      </div>
      {over ? (
        <div className="rh-keys">
          <Button variant="primary" size="large" className="rh-next" onClick={onNext}>Next level</Button>
          <EndChip />
          <Key icon={Plus} name="New" full="New, dealt at random (N)" onClick={onNew} />
        </div>
      ) : (
        <div className="rh-keys">
          <Key icon={Undo2} name="Undo" full="Undo (Z)" onClick={onUndo} disabled={!canUndo} />
          <Key icon={Redo2} name="Redo" full="Redo (Y)" onClick={onRedo} disabled={!canRedo} />
          <Key icon={Lightbulb} name="Hint" full="Hint (H)" onClick={onHint} disabled={won} />
          <Key icon={Plus} name="New" full="New, dealt at random (N)" onClick={onNew} />
          <Key icon={Eye} name="Solution" full="Show the solution" onClick={onSolution} disabled={won} />
        </div>
      )}
    </div>
  )
})
