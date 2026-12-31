// EarthEvents: natural events that are still open at NASA EONET, on the Earth
// as the satellites photographed it yesterday.
//
//   map      every event is an ember; the nearest one to a tap is chosen
//   closer   the place of the chosen event, also from yesterday's pass
//   list     all of them; pointing at a line lights its ember

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import useKind from '../../hooks/useKind'
import { fetchEarthEvents, formatNumber } from '../../api/nasa'
import { ModuleHero, Stage, StageWait, FilterChips, FriendlyError, Notice, SectionHeader } from './ModuleShell'
import WorldMap, { Pin, x, y } from './WorldMap'
import { earthYesterday, placeYesterday } from './gibs'
import { Draw, Result } from '../redesign/motion'
import { AutoLoad, Button, OutsidePicture, useReveal } from '../ui'
import { DrawnGround } from './drawn'
import '../../styles/picked.css'

/* ── Category config ── */
const CATEGORIES = {
  wildfires:    { key: 'wildfires',    label: 'Wildfires',   one: 'Wildfire',   color: '#ff5a3c' },
  volcanoes:    { key: 'volcanoes',    label: 'Volcanoes',   one: 'Volcano',    color: '#ffb020' },
  severeStorms: { key: 'severeStorms', label: 'Storms',      one: 'Storm',      color: '#c084fc' },
  floods:       { key: 'floods',       label: 'Floods',      one: 'Flood',      color: '#60a5fa' },
  earthquakes:  { key: 'earthquakes',  label: 'Earthquakes', one: 'Earthquake', color: '#fde047' },
  landslides:   { key: 'landslides',   label: 'Landslides',  one: 'Landslide',  color: '#d6a26a' },
  seaLakeIce:   { key: 'seaLakeIce',   label: 'Ice',         one: 'Ice',        color: '#67e8f9' },
  other:        { key: 'other',        label: 'Other',       one: 'Event',      color: '#cbd5e1' },
}
const KINDS = ['all', ...Object.keys(CATEGORIES)]

const categoryOf = (event) => {
  const id = (event.categories?.[0]?.id || event.categories?.[0]?.title || '').toLowerCase()
  if (id.includes('wildfire') || id.includes('fire')) return CATEGORIES.wildfires
  if (id.includes('volcan')) return CATEGORIES.volcanoes
  if (id.includes('storm') || id.includes('cyclon') || id.includes('hurricane') || id.includes('typhoon')) return CATEGORIES.severeStorms
  if (id.includes('flood')) return CATEGORIES.floods
  if (id.includes('earthquake')) return CATEGORIES.earthquakes
  if (id.includes('landslide')) return CATEGORIES.landslides
  if (id.includes('ice') || id.includes('snow')) return CATEGORIES.seaLakeIce
  return CATEGORIES.other
}

// Areas come as nested polygons: use their first corner.
const cornerOf = (geo) => (geo?.coordinates ? geo.coordinates.flat(Infinity).slice(0, 2) : null)
const lastOf = (event) => event.geometry?.[event.geometry.length - 1]
// Latest [lng, lat] of an event.
const pointOf = (event) => cornerOf(lastOf(event))

const placeName = ([lng, lat]) => `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(1)}° ${lng < 0 ? 'W' : 'E'}`
const dayName = (date, year) => (date ? new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year && { year: 'numeric' }) }) : '')
const sizeOf = (geo) => (geo?.magnitudeValue ? `${formatNumber(Math.round(geo.magnitudeValue))} ${geo.magnitudeUnit === 'kts' ? 'knots of wind' : geo.magnitudeUnit}` : null)
// "Karangtang Volcano, Indonesia": the name, then where it is.
const nameOf = (title) => { const at = title.indexOf(','); return at < 0 ? [title, ''] : [title.slice(0, at), title.slice(at + 1).trim()] }

const wantsSky = () => !navigator.connection?.saveData

/* ── The chosen event, closer ── */
const Closer = ({ event, onStep, many }) => {
  const kind = categoryOf(event)
  const at = pointOf(event)
  const geo = lastOf(event)
  const [name, where] = nameOf(event.title)
  const shot = useMemo(() => at && placeYesterday(at[0], at[1]), [event.id]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid border-t border-line sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {shot && (
        <Result on={shot.src} how="focus">
          <div className="relative aspect-[19/12] overflow-hidden bg-surface-1">
            <OutsidePicture
              key={shot.src} src={shot.src} width={760} height={480} fallback={<DrawnGround at={at} />}
              alt={shot.date ? `${event.title}, seen from orbit on ${dayName(shot.date, true)}` : `The region of ${event.title}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* the exact spot */}
            <svg viewBox="0 0 100 100" aria-hidden className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2" fill="none" stroke={kind.color} strokeWidth="2.5">
              <circle cx="50" cy="50" r="26" />
              <path d="M50 4v14M50 82v14M4 50h14M82 50h14" strokeLinecap="round" />
            </svg>
          </div>
        </Result>
      )}
      <div className="flex min-w-0 flex-col justify-between gap-6 p-5 sm:p-7 lg:p-8">
        <div className="min-w-0" aria-live="polite">
          <p className="flex items-center gap-2 text-sm font-medium" style={{ color: kind.color }}>
            <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: kind.color }} />
            {kind.one}
          </p>
          <h2 className="mt-2 text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-[1.75rem]">{name}</h2>
          <p className="mt-2 text-body text-ink-2">
            {[where, at && placeName(at)].filter(Boolean).join(' · ')}
          </p>
          <p className="mt-1 text-body text-ink-2">
            {[sizeOf(geo), geo?.date && `Last report ${dayName(geo.date, true)}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" className="!min-h-[44px] !rounded-full !px-5 !font-semibold" disabled={!many} onClick={() => onStep(1)}>Next event</Button>
          <Button className="!min-h-[44px] !rounded-full !px-5" disabled={!many} onClick={() => onStep(-1)}>Previous</Button>
          {event.sources?.[0]?.url && (
            <Button variant="subtle" className="!min-h-[44px] !rounded-full !px-4" href={event.sources[0].url} target="_blank" rel="noopener noreferrer">Read the report</Button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ── One line of the list ── */
const EventLine = ({ event, selected, onSelect, onPoint }) => {
  const kind = categoryOf(event)
  const geo = lastOf(event)
  const [name, where] = nameOf(event.title)
  return (
    <button
      type="button"
      onClick={() => onSelect(event.id)}
      onMouseEnter={() => onPoint(event.id)}
      onMouseLeave={() => onPoint(null)}
      onFocus={() => onPoint(event.id)}
      onBlur={() => onPoint(null)}
      aria-pressed={selected}
      className={`picked-glass group flex min-h-[4.5rem] w-full items-center gap-4 rounded-2xl px-3 py-3 text-left transition-colors sm:px-4 ${selected ? '' : 'hover:bg-surface-1'}`}
    >
      <span aria-hidden className="relative h-3 w-3 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125" style={{ background: kind.color, boxShadow: `0 0 0 5px ${kind.color}2e` }} />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[0.9375rem] font-semibold leading-snug text-ink-1">{name}</span>
        {(where || sizeOf(geo)) && <span className="mt-0.5 block break-words text-sm leading-snug text-ink-2">{[where, sizeOf(geo)].filter(Boolean).join(' · ')}</span>}
      </span>
      <span className="shrink-0 text-sm tabular-nums text-ink-2">{dayName(geo?.date)}</span>
    </button>
  )
}

const EarthEvents = () => {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [pointed, setPointed] = useState(null)
  const [filter, setFilter] = useKind(KINDS)
  const [updated, setUpdated] = useState(null)
  const abortRef = useRef(null)
  const stageRef = useRef(null)

  const fetchEvents = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    const { data, error: err } = await fetchEarthEvents({ limit: 100, status: 'open' }, { signal: controller.signal })
    if (controller.signal.aborted) return
    if (err) { setError(err); setLoading(false); return }
    if (data?.events) { setEvents(data.events); setUpdated(new Date()) }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchEvents()
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [fetchEvents])

  const byCategory = useMemo(() => {
    const m = {}
    events.forEach(e => {
      const k = categoryOf(e).key
      m[k] = (m[k] || 0) + 1
    })
    return m
  }, [events])

  const filtered = useMemo(() => {
    if (filter === 'all') return events
    return events.filter(e => categoryOf(e).key === filter)
  }, [events, filter])

  const shown = useReveal(filtered, { key: filter })
  const mappable = useMemo(() => filtered.filter(pointOf), [filtered])
  // Something is always open: the newest event until another one is chosen.
  const chosen = mappable.find(e => e.id === selectedId) || mappable[0]
  const lit = mappable.find(e => e.id === pointed) || chosen
  const track = chosen?.geometry?.length > 1 ? chosen.geometry.map(cornerOf).filter(Boolean) : null

  const pickNearest = (lng, lat, reach) => {
    let best = null
    mappable.forEach((e) => {
      const [a, b] = pointOf(e)
      const far = Math.hypot(a - lng, b - lat)
      if (far < reach && (!best || far < best.far)) best = { far, id: e.id }
    })
    if (best) setSelectedId(best.id)
  }
  const step = (by) => {
    const at = mappable.indexOf(chosen)
    setSelectedId(mappable[(at + by + mappable.length) % mappable.length].id)
  }
  const selectFromList = (id) => {
    setSelectedId(id)
    if (events.find(e => e.id === id && pointOf(e))) stageRef.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const chipOptions = useMemo(() => {
    const opts = [{ key: 'all', label: 'All', count: events.length, whole: true }]
    Object.values(CATEGORIES).forEach(c => {
      const count = byCategory[c.key] || 0
      if (count > 0) opts.push({ key: c.key, label: c.label, count, hue: c.color })
    })
    return opts
  }, [events.length, byCategory])

  const sky = useMemo(() => (wantsSky() ? earthYesterday(window.innerWidth < 700 ? 1400 : 2048) : null), [])

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Earth *events*"
        subtitle="Fires, volcanoes and storms that are still going on, on the Earth as satellites photographed it yesterday."
        updated={updated}
        loading={loading}
        facts={[
          { label: 'wildfires', value: error ? null : byCategory.wildfires || 0 },
          { label: 'volcanoes', value: error ? null : byCategory.volcanoes || 0 },
          { label: 'storms', value: error ? null : byCategory.severeStorms || 0 },
        ]}
      />

      {error ? <FriendlyError error={error} onRetry={fetchEvents} /> : (
        <>
          {!loading && <FilterChips label="Kind of event" unit={['event', 'events']} options={chipOptions} value={filter} onChange={setFilter} />}

          <div ref={stageRef} className="scroll-mt-24">
            <Stage label="Map of the events">
              <WorldMap look="day" sky={sky} focus={chosen && pointOf(chosen)} onPick={pickNearest} label={`${mappable.length} events on a map of the Earth`} under={<span aria-hidden className="absolute inset-0 bg-[#05070d]/40" />}>
                {track && (
                  <polyline points={track.map(([a, b]) => `${x(a)},${y(b)}`).join(' ')} fill="none" stroke={categoryOf(chosen).color} strokeWidth="2" strokeOpacity="0.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
                )}
                <Draw on={mappable}>
                  <g>
                    {mappable.map((e) => <g key={e.id} data-pop><Pin at={pointOf(e)} hue={categoryOf(e).color} size={mappable.length > 40 ? 6 : 8} /></g>)}
                  </g>
                </Draw>
                {lit && (
                  <g key={lit.id}>
                    <circle className="ev-ping" cx={x(pointOf(lit)[0])} cy={y(pointOf(lit)[1])} r="7" fill="none" stroke={categoryOf(lit).color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    <Pin at={pointOf(lit)} hue={categoryOf(lit).color} size={11} active />
                  </g>
                )}
              </WorldMap>
              {chosen && <Closer event={chosen} onStep={step} many={mappable.length > 1} />}
              {loading && <div className="relative h-64"><StageWait>Looking for open events</StageWait></div>}
            </Stage>
          </div>

          {!loading && (filtered.length === 0 ? (
            <Notice title="Nothing of this kind right now" action={filter !== 'all' ? 'Show all events' : null} onAction={() => setFilter('all')}>The list changes a few times a day.</Notice>
          ) : (
            <section>
              <SectionHeader>{events.length >= 100 ? 'The 100 newest' : 'All events'}</SectionHeader>
              <AutoLoad feed={shown} unit={['event', 'events']} how="row" className="-mx-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:-mx-4 lg:grid-cols-2">
                {shown.items.map(ev => (
                  <EventLine key={ev.id} event={ev} selected={chosen?.id === ev.id} onSelect={selectFromList} onPoint={setPointed} />
                ))}
              </AutoLoad>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

export default EarthEvents
