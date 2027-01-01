// The stage of a training run: the pictures, the phases, the sentence, the formula at work, and the bar that moves it all.
//
//   <Stage run={run} views={['plane', 'values', { id: 'bars:weights', title: 'Weights' }]} phases={page.phases} math={page.math} names={names} />
//     run    a list of frames, or a player (player.js; `Training` of src/ml/ui/run is one)
//     fill   as high as its parent, where it is wider than 620 pixels
//     auto   a list of frames begins to play by itself when it comes into view
//     beside what stands below the formula, for a run that leaves the place empty
//     room   from a width to the heights of the picture, the words and what stands below them: kept from the start, where all stands below each other
//
// React draws the words. The pictures get their data straight from the run, so that nothing is rendered while they move.
import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../components/ui'
import { still } from '../../components/redesign/motion'
import { Fold, Player } from './player.js'
import { placeOf, useRead } from './read.js'
import { Phases, restart, Say, toEnd, toggle, Transport } from './Transport.jsx'
import Tabs from './Tabs.jsx'
import { Head, Numbers, Screen, useLegend } from './View.jsx'
import { kindOf, NAMES } from './views'
import './stage.css'

const Formulas = lazy(() => import('./LiveFormula.jsx').then((m) => ({ default: m.Formulas })))
const NONE = {}, clamp = (v, a, b) => Math.min(b, Math.max(a, v))
class Quiet extends Component { state = { broken: false }; static getDerivedStateFromError() { return { broken: true } } render() { return this.state.broken ? null : this.props.children } }

// ── Keys: they go to the stage that fills most of the screen, and not while something else needs them. ──
const stages = new Set()
function busy(el, e) {
  if (!el || el === document.body) return false
  if (el.isContentEditable || /^(TEXTAREA|SELECT|INPUT)$/.test(el.tagName) || el.getAttribute('role') === 'textbox' || el.closest?.('[role="dialog"]')) return true
  if (e.key === ' ') return /^(BUTTON|SUMMARY|A)$/.test(el.tagName) && el.matches(':focus-visible')
  return /^(slider|radio|tab|option|menuitem)$/.test(el.getAttribute('role') ?? '') || (el.classList.contains('mls-table') && /^(Home|End|Arrow)/.test(e.key))
}
const seenOf = (el) => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0)) }
function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || busy(document.activeElement, e)) return
  const top = [...stages].map((s) => [s, seenOf(s.el)]).filter(([, px]) => px > 120).sort((a, b) => b[1] - a[1])[0]?.[0]
  if (!top?.run.count) return
  const { run } = top, act = { ' ': () => toggle(run), ArrowLeft: () => run.step(-1), ArrowRight: () => run.step(1), Home: () => run.seek(0), End: () => toEnd(run), r: () => restart(run), R: () => restart(run) }[e.key]
  if (!act) return
  e.preventDefault(); act()
}

/** A list of frames gets a player of its own, a player stays what it is. */
function useRun(given, auto) {
  const run = useMemo(() => (given && typeof given.subscribe === 'function' ? given : new Player(given ?? [])), [given])
  const mine = run !== given
  useEffect(() => { if (mine && auto && run.count > 1 && !still()) run.play(); return () => { if (mine) run.end() } }, [run, mine, auto])
  return run
}

/** Gives every picture its data when the run moves on: how long it glides follows the pace. `has`: the ids of those that have come, as they were until a new run sends something. */
function usePictures(run, parts) {
  const screens = useRef(new Map()).current, fold = useRef(new Fold()).current, [has, setHas] = useState(() => new Set())
  useLayoutEffect(() => {
    let at = -1, frames = null, count = 0, over = null
    const shown = new Map()
    const draw = () => {
      if (!run.count) return
      const to = placeOf(run), fresh = run.frames !== frames, over2 = `${run.state}`
      if (!fresh && to === at && count === run.count && over === over2) return
      const gap = 1000 / (run.pace || 4), flat = run.playing && gap < 420
      const ms = fresh && frames === null ? 0 : run.playing ? clamp(gap * 1.06, 16, 640) : Math.abs(to - at) < 2 ? 420 : 240
      const views = fold.at(run.frames, to), more = new Set()
      for (const { id } of parts) {
        const values = kindOf(id) === 'values', view = values ? (run.frames[to]?.values || run.frames[0]?.values ? { frames: run.frames, count: run.count, at: to } : undefined) : views[id]
        if (view) more.add(id)
        if (!view || (!values && shown.get(id) === view)) continue
        const screen = screens.get(id)
        if (!screen) continue
        shown.set(id, view); screen.show(view, ms, flat)
      }
      at = to; frames = run.frames; count = run.count; over = over2
      setHas((old) => (old.size === more.size && [...more].every((id) => old.has(id)) ? old : more))
    }
    draw()
    return run.subscribe(draw)
  }, [run, parts, screens, fold])
  const view = useCallback((id) => (!run.count ? undefined : kindOf(id) === 'values' ? { frames: run.frames, count: run.count, at: placeOf(run) } : fold.at(run.frames, placeOf(run))[id]), [run, fold])
  return { screens, has, view }
}

function NumbersNow({ run, id, view, def, names }) { useRead(run, (r) => [r.at, r.count], 500); return <Numbers def={def} view={view(id)} names={names} /> }

function Panel({ part, run, names, screens, view, high, area, tabs, hidden }) {
  const { id, title, ...options } = part, kind = kindOf(id)
  const [legend, see] = useLegend(names), [open, setOpen] = useState(false), [mode, setMode] = useState(null), [facts, setFacts] = useState({ modes: [] }), screen = useRef(null)
  const opts = useMemo(() => ({ ...options, mode, log: mode === 'log' }), [mode, part]) // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useCallback((el) => { screen.current = el; if (el) screens.set(id, el); else screens.delete(id) }, [screens, id])
  const onView = (v, def) => {
    see(v, def)
    const modes = def.modes?.(v, screen.current?.host?.pane) ?? [], said = v.title ?? ''
    setFacts((old) => (old.said === said && old.def === def && old.modes.length === modes.length ? old : { said, def, modes }))
  }
  useLayoutEffect(() => { const v = view(id); if (v) screen.current?.show(v, 0) }, [view, id])
  const name = title ?? (facts.said || names?.views?.[id] || NAMES[kind] || '')
  return (
    <section className="mls-panel" data-area={area} data-kind={kind} data-open={open || undefined} hidden={hidden} aria-label={name}>
      <Head title={name} lead={tabs} legend={legend} open={open} onOpen={() => setOpen(!open)}>
        {facts.modes.map((m) => <Button key={m.id} variant="subtle" className="mls-act" aria-pressed={mode === m.id} data-on={mode === m.id || undefined} onClick={() => setMode(mode === m.id ? null : m.id)} title={m.say}>{m.label}</Button>)}
      </Head>
      <div className="mls-plot">
        <Screen ref={ref} id={id} high={high} names={names} opts={opts} onView={onView} onPress={kind === 'values' ? (i) => { if (run.playing) run.pause(); run.seek(i) } : undefined} />
        {open && <NumbersNow run={run} id={id} view={view} def={screen.current?.def} names={names} />}
      </div>
    </section>
  )
}

// How high a picture beside the large one has to be at least, with its name, its legend and the names of its axes.
const LEAST = { values: 168, bars: 140, pictures: 180, tokens: 180, cells: 200, matrix: 200 }
export default function Stage({ run: given, views = ['plane', 'values'], phases, math, names = NONE, fill = false, auto = true, beside = null, room: roomOf, label = 'Training run', className = '' }) {
  const run = useRun(given, auto)
  const key = JSON.stringify(views), parts = useMemo(() => (typeof key === 'string' ? JSON.parse(key) : []).map((v) => (typeof v === 'string' ? { id: v } : v)).filter((v) => v?.id), [key])
  const { screens, has, view } = usePictures(run, parts)
  const any = useRead(run, (r) => r.count > 0), wait = !any && !has.size // before the first frame nobody knows which pictures there will be: their names keep their place and are not shown
  const error = useRead(run, (r) => (r.state === 'failed' ? r.error || 'The run stopped with an error.' : ''))
  // A part that the run has no picture for has no name either. One that comes later joins at its place: what was chosen stays, and until then the first one leads.
  const there = parts.filter((p) => has.has(p.id)), shown = there.length ? there : parts, [first, ...others] = shown
  const root = useRef(null), deck = useRef(null), words = useRef(null), [wide, setWide] = useState(null), [room, setRoom] = useState(0), [tab, setTab] = useState({})

  // The first step brings words, formulas and pictures, and it may come late: what is below them must not be pushed away then.
  const keep = useRef(null)
  keep.current = (el) => { const high = (el.dataset.layout === 'tall' && roomOf?.(el.clientWidth)) || []; ['main', 'words', 'deck'].forEach((name, i) => (high[i] ? el.style.setProperty(`--room-${name}`, `${high[i]}px`) : el.style.removeProperty(`--room-${name}`))) }
  useLayoutEffect(() => keep.current(root.current), [roomOf, wide])

  useLayoutEffect(() => {
    const el = root.current, me = { el, run }
    // Side by side on a telephone that lies, one under the other on a tablet that stands. A parent with a height of its own (fill) says
    // with --mls-tall: 1 that it lets the height go there.
    const look = () => {
      const stands = window.innerHeight >= 600 && (!fill || getComputedStyle(el).getPropertyValue('--mls-tall').trim() === '1')
      setWide(el.clientWidth >= (stands ? 780 : 620) ? 'wide' : 'tall')
      el.toggleAttribute('data-slim', el.clientWidth < 325); setRoom(deck.current?.clientHeight ?? 0)
      keep.current(el)
      const size = `${el.clientWidth} ${el.clientHeight}`
      if (size !== el.dataset.size) { el.dataset.size = size; el.removeAttribute('data-low') } // denser words stay so until the stage gets another size
      const box = words.current
      if (box.scrollHeight > box.clientHeight + 2 && el.dataset.layout === 'wide') el.setAttribute('data-low', '')
    }
    const see = new ResizeObserver(look), near = new IntersectionObserver((list) => run.setSeen?.(list.at(-1).isIntersecting && !document.hidden))
    const tabbed = () => run.setSeen?.(!document.hidden && seenOf(el) > 0)
    look(); see.observe(el); if (deck.current) see.observe(deck.current); for (const e of words.current.children) see.observe(e)
    const later = new MutationObserver((list) => { for (const m of list) for (const e of m.addedNodes) if (e.nodeType === 1) see.observe(e) }) // the formulas come when they are loaded
    later.observe(words.current, { childList: true }); near.observe(el)
    document.addEventListener('visibilitychange', tabbed)
    if (!stages.size) window.addEventListener('keydown', onKey)
    stages.add(me)
    return () => { see.disconnect(); later.disconnect(); near.disconnect(); document.removeEventListener('visibilitychange', tabbed); stages.delete(me); if (!stages.size) window.removeEventListener('keydown', onKey) }
  }, [run])

  // Beside the picture stands what has room there: one under the other, or else one at a time with tabs. What is too large for that
  // place goes to the large picture, which has tabs then.
  const side = wide === 'wide', needs = (p) => LEAST[kindOf(p.id)] ?? 240
  // On a telephone up to two stand below the words; more would be a long way to scroll, so they get tabs too.
  const deckOf = others.filter((p) => !side || needs(p) <= room), mainOf = [first, ...others.filter((p) => !deckOf.includes(p))].filter(Boolean)
  const stacked = side ? deckOf.reduce((n, p) => n + needs(p) + 12, -12) <= room : deckOf.length <= 2
  const nameOf = (p) => p.title ?? names?.views?.[p.id] ?? (kindOf(p.id) === 'values' ? null : view(p.id)?.title) ?? NAMES[kindOf(p.id)] ?? p.id
  // Each panel carries the tabs, so the focus goes along to the panel that comes.
  const choose = (area) => (id) => { setTab((t) => ({ ...t, [area]: id })); requestAnimationFrame(() => root.current?.querySelector(`.mls-panel[data-area=${area}]:not([hidden]) [role=tab][aria-selected=true]`)?.focus({ preventScroll: true })) }
  const panels = (area, list, all) => {
    const on = list.find((p) => p.id === tab[area]) ?? list[0]
    const tabs = !all && list.length > 1 ? <Tabs list={list.map((p) => ({ id: p.id, name: nameOf(p) }))} on={list.indexOf(on)} onChoose={choose(area)} /> : undefined
    return list.map((p) => <Panel key={p.id} part={p} run={run} names={names} screens={screens} view={view} high={side ? 'fill' : 'auto'} area={area} hidden={(!all && p !== on) || undefined} tabs={tabs} />)
  }

  return (
    <div ref={root} className={`mls ${className}`} data-layout={wide ?? 'tall'} data-fill={(fill && side) || undefined} data-wait={wait || undefined} role="group" aria-label={label}>
      <div className="mls-in">
        <div className="mls-main">{panels('main', mainOf, false)}</div>
        <div ref={words} className="mls-words">
          <Phases run={run} phases={phases} />
          {error ? <p className="mls-error" role="alert">{error}</p> : <Say run={run} />}
          {math?.length > 0 && <Quiet><Suspense fallback={null}><Formulas run={run} math={math} /></Suspense></Quiet>}
          {beside}
        </div>
        <div ref={deck} className="mls-deck">{panels('deck', deckOf, stacked)}</div>
        <Transport run={run} label={label} />
      </div>
    </div>
  )
}
