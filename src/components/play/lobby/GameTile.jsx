// A game for several as a tile: a real match in the picture, how many play and how
// long, and the two ways in.
//
//   <GameTile id="chess" />                      on any page: both ways lead to /play
//   <GameTile id="chess" onPick={(id, computer) => …} />      on /play itself
//   waits={{ n: 2, to: '/play' }}    at so many tables a seat is free, and the way there
//   wide        lies across a broad column: the ways in stand beside the words
//
// The clip runs under a pointer or a focus, on a touch screen once the tile stays in
// view. Pictures come from scripts/play-media.mjs; a game without one shows the empty
// table under its lamp.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Users } from 'lucide-react'
import useMedia from '../../../hooks/useMedia'
import MediaPoster from '../../redesign/media/MediaPoster'
import GlassCard from '../../redesign/ui/GlassCard'
import { Button } from '../../ui'
import { GAMES } from '../shared/games/list.js'
import { lengthLine, playersLine } from './say'
import './game-tile.css'

/** The address of /play with a table being set for this game. */
export const wayTo = (id, computer) => `/play?game=${id}${computer ? '&with=computer' : ''}`

/** The first sentence of a goal. All of it stands where a table is set. */
export const sentence = (goal) => goal.match(/^.*?\.(?= |$)/)?.[0] ?? goal

export default function GameTile({ id, waits, wide = false, onPick, as = 'h3' }) {
  const { name, goal } = GAMES[id], Heading = as, length = lengthLine(id)
  const finger = useMedia('(hover: none)'), [near, setNear] = useState(false), view = useRef(null), rest = useRef(0)
  // A tile that only passes by loads no clip.
  const come = (ms) => { clearTimeout(rest.current); rest.current = setTimeout(setNear, ms, true) }, go = () => { clearTimeout(rest.current); setNear(false) }
  useEffect(() => () => clearTimeout(rest.current), [])

  useEffect(() => {
    if (!finger) return
    const io = new IntersectionObserver((seen) => (seen.at(-1).intersectionRatio > 0.7 ? come(400) : go()), { threshold: [0.7] })
    io.observe(view.current)
    return () => io.disconnect()
  }, [finger]) // eslint-disable-line react-hooks/exhaustive-deps
  const on = finger ? {} : { onPointerEnter: () => come(120), onPointerLeave: go, onFocus: () => come(120), onBlur: go }

  const way = (computer, words) => {
    const props = { className: 'gt-way', 'data-first': computer ? undefined : '', 'aria-label': `${words}: ${name}`, children: words }
    return onPick ? <Button variant="bare" onClick={() => onPick(id, computer)} {...props} /> : <Link to={wayTo(id, computer)} {...props} />
  }
  return (
    <GlassCard as="article" className="gt" data-wide={wide || undefined} {...on}>
      <div ref={view} className="gt-view">
        <MediaPoster slug={`play-${id}`} title={name} alt={`A match of ${name}`} className="h-full" play={near} fallback={<img src="/media/play-table.webp" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />} />
        {waits && <Link to={waits.to} className="gt-waits"><i aria-hidden />{waits.n === 1 ? 'Somebody waits' : `${waits.n} tables wait`}<span className="sr-only"> for {name}</span></Link>}
      </div>
      <div className="gt-words">
        <Heading className="gt-name">{name}</Heading>
        <p className="gt-goal">{wide ? goal : sentence(goal)}</p>
        <p className="gt-facts"><span><Users size={14} aria-hidden />{playersLine(id)}</span>{length && <span><Clock size={14} aria-hidden />{length}</span>}</p>
      </div>
      <div className="gt-ways">{way(false, 'Open a table')}{way(true, 'Against the computer')}</div>
    </GlassCard>
  )
}
