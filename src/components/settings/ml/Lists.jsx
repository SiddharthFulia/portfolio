// Runs, tables, models and people: search, filter, choose and delete, one or many.
//
//   • Left:  the list. The box in front of a line chooses it for deleting, the line itself opens it.
//            Arrow keys walk, Space chooses, Delete asks.
//   • Right: the one that is open, with all the owner may see of it. On a narrow window it lies over the list.
//
// Names, sizes, times and whose it is. What is in a table, its columns and what was learned has no route.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Input, Select } from 'antd'
import { CheckOutlined, CloseOutlined, DeleteOutlined, MinusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import { mlList, mlThese } from '../../../api/mlOwner'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'
import { time, when } from '../../../ml/ui/flow/fmt.js'
import CategoryRail from '../../redesign/ui/CategoryRail'
import { AutoLoad, Bone, Button, useAutoLoad } from '../../ui'
import Beside from '../house/Beside'
import Face from '../house/Face'
import { NoAnswer, Nothing } from '../house/States'
import useChosen from '../house/useChosen'
import { askDelete, askStop } from './ask'
import { count, goesOn, KIND, MODEL_OPTIONS, nameOf, number, ON, PLACE, size, STATE, titleOf, wayOf } from './say'

const MOST = 200, EVERY = 4000 // so many at once, and so often the runs that go on are looked at again
const KINDS = Object.entries(KIND).map(([key, { tab }]) => ({ key, label: tab }))
const ORDERS = {
  runs: { new: 'Newest first', old: 'Oldest first', big: 'Largest first', long: 'Longest first' },
  datasets: { new: 'Newest first', old: 'Oldest first', big: 'Largest first' },
  models: { new: 'Newest first', old: 'Oldest first', big: 'Largest first' },
  people: { big: 'Most room first', many: 'Most runs first' },
}
const FILTERS = {
  runs: ['status', 'where', 'model'], datasets: [], models: ['model'], people: ['who'],
}
const CHOICES = {
  status: { label: 'State', options: [['', 'Any state'], ...Object.entries(STATE).filter(([k]) => k !== 'gone')] },
  where: { label: 'Place', options: [['', 'Any place'], ...Object.entries(PLACE)] },
  model: { label: 'Model', options: [['', 'Any model']], more: MODEL_OPTIONS },
  who: { label: 'Who', options: [['', 'Everybody'], ['account', 'With an account'], ['guest', 'Guests']] },
}
/** With the one that is chosen, also when it is a model the site no longer has. */
const optionsOf = (f, chosen) => { const all = [...CHOICES[f].options.map(([value, label]) => ({ value, label })), ...(CHOICES[f].more ?? [])]; return all.some((o) => o.value === chosen) ? all : [...all, { value: chosen, label: titleOf(chosen) }] }
/** In a box of its own: antd puts a line for screen readers beside a Select that has the focus, and as a cell of the grid that would move the whole list. */
const Pick = ({ label, ...rest }) => <div><Select size="large" aria-label={label} popupMatchSelectWidth={false} {...rest} /></div>
export const EMPTY = { kind: 'runs', q: '', order: 'new', status: '', where: '', model: '', who: '', person: null }
const NOBODY = new Set()
const idOf = (x) => x.no ?? x.id

/* ── One line ── */

const SUB = {
  runs: (x) => [x.person.name, x.name && titleOf(x.model)],
  datasets: (x) => [x.person.name, `${count(x.rows, 'row')}, ${count(x.columns, 'column')}`],
  models: (x) => [x.person.name, x.name && titleOf(x.model)],
  people: (x) => [x.id, [x.runs && count(x.runs, 'run'), x.datasets && count(x.datasets, 'table'), x.models && count(x.models, 'model')].filter(Boolean).join(', ') || 'nothing any more'],
}
const SIDE = {
  runs: (x) => [x.gone ? STATE.gone : x.status === 'running' ? wayOf(x).words || STATE.running : STATE[x.status], when(x.finishedAt ?? x.createdAt)],
  datasets: (x) => [size(x.bytes), when(x.createdAt)],
  models: (x) => [size(x.bytes), when(x.createdAt)],
  people: (x) => [size(x.bytes), x.lastAt ? when(x.lastAt) : ''],
}
const Row = memo(function Row({ x, kind, on, ticked, stop, onOpen, onTick }) {
  const name = nameOf(kind, x), [side, under] = SIDE[kind](x), tab = stop ? 0 : -1
  return (
    <div role="row" className="mlo-row" aria-selected={ticked} data-gone={x.gone || undefined}>
      <span role="gridcell">
        <Button variant="bare" role="checkbox" className="mlo-tick" aria-checked={ticked} aria-label={`Choose ${name}${x.person ? `, of ${x.person.name}` : ''}`} tabIndex={tab} disabled={x.gone} onClick={() => onTick(x)}><i aria-hidden>{ticked && <CheckOutlined />}</i></Button>
      </span>
      <span role="gridcell">
        <Button variant="bare" className="hs-row" aria-pressed={on} tabIndex={tab} onClick={() => onOpen(idOf(x))}>
          {kind === 'people' && <Face figure={x.figure} name={x.kind === 'guest' ? x.name.slice(6) : x.name} size={36} />}
          <span className="hs-who"><b>{name}</b><span>{SUB[kind](x).filter(Boolean).join(', ')}</span></span>
          <span className="hs-fact" data-state={kind === 'runs' ? x.status : undefined}><b>{side}</b><span>{under}</span></span>
        </Button>
      </span>
    </div>
  )
})
/** Tab reaches the list once; inside it the arrows walk, up and down and between the box and the line. */
function walk(e, onDelete) {
  const rows = [...e.currentTarget.querySelectorAll('[role=row]')], row = rows.findIndex((r) => r.contains(document.activeElement))
  if (row < 0) return
  const cell = (r) => rows[r].querySelectorAll('button'), at = [...cell(row)].indexOf(document.activeElement)
  if (e.key === 'Delete') { e.preventDefault(); onDelete(row); return }
  const to = { ArrowDown: [row + 1, at], ArrowUp: [row - 1, at], Home: [0, at], End: [rows.length - 1, at], ArrowLeft: [row, 0], ArrowRight: [row, 1] }[e.key]
  if (!to) return
  e.preventDefault()
  const there = cell(Math.min(rows.length - 1, Math.max(0, to[0])))
  ;(there[to[1]].disabled ? there[1] : there[to[1]]).focus()
}

/* ── The one that is open ── */

const FACTS = {
  runs: (x) => [
    ['Model', titleOf(x.model)], ['Place', PLACE[x.where]], ['Data', x.rows ? `${count(x.rows, 'row')}, ${count(x.columns, 'column')}` : { file: 'a file in pieces', none: 'needs none' }[x.kind] ?? 'not known yet'],
    ['Ordered', when(x.createdAt)], x.startedAt && ['Begun', when(x.startedAt)], x.finishedAt && ['Ended', when(x.finishedAt)],
    x.memory > 0 && ['Memory at most', size(x.memory)], x.temperature != null && ['Card at most', `${Math.round(x.temperature)} °C`], ['Trained model', x.modelBytes == null ? 'none' : size(x.modelBytes)],
  ],
  datasets: (x) => [['Rows', number(x.rows)], ['Columns', number(x.columns)], ['Runs trained on it', number(x.runs)], ['Their models', number(x.models)], ['Saved', when(x.createdAt)], x.updatedAt !== x.createdAt && ['Changed', when(x.updatedAt)], x.endsAt && ['Kept until', new Date(x.endsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })]],
  models: (x) => [['Model', titleOf(x.model)], ['Trained', when(x.createdAt)]],
  people: (x) => [['Tables', number(x.datasets)], x.lastAt && ['Last something new', when(x.lastAt)]],
}
const TRIO = {
  runs: (x) => [['State', x.gone ? STATE.gone : STATE[x.status]], ['At work', x.ms ? time(x.ms) : 'not yet'], ['Room', size(x.bytes)]],
  datasets: (x) => [['Room', size(x.bytes)], [x.rows === 1 ? 'Row' : 'Rows', number(x.rows)], [x.runs === 1 ? 'Run on it' : 'Runs on it', number(x.runs)]],
  models: (x) => [['Room', size(x.bytes)], ['Trained', when(x.createdAt)]],
  people: (x) => [['Room', size(x.bytes)], [x.runs === 1 ? 'Run' : 'Runs', number(x.runs)], [x.models === 1 ? 'Model' : 'Models', number(x.models)]],
}
function Card({ x, kind, failed, filtered, onShow, onDelete, onStop, onGone }) {
  const way = kind === 'runs' && x.status === 'running' ? wayOf(x) : null, name = nameOf(kind, x)
  const sub = { runs: () => `${x.name ? `${titleOf(x.model)}, ` : ''}${ON[x.where]}`, datasets: () => 'Saved table', models: () => `${x.name ? `${titleOf(x.model)}, ` : ''}trained model`, people: () => (x.kind === 'guest' ? 'Without an account' : x.id ? `Account ${x.id}` : 'Account') }[kind]()
  return (
    <div className="hs-card mlo-card">
      <header className="hs-card-head">
        {kind === 'people' && <Face figure={x.figure} name={x.kind === 'guest' ? x.name.slice(6) : x.name} size={72} />}
        <div className="min-w-0"><h3>{name}</h3><p>{sub}</p></div>
      </header>
      <dl className="hs-trio">{TRIO[kind](x).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="hs-words">{v}</dd></div>)}</dl>
      {kind === 'people' && x.mostBytes > 0 && <p className="hs-note">{size(x.bytes)} of the {size(x.mostBytes)} {x.kind === 'guest' ? 'a guest' : 'an account'} may keep.<i className="hs-meter" aria-hidden>{x.bytes > 0 && <i style={{ width: `${Math.min(100, (x.bytes / x.mostBytes) * 100)}%` }} />}</i></p>}
      {way?.words && <p className="hs-note">{way.words}</p>}
      {x.error && <p className="hs-note mlo-error">{x.error}</p>}
      <dl className="mlo-list">{FACTS[kind](x).filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {x.person && (
        <div className="mlo-person">
          <Face figure={x.person.figure} name={x.person.kind === 'guest' ? x.person.name.slice(6) : x.person.name} size={40} />
          <span className="hs-who"><b>{x.person.name}</b><span>{x.person.kind === 'guest' ? 'Without an account' : x.person.id ?? 'Account'}</span></span>
          {!filtered && <Button className="!min-h-[44px]" onClick={() => onShow({ person: x.person })}>Show all of theirs</Button>}
        </div>
      )}
      {kind === 'people' && <div className="mlo-acts">{['runs', 'datasets', 'models'].filter((k) => x[k] > 0).map((k) => <Button key={k} className="!min-h-[44px]" onClick={() => onShow({ kind: k, person: x })}>Show {x[k] === 1 ? `the ${KIND[k].one}` : `the ${number(x[k])} ${KIND[k].many}`}</Button>)}</div>}
      <div className="hs-last mlo-acts">
        {x.gone ? <Button className="!min-h-[44px]" onClick={onGone}>Take it off the list</Button> : (
          <>
            {kind === 'runs' && goesOn(x) && <Button className="!min-h-[44px]" onClick={() => onStop(x)}>Stop this run</Button>}
            <Button variant="danger" className="!min-h-[44px]" onClick={() => onDelete([x])}>{kind === 'people' ? 'Delete everything of this person' : `Delete this ${KIND[kind].one}`}</Button>
          </>
        )}
        {failed && <p role="alert" className="hs-stale">{failed}</p>}
      </div>
    </div>
  )
}

/** What can be done with those that are chosen. On a phone it stays at the lower edge, and the round button back to the top, which looks for room only on a scroll, leaves it the corner. */
function Picked({ children }) {
  useEffect(() => { const look = () => window.dispatchEvent(new Event('scroll')); look(); return look }, [])
  return <div className="mlo-picked" data-own-corner role="group" aria-label="Those that are chosen">{children}</div>
}

/* ── All of it ── */

/** view: what is listed (EMPTY). onView(change) changes it, onChanged() after something was deleted. */
export default function Lists({ view, onView, onChanged, wide, seen, box }) {
  const { kind, order, person } = view, q = useDebouncedValue(view.q.trim(), 250), [chosen, choose, back] = useChosen('ml', wide)
  const [turn, setTurn] = useState(0), [ticks, setTicks] = useState({ key: '', ids: NOBODY }), [failed, setFailed] = useState('')
  const own = Object.fromEntries([...FILTERS[kind], ...(kind === 'people' ? [] : ['person'])].map((f) => [f, f === 'person' ? person?.no : view[f]]).filter(([, v]) => v))
  const ask = { q, order, ...own }, key = JSON.stringify([kind, ask, turn])
  const after = useRef(null), status = useRef(0)
  const feed = useAutoLoad({
    key, id: idOf,
    load: async ({ count: here, signal }) => {
      // With two filters the server looks through its lines in parts, and a part may have nothing in it.
      for (let next = here ? after.current : undefined, until = Date.now() + 25_000; ;) {
        const got = await mlList(kind, { ...ask, after: next })
        if (got.error) { status.current = got.status; return { error: got.status === 429 ? '429' : got.error } }
        if (signal.aborted) return { items: [] }
        after.current = next = got.data.next
        if (got.data.items.length || !next || Date.now() > until) return { items: got.data.items, total: got.data.total ?? (!here && !next ? got.data.items.length : null), done: !next }
      }
    },
  })
  const { items } = feed, picked = ticks.key === key ? ticks.ids : NOBODY, chosenOnes = items.filter((x) => picked.has(idOf(x)))
  const before = feed.old && feed.key ? JSON.parse(feed.key)[0] : kind // until the new ones are here, those of the list before stay, as what they are

  // Runs that go on are looked at again, as long as somebody sees them. Lines stay where they are.
  const going = useMemo(() => (kind === 'runs' && !feed.old ? items.filter((x) => goesOn(x) && !x.gone).slice(0, 100).map(idOf) : []), [kind, items, feed.old]), change = feed.change
  const asks = going.join()
  useEffect(() => {
    if (!asks || !seen) return undefined
    let on = true
    const t = setInterval(async () => {
      if (document.hidden) return
      const ids = asks.split(','), { data } = await mlThese('runs', ids)
      if (!on || !data) return
      const now = new Map(data.items.map((x) => [x.id, x]))
      for (const id of ids) change(id, now.get(id) ?? { gone: true })
    }, EVERY)
    return () => { on = false; clearInterval(t) }
  }, [asks, seen, change])

  const tick = (x) => { const ids = new Set(picked); if (!ids.delete(idOf(x)) && ids.size < MOST) ids.add(idOf(x)); setTicks({ key, ids }) }
  const usable = items.filter((x) => !x.gone).slice(0, MOST), every = picked.size > 0 && picked.size >= usable.length
  const all = () => setTicks({ key, ids: picked.size ? NOBODY : new Set(usable.map(idOf)) })
  const set = (more) => { setFailed(''); onView(more) }
  const openId = chosen?.startsWith(`${kind}:`) ? chosen.slice(kind.length + 1) : null
  const first = wide && !feed.old ? items[0] : null, open = items.find((x) => idOf(x) === openId && !feed.old) ?? (wide ? first : null)
  // Somebody came from the part above for one run: it may be further down in the list of its person.
  const { next } = feed, missing = Boolean(openId && person && !feed.old && feed.status === 'idle' && open?.id !== openId)
  useEffect(() => { if (missing) next() }, [missing, items.length, next])
  const choosing = (id) => { setFailed(''); choose(`${kind}:${id}`) }

  const gone = (ids) => { feed.remove(ids); setTicks({ key, ids: NOBODY }); if (openId && ids.includes(openId)) back(); onChanged() }
  const remove = (list) => { setFailed(''); askDelete(kind, list, ({ ids, error }) => { if (error) setFailed(error); else gone(ids) }) }
  const stop = (run) => { setFailed(''); askStop(run, ({ run: now, error }) => { if (error) setFailed(error); else change(run.id, now) }) }
  const show = (more) => { if (openId) back(); set({ ...EMPTY, kind, ...more, order: 'new' }) }

  const filtered = q || Object.keys(own).length > 0, { one, many } = KIND[kind]
  const trouble = feed.status === 'error' && !items.length && !feed.old
  return (
    <div className="hs-two" ref={box}>
      <section aria-label="Lists" className="hs-panel hs-side">
        <div className="hs-tools">
          <CategoryRail label="What is listed" value={kind} onChange={(k) => set({ kind: k, order: ORDERS[k][order] ? order : Object.keys(ORDERS[k])[0] })} options={KINDS} small marks={false} bare />
          <Input allowClear size="large" className="hs-find" prefix={<SearchOutlined aria-hidden />} placeholder={kind === 'people' ? 'Name, ID or number' : 'Name begins with'} aria-label={`Find ${many} by the beginning of ${kind === 'people' ? 'a name or an ID' : 'their name'}`} value={view.q} maxLength={80} onChange={(e) => set({ q: e.target.value })} />
          <div className="mlo-filters">
            {FILTERS[kind].map((f) => <Pick key={f} label={CHOICES[f].label} value={view[f]} onChange={(v) => set({ [f]: v ?? '' })} showSearch={f === 'model' ? { optionFilterProp: 'label' } : undefined} options={optionsOf(f, view[f])} />)}
            <Pick label="Order" value={q ? 'name' : ORDERS[kind][order] ? order : Object.keys(ORDERS[kind])[0]} disabled={!!q} onChange={(v) => set({ order: v })} options={q ? [{ value: 'name', label: 'By name' }] : Object.entries(ORDERS[kind]).map(([value, label]) => ({ value, label }))} />
          </div>
          {person && kind !== 'people' && <p className="mlo-only"><span>Only of <b>{person.name}</b></span><Button variant="subtle" className="hs-icon" aria-label={`Show those of everybody, not only of ${person.name}`} title="Show everybody" icon={<CloseOutlined />} onClick={() => set({ person: null })} /></p>}
        </div>
        <div className="mlo-head">
          <Button variant="bare" role="checkbox" className="mlo-tick" aria-checked={every ? true : picked.size ? 'mixed' : false} aria-label={picked.size ? 'Choose none' : `Choose all ${number(usable.length)} that are shown`} disabled={!usable.length || feed.old} onClick={all}><i aria-hidden>{picked.size > 0 && (every ? <CheckOutlined /> : <MinusOutlined />)}</i></Button>
          <p>{picked.size ? `${number(picked.size)} chosen${picked.size >= MOST ? ', as many as go at once' : ''}` : feed.old || !items.length ? '' : feed.total > items.length ? `${number(items.length)} of ${count(feed.total, one, many)}` : feed.status === 'done' ? count(items.length, one, many) : `The first ${number(items.length)}`}</p>
          <Button variant="subtle" className="hs-icon" aria-label="Load the list again" title="Load the list again" icon={<ReloadOutlined />} onClick={() => { setFailed(''); setTurn((n) => n + 1) }} />
        </div>
        <div className="hs-scroll" data-lenis-prevent={wide || undefined} data-old={feed.old || undefined}>
          {trouble ? status.current === 404 ? <div className="hs-state"><p className="hs-state-head">Nothing of this person is left</p><p>It was deleted, or the time of it was over.</p><Button size="large" className="!min-h-[44px]" onClick={() => set({ person: null })}>Show everybody</Button></div>
            : status.current === 503 ? <div role="alert" className="hs-state"><p className="hs-state-head">Not ready yet</p><p>{feed.error}</p><Button size="large" className="!min-h-[44px]" onClick={feed.next}>Try again</Button></div>
              : <NoAnswer status={status.current} what="The lists" onAgain={feed.next} />
            : (
              <AutoLoad feed={feed} role="grid" aria-label={KIND[kind].tab} onKeyDown={(e) => walk(e, (row) => { const x = items[row]; if (picked.size || !x?.gone) remove(picked.size ? chosenOnes : [x]) })} unit={[one, many]} skeleton={<Bone className="h-10" />}
                empty={filtered ? <div className="hs-state"><p className="hs-state-head">{q ? kind === 'people' ? `No name and no ID begins with "${q}"` : `No ${one} begins with "${q}"` : kind === 'people' ? 'Nobody like that' : `No ${one} like that`}</p><Button size="large" className="!min-h-[44px]" onClick={() => set({ ...EMPTY, kind, order: Object.keys(ORDERS[kind])[0] })}>Show all</Button></div> : <p className="hs-none hs-center">{kind === 'people' ? 'Nobody has anything here yet.' : `There are no ${many} yet.`}</p>}>
                {items.map((x, i) => <Row key={idOf(x)} x={x} kind={before} on={open === x && (wide || !!openId)} ticked={picked.has(idOf(x))} stop={open && items.includes(open) ? open === x : !i} onOpen={choosing} onTick={tick} />)}
              </AutoLoad>
            )}
        </div>
        {picked.size > 0 && (
          <Picked>
            <Button variant="danger" className="!min-h-[44px]" icon={<DeleteOutlined aria-hidden />} onClick={() => remove(chosenOnes)}>{kind === 'people' ? `Delete all of ${count(picked.size, one, many)}` : `Delete ${count(picked.size, one, many)}`}</Button>
            <Button variant="subtle" className="!min-h-[44px]" onClick={all}>Choose none</Button>
          </Picked>
        )}
        {failed && !(openId && !wide) && <p role="alert" className="hs-stale mlo-failed">{failed}</p>}
      </section>
      <Beside wide={wide} open={!!openId} onBack={back} back={`All ${many}`} label={`The ${one} that is open`}>
        {open ? <Card key={idOf(open)} x={open} kind={kind} filtered={person?.no === open.person?.no} failed={!wide ? failed : ''} onShow={show} onDelete={remove} onStop={stop} onGone={() => gone([idOf(open)])} />
          : feed.busy || feed.old || missing ? <div className="hs-card" aria-busy><Bone className="h-24" /><Bone className="mt-8 h-64" /></div>
            : wide ? <Nothing head="Nothing is open" /> : <Nothing head="It isn't here any more">It was deleted since the list was loaded.</Nothing>}
      </Beside>
    </div>
  )
}
