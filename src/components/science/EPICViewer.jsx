// EPICViewer: the whole lit side of the Earth, from NASA's camera on DSCOVR,
// about 1.5 million kilometres away between us and the Sun.
//
//   globe     every photo of one day lies on the one before: dragging, the
//             slider, the arrow keys or the play button turn the Earth
//   day       back, forward, any day of the archive, or the latest
//   strip     all photos of that day
//
// A small version of each photo is there at once and the big one follows. Big
// ones are fetched next to the one that is shown, and for the rest of the day
// only when somebody turns the globe. When NASA's photos do not come at all, a
// globe from our own map turns to the same places.

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { fetchEPIC, fetchEPICByDate, fetchEPICDates } from '../../api/nasa'
import { ModuleHero, Stage, StageWait, FriendlyError, Notice, DayBar, Facts } from './ModuleShell'
import { DrawnEarth } from './drawn'
import { Button, OutsidePicture, Slider } from '../ui'
import GestureHint from '../ui/GestureHint'
import '../../styles/picked.css'

// NASA sends "YYYY-MM-DD hh:mm:ss" in UTC without saying so; read as local time
// it lands on the wrong day (and the wrong image folder) outside UTC.
const utcDate = (s) => new Date(`${s.replace(' ', 'T')}Z`)
const clock = (s) => utcDate(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })

/* ── The address of a photo: png (full size), jpg or thumbs ── */
const imageUrl = (image, kind = 'jpg') => {
  if (!image?.date || !image?.image) return ''
  const day = image.date.slice(0, 10).replace(/-/g, '/')
  return `https://epic.gsfc.nasa.gov/archive/natural/${day}/${kind}/${image.image}.${kind === 'png' ? 'png' : 'jpg'}`
}
const farAway = (p) => (p ? Math.hypot(p.x, p.y, p.z) : null)
const place = (c) => (c ? `${Math.abs(c.lat).toFixed(1)}° ${c.lat < 0 ? 'S' : 'N'}, ${Math.abs(c.lon).toFixed(1)}° ${c.lon < 0 ? 'W' : 'E'}` : null)
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const thrifty = () => !!navigator.connection?.saveData || window.matchMedia('(max-width: 1023px)').matches

const STEP = 46 // pixels of dragging per photo

/* ── The day as one globe ── */
const Globe = ({ images, index, onIndex, playing, onPlaying }) => {
  const root = useRef(null)
  const drag = useRef(null)
  const [wanted, setWanted] = useState(() => new Set([0]))
  const [ready, setReady] = useState(() => new Set())
  const [small, setSmall] = useState(() => new Set()) // whose small version is
  const [turning, setTurning] = useState(false) // somebody turned it: fetch the whole day
  const [late, setLate] = useState(false)
  const n = images.length
  const drawn = !ready.has(index) && !small.has(index)
  const none = late && !ready.size && !small.size // no photo at all
  useEffect(() => { const t = setTimeout(() => setLate(true), 5000); return () => clearTimeout(t) }, [])

  // The one on show, its neighbours, and everything once it turns
  useEffect(() => {
    setWanted((w) => {
      const next = new Set(w)
      next.add(index)
      if (ready.has(index)) { next.add((index + 1) % n); if (turning) images.forEach((_, i) => next.add(i)) }
      return next.size === w.size ? w : next
    })
  }, [index, ready, turning, images, n])

  // Plays on as soon as the next photo is there
  useEffect(() => {
    const next = (index + 1) % n
    if (!playing || !(none || (ready.has(index) && ready.has(next)))) return undefined
    const timer = setTimeout(() => { if (!document.hidden) onIndex(next) }, 1100)
    return () => clearTimeout(timer)
  }, [playing, index, ready, none, n, onIndex])

  const turn = (by) => { setTurning(true); onPlaying(false); onIndex((((index + by) % n) + n) % n) }
  const onPointerDown = (e) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, from: index }
    setTurning(true)
    onPlaying(false)
  }
  // Pushing the Earth to the left brings up what lies east, the earlier photo.
  const onPointerMove = (e) => {
    if (!drag.current) return
    const by = Math.round((e.clientX - drag.current.x) / STEP)
    const to = (((drag.current.from + by) % n) + n) % n
    if (to !== index) onIndex(to)
  }
  const stop = () => { drag.current = null }

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[38rem]">
      <div
        ref={root}
        role="slider" tabIndex={0} aria-label="Turn the Earth" aria-valuemin={1} aria-valuemax={n} aria-valuenow={index + 1}
        aria-valuetext={`${clock(images[index].date)} UTC, over ${place(images[index].centroid_coordinates)}`}
        onKeyDown={(e) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
          if (by) { e.preventDefault(); turn(by) }
        }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={stop} onPointerCancel={stop}
        className="absolute inset-0 cursor-grab touch-pan-y select-none rounded-full active:cursor-grabbing"
      >
        {drawn && <DrawnEarth lng={images[index].centroid_coordinates?.lon} />}
        {images.map((img, i) => (
          <div key={img.identifier || i} aria-hidden className={`absolute inset-0 transition-opacity ease-linear motion-reduce:transition-none ${playing ? 'duration-[900ms]' : 'duration-200'} ${i === index ? 'opacity-100' : 'opacity-0'}`}>
            {!ready.has(i) && <img src={imageUrl(img, 'thumbs')} alt="" draggable={false} onLoad={() => setSmall((s) => new Set(s).add(i))} className={`h-full w-full scale-[1.01] blur-[6px] ${small.has(i) ? '' : 'opacity-0'}`} />}
            {wanted.has(i) && (
              <img
                src={imageUrl(img)} alt="" draggable={false}
                onLoad={() => setReady((r) => new Set(r).add(i))}
                onError={(e) => { if (!e.currentTarget.src.endsWith('.png')) e.currentTarget.src = imageUrl(img, 'png') }}
                className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${ready.has(i) ? '' : 'opacity-0'}`}
              />
            )}
          </div>
        ))}
      </div>
      {none && <p role="status" className="absolute bottom-0 left-1/2 w-max max-w-full -translate-x-1/2 rounded-2xl bg-black/75 px-4 py-2 text-center text-[0.9375rem] leading-snug text-white">The photos do not come through right now. This globe is drawn.</p>}
      <GestureHint
        id="epic-turn" of={root} steps={['drag-x']} over
        say="Drag the Earth to turn it." ready={ready.has(index) && !playing} className="!bottom-3"
      />
    </div>
  )
}

const EPICViewer = () => {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [availableDates, setAvailableDates] = useState([]) // YYYY-MM-DD sorted DESC
  const [pickedDate, setPickedDate] = useState('') // '' = latest
  const [updated, setUpdated] = useState(null)
  const abortRef = useRef(null)
  const stripRef = useRef(null)

  const fetchImages = useCallback(async (dateStr) => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    const { data, error: err } = dateStr
      ? await fetchEPICByDate(dateStr, { signal: controller.signal })
      : await fetchEPIC({ signal: controller.signal })
    if (controller.signal.aborted) return
    if (err) { setError(err); setLoading(false); return }
    if (data && Array.isArray(data)) {
      setImages(data)
      setSelectedIdx(0)
      setPlaying(data.length > 1 && !calm() && !thrifty())
      setUpdated(new Date())
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchEPICDates({ signal: controller.signal }).then(({ data }) => {
      if (Array.isArray(data)) setAvailableDates(data.map(d => d.date).sort().reverse())
    })
    fetchImages()
    return () => { controller.abort(); if (abortRef.current) abortRef.current.abort() }
  }, [fetchImages])

  const currentDate = pickedDate || images[0]?.date?.slice(0, 10) || availableDates[0] || ''
  // Neighbouring capture days, also found from a picked day that has no photos.
  const olderDate = availableDates.find(d => d < currentDate)
  const newerDate = availableDates.filter(d => d > currentDate).pop()

  const goTo = (next) => {
    if (!next) return
    setPickedDate(next)
    fetchImages(next)
  }
  const goLatest = () => {
    setPickedDate('')
    fetchImages()
  }

  // Keeps the photo on show inside the strip, without moving the page.
  useEffect(() => {
    const el = stripRef.current
    const on = el?.children[selectedIdx]
    if (on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' })
  }, [selectedIdx, images])

  const current = images[selectedIdx]
  const distance = farAway(current?.dscovr_j2000_position)
  const longDate = useMemo(() => current && utcDate(current.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), [current])
  const pick = (i) => { setPlaying(false); setSelectedIdx(i) }

  return (
    <div className="space-y-8">
      <ModuleHero
        title="EPIC *Earth* camera"
        subtitle="The whole sunlit side of our planet in one photo, taken a dozen or so times a day by NASA's camera on the DSCOVR spacecraft."
        updated={updated}
        loading={loading}
        facts={[
          { label: 'photos that day', value: images.length || null },
          { label: 'days in the archive', value: availableDates.length ? availableDates.length.toLocaleString() : null },
        ]}
      />

      <DayBar
        value={currentDate} min={availableDates[availableDates.length - 1]} max={availableDates[0]} label="Day of the photos"
        onPick={goTo} older={olderDate} newer={newerDate}
      >
        <Button className="min-h-[54px] !rounded-full !px-6" onClick={goLatest}>Latest</Button>
      </DayBar>

      <FriendlyError error={error} onRetry={() => fetchImages(pickedDate || null)} />

      {!error && (loading && !images.length ? (
        <Stage label="Loading" className="aspect-[4/5] sm:aspect-[2/1]"><StageWait>Waiting for the photos</StageWait></Stage>
      ) : !images.length ? (
        <Notice title="No photos from this day" action="Latest photos" onAction={goLatest}>The camera had a day off. Try the one before or after.</Notice>
      ) : (
        <Stage label="Earth from DSCOVR" className="!bg-black" aria-busy={loading}>
          <div data-mo-wait={loading} className="grid items-center lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <Globe key={images[0].identifier} images={images} index={selectedIdx} onIndex={setSelectedIdx} playing={playing} onPlaying={setPlaying} />

            <div className="min-w-0 space-y-7 p-5 pt-1 sm:p-8 lg:pl-2 lg:pr-12">
              <div>
                <p className="text-body text-ink-2">{longDate}</p>
                <p className="mt-2 text-5xl font-semibold leading-none tracking-tight tabular-nums sm:text-6xl">
                  {clock(current.date)}<span className="ml-2 text-[0.4em] tracking-normal text-ink-2">UTC</span>
                </p>
                <p className="mt-4 text-lg text-ink-1">Straight below: <span className="whitespace-nowrap tabular-nums">{place(current.centroid_coordinates) || 'not known'}</span></p>
              </div>

              <div className="flex items-center gap-4">
                <Button variant="primary" aria-label={playing ? 'Pause' : 'Turn the Earth'} className="min-h-[56px] !w-14 !shrink-0 !rounded-full !p-0" disabled={images.length < 2} onClick={() => setPlaying(!playing)}>
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="mx-auto h-6 w-6">{playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}</svg>
                </Button>
                <div className="min-w-0 flex-1">
                  <Slider min={1} max={images.length} value={selectedIdx + 1} onChange={(v) => pick(v - 1)} tooltip={{ open: false }} ariaLabelForHandle="Photo" className="!mx-1" disabled={images.length < 2} />
                  <p className="text-sm tabular-nums text-ink-2">Photo {selectedIdx + 1} of {images.length}</p>
                </div>
              </div>

              <Facts items={[
                { label: 'from the Earth to the camera', value: distance ? `${(distance / 1e6).toFixed(2)}M km` : null },
              ]} />
              <Button variant="subtle" className="!-ml-3 min-h-[44px] !rounded-full !px-3 !text-ink-1" href={imageUrl(current, 'png')} target="_blank" rel="noopener noreferrer">
                Open it full size
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="ml-1 h-4 w-4"><path d="M7 17 17 7M8 7h9v9" /></svg>
              </Button>
            </div>
          </div>

          <div ref={stripRef} className="relative flex gap-1 overflow-x-auto border-t border-line px-3 py-3 scrollbar-thin sm:px-6" data-lenis-prevent-wheel>
            {images.map((img, i) => (
              <button
                key={img.identifier || i}
                type="button"
                aria-pressed={selectedIdx === i}
                aria-label={`Photo at ${clock(img.date)} UTC`}
                onClick={() => pick(i)}
                className={`picked-glass flex min-w-[5.25rem] flex-1 flex-col items-center gap-1.5 rounded-2xl px-1 py-2 text-sm tabular-nums transition-[background-color,color] duration-200 ${selectedIdx === i ? 'text-ink-1' : 'text-ink-2 hover:text-ink-1'}`}
              >
                <span className="block h-14 w-14 overflow-hidden rounded-full sm:h-16 sm:w-16">
                  <OutsidePicture src={imageUrl(img, 'thumbs')} loading="lazy" onError={(e) => { if (!e.currentTarget.src.includes('/jpg/')) e.currentTarget.src = imageUrl(img) }} className="h-full w-full scale-[1.17]" fallback={<DrawnEarth lng={img.centroid_coordinates?.lon} />} />
                </span>
                {clock(img.date)}
              </button>
            ))}
          </div>
        </Stage>
      ))}
    </div>
  )
}

export default EPICViewer
