// /osint: one field that reads what somebody has in hand, a board with the 31
// lookups that light up when they can answer it, and their reports.
//
//   /osint                          the desk; /osint#finance shows one kind of lookup
//   /osint?view=live|directory      what happens right now, and 1,000 more sources
//   /osint?q=1.1.1.1                one clue, asked at every source that fits
//   /osint?tool=ipwho               one lookup with an example (the Workbench search leads here)
//   /osint?tool=ipwho&ip=1.1.1.1    one lookup with its question, to share
//
// The parts are in components/osint: clue.js reads, tools.js knows the lookups,
// api.js asks, reports/ writes the answers.
import { Suspense, lazy, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import KindRail from '../components/redesign/ui/KindRail'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { useLenis } from '../components/redesign/motion/SmoothScroll'
import PondRipple from '../components/effects/pond'
import Board from '../components/osint/Board'
import ClueField from '../components/osint/ClueField'
import { Bone } from '../components/ui'
import { osintGet } from '../components/osint/api'
import { findTools, readClue } from '../components/osint/clue'
import { TOOLS, cleaned, hrefFor, toolOf, unknownTools } from '../components/osint/tools'
import { TOOL_DEFAULTS } from '../components/osint/defaults'
import { OSINT_CATEGORIES } from '../data/osintTools'
import { useKindAndSearch } from '../hooks/useKind'
import '../components/osint/osint.css'

const Lookup = lazy(() => import('../components/osint/Lookup'))
const CaseFile = lazy(() => import('../components/osint/CaseFile'))
const LiveNow = lazy(() => import('../components/osint/LiveNow'))
const Directory = lazy(() => import('../components/osint/Directory'))
const Samples = lazy(() => import('../components/osint/Samples'))

const LOOKUP_UNIT = ['lookup', 'lookups']
const KINDS = ['all', ...OSINT_CATEGORIES.map((c) => c.slug), 'new']
const VIEWS = [{ key: 'desk', label: 'Lookups', count: TOOLS.length }, { key: 'live', label: 'Live' }, { key: 'directory', label: 'Directory' }]
const HEADS = {
  desk: ['Start with a *clue*', 'Paste an address, a domain, a phone number or a name. The keys that can answer it light up. Free, without an account.'],
  live: ['Happening *right now*', 'Earthquakes, wildfires and the space station, as they are reported. The page asks again every half minute.'],
  directory: ['A thousand *more*', 'Places to look things up, sorted by the OSINT Framework. Each one opens on its own site.'],
}

/* ── Looked up before: this tab remembers the last eight ── */
const RECENT = 'osint:recent'
const readRecent = () => {
  try {
    return (JSON.parse(sessionStorage.getItem(RECENT)) || []).map((r) => (typeof r === 'string' ? { id: r, inputs: {} } : r)).filter((r) => toolOf(r?.id))
  } catch { return [] }
}
function remember(id, inputs) {
  const key = (r) => r.id + JSON.stringify(r.inputs)
  const mine = { id, inputs }
  try { sessionStorage.setItem(RECENT, JSON.stringify([mine, ...readRecent().filter((r) => key(r) !== key(mine))].slice(0, 8))) } catch { /* private window */ }
}

function Recent() {
  const [list] = useState(readRecent)
  if (!list.length) return null
  return (
    <section>
      <h2 className="mb-3 text-2xl font-semibold tracking-tight text-ink-1">Looked up before</h2>
      <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((r) => {
          const t = toolOf(r.id)
          return (
            <li key={r.id + JSON.stringify(r.inputs)}>
              <Link to={hrefFor(r.id, r.inputs)} className="flex min-h-[64px] items-center gap-4 border-t border-line-strong py-3" style={{ '--hue': t.hue }}>
                <t.icon aria-hidden size={22} strokeWidth={1.75} className="shrink-0" style={{ color: 'var(--hue-text)' }} />
                <span className="min-w-0"><span className="block truncate text-body font-medium text-ink-1">{Object.values(r.inputs).join(' ') || t.title}</span><span className="block truncate text-sm text-ink-2">{Object.keys(r.inputs).length ? t.title : 'Open again'}</span></span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ── The desk ── */
// What the field says, as the board needs it.
function read(text, tools) {
  const clue = readClue(text)
  const named = !clue || ['text', 'coin'].includes(clue.kind) ? findTools(text, tools.slice(TOOLS.length)) : []
  if (named.length) return { clue, named, lit: new Map(named.map((id) => [id, {}])) }
  return clue ? { clue, named, lit: new Map(clue.fits.map((f) => [f.id, f.inputs])) } : { clue: null, named, lit: null }
}

function Desk({ tools }) {
  const go = useNavigate()
  // Another clue is asked of all lookups.
  const { kind, setKind: setCat, query: text, search: setText } = useKindAndSearch(KINDS)
  const [example, setExample] = useState(null)
  const [hint, setHint] = useState(null)
  const slow = useDeferredValue(text)
  const { clue, named, lit } = useMemo(() => read(example ?? slow, tools), [example, slow, tools])
  const cat = kind === 'new' && tools.length === TOOLS.length ? 'all' : kind
  const shown = useMemo(() => (cat === 'all' ? tools : tools.filter((t) => t.cat.slug === cat)), [cat, tools])
  const options = useMemo(() => {
    const of = (list) => ({ total: list.length, count: lit && !example ? list.filter((t) => lit.has(t.id)).length : list.length })
    const cats = [...OSINT_CATEGORIES, ...(tools.length > TOOLS.length ? [{ slug: 'new', short: 'New', hue: 'var(--accent)' }] : [])]
    return [{ key: 'all', label: 'All', whole: true, ...of(tools) }, ...cats.map((c) => ({ key: c.slug, label: c.short, hue: c.hue, ...of(tools.filter((t) => t.cat.slug === c.slug)) }))]
  }, [tools, lit, example])
  const more = useMemo(() => ({ title: '1,040 more sources', to: `/osint?view=directory${clue?.shelf ? `&shelf=${encodeURIComponent(clue.shelf)}` : ''}`, lit: !!clue?.shelf }), [clue])
  const change = (v) => { setText(v); setExample(null) }

  const submit = () => {
    const now = read(text, tools)
    if (now.named.length) go(hrefFor(now.named[0]))
    else if (now.clue?.run.length === 1) { const f = now.clue.fits.find((x) => x.id === now.clue.run[0]); go(hrefFor(f.id, f.inputs)) }
    else if (now.clue?.run.length) go(`/osint?${new URLSearchParams({ q: now.clue.q ?? now.clue.value })}`)
  }

  const over = hint && (hint === 'more' ? { title: 'Directory', desc: 'The OSINT Framework: sources for 32 subjects, from archives to transport.' } : toolOf(hint, tools))
  const n = lit?.size || 0
  const line = over ? <><b className="font-semibold text-ink-1">{over.title}.</b> {over.desc}</>
    : named.length ? <><b className="font-semibold text-ink-1">{n === 1 ? `${toolOf(named[0], tools).title}.` : `${n} lookups are about that.`}</b> {n === 1 ? toolOf(named[0], tools).desc : 'Choose one of the lit keys.'}</>
      : clue ? <><b className="font-semibold text-ink-1">{clue.label}.</b> {n > 0 && `${n === 1 ? 'One lookup' : `${n} lookups`} ${clue.kind === 'text' ? 'may know it' : 'can answer it'}. `}{clue.note}</>
        : 'Or choose a lookup yourself. Each one opens with an example.'
  return (
    <>
      <div className="osint-ask">
        <ClueField value={text} onChange={change} onGo={submit} onExample={setExample} wrong={!!text && !!clue && !n} />
        <p id="osint-reading" aria-live={example ? 'off' : 'polite'} className="osint-line max-w-3xl text-pretty text-body leading-relaxed text-ink-2 sm:px-1">{line}</p>
      </div>
      <div>
        <KindRail kind="filter" label="Kind of lookup" unit={LOOKUP_UNIT} options={options} value={cat} onChange={setCat} />
        <div className="pt-6"><Board tools={shown} lit={lit} typed={!example} more={more} onHint={setHint} /></div>
      </div>
      <div className="mt-20 space-y-20 sm:mt-28 sm:space-y-28">
        <Recent />
        <Suspense fallback={<div className="min-h-[34rem]" />}><Samples /></Suspense>
      </div>
    </>
  )
}

const Wait = () => <div role="status" aria-label="Loading" className="mo-sweep space-y-8 pt-12"><Bone className="h-14 w-2/3 !rounded-2xl" /><Bone className="h-14 w-full !rounded-2xl" /><Bone className="h-96 w-full !rounded-2xl" /></div>

export default function OsintHub() {
  const [params] = useSearchParams()
  const go = useNavigate()
  const lenis = useLenis()
  const back = useNavigationType() === 'POP'
  const [manifest, setManifest] = useState(null)
  useEffect(() => {
    let on = true
    // The board stands without it. It adds what the server has learned since.
    osintGet('/tools').then((r) => on && setManifest(r.tools || [])).catch(() => {})
    return () => { on = false }
  }, [])
  const tools = useMemo(() => (manifest ? [...TOOLS, ...unknownTools(manifest)] : TOOLS), [manifest])

  const id = params.get('tool')
  const q = params.get('q')
  const tool = id ? toolOf(id, tools) : null
  const given = useMemo(() => (tool ? cleaned(tool, Object.fromEntries(params)) : {}), [tool, params])
  const asked = Object.keys(given).length > 0
  // The fields a link leaves out stay empty, unless it names none: then it is the example.
  const inputs = useMemo(() => (!tool ? {} : asked ? given : { ...TOOL_DEFAULTS[tool.id] }), [tool, given, asked])
  const view = { live: 'live', directory: 'directory', catalog: 'directory' }[params.get('view')] || 'desk'

  // Another page of this page starts at its top. Back finds its place itself.
  const place = tool ? `${id}?${params}` : q ? `q${q}` : 'desk'
  const was = useRef(place)
  useLayoutEffect(() => {
    if (was.current === place) return
    const same = was.current.split('?')[0] === place.split('?')[0]
    was.current = place
    if (back || same) return
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [place, back, lenis])

  const setView = useCallback((v) => go(v === 'desk' ? '/osint' : `/osint?view=${v}`, { replace: true }), [go])
  return (
    <div className="osint page-top relative isolate min-h-screen bg-bg pb-24 text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)', 'var(--cat-tool)']} />
      <PondRipple />
      <div className="mx-auto max-w-container px-4 sm:px-6">
        <Suspense fallback={<Wait />}>
          {tool ? (
            <Lookup tool={tool} inputs={inputs} asked={asked} missing={!!manifest && !manifest.some((t) => t.name === tool.id)} onDone={remember} />
          ) : q ? <CaseFile key={q} q={q} /> : (
            <>
              <header className="osint-head">
                <div className="min-w-0">
                  <SplitHeading as="h1" quiet text={HEADS[view][0]} className="pond-over text-h1 text-ink-1" />
                  <p data-needed={id ? '' : undefined} className="osint-intro">
                    <span>{id ? `There is no lookup called “${id}”. These are the ones there are.` : HEADS[view][1]}</span>
                    {!id && Object.values(HEADS).map(([, text]) => <span key={text} data-room={text} aria-hidden="true" />)}
                  </p>
                </div>
                <CategoryRail kind="tabs" marks={false} panelId="osint-panel" label="Parts of this page" unit={['entry', 'entries']} value={view} onChange={setView} options={VIEWS} className="shrink-0" />
              </header>
              <div id="osint-panel" role="tabpanel" aria-label={VIEWS.find((v) => v.key === view).label}>
                {view === 'desk' ? <Desk tools={tools} /> : <div className="mt-12">{view === 'live' ? <LiveNow /> : <Directory />}</div>}
              </div>
            </>
          )}
        </Suspense>
      </div>
    </div>
  )
}
