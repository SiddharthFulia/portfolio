// The practice problems on the hub: sections with their progress, and as soon as
// somebody searches or filters, the problems themselves. The names of all problems
// are downloaded only then, and rows are drawn as they are scrolled to.
import { memo, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Select } from 'antd'
import { ArrowRight } from 'lucide-react'
import { AutoLoad, Button, useReveal } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { BY_SECTION, TOTAL } from 'virtual:algorithms/counts'
import { loadNames } from '../data.js'
import { pathOf, sectionPath } from '../entry.js'
import { LEVELS, SECTIONS, SECTION_BY_ID } from '../sections.js'
import { Bar, Row } from './Practice'
import { useProgress } from './progress'
import './library.css'

const FULL = SECTIONS.filter((s) => BY_SECTION[s.id])
const UNIT = ['problem', 'problems']
const ANY = ''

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

export default memo(function Library({ query }) {
  const { solved, last } = useProgress()
  const [level, setLevel] = useState('all'), [section, setSection] = useState(ANY), [tag, setTag] = useState(ANY)
  const [near, setNear] = useState(false)
  const active = !!query.trim() || level !== 'all' || section !== ANY || tag !== ANY
  const marks = Object.keys(solved).length > 0
  const { list, error } = useProblems(active || near || marks)

  const found = useMemo(() => (list ? find(list, query) : []), [list, query])
  const inside = useMemo(() => found.filter((p) => (section === ANY || p.section === section) && (tag === ANY || p.tags.includes(tag))), [found, section, tag])
  const rows = useMemo(() => (level === 'all' ? inside : inside.filter((p) => p.level === level)), [inside, level])
  const levels = useMemo(() => {
    const n = {}
    for (const p of inside) n[p.level] = (n[p.level] ?? 0) + 1
    return [{ key: 'all', label: 'All levels', whole: true, ...(list && { count: inside.length }) }, ...LEVELS.map((l) => ({ key: l.id, label: l.name, hue: l.hue, ...(list && { count: n[l.id] ?? 0 }) }))]
  }, [inside, list])
  const tags = useMemo(() => {
    const n = new Map()
    for (const p of list ?? []) for (const t of p.tags) n.set(t, (n.get(t) ?? 0) + 1)
    return [{ value: ANY, label: 'All techniques' }, ...[...n].sort((a, b) => b[1] - a[1]).map(([t, c]) => ({ value: t, label: `${t[0].toUpperCase()}${t.slice(1)} (${c})` }))]
  }, [list])
  const doneIn = useMemo(() => { const n = {}; for (const p of list ?? []) if (solved[p.slug]) n[p.section] = (n[p.section] ?? 0) + 1; return n }, [list, solved])
  const feed = useReveal(rows, { key: `${query}|${level}|${section}|${tag}`, step: 40 })
  const clear = () => { setLevel('all'); setSection(ANY); setTag(ANY) }
  if (!TOTAL) return null

  return (
    <section className="alg-page mb-24" aria-labelledby="problems" onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)}>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="problems" className="text-h2 font-semibold">Problems to <span className="serif-accent text-grad">solve</span></h2>
        {last && !active && <Link to={pathOf(last.slug)} className="alg-last"><span>Go on with <b>{last.title}</b></span><ArrowRight size={18} aria-hidden /></Link>}
      </div>
      <div className="alg-filters">
        <CategoryRail label="Level" options={levels} value={level} onChange={setLevel} unit={UNIT} marks={false} />
        <Select size="large" aria-label="Section" value={section} onChange={setSection} options={[{ value: ANY, label: 'All sections' }, ...FULL.map((s) => ({ value: s.id, label: s.title }))]} popupMatchSelectWidth={false} />
        <Select size="large" aria-label="Technique" value={tag} onChange={setTag} options={tags} showSearch optionFilterProp="label" popupMatchSelectWidth={false} />
      </div>

      {!active ? (
        <ul className="alg-sections">
          {FULL.map((s) => (
            <li key={s.id}>
              <Link to={sectionPath(s.id)} style={{ '--hue': s.hue }}>
                <b>{s.title}</b>
                <span>{s.about}</span>
                <small>{doneIn[s.id] ? `${doneIn[s.id]} of ${BY_SECTION[s.id]} solved` : `${BY_SECTION[s.id]} ${UNIT[BY_SECTION[s.id] === 1 ? 0 : 1]}`}</small>
                {doneIn[s.id] > 0 && <Bar done={doneIn[s.id]} of={BY_SECTION[s.id]} />}
              </Link>
            </li>
          ))}
        </ul>
      ) : error ? (
        <p className="alg-none">The list could not be loaded. Check the connection and load the page again.</p>
      ) : list && !rows.length ? (
        <div className="alg-none"><p>No problem fits.</p><Button className="!min-h-[48px]" onClick={clear}>Take the filters away</Button></div>
      ) : (
        <AutoLoad feed={feed} className="alg-found" unit={UNIT} how="none">
          {feed.items.map((p) => <div key={p.slug}><Row p={p} done={!!solved[p.slug]} note={`${SECTION_BY_ID[p.section].title}, ${p.level}`} /></div>)}
        </AutoLoad>
      )}
    </section>
  )
})
