// /algorithms — hub page. Sidebar → per-topic pages live under
// /algorithms/:slug and reuse <TopicShell />.
//
// Sections:
//   1. Header with the search over problems and lessons, and a small swarm
//      building algorithm shapes (effects/agentic-build): beside it, or below
//      the problems where that would push them off the first screen
//   2. The problems of the library with their filters (src/algorithms)
//   3. Six lessons to start with, beside one large picture that follows
//      what you point at
//   4. All lessons with their filter (/algorithms?kind=trees#lessons), by category, each with the picture of its
//      own drawing (public/media/algorithms-<slug>, see scripts/capture-media.mjs)
//
// The single source of truth for every card is
// src/components/algorithms/topics.js — updating that file surfaces
// the new topic here + in the shell sidebar + in the mobile chip bar.
//
// No `/api/*` fetches — every topic runs in the browser.

import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { ArrowDown } from 'lucide-react'
import {
  TOPICS,
  TOPICS_BY_SLUG,
  CATEGORIES,
  FILTERS,
  FEATURED_SLUGS,
} from '../components/algorithms/topics'
import { Button } from '../components/ui'
import Reveal from '../components/redesign/motion/Reveal'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import KindRail from '../components/redesign/ui/KindRail'
import CategoryHead from '../components/redesign/ui/CategoryHead'
import { CountLine } from '../components/redesign/ui/CountRoll'
import AgenticBuild from '../components/effects/agentic-build'
import { Arrive, still } from '../components/redesign/motion'
import { Stage } from '../components/redesign/nav/workbench/pictures'
import { useSiteTheme } from '../components/redesign/theme'
import '../styles/bench.css'
import { followText } from '../components/effects/follow-text'
import { useNarrow } from '../hooks/useKind'
import useQueryState from '../hooks/useQueryState'
import Library from '../algorithms/ui/Library'
import { TOTAL } from 'virtual:algorithms/counts'

/* ── Category hue — marks and dots only, per the --cat-* convention ── */
const CATEGORY_HUES = {
  'Data Structures': 'var(--cat-eng)',
  'Algorithms':      'var(--accent)',
}

/* The two categories keep their colours; every tag gets one of its own. */
const FILTER_HUES = {
  ds:       CATEGORY_HUES['Data Structures'],
  algos:    'var(--cat-ai)',
  sorting:  'var(--cat-game)',
  graphs:   'var(--cat-sim)',
  dp:       'var(--cat-tool)',
  trees:    '#a9d64b',
  greedy:   '#fb8a5c',
  strings:  '#6ea8fe',
  geometry: '#d97bf0',
  math:     '#5ed6c1',
}
const TOPIC_UNIT = ['lesson', 'lessons']
const KINDS = FILTERS.map((f) => f.key)

const pictureOf = (topic) => ({ media: `algorithms-${topic.slug}`, kind: 'Algorithm', hue: CATEGORY_HUES[topic.category] })

// The drawing of a topic: 400 px wide for ordinary screens, the full picture for sharp ones.
function TopicPicture({ slug, className = '' }) {
  const theme = useSiteTheme()
  const file = `/media/algorithms-${slug}.${theme === 'light' ? 'light' : 'dark'}`
  return (
    <span aria-hidden className={`block aspect-[16/10] shrink-0 overflow-hidden bg-surface-1 ${className}`}>
      <img
        key={file} src={`${file}-400.webp`} srcSet={`${file}-400.webp 400w, ${file}.webp 1600w`} sizes="(min-width: 1024px) 380px, (min-width: 640px) 46vw, 92vw"
        alt="" loading="lazy" decoding="async" draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none"
      />
    </span>
  )
}

// `row` lies down on phones: thirty tall cards would be a very long way.
const TopicCard = memo(function TopicCard({ topic, row = false }) {
  return (
    <GlassCard
      as={Link}
      to={`/algorithms/${topic.slug}`}
      hue={CATEGORY_HUES[topic.category]}
      className={`flex h-full min-w-0 flex-col ${row ? 'max-sm:flex-row max-sm:items-center' : ''}`}
    >
      <TopicPicture slug={topic.slug} className={row ? 'max-sm:w-[38%]' : ''} />
      <div className={`flex min-w-0 flex-1 flex-col p-5 ${row ? 'max-sm:p-4' : ''}`}>
        <h3 className="break-words text-lg font-semibold leading-tight transition-colors group-hover:text-accent">{topic.title}</h3>
        <p className={`mt-2 break-words text-[15px] leading-normal text-ink-2 ${row ? 'max-sm:hidden' : ''}`}>{topic.summary}</p>
        <p className={`mt-auto pt-4 font-mono text-sm text-ink-1 ${row ? 'max-sm:pt-1.5' : ''}`}>{topic.complexity}</p>
      </div>
    </GlassCard>
  )
})

// Six names and one picture. Pointing at a name brings its picture in from the
// side you came from; phones get the same six as cards you swipe through.
function StartHere({ topics }) {
  const [at, setAt] = useState(0)
  const [from, setFrom] = useState('down')
  const show = (i) => { if (i !== at) { setFrom(i > at ? 'down' : 'up'); setAt(i) } }
  return (
    <>
      <div className="hidden gap-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-14">
        <ul className="self-center" onFocus={(e) => { const i = e.target.dataset.at; if (i) show(+i) }}>
          {topics.map((t, i) => (
            <li key={t.slug} className="border-b border-line first:border-t">
              <Link
                to={`/algorithms/${t.slug}`} data-at={i} onPointerEnter={() => show(i)} data-on={i === at || undefined}
                className="group flex min-h-[72px] items-center justify-between gap-6 py-3 transition-[padding,color] duration-300 data-[on]:pl-4 data-[on]:text-accent"
              >
                <span className="text-xl font-semibold leading-tight xl:text-2xl">{t.title}</span>
                <span className="shrink-0 font-mono text-sm text-ink-2">{t.complexity}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link to={`/algorithms/${topics[at].slug}`} aria-label={`Open ${topics[at].title}`} tabIndex={-1} className="relative block aspect-[16/10]">
          <Stage entry={pictureOf(topics[at])} from={from} />
        </Link>
      </div>
      <ul data-lenis-prevent-horizontal className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 [scroll-padding-inline:16px] [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden">
        {topics.map((t) => (
          <li key={t.slug} className="w-[78vw] max-w-[340px] shrink-0 snap-start"><TopicCard topic={t} /></li>
        ))}
      </ul>
    </>
  )
}

const glide = (e) => {
  e.preventDefault()
  const to = document.querySelector(e.currentTarget.hash), go = (behavior) => to.scrollIntoView({ behavior, block: 'start' })
  if (!still()) {
    go('smooth')
    // The rows it passed may be a little higher than thought.
    window.addEventListener('scrollend', () => { if (Math.abs(to.getBoundingClientRect().top) < window.innerHeight) go('smooth') }, { once: true })
    return
  }
  // A jump lands before the cards on the way are drawn. They change the height, so it is put right.
  const grown = new ResizeObserver(() => go('instant'))
  grown.observe(document.body)
  setTimeout(() => grown.disconnect(), 900)
}

export default function Algorithms() {
  const [asked, setAsked] = useQueryState('q', '')
  const [typed, setQuery] = useState(asked)
  const query = useDeferredValue(typed) // the field first, then what it finds
  // The address follows when the typing pauses, or at once when somebody goes on to
  // something else, so that Back leads to the same hits. While the page of a hit is
  // still being fetched this one is on show, but the address is no longer its own.
  const { pathname } = useLocation()
  useEffect(() => {
    if (typed.trim() === asked) return undefined
    const follow = () => { if (window.location.pathname === pathname) setAsked(typed.trim()) }
    const t = setTimeout(follow, 500)
    const signs = ['pointerdown', 'focusout']
    signs.forEach((s) => window.addEventListener(s, follow, true))
    return () => { clearTimeout(t); signs.forEach((s) => window.removeEventListener(s, follow, true)) }
  }, [typed, asked, setAsked, pathname])
  // The address names the kind of lessons and leads to them. A search starts with all
  // kinds, may be narrowed, and afterwards the kind from before is back.
  const [params] = useSearchParams()
  const go = useNavigate()
  const searching = !!typed.trim()
  const setNamed = (id) => {
    const now = new URLSearchParams(window.location.search)
    if (id === 'all') now.delete('kind'); else now.set('kind', id)
    go({ search: now.toString(), hash: id === 'all' ? '' : 'lessons' }, { replace: true, preventScrollReset: true })
  }
  const [kind, setKind] = useNarrow(KINDS.includes(params.get('kind')) ? params.get('kind') : 'all', setNamed, typed)
  const listed = useDeferredValue(kind) // the row answers at once, the cards when they are built
  const [problems, setProblems] = useState(null) // how many the search leaves, null until the names are here

  // What the search leaves, over all filters: the row counts these.
  const matching = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TOPICS.filter(t =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      t.tags.some(tag => tag.toLowerCase().includes(q))
    )
  }, [query])
  const filtered = useMemo(() => {
    const filter = FILTERS.find(f => f.key === listed)
    return filter?.match ? matching.filter(filter.match) : matching
  }, [matching, listed])
  const options = useMemo(() => FILTERS.map(f => ({
    key: f.key,
    label: f.label,
    short: f.key === 'ds' ? 'Structures' : undefined,
    hue: FILTER_HUES[f.key],
    whole: f.key === 'all' && ['ds', 'algos'],
    count: f.match ? matching.filter(f.match).length : matching.length,
    total: f.match ? TOPICS.filter(f.match).length : TOPICS.length,
  })), [matching])

  const featured = FEATURED_SLUGS.map(s => TOPICS_BY_SLUG[s]).filter(Boolean)

  const grouped = useMemo(() => {
    const out = {}
    for (const c of CATEGORIES) out[c] = []
    for (const t of filtered) {
      if (!out[t.category]) out[t.category] = []
      out[t.category].push(t)
    }
    return out
  }, [filtered])

  const total = TOPICS.length
  const shown = filtered.length

  return (
    <div className="bench relative isolate min-h-screen bg-bg pb-16 text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="kind-page relative mx-auto max-w-container px-4 sm:px-6 lg:px-8">

        {/* ── Hero: header and search ── */}
        <header className="kind-top alg-top min-[1160px]:!mb-12 [@media(min-width:640px)_and_(max-width:1159px)_and_(min-height:481px)]:!mb-10 min-[1160px]:!grid-cols-1">
          <h1 ref={followText} className="text-h1 min-[1160px]:max-w-[40rem]">
            Every <span className="serif-accent text-grad">algorithm</span> worth memorising
          </h1>
          <p className="kind-intro min-[1160px]:max-w-[34rem]">
            Play a lesson step by step and change its input while it runs. Then solve a problem in Python, JavaScript, Java or C++ and run its tests<span className="alg-roomy">, and watch how every solution works</span>. For a course or an interview, free and without an account.
          </p>
          <div className="kind-search flex-wrap !gap-x-4 !gap-y-1">
            <Input
              size="large"
              allowClear
              value={typed}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lessons and problems"
              prefix={<SearchOutlined className="text-ink-3" />}
              className="!min-h-[52px] !max-w-md !rounded-2xl min-[1160px]:!max-w-[400px] !border-line-strong !bg-surface-1 !text-ink-1"
              aria-label="Search lessons and problems"
            />
            <nav aria-label="On this page" className="alg-found-links">
              {[['problems', query ? problems : TOTAL, 'problem'], ['lessons', matching.length, 'lesson']].filter(([, n]) => n !== null).map(([id, n, unit]) => (
                <a key={id} href={`#${id}`} onClick={glide}><span><b>{n.toLocaleString('en-US')}</b> {unit}{n === 1 ? '' : 's'}</span><ArrowDown size={16} aria-hidden /></a>
              ))}
            </nav>
          </div>
        </header>

        <Library query={query} onFound={setProblems} />

        {/* Beside the heading when there is room, otherwise below the problems. It may
            lean into the page margin, but never past the viewport. */}
        <AgenticBuild
          className={`mb-20 h-[260px] min-[1160px]:absolute min-[1160px]:left-[696px] min-[1160px]:right-[var(--lean)] min-[1160px]:top-[calc(var(--nav-bottom)+0.6rem)] min-[1160px]:mb-0 min-[1160px]:h-[312px] ${searching ? 'max-[1159px]:hidden' : ''}`}
          style={{ '--lean': 'calc(-1 * clamp(0px, (100vw - 1200px) / 2 - 24px, 96px))' }}
        />

        {/* ── Where to start (hidden while searching) ── */}
        {!query && featured.length > 0 && (
          <section className="mb-24" aria-labelledby="start-here">
            <h2 id="start-here" className="mb-7 text-h2 font-semibold">
              Good ones to <span className="serif-accent text-grad">start with</span>
            </h2>
            <StartHere topics={featured} />
          </section>
        )}

        {/* ── All lessons, with the filter right above them ── */}
        <section id="lessons" className="alg-anchor" aria-labelledby="lessons-title">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 id="lessons-title" className="text-h2 font-semibold">All <span className="serif-accent text-grad">lessons</span></h2>
            <CountLine count={shown} total={total} unit={TOPIC_UNIT} className="shrink-0" />
          </div>
          <KindRail kind="filter" label="Filter lessons" unit={TOPIC_UNIT} options={options} value={kind} shown={listed} onChange={setKind} panelId="lessons-list" />
          <div id="lessons-list" className="kind-panel">
            {CATEGORIES.map((cat) => {
              const items = grouped[cat] || []
              if (!items.length) return null
              return (
                <section key={cat} className={`mb-20 ${listed === 'all' ? 'cv-auto-lg' : ''}`} aria-label={cat}>
                  <Reveal>
                    <CategoryHead
                      className="mb-6"
                      title={cat}
                      count={items.length}
                      total={TOPICS.filter(t => t.category === cat).length}
                      unit={TOPIC_UNIT}
                      hue={cat === 'Algorithms' ? FILTER_HUES.algos : FILTER_HUES.ds}
                    />
                  </Reveal>
                  <Arrive watch={items}>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-5">
                      {items.map((t) => (
                        <div key={t.slug} data-stay={t.slug} className="h-full">
                          <TopicCard topic={t} row />
                        </div>
                      ))}
                    </div>
                  </Arrive>
                </section>
              )
            })}

            {/* ── Empty state ── */}
            {shown === 0 && (
              <div className="mo-rise grid min-h-[320px] place-items-center content-center gap-6 text-center">
                <p className="text-h3 font-semibold">
                  {query ? <>No lesson is called “{query}”.</> : 'Nothing under this filter.'}
                </p>
                <Button className="!min-h-[48px] !px-6" onClick={() => { setQuery(''); setNamed('all') }}>Show all lessons</Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
