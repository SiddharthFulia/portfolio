// Who plays here, small: figure and name. A guest gets the window, somebody who is
// logged in their page; in a game nobody is led away, so there it is the window too.
//
//   <PlayerChip />                          on a page
//   <PlayerChip game onOpen={(on) => …} />  in the bar of a game: it stands still meanwhile
//   <PlayerChip link />                     in the menu: it leads to /player for everybody
//   <PlayerChip words />                    beside somebody who stands there already: only "Your card"
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { IdCard } from 'lucide-react'
import { sendNow, useWho } from '../../lib/player/account'
import { GlassEdge } from '../glass/GlassLens'
import { Button, ButtonLink } from '../ui'
import Seal from './Seal'
import './chip.css'

const Window = lazy(() => import('./Window'))

export default function PlayerChip({ game = false, link = false, words = false, onOpen, className = '', ...rest }) {
  const me = useWho(), [open, setOpen] = useState(false)
  const show = useCallback((on) => { setOpen(on); onOpen?.(on) }, [onOpen])
  // A game is left: what is new in it goes to the account.
  useEffect(() => (game ? sendNow : undefined), [game])

  const guest = me.kind === 'guest', look = words ? `min-h-[44px] ${className}` : `who-chip glass-btn ${game ? 'who-game' : ''} ${className}`
  // Without a connection there is nothing to do, and it mends itself: /player says it, the chip doesn't.
  const dot = ['out', 'full'].includes(me.trouble) && <i className="who-dot" aria-hidden="true" />
  const kind = words ? { variant: 'subtle', icon: <IdCard size={17} aria-hidden="true" /> } : { variant: 'bare' }
  const inside = words ? <>Your card{dot}</> : (
    <>
      <Seal me={me} size={game ? 26 : 32} />
      <span className="who-name">{!game && <small>{guest ? 'Guest' : 'Your card'}</small>}{me.name}</span>
      {dot}
      <GlassEdge />
    </>
  )
  if (link || (!guest && !game && !open)) return <ButtonLink {...rest} {...kind} to="/player" className={look} aria-label={words ? undefined : `${me.name}, your card and your progress`}>{inside}</ButtonLink>
  return (
    <>
      <Button {...kind} className={look} title={`You play as ${me.name}`} aria-label={words ? undefined : `You play as ${me.name}`} aria-haspopup="dialog" onClick={() => show(true)}>{inside}</Button>
      {open && <Suspense fallback={null}><Window view={guest ? 'guest' : 'me'} dark={game} onClose={() => show(false)} /></Suspense>}
    </>
  )
}
