// Every model, by family: search, level, family. The drawing on a card comes from a real
// run of that model (scripts/ml/pictures.mjs) and is fetched when its family comes into view.
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Input } from 'antd'
import { Search } from 'lucide-react'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import useQueryState from '../../../hooks/useQueryState'
import { FAMILIES, LEVELS } from '../../families.js'
import { MODELS } from '../../list.js'
import Level from '../parts/Level'

const files = import.meta.glob('./drawings/*.js'), kept = {}
const TASKS = { regression: 'predict a number', classification: 'sort into classes predict a class', clustering: 'find groups', reduction: 'fewer columns map', anomaly: 'odd rows outliers strays', sequence: 'time text forecast', pictures: 'images', generation: 'make new', control: 'games reward', recommend: 'films ratings taste', lesson: 'how training works' }
const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim()
const KINDS = new Map(MODELS.map((m) => [m.slug, ` ${plain(`${FAMILIES.find((f) => f.id === m.family).name} ${TASKS[m.task] ?? ''}`)} `]))
const WORDS = new Map(MODELS.map((m) => [m.slug, plain([m.title, m.slug, ...m.also, m.about, KINDS.get(m.slug)].join(' '))]))
const NAMES = new Map(MODELS.map((m) => [m.slug, [m.title, ...m.also].map((n) => ` ${plain(n)} `)]))

/** The models for these words: first the one that is called so, then whole words of a name, words that begin so, the kind of model, and pieces. */
function found(words) {
  const whole = plain(words), q = whole.split(' ').filter(Boolean)
  if (!q.length) return MODELS
  const worth = (names, w) => (names.some((n) => n.includes(` ${w} `)) ? 3 : names.some((n) => n.includes(` ${w}`)) ? 2 : names.some((n) => n.includes(w)) ? 1 : 0)
  const score = (m) => { const all = WORDS.get(m.slug), names = NAMES.get(m.slug); return q.every((w) => all.includes(w)) ? 1 + q.reduce((sum, w) => sum + Math.max(worth(names, w), KINDS.get(m.slug).includes(` ${w} `) ? 1.5 : 0), 0) + (names.includes(` ${whole} `) ? 20 : names.some((n) => n.startsWith(` ${whole}`)) ? 5 : 0) : 0 }
  return MODELS.map((m) => [score(m), m]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).map(([, m]) => m)
}

function useDrawings(family, seen) {
  const [all, setAll] = useState(kept[family])
  useEffect(() => {
    const open = files[`./drawings/${family}.js`]
    if (!seen || all || !open) return undefined
    let here = true
    open().then((m) => { kept[family] = m.default; if (here) setAll(m.default) }, () => {})
    return () => { here = false }
  }, [family, seen, all])
  return all
}

const Card = memo(function Card({ m, tone, svg }) {
  return (
    <li>
      <Link to={`/ml/${m.slug}`} className="ml-card mlh-card" style={{ '--hue': `var(--ml-${tone})` }}>
        <svg viewBox="0 0 160 100" className="mlh-drawing" data-here={svg ? '' : undefined} strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: svg ?? '' }} />
        <span className="mlh-card-words"><b>{m.title}</b><span>{m.about}</span><Level level={m.level} /></span>
      </Link>
    </li>
  )
})

function Row({ family, models, head = true }) {
  const box = useRef(null), [seen, setSeen] = useState(!!kept[family.id]), drawings = useDrawings(family.id, seen)
  useEffect(() => {
    if (seen) return undefined
    const io = new IntersectionObserver((l) => { if (l.at(-1).isIntersecting) setSeen(true) }, { rootMargin: '500px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [seen])
  return (
    <section ref={box} className="mlh-row" aria-labelledby={head ? `f-${family.id}` : undefined}>
      {head && <header><h3 id={`f-${family.id}`} className="text-h3"><i className="ml-dot" style={{ '--hue': `var(--ml-${family.tone})` }} aria-hidden />{family.name}</h3><p className="ml-small">{family.about}</p></header>}
      <ul className="mlh-cards">{models.map((m) => <Card key={m.slug} m={m} tone={family.tone} svg={drawings?.[m.slug]} />)}</ul>
    </section>
  )
}

const shown = FAMILIES.filter((f) => MODELS.some((m) => m.family === f.id))

export default function Shelf() {
  const [family, setFamily] = useQueryState('family', 'all', { allowed: ['all', ...shown.map((f) => f.id)] })
  const [level, setLevel] = useQueryState('level', 0, { parse: Number, allowed: [0, 1, 2, 3] })
  const [asked, setAsked] = useQueryState('q', ''), [typed, setTyped] = useState(asked), words = useDeferredValue(typed).trim()
  useEffect(() => { if (typed.trim() === asked) return undefined; const t = setTimeout(() => setAsked(typed.trim()), 400); return () => clearTimeout(t) }, [typed, asked, setAsked])

  // a link from the page of a model leads to its family: /ml?family=trees#models
  useEffect(() => { if (window.location.hash !== '#models') return undefined; const id = requestAnimationFrame(() => document.getElementById('models')?.scrollIntoView()); return () => cancelAnimationFrame(id) }, [])

  const hits = useMemo(() => found(words), [words])
  const ofLevel = useMemo(() => hits.filter((m) => !level || m.level === level), [hits, level])
  const list = family === 'all' ? ofLevel : ofLevel.filter((m) => m.family === family)
  const counts = (key) => (key === 'all' ? ofLevel.length : ofLevel.filter((m) => m.family === key).length)
  const families = [{ key: 'all', label: 'All', count: counts('all'), total: MODELS.length, whole: true }, ...shown.map((f) => ({ key: f.id, label: f.name, count: counts(f.id), total: MODELS.filter((m) => m.family === f.id).length, hue: `var(--ml-${f.tone})` }))]
  const levels = [{ key: 0, label: 'All levels' }, ...[1, 2, 3].map((n) => ({ key: n, label: LEVELS[n].name }))]
  const clear = () => { setTyped(''); setFamily('all'); setLevel(0) }

  return (
    <section id="models" className="ml-part" aria-labelledby="models-title" tabIndex={-1}>
      <h2 id="models-title" className="text-h2">Every model, by <span className="serif-accent text-grad">family</span></h2>
      <div className="mlh-bar">
        <Input size="large" allowClear value={typed} onChange={(e) => setTyped(e.target.value)} prefix={<Search size={18} aria-hidden />} placeholder="Search, for example “groups” or “forest”" aria-label="Search the models" enterKeyHint="search" onPressEnter={(e) => e.target.blur()} />
        <CategoryRail kind="filter" label="Difficulty" options={levels} value={level} onChange={setLevel} marks={false} />
      </div>
      <div className="mlh-families"><CategoryRail kind="filter" label="Family" unit={['model', 'models']} options={families} value={family} onChange={setFamily} /></div>
      <div className="mlh-rows" aria-live="polite">
        {words && list.length > 0 ? (
          <Hits list={list} />
        ) : shown.map((f) => { const mine = list.filter((m) => m.family === f.id); return mine.length > 0 && <Row key={f.id} family={f} models={mine} /> })}
        {!list.length && (
          <div className="mlh-none"><p>No model fits {words ? <>“{words}”</> : 'this choice'}{level || family !== 'all' ? ' here' : ''}.</p><Button onClick={clear}>Show all models</Button></div>
        )}
      </div>
    </section>
  )
}

// what a search found stands in one grid, the best first
function Hits({ list }) {
  const [all, setAll] = useState(() => ({ ...kept })), need = [...new Set(list.map((m) => m.family))].join()
  useEffect(() => {
    let here = true
    for (const f of need.split(',')) if (!kept[f] && files[`./drawings/${f}.js`]) files[`./drawings/${f}.js`]().then((m) => { kept[f] = m.default; if (here) setAll({ ...kept }) }, () => {})
    return () => { here = false }
  }, [need])
  return <ul className="mlh-cards">{list.map((m) => <Card key={m.slug} m={m} tone={FAMILIES.find((f) => f.id === m.family).tone} svg={(all[m.family] ?? kept[m.family])?.[m.slug]} />)}</ul>
}
