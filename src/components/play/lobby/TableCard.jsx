// One open room in the lobby: the table itself, with who sits there.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Eye } from 'lucide-react'
import { GAMES } from '../shared/games/list.js'
import { Table } from '../stage/Scene'
import { canJoin, delays, inARow, optionsLine, seatsLine } from './say'

const few = (names) => (names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names)

export default function TableCard({ card, live }) {
  const { id, game, seats, status, watch, options } = card, [near, setNear] = useState(false), far = delays(seats)
  const people = seats.filter((s) => s && !s.bot).map((s) => s.name), bots = seats.filter((s) => s?.bot).length, free = seats.filter((s) => !s).length
  const join = canJoin(card), running = status === 'playing' || status === 'countdown', look = !join && watch
  const who = `${inARow(few(people))} ${running ? (people.length === 1 ? 'plays' : 'play') : people.length === 1 ? 'waits' : 'wait'}${bots && running ? ' with the computer' : ''}`
  const says = join ? `${seatsLine(free)}. ${running ? 'Jump in' : 'Sit down'}` : look ? 'Look on' : 'Everybody is here', Go = look ? Eye : ArrowRight
  const inside = (
    <>
      <span className="spot-view"><Table game={game} seats={seats.map((s) => s && { name: s.name, look: s.look, here: true })} live={live || near} greet={near} /></span>
      <span className="spot-plate">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug text-ink-1">{GAMES[game].name}</span>
          <span className="flex gap-2 text-sm text-ink-2"><span className="truncate">{who}</span>{far && <span className="shrink-0 tabular-nums" title={`${far} to the server and back`}>{far}</span>}</span>
          <span className="block truncate text-xs text-ink-2">{optionsLine(options)}</span>
        </span>
        <span className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-medium ${join ? 'text-accent' : 'text-ink-2'}`}>{says}{(join || look) && <Go size={16} aria-hidden />}</span>
      </span>
    </>
  )
  if (!join && !look) return <div className="spot h-full">{inside}</div>
  const on = { onPointerEnter: () => setNear(true), onPointerLeave: () => setNear(false), onFocus: () => setNear(true), onBlur: () => setNear(false) }
  return <Link to={`/play/${id}${look ? '?watch=1' : ''}`} className="spot h-full" {...on}>{inside}</Link>
}
