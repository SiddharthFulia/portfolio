// Cosmos — the NASA hub landing page.
//
// Composition:
//   1. Hero     a Moon that crumbles into Saturn, then a space station, as you
//               scroll (effects/disintegrate), and what is happening right now
//               in one row of plain text, polled every 30 s
//   2. Rail     All · Imagery · Space Weather · Objects · Missions
//   3. Feeds    11 tiles, a picture and two lines each. The picture of the day,
//               the Earth camera and the space station show today's data
//
// All existing /science/:module sub-routes still work — module ids are
// preserved (apod, asteroids, weather, earth, epic, media, imagery, mars,
// tech, fireballs, satellites).

import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  fetchAPOD, fetchISS as fetchISSPosition, fetchAstros, fetchAsteroids,
  fetchFlares, fetchEPIC, todayStr, daysAgo,
} from '../api/nasa'
import Reveal from '../components/redesign/motion/Reveal'
import { Arrive, Roll } from '../components/redesign/motion'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import CardPicture from '../components/redesign/ui/CardPicture'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { useLenis } from '../components/redesign/motion/SmoothScroll'
import Disintegrate from '../components/effects/disintegrate'
import { Button } from '../components/ui'
import { SCIENCE_MODULES as MODULES } from '../data/modules'
import { inWords } from '../lib/inWords'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import '../components/science/science.css'

/* ── Categories ── */
const CATEGORIES = [
  { key: 'all',      label: 'All' },
  { key: 'imagery',  label: 'Imagery' },
  { key: 'weather',  label: 'Space Weather' },
  { key: 'objects',  label: 'Objects' },
  { key: 'missions', label: 'Missions' },
]

/* ── Category hue: the marks in the category row ── */
const CAT_HUES = {
  imagery:  'var(--cat-ai)',
  weather:  'var(--cat-eng)',
  objects:  'var(--cat-tool)',
  missions: 'var(--cat-sim)',
}

const FEED_UNIT = ['feed', 'feeds']
const FEED_OPTIONS = CATEGORIES.map((c) => ({
  ...c,
  hue: CAT_HUES[c.key],
  whole: c.key === 'all',
  count: c.key === 'all' ? MODULES.length : MODULES.filter((m) => m.cat === c.key).length,
}))

/* ── Live telemetry hook ─────────────────────────────────────
 * Fires all six feeds in parallel every 30 s. Individual failures
 * leave that slot's last-known value in place — no red toasts. */
function useTelemetry() {
  const [state, setState] = useState({
    apod:      { loading: true, data: null },
    asteroid:  { loading: true, data: null },
    flares:    { loading: true, data: null },
    iss:       { loading: true, data: null },
    astros:    { loading: true, data: null },
    epic:      { loading: true, data: null },
  })
  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const now = todayStr()
      const weekAgo = daysAgo(6)
      const [apod, asteroid, flares, iss, astros, epic] = await Promise.allSettled([
        fetchAPOD({}),
        fetchAsteroids({ start_date: weekAgo, end_date: now }),
        fetchFlares({ startDate: daysAgo(1), endDate: now }),
        fetchISSPosition(),
        fetchAstros(),
        fetchEPIC(),
      ])
      if (cancelled) return
      setState({
        apod:     { loading: false, data: apod.status     === 'fulfilled' ? apod.value.data     : null },
        asteroid: { loading: false, data: asteroid.status === 'fulfilled' ? asteroid.value.data : null },
        flares:   { loading: false, data: flares.status   === 'fulfilled' ? flares.value.data   : null },
        iss:      { loading: false, data: iss.status      === 'fulfilled' ? iss.value.data      : null },
        astros:   { loading: false, data: astros.status   === 'fulfilled' ? astros.value.data   : null },
        epic:     { loading: false, data: epic.status     === 'fulfilled' ? epic.value.data     : null },
      })
    }

    load()
    const t = setInterval(() => { if (!document.hidden) load() }, 30_000)
    return () => { cancelled = true; clearInterval(t) }
  }, [])

  return state
}

const degrees = (lat, lng) => `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(1)}° ${lng < 0 ? 'W' : 'E'}`

/* ── Hero. The row of live facts docks at its foot, so it stays on the first
 *    screen. ── */
const Hero = ({ t }) => {
  const lenis = useLenis()

  const iss = t.iss.data?.iss_position
  const notes = [
    { name: 'Moon', text: "Today's picture", to: '/science/apod' },
    { name: 'Saturn', text: "Search NASA's archive", to: '/science/media' },
    {
      name: 'Space station',
      text: iss ? `Now over ${degrees(+iss.latitude, +iss.longitude)}` : 'Track it live',
      to: '/science/satellites',
    },
  ]

  const toFeeds = () => {
    const el = document.getElementById('feeds')
    if (!el) return
    if (lenis) lenis.scrollTo(el, { offset: -96 })
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96 })
    el.focus({ preventScroll: true })
  }

  return (
    <header>
      <Disintegrate notes={notes} dock={<Reveal delay={0.05}><RightNow t={t} /></Reveal>}>
        <SplitHeading
          as="h1"
          className="text-[length:var(--fs-h1)] font-semibold leading-[1.02] tracking-[-0.035em] text-ink-1"
          text="A window on the *cosmos*"
          animateOnMount
        />

        <Reveal>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-ink-2">
            {inWords(MODULES.length)} live views of space from NASA and its neighbours: today's picture,
            the rocks flying past, the weather on the Sun, and the Earth from far away.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={toFeeds} className="min-h-[52px] !rounded-full !px-7 !text-base !font-semibold">
              See all {MODULES.length} feeds
            </Button>
            <Link to="/science/apod" className="inline-flex min-h-[52px] items-center rounded-full border border-line-strong px-6 text-base font-semibold text-ink-1 transition-colors hover:border-accent">
              Today's picture
            </Link>
          </div>
        </Reveal>
      </Disintegrate>
    </header>
  )
}

/* ── Right now: six facts, each a way into its feed ──────── */
const Fact = ({ to, value, label, loading, small }) => (
  <Link to={to} className="group flex min-h-[44px] min-w-0 flex-col-reverse justify-end gap-1.5 lg:border-l lg:border-line-strong lg:px-5 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0">
    <span className="text-sm leading-snug text-ink-2 transition-colors group-hover:text-ink-1">{label}</span>
    {loading ? <span aria-hidden className="mo-sweep block h-6 w-20 rounded-lg bg-surface-2" /> : (
      <span className={`min-h-[1.5rem] font-semibold leading-tight tracking-tight tabular-nums text-ink-1 ${small ? 'line-clamp-2 text-[1.0625rem]' : 'text-xl sm:text-2xl sm:leading-none'}`}>
        {value == null ? '–' : small ? value : <Roll value={String(value)} />}
      </span>
    )}
  </Link>
)

const RightNow = ({ t }) => {
  // Nearest asteroid this week: pick lowest miss distance
  let nearest = null
  if (t.asteroid.data?.near_earth_objects) {
    const all = Object.values(t.asteroid.data.near_earth_objects).flat()
    nearest = all
      .map(a => ({
        name: a.name,
        km: parseFloat(a?.close_approach_data?.[0]?.miss_distance?.kilometers || 'NaN'),
      }))
      .filter(a => !isNaN(a.km))
      .sort((a, b) => a.km - b.km)[0]
  }

  // Solar flares last 24h. The feed filters by whole days, so trim it here.
  const flareCount = Array.isArray(t.flares.data)
    ? t.flares.data.filter((f) => Date.now() - Date.parse(f.beginTime) < 86_400_000).length
    : null

  // ISS lat/lng
  const issPos = t.iss.data?.iss_position

  // Astros in space
  const astrosCount = t.astros.data?.number ?? null

  // Latest EPIC frame timestamp
  const latestEpic = Array.isArray(t.epic.data) && t.epic.data.length ? t.epic.data[0] : null
  const epicDay = latestEpic?.date ? new Date(latestEpic.date.slice(0, 10)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }) : null

  return (
    <div className="mx-auto max-w-container px-5 pb-8 sm:px-6">
      <h2 className="sr-only">Right now</h2>
      <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-[1.45fr_1fr_0.8fr_1.3fr_0.75fr_0.95fr] lg:gap-0">
        <Fact to="/science/apod" small label="picture of the day" value={t.apod.data?.title} loading={t.apod.loading} />
        <Fact to="/science/asteroids" label="nearest asteroid this week" value={nearest ? `${(nearest.km / 1e6).toFixed(1)}M km` : null} loading={t.asteroid.loading} />
        <Fact to="/science/weather" label="flares in 24 hours" value={flareCount} loading={t.flares.loading} />
        <Fact to="/science/satellites" label="space station" value={issPos ? degrees(+issPos.latitude, +issPos.longitude) : null} loading={t.iss.loading} />
        <Fact to="/science/satellites" label="people in space" value={astrosCount} loading={t.astros.loading} />
        <Fact to="/science/epic" label="last photo of the whole Earth" value={epicDay} loading={t.epic.loading} />
      </div>
    </div>
  )
}

/* ── ISS pin on the satellite card ───────────────────────────
 * The stored picture is the whole Earth, 800x400, centred in an 800x450 frame,
 * so its projection plus 25 gives the place in the picture. */
const issPin = (lat, lng) => ({
  left: `${((lng + 180) / 360) * 100}%`,
  top: `${((((90 - lat) / 180) * 400 + 25) / 450) * 100}%`,
})

/* ── Module card: the picture does the talking ───────────── */
const ModuleCard = ({ m, live, wide }) => {
  const hue = CAT_HUES[m.cat] || 'var(--accent)'

  return (
    <GlassCard
      as={Link}
      to={`/science/${m.id}`}
      hue={hue}
      className="flex h-full min-w-0 flex-col"
    >
      {/* A stored picture of the feed; today's own image or position goes on top */}
      <CardPicture
        id={`science/${m.id}`} hue={hue} live={live?.src} liveClass={live?.fit}
        className={wide ? 'sm:!aspect-auto sm:flex-1' : ''} sizes={wide ? '(min-width: 1024px) 780px, 92vw' : undefined}
      >
        {live?.pin && (
          <span aria-hidden data-iss-pin className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2" style={live.pin}>
            <span className="absolute inset-0 rounded-full bg-[#ffb454] opacity-60 animate-ping motion-reduce:animate-none" />
            <span className="absolute inset-0 rounded-full bg-[#ffb454] ring-2 ring-white" />
          </span>
        )}
        {live?.text && (
          <span data-theme="dark" className="absolute bottom-3 left-3 rounded-lg bg-black/75 px-2.5 py-1 text-sm font-medium tabular-nums text-ink-1">{live.text}</span>
        )}
      </CardPicture>

      <div className="flex min-w-0 shrink-0 flex-col p-5 sm:p-6">
        <h3 className="flex items-center justify-between gap-3 text-xl font-semibold leading-tight tracking-tight text-ink-1">
          <span className="min-w-0 break-words">{m.label}</span>
          <svg aria-hidden className="h-5 w-5 shrink-0 text-ink-3 transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
        </h3>
        <p className="mt-2 break-words text-body leading-relaxed text-ink-2">{m.desc}</p>
      </div>
    </GlassCard>
  )
}

/* ── Main page ────────────────────────────────────────── */
const Science = () => {
  const [filter, setFilter] = useState('all')
  const t = useTelemetry()

  const filtered = useMemo(
    () => filter === 'all' ? MODULES : MODULES.filter(m => m.cat === filter),
    [filter]
  )

  // Today's image or position for three of the cards, taken from the telemetry
  // above so the cards cost no extra API calls.
  const live = useMemo(() => {
    const map = {}
    if (t.apod.data?.media_type === 'image' && t.apod.data?.url) map.apod = { src: t.apod.data.url }
    const latestEpic = Array.isArray(t.epic.data) && t.epic.data[0]
    if (latestEpic?.image && latestEpic?.date) {
      const d = latestEpic.date.split(' ')[0].replace(/-/g, '/')
      // The thumbs/ version is only 120 px wide, too blurry at this size
      map.epic = {
        src: `https://epic.gsfc.nasa.gov/archive/natural/${d}/jpg/${latestEpic.image}.jpg`,
        fit: 'object-contain bg-black scale-[1.12]',
      }
    }
    // Pin and label come from the same reading; without one, neither shows
    const lat = parseFloat(t.iss.data?.iss_position?.latitude)
    const lng = parseFloat(t.iss.data?.iss_position?.longitude)
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.satellites = { text: `ISS over ${degrees(lat, lng)}`, pin: issPin(lat, lng) }
    }
    return map
  }, [t.apod.data, t.epic.data, t.iss.data])

  return (
    <div className="data-page relative isolate min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)', 'var(--cat-sim)']} />
      {/* Hero, with the telemetry row docked at its foot */}
      <Hero t={t} />

      {/* Category row + module grid */}
      <div className="mx-auto max-w-container px-5 pb-24 pt-10 sm:px-6">
        <Reveal>
          <h2 id="feeds" tabIndex={-1} className="mb-5 text-[1.75rem] font-semibold leading-tight tracking-tight text-ink-1 outline-none sm:text-[2.25rem]">All feeds</h2>
          <CategoryRail label="Filter feeds" unit={FEED_UNIT} options={FEED_OPTIONS} value={filter} onChange={setFilter} className="mb-8" />
        </Reveal>

        <Arrive watch={filtered}>
        <div className="cv-auto-lg grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {filtered.map((m) => (
            <div key={m.id} className={`h-full ${m.id === 'apod' && filter === 'all' ? 'sm:col-span-2' : ''}`}>
              <ModuleCard m={m} live={live[m.id]} wide={m.id === 'apod' && filter === 'all'} />
            </div>
          ))}
        </div>
        </Arrive>

      </div>

    </div>
  )
}

export default Science
