// Settings → Games tab: how much the games are played and liked.
//
//   • Above: plays, time and likes in the last 7, 30 or 90 days. Each of the three is also
//            a choice: the days below it and the order of the games follow it.
//   • Left:  the games, the most played, longest played or most liked first.
//   • Right: one game with its own days. On a narrow window it lies over the list.
//
// Games at a table with other people are lines of their own, as the server counts them.
import { useMemo, useState } from 'react'
import { DownOutlined, ReloadOutlined } from '@ant-design/icons'
import { adminPlayCount, adminPlayCounts } from '../../api/ai'
import useMedia from '../../hooks/useMedia'
import CategoryRail from '../redesign/ui/CategoryRail'
import MediaPoster from '../redesign/media/MediaPoster'
import { Bone, Button, ButtonLink } from '../ui'
import Beside from './house/Beside'
import DayChart from './house/DayChart'
import { EVERY_GAME, byTitle, count, gameOf, longDay, number, peak, spent, spentParts } from './house/say'
import { NoAnswer, Nothing, Stale } from './house/States'
import useAnswer from './house/useAnswer'
import useChosen from './house/useChosen'
import './house/house.css'

const SPANS = [7, 30, 90].map((n) => ({ key: n, label: `${n} days` }))
const MEASURES = {
  plays: { name: 'Plays', order: 'Most played', parts: (n) => [number(n)], say: (n) => count(n, 'play', 'plays'), none: 'Nobody played' },
  seconds: { name: 'Time played', order: 'Longest played', parts: spentParts, say: (n) => `${spent(n)} played`, none: 'Nobody played', time: true },
  likes: { name: 'Likes', order: 'Most liked', parts: (n) => [number(n)], say: (n) => count(n, 'like', 'likes'), none: 'No new likes' },
}
const KEYS = Object.keys(MEASURES)
const inWindow = (of, key) => of?.[`${key}Window`] ?? 0
const place = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

/** The three numbers. Only one of them is reached with Tab, the arrows choose. */
function Measures({ of, by, onBy, small = false }) {
  const key = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = KEYS[(KEYS.indexOf(by) + step + KEYS.length) % KEYS.length]
    onBy(next)
    e.currentTarget.querySelector(`[data-key=${next}]`).focus()
  }
  return (
    <div role="radiogroup" aria-label="What is shown" className="hs-measures" data-small={small || undefined} onKeyDown={key}>
      {KEYS.map((k) => {
        const [large, unit] = MEASURES[k].parts(inWindow(of, k))
        return (
          <Button key={k} variant="bare" role="radio" aria-checked={k === by} tabIndex={k === by ? 0 : -1} data-key={k} onClick={() => onBy(k)}>
            <span className="hs-name">{MEASURES[k].name}</span>
            <b>{large}{unit && <span> {unit}</span>}</b>
            <span className="hs-ever">{MEASURES[k].parts(of?.[k] ?? 0).join(' ')} in all</span>
          </Button>
        )
      })}
    </div>
  )
}

function Days({ days, by, busy, label }) {
  const m = MEASURES[by], best = peak(days, by)
  if (!best.most) return <Nothing head={`${m.none} in these ${days.length} days`} />
  return <DayChart days={days} field={by} time={m.time} say={(n) => (n ? m.say(n) : m.none)} label={`${m.name} of ${label}, by day`} busy={busy} rest={{ value: m.say(best.most), words: `${best.day ? `on ${longDay(best.day)}` : 'in one day'}, the most in ${days.length} days` }} />
}

function Game({ id, of, by, onBy, span, ranks, onAgain }) {
  const g = gameOf(id), { data, error, status, busy, again } = useAnswer(`${id}|${span}`, () => adminPlayCount(id, span))
  const plays = inWindow(of, 'plays'), rank = ranks[by].get(id)
  return (
    <div className="hs-card">
      <header className="hs-stage">
        <MediaPoster slug={g.media} alt={`A picture of ${g.title}`} play={false} className="hs-picture" frame={g.near && { poster: g.near }} fallback={<span />} />
        <div><h3>{g.title}</h3><p>{g.kind}</p></div>
      </header>
      <Measures of={of} by={by} onBy={onBy} small />
      {error && !data ? <NoAnswer status={status} what="The days of this game" onAgain={() => { again(); onAgain() }} /> : !data ? <Bone className="mt-6 h-56" /> : <Days days={data.days} by={by} busy={busy} label={g.title} />}
      <p className="hs-note">
        {rank ? `${place(rank)} of ${ranks[by].size} games by ${MEASURES[by].name.toLowerCase()}. ` : ''}
        {plays ? `One play lasts ${spent(inWindow(of, 'seconds') / plays)} on average.` : ''}
      </p>
      {g.to && <div className="hs-last"><ButtonLink to={g.to} className="!min-h-[44px]">Open the game</ButtonLink></div>}
    </div>
  )
}

export default function GamesTab() {
  const wide = useMedia('(min-width: 1024px)'), [chosen, choose, back] = useChosen('game', wide)
  const [span, setSpan] = useState(30), [by, setBy] = useState('plays')
  const { data, error, status, busy, old, again } = useAnswer(span, () => adminPlayCounts(span))

  // Every game has its line, also one the server has no numbers for yet.
  const games = useMemo(() => {
    const told = new Map((data?.games ?? []).map((g) => [g.game, g]))
    return [...new Set([...EVERY_GAME, ...told.keys()])].map((id) => ({ id, ...gameOf(id), of: told.get(id) }))
  }, [data])
  const orders = useMemo(() => Object.fromEntries(KEYS.map((k) => [k, [...games].sort((a, b) => inWindow(b.of, k) - inWindow(a.of, k) || (b.of?.[k] ?? 0) - (a.of?.[k] ?? 0) || byTitle(a, b))])), [games])
  // Games with the same number share a place.
  const ranks = useMemo(() => Object.fromEntries(KEYS.map((k) => {
    const list = orders[k].filter((g) => inWindow(g.of, k)), at = new Map()
    list.forEach((g, i) => at.set(g.id, i && inWindow(list[i - 1].of, k) === inWindow(g.of, k) ? at.get(list[i - 1].id) : i + 1))
    return [k, at]
  })), [orders])

  if (error && !data) return <div className="hs"><section className="hs-panel"><NoAnswer status={status} what="The numbers of the games" onAgain={again} /></section></div>
  const totals = data?.totals
  if (data && !totals.plays && !totals.likes) return <div className="hs"><section className="hs-panel"><Nothing head="No game has been played yet">Plays, time and likes stand here as soon as the first ones are counted.</Nothing></section></div>

  const m = MEASURES[by], list = orders[by], on = list.filter((g) => inWindow(g.of, by)), off = list.filter((g) => !inWindow(g.of, by)), most = inWindow(on[0]?.of, by) || 1
  const id = chosen ?? (wide && data ? list[0]?.id : null) ?? null
  const row = (g, i) => {
    const n = inWindow(g.of, by), ever = g.of?.[by] ?? 0
    return (
      <li key={g.id}>
        <Button variant="bare" aria-pressed={g.id === id} className="hs-row hs-rank" onClick={() => choose(g.id)}>
          <span className="hs-place" aria-hidden>{i == null ? '' : ranks[by].get(g.id)}</span>
          <span className="hs-who"><b>{g.title}</b><span>{g.kind}</span></span>
          <span className="hs-fact"><b>{n ? m.parts(n).join(' ') : ever ? '0' : 'never'}</b>{!n && ever > 0 && <span>{m.parts(ever).join(' ')} in all</span>}</span>
          {n > 0 && <i aria-hidden className="hs-bar" style={{ '--part': n / most }} />}
        </Button>
      </li>
    )
  }
  return (
    <div className="hs">
      <section aria-label="All games" className="hs-panel hs-lead">
        <div className="hs-top">
          <h2 className="text-h3 text-ink-1">Games</h2>
          <CategoryRail label="The last days" value={span} onChange={setSpan} options={SPANS} small marks={false} />
          <Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={busy && !!data} icon={<ReloadOutlined />} onClick={again} />
        </div>
        {!data ? <div className="hs-lead-in" aria-busy><Bone className="h-60" /><Bone className="h-60" /></div> : (
          <div className="hs-lead-in" data-old={old || undefined}>
            <Measures of={totals} by={by} onBy={setBy} />
            <Days days={data.days} by={by} busy={busy} label="all games" />
          </div>
        )}
        {data && <Stale error={error} />}
      </section>
      {data && (
        <div className="hs-two">
          <section aria-label={m.order} className="hs-panel hs-side">
            <h3 className="hs-side-head">{m.order}</h3>
            <div className="hs-scroll" data-lenis-prevent={wide || undefined} data-old={old || undefined}>
              {on.length > 0 && <ol>{on.map(row)}</ol>}
              {off.length > 0 && (
                <details key={on.length ? 'some' : 'none'} open={!on.length}>
                  <summary className="hs-rest"><DownOutlined aria-hidden className="hs-turn" />{count(off.length, 'game', 'games')} {by === 'likes' ? 'without a new like' : 'not played'} in these days</summary>
                  <ul>{off.map((g) => row(g))}</ul>
                </details>
              )}
            </div>
          </section>
          <Beside wide={wide} open={!!chosen} onBack={back} back="All games" label="The chosen game">
            {id && <Game key={id} id={id} of={games.find((g) => g.id === id)?.of} by={by} onBy={setBy} span={span} ranks={ranks} onAgain={again} />}
          </Beside>
        </div>
      )}
    </div>
  )
}
