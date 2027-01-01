// /play — the living room of the site: open tables with the people who sit there.
// Where somebody waits, a lamp burns. One walks up to a table and is in; or sets a
// table of one's own and sends the link.
//
// Only what is really there is shown. Nobody there: the lamp burns over a table
// where one sits oneself, beside a free seat.
//
// /play?game=chess opens with a table being set for it, ?game=chess&with=computer
// with the computer on the other side (lobby/GameTile.jsx).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Input } from 'antd'
import { ArrowRight, Link2, Shirt } from 'lucide-react'
import Avatar from '../components/play/characters/AvatarPicture'
import { useMeInRooms, useMine } from '../components/play/characters/mine'
import { SHELF } from '../components/play/games'
import GameWall from '../components/play/lobby/GameWall'
import LineNote from '../components/play/lobby/LineNote'
import OpenTable from '../components/play/lobby/OpenTable'
import { canJoin, codeIn } from '../components/play/lobby/say'
import { granted, useStepIn, wished } from '../components/play/lobby/step'
import TableCard from '../components/play/lobby/TableCard'
import useName from '../components/play/lobby/useName'
import { rooms, useRooms, useRoomsLine } from '../components/play/net/link'
import { GAMES } from '../components/play/shared/games/list.js'
import { Table } from '../components/play/stage/Scene'
import { Arrive } from '../components/redesign/motion'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Button } from '../components/ui'
import { COUNTS } from '../data/counts'
import PlayerChip from '../components/player/Chip'
import '../components/play/lobby/lobby.css'

const today = SHELF[Math.floor(Date.now() / 864e5) % SHELF.length], quick = SHELF.find((id) => GAMES[id].kind === 'turns') ?? today // against the computer

function JoinBox({ onCode }) {
  const [text, setText] = useState(''), [wrong, setWrong] = useState(false)
  const go = (e) => { e.preventDefault(); const code = codeIn(text); if (code) onCode(code); else setWrong(true) }
  return (
    <form onSubmit={go} className="max-w-[440px]">
      <div className="flex gap-2">
        <Input size="large" prefix={<Link2 size={17} aria-hidden className="text-ink-3" />} value={text} onChange={(e) => { setText(e.target.value); setWrong(false) }} placeholder="Join with a link or code" aria-label="Join with a link or code" aria-invalid={wrong} aria-describedby="join-why" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="!min-h-[44px]" />
        <Button htmlType="submit" size="large" className="!min-h-[44px]">Join</Button>
      </div>
      <p id="join-why" role="status" className="mt-1.5 min-h-[20px] text-sm text-ink-2">{wrong && 'That is no link to a table. Codes have six letters and digits.'}</p>
    </form>
  )
}

/** What an address or another page asks for: a table for this game. */
function askedFor({ search, state }) {
  const p = new URLSearchParams(search), game = p.get('game')
  return state?.set ?? wished() ?? (SHELF.includes(game) ? { game, computer: p.get('with') === 'computer' } : null)
}

export default function Play() {
  useRoomsLine()
  useMeInRooms()
  useStepIn()
  const { line, lobby, full, room, code, no } = useRooms(), { me } = useMine(), navigate = useNavigate(), at = useLocation()
  const [named, dressing, dress] = useName(), [setting, setSetting] = useState(() => askedFor(at)), [opening, setOpening] = useState(null), [why, setWhy] = useState('')

  useEffect(() => { rooms.lobby(true); return () => { rooms.unopen(); rooms.lobby(false) } }, [])
  useEffect(() => { if (opening && room) navigate(`/play/${code}`, { state: opening }) }, [opening, room, code, navigate])
  // The dialog stays until the table is there, so that a refusal is read where they clicked.
  useEffect(() => { if (opening && no?.to === 'open') { setOpening(null); setWhy(no.say) } }, [opening, no])
  useEffect(() => { granted(); if (at.search || at.state?.set) navigate('/play', { replace: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // The rooms wanted another name, and here it is: once more. The new name can be there before their no to the table is.
  const again = useRef(null) // { name, go }: with which name they asked
  useEffect(() => { if (no?.to === 'open' && no.code === 'NAME' && again.current && again.current.name !== me.name) again.current.go() }, [no, me.name])
  const open = (what, then) => named(({ name, look }) => { again.current = { name, go: () => open(what, then) }; rooms.me(name, look); setWhy(''); setOpening(then); rooms.open(what) })
  const close = () => { again.current = null; rooms.unopen(); setOpening(null); setSetting(null) }
  const set = useCallback((game, computer) => { setWhy(''); setSetting({ game, computer }) }, [])

  // A table everybody has left waits a minute for who comes back. That is nothing for the others.
  const on = line === 'on', shut = on ? full : !['idle', 'connecting', 'lost'].includes(line), tables = useMemo(() => [...(lobby ?? [])].filter((c) => SHELF.includes(c.game) && c.seats.some((s) => s && !s.bot)).sort((a, b) => canJoin(b) - canJoin(a)), [lobby])
  const [first, ...others] = tables, empty = on && lobby && !tables.length, waiting = tables.filter(canJoin).length
  const waits = useMemo(() => tables.filter(canJoin).reduce((all, { game, id }) => ({ ...all, [game]: { n: (all[game]?.n ?? 0) + 1, to: all[game]?.to ?? `/play/${id}` } }), {}), [tables])
  const mySeat = useMemo(() => [{ name: me.name, look: me.look, here: true }, null], [me])

  return (
    <div className="min-h-screen bg-bg text-ink-1">
      <section className="hall overflow-hidden pb-10 pt-28 lg:pb-14 lg:pt-32">
        <div className="hall-scene" aria-hidden />
        <div className="mx-auto grid max-w-container items-center gap-x-10 gap-y-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="self-start"> {/* beside it notes and tables come and go: the heading stays where it is */}
            <SplitHeading text="Come in, *take a seat*" className="text-h1" />
            <p className="mt-4 max-w-[46ch] text-body text-ink-2">Sit down at a table where somebody waits, or set your own and send the link. You need no account, only a name.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" size="large" className="!min-h-[48px]" disabled={shut} loading={!!opening} onClick={() => set(today, false)}>Open a table</Button>
              <Button size="large" className="!min-h-[48px]" disabled={shut} onClick={() => set(quick, true)}>Play the computer</Button>
            </div>
            {full && on && <p role="status" className="mt-3 max-w-[46ch] text-sm text-ink-2">Every table is taken at the moment. You can still sit down where a seat is free, or look on.</p>}
            <div className="mt-5"><JoinBox onCode={(c) => navigate(`/play/${c}`)} /></div>
            <div className="mt-4 flex items-center gap-3">
              <Avatar look={me.look} size={72} crop="bust" />
              <div>
                <p className="text-ink-2">You are <b className="font-semibold text-ink-1">{me.name}</b></p>
                <div className="-ml-2 flex flex-wrap gap-x-1">
                  <Button variant="subtle" className="!min-h-[44px] !px-2" icon={<Shirt size={17} aria-hidden />} onClick={dress}>Change clothes</Button>
                  <PlayerChip words className="!px-2" />
                </div>
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <LineNote line={line} className="mb-4" />
            {first ? <TableCard key={first.id} card={first} live /> : (
              <div className={`spot ${empty ? '' : 'spot-dark'}`}>
                <div className="spot-view"><Table game={today} seats={empty ? mySeat : [null, null]} live={!!empty} /></div>
                <div className="spot-plate !block" role="status">
                  {empty ? (
                    <>
                      <p className="font-semibold text-ink-1">Nobody is waiting right now</p>
                      <p className="mt-0.5 text-sm text-ink-2">Set a table and send a friend the link, or warm up against the computer.</p>
                    </>
                  ) : <p className="text-sm text-ink-2">{on ? 'Looking who is there' : 'Nobody can sit down yet'}</p>}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-container px-4 pb-24 sm:px-6">
        {others.length > 0 && (
          <section className="pt-12">
            <h2 className="text-h2">More tables</h2>
            <p className="mt-1 text-sm text-ink-2" role="status">{waiting === 1 ? 'At one table a seat is free.' : `At ${waiting} tables a seat is free.`}</p>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {others.map((c) => <li key={c.id}><Arrive><TableCard card={c} live={others.length < 3} /></Arrive></li>)}
            </ul>
          </section>
        )}
        <section className="pt-12">
          <h2 className="text-h2">What shall we play?</h2>
          <div className="mt-6"><GameWall onPick={set} waits={waits} as="h3" className="text-panel" /></div>
        </section>
        <Link to="/codex" className="to-codex">
          <span className="text-panel text-ink-1">Nobody around?</span>
          <span className="to-codex-go">{COUNTS.alone} games on your own <ArrowRight size={17} aria-hidden /></span>
        </Link>
      </div>

      {setting && <OpenTable {...setting} busy={!!opening} line={line} why={why} onOpen={open} onClose={close} />}
      {dressing}
    </div>
  )
}
