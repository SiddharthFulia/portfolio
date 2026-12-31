// APODViewer: NASA's Astronomy Picture of the Day.
//
//   day       back, forward, any date since June 1995, today, or a lucky draw
//   picture   on a stage lit by its own colours; a click opens it full size,
//             to zoom and push around
//   text      what NASA's astronomers wrote about it
//   before    the four days before, fetched when they come near the screen

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react'
import { fetchAPOD } from '../../api/nasa'
import { InFront, ModuleHero, Stage, StageWait, SectionHeader, FriendlyError, DayBar, useDialog } from './ModuleShell'
import { Result } from '../redesign/motion'
import { Bone, Button, OutsidePicture } from '../ui'
import GestureHint from '../ui/GestureHint'
import { DrawnSpace } from './drawn'

const APOD_FIRST = '1995-06-16'
const APOD_START = Date.parse(APOD_FIRST)
const DAY = 86_400_000

// NASA publishes on US Eastern time, so "today" follows that clock.
const apodToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
const shiftDate = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)
const nice = (date, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => new Date(date).toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' })
const isClip = (url) => /\.(mp4|webm|mov)(\?|$)/i.test(url || '')
// NASA's picture server makes smaller ones when asked.
const smaller = (url, width) => (/\/dynamicimage\//.test(url) ? url.replace(/([?&])w=\d+/, `$1w=${width}`).replace(/&h=\d+/, '') : url)

const between = (n, low, high) => Math.max(low, Math.min(high, n))

/* ── Full size: wheel, pinch or buttons zoom, dragging moves ── */
const ImageModal = ({ src, preview, title, onClose }) => {
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 })
  const [sharp, setSharp] = useState(false)
  const root = useRef(null)
  const fingers = useRef(new Map())
  const moved = useRef(false)
  useDialog(root, onClose)
  const zoomTo = useCallback((next) => setView((v) => {
    const zoom = between(typeof next === 'function' ? next(v.zoom) : next, 0.5, 5)
    return { zoom, x: v.x * (zoom / v.zoom), y: v.y * (zoom / v.zoom) }
  }), [])

  // Attached by hand: React's onWheel is passive, so it can't stop the page
  // behind from scrolling.
  useEffect(() => {
    const el = root.current
    const onWheel = (e) => { e.preventDefault(); zoomTo((z) => z * (e.deltaY > 0 ? 0.86 : 1.16)) }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomTo])

  const gap = () => { const [a, b] = [...fingers.current.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const onPointerMove = (e) => {
    const was = fingers.current.get(e.pointerId)
    if (!was) return
    const before = gap()
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (before) { const now = gap(); zoomTo((z) => z * (now / before)); moved.current = true; return }
    const dx = e.clientX - was.x
    const dy = e.clientY - was.y
    if (Math.abs(dx) + Math.abs(dy) > 1) moved.current = true
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
  }
  const drop = (e) => fingers.current.delete(e.pointerId)

  return (
    <InFront>
      <div className="data-page fixed inset-0 z-[60] bg-black" data-theme="dark" data-lenis-prevent>
      <div
        ref={root}
        role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className="absolute inset-0 flex touch-none items-center justify-center overflow-hidden !outline-none"
        onClick={() => { if (!moved.current) onClose(); moved.current = false }}
      >
        <div
          className="cursor-grab active:cursor-grabbing"
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={() => (view.zoom > 1 ? setView({ zoom: 1, x: 0, y: 0 }) : zoomTo(2.5))}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }) }}
          onPointerMove={onPointerMove} onPointerUp={drop} onPointerCancel={drop}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
        >
          <div className="relative">
            <img src={preview} alt={sharp ? '' : title} draggable={false} className="max-h-[100dvh] max-w-[100vw] select-none object-contain" />
            <img src={src} alt={title} draggable={false} onLoad={() => setSharp(true)} className={`absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-300 ${sharp ? '' : 'opacity-0'}`} />
          </div>
        </div>

        {/* placed with translate: the site's press effect on round elements replaces transform */}
        <div className="absolute bottom-5 left-1/2 flex [translate:-50%] items-center gap-1 rounded-full bg-black/75 p-1.5 ring-1 ring-white/20" onClick={(e) => e.stopPropagation()}>
          <Button variant="subtle" aria-label="Zoom out" className="min-h-[44px] !w-11 !rounded-full !p-0 !text-xl" onClick={() => zoomTo((z) => z / 1.35)}>−</Button>
          <span className="w-16 text-center text-body tabular-nums text-ink-1" aria-live="polite">{Math.round(view.zoom * 100)}%</span>
          <Button variant="subtle" aria-label="Zoom in" className="min-h-[44px] !w-11 !rounded-full !p-0 !text-xl" onClick={() => zoomTo((z) => z * 1.35)}>+</Button>
          <Button variant="subtle" className="min-h-[44px] !rounded-full !px-4" onClick={() => setView({ zoom: 1, x: 0, y: 0 })}>Reset</Button>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-black/75 text-white ring-1 ring-white/20 transition-colors hover:bg-black">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="h-5 w-5"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      </div>
    </InFront>
  )
}

/* ── The days before: asked one after the other, and only when they are near ── */
const DaysBefore = ({ date, onPick }) => {
  const root = useRef(null)
  const [near, setNear] = useState(false)
  const [found, setFound] = useState({})
  const days = [1, 2, 3, 4].map((n) => shiftDate(date, -n)).filter((d) => d >= APOD_FIRST)
  const list = days.join()

  useEffect(() => {
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setNear(true); io.disconnect() } }, { rootMargin: '300px 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!near) return undefined
    const stop = new AbortController()
    ;(async () => {
      const asked = list.split(',').filter(Boolean)
      for (const [i, day] of asked.entries()) {
        const { data, error } = await fetchAPOD({ date: day }, { signal: stop.signal })
        if (stop.signal.aborted) return
        setFound((f) => ({ ...f, [day]: data || { failed: true } }))
        if (error && /429|rate/i.test(error)) { // no use asking for the rest
          setFound((f) => ({ ...Object.fromEntries(asked.slice(i).map((d) => [d, { failed: true }])), ...f }))
          return
        }
      }
    })()
    return () => stop.abort()
  }, [near, list])

  const shown = days.filter((d) => !found[d]?.failed)
  return (
    <section ref={root}>
      {shown.length > 0 && (
        <>
          <SectionHeader>The days before</SectionHeader>
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4">
            {shown.map((d) => {
              const a = found[d]
              return (
                <button key={d} type="button" disabled={!a} onClick={() => onPick(d)} className="group block min-w-0 self-start rounded-2xl text-left">
                  <span data-theme="dark" className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-surface-2">
                    {!a ? <span aria-hidden className="mo-sweep absolute inset-0" />
                      : a.media_type === 'image' ? <OutsidePicture src={smaller(a.url, 640)} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]" fallback={<DrawnSpace name={d} />} />
                        : <span className="absolute inset-0 flex items-center justify-center text-ink-1"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="h-10 w-10"><path d="M8 5v14l11-7z" /></svg></span>}
                  </span>
                  <span className="mt-3 block text-sm tabular-nums text-ink-2">{nice(d, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                  {a ? <span className="mt-1 line-clamp-2 text-[1.0625rem] font-semibold leading-snug text-ink-1">{a.title}</span> : <Bone className="mt-2 h-4 w-4/5" />}
                </button>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

const APODViewer = () => {
  const [date, setDate] = useState(apodToday)
  const [apod, setApod] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [pictureUp, setPictureUp] = useState(null) // the address that has arrived
  const [pictureGone, setPictureGone] = useState(null) // the same for one that does not come
  const [updated, setUpdated] = useState(null)
  const pictureRef = useRef(null)
  const stageRef = useRef(null)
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
    if (data) { setApod(data); setUpdated(new Date()) }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadAPOD(date)
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [date, loadAPOD])

  // A picture from the browser's memory is there before React listens for it.
  useLayoutEffect(() => {
    const img = pictureRef.current?.querySelector('img[data-main]')
    if (img?.complete && img.naturalWidth) setPictureUp(apod.url)
  }, [apod])

  const today = apodToday()
  const archive = Math.floor((Date.parse(today) - APOD_START) / DAY)
  const goRandom = () => setDate(shiftDate(APOD_FIRST, Math.floor(Math.random() * (archive + 1))))
  const pickBefore = (d) => {
    setDate(d)
    stageRef.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const picture = apod?.media_type === 'image'
  const open = () => setShowModal(true)

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Picture of the *day*"
        subtitle="One picture of the universe a day, chosen and explained by NASA's astronomers since June 1995."
        updated={updated}
        loading={loading}
        facts={[{ label: 'days to look back on', value: archive.toLocaleString() }]}
      />

      <div ref={stageRef} className="scroll-mt-24 space-y-6">
        <DayBar
          value={date} min={APOD_FIRST} max={today} label="Date of the picture" onPick={setDate}
          older={date > APOD_FIRST ? shiftDate(date, -1) : null} newer={date < today ? shiftDate(date, 1) : null}
        >
          <Button className="min-h-[54px] !rounded-full !px-6" disabled={date === today} onClick={() => setDate(today)}>Today</Button>
          <Button variant="primary" className="min-h-[54px] !rounded-full !px-6 !font-semibold" onClick={goRandom}>Random</Button>
        </DayBar>

        <FriendlyError error={error} onRetry={() => loadAPOD(date)} />

        {!error && (
          <Stage label="Picture of the day" className="!bg-black" aria-busy={loading}>
            <div ref={pictureRef} className="relative h-[clamp(17rem,78vw,26rem)] sm:h-[min(74vh,42rem)]">
              {!apod ? <StageWait>Getting the picture</StageWait> : picture ? (
                <>
                  <div aria-hidden className="absolute inset-0 overflow-hidden">
                    <img key={apod.url} src={smaller(apod.url, 480)} alt="" className={`h-full w-full scale-125 object-cover blur-2xl transition-opacity duration-700 ${pictureUp === apod.url ? 'opacity-50' : 'opacity-0'}`} />
                  </div>
                  {pictureUp !== apod.url && <div aria-hidden className="absolute inset-0"><DrawnSpace large name={apod.date} /></div>}
                  <button type="button" disabled={pictureUp !== apod.url} onClick={open} aria-label={`See ${apod.title} full size`} className="group absolute inset-0 block cursor-zoom-in p-0 disabled:cursor-default sm:p-6">
                    <OutsidePicture
                      key={apod.url} data-main="" src={apod.url} alt={apod.title} onLoad={() => setPictureUp(apod.url)} onGone={() => setPictureGone(apod.url)}
                      className="apod-main h-full w-full"
                    />
                    <span aria-hidden className="absolute right-4 top-4 flex group-disabled:hidden h-11 w-11 items-center justify-center rounded-full bg-black/65 text-white transition-transform duration-200 group-hover:scale-110">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>
                    </span>
                  </button>
                  {pictureUp === apod.url ? null : pictureGone === apod.url && !loading ? (
                    <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-black/75 p-4 sm:inset-x-6 sm:bottom-6 sm:pl-6">
                      <p role="status" className="min-w-0 flex-1 basis-56 text-body text-ink-1">NASA's picture is not coming through right now. The words about it are below.</p>
                      <Button variant="secondary" className="min-h-[48px] !rounded-full !px-6" href={`https://apod.nasa.gov/apod/ap${apod.date.slice(2).replaceAll('-', '')}.html`} target="_blank" rel="noopener noreferrer">Open it at NASA</Button>
                    </div>
                  ) : <span aria-hidden className="mo-sweep pointer-events-none absolute inset-0 bg-white/[0.03]" />}
                  {loading && pictureUp === apod.url && <span aria-hidden className="mo-sweep pointer-events-none absolute inset-0 bg-white/[0.03]" />}
                  <GestureHint
                    id="apod-zoom" of={pictureRef} steps={['tap']} over
                    say="Click the picture to see it full size." sayTouch="Tap the picture to see it full size."
                    ready={pictureUp === apod.url && !showModal}
                    act={() => pictureRef.current?.querySelector('img[data-main]')?.animate(
                      [{ transform: 'none' }, { transform: 'scale(1.03)' }, { transform: 'none' }],
                      { duration: 900, easing: 'ease-in-out' },
                    )}
                  />
                </>
              ) : isClip(apod.url) ? (
                <video key={apod.url} src={apod.url} controls playsInline className="absolute inset-0 h-full w-full bg-black object-contain" />
              ) : apod.url ? (
                <iframe key={apod.url} src={apod.url} title={apod.title} className="absolute inset-0 h-full w-full" allow="autoplay; encrypted-media" allowFullScreen />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-8 text-center">
                  <p className="max-w-md text-lg text-ink-1">This day has something to play with instead of a picture.</p>
                  <Button variant="primary" className="min-h-[48px] !rounded-full !px-6" href="https://apod.nasa.gov/apod/astropix.html" target="_blank" rel="noopener noreferrer">Open it at NASA</Button>
                </div>
              )}
            </div>
          </Stage>
        )}
      </div>

      {!error && (apod ? (
        <Result on={Date.parse(apod.date)} how="side" quiet>
          <article data-mo-wait={loading} className="grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <div className="min-w-0">
              <p className="text-body tabular-nums text-ink-2">{nice(apod.date)}</p>
              <h2 className="mt-2 text-balance text-[1.75rem] font-semibold leading-[1.1] tracking-tight text-ink-1 sm:text-[2.25rem]">{apod.title}</h2>
              <p className="mt-4 text-body text-ink-2">{apod.copyright ? `By ${apod.copyright.replace(/\s+/g, ' ').trim()}` : 'Public domain'}</p>
            </div>
            <p className="text-pretty text-[1.0625rem] leading-[1.75] text-ink-1 lg:pt-1">{apod.explanation?.replace(/\s*Tomorrow's picture:.*$/s, '')}</p>
          </article>
        </Result>
      ) : (
        <div className="grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"><Bone className="h-10 w-4/5" /><div className="space-y-3">{[1, 2, 3, 4].map((i) => <Bone key={i} className="h-4 w-full" />)}</div></div>
      ))}

      <DaysBefore date={date} onPick={pickBefore} />

      {showModal && picture && (
        <ImageModal src={apod.hdurl || apod.url} preview={apod.url} title={apod.title} onClose={() => setShowModal(false)} />
      )}
    </div>
  )
}

export default APODViewer
