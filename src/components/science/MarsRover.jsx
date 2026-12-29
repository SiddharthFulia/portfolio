// MarsRover — newest navigation-camera photos from Curiosity and Perseverance,
// read from NASA's public raw-image feeds (the old Mars Rover Photos API was
// retired). Fetched by the browser: both feeds are keyless and allow it.

import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { fetchMarsPhotos, formatNumber } from '../../api/nasa'
import { LuxeLoader } from '../loaders'
import { ModuleHero, StatCard, SectionHeader, FilterChips, FriendlyError } from './ModuleShell'
import { Arrive, Overlay } from '../redesign/motion'

const ROVERS = [
  { key: 'curiosity',    label: 'Curiosity',    place: 'Gale Crater',   landed: '6 Aug 2012' },
  { key: 'perseverance', label: 'Perseverance', place: 'Jezero Crater', landed: '18 Feb 2021' },
]

const dayOf = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

const PhotoModal = ({ photo, onClose }) => {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <Overlay>
    <div className="!mt-0 fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={photo.title} className="luxe-card max-w-4xl w-full max-h-[92vh] overflow-y-auto relative" data-lenis-prevent onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 w-11 h-11 rounded-full bg-surface-1/90 border border-gray-700 text-ink-1 hover:bg-surface-2 flex items-center justify-center text-lg transition-colors"
        >
          ×
        </button>
        <img src={photo.large} alt={photo.title} className="w-full max-h-[70vh] object-contain bg-bg rounded-t-2xl" />
        <div className="p-5 sm:p-6">
          <h3 className="text-ink-1 font-bold text-lg mb-1">{photo.title}</h3>
          <p className="text-ink-2 text-sm">Taken {dayOf(photo.date)} (UTC), {photo.credit}</p>
        </div>
      </div>
    </div>
    </Overlay>
  )
}

const MarsRover = () => {
  const [rover, setRover] = useState('curiosity')
  const [photos, setPhotos] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [updated, setUpdated] = useState(null)
  const [open, setOpen] = useState(null)
  const abortRef = useRef(null)

  const load = useCallback(async (name, pg) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    const { data, error: err } = await fetchMarsPhotos(name, pg, { signal: controller.signal })
    if (controller.signal.aborted) return
    setLoading(false)
    if (err) { setError(err); return }
    setPhotos(prev => (pg ? [...prev, ...data.photos] : data.photos))
    setTotal(data.total)
    setPage(pg)
    setUpdated(new Date())
  }, [])

  useEffect(() => {
    setPhotos([])
    load(rover, 0)
    return () => abortRef.current?.abort()
  }, [rover, load])

  const info = ROVERS.find(r => r.key === rover)
  const newest = photos[0]
  const first = loading && !newest

  return (
    <div className="space-y-6 sm:space-y-8">
      <ModuleHero
        title="Mars Rovers"
        subtitle="What the two working rovers saw most recently. These are raw navigation-camera frames, published by NASA as they arrive from Mars."
        updated={updated}
        accent="red"
      />

      <div>
        <SectionHeader>Choose a rover</SectionHeader>
        <FilterChips label="Rover" options={ROVERS} value={rover} onChange={setRover} />
      </div>

      <div>
        <SectionHeader>Latest from {info.label}</SectionHeader>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
          <StatCard tone="red"     label="Newest photo"  value={newest ? dayOf(newest.date) : '—'} ctx="date taken, UTC" loading={first} />
          <StatCard tone="orange"  label="Martian day"   value={newest ? `Sol ${formatNumber(newest.sol)}` : '—'} ctx={`since landing on ${info.landed}`} loading={first} />
          <StatCard tone="emerald" label="Location"      value={info.place} ctx="landing site" live={false} />
          <StatCard tone="violet"  label="Photos"        value={total ? formatNumber(total) : '—'} ctx="in this feed so far" loading={first} />
        </div>
      </div>

      <FriendlyError error={error} onRetry={() => load(rover, photos.length ? page + 1 : 0)} />

      {first && (
        <div className="py-16 flex items-center justify-center">
          <LuxeLoader variant="cosmos" size="lg" label="calling Mars…" />
        </div>
      )}

      {photos.length > 0 && (
        <>
          <Arrive how="photo" watch={photos}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {photos.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => setOpen(p)}
                className="group rounded-xl overflow-hidden border border-line hover:border-line-strong transition-colors text-left bg-surface-1"
              >
                <img src={p.thumb} alt={p.title} className="w-full aspect-[4/3] object-cover bg-surface-2" loading="lazy" />
                <span className="block px-3 py-2 text-caption text-ink-2">
                  Sol {formatNumber(p.sol)} <span className="text-ink-3">· {dayOf(p.date)}</span>
                </span>
              </button>
            ))}
          </div>
          </Arrive>

          {photos.length < total && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => load(rover, page + 1)}
                disabled={loading}
                className="luxe-press tap-44 px-6 py-3 rounded-xl border border-line bg-surface-1/60 text-ink-2 hover:border-gray-700 hover:text-ink-1 transition-colors disabled:opacity-40 text-sm font-semibold"
              >
                {loading ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}

      <p className="text-ink-3 text-sm">
        Looking for the older rovers? Find{' '}
        <Link to="/science/media?q=Opportunity%20rover" className="text-accent hover:underline">Opportunity</Link> and{' '}
        <Link to="/science/media?q=Spirit%20rover" className="text-accent hover:underline">Spirit</Link> in the Media Library.
      </p>

      {open && <PhotoModal photo={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

export default MarsRover
