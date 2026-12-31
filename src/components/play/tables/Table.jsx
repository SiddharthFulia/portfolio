// The table people sit at, one frame for every game of turns, for two and for up to six
// (then the others sit side by side in small places). The game itself is in
// games/<id>/View.jsx; around it are the players with their clocks, and what they can do
// besides moving: offer a draw, give up.
//
//   <Table room={room} table={table} me={seat, or -1} figure={(seat) => <Avatar … />}>
//     what stands in place of the buttons when the game is over: the result, a rematch
//   </Table>
//
// It fills its parent. The own side is at the bottom, somebody who watches sees the board
// from the side of who began. `figure` is for the character of a player and fills its
// place (size='100%'); without it there is only the name.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Flag, Handshake } from 'lucide-react'
import { Button } from '../../ui'
import { VIEWS } from '../games'
import { rooms } from '../net/link.js'
import { rulesOf } from '../net/rules.js'
import { AsideAt } from './Aside'
import Ground from './Ground'
import { SIDES } from './sides'
import Timer from './Timer'
import useAhead from './useAhead'
import useTurnTitle from './useTurnTitle'
import './table.css'

function useRules(game) {
  const [rules, setRules] = useState(null)
  useEffect(() => { let on = true; rulesOf(game).then((r) => { if (on) setRules(r) }); return () => { on = false } }, [game])
  return rules?.id === game ? rules : null
}

/** Offering a draw and giving up, and what the other one offers. */
function Acts({ offer, me, other, two }) {
  const [asks, setAsks] = useState(false), [no, setNo] = useState(false), stay = useRef(null), flag = useRef(null)
  const theirs = offer >= 0 && offer !== me && !no
  useEffect(() => { if (offer < 0) setNo(false) }, [offer]) // a no holds for this offer, also when the other one moves
  useEffect(() => { if (asks) stay.current?.focus() }, [asks])
  const close = () => { setAsks(false); requestAnimationFrame(() => flag.current?.focus()) }

  if (asks) return (
    <div className="tb-acts" data-ask="" role="group" aria-label="Give up?" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}>
      <p>Give up this game?</p>
      <Button variant="danger" onClick={() => { rooms.resign(); setAsks(false) }}>Give up</Button>
      <Button ref={stay} onClick={close}>Play on</Button>
    </div>
  )
  if (theirs) return (
    <div className="tb-acts" data-ask="" role="group" aria-label="A draw?">
      <p role="status">{other} offers a draw.</p>
      <Button variant="primary" onClick={() => rooms.offer()}>Agree</Button>
      <Button onClick={() => setNo(true)}>Play on</Button>
    </div>
  )
  return (
    <div className="tb-acts">
      {two && <Button onClick={() => rooms.offer()} disabled={offer === me} icon={<Handshake size={18} aria-hidden="true" />}>{offer === me ? 'Draw offered' : 'Offer a draw'}</Button>}
      <Button ref={flag} onClick={() => setAsks(true)} icon={<Flag size={18} aria-hidden="true" />}>Give up</Button>
    </div>
  )
}

const PLACES = [null, 'Has won', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth']

const Chair = () => (
  <svg className="tb-chair" viewBox="0 0 120 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path d="M14 122V56C14 24 34 8 60 8s46 16 46 48v66z" fill="var(--tb-chair-low)" />
    <path d="M20 122V58c0-28 17-43 40-43s40 15 40 43v64z" fill="var(--tb-chair)" />
    <path d="M27 122V60c0-24 13-37 33-37" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="3" strokeLinecap="round" />
    <g fill="var(--tb-chair-low)"><circle cx="44" cy="44" r="2.6" /><circle cx="76" cy="44" r="2.6" /><circle cx="60" cy="66" r="2.6" /><circle cx="34" cy="70" r="2.6" /><circle cx="86" cy="70" r="2.6" /></g>
    <path d="M2 122V88c0-9 6-14 13-14s13 5 13 14v34zM92 122V88c0-9 6-14 13-14s13 5 13 14v34z" fill="var(--tb-chair-low)" />
    <path d="M6 122V90c0-7 4-11 9-11s9 4 9 11v32zM96 122V90c0-7 4-11 9-11s9 4 9 11v32z" fill="var(--tb-chair)" />
  </svg>
)

function Place({ at, side, look, seat, name, away, out, first, on, won, note, plain, view, figure, children }) {
  return (
    <section className="tb-place" data-at={at} data-out={out || undefined} data-on={on || undefined} data-away={away || undefined} data-won={won || undefined} aria-label={at === 'mine' ? `Your side, ${look.names[side - 1]}` : name}>
      {figure ? <div className="tb-niche"><Chair />{figure(seat)}</div> : null}
      <div className="tb-plate">
        <div className="tb-who">
          <p className="tb-name"><i className="disc" style={look.discs[side - 1]} aria-hidden="true" /><span>{name}</span></p>
          <p className="tb-note" data-first={first || undefined} data-plain={plain || undefined}>{note}</p>
        </div>
        {look.Got && view ? <look.Got view={view} side={side} /> : null}
        {children}
      </div>
    </section>
  )
}

export default function Table({ room, table, me, figure, children }) {
  const { game, options, status, round, result } = room
  const look = SIDES[game], View = VIEWS[game], rules = useRules(game)
  const [ahead, send] = useAhead(rules, table, me, options.clock, round)
  const [aside, setAside] = useState(null)

  // The last position stays while the next game is set up, and after a reload there is an empty board.
  const kept = useRef({}), blank = useMemo(() => rules && { n: 0, view: rules.create({ options, seed: 1, first: 0 }), turn: -1, left: null, since: 0, offer: -1, last: null }, [rules, options])
  if (ahead) kept.current = { game, ahead }
  const shown = ahead ?? (kept.current.game === game ? kept.current.ahead : blank)

  const playing = status === 'playing', whole = Number(options.clock.split('+')[0]) * 60_000
  const first = shown?.view.first ?? 0, seats = shown?.view.seats ?? 2, many = seats > 2, bottom = me >= 0 && me < seats ? me : first
  const turn = playing && shown ? shown.turn : -1, myTurn = turn >= 0 && turn === me
  useTurnTitle(myTurn)

  // Who has won: by the rules at once, else by what the server says.
  const end = useMemo(() => {
    const over = result ?? (rules && shown && status !== 'countdown' ? rules.over(shown.view) : null)
    if (!over) return null
    const best = over.places.filter((p) => p.place === 1)
    return { winner: best.length === 1 ? best[0].seat : -1, note: over.note, places: over.places }
  }, [result, rules, shown, status])

  // Names stay for who has left after the game.
  const names = useRef([])
  const place = (seat) => {
    const at = seat === bottom ? 'mine' : 'theirs', side = ((seat - first + seats) % seats) + 1, m = room.seats[seat], out = Boolean(shown.view.out?.includes(side))
    const name = names.current[seat] = m?.name || result?.places.find((p) => p.seat === seat)?.name || names.current[seat] || (seat === me ? 'You' : 'Free seat')
    const away = m && !m.here, own = look.note?.(shown.view, side)
    const note = end ? (end.winner === seat ? 'Has won' : many ? PLACES[end.places.find((p) => p.seat === seat)?.place] ?? '' : end.winner < 0 ? 'A draw' : look.names[side - 1])
      : out ? 'Plays no more' : away ? 'Has no connection right now' : own ? own : shown.n < 1 && seat === first ? `${look.names[side - 1]}, begins` : m?.bot && turn === seat ? 'Thinking' : look.names[side - 1]
    return (
      <Place key={seat} at={at} side={side} look={look} seat={seat} name={name} away={away} out={out} on={turn === seat} won={end?.winner === seat} first={!end && shown.n < 1 && seat === first} note={note} plain={!end && !out && !away && !own} view={shown.view} figure={figure}>
        <Timer left={shown.left?.[seat] ?? whole} since={shown.since} running={turn === seat && !end} of={whole} name={name} ticks={seat === me} />
      </Place>
    )
  }
  const others = Array.from({ length: seats - 1 }, (_, i) => (bottom + 1 + i) % seats)
  const two = !many && !room.seats[others[0]]?.bot // a draw needs somebody to agree
  const plays = shown && me >= 0 && me < seats && playing && !end && !shown.view.out?.includes(((me - first + seats) % seats) + 1)

  return (
    <div className="tb" data-table="" data-game={game} data-standing={look.standing || undefined}>
      <div className="tb-in" data-many={many || undefined} data-turn={turn < 0 ? undefined : turn === bottom ? 'mine' : 'theirs'}>
        {!look.standing && <Ground mat={look.mat} />}
        <i className="tb-lamp" data-at="theirs" /><i className="tb-lamp" data-at="mine" />
        <div className="tb-board">
          {shown && (
            <AsideAt.Provider value={aside}>
              <Suspense fallback={null}><View table={shown} room={room} me={me} send={send} end={end} round={round} /></Suspense>
            </AsideAt.Provider>
          )}
        </div>
        {shown && (many ? <div className="tb-others">{others.map(place)}</div> : place(others[0]))}
        <div ref={setAside} className="tb-aside" />
        {shown && place(bottom)}
        <div className="tb-foot" data-two={(two && me >= 0) || undefined}>{plays ? <Acts offer={shown.offer} me={me} other={room.seats[shown.offer]?.name || 'The other player'} two={two} /> : end || !playing ? children : null}</div>
      </div>
    </div>
  )
}
