// TechPortal — search NASA's TechTransfer patent + spinoff database.
//
// Composition:
//   1. Hero strip
//   2. Telemetry — result count, currently-showing, unique categories, top category
//   3. Search bar + suggestion chips
//   4. Patent cards (luxe glass, click for full detail modal)
//      The answer holds every match; the cards come in while scrolling.

import { useState, useEffect, useMemo } from 'react'
import { fetchTechTransfer } from '../../api/nasa'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { AutoLoad, Bone, useAutoLoad, useReveal } from '../ui'
import { ModuleHero, StatCard, SectionHeader, FilterChips } from './ModuleShell'
import { Overlay } from '../redesign/motion'

const QUICK_TERMS = ['engine', 'solar', 'propulsion', 'material', 'sensor', 'robot', 'thermal', 'optical']

// technology.nasa.gov sends each patent as a bare array and wraps the matched
// words in <span class="highlight">.
const stripTags = (s = '') => s.replace(/<[^>]+>/g, '').trim()
const parsePatent = (p, i) => ({
  key: `${p[1] || ''}-${i}`,
  id: p[1] || '',
  title: stripTags(p[2]) || 'NASA-developed technology',
  desc: stripTags(p[3]),
  category: stripTags(p[5]),
  center: p[9] || '',
  image: p[10] || '',
  url: p[1] ? `https://technology.nasa.gov/patent/${encodeURIComponent(p[1])}` : '',
})

/* ── Detail Modal ── */
const DetailModal = ({ patent, onClose }) => {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const { id: patentId, category, title, desc, center, url, image } = patent

  return (
    <Overlay>
    <div className="!mt-0 fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={onClose}>
      <div className="luxe-card max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 relative" data-lenis-prevent onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-1/90 border border-gray-700 text-ink-1 hover:bg-surface-2 flex items-center justify-center text-lg transition-colors"
        >
          ×
        </button>

        <div className="mb-4 pr-8">
          <h3 className="text-ink-1 font-bold text-lg sm:text-xl mb-2">{title}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {patentId && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-[11px] tone-eng font-mono">
                {patentId}
              </span>
            )}
            {category && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 text-[11px] tone-tool font-semibold">
                {category}
              </span>
            )}
          </div>
        </div>

        {desc && <p className="text-ink-2 text-sm leading-relaxed mb-4">{desc}</p>}
        {center && <p className="text-ink-3 text-xs mb-4">Developed at NASA {center}</p>}

        {image && (
          <img
            src={image}
            alt={title}
            className="w-full max-h-64 object-contain rounded-lg bg-surface-1 mb-4 border border-line"
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        )}

        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-sky-500/40 bg-sky-500/10 tone-eng text-sm font-semibold hover:bg-sky-500/20 transition-colors"
          >
            View the patent
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        )}
      </div>
    </div>
    </Overlay>
  )
}

const TechPortal = () => {
  const [query, setQuery] = useState('engine')
  const [asked, setAsked] = useState('engine')
  const [selectedPatent, setSelectedPatent] = useState(null)

  const feed = useAutoLoad({
    key: asked, id: (p) => p.key,
    load: async ({ signal }) => {
      const { data, error } = await fetchTechTransfer({ q: asked }, { signal })
      return data?.results ? { items: data.results.map(parsePatent), done: true, meta: { updated: new Date() } } : { error: error || 'No answer' }
    },
  })
  const patents = feed.items
  const loading = feed.busy
  const shown = useReveal(patents, { key: feed.key, step: 12, from: feed })

  // Searches while typing; Enter and the quick terms do not wait.
  const ask = (q) => setAsked(q.trim() || 'engine')
  const typed = useDebouncedValue(query, 500)
  useEffect(() => { ask(typed) }, [typed])
  const onQuick = (q) => { setQuery(q); ask(q) }

  const byCategory = useMemo(() => {
    const m = {}
    patents.forEach(p => { const c = p.category || 'Uncategorised'; m[c] = (m[c] || 0) + 1 })
    return m
  }, [patents])
  const uniqueCategories = Object.keys(byCategory).length
  const topCategory = useMemo(() => {
    const entries = Object.entries(byCategory).sort((a, b) => b[1] - a[1])
    return entries[0]?.[0]
  }, [byCategory])

  return (
    <div className="space-y-6 sm:space-y-8">
      <ModuleHero
        title="Tech Portal"
        subtitle="Search NASA's patent catalogue and spinoff database — real technologies developed for space that are now licensable to industry. Filed as JSON, rendered as cards."
        updated={feed.meta?.updated}
        accent="sky"
        live={false}
      />

      {/* Telemetry */}
      <div>
        <SectionHeader>Live telemetry</SectionHeader>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <StatCard tone="sky"    label="Match count"     value={patents.length} ctx={`for "${query}"`} loading={loading} />
          <StatCard tone="cyan"   label="Showing"         value={shown.items.length} ctx={`of ${patents.length}, scroll for more`} loading={loading} live={false} />
          <StatCard tone="violet" label="Categories"      value={uniqueCategories} ctx="unique research areas" loading={loading} live={false} />
          <StatCard tone="amber"  label="Top category"    value={topCategory ? topCategory.slice(0, 20) : '—'} ctx="most common in results" loading={loading} live={false} />
        </div>
      </div>

      {/* Search */}
      <div>
        <SectionHeader>Search patents</SectionHeader>
        <form onSubmit={(e) => { e.preventDefault(); ask(query) }} className="space-y-3">
          <div className="relative">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try engine, solar, propulsion, sensor…"
              aria-label="Search NASA tech portal"
              className="w-full px-4 py-3 pl-10 bg-surface-1/60 border border-line rounded-xl text-ink-1 text-sm placeholder-gray-500 focus:outline-none focus:border-sky-500/50 transition-colors"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-[10px] text-ink-3 font-mono">tip: results update as you type</p>
        </form>

        <div className="mt-3">
          <FilterChips
            label="Suggested searches"
            options={QUICK_TERMS.map(t => ({ key: t, label: t }))}
            value={query}
            onChange={onQuick}
          />
        </div>
      </div>

      <AutoLoad
        feed={shown} unit={['patent', 'patents']} className="grid grid-cols-1 md:grid-cols-2 gap-3"
        skeleton={<div className="space-y-2 p-4"><Bone className="h-4 w-4/5" /><Bone className="h-3 w-full" /><Bone className="h-3 w-3/5" /><Bone className="h-4 w-24" /></div>}
        empty={
          <div className="luxe-card p-6 text-center">
            <p className="text-ink-2 font-semibold mb-1">No patents match "{asked}"</p>
            <p className="text-ink-3 text-sm">Try one of the suggestion chips above.</p>
          </div>
        }
      >
            {shown.items.map((patent) => {
              const { id: patentId, category, title, desc } = patent
              return (
                <button
                  key={patent.key}
                  onClick={() => setSelectedPatent(patent)}
                  className="w-full text-left luxe-card p-4 hover:border-sky-500/30 transition-[border-color]"
                >
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-sky-500 opacity-70" />
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-ink-1 font-semibold text-sm line-clamp-2 leading-tight mb-1" title={title}>{title}</h4>
                      {desc && <p className="text-ink-2 text-xs line-clamp-2" title={desc}>{desc}</p>}
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {patentId && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-surface-2/80 border border-gray-700 rounded font-mono text-ink-2">
                            {patentId}
                          </span>
                        )}
                        {category && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 tone-tool">
                            {category}
                          </span>
                        )}
                      </div>
                    </div>
                    <svg className="w-4 h-4 text-ink-3 shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </div>
                </button>
              )
            })}
      </AutoLoad>

      {selectedPatent && <DetailModal patent={selectedPatent} onClose={() => setSelectedPatent(null)} />}
    </div>
  )
}

export default TechPortal
