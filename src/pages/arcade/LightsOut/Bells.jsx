// Beside the house, or under it on a phone: an enamel sign that says what just
// happened, and a brass board of bells for everything else one can do.
import { Lightbulb, Plus, Redo2, Undo2 } from 'lucide-react'
import NewBest from '../../../components/arcade/NewBest'
import { EndChip } from '../../../components/arcade/scoreboard/EndLine'
import { Button } from '../../../components/ui'
import sounds from './sounds'

const Bell = ({ icon: Icon, name, onClick, ...rest }) => (
  <Button variant="bare" className="lo-bell" onClick={() => { sounds.bell(); onClick() }} {...rest}>
    <span className="lo-name">{name}</span>
    <span className="lo-push"><Icon size={18} strokeWidth={2.4} aria-hidden="true" /></span>
  </Button>
)

export default function Bells({ game: p, status, onHint }) {
  return (
    <>
      <div className="lo-sign" role="status" aria-live="polite" data-won={p.won || undefined}>
        {p.won ? (
          <>
            <NewBest row />
            <p>
              <strong>Good night</strong>
              <span>
                {p.result} moves{Number(p.bestResult) < Number(p.result) ? `, best ${p.bestResult}` : ''}{p.shell.newBest && <span className="lo-short">, your fewest</span>}.
                {p.took ? '' : p.hints ? ` ${p.hints} ${p.hints === 1 ? 'hint' : 'hints'}.` : ' No hints.'}
              </span>
              {p.took && <span className="lo-took">{p.took}</span>}
            </p>
          </>
        ) : <p>{p.message || status}</p>}
      </div>
      <div className="lo-bells">
        {p.won ? <EndChip className="lo-board" /> : (
          <>
            <Bell icon={Undo2} name="Undo" onClick={p.undo} disabled={!p.canUndo} />
            <Bell icon={Redo2} name="Redo" onClick={p.redo} disabled={!p.canRedo} />
            <Bell icon={Lightbulb} name="Hint" onClick={onHint} />
          </>
        )}
        <Bell icon={Plus} name={<>New<span className="lo-long"> house</span></>} aria-label="New house" onClick={p.newPuzzle} data-next={p.won || undefined} />
      </div>
    </>
  )
}
