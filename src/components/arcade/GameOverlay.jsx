// The card over the board before a run and after it, the same for every game:
// what happened, the numbers of the run, one button. After a run it also shows
// the new-best moment (NewBest.jsx) when GameShell reports one.
//
// The board can be as low as 145 px on a phone, so the card sizes itself to
// the board and not to the screen (container queries in game-shell.css).

import { useEffect, useRef } from 'react'
import { Button } from '../ui'
import Line from '../support/Line'
import EndWho from '../player/EndWho'
import KeepLine from '../player/KeepLine'
import NewBest from './NewBest'
import EndLine from './scoreboard/EndLine'
import { EndHeart } from './likes/Heart'

// Whether the last thing done in a game was a press of the mouse or a finger.
let pressed = false
window.addEventListener('pointerdown', (e) => { pressed = !!e.target.closest?.('.game-shell') }, { capture: true, passive: true })
window.addEventListener('keydown', () => { pressed = false }, { capture: true, passive: true })

export default function GameOverlay({
  title,
  won = false,       // the title in the site's gradient
  text,              // one line under the title
  stats = [],        // [[label, value], …]
  action, onAction,  // the button
  other, onOther,    // a second, quieter button
  children,          // between the numbers and the button
}) {
  // A finger still busy with the game must not press the button that has just
  // appeared under it.
  const since = useRef(0)
  // Who plays with the mouse can go on with Enter. Who plays with keys has the
  // keys of the game, and may still be holding one.
  const go = useRef(null)
  useEffect(() => {
    since.current = performance.now()
    if (pressed && !document.activeElement?.matches('input, textarea, select')) go.current?.querySelector('.game-overlay-go')?.focus({ preventScroll: true })
  }, [title])
  // One press is one answer: the game does not hear it too, a held key is none.
  const onKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.stopPropagation()
    if (e.repeat) e.preventDefault()
  }
  const settled = () => performance.now() - since.current > 350
  return (
    <div className="game-overlay" data-lenis-prevent>
      <div className="game-overlay-in">
        <NewBest />
        <div role="status">
          <h2 className={won ? 'text-grad' : ''}>{title}</h2>
          {text ? <p>{text}</p> : null}
        </div>
        {stats.length > 0 && (
          <dl>{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        )}
        {children}
        <EndWho after={stats.length > 0} />
        {action || other ? (
          <div ref={go} className="game-overlay-do" onKeyDown={onKeyDown}>
            {action ? <Button variant="primary" size="large" className="game-overlay-go" onClick={() => { if (settled()) onAction?.() }}>{action}</Button> : null}
            {other ? <Button size="large" onClick={() => { if (settled()) onOther?.() }}>{other}</Button> : null}
          </div>
        ) : null}
        <EndLine />
        {stats.length > 0 && <EndHeart />}
        {stats.length > 0 && <KeepLine good={won}><Line kind="game" ready /></KeepLine>}
      </div>
    </div>
  )
}
