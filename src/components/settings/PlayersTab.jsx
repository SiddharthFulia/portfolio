// Settings → Players tab: who has an account.
//
//   • Above: how many, how many of them are new, and the days they joined on.
//   • Left:  the list, by the newest, who was here last, or who played longest; with a
//            search for the beginning of an ID or a name. The next ones come by scrolling.
//   • Right: one player with the games, the best results and what is saved. On a narrow
//            window it lies over the list.
//
// A player is asked for, chosen and deleted by the number of the account, `no`: an ID in an
// address would stand in the log of the web server.
import { memo, useMemo, useRef, useState } from 'react'
import { Input, Modal } from 'antd'
import { DownOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { adminPlayer, adminPlayerRemove, adminPlayers, adminPlayersSummary } from '../../api/ai'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import useMedia from '../../hooks/useMedia'
import { notice } from '../../lib/notice'
import { plain } from '../../lib/plainError'
import { clockOf } from '../arcade/scoreboard/boards'
import CategoryRail from '../redesign/ui/CategoryRail'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import Beside from './house/Beside'
import DayChart from './house/DayChart'
import Face from './house/Face'
import { ago, byLevel, byTitle, count, fullDay, gameOf, longDay, number, partOf, peak, sayBest, size, spent, spentParts, whereOf } from './house/say'
import { NoAnswer, Nothing, Stale } from './house/States'
import useAnswer from './house/useAnswer'
import useChosen from './house/useChosen'
import './house/house.css'

const ORDERS = [{ key: 'new', label: 'Newest' }, { key: 'seen', label: 'Last here' }, { key: 'time', label: 'Longest played' }]
const numberOf = (p) => p.no
const FACT = { new: (p) => ago(p.createdAt), seen: (p) => ago(p.seenAt), time: (p) => (p.seconds ? spent(p.seconds) : 'not yet') }

function Lead({ summary, onAgain }) {
  const { data, busy, error } = summary
  const days = data?.days ?? [], joined = days.reduce((n, d) => n + d.joined, 0), best = peak(days, 'joined')
  const { bytes = 0, ceiling = 0 } = data?.saves ?? {}
  return (
    <section aria-label="All players" className="hs-panel hs-lead">
      <div className="hs-top"><h2 className="text-h3 text-ink-1">Players</h2><Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={busy && !!data} icon={<ReloadOutlined />} onClick={onAgain} /></div>
      {!data ? <div className="hs-lead-in" aria-busy><Bone className="h-52" /><Bone className="h-52" /></div> : (
        <div className="hs-lead-in">
          <div>
            <p className="hs-hero">{number(data.accounts)}<span>{data.accounts === 1 ? 'account' : 'accounts'}</span></p>
            <dl className="hs-facts">
              <div><dt>New in 7 days</dt><dd>{number(data.new7)}</dd></div>
              <div><dt>Here in 7 days</dt><dd>{number(data.seen7)}</dd></div>
              <div>
                <dt>Saved progress</dt><dd>{size(bytes)}</dd>
                {ceiling > 0 && <dd className="hs-meter" title={`${size(bytes)} of ${size(ceiling)}`}><i style={{ width: `${Math.min(100, (bytes / ceiling) * 100)}%` }} /><span className="sr-only">of {size(ceiling)}</span></dd>}
              </div>
            </dl>
          </div>
          {joined ? (
            <DayChart days={days} field="joined" say={(n) => (n ? `${number(n)} joined` : 'Nobody joined')} label={`Who joined in the last ${days.length} days`} busy={busy}
              rest={{ value: `${number(joined)} joined`, words: `in ${days.length} days, ${best.day ? `${best.most < joined ? 'the most ' : joined > 1 ? 'all ' : ''}on ${longDay(best.day)}` : `at most ${number(best.most)} in one day`}` }} />
          ) : <Nothing head={`Nobody joined in the last ${days.length} days`} />}
        </div>
      )}
      {data && <Stale error={error} />}
    </section>
  )
}

const Row = memo(function Row({ player: p, sort, on, stop, onPick }) {
  return (
    <Button variant="bare" role="option" aria-selected={on} tabIndex={stop ? 0 : -1} className="hs-row" onClick={() => onPick(p.no)}>
      <Face figure={p.figure} name={p.name} />
      <span className="hs-who"><b>{p.name}</b><span>{p.id}</span></span>
      <span className="hs-fact"><b>{FACT[sort](p)}</b><span>{p.games ? count(p.games, 'game', 'games') : 'no game'}</span></span>
    </Button>
  )
})

/** Tab reaches the list once; inside it the arrows walk. */
function walk(e) {
  const rows = [...e.currentTarget.querySelectorAll('[role=option]')], now = rows.indexOf(document.activeElement)
  const to = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: rows.length - 1 }[e.key]
  if (now < 0 || to === undefined) return
  e.preventDefault()
  rows[Math.min(rows.length - 1, Math.max(0, to))].focus()
}

/** The results of one player by game, the most played first; in a game one line for each level and difficulty.
    `seconds` of a result is how long that best round took, not how long the game was played. */
function byGame(results) {
  const games = new Map()
  for (const r of [...results].sort(byLevel)) {
    if (!games.has(r.game)) games.set(r.game, { game: r.game, ...gameOf(r.game), lines: new Map() })
    const g = games.get(r.game), where = whereOf(r), line = g.lines.get(where) ?? { where, best: [], took: r.seconds, plays: 0, bestAt: '' }
    g.lines.set(where, { where, best: [...line.best, sayBest(r)], took: r.kind === 'time' || r.kind === 'streak' ? 0 : line.took, plays: Math.max(line.plays, r.plays), bestAt: r.bestAt > line.bestAt ? r.bestAt : line.bestAt })
  }
  return [...games.values()].map((g) => { const lines = [...g.lines.values()]; return { ...g, lines, plays: lines.reduce((n, l) => n + l.plays, 0), bestAt: lines.reduce((at, l) => (l.bestAt > at ? l.bestAt : at), '') } })
    .sort((a, b) => b.plays - a.plays || byTitle(a, b))
}

const SHOWN = 8 // games that stand there at once

function Game({ game: g }) {
  const [open, setOpen] = useState(false), took = (l) => (l.took ? `in ${clockOf(l.took * 1000)}` : '')
  const short = (l) => [l.where, `${l.best.join(', ')}${g.lines.length === 1 && l.took ? ` ${took(l)}` : ''}`].filter(Boolean).join(':\u00a0') // a number stays in one line with what it belongs to
  const head = (
    <>
      <span className="hs-who"><b>{g.title}{g.together && <i>with other people</i>}</b><span>{g.lines.length < 4 ? g.lines.map(short).join('; ') : `Best results on ${g.lines.length} levels`}</span></span>
      <span className="hs-fact"><b>{count(g.plays, 'round', 'rounds')}</b><span>best {ago(g.bestAt)}</span></span>
    </>
  )
  if (g.lines.length === 1) return <li className="hs-game">{head}</li>
  return (
    <li>
      <details onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="hs-game">{head}<DownOutlined aria-hidden className="hs-turn" /></summary>
        {open && <ul className="hs-lines">{g.lines.map((l) => <li key={l.where}><span>{l.where || 'All'}</span><b>{l.best.join(', ')}</b><span>{took(l)}</span></li>)}</ul>}
      </details>
    </li>
  )
}

function Games({ games }) {
  const first = games.length > SHOWN + 2 ? SHOWN : games.length, list = (some) => <ul className="hs-list">{some.map((g) => <Game key={g.game} game={g} />)}</ul>
  return (
    <>
      {list(games.slice(0, first))}
      {first < games.length && <details className="hs-more"><summary className="hs-rest"><DownOutlined aria-hidden className="hs-turn" />{games.length - first} more games</summary>{list(games.slice(first))}</details>}
    </>
  )
}

/** What is saved, by the game it belongs to: only how much and when, never what. */
function Saves({ saves }) {
  const parts = useMemo(() => {
    const by = new Map()
    for (const s of saves) {
      const title = partOf(s.key)
      const was = by.get(title) ?? { title, keys: 0, bytes: 0, at: '' }
      by.set(title, { title, keys: was.keys + 1, bytes: was.bytes + s.bytes, at: s.updatedAt > was.at ? s.updatedAt : was.at })
    }
    return [...by.values()].sort((a, b) => b.bytes - a.bytes)
  }, [saves])
  if (!saves.length) return <p className="hs-none">Nothing is saved for this player.</p>
  return (
    <details>
      <summary className="hs-game"><span className="hs-who"><b>{size(saves.reduce((n, s) => n + s.bytes, 0))}</b><span>{count(saves.length, 'entry', 'entries')} for {count(parts.length, 'part', 'parts')} of the site</span></span><DownOutlined aria-hidden className="hs-turn" /></summary>
      <ul className="hs-lines">{parts.map((p) => <li key={p.title}><span>{p.title}</span><b>{size(p.bytes)}</b><span>{ago(p.at)}</span></li>)}</ul>
    </details>
  )
}

function Player({ no, known, onGone, onRemoved }) {
  const { data, error, status, old, again } = useAnswer(no, () => adminPlayer(no))
  const p = old || !data ? known : { ...known, ...data.player }, there = !old && data
  const games = useMemo(() => byGame(there?.results ?? []), [there]), [failed, setFailed] = useState('')
  if (!old && error && !data) return status === 404 ? <div className="hs-state"><p className="hs-state-head">This account is gone</p><p>It was deleted since the list was loaded.</p><Button size="large" className="!min-h-[44px]" onClick={onGone}>Take it off the list</Button></div> : <NoAnswer status={status} what="The players" onAgain={again} />
  if (!p) return <div className="hs-card" aria-busy><Bone className="h-24" /><Bone className="mt-8 h-64" /></div>

  const [time, unit] = spentParts(p.seconds), sessions = p.sessions ?? 0
  const over = () => document.querySelector('.hs-over[open]') // the card on a narrow window: it has an Escape of its own
  const remove = () => Modal.confirm({
    ...(over() && { getContainer: over(), keyboard: false }),
    title: `Delete ${p.name} for good?`,
    content: `The account "${p.id}" goes, with its results${p.games ? ` in ${count(p.games, 'game', 'games')}` : ''} and everything that is saved. It can't be brought back, and ${p.name} isn't told.`,
    okText: `Delete ${p.name}`, okButtonProps: { danger: true, className: '!min-h-[44px]' }, cancelText: 'Keep the account', cancelButtonProps: { className: '!min-h-[44px]' }, focusable: { autoFocusButton: 'cancel' }, centered: true,
    onOk: async () => {
      const { error: why, status: s } = await adminPlayerRemove(no)
      setFailed(why && s !== 404 ? plain(why) : '')
      if (why && s !== 404) return
      notice.success(`${p.name} is deleted`)
      onRemoved(no)
    },
  })
  return (
    <div className="hs-card">
      <header className="hs-card-head">
        <Face figure={p.figure} name={p.name} size={84} />
        <div className="min-w-0"><h3>{p.name}</h3><p>{p.id}</p></div>
      </header>
      <dl className="hs-trio">
        <div><dt>Played</dt>{p.seconds ? <dd>{time}<span> {unit}</span></dd> : <dd className="hs-words">not yet</dd>}</div>
        <div><dt>{p.games === 1 ? 'Game' : 'Games'}</dt><dd>{number(p.games)}</dd></div>
        <div><dt>Here last</dt><dd className="hs-words">{ago(p.seenAt)}</dd></div>
      </dl>
      <p className="hs-note">Joined on {fullDay(p.createdAt)}.{there && (sessions ? ` Logged in on ${count(sessions, 'browser', 'browsers')}.` : ' Not logged in anywhere.')}</p>
      <h4>Games</h4>
      {!there ? <Bone className="h-56" /> : games.length ? <Games games={games} /> : <p className="hs-none">No result yet.</p>}
      <h4>Saved progress</h4>
      {!there ? <Bone className="h-14" /> : <Saves key={no} saves={there.saves ?? []} />}
      <div className="hs-last">
        <Button variant="danger" className="!min-h-[44px]" onClick={remove}>Delete this account</Button>
        {failed && <p role="alert" className="hs-stale">The server didn't confirm that. {failed}</p>}
      </div>
    </div>
  )
}

export default function PlayersTab() {
  const wide = useMedia('(min-width: 1024px)'), [chosen, choose, back] = useChosen('player', wide)
  const [sort, setSort] = useState('new'), [query, setQuery] = useState(''), q = useDebouncedValue(query.trim(), 250), [turn, setTurn] = useState(0)
  const summary = useAnswer('summary', adminPlayersSummary)
  const after = useRef(null) // where the next page begins, as the server said it
  const feed = useAutoLoad({
    key: `${sort}|${q}|${turn}`,
    id: numberOf,
    load: async ({ count: here, signal }) => {
      const { data, error, status } = await adminPlayers({ q, sort, after: here ? after.current : undefined })
      if (error) return { error: status === 429 ? '429' : error }
      if (!signal.aborted) after.current = data.next
      return { items: data.players, total: data.total ?? null, done: !data.next }
    },
  })
  const again = () => { summary.again(); setTurn((n) => n + 1) }

  if (summary.error && !summary.data) return <div className="hs"><section className="hs-panel"><NoAnswer status={summary.status} what="The players" onAgain={again} /></section></div>
  if (summary.data && !summary.data.accounts) return <div className="hs"><section className="hs-panel"><Nothing head="Nobody has an account yet">Whoever joins stands here from then on, with the games they play and their best results.</Nothing></section></div>

  // Beside a search stands somebody it has found, and not who was chosen before.
  const { items } = feed, known = items.some((p) => p.no === chosen), first = wide && !feed.old ? items[0]?.no : null
  const no = (wide && q && !feed.busy && !known ? first : chosen ?? first) ?? null, inList = items.some((p) => p.no === no)
  const gone = (which) => { feed.remove(which); summary.again(); if (chosen) back() }
  return (
    <div className="hs">
      <Lead summary={summary} onAgain={again} />
      <div className="hs-two">
        <section aria-label="List of players" className="hs-panel hs-side">
          <div className="hs-tools">
            <Input allowClear size="large" className="hs-find" prefix={<SearchOutlined aria-hidden />} placeholder="ID or name" aria-label="Find a player by the beginning of the ID or the name" value={query} onChange={(e) => setQuery(e.target.value)} />
            <CategoryRail label="Order" value={sort} onChange={setSort} options={ORDERS} small marks={false} />
          </div>
          <div className="hs-scroll" data-lenis-prevent={wide || undefined}>
            <AutoLoad feed={feed} role="listbox" aria-label="Players" onKeyDown={walk} unit={['player', 'players']} skeleton={<Bone className="h-10" />} empty={<p className="hs-none hs-center">{q ? `No ID and no name begins with "${q}".` : 'Nobody is on the list.'}</p>}>
              {items.map((p, i) => <Row key={p.no} player={p} sort={sort} on={p.no === no} stop={inList ? p.no === no : !i} onPick={choose} />)}
            </AutoLoad>
          </div>
        </section>
        <Beside wide={wide} open={!!chosen} onBack={back} back="All players" label="The chosen player">
          {no ? <Player key={no} no={no} known={items.find((p) => p.no === no)} onGone={() => gone(no)} onRemoved={gone} /> : wide && (feed.busy ? <div className="hs-card" aria-busy><Bone className="h-24" /><Bone className="mt-8 h-64" /></div> : <Nothing head="Nobody chosen" />)}
        </Beside>
      </div>
    </div>
  )
}
