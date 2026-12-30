// SatelliteViewer: the space station and any other satellite, on the Earth as
// the Sun lights it right now.
//
//   map        day and night side, the ISS where it is (asked every 5 seconds)
//              and the lap it flies next, and the same for the chosen satellite
//   chosen     its orbit in numbers and as a sketch, and its two-line elements
//   catalogue  every tracked satellite, searched while typing
//   crew       who is up there today
//
// The ISS position comes from the feed. Everything else about an orbit is worked
// out here from its elements, see orbit.js.

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { fetchISS as fetchISSPosition, fetchAstros, fetchTLE } from '../../api/nasa'
import { ModuleHero, Stage, SectionHeader, FilterChips, SearchField, FriendlyError, ListAge, Notice, Facts } from './ModuleShell'
import WorldMap, { NightSide, Pin, x, y } from './WorldMap'
import { parseTLE, orbitFacts, placeAt, trackOf, issTrack, cutAtDateLine } from './orbit'
import { Arrive, Draw, Result } from '../redesign/motion'
import { AutoLoad, Bone, useAutoLoad } from '../ui'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import '../../styles/picked.css'

const FAMOUS = [
  ['HUBBLE', 'Hubble'], ['ISS', 'ISS'], ['TESS', 'TESS'], ['LANDSAT 8', 'Landsat 8'], ['STARLINK', 'Starlink'], ['GOES', 'GOES'],
].map(([key, label]) => ({ key, label }))
const ISS_ID = 25544
const ISS_HUE = '#ffb454'
const SAT_HUE = '#7dd3fc'
const PAGE = 20

// The catalogue lists the Hubble telescope as HST; "HUBBLE" only finds cubesats.
const catalogueTerm = (q) => (/^hubble( space telescope)?$/i.test(q.trim()) ? 'HST' : q)
const nameOf = (sat) => (sat.name === 'HST' ? 'Hubble Space Telescope' : sat.name)
const shortOf = (sat) => (sat.name === 'HST' ? 'Hubble' : sat.name.slice(0, 22))
const degrees = ([lng, lat]) => `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(1)}° ${lng < 0 ? 'W' : 'E'}`
const lapOf = (min) => (min >= 2880 ? `${(min / 1440).toFixed(1)} days` : min >= 180 ? `${(min / 60).toFixed(1)} h` : `${min.toFixed(1)} min`)
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ── The lap ahead, fading out towards its end ── */
const Track = ({ points, hue }) => (
  <g fill="none" stroke={hue} strokeLinecap="round" strokeLinejoin="round">
    {cutAtDateLine(points).map((part, i) => part.length > 1 && (
      <path key={i} d={`M${part.map((p) => `${x(p[0]).toFixed(2)} ${y(p[1]).toFixed(2)}`).join('L')}`} strokeWidth="2" strokeOpacity={i ? 0.5 : 0.85} vectorEffect="non-scaling-stroke" />
    ))}
  </g>
)

/* ── Glides from one position to the next, except over the date line ── */
const Craft = ({ at, hue, name, below }) => {
  const last = useRef(at)
  const jump = Math.abs(at[0] - last.current[0]) > 90
  useEffect(() => { last.current = at }, [at])
  const left = at[0] > 120
  return (
    <g className="motion-reduce:!transition-none" style={{ transform: `translate(${at[0]}px, ${-at[1]}px)`, transition: jump ? 'none' : 'transform 5s linear' }}>
      <circle className="ev-ping" cx={x(0)} cy={y(0)} r="7" fill="none" stroke={hue} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <Pin at={[0, 0]} hue={hue} size={11} active />
      <text
        x={x(left ? -5 : 5)} y={y(0) + (below ? 6.4 : -3)} textAnchor={left ? 'end' : 'start'} fill="#fff" stroke="#03040c" strokeWidth="1.1" paintOrder="stroke"
        className="text-[6.5px] font-semibold sm:text-[4.6px]"
      >{name}</text>
    </g>
  )
}

/* ── The orbit of one satellite: tilt, stretch and height above ground ── */
const OrbitSketch = ({ inclination, eccentricity, altitude }) => {
  const rx = Math.min(74, 27 * (1 + Math.max(0, altitude || 0) / 6371))
  const ry = rx * 0.34
  const ecc = Math.min(0.8, eccentricity || 0)
  const room = rx * (1 + ecc) + 7
  return (
    <Draw>
      <svg viewBox={`${-room} ${-room * 0.8} ${room * 2} ${room * 1.6}`} className="h-44 w-full sm:h-52" role="img" aria-label={`Orbit tilted ${inclination.toFixed(0)} degrees`}>
        <defs>
          <radialGradient id="sat-earth" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#5aa9ff" /><stop offset="0.55" stopColor="#1f4fa8" /><stop offset="1" stopColor="#0a1633" /></radialGradient>
          <clipPath id="sat-front"><rect x="-120" y="0" width="240" height="120" /></clipPath>
        </defs>
        <g transform={`rotate(${-Math.min(inclination, 180 - inclination)}) translate(${rx * ecc} 0)`} fill="none" stroke={SAT_HUE}>
          <path d={`M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`} strokeOpacity="0.4" strokeWidth="1.3" />
        </g>
        <circle r="22" fill="url(#sat-earth)" />
        <path d="M-30 0H30" stroke="#fff" strokeOpacity="0.35" strokeDasharray="2.5 3" />
        <g transform={`rotate(${-Math.min(inclination, 180 - inclination)}) translate(${rx * ecc} 0)`} fill="none" stroke={SAT_HUE}>
          <path data-draw d={`M ${-rx} 0 A ${rx} ${ry} 0 0 0 ${rx} 0`} strokeWidth="2.2" strokeLinecap="round" />
          <circle data-pop cx={rx} cy="0" r="4.5" fill="#fff" stroke="none" />
        </g>
      </svg>
    </Draw>
  )
}

/* ── One line of the catalogue ── */
const SatelliteLine = ({ sat, active, onSelect }) => {
  const orbit = orbitFacts(parseTLE(sat.line1, sat.line2))
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`picked-glass flex min-h-[4.5rem] w-full items-center gap-4 rounded-2xl px-3 py-3 text-left transition-colors sm:px-4 ${active ? '' : 'hover:bg-surface-1'}`}
    >
      <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${active ? '' : 'bg-ink-3/50'}`} style={active ? { background: SAT_HUE, boxShadow: `0 0 12px ${SAT_HUE}` } : undefined} />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[0.9375rem] font-medium leading-snug text-ink-1">{nameOf(sat)}</span>
        {/* Re-entered satellites stay listed with their last elements, so show how old they are. */}
        <span className="mt-0.5 block text-sm leading-snug text-ink-2">No. {sat.satelliteId} · data from {sat.date?.slice(0, 10) || 'an unknown date'}</span>
      </span>
      {orbit && <span className="shrink-0 text-right text-[0.9375rem] font-medium tabular-nums text-ink-1">{Math.round(orbit.altitude).toLocaleString()} km</span>}
    </button>
  )
}

const SatelliteViewer = () => {
  const [iss, setIss] = useState(null)        // { at, before, altitude, velocity }
  const [now, setNow] = useState(Date.now)
  const [people, setPeople] = useState([])
  const [crewAsOf, setCrewAsOf] = useState(null)
  const [searchQuery, setSearchQuery] = useState('HUBBLE')
  const [asked, setAsked] = useState('HUBBLE')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [chosen, setChosen] = useState(null)
  const [updated, setUpdated] = useState(null)
  const stageRef = useRef(null)

  const fetchISSTick = useCallback(async () => {
    const { data, error: err } = await fetchISSPosition()
    setNow(Date.now())
    if (!data?.iss_position) { setError(err || 'No answer'); return }
    const at = [parseFloat(data.iss_position.longitude), parseFloat(data.iss_position.latitude)]
    setError(null)
    // The same answer twice says nothing about the direction.
    setIss((was) => (was && was.at[0] === at[0] ? was : { at, before: was?.at || null, altitude: data.altitude, velocity: data.velocity }))
    setUpdated(new Date())
  }, [])

  const fetchPeople = useCallback(async () => {
    const { data } = await fetchAstros()
    if (data?.people) { setPeople(data.people); setCrewAsOf(data.as_of) }
  }, [])

  // Every 5 seconds, while somebody is looking
  useEffect(() => {
    Promise.all([fetchISSTick(), fetchPeople()]).finally(() => setLoading(false))
    const timer = setInterval(() => { if (!document.hidden) fetchISSTick() }, 5000)
    return () => clearInterval(timer)
  }, [fetchISSTick, fetchPeople])

  const catalogue = useAutoLoad({
    key: asked, id: (sat) => sat.satelliteId, gap: 800,
    load: async ({ page, signal }) => {
      const params = { search: catalogueTerm(asked), page_size: PAGE }
      const { data, error: err } = await fetchTLE(page > 1 ? { ...params, page } : params, { signal })
      if (!data?.member) return { error: err || 'No answer' }
      // A server that does not pass `page` on answers with the first page again,
      // and its total counts the whole catalogue whatever was searched for.
      const again = page > 1 && data.parameters?.page !== page
      const done = again || data.member.length < PAGE || page * PAGE >= data.totalItems
      return { items: again ? [] : data.member, total: done ? undefined : data.totalItems, done }
    },
  })
  const satellites = catalogue.items

  // Searches while typing; Enter and the famous ones do not wait.
  const ask = (q) => { if (q.trim() && q.trim() !== asked) { setChosen(null); setAsked(q.trim()) } }
  const typed = useDebouncedValue(searchQuery, 400)
  useEffect(() => { ask(typed) }, [typed]) // eslint-disable-line react-hooks/exhaustive-deps
  const onQuickPick = (q) => { setSearchQuery(q); ask(q) }

  // The first match until another one is chosen
  const sat = chosen || satellites[0]
  const elements = useMemo(() => (sat ? parseTLE(sat.line1, sat.line2) : null), [sat])
  const orbit = orbitFacts(elements)
  const isISS = sat?.satelliteId === ISS_ID
  const stale = elements && !isISS && Math.abs(now - elements.epoch) > 12 * 86_400_000

  const issPath = useMemo(() => (iss?.before ? issTrack(iss.before, iss.at) : null), [iss])
  const minute = Math.floor(now / 60_000)
  const satPath = useMemo(() => (elements && !isISS && !stale ? trackOf(elements, minute * 60_000) : null), [elements, isISS, stale, minute])
  const satAt = satPath && placeAt(elements, now)
  const night = useMemo(() => <NightSide time={minute * 60_000} />, [minute])

  const choose = (s) => {
    setChosen(s)
    stageRef.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
  }

  const crews = useMemo(() => {
    const m = {}
    people.forEach((p) => { (m[p.craft] ||= []).push(p.name) })
    return Object.entries(m)
  }, [people])

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Satellite *tracker*"
        subtitle="The space station over the Earth as it is lit right now, and the next lap of any satellite you pick."
        updated={updated}
        loading={loading}
        facts={[
          { label: 'ISS height', value: iss?.altitude ? `${Math.round(iss.altitude)} km` : null },
          { label: 'ISS speed', value: iss?.velocity ? `${Math.round(iss.velocity / 10) * 10} km/h`.replace(/^(\d\d)/, '$1,') : null },
          { label: 'people in space', value: people.length || null },
        ]}
      />

      {!iss && !loading && <FriendlyError error={error} onRetry={fetchISSTick} />}

      <div ref={stageRef} className="scroll-mt-24">
        <Stage label="Live map">
          <div className="relative">
            <WorldMap
              look="day" focus={iss?.at || satAt || [0, 0]} under={night}
              label={[iss && `The space station is over ${degrees(iss.at)}`, satAt && `${nameOf(sat)} is over ${degrees(satAt)}`].filter(Boolean).join('. ') || 'The Earth, day and night side'}
            >
              {satPath && <Track points={satPath} hue={SAT_HUE} />}
              {issPath && <Track points={issPath} hue={ISS_HUE} />}
              {satAt && <Craft key={sat.satelliteId} at={satAt} hue={SAT_HUE} name={shortOf(sat)} below={iss && Math.abs(iss.at[1] - satAt[1]) < 10 && satAt[1] < iss.at[1]} />}
              {iss && <Craft at={iss.at} hue={ISS_HUE} name="ISS" />}
            </WorldMap>
          </div>
          <p className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line px-5 py-4 text-body text-ink-2 sm:px-8">
            <span className="flex items-center gap-2.5"><i aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: ISS_HUE }} />Space station <span className="whitespace-nowrap tabular-nums text-ink-1">{iss ? degrees(iss.at) : 'position not known'}</span></span>
            {satAt && <span className="flex items-center gap-2.5"><i aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SAT_HUE }} />{shortOf(sat)} <span className="whitespace-nowrap tabular-nums text-ink-1">{degrees(satAt)}</span></span>}
          </p>

          {sat && elements && orbit && (
            <Result on={sat.satelliteId} how="side" quiet>
              <div className="grid items-center gap-x-10 gap-y-3 border-t border-line p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="min-w-0 space-y-6">
                  <div>
                    <h2 className="break-words text-2xl font-semibold leading-tight tracking-tight sm:text-[1.75rem]">{nameOf(sat)}</h2>
                    <p className="mt-2 text-body text-ink-2">
                      No. {sat.satelliteId}, orbit data from {sat.date?.slice(0, 10) || 'an unknown date'}.
                      {stale && ' Too far from today to say where it is now.'}
                    </p>
                  </div>
                  <Facts
                    items={[
                      { label: 'above ground', value: `${Math.round(orbit.altitude).toLocaleString()} km` },
                      { label: 'one lap', value: lapOf(orbit.periodMinutes) },
                      { label: 'tilt to the equator', value: `${elements.inclination.toFixed(2)}°` },
                      { label: 'out of round', value: elements.eccentricity.toFixed(5), title: 'Eccentricity: 0 is a circle' },
                    ]}
                  />
                </div>
                <OrbitSketch inclination={elements.inclination} eccentricity={elements.eccentricity} altitude={orbit.altitude} />
                <details className="group min-w-0 lg:col-span-2">
                  <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded-full text-body font-medium text-ink-1 [&::-webkit-details-marker]:hidden">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-4 w-4 transition-transform group-open:rotate-90"><path d="m9 6 6 6-6 6" /></svg>
                    Two-line elements
                  </summary>
                  <div tabIndex={0} role="group" aria-label="Two-line elements" className="mt-2 overflow-x-auto rounded-2xl bg-white/[0.06] p-4 scrollbar-thin" data-lenis-prevent>
                    <pre className="w-max font-mono text-sm leading-relaxed text-ink-1">{sat.line1}{'\n'}{sat.line2}</pre>
                  </div>
                </details>
              </div>
            </Result>
          )}
        </Stage>
      </div>

      <section>
        <SectionHeader>Pick a satellite</SectionHeader>
        <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <SearchField value={searchQuery} onChange={setSearchQuery} onSubmit={ask} label="Search satellites" placeholder="Name or number" />
          <FilterChips label="Well-known satellites" options={FAMOUS} value={searchQuery.toUpperCase()} onChange={onQuickPick} />
        </div>
        <AutoLoad
          feed={catalogue} how="row" className="-mx-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:-mx-4 lg:grid-cols-2" first={6} unit={['satellite', 'satellites']}
          skeleton={<div className="space-y-2.5 p-4"><Bone className="h-4 w-2/5" /><Bone className="h-3 w-3/5" /></div>}
          empty={<Notice title={`No satellite called "${asked}"`}>Try a shorter name, or its catalogue number.</Notice>}
        >
          {satellites.map((s) => <SatelliteLine key={s.satelliteId} sat={s} active={sat?.satelliteId === s.satelliteId} onSelect={() => choose(s)} />)}
        </AutoLoad>
      </section>

      {!loading && (
        <section>
          <SectionHeader trailing={<ListAge asOf={crewAsOf} />}>In space today</SectionHeader>
          {people.length === 0 ? (
            <Notice title="The crew list is not answering" action="Try again" onAction={fetchPeople}>The map does not need it.</Notice>
          ) : (
            <Arrive>
              <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
                {crews.map(([craft, names]) => (
                  <div key={craft} className="flex gap-6 border-t border-line-strong pt-5">
                    <span className="w-12 shrink-0 text-5xl font-semibold leading-none tracking-tight tabular-nums text-ink-1">{names.length}</span>
                    <div className="min-w-0">
                      <h3 className="text-body text-ink-2">on {craft === 'ISS' ? 'the ISS' : craft}</h3>
                      <p className="mt-1.5 text-lg font-medium leading-relaxed text-ink-1">{names.join(', ')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Arrive>
          )}
        </section>
      )}
    </div>
  )
}

export default SatelliteViewer
