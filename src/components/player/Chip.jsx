// Who plays here, small: figure and name. A guest gets the window, somebody who is
// logged in their page; in a game nobody is led away, so there it is the window too.
//
//   <PlayerChip />                          on a page
//   <PlayerChip game onOpen={(on) => …} />  in the bar of a game: it stands still meanwhile
//   <PlayerChip link />                     in the menu: it leads to /player for everybody
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { sendNow, useWho } from '../../lib/player/account'
import { GlassEdge } from '../glass/GlassLens'
import { Button, ButtonLink } from '../ui'
import Seal from './Seal'
import './chip.css'

const Window = lazy(() => import('./Window'))

export default function PlayerChip({ game = false, link = false, onOpen, className = '', ...rest }) {
  const me = useWho(), [open, setOpen] = useState(false)
  const show = useCallback((on) => { setOpen(on); onOpen?.(on) }, [onOpen])
  // A game is left: what is new in it goes to the account.
  useEffect(() => (game ? sendNow : undefined), [game])

  const guest = me.kind === 'guest', look = `who-chip glass-btn ${game ? 'who-game' : ''} ${className}`
  const inside = (
    <>
      <Seal me={me} size={game ? 26 : 32} />
      <span className="who-name">{!game && <small>{guest ? 'Guest' : 'Your card'}</small>}{me.name}</span>
      {me.trouble && <i className="who-dot" aria-hidden="true" />}
      <GlassEdge />
    </>
  )
  if (link || (!guest && !game && !open)) return <ButtonLink {...rest} variant="bare" to="/player" className={look} aria-label={`${me.name}, your card and your progress`}>{inside}</ButtonLink>
  return (
    <>
      <Button variant="bare" className={look} title={`You play as ${me.name}`} aria-label={`You play as ${me.name}`} aria-haspopup="dialog" onClick={() => show(true)}>{inside}</Button>
      {open && <Suspense fallback={null}><Window view={guest ? 'guest' : 'me'} dark={game} onClose={() => show(false)} /></Suspense>}
    </>
  )
}
