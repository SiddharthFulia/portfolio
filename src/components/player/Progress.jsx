// "Your progress": what is there of every game, most played first. It reads this
// browser, so it is there at once, for a guest as well.
import { Fragment, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { readProgress, timeWords } from '../../lib/player/progress'
import MediaPoster from '../redesign/media/MediaPoster'
import CountUp from '../redesign/ui/CountUp'
import { Button, ButtonLink } from '../ui'
import { gameBySlug } from './games'

const FEW = 8

export default function Progress() {
  const [all, setAll] = useState(readProgress), [every, setEvery] = useState(false)
  useEffect(() => {
    const again = () => setAll(readProgress())
    window.addEventListener('sid-progress', again)
    window.addEventListener('focus', again) // played in another tab meanwhile
    return () => { window.removeEventListener('sid-progress', again); window.removeEventListener('focus', again) }
  }, [])
  const games = useMemo(() => all.map((g) => ({ ...g, ...gameBySlug(g.game) })).filter((g) => g.title), [all])
  const seconds = games.reduce((n, g) => n + g.seconds, 0), levels = games.reduce((n, g) => n + g.levels, 0)
  const sums = [[games.length, games.length === 1 ? 'game' : 'games'], levels ? [levels, levels === 1 ? 'level cleared' : 'levels cleared'] : null].filter(Boolean)
  const time = timeWords(seconds)?.split(' ')

  return (
    <section className="pl-progress" aria-labelledby="pl-progress">
      <h2 id="pl-progress">Your progress</h2>
      {!games.length ? (
        <div className="pl-none">
          <p>Nothing yet. What you do in the games shows up here.</p>
          <ButtonLink size="large" to="/codex">To the games</ButtonLink>
        </div>
      ) : (
        <>
          <dl className="pl-sums">
            {sums.map(([n, what]) => <div key={what}><dt>{what}</dt><dd><CountUp to={n} /></dd></div>)}
            {time && <div><dt>{time.slice(1).join(' ')} played</dt><dd>{time[0]}</dd></div>}
          </dl>
          <ul className="pl-games">
            {(every ? games : games.slice(0, FEW)).map((g) => (
              <li key={g.game}>
                <Link to={g.to}>
                  <MediaPoster slug={g.picture} small play={false} frame={g.frame} className="pl-pic" />
                  <span className="pl-what"><b>{g.title}</b><span>{(g.facts.length ? g.facts.slice(0, 3) : ['Played']).map((fact, i, some) => <Fragment key={fact}><i>{fact}{i < some.length - 1 && ' ·'}</i> </Fragment>)}</span></span>
                  {g.seconds >= 60 && <span className="pl-time">{timeWords(g.seconds)}</span>}
                </Link>
              </li>
            ))}
          </ul>
          {games.length > FEW && !every && <Button size="large" block className="pl-every" onClick={() => setEvery(true)}>All {games.length} games</Button>}
        </>
      )}
    </section>
  )
}
