// One quiet line at the end of a round that meant something, a level cleared or a
// new best: a guest can keep it. Once a day at most, and never twice when somebody
// says no: then a month of rest. In its place stands what is there otherwise.
//
//   <KeepLine good={won}><Line kind="game" ready /></KeepLine>
import { lazy, Suspense, useContext, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useWho } from '../../lib/player/account'
import { OFFERED } from '../../lib/player/keys'
import { NewBestContext } from '../arcade/NewBest'
import { Button } from '../ui'
import './chip.css'

const Window = lazy(() => import('./Window'))
const DAY = 86_400_000
const may = () => { try { return Date.now() >= (Number(localStorage.getItem(OFFERED)) || 0) } catch { return false } }
const rest = (days) => { try { localStorage.setItem(OFFERED, String(Date.now() + days * DAY)) } catch { /* private window */ } }

export default function KeepLine({ good, children }) {
  const best = useContext(NewBestContext), me = useWho()
  const [on] = useState(() => (good || Boolean(best?.label)) && me.kind === 'guest' && may())
  const [open, setOpen] = useState(false), [gone, setGone] = useState(false)
  useEffect(() => { if (on) rest(1) }, [on])
  if (!on || (me.kind !== 'guest' && !open)) return children
  if (gone) return null
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className="keep-line" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() }}>
      <Button variant="bare" onClick={() => setOpen(true)}>Want to have this everywhere? <b>Keep your progress</b></Button>
      <Button variant="bare" aria-label="Not now" onClick={() => { rest(30); setGone(true) }}><X size={16} aria-hidden="true" /></Button>
      {open && <Suspense fallback={null}><Window view="join" dark onClose={() => setOpen(false)} /></Suspense>}
    </div>
  )
}
