// NASAMediaSearch — search the NASA Image & Video Library (~140k assets).
//
// Composition:
//   1. Hero strip
//   2. Telemetry — total results, currently loaded, media type, top center
//   3. Search bar + suggestion chips + media-type toggle
//   4. Masonry grid of result cards
//   5. Detail modal — HD image + full description + keywords + credit

import { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchMediaSearch, fetchMediaAsset } from '../../api/nasa'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { AutoLoad, Bone, useAutoLoad } from '../ui'
import { ModuleHero, StatCard, SectionHeader, FilterChips } from './ModuleShell'
import { Overlay } from '../redesign/motion'

const SUGGESTIONS = ['nebula', 'mars', 'hubble', 'earth', 'saturn', 'jupiter', 'astronaut', 'apollo', 'galaxy', 'space station']

// Each result lists the same asset in several sizes, tagged by `rel`.
const linkOf = (item, rel) => item?.links?.find(l => l.rel === rel)?.href
const thumbOf = (item) => linkOf(item, 'preview') || item?.links?.[0]?.href
// The size of the picture, so its card has its height before the picture is here.
const shapeOf = (item) => {
  const { width, height } = item.links.find(l => l.width && l.height && l.rel === 'preview') || item.links.find(l => l.width && l.height) || {}
  return { aspectRatio: width ? `${width} / ${height}` : '4 / 3' }
}

const PAGE = 24
const REACH = 10_000 // the library answers no further than this

const DetailModal = ({ item, onClose }) => {
  const data = item?.data?.[0]
  const isVideo = data?.media_type === 'video'
  const thumb = thumbOf(item)
  const [clip, setClip] = useState(null) // { play, hd } once the video's file list is in

  useEffect(() => {
    if (!isVideo) return
    const controller = new AbortController()
    fetchMediaAsset(data.nasa_id, { signal: controller.signal }).then(({ data: files }) => {
      const mp4 = files.filter(f => /\.mp4$/i.test(f))
      if (!mp4.length) return
      const pick = (size) => mp4.find(f => f.includes(`~${size}.`))
      setClip({ play: pick('medium') || pick('small') || pick('mobile') || mp4[0], hd: pick('orig') || pick('large') || mp4[0] })
    })
    return () => controller.abort()
  }, [isVideo, data?.nasa_id])

  const image = item?.links?.find(l => l.rel === 'alternate' && /~(large|medium)\./.test(l.href))?.href || thumb
  const original = linkOf(item, 'canonical') // sometimes a TIFF, which browsers can't show
  const link = isVideo ? clip?.hd : (/\.(jpe?g|png|gif|webp)$/i.test(original) ? original : image)

  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  if (!data) return null

  return (
    <Overlay>
    <div className="!mt-0 fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={onClose}>
      <div className="luxe-card max-w-4xl w-full max-h-[92vh] overflow-y-auto relative" data-lenis-prevent onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-surface-1/90 border border-gray-700 text-ink-1 hover:bg-surface-2 flex items-center justify-center text-lg transition-colors"
        >
          ×
        </button>

        {clip ? (
          <video src={clip.play} poster={thumb} controls playsInline className="w-full max-h-[55vh] bg-black rounded-t-2xl" />
        ) : image && (
          <img src={image} alt={data.title} className="w-full max-h-[55vh] object-contain bg-bg rounded-t-2xl" />
        )}

        <div className="p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-ink-1 font-bold text-lg sm:text-xl mb-2">{data.title}</h3>
            <div className="flex flex-wrap items-center gap-2">
              {data.date_created && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 text-[11px] tone-eng font-mono">
                  {new Date(data.date_created).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </span>
              )}
              {data.center && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-[11px] tone-game font-semibold">
                  NASA {data.center}
                </span>
              )}
              {data.media_type && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-gray-700 bg-surface-1/60 text-[11px] text-ink-2 font-mono">
                  {data.media_type}
                </span>
              )}
            </div>
          </div>

          {data.description && (
            <p className="text-ink-2 text-sm leading-relaxed">{data.description}</p>
          )}

          {data.keywords?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {data.keywords.slice(0, 18).map(kw => (
                <span key={kw} className="px-2 py-0.5 bg-surface-2/80 border border-gray-700/50 text-ink-2 text-[10px] font-mono rounded">{kw}</span>
              ))}
            </div>
          )}

          {(data.photographer || data.secondary_creator) && (
            <div className="text-ink-3 text-xs space-y-0.5">
              {data.photographer && <p>Photographer: <span className="text-ink-2">{data.photographer}</span></p>}
              {data.secondary_creator && <p>Credit: <span className="text-ink-2">{data.secondary_creator}</span></p>}
            </div>
          )}

          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 tone-eng text-sm font-semibold hover:bg-cyan-500/20 transition-colors"
            >
              {isVideo ? 'Open HD video' : 'Open HD asset'}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
    </Overlay>
  )
}

const NASAMediaSearch = () => {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || 'nebula')
  const [mediaType, setMediaType] = useState('image')
  const [asked, setAsked] = useState(query.trim())
  const [selectedItem, setSelectedItem] = useState(null)

  const feed = useAutoLoad({
    key: `${mediaType}|${asked}`, id: (item) => item.data[0].nasa_id, endless: true,
    load: async ({ page, signal }) => {
      const { data, error } = await fetchMediaSearch({ q: asked, media_type: mediaType, page, page_size: PAGE }, { signal })
      if (!data?.collection) return { error: error || 'No answer' }
      const hits = data.collection.metadata?.total_hits || 0
      const done = page * PAGE >= Math.min(hits, REACH)
      return {
        items: (data.collection.items || []).filter(item => item.data?.[0] && thumbOf(item)),
        total: done ? null : hits, // some have no picture, so the end counts what is shown
        done,
        meta: { hits, updated: new Date() },
      }
    },
  })
  const results = feed.items
  const totalHits = feed.meta?.hits
  const first = feed.busy && !results.length

  // Searches while typing; Enter and the suggestions do not wait.
  const ask = (q) => { if (q.trim()) setAsked(q.trim()) }
  const typed = useDebouncedValue(query, 400)
  useEffect(() => { ask(typed) }, [typed])
  const onSuggest = (s) => { setQuery(s); ask(s) }

  // Top NASA center in the currently-loaded results (fun bonus telemetry)
  const topCenter = useMemo(() => {
    if (!results.length) return null
    const counts = {}
    results.forEach(r => {
      const c = r.data?.[0]?.center
      if (c) counts[c] = (counts[c] || 0) + 1
    })
    const [center] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || []
    return center
  }, [results])

  return (
    <div className="space-y-6 sm:space-y-8">
      <ModuleHero
        title="Media Library"
        subtitle="Search the full NASA Image & Video Library — hundreds of thousands of stills and clips from every mission, telescope, and centre. Click any card for the HD version."
        updated={feed.meta?.updated}
        accent="blue"
      />

      {/* Telemetry */}
      <div>
        <SectionHeader>Live telemetry</SectionHeader>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <StatCard tone="blue"    label="Match count" value={totalHits ? totalHits.toLocaleString() : '—'} ctx={`for "${query}"`} loading={first} />
          <StatCard tone="cyan"    label="Loaded"      value={results.length}  ctx="scroll for more"    loading={first} />
          <StatCard tone="violet"  label="Media type"  value={mediaType[0].toUpperCase() + mediaType.slice(1)} ctx="image or video"     loading={false} />
          <StatCard tone="emerald" label="Top centre"  value={topCenter || '—'} ctx="most-represented NASA facility" loading={first} />
        </div>
      </div>

      {/* Search + filters */}
      <div>
        <SectionHeader>Search the archive</SectionHeader>
        <form onSubmit={(e) => { e.preventDefault(); ask(query) }} className="space-y-3">
          <div className="relative">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try nebula, hubble, saturn, apollo…"
              aria-label="Search NASA media library"
              className="w-full px-4 py-3 pl-10 bg-surface-1/60 border border-line rounded-xl text-ink-1 text-sm placeholder-gray-500 focus:outline-none focus:border-blue-500/50 transition-colors"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <p className="text-[10px] text-ink-3 font-mono">tip: search updates as you type — press Enter for the exact match</p>
        </form>

        <div className="mt-4 space-y-3">
          <FilterChips
            label="Suggested searches"
            options={SUGGESTIONS.map(s => ({ key: s, label: s }))}
            value={query}
            onChange={onSuggest}
          />
          <FilterChips
            label="Kind of media"
            options={[
              { key: 'image', label: 'Images' },
              { key: 'video', label: 'Videos' },
            ]}
            value={mediaType}
            onChange={setMediaType}
          />
        </div>
      </div>

      <AutoLoad
        feed={feed} how="photo" layout="masonry" first={12}
        className="gap-3 [--cols:2] sm:[--cols:3] lg:[--cols:4]"
        unit={mediaType === 'video' ? ['video', 'videos'] : ['image', 'images']}
        skeleton={<Bone className="aspect-[4/3] w-full" />}
        empty={
          <div className="luxe-card p-6 text-center">
            <p className="text-ink-2 font-semibold mb-1">No matches for "{asked}"</p>
            <p className="text-ink-3 text-sm">Try a broader term or one of the suggestion chips above.</p>
          </div>
        }
      >
            {results.map((item) => {
              const data = item.data[0]
              const link = thumbOf(item)
              return (
                <button
                  key={data.nasa_id}
                  onClick={() => setSelectedItem(item)}
                  className="w-full group relative rounded-xl overflow-hidden border border-line hover:border-blue-500/40 transition-[border-color] duration-300 block text-left"
                >
                  <img
                    src={link}
                    alt={data.title}
                    style={shapeOf(item)}
                    className="w-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    loading="lazy"
                    onError={(e) => { e.currentTarget.style.display = 'none' }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div data-theme="dark" className="absolute bottom-0 inset-x-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <p className="text-ink-1 text-xs font-semibold line-clamp-2" title={data.title}>{data.title}</p>
                    {data.date_created && (
                      <p className="text-ink-2 text-[10px] mt-1 font-mono">{new Date(data.date_created).getFullYear()}</p>
                    )}
                  </div>
                </button>
              )
            })}
      </AutoLoad>

      {selectedItem && <DetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />}
    </div>
  )
}

export default NASAMediaSearch
