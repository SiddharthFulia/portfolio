// The card over the board before a run and after it, the same for every game:
// what happened, the numbers of the run, one button. After a run it also shows
// the new-best moment (NewBest.jsx) when GameShell reports one.
//
// The board can be as low as 145 px on a phone, so the card sizes itself to
// the board and not to the screen (container queries in game-shell.css).

import { useEffect, useRef } from 'react'
import { Button } from '../ui'
import NewBest from './NewBest'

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
  useEffect(() => { since.current = performance.now() }, [title])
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
        {action || other ? (
          <div className="game-overlay-do">
            {action ? <Button variant="primary" size="large" className="game-overlay-go" onClick={() => { if (settled()) onAction?.() }}>{action}</Button> : null}
            {other ? <Button size="large" onClick={() => { if (settled()) onOther?.() }}>{other}</Button> : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
