// The problems of all topics in one list, with their filters: the second view of the
// hub, and what a search finds. Rows are drawn as they are scrolled to (Found.jsx).
import { memo, useEffect, useMemo, useState } from 'react'
import { Select } from 'antd'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import useQueryState from '../../hooks/useQueryState'
import { BY_LEVEL, BY_SECTION, TOTAL } from 'virtual:algorithms/counts'
import { loadNames } from '../data.js'
import { FAMILIES, LEVELS, SECTIONS, SECTION_BY_ID, TECHNIQUES } from '../sections.js'
import Found from './Found'
import './library.css'

const FULL = SECTIONS.filter((s) => BY_SECTION[s.id])
const UNIT = ['problem', 'problems']
const ANY = ''
const LEVEL = { allowed: LEVELS.map((l) => l.id) }, SECTION = { allowed: FULL.map((s) => s.id) }, TAG = { allowed: TECHNIQUES }
const TOPIC_OPTIONS = [{ value: ANY, label: 'All topics' }, ...FAMILIES.map((f) => ({ label: f.name, options: f.topics.filter((id) => BY_SECTION[id]).map((id) => ({ value: id, label: SECTION_BY_ID[id].name })) }))]
const ofLevel = (i) => Object.values(BY_LEVEL).reduce((n, of) => n + of[i], 0)

/** The names of all problems, fetched as soon as somebody wants them. */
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

// Every word has to be in the title, the other names, the techniques or the topic.
// Hits in the title come first, those that only stand in such a topic last.
const textOf = new WeakMap()
function find(list, query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return list
  const found = [[], [], []]
  for (const p of list) {
    let t = textOf.get(p)
    if (!t) { const own = `${p.title} ${p.also} ${p.tags.join(' ')} ${p.level}`.toLowerCase(), s = SECTION_BY_ID[p.section]; textOf.set(p, t = [p.title.toLowerCase(), own, `${own} ${s.name} ${s.title}`.toLowerCase()]) }
    const at = t[0].includes(words[0]) && words.every((w) => t[2].includes(w)) ? 0 : t.findIndex((text) => words.every((w) => text.includes(w)))
    if (at >= 0) found[at].push(p)
  }
  return found.flat()
}

/** others: how many topics and lessons the same search has found. */
export default memo(function Library({ query, list, error, solved, others = 0, onClear }) {
  // In the address, so that Back from a problem leads to the same list. A filter that
  // is taken away again leaves the list where it is.
  const [level, setLevel] = useQueryState('level', 'all', LEVEL), [section, setSection] = useQueryState('section', ANY, SECTION), [tag, setTag] = useQueryState('technique', ANY, TAG), [, setView] = useQueryState('view', ANY)
  const pick = (set) => (value) => { set(value); setView('problems') }
  const filtered = level !== 'all' || section !== ANY || tag !== ANY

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
  const clear = () => { setLevel('all'); setSection(ANY); setTag(ANY); setView('problems') }

  if (error) return <p className="alg-none">The list could not be loaded. Check the connection and load the page again.</p>
  if (query && list && !found.length) {
    return others ? null : <div className="alg-none"><p className="text-h3 font-semibold">Nothing here is called “{query}”.</p><Button className="!min-h-[48px]" onClick={onClear}>Show all topics</Button></div>
  }
  return (
    <section id="problems" className="alg-page tp-hub-problems" aria-label="Problems">
      {query && <h2>Problems{list && <span>{found.length}</span>}</h2>}
      <div className="alg-filters">
        <CategoryRail label="Level" options={levels} value={level} onChange={pick(setLevel)} unit={UNIT} marks={false} />
        <Select size="large" aria-label="Topic" value={section} onChange={pick(setSection)} options={TOPIC_OPTIONS} popupMatchSelectWidth={false} listHeight={360} />
        <Select size="large" aria-label="Technique" value={tag} onChange={pick(setTag)} options={tags} showSearch optionFilterProp="label" popupMatchSelectWidth={false} />
      </div>
      {list && (rows.length ? <Found key={`${query}|${level}|${section}|${tag}`} rows={rows} solved={solved} />
        : <div className="alg-none"><p>No problem fits.</p>{filtered && <Button className="!min-h-[48px]" onClick={clear}>Take the filters away</Button>}</div>)}
    </section>
  )
})
