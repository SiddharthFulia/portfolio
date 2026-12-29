// Cosmos — the NASA hub landing page.
//
// Composition:
//   1. Hero                 — SplitHeading + subtitle + live pill,
//                             beside a Moon that crumbles into Saturn, then a
//                             space station, as you scroll (effects/disintegrate)
//   2. Live telemetry row   — 6 cards, polled every 30 s
//   3. Category chips       — All · Imagery · Space Weather · Objects · Missions
//   4. Module grid          — 11 GlassCard tiles with a picture (CardPicture),
//                             category dot, icon, description and a Live /
//                             Catalog pill. APOD, EPIC and ISS show today's data
//   5. Stats footer         — proxied API count, cache TTL, archive size
//
// All existing /science/:module sub-routes still work — module ids are
// preserved (apod, asteroids, weather, earth, epic, media, imagery, mars,
// tech, fireballs, satellites).

import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  fetchAPOD, fetchISS as fetchISSPosition, fetchAstros, fetchAsteroids,
  fetchFlares, fetchEPIC, todayStr, daysAgo, formatDistance,
} from '../api/nasa'
import { LuxeLoader } from '../components/loaders'
import Reveal from '../components/redesign/motion/Reveal'
import { Arrive, Roll } from '../components/redesign/motion'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import CardPicture from '../components/redesign/ui/CardPicture'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { useLenis } from '../components/redesign/motion/SmoothScroll'
import Disintegrate from '../components/effects/disintegrate'
import { Button } from '../components/ui'

/* ── Category chips ── */
const CATEGORIES = [
  { key: 'all',      label: 'All' },
  { key: 'imagery',  label: 'Imagery' },
  { key: 'weather',  label: 'Space Weather' },
  { key: 'objects',  label: 'Objects' },
  { key: 'missions', label: 'Missions' },
]

/* ── Category hue — one --cat-* token per chip group, used only for
 *    the small identifying dot on tiles and telemetry cards. ── */
const CAT_HUES = {
  imagery:  'var(--cat-ai)',
  weather:  'var(--cat-eng)',
  objects:  'var(--cat-tool)',
  missions: 'var(--cat-sim)',
}

/* ── Module registry ──
 * `cat` maps to a chip. `live` = realtime data feed; false = static catalog. */
const MODULES = [
  { id: 'apod',       label: 'Picture of the Day',  api: 'APOD',         desc: 'Daily astronomy image with full expert context.',                cat: 'imagery',  live: true  },
  { id: 'epic',       label: 'EPIC Earth Camera',    api: 'EPIC',         desc: 'Daily full-disk Earth photos from DSCOVR at L1, 1.5 M km out.',  cat: 'imagery',  live: true  },
  { id: 'imagery',    label: 'Earth Imagery',         api: 'Landsat',      desc: 'Landsat 8 satellite crops of any lat / lng on the planet.',      cat: 'imagery',  live: false },
  { id: 'media',      label: 'Media Library',        api: 'Images',       desc: 'Search 240,000+ NASA images, videos and audio files.',          cat: 'imagery',  live: false },
  { id: 'weather',    label: 'Space Weather',        api: 'DONKI',        desc: 'Solar flares, geomagnetic storms & CMEs (last 30 days).',       cat: 'weather',  live: true  },
  { id: 'earth',      label: 'Earth Events',         api: 'EONET',        desc: 'Live wildfires, volcanoes, storms tracked from orbit.',         cat: 'weather',  live: true  },
  { id: 'asteroids',  label: 'Asteroid Tracker',     api: 'NeoWs',        desc: 'Every near-Earth object detected this week + hazard flags.',    cat: 'objects',  live: true  },
  { id: 'fireballs',  label: 'Fireball Tracker',     api: 'CNEOS',        desc: 'Atmospheric fireball events — energy, velocity, impact zones.', cat: 'objects',  live: true  },
  { id: 'satellites', label: 'Satellite Tracker',    api: 'TLE / ISS',    desc: 'Live ISS lat/lng, altitude, and orbital elements.',             cat: 'missions', live: true  },
  { id: 'tech',       label: 'Tech Portal',          api: 'TechTransfer', desc: 'Search NASA patents, tech transfer catalogue, spinoffs.',       cat: 'missions', live: false },
  { id: 'mars',       label: 'Mars Rovers',          api: 'Mars',         desc: 'Newest photos from Curiosity and Perseverance on the surface.',  cat: 'missions', live: true  },
]

/* ── Telemetry card dots — map the old tone names onto category hues ── */
const TONE_DOTS = {
  amber:   'var(--accent)',
  orange:  'var(--cat-tool)',
  yellow:  'var(--cat-ai)',
  violet:  'var(--cat-sim)',
  cyan:    'var(--cat-eng)',
  emerald: 'var(--cat-game)',
}

/* ── Icons (heroicons-ish, matching the previous set) ── */
const ICONS = {
  apod:       (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5a1.5 1.5 0 001.5-1.5V4.5a1.5 1.5 0 00-1.5-1.5H3.75a1.5 1.5 0 00-1.5 1.5v15a1.5 1.5 0 001.5 1.5z" /></svg>),
  asteroids:  (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><circle cx="12" cy="12" r="6" /><path strokeLinecap="round" d="M8 4l1 2M16 4l-1 2M4 16l2-1M20 16l-2-1M6 7l1.5 1M18 7l-1.5 1" /></svg>),
  weather:    (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><circle cx="12" cy="12" r="4" /><path strokeLinecap="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" /></svg>),
  earth:      (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>),
  epic:       (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" /><circle cx="12" cy="13" r="3" /></svg>),
  media:      (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" /></svg>),
  mars:       (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" d="M8 10c1-2 3-3 4-3s3 1 4 3M9 15c1 1 2 1.5 3 1.5s2-.5 3-1.5" /></svg>),
  tech:       (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" /></svg>),
  fireballs:  (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z" /></svg>),
  satellites: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8.288 15.038a5.25 5.25 0 01-1.326-3.538c0-1.326.493-2.538 1.326-3.538m7.424 7.076a5.25 5.25 0 001.326-3.538c0-1.326-.493-2.538-1.326-3.538M12 8.25v7.5m-6 3.75h12a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v12A1.5 1.5 0 006 19.5z" /></svg>),
  imagery:    (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5a17.92 17.92 0 01-8.716-2.247m0 0A9.015 9.015 0 003 12c0-1.605.42-3.113 1.157-4.418" /></svg>),
}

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
  const [updated, setUpdated] = useState(null)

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
      setUpdated(new Date())
    }

    load()
    const t = setInterval(load, 30_000)
    return () => { cancelled = true; clearInterval(t) }
  }, [])

  return { ...state, updated }
}

/* ── Small stat card used in the telemetry row ── */
const StatCard = ({ tone = 'amber', label, icon, value, ctx, loading, href }) => {
  const dot = TONE_DOTS[tone] || 'var(--accent)'
  const body = (
    <div className="relative h-full min-w-0 rounded-card border border-line bg-surface-1 p-3 sm:p-4 transition-colors hover:border-line-strong">
      <div className="flex items-center gap-2 mb-1.5 min-w-0">
        <span className="shrink-0 text-ink-3 [&_svg]:w-4 [&_svg]:h-4">{icon}</span>
        <span className="truncate text-[10px] uppercase tracking-[0.18em] text-ink-3 font-mono font-semibold">{label}</span>
        <span aria-hidden className="ml-auto shrink-0 w-1.5 h-1.5 rounded-full animate-pulse motion-reduce:animate-none" style={{ background: dot }} title="live" />
      </div>
      {loading ? (
        <div className='py-1'><LuxeLoader variant='cosmos' size='sm' /></div>
      ) : (
        <div className="text-ink-1 font-semibold text-base sm:text-lg leading-tight truncate" title={typeof value === 'string' ? value : undefined}><Roll value={value ?? '—'} /></div>
      )}
      {ctx && <div className="text-caption text-ink-3 mt-1 leading-snug break-words">{ctx}</div>}
    </div>
  )
  return href ? <Link to={href} className="block h-full min-w-0">{body}</Link> : body
}

/* ── Hero — SplitHeading, live pill, refresh time. The telemetry
 *    row docks at its foot, so live numbers stay on the first screen. ── */
const Hero = ({ t }) => {
  const { updated } = t
  const lenis = useLenis()

  const relTime = useMemo(() => {
    if (!updated) return 'syncing…'
    return updated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }, [updated])

  const iss = t.iss.data?.iss_position
  const notes = [
    { name: 'Moon', text: "Today's picture", to: '/science/apod' },
    { name: 'Saturn', text: "Search NASA's archive", to: '/science/media' },
    {
      name: 'Space station',
      text: iss ? `Now over ${(+iss.latitude).toFixed(1)}°, ${(+iss.longitude).toFixed(1)}°` : 'Track it live',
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
      <Disintegrate notes={notes} dock={<Reveal delay={0.05}><TelemetryRow t={t} /></Reveal>}>
        <SplitHeading
          as="h1"
          className="text-h1 font-semibold tracking-tight text-ink-1"
          text="A window on the *cosmos*"
          animateOnMount
        />

        <Reveal>
          <p className="text-ink-2 mt-5 text-body sm:text-lg max-w-2xl leading-relaxed">
            A single portal into eleven live space feeds — daily astronomy imagery,
            near-Earth objects, solar weather, Earth events from orbit, and the
            full NASA image archive. Every feed is cached, and no key ever
            reaches your browser.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-caption font-semibold text-ink-2">
              <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse motion-reduce:animate-none" />
              Live · refresh 30 s
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-caption font-mono text-ink-3">
              last sync {relTime}
            </span>
            <Link
              to="/science/apod"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-accent/40 px-4 text-caption font-semibold text-accent transition-colors hover:border-accent"
            >
              Start with today's APOD →
            </Link>
            <Button variant="ghost" onClick={toFeeds} className="!min-h-[44px] !rounded-full !px-4 !text-caption !font-semibold">
              Browse all {MODULES.length} feeds ↓
            </Button>
          </div>
        </Reveal>
      </Disintegrate>
    </header>
  )
}

/* ── Telemetry row (6 cards) ─────────────────────────────── */
const TelemetryRow = ({ t }) => {
  // APOD title
  const apodTitle = t.apod.data?.title || '—'
  const apodDate  = t.apod.data?.date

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
  const issTxt = issPos ? `${(+issPos.latitude).toFixed(2)}°, ${(+issPos.longitude).toFixed(2)}°` : null

  // Astros in space
  const astrosCount = t.astros.data?.number ?? null
  const crafts = t.astros.data?.people ? [...new Set(t.astros.data.people.map(p => p.craft))].join(' · ') : null

  // Latest EPIC frame timestamp
  const latestEpic = Array.isArray(t.epic.data) && t.epic.data.length ? t.epic.data[0] : null
  const epicTs = latestEpic?.date ? latestEpic.date.split(' ')[0] : null

  return (
    <div className="mx-auto max-w-container px-6 pb-8">
      <p className="eyebrow mb-3">Live telemetry</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        <StatCard
          tone="amber" label="APOD today" icon={ICONS.apod}
          value={apodTitle.length > 28 ? apodTitle.slice(0, 26) + '…' : apodTitle}
          ctx={apodDate || 'astronomy pic of the day'}
          loading={t.apod.loading} href="/science/apod"
        />
        <StatCard
          tone="orange" label="Nearest NEO" icon={ICONS.asteroids}
          value={nearest ? nearest.name.replace(/[()]/g, '') : '—'}
          ctx={nearest ? `miss ${formatDistance(nearest.km)}` : 'this week · NeoWs'}
          loading={t.asteroid.loading} href="/science/asteroids"
        />
        <StatCard
          tone="yellow" label="Solar flares 24h" icon={ICONS.weather}
          value={flareCount === null ? '—' : flareCount}
          ctx="NOAA · last 24 hours"
          loading={t.flares.loading} href="/science/weather"
        />
        <StatCard
          tone="violet" label="ISS position" icon={ICONS.satellites}
          value={issTxt || '—'}
          ctx="live lat / lng"
          loading={t.iss.loading} href="/science/satellites"
        />
        <StatCard
          tone="cyan" label="Astros in space" icon={ICONS.epic}
          value={astrosCount ?? '—'}
          ctx={crafts || 'currently orbiting'}
          loading={t.astros.loading} href="/science/satellites"
        />
        <StatCard
          tone="emerald" label="EPIC latest" icon={ICONS.earth}
          value={epicTs || '—'}
          ctx="DSCOVR L1 · full-disk Earth"
          loading={t.epic.loading} href="/science/epic"
        />
      </div>
    </div>
  )
}

/* ── ISS pin on the satellite card ───────────────────────────
 * The stored picture is the Satellite Tracker's 800x400 map centred in an
 * 800x450 frame, so its projection plus 25 gives the place in the picture. */
const issPin = (lat, lng) => ({
  left: `${((lng + 180) / 360) * 100}%`,
  top: `${((((90 - lat) / 180) * 400 + 25) / 450) * 100}%`,
})

/* ── Module card ─────────────────────────────────────────── */
const ModuleCard = ({ m, live }) => {
  const hue = CAT_HUES[m.cat] || 'var(--accent)'

  return (
    <GlassCard
      as={Link}
      to={`/science/${m.id}`}
      hue={hue}
      className="flex h-full min-w-0 flex-col"
    >
      {/* A stored picture of the feed; today's own image or position goes on top */}
      <CardPicture id={`science/${m.id}`} hue={hue} live={live?.src} liveClass={live?.fit} className="border-b border-line">
        {live?.pin && (
          <span aria-hidden data-iss-pin className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2" style={live.pin}>
            <span className="absolute inset-0 rounded-full bg-cyan-400 opacity-60 animate-ping motion-reduce:animate-none" />
            <span className="absolute inset-0 rounded-full bg-cyan-400 ring-2 ring-slate-900" />
          </span>
        )}
        {live?.text && (
          <span data-theme="dark" className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-medium tabular-nums text-ink-1">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
            {live.text}
          </span>
        )}
      </CardPicture>

      <div className="p-4 sm:p-5 flex flex-col flex-1 min-w-0">
        <div className="mb-4 flex items-start gap-3">
          <div className="shrink-0 text-ink-3 transition-colors group-hover:text-ink-1">
            {ICONS[m.id]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span aria-hidden className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: hue }} />
              <span className="text-ink-1 font-semibold text-[15px] break-words">{m.label}</span>
            </div>
            <p className="text-ink-2 text-body leading-relaxed break-words">{m.desc}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-auto pt-4 border-t border-line flex-wrap">
          <span className="text-caption text-ink-3 font-mono bg-surface-2 px-1.5 py-0.5 rounded-md border border-line">{m.api}</span>
          {m.live ? (
            <span className="inline-flex items-center gap-1.5 text-caption px-2 py-0.5 rounded-full border border-line text-ink-2 font-semibold">
              <span aria-hidden className="w-1 h-1 rounded-full bg-accent animate-pulse motion-reduce:animate-none" />
              Live
            </span>
          ) : (
            <span className="text-caption text-ink-3 bg-surface-2 px-2 py-0.5 rounded-full border border-line">Catalog</span>
          )}
          <svg className="w-4 h-4 text-ink-3 group-hover:text-accent transition-colors ml-auto shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </div>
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
        fit: 'object-contain bg-black',
      }
    }
    // Pin and label come from the same reading; without one, neither shows
    const lat = parseFloat(t.iss.data?.iss_position?.latitude)
    const lng = parseFloat(t.iss.data?.iss_position?.longitude)
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      map.satellites = { text: `ISS now at ${lat.toFixed(1)}°, ${lng.toFixed(1)}°`, pin: issPin(lat, lng) }
    }
    return map
  }, [t.apod.data, t.epic.data, t.iss.data])

  return (
    <div className="relative isolate min-h-screen bg-bg text-ink-1">
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-eng)', 'var(--cat-sim)']} />
      {/* Hero, with the telemetry row docked at its foot */}
      <Hero t={t} />

      {/* Category chips + module grid */}
      <div className="mx-auto max-w-container px-6 pt-6 pb-16">
        <Reveal>
          <h2 id="feeds" tabIndex={-1} className="eyebrow mb-3 outline-none">Filter feeds</h2>
          <div data-mo-tabs className="flex flex-wrap items-center gap-2 mb-6">
            {CATEGORIES.map(c => {
              const isActive = filter === c.key
              const count = c.key === 'all' ? MODULES.length : MODULES.filter(m => m.cat === c.key).length
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setFilter(c.key)}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-accent text-accent-ink border-transparent'
                      : 'bg-surface-1 text-ink-2 border-line hover:border-line-strong hover:text-ink-1'
                  }`}
                >
                  {c.key !== 'all' && (
                    <span aria-hidden className="w-1.5 h-1.5 rounded-full" style={{ background: isActive ? 'var(--accent-ink)' : CAT_HUES[c.key] }} />
                  )}
                  {c.label}
                  <span className={`tabular-nums text-[10px] font-mono ${isActive ? 'text-accent-ink/70' : 'text-ink-3'}`}>{count}</span>
                </button>
              )
            })}
            <span className="text-ink-3 text-xs ml-2 tabular-nums"><Roll quiet value={filtered.length} /> shown</span>
          </div>
        </Reveal>

        <Arrive watch={filtered}>
        <div className="cv-auto-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filtered.map((m) => (
            <div key={m.id} className="h-full">
              <ModuleCard m={m} live={live[m.id]} />
            </div>
          ))}
        </div>
        </Arrive>

        {filtered.length === 0 && (
          <div className="text-center py-20 rounded-card border border-line bg-surface-1 mt-6 p-8">
            <p className="text-ink-1 font-semibold mb-1">No feeds in this category</p>
            <p className="text-ink-3 text-sm mb-5">Try a different filter or browse all eleven.</p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink-1 transition-colors hover:border-accent"
            >
              View all feeds
            </button>
          </div>
        )}
      </div>

      {/* Stats footer */}
      <div className="cv-auto mx-auto max-w-container px-6 pb-16">
        <Reveal>
          <p className="eyebrow mb-3">By the numbers</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {[
              { n: '11',     l: 'live modules',    sub: 'each a distinct NASA / CNEOS feed' },
              { n: '19+',    l: 'proxy routes',    sub: 'BE hides every API key' },
              { n: '240 K',  l: 'media files',     sub: 'NASA Image & Video Library' },
              { n: '10 min', l: 'cache TTL',       sub: 'stale fallback on 429' },
            ].map(({ n, l, sub }) => (
              <div key={l} className="rounded-card border border-line bg-surface-1 p-4 sm:p-5 min-w-0">
                <div className="text-2xl sm:text-3xl font-semibold tabular-nums text-ink-1"><Roll value={n} /></div>
                <div className="text-caption text-ink-3 uppercase tracking-[0.18em] font-mono mt-1">{l}</div>
                <div className="text-caption text-ink-3 mt-1 leading-snug break-words">{sub}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

    </div>
  )
}

export default Science
