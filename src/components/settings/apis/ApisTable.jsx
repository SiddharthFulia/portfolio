// All endpoints, section by section. A section opens to its endpoints, an endpoint to its details.
// The figures change every few seconds: every row gets its own, and only what is new is drawn again.
import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Input } from 'antd'
import { DesktopOutlined, DownOutlined, GlobalOutlined, LockOutlined, SearchOutlined, TeamOutlined, WarningOutlined } from '@ant-design/icons'
import { Button } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'
import CountRoll from '../../redesign/ui/CountRoll'
import ApiDetailPane, { Shown } from './ApiDetailPane'
import Sparkline from './charts/Sparkline'
import { Hits, Page } from './Words'
import { FEW, SPANS, WHO, byUse, count, endpoints, few, find, number, wait } from './guide'

const ICON = { everyone: GlobalOutlined, player: TeamOutlined, vault: LockOutlined, worker: DesktopOutlined }

const Row = memo(function Row({ row, words, span, calls, errors, avg, series, shown }) {
  const [open, setOpen] = useState(false), id = useId()
  // One lookup of many was found: then the list of them is what was looked for.
  const inside = !!words && row.parts.length > 1, on = open || inside, Who = ICON[row.who]
  return (
    <li className="ag-row" data-open={on || undefined}>
      <div className="ag-row-head">
        <div className="ag-say">
          <Button variant="bare" className="ag-cover" aria-expanded={on} aria-controls={id} onClick={() => setOpen(!on)}><Hits text={row.what || row.address} words={words} /></Button>
          <p className="ag-address"><b>{row.method}</b> <code><Hits text={row.address} words={words} /></code></p>
          <p className="ag-meta">
            <span title={WHO[row.who].title}><Who aria-hidden /> {WHO[row.who].one}</span>
            {few(row.pages, words).map((page) => <Page key={page} page={page} words={words} />)}
            {row.pages.length > FEW && <span>and {row.pages.length - FEW} more</span>}
            {row.told && !row.pages.length && row.who !== 'worker' && !/no page calls/i.test(row.what) && <span>No page calls it</span>}
            {row.parts.length === 1 && row.parts[0].limit && <span>{row.parts[0].limit}</span>}
          </p>
        </div>
        {shown && (calls === 0 || series.length > 0) && <Sparkline series={series} />}
        {shown && (
          <p className="ag-much" data-none={!calls || undefined}>
            {calls ? <><b>{number(calls)}</b> <span>{calls === 1 ? 'call' : 'calls'}{avg != null && `, ${wait(avg)}`}</span></> : <span>no calls</span>}
            {errors > 0 && <span className="ag-errors"><WarningOutlined aria-hidden /> {count(errors, 'error', 'errors')}</span>}
          </p>
        )}
        <DownOutlined aria-hidden className="ag-turn" />
      </div>
      <div id={id} hidden={!on}>{on && <ApiDetailPane row={row} words={words} />}</div>
    </li>
  )
}, (a, b) => a.row === b.row && a.words === b.words && a.span === b.span && a.shown === b.shown && a.calls === b.calls && a.errors === b.errors && a.avg === b.avg && a.series.join() === b.series.join())

export function Section({ section, open, onToggle, words, all, shown, span }) {
  const id = useId(), f = shown?.ofSection(section), n = endpoints(section.rows), counted = !!shown
  // In the order of the moment it was opened: a row that moves while somebody reads it is worse than one that stands too low. What was searched for keeps the order of the search.
  const { used, rest } = useMemo(() => byUse(section.rows, words ? null : shown), [section, span, open, counted, words]) // eslint-disable-line react-hooks/exhaustive-deps
  const drawn = (row) => { const r = shown?.of(row); return <Row key={row.key} row={row} words={words} span={span} shown={counted} calls={r?.calls ?? 0} errors={r?.errors ?? 0} avg={r?.avg ?? null} series={r?.series ?? []} /> }
  return (
    <li className="ag-section" id={`endpoints-${section.id}`} data-open={open || undefined}>
      <h3>
        <Button variant="bare" className="ag-head" data-head aria-expanded={open} aria-controls={id} onClick={() => onToggle(section.id)}>
          <span className="ag-title"><Hits text={section.title} words={words} /><small>{n < all ? `${n} of ${all}` : all}</small></span>
          {section.about && <span className="ag-about">{section.about}</span>}
          {f && <Sparkline series={f.series} />}
          {f && (
            <span className="ag-much" data-none={!f.calls || undefined}>
              {f.calls ? <><b><CountRoll value={f.calls} /></b> <span>{f.calls === 1 ? 'call' : 'calls'}</span></> : <span>no calls</span>}
              {f.errors > 0 && <span className="ag-errors"><WarningOutlined aria-hidden /> {count(f.errors, 'error', 'errors')}</span>}
            </span>
          )}
          <DownOutlined aria-hidden className="ag-turn" />
        </Button>
      </h3>
      <div id={id} hidden={!open} role="region" aria-label={section.title}>
        {open && (
          <ul className="ag-rows">
            {used.length > 0 && rest.length > 0 && <li className="ag-group">Used {SPANS[span].over}, the most first</li>}
            {used.map(drawn)}
            {used.length > 0 && rest.length > 0 && <li className="ag-group">All the others</li>}
            {rest.map(drawn)}
          </ul>
        )}
      </div>
    </li>
  )
}

export default function ApisTable({ guide, shown, span, wanted }) {
  const [typed, setTyped] = useState(''), words = useDeferredValue(typed.trim()), [who, setWho] = useState('all')
  const [open, setOpen] = useState(() => new Set()), listed = useRef(null)
  const searching = words.length > 0
  const found = useMemo(() => find(guide.sections, words, who), [guide, words, who]), n = found.reduce((sum, s) => sum + endpoints(s.rows), 0)
  const sizes = useMemo(() => new Map(guide.sections.map((s) => [s.id, endpoints(s.rows)])), [guide])
  // What is found by words stands open; by hand each can still be closed and opened.
  useEffect(() => { setOpen(searching ? new Set(find(guide.sections, words, who).map((s) => s.id)) : new Set()) }, [guide, words, who, searching])
  // Asked for from above: this section, open, in sight.
  useEffect(() => {
    if (!wanted) return
    setTyped(''); setWho('all')
    const timer = setTimeout(() => {
      setOpen((was) => new Set(was).add(wanted.id))
      requestAnimationFrame(() => {
        const el = document.getElementById(`endpoints-${wanted.id}`), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        el?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })
        el?.querySelector('[data-head]')?.focus({ preventScroll: true })
      })
    }, 60)
    return () => clearTimeout(timer)
  }, [wanted])

  const toggle = (id) => setOpen((was) => { const next = new Set(was); if (!next.delete(id)) next.add(id); return next })
  const kinds = useMemo(() => {
    const rows = find(guide.sections, words, 'all').flatMap((s) => s.rows), every = guide.sections.flatMap((s) => s.rows), of = (list, key) => endpoints(list.filter((r) => key === 'all' || r.who === key))
    return ['all', ...Object.keys(WHO).filter((k) => of(every, k))].map((key) => ({ key, label: key === 'all' ? 'All' : WHO[key].many, whole: key === 'all', count: of(rows, key), total: of(every, key), title: WHO[key]?.title }))
  }, [guide, words])
  const steps = (e) => {
    if (!('head' in e.target.dataset) || !/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)) return
    const heads = [...listed.current.querySelectorAll('[data-head]')], i = heads.indexOf(e.target)
    e.preventDefault()
    heads[e.key === 'Home' ? 0 : e.key === 'End' ? heads.length - 1 : Math.min(heads.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus()
  }
  return (
    <section className="ag-panel ag-all" aria-label="All endpoints">
      <header className="ag-top">
        <div className="ag-words">
          <h2 className="text-panel font-semibold">All {guide.count} endpoints</h2>
          <p>{shown ? `In ${count(guide.sections.length, 'section', 'sections')}, with their calls ${SPANS[span].over}.` : `In ${count(guide.sections.length, 'section', 'sections')}.`}{guide.older && ' This server is older: it doesn\'t say yet which page uses what.'}</p>
        </div>
      </header>
      <div className="ag-tools">
        <Input size="large" allowClear className="ag-find" prefix={<SearchOutlined aria-hidden />} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="An address, a word or a page" aria-label="Find an endpoint by address, word or page" />
        <CategoryRail small marks={false} label="Who may call it" unit={['endpoint', 'endpoints']} value={who} onChange={setWho} options={kinds} />
      </div>
      <p className="sr-only" role="status">{searching || who !== 'all' ? `${count(n, 'endpoint', 'endpoints')} in ${count(found.length, 'section', 'sections')}` : ''}</p>
      {found.length ? (
        <Shown.Provider value={shown}>
          <ul ref={listed} className="ag-sections" onKeyDown={steps}>
            {found.map((s) => <Section key={s.id} section={s} open={open.has(s.id)} onToggle={toggle} words={words} all={sizes.get(s.id)} shown={shown} span={span} />)}
          </ul>
        </Shown.Provider>
      ) : <div className="ag-none"><p>Nothing here is called that.</p><Button className="!min-h-[44px]" onClick={() => { setTyped(''); setWho('all') }}>Show all again</Button></div>}
    </section>
  )
}
