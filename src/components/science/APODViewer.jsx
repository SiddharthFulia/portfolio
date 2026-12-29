// APODViewer — Astronomy Picture of the Day.
//
// Composition (matches the Cosmos hub aesthetic):
//   1. Hero strip with gradient title + subtitle
//   2. Live stats — image date, media type, copyright, days-since-launch
//   3. Date navigator — Prev / Next / Today / Random (chips + date picker)
//   4. Large image (or embedded video) with click-to-zoom
//   5. Title + copyright chip + explanation

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { fetchAPOD } from '../../api/nasa'
import { LuxeLoader } from '../loaders'
import { ModuleHero, StatCard, SectionHeader, FriendlyError } from './ModuleShell'
import { Overlay, Result } from '../redesign/motion'
import GestureHint from '../ui/GestureHint'

const APOD_FIRST = '1995-06-16'
const APOD_START = Date.parse(APOD_FIRST)

// NASA publishes on US Eastern time, so "today" follows that clock.
const apodToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const shiftDate = (date, days) =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)

/* ── Fullscreen modal with wheel-zoom + drag-pan ── */
const ImageModal = ({ src, title, onClose }) => {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragging = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })
  const rootRef = useRef(null)

  // Attached by hand: React's onWheel is passive, so it can't stop the page
  // behind from scrolling.
  useEffect(() => {
    const el = rootRef.current
    const onWheel = (e) => {
      e.preventDefault()
      setZoom(z => Math.max(0.5, Math.min(5, z + (e.deltaY > 0 ? -0.2 : 0.2))))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  useEffect(() => {
    const handler = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <Overlay>
    <div
      ref={rootRef}
      data-theme="dark"
      data-lenis-prevent
      className="!mt-0 fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 z-50 w-10 h-10 rounded-full bg-surface-2/80 text-ink-1 hover:bg-gray-700 flex items-center justify-center text-xl font-bold transition-colors"
      >
        ×
      </button>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-surface-1 rounded-full px-4 py-2 border border-line">
        <button onClick={(e) => { e.stopPropagation(); setZoom(z => Math.max(0.5, z - 0.3)) }} className="text-ink-1 hover:opacity-80 text-lg font-bold">−</button>
        <span className="text-ink-2 text-sm min-w-[3rem] text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <button onClick={(e) => { e.stopPropagation(); setZoom(z => Math.min(5, z + 0.3)) }} className="text-ink-1 hover:opacity-80 text-lg font-bold">+</button>
        <button onClick={(e) => { e.stopPropagation(); setZoom(1); setPan({ x: 0, y: 0 }) }} className="text-ink-2 hover:text-ink-1 text-xs ml-2">reset</button>
      </div>

      <div
        className="max-w-[92vw] max-h-[92vh] cursor-grab active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => { dragging.current = true; lastPos.current = { x: e.clientX, y: e.clientY } }}
        onMouseMove={(e) => {
          if (!dragging.current) return
          setPan(p => ({ x: p.x + (e.clientX - lastPos.current.x), y: p.y + (e.clientY - lastPos.current.y) }))
          lastPos.current = { x: e.clientX, y: e.clientY }
        }}
        onMouseUp={() => { dragging.current = false }}
        onMouseLeave={() => { dragging.current = false }}
      >
        <img
          src={src}
          alt={title}
          className="max-w-full max-h-[88vh] object-contain rounded-lg select-none"
          style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)` }}
          draggable={false}
        />
      </div>

      <p className="absolute top-4 left-4 text-ink-1/80 text-sm font-medium max-w-xs truncate" title={title}>{title}</p>
    </div>
    </Overlay>
  )
}

const APODViewer = () => {
  const [date, setDate] = useState(apodToday)
  const [apod, setApod] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const pictureRef = useRef(null)
  const [pictureUp, setPictureUp] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [updated, setUpdated] = useState(null)
  const abortRef = useRef(null)

  const loadAPOD = useCallback(async (selectedDate) => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    const { data, error: err } = await fetchAPOD({ date: selectedDate }, { signal: controller.signal })

    if (controller.signal.aborted) return
    if (err) { setError(err); setLoading(false); return }
    if (data) { setApod(data); setExpanded(false); setUpdated(new Date()) }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadAPOD(date)
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [date, loadAPOD])

  const today = apodToday()
  const goRandom = () => {
    const days = Math.floor((Date.parse(today) - APOD_START) / 86_400_000)
    setDate(shiftDate(APOD_FIRST, Math.floor(Math.random() * (days + 1))))
  }
  const goPrev = () => { if (date > APOD_FIRST) setDate(shiftDate(date, -1)) }
  const goNext = () => { if (date < today) setDate(shiftDate(date, 1)) }

  const daysArchived = useMemo(() => {
    return Math.floor((Date.now() - APOD_START) / 86_400_000)
  }, [])

  const first = loading && !apod
  const isToday = date === today
  const isFuture = date > today

  return (
    <div className="space-y-6 sm:space-y-8">
      <ModuleHero
        title="Picture of the Day"
        subtitle="A different astronomy image or photo, curated by NASA astronomers every day since June 1995. Browse three decades of the universe, one frame at a time."
        updated={updated}
        accent="amber"
      />

      {/* Telemetry */}
      <div>
        <SectionHeader>Live telemetry</SectionHeader>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <StatCard
            tone="amber" label="Selected date"
            value={date} ctx={isToday ? 'today' : isFuture ? 'future — no data' : 'archive'}
            loading={first}
          />
          <StatCard
            tone="cyan" label="Media type"
            value={apod?.media_type ? apod.media_type[0].toUpperCase() + apod.media_type.slice(1) : '—'}
            ctx={apod?.media_type === 'video' ? 'external video' : 'still image'}
            loading={first}
          />
          <StatCard
            tone="emerald" label="Credit"
            value={apod?.copyright ? apod.copyright.split(/[,\n]/)[0].trim().slice(0, 24) : 'Public domain'}
            ctx="attribution as provided"
            loading={first}
          />
          <StatCard
            tone="violet" label="Days archived"
            value={daysArchived.toLocaleString()} ctx="since 1995-06-16"
            loading={false} live={false}
          />
        </div>
      </div>

      {/* Date navigator */}
      <div>
        <SectionHeader>Browse the archive</SectionHeader>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={goPrev} className="luxe-press tap-44 px-3 py-2 rounded-full text-xs font-semibold border border-line bg-surface-1/40 text-ink-2 hover:border-gray-700 hover:text-ink-1 transition-colors">
            ← Prev
          </button>
          <div className="relative">
            <input
              type="date"
              value={date}
              min="1995-06-16"
              max={today}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              aria-label="APOD date"
              className="px-3 py-2 bg-surface-1/60 border border-line rounded-full text-ink-1 text-xs sm:text-sm font-mono focus:outline-none focus:border-amber-500/50 transition-colors"
            />
          </div>
          <button onClick={goNext} disabled={date >= today} className="luxe-press tap-44 px-3 py-2 rounded-full text-xs font-semibold border border-line bg-surface-1/40 text-ink-2 hover:border-gray-700 hover:text-ink-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            Next →
          </button>
          <button onClick={() => setDate(today)} className="luxe-press tap-44 px-3 py-2 rounded-full text-xs font-semibold border border-amber-500/40 bg-amber-500/10 tone-ai hover:bg-amber-500/20 transition-colors">
            Today
          </button>
          <button onClick={goRandom} className="luxe-press tap-44 px-3 py-2 rounded-full text-xs font-semibold border border-fuchsia-500/40 bg-fuchsia-500/10 tone-tool hover:bg-fuchsia-500/20 transition-colors">
            Random
          </button>
          <span className="text-[10px] text-ink-3 ml-auto font-mono">tip: pick any day since 1995</span>
        </div>
      </div>

      <FriendlyError error={error} onRetry={() => loadAPOD(date)} />

      {first && (
        <div className="py-16 flex items-center justify-center">
          <LuxeLoader variant="cosmos" size="lg" label="fetching the cosmos…" />
        </div>
      )}

      {!error && apod && (
        <Result on={Date.parse(apod.date)} how="side" quiet>
        <div className="luxe-card overflow-hidden" data-mo-wait={loading} aria-busy={loading}>
          {apod.media_type === 'image' ? (
            <div ref={pictureRef} className="relative group cursor-zoom-in overflow-hidden" onClick={() => setShowModal(true)}>
              <Result on={apod.url} how="focus">
              <img
                onLoad={() => setPictureUp(true)}
                src={apod.hdurl || apod.url}
                alt={apod.title}
                className="w-full max-h-[70vh] object-contain bg-bg"
                loading="lazy"
              />
              </Result>
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              <GestureHint
                id="apod-zoom" of={pictureRef} steps={['tap']} over
                say="Click the picture to see it full size." sayTouch="Tap the picture to see it full size."
                ready={pictureUp && !showModal}
                act={() => pictureRef.current?.querySelector('img').animate(
                  [{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }],
                  { duration: 900, easing: 'ease-in-out' },
                )}
              />
            </div>
          ) : (
            <div className="aspect-video bg-bg">
              <iframe
                src={apod.url}
                title={apod.title}
                className="w-full h-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            </div>
          )}

          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-bold text-ink-1">{apod.title}</h2>
              <span className="shrink-0 px-3 py-1 bg-amber-500/10 tone-ai text-xs font-mono rounded-full border border-amber-500/30">
                {apod.date}
              </span>
            </div>

            {apod.copyright && (
              <p className="text-ink-3 text-xs">Credit: {apod.copyright}</p>
            )}

            <p className={`text-ink-2 text-sm leading-relaxed ${!expanded && apod.explanation?.length > 300 ? 'line-clamp-4' : ''}`}>
              {apod.explanation}
            </p>

            {apod.explanation && apod.explanation.length > 300 && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="tone-ai hover:opacity-80 text-sm font-semibold transition-colors"
              >
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </div>
        </div>
        </Result>
      )}

      {showModal && apod?.media_type === 'image' && (
        <ImageModal
          src={apod.hdurl || apod.url}
          title={apod.title}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  )
}

export default APODViewer
