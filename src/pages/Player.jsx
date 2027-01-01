// /player: one person's own page. Their card, what they have done in the games, what of
// machine learning is theirs, and everything about the account. A guest sees the same with the card of a guest.
// Nobody else can open it, so it isn't for search engines (data/heads.js).
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Dices } from 'lucide-react'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Button } from '../components/ui'
import Account from '../components/player/Account'
import Card from '../components/player/Card'
import { Figures } from '../components/player/fields'
import Progress from '../components/player/Progress'
import { troubleWords } from '../components/player/trouble'
import { anotherName, useWho, wear } from '../lib/player/account'
import { widthOf } from '../lib/player/card'
import { begun } from '../algorithms/mine/begun.js'
import './player.css'

const Window = lazy(() => import('../components/player/Window')), Training = lazy(() => import('../components/player/Training')), Solving = lazy(() => import('../algorithms/mine/PlayerPart'))
const greeting = (hour) => (hour < 5 || hour >= 18 ? 'Good evening' : hour < 12 ? 'Good morning' : 'Good afternoon')

// After deleting, the page loads afresh and says so this once. The note goes when the page
// is there: a first drawing that something interrupts is thrown away and begins again.
const GONE = 'sid-player-gone'
const justGone = () => { try { return Boolean(sessionStorage.getItem(GONE)) } catch { return false } }

/** Comes when it is nearly on the screen: it asks the server and brings the lists of the studio. */
function Later() {
  const at = useRef(null), [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting)) { setNear(true); io.disconnect() } }, { rootMargin: '300px' })
    io.observe(at.current)
    return () => io.disconnect()
  }, [])
  return <section ref={at} className="pl-ml" aria-labelledby="pl-ml"><h2 id="pl-ml">Your machine learning</h2>{near && <Suspense fallback={null}><Training /></Suspense>}</section>
}

export default function Player() {
  const me = useWho(), guest = me.kind === 'guest'
  const [view, setView] = useState(null), [gone] = useState(justGone), [hello] = useState(() => greeting(new Date().getHours()))
  useEffect(() => { try { sessionStorage.removeItem(GONE) } catch { /* no storage */ } }, [])
  return (
    <section className="pl page-top">
      <AmbientBackdrop hues={['var(--accent)', 'var(--rose)']} />
      <div className="pl-in mx-auto max-w-container px-4 sm:px-6" style={{ '--wide': widthOf(me.name) }}>
        <SplitHeading key={me.name} text={`${hello}, *${me.name}*`} className="text-h1" />
        {gone && <p role="status" className="pl-note">Your account is deleted. You play as a guest again.</p>}
        {me.trouble && <p role="status" className="pl-note">{troubleWords(me)} {me.trouble === 'out' && <><Button variant="primary" onClick={() => setView('login')}>Log in again</Button><Button onClick={() => setView('join')}>Make a new account</Button></>}</p>}
        <div className="pl-two">
          <div className="pl-left">
            <Card me={me} />
            {guest ? (
              <div className="pl-guest">
                <Figures value={me.figure} onChange={wear} />
                <p>You play as a guest, and every game is open to you. With an account all of this is there on every device you use.</p>
                <div className="pl-do">
                  <Button variant="primary" size="large" onClick={() => setView('join')}>Keep my progress</Button>
                  <Button size="large" onClick={() => setView('login')}>Log in</Button>
                </div>
                <Button variant="subtle" icon={<Dices size={18} aria-hidden="true" />} onClick={anotherName}>Another name</Button>
              </div>
            ) : <Account me={me} onLeave={() => setView('leave')} />}
          </div>
          <div className="pl-right">
            <Progress />
            <Later />
          </div>
        </div>
        {begun() && <Suspense fallback={null}><Solving /></Suspense>}
      </div>
      {view && <Suspense fallback={null}><Window view={view} onClose={() => setView(null)} /></Suspense>}
    </section>
  )
}
