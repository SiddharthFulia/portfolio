// /algorithms, the way into the library. Three views, one below the other in nothing:
//
//   /algorithms                    the topics on their shelves (algorithms/ui/hub/Topics.jsx)
//   /algorithms?view=lessons       all lessons, ?kind=trees for one kind (hub/Lessons.jsx)
//   /algorithms?view=problems      all problems, with ?level=, ?section= and ?technique= (ui/Library.jsx)
//   /algorithms?q=prefix+sums      a search: topics and parts first, then lessons, then problems
//
// The addresses #lessons and #problems lead to the same views. Names, families and
// parts of the topics are in algorithms/sections.js and algorithms/parts, the lessons
// in components/algorithms/topics.js. Everything runs in the browser.
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { ArrowRight } from 'lucide-react'
import { TOTAL } from 'virtual:algorithms/counts'
import { TOPICS } from '../components/algorithms/topics'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import AgenticBuild from '../components/effects/agentic-build'
import { followText } from '../components/effects/follow-text'
import useQueryState from '../hooks/useQueryState'
import { pathOf } from '../algorithms/entry.js'
import Library, { useProblems } from '../algorithms/ui/Library'
import { useProgress } from '../algorithms/ui/progress'
import Hits from '../algorithms/ui/hub/Hits'
import Lessons, { KINDS } from '../algorithms/ui/hub/Lessons'
import Topics, { SHELVES } from '../algorithms/ui/hub/Topics'
import { findLessons, findPlaces } from '../algorithms/ui/hub/find.js'
import '../styles/bench.css'
import '../algorithms/ui/library.css'

const VIEWS = [
  { key: 'topics', label: 'Topics', count: SHELVES.reduce((n, f) => n + f.topics.length, 0) },
  { key: 'lessons', label: 'Lessons', count: TOPICS.length },
  { key: 'problems', label: 'Problems', count: TOTAL },
]
function viewOf(params, hash) {
  const named = params.get('view')
  if (named === 'problems' || hash === '#problems' || ['level', 'section', 'technique'].some((k) => params.get(k))) return 'problems'
  return named === 'lessons' || hash === '#lessons' || KINDS.includes(params.get('kind')) ? 'lessons' : 'topics'
}

export default function Algorithms() {
  const [asked, setAsked] = useQueryState('q', '')
  const [typed, setTyped] = useState(asked)
  const query = useDeferredValue(typed).trim() // the field first, then what it finds
  // The address follows when the typing pauses, or at once when somebody goes on to
  // something else, so that Back leads to the same hits. While the page of a hit is
  // still being fetched this one is on show, but the address is no longer its own.
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (typed.trim() === asked) return undefined
    const follow = () => { if (window.location.pathname === pathname) setAsked(typed.trim()) }
    const t = setTimeout(follow, 500)
    const signs = ['pointerdown', 'focusout']
    signs.forEach((s) => window.addEventListener(s, follow, true))
    return () => { clearTimeout(t); signs.forEach((s) => window.removeEventListener(s, follow, true)) }
  }, [typed, asked, setAsked, pathname])

  // Each view is an entry of the history, so Back leads to the one before.
  const [params] = useSearchParams(), go = useNavigate(), view = viewOf(params, hash)
  const show = (id) => {
    setTyped('')
    if (id !== view || typed || asked) go({ search: id === 'topics' ? '' : `view=${id}` }, { preventScrollReset: true })
  }

  const { solved, last } = useProgress()
  const [near, setNear] = useState(false) // on the way to the problems: their names are fetched
  const { list, error } = useProblems(!!query || view === 'problems' || near || Object.keys(solved).length > 0)
  const done = useMemo(() => { const n = {}; for (const p of list ?? []) if (solved[p.slug]) n[p.section] = (n[p.section] ?? 0) + 1; return n }, [list, solved])
  const places = useMemo(() => findPlaces(query), [query]), lessons = useMemo(() => findLessons(query), [query])

  return (
    <div className="bench relative isolate min-h-screen bg-bg pb-20 text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="tp-hub relative mx-auto max-w-container px-4 sm:px-6 lg:px-8">
        <header className="tp-hub-top">
          <h1 ref={followText} className="text-title">Algorithms by <span className="serif-accent text-grad">topic</span></h1>
          <p>Watch how it works step by step, then solve problems in Python, JavaScript, Java or C++.</p>
        </header>
        <div className="tp-hub-bar">
          <Input
            size="large" allowClear value={typed} onChange={(e) => setTyped(e.target.value)}
            onPressEnter={(e) => { if (window.matchMedia('(pointer: coarse)').matches) e.target.blur() }} // makes room for the hits
            placeholder="Search topics and problems" aria-label="Search topics, lessons and problems" enterKeyHint="search"
            prefix={<SearchOutlined className="text-ink-3" />} className="tp-hub-search"
          />
          <div className="tp-hub-views" onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)}>
            <CategoryRail kind="tabs" label="What to show" options={VIEWS} value={query ? null : view} onChange={show} marks={false} panelId="algorithms-view" />
          </div>
          {last && !query && <Link to={pathOf(last.slug)} className="tp-hub-last"><span>Go on with<b>{last.title}</b></span><ArrowRight size={18} aria-hidden /></Link>}
        </div>
        <div id="algorithms-view" className="tp-hub-view" role={query ? undefined : 'tabpanel'} aria-label={query ? undefined : VIEWS.find((v) => v.key === view).label}>
          {query ? (
            <><Hits key={query} places={places} lessons={lessons} /><Library query={query} list={list} error={error} solved={solved} others={places.length + lessons.length} onClear={() => show('topics')} /></>
          ) : view === 'lessons' ? <Lessons /> : view === 'problems' ? <Library query="" list={list} error={error} solved={solved} /> : (
            <><Topics done={done} /><AgenticBuild className="tp-hub-swarm" /></>
          )}
        </div>
      </div>
    </div>
  )
}
