// /play/:code — one room: the door, the table everybody gathers around, the game,
// the podium. What happens is said by the server (components/play/net/link.js).
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { prepareSfx } from '../components/arcade/sfx'
import Avatar from '../components/play/characters/AvatarPicture'
import { useMeInRooms, useMine } from '../components/play/characters/mine'
import LineNote from '../components/play/lobby/LineNote'
import { useStepOut } from '../components/play/lobby/step'
import useName from '../components/play/lobby/useName'
import { rooms, useRooms, useRoomsLine } from '../components/play/net/link'
import Around from '../components/play/room/Around'
import { useAway, useHidden } from '../components/play/room/crowd'
import Frame from '../components/play/room/Frame'
import { useSaid } from '../components/play/room/Say'
import { wish } from '../components/play/room/Side'
import { GAMES } from '../components/play/shared/games/list.js'
import { Button } from '../components/ui'
import { notice } from '../lib/notice'
import '../components/play/lobby/lobby.css'
import '../components/play/room/room.css'

const ENDS = { live: 2200, turns: 9000 } // ms the last picture of a game stays before the podium: a board wants to be read
const LEFT = {
  kicked: ['The host asked you to go', 'There are other tables, or set your own.'],
  refused: ['Not this time', 'The host did not let you in.'],
  closed: ['This table is cleared away', 'Everybody has left.'],
  idle: ['Your seat went to somebody else', 'You were quiet for a while. The door may still be open.'],
  elsewhere: ['You sit in another tab', 'Go on over there, or take the seat back.'],
  owner: ['This table was closed', 'The site ended this room.'],
}
const NO = {
  GONE: ['This table is gone', 'Ask your friends for a new link, or set a table of your own.'],
  FULL: ['Every table is taken', 'Try again in a few minutes.'],
  SEATS: ['No seat is free', 'Nobody may look on at this table. Try again when somebody gets up.'],
  BUSY: ['They have begun already', 'Nobody may look on at this table. Try again when this round is over.'],
  ASKED: ['Not this time', 'The host has said no, to you or to somebody who shares your connection. There are other tables, or set your own.'],
  MANY: ['You are here in many tabs', 'Close one of them, then come in.'],
  NAME: ['A name is missing', 'Say who you are, then come in.'],
}

/** A quiet screen with one's own character and what is going on. */
function Door({ title, text, look, wave, children }) {
  return (
    <div className="hall grid min-h-screen place-items-center px-4 py-10">
      <div className="hall-scene hall-floor" aria-hidden />
      <div className="grid w-full max-w-[460px] justify-items-center text-center">
        <Avatar look={look} size="min(46vh, 340px)" crop="full" live pose={{ move: 'idle' }} react={wave} className="[mask-image:linear-gradient(90deg,transparent,#000_16%,#000_84%,transparent)]" />
        <h1 className="mt-4 text-panel text-ink-1">{title}</h1>
        <p role="status" className="mt-2 text-ink-2">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </div>
  )
}

export default function PlayRoom() {
  const { code } = useParams(), [search] = useSearchParams(), { state: intent } = useLocation(), navigate = useNavigate(), watch = search.has('watch')
  useRoomsLine()
  useMeInRooms()
  useEffect(prepareSfx, [])
  const { line, room: given, code: here, wait, no, left, live, table, result, said } = useRooms(), { me } = useMine()
  const [named, dressing] = useName(), [asked, setAsked] = useState(false)
  const { room, isHidden, toggle } = useHidden(given), away = useAway(room?.seats ?? []), bubbles = useSaid(said, room, isHidden)
  const seat = room ? room.seats.findIndex((s) => s?.pid === room.you) : -1, inside = !!room

  // In at the door. Who opened this table a moment ago is inside already.
  const came = useRef(null) // with which name they asked
  const come = () => { const go = ({ name, look }) => { setAsked(true); came.current = name; rooms.me(name, look); rooms.join(code, { watch }) }; if (watch) go(me); else named(go) }
  useEffect(() => { if (!(given && here === code)) come() }, [code]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (inside && here && here !== code) navigate(`/play/${here}`, { replace: true, state: intent }) }, [inside, here]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (no?.to === 'join' && no.code === 'NAME' && came.current !== me.name) come() }, [no, me.name]) // the rooms wanted another name, here it is, perhaps before their no // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => rooms.leave(), [])

  // Against the computer: it takes the free seats, and off we go. When it can't, the free seat says why.
  // They asked for it once. After a reload, or with somebody else on the seat, they press ready themselves.
  const coming = useRef(null), noBot = no?.to === 'bot' && ['MANY', 'FULL'].includes(no.code) ? no : null
  useEffect(() => {
    if (!given || given.status !== 'gather' || given.host !== given.you) return
    if (intent?.bots) {
      coming.current = given.seats.map((s, i) => !s && setTimeout(() => rooms.addBot(intent.bots), 150 * i))
      navigate(`/play/${here}`, { replace: true })
    } else if (coming.current && given.seats.every(Boolean)) {
      if (given.seats.every((s) => s.bot || s.pid === given.you)) rooms.ready(true)
      coming.current = null
    }
  }, [given, intent]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (noBot) { coming.current?.forEach(clearTimeout); coming.current = null } }, [noBot])

  useEffect(() => { if (inside && no && no.to !== 'join' && !noBot) notice.info(no.say, { duration: 5 }) }, [no]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!room) return
    const others = room.seats.filter((s) => s && s.pid !== room.you).map((s) => s.name), ask = room.asks?.[0]
    document.title = ask ? `${ask.name} ${wish(ask)}` : `${GAMES[room.game].name}${others.length ? ` with ${others.join(', ')}` : ''} · Siddharth Fulia`
  }, [room])

  // Who played, as they looked when it began: somebody may have left by the end.
  const looks = useRef([]), running = room?.status === 'countdown' || room?.status === 'playing'
  if (running) room.seats.forEach((s, i) => { if (s) looks.current[i] = s.look })
  const [ending, setEnding] = useState(false), ran = useRef(false)
  useEffect(() => {
    if (running) { ran.current = true; return undefined }
    if (!ran.current || room?.status !== 'result') { ran.current = false; return undefined }
    ran.current = false
    setEnding(true)
    const t = setTimeout(() => setEnding(false), ENDS[GAMES[room.game].kind])
    return () => { clearTimeout(t); setEnding(false) }
  }, [running, room?.status])

  // Already in the first moment after the end, so that the board stays the one it was.
  const ends = ending || (ran.current && room?.status === 'result')

  const out = useStepOut(), leave = () => { rooms.leave(); out() }
  const lobby = <Button size="large" className="!min-h-[44px]" onClick={leave}>Back to the lobby</Button>
  const fresh = (game) => <Button variant="primary" size="large" className="!min-h-[44px]" onClick={() => navigate('/play', { replace: true, state: { set: { game, computer: true } } })}>Set a new table</Button>
  const again = <Button variant="primary" size="large" className="!min-h-[44px]" onClick={() => come()}>Try again</Button>

  let view
  if (room && (running || ends)) view = <Frame room={room} me={seat} live={live} table={table} look={me.look} away={away} bubbles={bubbles} onEnd={() => setEnding(false)} onLeave={leave} />
  else if (room) view = <Around room={room} code={here} me={seat} look={me.look} result={result ?? room.result} looks={looks.current} away={away} noBot={noBot} said={bubbles} hidden={{ isHidden, toggle }} onLeave={leave} />
  else if (left && left.why !== 'you') { const [title, text] = LEFT[left.why] ?? LEFT.closed; view = <Door title={title} text={left.say ?? text} look={me.look}>{left.say && left.game && fresh(left.game)}{left.why === 'idle' && again}{left.why === 'elsewhere' && <Button variant="primary" size="large" className="!min-h-[44px]" onClick={() => come()}>Go on here</Button>}{lobby}</Door> }
  else if (no?.to === 'join') { const [title, text] = NO[no.code] ?? ['The door stays shut', no.say]; view = <Door title={title} text={text} look={me.look}>{!['GONE', 'ASKED', 'OLD'].includes(no.code) && again}{lobby}</Door> }
  else if (wait) view = <Door title={`${wait.host} has to let you in`} text={`They see your name at their table. ${GAMES[wait.game]?.name ?? 'The game'} begins when you are there.`} look={me.look} wave={{ name: 'wave', n: 1 }}><Button size="large" className="!min-h-[44px]" onClick={leave}>Go back</Button></Door>
  else view = <Door title={asked ? 'Walking over' : 'You are invited to a table'} text={line === 'on' ? (asked ? 'One moment.' : 'Say who you are and come in.') : ''} look={me.look}>{line !== 'on' ? <LineNote line={line} className="w-full text-left" /> : asked ? null : <Button variant="primary" size="large" className="!min-h-[48px]" onClick={() => come()}>Come in</Button>}</Door>

  return (
    <>
      {room && line !== 'on' && <div className="fixed inset-x-4 top-4 z-[70] mx-auto max-w-[620px]"><LineNote line={line} /></div>}
      {view}
      {dressing}
    </>
  )
}
