// /algorithms, the way into the library. Five views, none below another:
//
//   /algorithms                    the topics on their shelves (algorithms/ui/hub/Topics.jsx)
//   /algorithms?view=lessons       all lessons, ?kind=trees for one kind (hub/Lessons.jsx)
//   /algorithms?view=problems      a set of problems, with the filters of ui/set/select.js (ui/Library.jsx)
//   /algorithms?view=starred       the problems with the visitor's star (algorithms/mine/Starred.jsx)
//   /algorithms?view=history       what they solved, tried and ran (algorithms/mine/History.jsx)
//   /algorithms?q=prefix+sums      a search: topics and parts first, then lessons, then problems
//
// The addresses #lessons and #problems lead to the same views. Names, families and
// parts of the topics are in algorithms/sections.js and algorithms/parts, the lessons
// in components/algorithms/topics.js. Only the topics come with the page; each other
// view is loaded when somebody is on the way to it.
import { lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { ArrowRight } from 'lucide-react'
import { TOTAL } from 'virtual:algorithms/counts'
import { FILTERS, TOPICS } from '../components/algorithms/topics'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import AgenticBuild from '../components/effects/agentic-build'
import { followText } from '../components/effects/follow-text'
import useMedia from '../hooks/useMedia'
import useQueryState from '../hooks/useQueryState'
import useSlash from '../algorithms/find/useSlash.js'
import { useMine } from '../algorithms/mine/store.js'
import { pathOf } from '../algorithms/entry.js'
import { useProgress } from '../algorithms/ui/progress'
import Topics, { SHELVES } from '../algorithms/ui/hub/Topics'
import { useSolved } from '../algorithms/ui/topic/topics.js'
import '../styles/bench.css'
import '../algorithms/ui/library.css'

const load = { found: () => import('../algorithms/ui/hub/Everything'), lessons: () => import('../algorithms/ui/hub/Lessons'), problems: () => import('../algorithms/ui/Library'), starred: () => import('../algorithms/mine/Starred'), history: () => import('../algorithms/mine/History') }
const Everything = lazy(load.found), Lessons = lazy(load.lessons), Library = lazy(load.problems), Starred = lazy(load.starred), History = lazy(load.history)
const VIEWS = [
  { key: 'topics', label: 'Topics', count: SHELVES.reduce((n, f) => n + f.topics.length, 0) },
  { key: 'lessons', label: 'Lessons', count: TOPICS.length },
  { key: 'problems', label: 'Problems', count: TOTAL },
  { key: 'starred', label: 'Starred' },
  { key: 'history', label: 'History' },
]
const KINDS = FILTERS.map((f) => f.key)
function viewOf(params, hash) {
  const named = params.get('view')
  if (named === 'starred' || named === 'history') return named
  if (named === 'problems' || hash === '#problems' || ['level', 'section', 'technique', 'state'].some((k) => params.get(k))) return 'problems'
  return named === 'lessons' || hash === '#lessons' || KINDS.includes(params.get('kind')) ? 'lessons' : 'topics'
}

export default function Algorithms() {
  const [asked, setAsked] = useQueryState('q', '')
  const [typed, setTyped] = useState(asked), field = useRef(null)
  const query = useDeferredValue(typed).trim() // the field first, then what it finds
  useSlash(() => field.current?.focus({ cursor: 'all' }))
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

  const { last } = useProgress(), { phase, stars, pressed } = useMine(), { done, levels } = useSolved()
  const starred = Object.keys({ ...stars, ...pressed }).filter((slug) => pressed[slug] ?? true).length
  const phone = useMedia('(max-width: 639px)') // all five names in one line, the numbers stand in the views
  const low = useMedia('(max-height: 480px)') // a phone on its side: the names and the search share one line
  // On a server that keeps nothing there is nothing to show in two of the views.
  const views = useMemo(() => VIEWS.filter((v) => phase !== 'old' || !['starred', 'history'].includes(v.key) || v.key === view).map((v) => (v.key === 'starred' && starred ? { ...v, count: starred } : v)), [phase, view, starred])
  const near = (e) => { const i = [...e.currentTarget.querySelectorAll('[role="tab"]')].indexOf(e.target.closest?.('[role="tab"]')); load[views[i]?.key]?.() }

  return (
    <div className="bench relative isolate min-h-screen bg-bg pb-20 text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="tp-hub relative mx-auto max-w-container px-4 sm:px-6 lg:px-8">
        <header className="tp-hub-top">
          <h1 ref={followText} className="text-title">Algorithms by <span className="serif-accent text-grad">topic</span></h1>
          <p>Watch how it works step by step, then solve problems yourself, in Python, JavaScript, Java and more.</p>
        </header>
        <div className="tp-hub-bar">
          <Input
            ref={field} size="large" allowClear value={typed} onChange={(e) => setTyped(e.target.value)} onFocus={load.found}
            onPressEnter={(e) => { if (window.matchMedia('(pointer: coarse)').matches) e.target.blur() }} // makes room for the hits
            placeholder="Search topics and problems" aria-label="Search topics, lessons and problems" aria-keyshortcuts="/" enterKeyHint="search"
            prefix={<SearchOutlined className="text-ink-3" />} suffix={typed ? null : <kbd className="tp-hub-slash" aria-hidden>/</kbd>} className="tp-hub-search"
          />
          <div className="tp-hub-views" onPointerOver={near} onFocus={near}>
            <CategoryRail kind="tabs" label="What to show" options={views} bare={phone || low} cell={phone ? 44 : undefined} value={query ? null : view} onChange={show} marks={false} panelId="algorithms-view" />
          </div>
          {last && !query && view === 'topics' && <Link to={pathOf(last.slug)} className="tp-hub-last"><span>Go on with<b>{last.title}</b></span><ArrowRight size={18} aria-hidden /></Link>}
        </div>
        <div id="algorithms-view" className="tp-hub-view" role={query ? undefined : 'tabpanel'} aria-label={query ? undefined : VIEWS.find((v) => v.key === view).label}>
          <Suspense fallback={<div className="tp-hub-wait" data-page-boot />}>
            {query ? <Everything query={query} onClear={() => show('topics')} />
              : view === 'lessons' ? <Lessons /> : view === 'problems' ? <Library /> : view === 'starred' ? <Starred /> : view === 'history' ? <History />
                : <><Topics done={done} levels={levels} /><AgenticBuild className="tp-hub-swarm" /></>}
          </Suspense>
        </div>
      </div>
    </div>
  )
}
