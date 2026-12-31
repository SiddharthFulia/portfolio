// A game for several as a tile: a real match in the picture, how many play and how
// long, and the two ways in.
//
//   <GameTile id="chess" />                      on any page: both ways lead to /play
//   <GameTile id="chess" onPick={(id, computer) => …} />      on /play itself
//   waits={{ n: 2, to: '/play' }}    at so many tables a seat is free, and the way there
//   wide        lies across a broad column: the ways in stand beside the words
//
// The clip runs under a pointer or a focus, on a touch screen while the tile is in
// view. Pictures come from scripts/play-media.mjs; a game without one shows a table
// under a lamp, with a stool for everybody it seats.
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

function LampTable({ seats }) {
  const stools = Array.from({ length: seats }, (_, i) => { const a = ((i + 0.5) / seats) * 2 * Math.PI - Math.PI / 2; return [160 + 112 * Math.cos(a), 140 + 34 * Math.sin(a)] })
  const stool = ([x, y]) => <g key={x + y * 999} className="gt-stool"><path d={`M${x - 9} ${y}v10a9 4 0 0 0 18 0v-10z`} /><ellipse cx={x} cy={y} rx="11" ry="5" /></g>
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden className="gt-lamp">
      <path className="gt-beam" d="M142 48 178 48 262 150a102 32 0 0 1-204 0z" />
      <path className="gt-cord" d="M160 0V28" />
      <path className="gt-shade" d="M150 28h20l16 20a26 5 0 0 1-52 0z" />
      {stools.filter(([, y]) => y < 140).map(stool)}
      <path className="gt-foot" d="M152 140h16l6 40h-28z" />
      <path className="gt-side" d="M84 128v7a76 22 0 0 0 152 0v-7z" />
      <ellipse className="gt-top" cx="160" cy="128" rx="76" ry="22" />
      {stools.filter(([, y]) => y >= 140).map(stool)}
    </svg>
  )
}

const sentence = (goal) => goal.match(/^.*?\.(?= |$)/)?.[0] ?? goal // the whole goal stands where a table is set

export default function GameTile({ id, waits, wide = false, onPick, as = 'h3' }) {
  const { name, goal, seats } = GAMES[id], Heading = as, length = lengthLine(id)
  const finger = useMedia('(hover: none)'), [near, setNear] = useState(false), view = useRef(null)

  useEffect(() => {
    if (!finger) return
    const io = new IntersectionObserver(([e]) => setNear(e.intersectionRatio > 0.7), { threshold: [0.7] })
    io.observe(view.current)
    return () => io.disconnect()
  }, [finger])
  const on = finger ? {} : { onPointerEnter: () => setNear(true), onPointerLeave: () => setNear(false), onFocus: () => setNear(true), onBlur: () => setNear(false) }

  const way = (computer, words) => {
    const props = { className: 'gt-way', 'data-first': computer ? undefined : '', 'aria-label': `${words}: ${name}`, children: words }
    return onPick ? <Button variant="bare" onClick={() => onPick(id, computer)} {...props} /> : <Link to={wayTo(id, computer)} {...props} />
  }
  return (
    <GlassCard as="article" className="gt" data-wide={wide || undefined} {...on}>
      <div ref={view} className="gt-view">
        <MediaPoster slug={`play-${id}`} title={name} alt={`A match of ${name}`} className="h-full" play={near} fallback={<LampTable seats={Math.max(...seats)} />} />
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
