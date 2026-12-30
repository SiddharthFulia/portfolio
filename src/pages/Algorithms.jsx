// /algorithms — hub page. Sidebar → per-topic pages live under
// /algorithms/:slug and reuse <TopicShell />.
//
// Sections:
//   1. Header with a small swarm building algorithm shapes beside it
//      (effects/agentic-build), search and the row of kinds. A press shows that
//      kind right below the row; /algorithms#graphs names it
//   2. "All" opens with six topics to start with, beside one large picture that
//      follows what you point at
//   3. The topics by category, each with the picture of its own drawing
//      (public/media/algorithms-<slug>, see scripts/capture-media.mjs)
//
// The single source of truth for every card is
// src/components/algorithms/topics.js — updating that file surfaces
// the new topic here + in the shell sidebar + in the mobile chip bar.
//
// No `/api/*` fetches — every topic runs in the browser.

import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Input } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import {
  TOPICS,
  TOPICS_BY_SLUG,
  CATEGORIES,
  FILTERS,
  FEATURED_SLUGS,
} from '../components/algorithms'
import { Button } from '../components/ui'
import Reveal from '../components/redesign/motion/Reveal'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import KindRail from '../components/redesign/ui/KindRail'
import CategoryHead from '../components/redesign/ui/CategoryHead'
import { CountLine } from '../components/redesign/ui/CountRoll'
import AgenticBuild from '../components/effects/agentic-build'
import { Arrive } from '../components/redesign/motion'
import { Stage } from '../components/redesign/nav/workbench/pictures'
import { useSiteTheme } from '../components/redesign/theme'
import { useKindAndSearch } from '../hooks/useKind'
import '../styles/bench.css'
import { followText } from '../components/effects/follow-text'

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
const TOPIC_UNIT = ['topic', 'topics']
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
function TopicCard({ topic, row = false }) {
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
}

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

export default function Algorithms() {
  const { kind, setKind, query, search } = useKindAndSearch(KINDS)
  const shown = useDeferredValue(kind) // the row answers at once, the cards when they are built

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
    const filter = FILTERS.find(f => f.key === shown)
    return filter?.match ? matching.filter(filter.match) : matching
  }, [matching, shown])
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

  const opening = !query.trim() && shown === 'all'

  return (
    <div className="bench relative isolate min-h-screen bg-bg pb-16 text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="kind-page relative mx-auto max-w-container px-4 sm:px-6 lg:px-8">

        {/* ── Hero: header and search, and the swarm beside them ── */}
        <header className="kind-top min-[1160px]:!grid-cols-1">
          <h1 ref={followText} className="text-h1 min-[1160px]:max-w-[40rem]">
            Every <span className="serif-accent text-grad">algorithm</span> worth memorising
          </h1>
          <p className="kind-intro min-[1160px]:max-w-[34rem]">
            Play each one step by step, change its input while it runs, and read the same idea as code in five languages.
          </p>
          <div className="kind-search">
            <Input
              size="large"
              allowClear
              value={query}
              onChange={(e) => search(e.target.value)}
              placeholder="Search topics, e.g. dijkstra"
              prefix={<SearchOutlined className="text-ink-3" />}
              className="!min-h-[52px] !max-w-md !rounded-2xl !border-line-strong !bg-surface-1 !text-ink-1"
              aria-label="Search topics"
            />
            <CountLine count={filtered.length} total={TOPICS.length} unit={TOPIC_UNIT} className="shrink-0" />
          </div>
        </header>

        <KindRail kind="filter" label="Kinds of topics" unit={TOPIC_UNIT} options={options} value={kind} shown={shown} onChange={setKind} panelId="topics" />
        <div id="topics" className="kind-panel">
          {/* Beside the heading when there is room, otherwise it opens the list. It
              may lean into the page margin, but never past the viewport. */}
          <AgenticBuild
            className={`mb-10 h-[260px] min-[1160px]:absolute min-[1160px]:left-[696px] min-[1160px]:right-[var(--lean)] min-[1160px]:top-[calc(var(--nav-bottom)+0.6rem)] min-[1160px]:mb-0 min-[1160px]:h-[312px] ${opening ? '' : 'max-[1159px]:hidden'}`}
            style={{ '--lean': 'calc(-1 * clamp(0px, (100vw - 1200px) / 2 - 24px, 96px))' }}
          />

          {/* ── Where to start ── */}
          {opening && featured.length > 0 && (
            <section className="mb-24" aria-labelledby="start-here">
              <h2 id="start-here" className="mb-7 text-h2 font-semibold">
                Good ones to <span className="serif-accent text-grad">start with</span>
              </h2>
              <StartHere topics={featured} />
            </section>
          )}

          {/* ── The topics, category by category ── */}
          {CATEGORIES.map((cat) => {
            const items = grouped[cat] || []
            if (!items.length) return null
            return (
              <section key={cat} className={`mb-20 ${opening ? 'cv-auto-lg' : ''}`} aria-label={cat}>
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
          {filtered.length === 0 && (
            <div className="mo-rise grid min-h-[320px] place-items-center content-center gap-6 text-center">
              <p className="text-h3 font-semibold">
                {query ? <>Nothing here is called “{query}”.</> : 'Nothing under this filter.'}
              </p>
              <Button className="!min-h-[48px] !px-6" onClick={() => { search(''); setKind('all') }}>Show all topics</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
