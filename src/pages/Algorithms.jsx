// /algorithms — hub page. Sidebar → per-topic pages live under
// /algorithms/:slug and reuse <TopicShell />.
//
// Sections:
//   1. Header — SplitHeading + intro + live count, with a small
//      swarm building algorithm shapes beside it (effects/agentic-build)
//   2. Featured picks — 6 curated cards at a glance
//   3. Data Structures grid  (I in the spec)
//   4. Algorithms grid       (II in the spec)
//
// The single source of truth for every card is
// src/components/algorithms/topics.js — updating that file surfaces
// the new topic here + in the shell sidebar + in the mobile chip bar.
//
// No `/api/*` fetches — every topic runs in the browser.

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Input } from 'antd'
import { SearchOutlined, ArrowRightOutlined } from '@ant-design/icons'
import {
  TOPICS,
  TOPICS_BY_SLUG,
  CATEGORIES,
  FILTERS,
  FEATURED_SLUGS,
} from '../components/algorithms'
import Reveal from '../components/redesign/motion/Reveal'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import CategoryHead from '../components/redesign/ui/CategoryHead'
import { CountLine } from '../components/redesign/ui/CountRoll'
import AgenticBuild from '../components/effects/agentic-build'
import { Arrive } from '../components/redesign/motion'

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

function TopicCard({ topic }) {
  const hue = CATEGORY_HUES[topic.category] || 'var(--accent)'
  return (
    <GlassCard
      as={Link}
      to={`/algorithms/${topic.slug}`}
      hue={hue}
      className="flex h-full min-w-0 flex-col p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span aria-hidden className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: hue }} />
          <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-3 truncate">
            {topic.category === 'Data Structures' ? 'DS' : 'ALGO'}
          </p>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-md border border-line bg-surface-2 text-ink-2 shrink-0">
          {topic.complexity}
        </span>
      </div>
      <h3 className="text-[15px] font-semibold text-ink-1 leading-tight mb-1.5 break-words">
        {topic.title}
      </h3>
      <p className="text-body text-ink-2 leading-relaxed break-words mb-3">
        {topic.summary}
      </p>
      <span className="mt-auto text-[11px] font-mono text-ink-3 group-hover:text-accent transition-colors flex items-center gap-1">
        Open <ArrowRightOutlined className="text-[10px] transition-transform group-hover:translate-x-0.5" />
      </span>
    </GlassCard>
  )
}

function FeaturedCard({ topic }) {
  return (
    <GlassCard
      as={Link}
      to={`/algorithms/${topic.slug}`}
      className="flex h-full min-w-0 flex-col p-5 min-h-[168px]"
    >
      <div className="flex-1 min-w-0">
        <p className="eyebrow text-accent">Featured</p>
        <h3 className="mt-2 text-lg font-semibold text-ink-1 leading-tight break-words">{topic.title}</h3>
        <p className="mt-1.5 text-body text-ink-2 leading-relaxed break-words">
          {topic.summary}
        </p>
      </div>
      <div className="mt-4 flex items-center justify-between text-[11px] font-mono">
        <span className="text-ink-3">{topic.complexity}</span>
        <span className="text-ink-2 group-hover:text-accent transition-colors flex items-center gap-1">
          Open <ArrowRightOutlined className="text-[10px] transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </GlassCard>
  )
}

export default function Algorithms() {
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')

  useEffect(() => { document.title = 'Algorithms · Sid' }, [])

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
    const filter = FILTERS.find(f => f.key === activeFilter)
    return filter?.match ? matching.filter(filter.match) : matching
  }, [matching, activeFilter])
  const options = useMemo(() => FILTERS.map(f => ({
    key: f.key,
    label: f.label,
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
    <div className="relative isolate min-h-screen bg-bg text-ink-1 pt-28 pb-16">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)']} />
      <div className="mx-auto max-w-container px-4 sm:px-6 lg:px-8">

        {/* ── Hero: header, search, and the swarm beside them ── */}
        <div className="relative">
          <header className="mb-8 min-[1160px]:mb-12">
            <SplitHeading
              as="h1"
              className="text-h1 font-semibold tracking-tight text-ink-1"
              text="Every *algorithm* worth memorising"
              animateOnMount
            />
            <Reveal>
              <p className="mt-5 max-w-2xl text-body sm:text-base text-ink-2 leading-relaxed">
                A hands-on tour of every data structure and algorithm worth memorising —
                each one with a scrubbable animation, KaTeX-typeset proofs,
                an annotated pseudocode block, and a real-world use case so the abstraction sticks.
              </p>
            </Reveal>
          </header>

          {/* Beside the heading when there is room, otherwise right under it, so it
              is on the first screen of a phone too. It may lean into the page
              margin, but never past the viewport. */}
          <AgenticBuild
            className="mb-10 h-[260px] min-[1160px]:absolute min-[1160px]:-top-7 min-[1160px]:left-[696px] min-[1160px]:right-[var(--lean)] min-[1160px]:mb-0 min-[1160px]:h-[312px]"
            style={{ '--lean': 'calc(-1 * clamp(0px, (100vw - 1200px) / 2 - 24px, 96px))' }}
          />

          {/* ── Search + category row ── */}
          <Reveal className="mb-14">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Input
                size="large"
                allowClear
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search topics — dijkstra, sorting, DP…"
                prefix={<SearchOutlined className="text-ink-3" />}
                className="!min-h-[44px] !max-w-md !bg-surface-1 !border-line !text-ink-1 !rounded-full"
                aria-label="Search topics"
              />
              <CountLine count={shown} total={total} unit={TOPIC_UNIT} className="shrink-0" />
            </div>
            {/* below the swarm, so it can use the full width */}
            <CategoryRail label="Filter topics" unit={TOPIC_UNIT} options={options} value={activeFilter} onChange={setActiveFilter} className="mt-5 min-[1160px]:mt-20" />
          </Reveal>
        </div>

        {/* ── Featured strip (hidden while searching) ── */}
        {!query && activeFilter === 'all' && featured.length > 0 && (
          <section className="cv-auto mb-14" aria-label="Featured picks">
            <Reveal>
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-5">
                <h2 className="text-h2 font-semibold tracking-tight text-ink-1">
                  Featured <span className="serif-accent text-grad">picks</span>
                </h2>
                <p className="count-line"><span className="font-semibold text-ink-1">{featured.length}</span> to start with</p>
              </div>
            </Reveal>
            <Arrive>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {featured.map((t) => (
                <div key={t.slug} className="h-full">
                  <FeaturedCard topic={t} />
                </div>
              ))}
            </div>
            </Arrive>
          </section>
        )}

        {/* ── Category grids ── */}
        {CATEGORIES.map((cat) => {
          const items = grouped[cat] || []
          if (!items.length) return null
          return (
            <section key={cat} className="cv-auto-lg mb-16" aria-label={cat}>
              <Reveal>
                <CategoryHead
                  className="mb-6"
                  titleClass="text-h2"
                  title={cat}
                  count={items.length}
                  total={TOPICS.filter(t => t.category === cat).length}
                  unit={TOPIC_UNIT}
                  hue={cat === 'Algorithms' ? FILTER_HUES.algos : FILTER_HUES.ds}
                />
              </Reveal>
              <Arrive watch={items}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {items.map((t) => (
                  <div key={t.slug} className="h-full">
                    <TopicCard topic={t} />
                  </div>
                ))}
              </div>
              </Arrive>
            </section>
          )
        })}

        {/* ── Empty state ── */}
        {shown === 0 && (
          <div className="mo-rise text-center py-16 rounded-card border border-line bg-surface-1">
            <p className="text-ink-2 text-body mb-3">
              No topics match <span className="text-ink-1">"{query}"</span>.
            </p>
            <button
              type="button"
              onClick={() => { setQuery(''); setActiveFilter('all') }}
              className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink-1 transition-colors hover:border-accent"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
