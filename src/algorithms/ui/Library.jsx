// The problems of all topics as one set that somebody puts together: several topics and
// levels at once, a technique, solved or not, in an order to learn by, on pages. It is
// the third view of the hub, and what a search finds stands in it too.
//
// Everything that is chosen stands in the address (set/select.js), so that Back from a
// problem leads to the same page of the same set.
import { memo, useMemo, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Select } from 'antd'
import { Shuffle } from 'lucide-react'
import { Button } from '../../components/ui'
import useMedia from '../../hooks/useMedia'
import { BY_LEVEL, TOTAL } from 'virtual:algorithms/counts'
import { pathOf } from '../entry.js'
import { surprise } from '../find/surprise.js'
import useWork from '../mine/useWork.js'
import { langSaid, many, whenSaid } from '../mine/words.js'
import { LEVELS, sectionsOf } from '../sections.js'
import { calledAs, findProblems, homeOf } from './hub/find.js'
import FilterDrawer from './set/FilterDrawer'
import Levels from './set/Levels'
import List from './set/List'
import TopicPick from './set/TopicPick'
import { arranged, fitting, isFiltered, LANGS, lastOf, ORDERS, put, read, STATES, topicIn } from './set/select.js'
import { useProblems } from './useProblems.js'
import './library.css'
import './topic/topic.css'
import './set/set.css'

// What there is at all, until the names have come. Where topics share problems the sums say too much, then nothing is said.
const SUMS = LEVELS.map((_, i) => Object.values(BY_LEVEL).reduce((n, of) => n + of[i], 0)), TOTALS = SUMS.reduce((a, b) => a + b, 0) === TOTAL ? SUMS : null
const NONE = { levels: [], topics: [], technique: '', state: 'all', lang: '' }
const optionsOf = (list) => list.map(({ id, name }) => ({ value: id, label: name }))

/** others: how many topics and lessons the same search has found. */
export default memo(function Library({ query = '', others = 0, onClear }) {
  const { list, error, again } = useProblems(true, !!query), work = useWork(), go = useNavigate()
  const wide = useMedia('(min-width: 1024px)')
  const [params, setParams] = useSearchParams(), f = useMemo(() => read(params), [params])
  const change = (what) => setParams(() => { const now = put(new URLSearchParams(window.location.search), what); if (!now.get('q')) now.set('view', 'problems'); return now }, { replace: true, preventScrollReset: true })

  // What loses its star stays in the list as long as the list is on show: it can be pressed again.
  const kept = useRef({}), at = `${f.state} ${query}`
  if (kept.current.at !== at) kept.current = { at, stars: {} }
  Object.assign(kept.current.stars, work.stars)
  const mine = useMemo(() => ({ ...work, stars: { ...kept.current.stars } }), [work, at])
  const old = work.phase === 'old'

  const { hits, near } = useMemo(() => (!list ? { hits: [], near: false } : query ? findProblems(list, query) : { hits: list, near: false }), [list, query])
  const rows = useMemo(() => fitting(hits, f, mine), [hits, f, mine])
  const ofLevels = useMemo(() => (list ? fitting(hits, f, mine, 'levels') : null), [list, hits, f, mine])
  const ofTopics = useMemo(() => { const n = {}; for (const p of fitting(hits, f, mine, 'topics')) for (const id of sectionsOf(p)) n[id] = (n[id] ?? 0) + 1; return n }, [hits, f, mine])
  const tags = useMemo(() => {
    const n = new Map()
    for (const p of fitting(hits, f, mine, 'technique')) for (const t of p.tags) n.set(t, (n.get(t) ?? 0) + 1)
    if (f.technique && !n.has(f.technique)) n.set(f.technique, 0)
    return [{ value: '', label: 'Any technique' }, ...[...n].sort((a, b) => b[1] - a[1]).map(([t, c]) => ({ value: t, label: `${t[0].toUpperCase()}${t.slice(1)} (${c})` }))]
  }, [hits, f, mine])
  const groups = useMemo(() => (query ? (rows.length ? [{ key: 'hits', rows }] : []) : arranged(rows, f, work)), [query, rows, f, work])

  if (error) return <div className="alg-none"><p>The list could not be loaded. Check the connection and try again.</p><Button className="!min-h-[48px]" onClick={again}>Try again</Button></div>
  if (query && list && !hits.length) return others ? null : <div className="alg-none"><p className="text-h3 font-semibold">Nothing here is called “{query}”.</p><Button className="!min-h-[48px]" onClick={onClear}>Show all topics</Button></div>

  const filtered = isFiltered(f), clear = () => change(NONE), done = rows.reduce((n, p) => n + !!work.solved[p.slug], 0)
  const chosen = f.topics.length + (f.technique !== '') + (f.state !== 'all') + (f.lang !== '')
  const states = old ? STATES.filter((s) => ['all', 'new', 'solved'].includes(s.id)) : STATES
  const select = (label, value, options, set, more) => <Select size="large" aria-label={label} value={value} onChange={set} options={options} popupMatchSelectWidth={false} listHeight={320} getPopupContainer={(el) => el.closest('dialog') ?? document.body} {...more} />
  const filters = (
    <div className="as-selects">
      {!query && select('Order', f.order, optionsOf(old ? ORDERS.filter((o) => !['stars', 'last'].includes(o.id)) : ORDERS), (order) => change({ order }))}
      {select('Solved, tried or starred', f.state, optionsOf(states), (state) => change({ state }))}
      {select('Technique', f.technique, tags, (technique) => change({ technique }), { showSearch: true, optionFilterProp: 'label' })}
      {!old && select('Solved in a language', f.lang, [{ value: '', label: 'Any language' }, ...LANGS.map((id) => ({ value: id, label: `Solved in ${langSaid(id)}` }))], (lang) => change({ lang }))}
    </div>
  )
  const pick = <TopicPick value={f.topics} counts={ofTopics} onChange={(topics) => change({ topics })} />
  const chance = <Button className="as-chance !min-h-[44px]" icon={<Shuffle size={17} aria-hidden />} disabled={!rows.length} title="Opens one of these by chance, one you have not solved if there is one" onClick={() => go(pathOf(surprise(rows, work.solved).slug))}>Surprise me</Button>
  const side = wide && !query
  // Under the name of a topic the part is enough.
  const noteOf = (p) => (!query && f.order === 'last' && lastOf(p.slug, work) ? `${homeOf(p)} · ${whenSaid(lastOf(p.slug, work))}` : !query && f.order === 'topic' && topicIn(p, f) === p.section && p.part ? p.part.title : [query && calledAs(p, query), homeOf(p)].filter(Boolean).join(' · '))
  return (
    <section id="problems" className="alg-page as-set tp-hub-problems" data-side={side || undefined} aria-label="Problems">
      {query && <h2>Problems{list && <span>{hits.length.toLocaleString('en-US')}</span>}</h2>}
      {near && <p className="as-near">Nothing has all of these words. These come close.</p>}
      {side && <div className="as-beside">{pick}</div>}
      <div className="as-main">
        <Levels rows={ofLevels} totals={query ? null : TOTALS} solved={work.solved} value={f.levels} onChange={(levels) => change({ levels })} />
        <div className="as-bar">{side ? filters : <FilterDrawer chosen={chosen} total={rows.length} onClear={() => change({ ...NONE, levels: f.levels })}>{filters}{pick}</FilterDrawer>}{chance}</div>
        {!list ? <div className="as-wait" data-page-boot aria-label="Loading the problems" />
          : rows.length ? (
            <List key={query} groups={groups} page={f.page} onPage={(page) => change({ page })} solved={work.solved} noteOf={noteOf}
              head={<p className="as-total"><b>{many(rows.length, 'problem')}</b>{done > 0 && <span>{done.toLocaleString('en-US')} solved</span>}{filtered && <Button variant="bare" onClick={clear}>Show all</Button>}</p>} />
          ) : <div className="alg-none"><p>{f.state === 'starred' && !Object.keys(mine.stars).length ? 'You have not starred a problem yet. The star stands beside every problem.' : f.lang && !filteredElse(f) ? `You have not solved one in ${langSaid(f.lang)} yet.` : 'No problem fits all of this.'}</p><Button className="!min-h-[48px]" onClick={clear}>Show all problems</Button></div>}
      </div>
    </section>
  )
})
const filteredElse = (f) => isFiltered({ ...f, lang: '' })
