// The room while no game runs: everybody around the table, or on the podium after
// a match; seats, reactions, the link and the rules beside it.
import { useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Plus, RotateCcw } from 'lucide-react'
import { Button } from '../../ui'
import Heart from '../../arcade/likes/Heart'
import { rooms } from '../net/link'
import { GAMES } from '../shared/games/list.js'
import { Podium, Table } from '../stage/Scene'
import { inWords, SayBar } from './Say'
import Seats from './Seats'
import useFreshStart from './freshStart'
import { Asks, Invite, Rules } from './Side'
import { YourView } from './Turn'
import namePlaces from './namePlaces'
import { place } from '../lobby/say'

// What the number behind a name counts, where the places don't go by it.
const COUNTS = { 'row-rush': ['row', 'rows'] }

/** How it ended, in a few words. */
function headline(result, me) {
  const best = result.places.filter((p) => p.place === 1), mine = best.some((p) => p.seat === me)
  if (best.length === result.places.length && best.length > 1) return 'A draw'
  if (mine) return best.length > 1 ? 'Your side wins' : 'You win'
  return `${best.map((p) => p.name).join(' and ')} ${best.length > 1 ? 'win' : 'wins'}`
}

export default function Around({ room, code, me, look, result, looks, away, noBot, said, hidden, onLeave }) {
  const [spots, setSpots] = useState(null), stage = useRef(null), g = GAMES[room.game], ended = room.status === 'result' && result
  const mine = room.seats[me], taken = room.seats.filter(Boolean).length, enough = g.late ? taken >= Math.min(...g.seats) : g.seats.includes(taken)
  const waitsFor = room.seats.filter((s) => s && !s.bot && !s.ready && s.pid !== room.you).map((s) => s.name), least = Math.min(...g.seats)
  const people = useMemo(() => ended && [...result.places].sort((a, b) => a.place - b.place).map((p) => ({ ...p, look: looks[p.seat] ?? room.seats[p.seat]?.look })), [ended, result]) // eslint-disable-line react-hooks/exhaustive-deps
  useFreshStart(!!ended)
  const points = ended && people.some((p) => p.score) // a board game has a winner and no points
  const last = said.at(-1), tags = ended ? people : room.seats, places = spots?.length === tags.length && namePlaces(spots, stage.current.clientWidth, stage.current.clientHeight)
  const hint = me < 0 ? 'You are looking on. Take a free seat to play along.' : !enough ? (least > taken ? (room.isOpen ? 'One more has to sit down. Send the link, or wait who walks in.' : 'One more has to sit down. Send them the link.') : 'This game needs another number of players. Add one, or change the seats.') : mine?.ready ? (waitsFor.length ? `Waiting for ${waitsFor.join(' and ')}` : 'Here we go') : 'It begins when everybody is ready'

  return (
    <div className="room hall min-h-screen">
      <div className="hall-scene" aria-hidden />
      <div className="mx-auto max-w-container px-4 pb-32 pt-4 sm:px-6 lg:pb-16">
        <header className="flex min-h-[48px] items-center gap-3">
          <Button className="!min-h-[44px]" icon={<ArrowLeft size={17} aria-hidden />} onClick={onLeave}>Lobby</Button>
          <h1 className="min-w-0 truncate text-panel text-ink-1">{ended ? headline(result, me) : g.name}</h1>
          <Heart game={`play-${room.game}`} title={g.name} />
        </header>

        <div className="room-cols">
          <div className="min-w-0 space-y-4">
            <div ref={stage} className="room-stage">
              {ended ? <Podium people={people} onSpots={setSpots} />
                : <Table game={room.game} seats={room.seats.map((s) => s && { name: `${s.pid}`, look: s.look, ready: s.ready, here: s.here || s.bot > 0 })} live said={last && { seat: last.seat, name: last.move, i: last.i }} onSpots={setSpots} />}
              {places && tags.map((s, i) => {
                const at = places[i], words = s && last?.seat === (ended ? s.seat : i) ? last : null, says = words && !words.move
                if (s) return <span key={i} aria-hidden className="room-tag" data-ready={s.ready || undefined} data-said={says ? '' : undefined} style={says ? { ...at, maxWidth: undefined } : at}>{says ? words.what : s.name}</span>
                return <Button key={i} variant="bare" className="room-free" aria-label={me < 0 ? 'Sit down here' : 'Move to this seat'} style={{ left: at.left, top: `${(spots[i].foot - 0.06) * 100}%` }} onClick={() => rooms.sit(i)}><Plus size={22} aria-hidden /></Button>
              })}
            </div>
            <p className="sr-only" aria-live="polite">{last ? inWords(last) : ''}</p>
            <Asks asks={room.asks} />
            {ended && (
              <ol className="luxe-card divide-y divide-[var(--line)] px-5 py-1" aria-label="Result">
                {people.map((p) => <li key={p.seat} className="flex min-h-[44px] items-center gap-4 text-sm"><span className="w-14 text-ink-2">{place(p.place)}</span><b className="min-w-0 flex-1 truncate font-semibold text-ink-1">{p.name}</b>{points && <span className="tabular-nums text-ink-1">{p.text ?? p.score}{!p.text && COUNTS[room.game] && ` ${COUNTS[room.game][p.score === 1 ? 0 : 1]}`}</span>}</li>)}
                {result.note && <li className="py-3 text-sm text-ink-2">{result.note}</li>}
              </ol>
            )}
            <Seats room={room} away={away} noBot={noBot} isHidden={hidden.isHidden} onHide={hidden.toggle} />
            <SayBar look={look} />
          </div>

          <aside className="space-y-4">
            <div className="room-go" data-own-corner>
              {me >= 0 && <Button variant={mine?.ready ? 'success' : 'primary'} size="large" block className="!min-h-[52px] !text-base" disabled={!enough} icon={ended && !mine?.ready ? <RotateCcw size={18} aria-hidden /> : mine?.ready ? <Check size={18} aria-hidden /> : null} onClick={() => rooms.ready(!mine?.ready)}>{mine?.ready ? 'Ready' : ended ? 'Play again' : 'I am ready'}</Button>}
              <p role="status" className="mt-2 text-sm text-ink-2">{hint}</p>
            </div>
            {taken < room.seats.length && <Invite room={room} code={code} />}
            <Rules room={room} />
            <YourView game={room.game} />
          </aside>
        </div>
      </div>
    </div>
  )
}
