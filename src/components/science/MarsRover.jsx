// MarsRover — newest navigation-camera photos from Curiosity and Perseverance,
// read from NASA's public raw-image feeds (the old Mars Rover Photos API was
// retired). Fetched by the browser: both feeds are keyless and allow it.

import { memo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { fetchMarsPhotos, formatNumber } from '../../api/nasa'
import { AutoLoad, Bone, useAutoLoad } from '../ui'
import { ModuleHero, StatCard, SectionHeader, FilterChips } from './ModuleShell'
import { Overlay } from '../redesign/motion'

const ROVERS = [
  { key: 'curiosity',    label: 'Curiosity',    place: 'Gale Crater',   landed: '6 Aug 2012' },
  { key: 'perseverance', label: 'Perseverance', place: 'Jezero Crater', landed: '18 Feb 2021' },
]

const dayOf = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// Hundreds of these can be on the page: only new ones are drawn.
const PhotoCard = memo(function PhotoCard({ photo: p, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(p)}
      className="group rounded-xl overflow-hidden border border-line hover:border-line-strong transition-colors text-left bg-surface-1"
    >
      <img src={p.thumb} alt={p.title} className="w-full aspect-[4/3] object-cover bg-surface-2" loading="lazy" />
      <span className="block px-3 py-2 text-caption text-ink-2">
        Sol {formatNumber(p.sol)} <span className="text-ink-3">· {dayOf(p.date)}</span>
      </span>
    </button>
  )
})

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
  const [open, setOpen] = useState(null)
  // Both feeds count from page 0, 100 frames each, of which about a third is
  // left once there is only one per minute. So the feed's total is no end count.
  const feed = useAutoLoad({
    key: rover, gap: 800,
    load: async ({ page, signal }) => {
      const { data, error } = await fetchMarsPhotos(rover, page - 1, { signal })
      return data ? { items: data.photos, done: page * 100 >= data.total, meta: { total: data.total, updated: new Date() } } : { error }
    },
  })
  const photos = feed.old ? [] : feed.items
  const { total, updated } = (!feed.old && feed.meta) || {}

  const info = ROVERS.find(r => r.key === rover)
  const newest = photos[0]
  const first = feed.busy && !newest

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

      <p className="text-ink-3 text-sm">
        Looking for the older rovers? Find{' '}
        <Link to="/science/media?q=Opportunity%20rover" className="text-accent hover:underline">Opportunity</Link> and{' '}
        <Link to="/science/media?q=Spirit%20rover" className="text-accent hover:underline">Spirit</Link> in the Media Library.
      </p>

      <AutoLoad
        feed={feed} how="photo" unit={['photo', 'photos']} first={12}
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
        skeleton={<><Bone className="aspect-[4/3] w-full !rounded-none" /><div className="px-3 py-3"><Bone className="h-3 w-3/5" /></div></>}
        empty={<p className="luxe-card p-6 text-center text-ink-2 text-sm">No photos in this feed right now.</p>}
      >
            {photos.map(p => <PhotoCard key={p.id} photo={p} onOpen={setOpen} />)}
      </AutoLoad>

      {open && <PhotoModal photo={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

export default MarsRover
