import { memo, useEffect, useRef } from 'react'
import { Check, Eye, Lightbulb, Plus, Redo2, Undo2 } from 'lucide-react'
import { Button } from '../../ui'
import fillCanvas from '../fillCanvas'
import NewBest from '../NewBest'
import { EndChip } from '../scoreboard/EndLine'
import useLater from '../useLater'
import deskTop from './deskTop'
import './desk.css'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// What the shared moves of a puzzle on paper sound like: usePuzzle({ sounds: ON_PAPER }).
export const ON_PAPER = { undo: 'rub', redo: 'pencil', clear: 'rub', fresh: 'paper' }

// Marks change with every cell a finger crosses, these buttons hardly ever: with
// handlers that stay the same they are not drawn again.
const Key = memo(function Key({ area, icon: Icon, children, ...rest }) {
  return <Button className="desk-key" style={{ gridArea: area }} icon={<Icon size={20} strokeWidth={2.1} aria-hidden="true" />} {...rest}><span>{children}</span></Button>
})
const Rare = memo(function Rare({ area, icon: Icon, ...rest }) {
  return <Button variant="subtle" className="desk-rare" style={{ gridArea: area }} icon={<Icon size={16} aria-hidden="true" />} {...rest} />
})

// A puzzle one solves with a pencil: a sheet of paper on a table that fills the
// whole stage, a slip beside it with what just happened, and what one needs in
// order of use. It takes the place of PuzzleStage and PuzzleBar.
//   board    the sheet; it measures itself against 100cqw and 100cqh, and wears
//            the class "sheet" for paper, print and pencil (desk.css)
//   shape    its width over its height
//   tools    what one draws with, large and near the thumb
//   status   the slip while nothing else is to say; `action` a button on it
//   goal     the goal of GameShell once more, for low phones (desk.css)
//   ending   ms the board needs for its own ending; the result waits for that
//   note     one more true thing about the result
//   scene    a place of its own instead of the table (Place.jsx), `theme` names
//            it as data-theme for the css of the game
//   again    the words on the buttons for a new puzzle, after the end and before
export default function PuzzleDesk({ game: p, board, shape = 1, tools, goal, status, action, ending = 0, note, again = ['Next puzzle', 'New puzzle'], scene, theme, onHint, onCheck, onSolution }) {
  const top = useRef(null)
  useEffect(() => fillCanvas(top.current, (w, h) => deskTop(top.current.getContext('2d'), w, h)), []) // nothing to fill with a scene
  const over = useLater(p.won, calm.matches ? 0 : ending)
  const helped = p.revealed ? 'Solution shown' : p.hints ? `Solved with ${p.hints} ${p.hints === 1 ? 'hint' : 'hints'}` : 'Solved with no hints'
  return (
    <div className="desk" style={{ '--shape': shape }} data-theme={theme} data-over={over || undefined}>
      {scene ?? <canvas ref={top} className="desk-top" data-scenery="" aria-hidden="true" />}
      <div className="desk-pile"><div className="stage-board">{board}</div></div>
      <div className="desk-side">
        <div className="desk-slip">
          <div role="status" aria-live="polite">
            {over ? (
              <div className="desk-result">
                <NewBest row />
                <p>
                  <strong>{helped}</strong>
                  {!p.revealed && <span>{p.rank === 'moves' ? `${p.result} moves, best ${p.bestResult}` : `${p.result}, best ${p.bestResult}`}</span>}
                  {note && <span>{note}</span>}
                </p>
              </div>
            ) : (
              <>
                {goal && !p.moves && !p.message && <p className="game-says">{goal}</p>}
                <p key={p.message || status}>{p.message || status}</p>
              </>
            )}
          </div>
          {over ? <EndChip /> : action}
        </div>
        {over ? <Button variant="primary" size="large" className="desk-again" onClick={p.newPuzzle}>{again[0]}</Button> : (
          <>
            <div className="desk-tools" inert={p.won ? '' : undefined}>{tools}</div>
            <Key area="undo" icon={Undo2} onClick={p.undo} disabled={!p.canUndo}>Undo</Key>
            <Key area="redo" icon={Redo2} onClick={p.redo} disabled={!p.canRedo}>Redo</Key>
            {onHint && <Key area="hint" icon={Lightbulb} onClick={onHint} disabled={p.won}>Hint</Key>}
            {onCheck && <Key area="check" icon={Check} onClick={onCheck} disabled={p.won || !p.moves}>Check</Key>}
            <Rare area="new" icon={Plus} onClick={p.newPuzzle}>{again[1]}</Rare>
            {onSolution && <Rare area="show" icon={Eye} onClick={onSolution} disabled={p.won}>Solution</Rare>}
          </>
        )}
      </div>
    </div>
  )
}
