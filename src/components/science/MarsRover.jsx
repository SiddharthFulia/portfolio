// MarsRover: the newest navigation-camera photos from Curiosity and
// Perseverance, read from NASA's public raw-image feeds (the old Mars Rover
// Photos API was retired). Fetched by the browser: both feeds are keyless and
// allow it.
//
// The newest photo fills the stage, the others follow by Martian day.

import { memo, useState, useMemo } from 'react'
import useKind from '../../hooks/useKind'
import { Link } from 'react-router-dom'
import { fetchMarsPhotos, formatNumber } from '../../api/nasa'
import { AutoLoad, Bone, OutsidePicture, useAutoLoad } from '../ui'
import { ModuleHero, Stage, StageWait, FilterChips, Notice, Dialog, dialogTitle, dialogBox } from './ModuleShell'
import { DrawnMars } from './drawn'
import { Result } from '../redesign/motion'

const ROVERS = [
  { key: 'curiosity',    label: 'Curiosity',    place: 'Gale Crater',   landed: '6 August 2012' },
  { key: 'perseverance', label: 'Perseverance', place: 'Jezero Crater', landed: '18 February 2021' },
]
const ROVER_KEYS = ROVERS.map((r) => r.key)

const dayOf = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const clock = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })

const PhotoModal = ({ photo, rover, onClose }) => (
  <Dialog label={photo.title} onClose={onClose} picture={<OutsidePicture src={photo.large} alt={photo.title} className={dialogBox} fallback={<DrawnMars name={photo.id} />} />}>
    <h2 className={dialogTitle}>Sol {formatNumber(photo.sol)}, {rover.place}</h2>
    <p className="text-body leading-relaxed text-ink-2">Taken by {rover.label} on {dayOf(photo.date)} at {clock(photo.date)} UTC, on day {formatNumber(photo.sol)} of its mission.</p>
    <p className="text-body text-ink-2">{photo.title}</p>
    <p className="text-sm text-ink-2">{photo.credit}</p>
  </Dialog>
)

// Hundreds of these can be on the page: only new ones are drawn.
const Photo = memo(function Photo({ photo: p, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(p)}
      aria-label={`Photo from sol ${p.sol}, ${clock(p.date)} UTC`}
      className="group relative block overflow-hidden rounded-2xl bg-surface-2"
    >
      <OutsidePicture src={p.thumb} className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]" loading="lazy" decoding="async" fallback={<DrawnMars name={p.id} />} />
    </button>
  )
})

const MarsRover = () => {
  const [rover, setRover] = useKind(ROVER_KEYS)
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

  // A heading before the first photo of each Martian day
  const cards = useMemo(() => photos.flatMap((p, i) => (p.sol !== photos[i - 1]?.sol ? [{ sol: p.sol, date: p.date }, p] : [p])), [photos])

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Mars *rovers*"
        subtitle="What the two working rovers saw last. Raw photos from their navigation cameras, put online by NASA as they arrive."
        updated={updated}
        loading={first}
        facts={[
          { label: 'Martian day', value: newest ? formatNumber(newest.sol) : null },
          { label: 'photos so far', value: total ? formatNumber(total) : null },
        ]}
      />

      <FilterChips label="Rover" options={ROVERS} value={rover} onChange={setRover} />

      {(first || newest) && (
        <Stage label={`Newest photo from ${info.label}`} className="aspect-[4/5] sm:aspect-[2/1]">
          {!newest ? <StageWait>Waiting for Mars</StageWait> : (
            <Result on={newest.id} how="focus">
              <button type="button" onClick={() => setOpen(newest)} aria-label={`Open the newest photo from ${info.label}`} className="group absolute inset-0 block overflow-hidden text-left">
                <OutsidePicture src={newest.large} alt={newest.title} fetchpriority="high" className="mars-pan h-full w-full object-cover" fallback={<DrawnMars name={newest.id} />} />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <span className="absolute inset-x-5 bottom-5 block sm:inset-x-8 sm:bottom-8">
                  <span className="block text-4xl font-semibold leading-none tracking-tight text-white sm:text-6xl">{info.place}</span>
                  <span className="mt-3 block text-body text-white/85 sm:text-lg">{dayOf(newest.date)}, day {formatNumber(newest.sol)} since {info.label} landed</span>
                </span>
              </button>
            </Result>
          )}
        </Stage>
      )}

      <AutoLoad
        feed={feed} how="photo" unit={['photo', 'photos']} first={12}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
        skeleton={<Bone className="aspect-[4/3] w-full !rounded-2xl" />}
        empty={<Notice title="No photos in this feed right now">Try the other rover, or look again later.</Notice>}
      >
        {cards.map((p) => (p.id ? <Photo key={p.id} photo={p} onOpen={setOpen} /> : (
          <div key={`sol-${p.sol}`} data-head="" className="col-span-full flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-5 first:pt-0">
            <h2 className="text-[1.4rem] font-semibold leading-tight tracking-tight text-ink-1 sm:text-[1.6rem]">Sol {formatNumber(p.sol)}</h2>
            <p className="text-body text-ink-2">{dayOf(p.date)}</p>
          </div>
        )))}
      </AutoLoad>

      <p className="text-body text-ink-2">
        The older rovers have gone quiet. Photos from{' '}
        <Link to="/science/media?q=Opportunity%20rover" className="font-medium text-ink-1 underline decoration-accent decoration-2 underline-offset-4">Opportunity</Link> and{' '}
        <Link to="/science/media?q=Spirit%20rover" className="font-medium text-ink-1 underline decoration-accent decoration-2 underline-offset-4">Spirit</Link> are in the Media library.
      </p>

      {open && <PhotoModal photo={open} rover={info} onClose={() => setOpen(null)} />}
    </div>
  )
}

export default MarsRover
