// The practice problems on the hub: sections with their progress, and as soon as
// somebody searches or filters, the problems themselves. The names of all problems
// are downloaded only then, and rows are drawn as they are scrolled to.
import { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Select } from 'antd'
import { ArrowRight } from 'lucide-react'
import { AutoLoad, Button, useReveal } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import useQueryState from '../../hooks/useQueryState'
import { BY_LEVEL, BY_SECTION, TOTAL } from 'virtual:algorithms/counts'
import { loadNames } from '../data.js'
import { pathOf, sectionPath } from '../entry.js'
import { LEVELS, SECTIONS, SECTION_BY_ID, TECHNIQUES } from '../sections.js'
import { Bar, Row } from './Practice'
import { useProgress } from './progress'
import './library.css'

const Picture = lazy(() => import('./SectionPicture'))
const FULL = SECTIONS.filter((s) => BY_SECTION[s.id])
const UNIT = ['problem', 'problems']
const ANY = ''
const LEVEL = { allowed: LEVELS.map((l) => l.id) }, SECTION = { allowed: FULL.map((s) => s.id) }, TAG = { allowed: TECHNIQUES }
const ofLevel = (i) => Object.values(BY_LEVEL).reduce((n, of) => n + of[i], 0)

export function useProblems(wanted) {
  const [state, setState] = useState({ list: null, error: false })
  useEffect(() => {
    if (!wanted || state.list) return undefined
    let here = true
    loadNames().then((list) => here && setState({ list, error: false }), () => here && setState({ list: null, error: true }))
    return () => { here = false }
  }, [wanted, state.list])
  return state
}

// Every word has to be in the title, the other names, the section or the techniques.
// Hits in the title come first.
const textOf = new WeakMap()
function find(list, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return list
  const first = [], then = []
  for (const p of list) {
    let t = textOf.get(p)
    if (!t) textOf.set(p, t = [p.title.toLowerCase(), `${p.title} ${p.also} ${SECTION_BY_ID[p.section].title} ${p.tags.join(' ')} ${p.level}`.toLowerCase()])
    if (words.every((w) => t[1].includes(w))) (t[0].includes(words[0]) ? first : then).push(p)
  }
  return first.concat(then)
}

// A section with its drawing, which plays while a mouse or the keyboard is on the card.
const SectionCard = memo(function SectionCard({ s, done }) {
  const [on, setOn] = useState(false), n = BY_SECTION[s.id]
  return (
    <Link to={sectionPath(s.id)} className="alg-card" style={{ '--hue': s.hue }} onPointerEnter={(e) => setOn(e.pointerType === 'mouse')} onPointerLeave={() => setOn(false)} onFocus={() => setOn(true)} onBlur={() => setOn(false)}>
      <span className="alg-picture" aria-hidden><Suspense fallback={null}><Picture id={s.id} play={on} /></Suspense></span>
      <span className="alg-card-text">
        <b>{s.title}</b>
        <span className="alg-card-about">{s.about}</span>
        <span className="alg-counts">{LEVELS.map((l, i) => BY_LEVEL[s.id][i] > 0 && <span key={l.id} style={{ '--hue': l.hue }}>{BY_LEVEL[s.id][i]} {l.id}</span>)}</span>
        {done > 0 && <span className="alg-card-done">{done} of {n} solved <Bar done={done} of={n} /></span>}
      </span>
    </Link>
  )
})

/** `onFound` hears how many problems the search leaves. */
export default memo(function Library({ query, onFound }) {
  const { solved, last } = useProgress()
  // In the address, so that Back from a problem leads to the same list.
  const [level, setLevel] = useQueryState('level', 'all', LEVEL), [section, setSection] = useQueryState('section', ANY, SECTION), [tag, setTag] = useQueryState('technique', ANY, TAG)
  const [near, setNear] = useState(false)
  const filtered = level !== 'all' || section !== ANY || tag !== ANY, active = filtered || !!query.trim()
  const marks = Object.keys(solved).length > 0
  const { list, error } = useProblems(active || near || marks)

  const found = useMemo(() => (list ? find(list, query) : []), [list, query])
  const inside = useMemo(() => found.filter((p) => (section === ANY || p.section === section) && (tag === ANY || p.tags.includes(tag))), [found, section, tag])
  const rows = useMemo(() => (level === 'all' ? inside : inside.filter((p) => p.level === level)), [inside, level])
  const levels = useMemo(() => {
    const n = {}
    for (const p of inside) n[p.level] = (n[p.level] ?? 0) + 1
    return [{ key: 'all', label: 'All levels', whole: true, count: list ? inside.length : TOTAL }, ...LEVELS.map((l, i) => ({ key: l.id, label: l.name, hue: l.hue, count: list ? n[l.id] ?? 0 : ofLevel(i) }))]
  }, [inside, list])
  const tags = useMemo(() => {
    const n = new Map()
    for (const p of list ?? []) for (const t of p.tags) n.set(t, (n.get(t) ?? 0) + 1)
    return [{ value: ANY, label: 'All techniques' }, ...[...n].sort((a, b) => b[1] - a[1]).map(([t, c]) => ({ value: t, label: `${t[0].toUpperCase()}${t.slice(1)} (${c})` }))]
  }, [list])
  const doneIn = useMemo(() => { const n = {}; for (const p of list ?? []) if (solved[p.slug]) n[p.section] = (n[p.section] ?? 0) + 1; return n }, [list, solved])
  const feed = useReveal(rows, { key: `${query}|${level}|${section}|${tag}`, step: 40 })
  useEffect(() => { onFound(list ? found.length : null) }, [onFound, list, found])
  const clear = () => { setLevel('all'); setSection(ANY); setTag(ANY) }
  if (!TOTAL) return null

  return (
    <section id="problems" className="alg-page alg-anchor mb-24" aria-labelledby="problems-title" onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)}>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="problems-title" className="text-h2 font-semibold">Problems to <span className="serif-accent text-grad">solve</span></h2>
        {last && !active && <Link to={pathOf(last.slug)} className="alg-last"><span>Go on with <b>{last.title}</b></span><ArrowRight size={18} aria-hidden /></Link>}
      </div>
      <div className="alg-filters">
        <CategoryRail label="Level" options={levels} value={level} onChange={setLevel} unit={UNIT} marks={false} />
        <Select size="large" aria-label="Section" value={section} onChange={setSection} options={[{ value: ANY, label: 'All sections' }, ...FULL.map((s) => ({ value: s.id, label: s.title }))]} popupMatchSelectWidth={false} />
        <Select size="large" aria-label="Technique" value={tag} onChange={setTag} options={tags} showSearch optionFilterProp="label" popupMatchSelectWidth={false} />
      </div>

      {!active ? (
        <ul className="alg-sections">
          {FULL.map((s) => <li key={s.id}><SectionCard s={s} done={doneIn[s.id] ?? 0} /></li>)}
        </ul>
      ) : error ? (
        <p className="alg-none">The list could not be loaded. Check the connection and load the page again.</p>
      ) : list && !rows.length ? (
        <div className="alg-none"><p>No problem fits.</p>{filtered && <Button className="!min-h-[48px]" onClick={clear}>Take the filters away</Button>}</div>
      ) : (
        <AutoLoad feed={feed} className="alg-found" unit={UNIT} how="none">
          {feed.items.map((p) => <div key={p.slug}><Row p={p} done={!!solved[p.slug]} note={`${SECTION_BY_ID[p.section].title}, ${p.level}`} /></div>)}
        </AutoLoad>
      )}
    </section>
  )
})
