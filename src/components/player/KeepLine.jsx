// One quiet line at the end of a round that meant something, a level cleared or a
// new best: a guest can keep it. Once a day at most, and after a "not now" a month
// of rest. It takes the room of the line that stands there otherwise, so there is
// never more than one.
//
//   <KeepLine good={won}><Line kind="game" ready /></KeepLine>     mounted at that very moment
import { lazy, Suspense, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useWho } from '../../lib/player/card'
import { OFFERED } from '../../lib/player/keys'
import { NewBestContext } from '../arcade/NewBest'
import { Button } from '../ui'
import './chip.css'

const Window = lazy(() => import('./Window'))
const DAY = 86_400_000
const BUSY = 500 // ms: a finger still busy with the game must not press what has just come
const may = () => { try { return Date.now() >= (Number(localStorage.getItem(OFFERED)) || 0) } catch { return false } }
const rest = (days) => { try { localStorage.setItem(OFFERED, String(Date.now() + days * DAY)) } catch { /* private window */ } }
let stands = null // a game can have two rooms for it

export default function KeepLine({ good, children }) {
  const best = useContext(NewBestContext), me = useWho(), room = useRef(null), since = useRef(0)
  const [on] = useState(() => (good || Boolean(best?.label)) && me.kind === 'guest' && may())
  const [open, setOpen] = useState(false), [gone, setGone] = useState(false)

  useLayoutEffect(() => {
    if (!on) return undefined
    if (stands) { setGone(true); return undefined }
    const here = room.current
    stands = here
    since.current = performance.now()
    // It counts as shown after a second in view.
    let t = 0
    const io = new IntersectionObserver((all) => { clearTimeout(t); if (all.at(-1).isIntersecting) t = setTimeout(() => { rest(1); io.disconnect() }, 1000) }, { threshold: 0.6 })
    io.observe(here)
    return () => { clearTimeout(t); io.disconnect(); if (stands === here) stands = null }
  }, [on])

  if (!on) return children
  if (gone || (me.kind !== 'guest' && !open)) return null
  const press = (act) => () => { if (performance.now() - since.current > BUSY) act() }
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={room} className="keep-line" onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() }}>
      <Button variant="bare" onClick={press(() => setOpen(true))}><span>Want this on every device?</span> <b>Keep your progress</b></Button>
      <Button variant="bare" aria-label="Not now" onClick={press(() => { rest(30); setGone(true) })}><X size={16} aria-hidden="true" /></Button>
      {open && <Suspense fallback={null}><Window view="join" dark onClose={() => setOpen(false)} /></Suspense>}
    </div>
  )
}
