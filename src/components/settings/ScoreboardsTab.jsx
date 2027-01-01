// Settings → Scoreboards tab: what stands on the boards of the games.
//
//   • Above: how many scores there are, how many of this week, and in how many games.
//   • Left:  every game with a score, with a search. The games nobody is on stand below it.
//   • Right: the newest scores of all games, of one game, or one of its lists from the top.
//            A score that is opened says more, and can be taken away after a question.
//            On a narrow window it lies over the games.
//
// Nobody is named here: a player is a figure and a number.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Select } from 'antd'
import { DownOutlined, ReloadOutlined } from '@ant-design/icons'
import { adminScoreboardLines, adminScoreboardRemove, adminScoreboards } from '../../api/ai'
import useMedia from '../../hooks/useMedia'
import { notice } from '../../lib/notice'
import { plain } from '../../lib/plainError'
import { BOARDS, clockOf, columnOf, nameOf, sayValue } from '../arcade/scoreboard/boards'
import Portrait from '../arcade/scoreboard/Portrait'
import MediaPoster from '../redesign/media/MediaPoster'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Bone, Button } from '../ui'
import Beside from './house/Beside'
import { Figures, Find, Meter, When } from './house/parts'
import { byLevel, byTitle, count, gameOf, number, whereOf } from './house/say'
import { NoAnswer, Nothing, Stale } from './house/States'
import Table, { Pairs } from './house/Table'
import useAnswer from './house/useAnswer'
import useChosen from './house/useChosen'
import './house/house.css'
import './scores.css'

const ALL = 'all', NEWEST = 'newest'
const valueOf = (game, v) => (BOARDS[game] ? sayValue(BOARDS[game], v) : number(v))
const keyOf = (l) => `${l.difficulty}|${l.level}`
const who = (line) => `${nameOf(line.figure)} ${line.number}`.trim()
const inFront = (el) => el.closest('dialog') ?? document.body

/** The scores of one choice, fifty at a time. `turn` goes up when everything is asked again. */
function useLines(of, turn) {
  const [got, setGot] = useState({ of: null, lines: [], more: false, error: null, status: 0 }), [busy, setBusy] = useState(true), asked = useRef(0)
  const { game, difficulty, level } = of, key = [game, difficulty, level].join('|')
  const load = useCallback(async (offset = 0) => {
    const mine = ++asked.current
    setBusy(true)
    const { data, error, status } = await adminScoreboardLines({ game, difficulty, level, offset })
    if (mine !== asked.current) return // something else was chosen meanwhile
    setBusy(false)
    setGot((old) => {
      const mineToo = old.of === key
      if (error) return { of: key, lines: mineToo ? old.lines : [], more: mineToo && old.more, error, status }
      return { of: key, lines: offset && mineToo ? [...old.lines, ...data.lines] : data.lines, more: data.more, error: null, status: 200 }
    })
  }, [game, difficulty, level, key])
  useEffect(() => { load(); return () => { asked.current += 1 } }, [load, turn])
  const drop = useCallback((id) => setGot((old) => ({ ...old, lines: old.lines.filter((l) => l.id !== id) })), [])
  return { ...got, busy, old: got.of !== key, more: got.more ? () => load(got.lines.length) : null, again: () => load(), drop }
}

const Player = ({ line, place }) => <span className="sc-who">{place && <i aria-hidden className="hs-place">{place}</i>}<Portrait id={line.figure} size={34} /><span>{who(line)}</span></span>
const AT = { key: 'updatedAt', name: 'When', num: true, cell: (l) => <When at={l.updatedAt} /> }

function Scores({ game, lists, turn, onChange }) {
  const [list, setList] = useState(NEWEST), chosen = lists.find((l) => keyOf(l) === list) ?? null
  const of = useMemo(() => (!game ? {} : chosen ? { game, difficulty: chosen.difficulty, level: chosen.level } : { game }), [game, chosen?.difficulty, chosen?.level]) // eslint-disable-line react-hooks/exhaustive-deps
  const page = useLines(of, turn), { title, kind, media, near } = game ? gameOf(game) : {}

  const columns = useMemo(() => [
    { key: 'who', name: 'Player', cell: (l) => <Player line={l} place={chosen && page.lines.indexOf(l) + 1} /> },
    !chosen && { key: 'where', name: game ? 'List' : 'Game', cell: (l) => (game ? whereOf(l) || 'All' : <>{gameOf(l.game).title}<small>{whereOf(l)}</small></>) },
    { key: 'best', name: chosen && BOARDS[game] ? columnOf(BOARDS[game]) : 'Result', num: true, side: true, cell: (l) => valueOf(l.game, l.best) },
    AT,
  ].filter(Boolean), [game, chosen, page.lines])

  const remove = (line) => {
    const over = document.querySelector('.hs-over[open]') // the card on a narrow window: it has an Escape of its own
    Modal.confirm({
      ...(over && { getContainer: over, keyboard: false }),
      title: `Remove ${who(line)} from ${gameOf(line.game).title}?`,
      content: `${whereOf(line) || 'All'}, best ${valueOf(line.game, line.best)}. This player's place this week and of all time in this list is gone, and it can't be brought back.`,
      okText: 'Remove', okButtonProps: { danger: true, className: '!min-h-[44px]' }, cancelText: 'Keep it', cancelButtonProps: { className: '!min-h-[44px]' }, focusable: { autoFocusButton: 'cancel' }, centered: true,
      onOk: async () => {
        const { error, status } = await adminScoreboardRemove(line.id)
        if (error && status !== 404) { notice.error(error); return }
        notice.success(`${who(line)} is off the list`)
        page.drop(line.id)
        onChange()
      },
    })
  }
  const more = (l) => (
    <div className="sc-more">
      <Pairs of={[
        ['List', whereOf(l)], ['Best', valueOf(l.game, l.best)], ['It took', l.bestSeconds && l.kind !== 'time' ? clockOf(l.bestSeconds * 1000) : ''],
        ['Reached', l.bestAt && <When at={l.bestAt} />], ['Best of this week', l.week && l.weekBest != null ? valueOf(l.game, l.weekBest) : ''],
      ]} />
      <Button variant="danger" className="!min-h-[44px]" onClick={() => remove(l)}>Remove {who(l)}</Button>
    </div>
  )

  const options = [{ key: NEWEST, label: 'Newest' }, ...lists.map((l) => ({ key: keyOf(l), label: whereOf(l) || 'All' }))]
  const lines = page.old ? [] : page.lines
  return (
    <div className="hs-card sc-card">
      {game ? (
        <header className="hs-stage">
          <MediaPoster slug={media} alt={`A picture of ${title}`} play={false} className="hs-picture" frame={near && { poster: near }} fallback={<span />} />
          <div><h3>{title}</h3><p>{kind}</p></div>
        </header>
      ) : <header><h3>Newest scores</h3><p className="hs-note">Of all games. Choose a game to see its lists.</p></header>}
      {game && lists.length > 0 && (
        <div className="sc-lists">
          {options.length < 6 ? <CategoryRail label="Which scores" value={list} onChange={setList} options={options} small marks={false} />
            : <Select size="large" aria-label="Which scores" value={list} onChange={setList} options={options.map((o) => ({ value: o.key, label: o.label }))} getPopupContainer={inFront} />}
          <p>{chosen ? `${count(chosen.lines, 'score', 'scores')}, ${number(chosen.thisWeek)} this week. The best one comes first.` : 'The newest one comes first.'}</p>
        </div>
      )}
      {page.old || (page.busy && !page.lines.length) ? <div className="sc-wait" aria-busy><Bone className="h-10" /><Bone className="h-10" /><Bone className="h-10" /><Bone className="h-10" /></div>
        : page.error && !lines.length ? <NoAnswer status={page.status} what="The scores" onAgain={page.again} />
          : <Table key={`${game}${list}`} label={game ? `Scores of ${title}` : 'Newest scores'} columns={columns} rows={lines} open={more} busy={page.busy} empty={<p className="hs-none hs-center">Nobody has put a score here yet.</p>} />}
      {page.error && lines.length > 0 && <p role="alert" className="hs-stale">{plain(page.error)}</p>}
      {page.more && !page.old && <Button block className="!min-h-[48px] mt-4" loading={page.busy} onClick={page.more}>Show more</Button>}
    </div>
  )
}

export default function ScoreboardsTab() {
  const wide = useMedia('(min-width: 1024px)'), [chosen, choose, back] = useChosen('board', wide)
  const { data: all, error, status, busy, again } = useAnswer('boards', adminScoreboards), [query, setQuery] = useState(''), [turn, setTurn] = useState(0)
  const games = useMemo(() => {
    const lists = new Map()
    for (const l of all?.lists ?? []) lists.set(l.game, [...(lists.get(l.game) ?? []), l])
    return (all?.games ?? []).map((id) => { const own = (lists.get(id) ?? []).sort(byLevel); return { id, title: gameOf(id).title, lists: own, lines: own.reduce((n, l) => n + l.lines, 0), week: own.reduce((n, l) => n + l.thisWeek, 0) } })
      .sort((a, b) => b.lines - a.lines || byTitle(a, b))
  }, [all])
  const refresh = () => { again(); setTurn((n) => n + 1) }
  if (error && !all) return <div className="hs"><section className="hs-panel"><NoAnswer status={status} what="The scoreboards" onAgain={refresh} /></section></div>

  const q = query.trim().toLowerCase(), found = games.filter((g) => g.title.toLowerCase().includes(q)), played = found.filter((g) => g.lines), idle = found.filter((g) => !g.lines)
  const total = games.reduce((n, g) => n + g.lines, 0), week = games.reduce((n, g) => n + g.week, 0), on = games.filter((g) => g.lines).length, most = games[0]?.lines || 1
  const id = chosen ?? (wide ? ALL : null), game = id && id !== ALL ? id : null
  return (
    <div className="hs sc">
      <section aria-label="Scoreboards" className="hs-panel hs-lead">
        <div className="hs-top"><h2 className="text-h3 text-ink-1">Scoreboards</h2><Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={busy && !!all} icon={<ReloadOutlined />} onClick={refresh} /></div>
        {all ? <Figures of={[{ name: 'Scores', value: number(total) }, { name: 'New or better this week', value: number(week) }, { name: 'Games with a score', value: number(on), unit: `of ${number(games.length)}`, part: on / (games.length || 1) }]} /> : <Bone className="h-24" />}
        <p className="hs-note">Scores come from the players' browsers and could be made up.</p>
        {all && <Stale error={error} />}
      </section>
      {all && !total ? <section className="hs-panel"><Nothing head="Nobody has put a score on a board yet">{count(games.length, 'game has', 'games have')} one.</Nothing></section> : (
        <div className="hs-two">
          <section aria-label="Games" className="hs-panel hs-side">
            <div className="hs-tools"><Find label="Find a game" value={query} onChange={setQuery} /></div>
            <div className="hs-scroll" data-lenis-prevent={wide || undefined}>
              {!all ? <Bone className="h-64" /> : (
                <ul>
                  {!q && <li><Button variant="bare" aria-pressed={id === ALL} className="hs-row" onClick={() => choose(ALL)}><span className="hs-who"><b>All games</b><span>The newest scores</span></span></Button></li>}
                  {played.map((g) => (
                    <li key={g.id}>
                      <Button variant="bare" aria-pressed={g.id === id} className="hs-row sc-game" onClick={() => choose(g.id)}>
                        <span className="hs-who"><b>{g.title}</b><span>{count(g.lists.length, 'list', 'lists')}, {number(g.week)} this week</span></span>
                        <span className="hs-fact"><b>{number(g.lines)}</b><span>{g.lines === 1 ? 'score' : 'scores'}</span></span>
                        <Meter part={g.lines / most} />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {idle.length > 0 && (
                <details key={q} open={!!q && !played.length}>
                  <summary className="hs-rest"><DownOutlined aria-hidden className="hs-turn" />{count(idle.length, 'game', 'games')} nobody is on yet</summary>
                  <p className="sc-idle">{idle.map((g) => g.title).join(', ')}.</p>
                </details>
              )}
              {all && !found.length && <p className="hs-none hs-center">No game of that name has a board.</p>}
            </div>
          </section>
          <Beside wide={wide} open={!!chosen} onBack={back} back="All games" label="Scores">
            {id && <Scores key={id} game={game} lists={games.find((g) => g.id === game)?.lists ?? []} turn={turn} onChange={again} />}
          </Beside>
        </div>
      )}
    </div>
  )
}
