// Settings → Rooms tab: the games people play with each other.
//
//   • What runs now: every room with who sits there. A room can be ended.
//   • May more rooms run at once: the answer, and the hour it rests on.
//   • When people play: matches for each hour of the day.
//   • The matches so far, by game, day and name.
//   • A name can be taken away everywhere: it becomes "Player".
import { useCallback, useEffect, useState } from 'react'
import { Input, Modal, Select } from 'antd'
import { DownOutlined, ReloadOutlined, SearchOutlined, TeamOutlined, UserDeleteOutlined } from '@ant-design/icons'
import { adminRoomEnd, adminRoomMatches, adminRoomName, adminRooms, adminRoomDays } from '../../api/ai'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { notice } from '../../lib/notice'
import { inARow, optionsLine, place } from '../play/lobby/say'
import { GAMES } from '../play/shared/games/list.js'
import { bare } from '../play/shared/names.js'
import CategoryRail from '../redesign/ui/CategoryRail'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import { moreRooms } from './moreRooms'

const BOX = 'rounded-lg border border-line bg-bg/60'
const RED = 'text-sm text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] [overflow-wrap:anywhere]'
const nameOf = (game) => GAMES[game]?.name ?? game
const called = (p) => (p.bot && !/^Computer\b/.test(p.name) ? `${p.name} (computer)` : p.name)
const when = (at) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const count = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`
const long = (s) => (s < 90 ? `${s} s` : `${Math.round(s / 60)} min`)
const day = (back) => new Date(Date.now() - back * 864e5).toISOString().slice(0, 10)
const STATUS = { gather: 'gathering', countdown: 'about to begin', playing: 'playing', result: 'at the result' }
const SPANS = [7, 30, 90].map((n) => ({ key: n, label: `${n} days` }))

function Now({ now, onEnd }) {
  if (!now) return <Bone className="h-40" />
  if (!now.rooms.length) return <p className="py-10 text-center text-sm text-ink-2">Nobody has a table open right now.</p>
  return (
    <ul className="divide-y divide-line">
      {now.rooms.map((r) => {
        const names = r.seats.filter(Boolean).map(called).join(', ')
        return (
          <li key={r.id} className="flex min-h-[64px] flex-wrap items-center gap-x-3 gap-y-2 py-2">
            <div className="min-w-[180px] flex-1">
              <p className="text-sm font-semibold text-ink-1">{nameOf(r.game)} <span className="font-normal text-ink-2">{STATUS[r.status] ?? r.status}, {r.isOpen ? 'open' : 'closed'}</span></p>
              <p className="text-xs text-ink-2 [overflow-wrap:anywhere]">{names || 'Nobody on a seat'}. {[`${count(r.people ?? 0, 'person', 'people')} here`, optionsLine(r.options)].filter(Boolean).join(', ')}</p>
            </div>
            <Button variant="danger" className="!min-h-[44px]" onClick={() => onEnd(r)}>End</Button>
          </li>
        )
      })}
    </ul>
  )
}

const clock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const won = ({ players = [] }) => {
  const best = players.filter((p) => p.place === 1).map((p) => p.name)
  return !best.length ? 'Nobody won' : best.length === players.length && best.length > 1 ? 'A draw' : `${inARow(best)} won`
}

/** 24 bars. One colour: the height says it, the number is in the label. The server counts in UTC, here stands the time on this clock. */
function Hours({ hours }) {
  const off = -new Date().getTimezoneOffset(), bars = hours.map((n, h) => ({ n, at: (h * 60 + off + 1440) % 1440 })).sort((a, b) => a.at - b.at)
  const most = Math.max(1, ...hours), best = bars.find((b) => b.n === most) ?? bars[0]
  return (
    <figure>
      <div className="flex h-[132px] items-end gap-[3px]" role="img" aria-label={`Matches for each hour of the day. Most, ${best.n}, in the hour from ${clock(best.at)}.`}>
        {bars.map(({ n, at }) => (
          <span key={at} className="group relative flex h-full flex-1 items-end" title={`${clock(at)}, ${count(n, 'match', 'matches')}`}>
            <span className="w-full rounded-t-[4px] bg-accent transition-opacity group-hover:opacity-80" style={{ height: n ? `${Math.max(3, (n / most) * 100)}%` : 2, opacity: n ? undefined : 0.3 }} />
          </span>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-xs tabular-nums text-ink-2" aria-hidden>{[0, 6, 12, 18, 23].map((i) => <span key={i}>{clock(bars[i].at)}</span>)}</div>
    </figure>
  )
}

const percent = (load) => `${Math.round(load * 100)} %`
const ms = (n) => `${n.toFixed(1)} ms`

/** May ROOMS_LIVE be raised? The answer first, then the ten seconds it rests on, then the hardest hours. */
function More({ days, limits }) {
  if (!days) return <Bone className="mt-3 h-32" />
  const hard = (days.hard ?? []).filter((h) => h.live), { answer, why, hour } = moreRooms(hard, limits)
  const facts = hour && [['Live rooms', hour.live], ['People in them', hour.people], ['Of one processor core', percent(hour.load)], ['99 of 100 steps late by less than', ms(hour.late99)], ['Longest delay', ms(hour.longest)], ['Pictures a second', hour.rate], ['Memory', `${Math.round(hour.memory / 1048576)} MB`]]
  return (
    <>
      <p className="mt-3 text-xl font-semibold text-ink-1">{answer}</p>
      <p className="mt-1 text-sm text-ink-2">{why}</p>
      {hour && (
        <>
          <p className="mt-4 text-sm text-ink-1">The hardest ten seconds, {when(hour.hour)}</p>
          <dl className="mt-1 text-sm">{facts.map(([k, v]) => <div key={k} className="flex min-h-[30px] items-center justify-between gap-4"><dt className="text-ink-2">{k}</dt><dd className="whitespace-nowrap tabular-nums text-ink-1">{v}</dd></div>)}</dl>
        </>
      )}
      {hard.length > 1 && (
        <details className="group mt-2">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded-lg text-sm text-ink-1 [&::-webkit-details-marker]:hidden"><DownOutlined aria-hidden className="text-xs text-ink-2 transition-transform group-open:rotate-180 motion-reduce:transition-none" />The busiest hours</summary>
          <ul className="divide-y divide-line text-xs tabular-nums text-ink-2">
            {[...hard].sort((a, b) => b.load - a.load).slice(0, 8).map((h) => <li key={h.hour} className="flex min-h-[36px] flex-wrap items-center justify-between gap-x-4"><time dateTime={h.hour} className="text-ink-1">{when(h.hour)}</time><span>{count(h.live, 'room', 'rooms')}, {percent(h.load)}, {ms(h.late99)}, {h.rate} pictures</span></li>)}
          </ul>
        </details>
      )}
    </>
  )
}

/** One match. Opened, it shows the places, the points and how the table was set. */
function Match({ m }) {
  const players = [...(m.players ?? [])].sort((a, b) => a.place - b.place || b.score - a.score), points = players.some((p) => p.score), rules = optionsLine(m.options)
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-[56px] cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 rounded-lg py-2 [&::-webkit-details-marker]:hidden">
          <DownOutlined aria-hidden className="text-xs text-ink-2 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          <span className="min-w-[180px] flex-1">
            <span className="block text-sm text-ink-1"><b className="font-semibold">{nameOf(m.game)}</b> {players.map(called).join(', ')}</span>
            <span className="block text-xs text-ink-2">{won(m)}{m.note ? `. ${m.note}` : ''}</span>
          </span>
          <span className="text-right text-xs tabular-nums text-ink-2"><time dateTime={new Date(m.startedAt).toISOString()}>{when(m.startedAt)}</time><br />{long(m.seconds)}</span>
        </summary>
        <div className="pb-4 pl-7 text-sm">
          <ol className="max-w-[420px]" aria-label="Places">
            {players.map((p) => <li key={p.seat} className="flex min-h-[32px] items-center gap-4"><span className="w-14 text-ink-2">{place(p.place)}</span><span className="min-w-0 flex-1 truncate text-ink-1">{called(p)}</span>{points && <span className="tabular-nums text-ink-1">{p.score}</span>}</li>)}
          </ol>
          <p className="mt-1 text-xs text-ink-2">{m.isOpen ? 'An open table' : 'Only with the link'}{rules && `, ${rules}`}</p>
        </div>
      </details>
    </li>
  )
}

export default function RoomsTab() {
  const [now, setNow] = useState(null), [err, setErr] = useState(''), [span, setSpan] = useState(30), [days, setDays] = useState(null)
  const [game, setGame] = useState(''), [date, setDate] = useState(''), [query, setQuery] = useState(''), typed = useDebouncedValue(query.trim(), 300), short = !!typed && bare(typed).length < 2, q = short ? '' : typed, [name, setName] = useState(''), [turn, setTurn] = useState(0)

  const loadNow = useCallback(async () => { const { data, error } = await adminRooms(); setErr(error ?? ''); if (data) setNow({ rooms: [], ...data }) }, [])
  useEffect(() => { loadNow(); const t = setInterval(() => { if (!document.hidden) loadNow() }, 5000); return () => clearInterval(t) }, [loadNow])
  useEffect(() => { let on = true; adminRoomDays({ from: day(span - 1), to: day(0) }).then(({ data }) => { if (on && data) setDays(data) }); return () => { on = false } }, [span, turn])

  const feed = useAutoLoad({
    key: `${game}|${date}|${q}|${turn}`,
    load: async ({ count: offset }) => {
      const { data, error } = await adminRoomMatches({ ...(game && { game }), ...(date && { day: date }), ...(q && { q }), offset })
      return error ? { error } : { items: data.matches, done: !data.more }
    },
  })
  const end = (r) => Modal.confirm({
    title: `End this room of ${nameOf(r.game)}?`, content: r.people ? `This sends ${count(r.people, 'person', 'people')} back to the lobby. A match that runs is not counted.` : 'Nobody is there at the moment.', okText: 'End it', okButtonProps: { danger: true }, cancelText: 'Keep it', focusable: { autoFocusButton: 'cancel' }, centered: true,
    onOk: async () => { const { error } = await adminRoomEnd(r.id); if (error) notice.error(error); else { notice.success('The room is closed'); loadNow() } },
  })
  const remove = () => Modal.confirm({
    title: `Remove the name "${name.trim()}"?`, content: 'In every match so far and in the rooms that run now it becomes "Player". This can\'t be undone.', okText: 'Remove', okButtonProps: { danger: true }, cancelText: 'Keep it', focusable: { autoFocusButton: 'cancel' }, centered: true,
    onOk: async () => { const { data, error } = await adminRoomName(name.trim()); if (error) notice.error(error); else { notice.success(`Removed ${count(data.removed ?? 0, 'time', 'times')}`); setName(''); setTurn((n) => n + 1); loadNow() } },
  })
  const all = days?.days ?? [], matches = all.reduce((n, d) => n + d.matches, 0), byGame = Object.entries(all.reduce((o, d) => ({ ...o, [d.game]: (o[d.game] ?? 0) + d.matches }), {})).sort((a, b) => b[1] - a[1])

  return (
    <div className="space-y-4">
      <div className={`${BOX} flex flex-wrap items-center justify-between gap-3 p-4`}>
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink-1"><TeamOutlined aria-hidden />Rooms</h2>
          <p className="mt-1 text-sm text-ink-2">
            {!now ? 'Asking the server.' : now.on === false ? 'The rooms are switched off.' : `${count(now.connections ?? 0, 'browser', 'browsers')} connected, ${count(now.rooms.length, 'room', 'rooms')} open.${!now.tick ? '' : now.tick.late99 == null ? ' No live match has run since the server started.' : now.tick.late99 < 0.1 ? ' 99 of 100 steps are on time.' : ` 99 of 100 steps are less than ${now.tick.late99.toFixed(1)} ms late.`}`}
          </p>
          {now?.addresses === false && <p className="mt-1 text-sm text-ink-2">Addresses unknown: nginx sends no X-Real-IP for /api/, so all visitors share the limits of one address.</p>}
        </div>
        <Button className="!min-h-[44px]" icon={<ReloadOutlined aria-hidden />} onClick={() => { loadNow(); setTurn((n) => n + 1) }}>Refresh</Button>
      </div>
      {err && <p role="alert" className={RED}>{err}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <section aria-label="Rooms now" className={`${BOX} p-4`}><h3 className="text-sm font-semibold text-ink-1">Now</h3><Now now={now} onEnd={end} /></section>
          <section aria-label="May more live rooms run at once?" className={`${BOX} p-4`}><h3 className="text-sm font-semibold text-ink-1">May more live rooms run at once?</h3><p className="mt-1 text-sm text-ink-2">From the last {Math.min(span, 31)} days.</p><More days={days} limits={now?.limits} /></section>
        </div>
        <section aria-label="When people play" className={`${BOX} space-y-4 p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold text-ink-1">When people play</h3><CategoryRail label="Days" value={span} onChange={setSpan} options={SPANS} small marks={false} /></div>
          {!days ? <Bone className="h-32" /> : matches ? (
            <>
              <Hours hours={days.hours} />
              <p className="text-sm text-ink-2">{count(matches, 'match', 'matches')}: {byGame.map(([g, n]) => `${nameOf(g)} ${n.toLocaleString()}`).join(', ')}.</p>
            </>
          ) : <p className="py-10 text-center text-sm text-ink-2">No match in these days.</p>}
        </section>
      </div>

      <section aria-label="Matches" className={`${BOX} p-4`}>
        <h3 className="text-sm font-semibold text-ink-1">Matches</h3>
        <p className="mt-1 text-sm text-ink-2">After 90 days the names of the players are taken out.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[180px_170px_minmax(0,1fr)]">
          <Select size="large" value={game} onChange={setGame} aria-label="Game" options={[{ value: '', label: 'All games' }, ...Object.entries(GAMES).map(([value, g]) => ({ value, label: g.name }))]} />
          <Input size="large" type="date" value={date} max={day(0)} onChange={(e) => setDate(e.target.value)} aria-label="Day" />
          <Input size="large" allowClear prefix={<SearchOutlined aria-hidden />} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="A player's name" aria-label="A player's name" aria-describedby="rooms-short" />
        </div>
        <p id="rooms-short" role="status" className={short ? 'mt-2 text-sm text-ink-1' : 'sr-only'}>{short && 'Two letters of a name at least. Until then every match is listed.'}</p>
        <AutoLoad feed={feed} as="ul" className="mt-2 divide-y divide-line" unit={['match', 'matches']} skeleton={<li className="py-3"><Bone className="h-10" /></li>} empty={<p className="py-10 text-center text-sm text-ink-2">{game || date || q ? 'No match like that.' : 'Nobody has played a match yet.'}</p>}>
          {feed.items.map((m) => <Match key={m.id} m={m} />)}
        </AutoLoad>
      </section>

      <section aria-label="Remove a name" className={`${BOX} p-4`}>
        <h3 className="text-sm font-semibold text-ink-1">Remove a name</h3>
        <p className="mt-1 text-sm text-ink-2">For names nobody should have to read. The matches stay, the name becomes "Player".</p>
        <div className="mt-3 flex max-w-[440px] gap-2">
          <Input size="large" value={name} onChange={(e) => setName(e.target.value)} placeholder="The name" aria-label="The name to remove" maxLength={40} />
          <Button variant="danger" className="!min-h-[44px]" disabled={!name.trim()} icon={<UserDeleteOutlined aria-hidden />} onClick={remove}>Remove</Button>
        </div>
      </section>
    </div>
  )
}
