// Settings → Rooms tab: the games people play with each other.
//
//   • Above:  how many rooms are open, how the server keeps up, and the hours people play in.
//   • Now:    every room with who sits there. A room can be ended. Asked every five seconds.
//   • Beside: which games are played. Below: may more live rooms run at once (rooms/More.jsx).
//   • The matches so far, by game, day and name (rooms/Matches.jsx).
//   • A name can be taken away everywhere: it becomes "Player".
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Input, Modal } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { adminRoomDays, adminRoomEnd, adminRoomName, adminRooms } from '../../api/ai'
import { notice } from '../../lib/notice'
import { plain } from '../../lib/plainError'
import { inARow, optionsLine, seatsLine } from '../play/lobby/say'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone, Button } from '../ui'
import Bins from './house/Bins'
import { Bars, Mark, Meter } from './house/parts'
import { count, number } from './house/say'
import { NoAnswer, Nothing, Stale } from './house/States'
import useAnswer from './house/useAnswer'
import Matches from './rooms/Matches'
import More from './rooms/More'
import { called, clock, clockAt, isLive, nameOf, percent } from './rooms/say'
import './house/house.css'
import './rooms/rooms.css'

const EVERY = 5000
const day = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10)
const STATUS = { gather: ['Gathering', 'open'], countdown: ['About to begin', 'now'], playing: ['Playing', 'good'], result: ['At the result', 'open'] }
const SPANS = [7, 30, 90].map((n) => ({ key: n, label: `${n} days` }))
const QUESTION = { okButtonProps: { danger: true, className: '!min-h-[44px]' }, cancelText: 'Keep it', cancelButtonProps: { className: '!min-h-[44px]' }, focusable: { autoFocusButton: 'cancel' }, centered: true }

/** The hours people play in, on the clock of whoever looks; the server counts in UTC. */
function Hours({ days, span, matches }) {
  const bins = useMemo(() => {
    const off = -new Date().getTimezoneOffset()
    return (days?.hours ?? []).map((value, h) => ({ value, at: (h * 60 + off + 1440) % 1440 })).sort((a, b) => a.at - b.at)
      .map(({ value, at }, i) => ({ key: at, value, name: `between ${clock(at)} and ${clock(at + 60)}`, under: [0, 6, 12, 18, 23].includes(i) ? clock(at) : '' }))
  }, [days])
  if (!matches) return <Nothing head={`No match in these ${span} days`} />
  const best = bins.reduce((a, b) => (b.value > a.value ? b : a))
  return <Bins bins={bins} say={(n) => count(n, 'match', 'matches')} label="Matches by the hour of the day" rest={{ value: count(matches, 'match', 'matches'), words: `in ${span} days, most of them ${best.name}` }} />
}

function Facts({ now }) {
  const { tick, limits, rooms } = now, people = rooms.reduce((n, r) => n + (r.people ?? 0), 0), live = rooms.filter((r) => isLive(r.game) && r.people).length
  const late = tick?.late99 == null ? ['Live matches', 'none since the start'] : tick.late99 < 0.1 ? ['Steps on time', '99 of 100'] : ['99 of 100 steps late by less than', `${tick.late99.toFixed(1)} ms`]
  return (
    <>
      <p className="hs-hero">{now.on === false ? 'Off' : number(rooms.length)}<span>{now.on === false ? 'the rooms are switched off' : rooms.length === 1 ? 'room open' : 'rooms open'}</span></p>
      <dl className="hs-facts">
        <div><dt>People in them</dt><dd>{number(people)}</dd></div>
        <div><dt>Browsers connected</dt><dd>{number(now.connections)}</dd></div>
        {limits?.live > 0 && <div><dt>Live rooms</dt><dd>{number(live)} of {number(limits.live)}</dd><dd className="ro-meter"><Meter part={live / limits.live} /></dd></div>}
        {tick && <div><dt>{late[0]}</dt><dd>{late[1]}</dd></div>}
        {tick?.load != null && <div><dt>Of one processor core</dt><dd>{percent(tick.load)}</dd></div>}
      </dl>
    </>
  )
}

function Room({ room: r, onEnd }) {
  const [said, tone] = STATUS[r.status] ?? [r.status, 'open'], names = r.seats.filter(Boolean).map(called), free = r.seats.filter((s) => !s).length
  const more = [count(r.people ?? 0, 'person', 'people') + ' here', r.startedAt && `since ${clockAt(r.startedAt)}`, r.isOpen ? 'open to all' : 'only with the link', optionsLine(r.options)].filter(Boolean).join(', ')
  return (
    <li>
      <div className="hs-who"><b>{nameOf(r.game)}</b><span>{names.length ? inARow(names) : 'Nobody on a seat'}{names.length > 0 && free > 0 && `. ${seatsLine(free)}`}</span><span>{more}</span></div>
      <Mark tone={tone}>{said}</Mark>
      <Button variant="ghost" className="!min-h-[44px]" aria-label={`End this room of ${nameOf(r.game)}`} onClick={() => onEnd(r)}>End</Button>
    </li>
  )
}

export default function RoomsTab() {
  const [now, setNow] = useState(null), [err, setErr] = useState(null), [asking, setAsking] = useState(false), [span, setSpan] = useState(30), [name, setName] = useState(''), [turn, setTurn] = useState(0)
  const { data: days, error: daysErr, busy, again: daysAgain } = useAnswer(span, () => adminRoomDays({ from: day(span - 1), to: day(0) }))

  const loadNow = useCallback(async () => { const { data, error, status } = await adminRooms(); setErr(error ? { error, status } : null); if (data) setNow({ rooms: [], ...data }) }, [])
  useEffect(() => { loadNow(); const t = setInterval(() => { if (!document.hidden) loadNow() }, EVERY); return () => clearInterval(t) }, [loadNow])
  const again = async () => { daysAgain(); setTurn((n) => n + 1); setAsking(true); await loadNow(); setAsking(false) }

  const end = (r) => Modal.confirm({
    ...QUESTION, title: `End this room of ${nameOf(r.game)}?`, content: r.people ? `This sends ${count(r.people, 'person', 'people')} back to the lobby. A match that runs is not counted.` : 'Nobody is there at the moment.', okText: 'End it',
    onOk: async () => { const { error } = await adminRoomEnd(r.id); if (error) notice.error(error); else notice.success('The room is closed'); loadNow() },
  })
  const remove = () => Modal.confirm({
    ...QUESTION, title: `Remove the name "${name.trim()}"?`, content: 'In every match so far and in the rooms that run now it becomes "Player". This can\'t be undone.', okText: 'Remove',
    onOk: async () => { const { data, error } = await adminRoomName(name.trim()); if (error) notice.error(error); else { notice.success(`Removed ${count(data.removed ?? 0, 'time', 'times')}`); setName(''); setTurn((n) => n + 1); loadNow() } },
  })

  const all = days?.days ?? [], matches = all.reduce((n, d) => n + d.matches, 0)
  const byGame = useMemo(() => { const sums = new Map(); for (const d of all) sums.set(d.game, (sums.get(d.game) ?? 0) + d.matches); return [...sums].map(([key, value]) => ({ key, name: nameOf(key), value })).sort((a, b) => b.value - a.value) }, [all])
  const gone = err && !now, rooms = now?.rooms ?? []

  return (
    <div className="hs ro">
      <section aria-label="Rooms" className="hs-panel hs-lead">
        <div className="hs-top">
          <h2 className="text-h3 text-ink-1">Rooms</h2>
          <CategoryRail label="Days" value={span} onChange={setSpan} options={SPANS} small marks={false} />
          <Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={asking} icon={<ReloadOutlined />} onClick={again} />
        </div>
        {gone ? <NoAnswer status={err.status} what="The rooms" onAgain={again} /> : (
          <div className="hs-lead-in">
            <div>{now ? <Facts now={now} /> : <Bone className="h-60" />}</div>
            <div className="ro-hours" data-busy={busy || undefined}>{days ? <Hours days={days} span={span} matches={matches} /> : daysErr ? <p className="hs-none">The hours didn't come: {plain(daysErr)}</p> : <Bone className="h-60" />}</div>
          </div>
        )}
        {now && <Stale error={err} />}
        {now?.addresses === false && <p className="ro-warn"><Mark tone="bad">The visitors share the limits of one address, because nginx sends no X-Real-IP for /api/.</Mark></p>}
      </section>

      {!gone && (
        <div className="ro-two">
          <section aria-label="Rooms now" className="hs-panel ro-now">
            <div className="ro-pad"><h3>Open now</h3></div>
            {!now ? <div className="ro-pad"><Bone className="h-40" /></div> : rooms.length ? <ul>{rooms.map((r) => <Room key={r.id} room={r} onEnd={end} />)}</ul> : <p className="hs-none hs-center">Nobody has a table open right now.</p>}
          </section>
          <section aria-label="What is played" className="hs-panel ro-played">
            <div className="ro-pad"><h3>What is played</h3>{days ? <Bars of={byGame} say={(n) => count(n, 'match', 'matches')} empty={`Nothing in these ${span} days.`} /> : <Bone className="mt-4 h-40" />}</div>
          </section>
        </div>
      )}
      <More days={days} limits={now?.limits} span={span} />
      <Matches turn={turn} />

      <section aria-label="Remove a name" className="hs-panel ro-name">
        <div><h3>Remove a name</h3><p className="ro-why">For names nobody should have to read. The matches stay, the name becomes "Player".</p></div>
        <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) remove() }}>
          <Input size="large" value={name} onChange={(e) => setName(e.target.value)} placeholder="The name" aria-label="The name to remove" maxLength={40} />
          <Button htmlType="submit" variant="danger" disabled={!name.trim()}>Remove</Button>
        </form>
      </section>
    </div>
  )
}
