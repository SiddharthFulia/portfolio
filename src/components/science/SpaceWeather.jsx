// SpaceWeather: what the Sun did in the last 30 days.
//
//   flares   the Sun as NASA's SDO photographed it minutes ago, with a ring on
//            every region that flared, where it has turned to by now
//   storms   NOAA's aurora forecast for the next half hour
//   CMEs     the newest frame of SOHO's coronagraph, which blots out the disc
//   chart    30 days, one bar a day; a bar shows only that day in the list
//
// Flares come from NOAA SWPC, storms and ejections from NASA DONKI.

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import useKind from '../../hooks/useKind'
import { fetchFlares, fetchStorms, fetchCMEs, daysAgo, todayStr } from '../../api/nasa'
import { ModuleHero, Stage, StageWait, FilterChips, FriendlyError, Notice, SectionHeader } from './ModuleShell'
import { DrawnSun } from './drawn'
import { Draw, Result } from '../redesign/motion'
import { AutoLoad, Button, OutsidePicture, useReveal } from '../ui'

const DAY = 86_400_000

/* ── Severity buckets ── */
const severityFromFlare = (c = '') => {
  const u = c.toUpperCase()
  if (u.startsWith('X')) return { level: 3, label: 'Severe',   color: '#ff4d4d' }
  if (u.startsWith('M')) return { level: 2, label: 'Strong',   color: '#ff8a3c' }
  if (u.startsWith('C')) return { level: 1, label: 'Moderate', color: '#f5c542' }
  return { level: 0, label: 'Minor', color: '#5cc8e8' }
}
const severityFromKp = (kp) => {
  const n = parseFloat(kp) || 0
  if (n >= 8) return { level: 3, label: 'Severe storm',   color: '#ff4d4d' }
  if (n >= 6) return { level: 2, label: 'Strong storm',   color: '#ff8a3c' }
  if (n >= 5) return { level: 1, label: 'Minor storm',    color: '#f5c542' }
  return { level: 0, label: 'Quiet', color: '#5cc8e8' }
}
const severityFromCmeSpeed = (spd) => {
  const s = parseFloat(spd) || 0
  if (s >= 1500) return { level: 3, label: 'Very fast', color: '#ff4d4d' }
  if (s >= 800)  return { level: 2, label: 'Fast',      color: '#ff8a3c' }
  if (s >= 400)  return { level: 1, label: 'Average',   color: '#f5c542' }
  return { level: 0, label: 'Slow', color: '#5cc8e8' }
}

/* ── The three feeds: how an event is read, and the picture that goes with it ── */
const fluxOf = (c = '') => 10 ** 'ABCMX'.indexOf(c[0]) * (parseFloat(c.slice(1)) || 1)
const FEEDS = {
  flares: {
    label: 'Solar flares', unit: ['flare', 'flares'], hue: 'var(--cat-ai)',
    read: (e) => ({ value: e.classType || '–', power: fluxOf(e.classType), sev: severityFromFlare(e.classType),
      where: e.activeRegionNum ? `Region ${e.activeRegionNum}` : 'Region unknown' }),
    src: 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0171.jpg',
    small: 'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_512_0171.jpg',
    alt: 'The Sun in extreme ultraviolet light, photographed by the Solar Dynamics Observatory',
    says: 'The Sun a few minutes ago, from NASA SDO. The rings mark where it flared.',
    drawnSays: 'The rings mark where it flared.',
  },
  storms: {
    label: 'Geomagnetic storms', unit: ['storm', 'storms'], hue: 'var(--cat-sim)',
    read: (e) => {
      // A storm carries one reading per 3 hours; its strength is the peak.
      const kp = e.allKpIndex?.length ? Math.max(...e.allKpIndex.map(k => k.kpIndex)) : undefined
      return { value: kp ? `Kp ${kp.toFixed(1)}` : 'Kp –', power: kp || 0, sev: severityFromKp(kp), where: 'Whole Earth' }
    },
    src: 'https://services.swpc.noaa.gov/images/animations/ovation/north/latest.jpg',
    alt: "NOAA's forecast of the aurora around the North Pole",
    says: 'Where the aurora should be visible in the next half hour, from NOAA.',
    drawnSays: 'A storm lights a ring like this one around the North Pole.',
    crop: '[&>img]:scale-[1.42] [&>img]:[transform-origin:49%_42%]',
  },
  cmes: {
    label: 'Mass ejections', unit: ['ejection', 'ejections'], hue: 'var(--cat-eng)',
    read: (e) => {
      const best = e.cmeAnalyses?.find(a => a.isMostAccurate) || e.cmeAnalyses?.[0]
      return { value: best?.speed ? `${Math.round(best.speed)} km/s` : 'No speed', power: best?.speed || 0, sev: severityFromCmeSpeed(best?.speed),
        where: e.sourceLocation || (e.activeRegionNum ? `Region ${e.activeRegionNum}` : 'Far side or unknown') }
    },
    src: 'https://soho.nascom.nasa.gov/data/realtime/c2/1024/latest.jpg',
    small: 'https://soho.nascom.nasa.gov/data/realtime/c2/512/latest.jpg',
    alt: "The Sun's outer atmosphere, seen by the SOHO coronagraph with the bright disc covered",
    says: 'Gas streaming off the Sun, from SOHO. A disc covers the Sun itself; the white circle is its size.',
    drawnSays: 'Gas streams off the Sun like this. A disc covers the Sun itself; the white circle is its size.',
  },
}
const FEED_KEYS = Object.keys(FEEDS)

const timeOf = (date) => new Date(date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const dayOf = (t) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/* ── Where a flare is on the disc today ──
 * "N17E55" is the place at the time of the flare. The Sun turns 13.2 degrees a
 * day, and its axis leans towards us by up to 7.25 degrees over the year. */
const DISC = 0.3966 // radius of the Sun in SDO's square picture
const onDisc = (loc) => {
  const m = /^([NS])(\d+)([EW])(\d+)/.exec(loc || '')
  return m && { lat: (m[1] === 'S' ? -1 : 1) * m[2], lon: (m[3] === 'E' ? -1 : 1) * m[4] }
}
const rad = (d) => (d * Math.PI) / 180
function placeOnDisc({ lat, lon }, time) {
  const turned = lon + ((Date.now() - time) / DAY) * 13.2
  if (Math.abs(turned) > 86) return null // on the far side by now
  const lean = rad(7.25 * Math.sin((2 * Math.PI * (Date.now() / DAY - 157 - 0.8)) / 365.25 ))
  const up = Math.sin(rad(lat)) * Math.cos(lean) - Math.cos(rad(lat)) * Math.cos(rad(turned)) * Math.sin(lean)
  return { x: 50 + 100 * DISC * Math.cos(rad(lat)) * Math.sin(rad(turned)), y: 50 - 100 * DISC * up }
}

/** One entry per active region that still faces us, strongest last so it lies on top. */
function regionsOf(flares) {
  const by = {}
  flares.forEach((f) => {
    if (!f.activeRegionNum) return
    const r = (by[f.activeRegionNum] ||= { id: f.activeRegionNum, count: 0, best: '', at: null, time: 0 })
    r.count += 1
    if (!r.best || fluxOf(f.classType) > fluxOf(r.best)) r.best = f.classType
    const at = onDisc(f.sourceLocation)
    const time = Date.parse(f.beginTime)
    if (at && time > r.time) { r.at = at; r.time = time }
  })
  return Object.values(by)
    .map((r) => ({ ...r, spot: r.at && placeOnDisc(r.at, r.time) }))
    .filter((r) => r.spot)
    .sort((a, b) => fluxOf(a.best) - fluxOf(b.best))
}

/* ── The live picture ── */
const Sun = ({ feed, regions, region, onRegion, drawn, onDrawn }) => {
  const { src, small, alt, crop = '' } = FEEDS[feed]
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[36rem]">
      <Result on={feed} how="focus" quiet>
        <div className="sw-disc absolute inset-0 overflow-hidden" data-feed={feed}>
          <OutsidePicture
            key={feed} src={src} srcSet={small && `${small} 512w, ${src} 1024w`} sizes="(min-width: 1024px) 560px, 92vw"
            width={1024} height={1024} alt={alt} fallback={<DrawnSun feed={feed} />}
            onLoad={() => onDrawn(feed, false)} onGone={() => onDrawn(feed, true)}
            className={`h-full w-full object-cover ${crop}`}
          />
        </div>
      </Result>
      {drawn && <p role="status" className="absolute bottom-0 left-1/2 w-max max-w-[92%] -translate-x-1/2 rounded-2xl bg-black/75 px-4 py-2 text-center text-[0.9375rem] leading-snug text-white">The live picture is not available right now, so this one is drawn.</p>}
      {feed === 'flares' && regions.map((r) => {
        const { color } = severityFromFlare(r.best)
        const on = region?.id === r.id
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => onRegion(r.id)}
            aria-pressed={on}
            aria-label={`Region ${r.id}: ${r.count} flares, strongest ${r.best}`}
            className="mo-pop group absolute flex h-11 w-11 [translate:-50%_-50%] items-center justify-center rounded-full"
            style={{ left: `${r.spot.x}%`, top: `${r.spot.y}%` }}
          >
            <span aria-hidden className="absolute inset-1.5 rounded-full border-2 transition-transform duration-200 group-hover:scale-110" style={{ borderColor: on ? '#fff' : color, boxShadow: on ? `0 0 0 3px ${color}` : 'none' }} />
            <span aria-hidden className={`absolute left-full top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md bg-black/75 px-1.5 text-sm font-semibold leading-6 tabular-nums text-white transition-opacity ${on ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>{r.best}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ── 30 days, one bar a day, in the colour of its strongest event ── */
const Timeline = ({ events, feed, day, onDay }) => {
  const [over, setOver] = useState(null)
  const days = useMemo(() => {
    const list = Array.from({ length: 30 }, (_, i) => ({ ago: 29 - i, count: 0, top: null }))
    events.forEach((ev) => {
      const at = 29 - Math.floor((Date.now() - Date.parse(ev.date)) / DAY)
      if (!list[at]) return
      const r = FEEDS[feed].read(ev)
      list[at].count += 1
      if (!list[at].top || r.power > list[at].top.power) list[at].top = r
    })
    return list
  }, [events, feed])
  const max = Math.max(...days.map((d) => d.count), 1)
  const shown = days[over ?? day]
  const [one, many] = FEEDS[feed].unit

  // One stop for Tab, arrows go from day to day.
  const stop = day ?? days.findLastIndex((d) => d.count)
  const onKeyDown = (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!way) return
    e.preventDefault()
    let el = e.target
    do el = way > 0 ? el.nextElementSibling : el.previousElementSibling
    while (el?.disabled)
    el?.focus()
  }

  return (
    <div>
      <p className="mb-4 min-h-[1.5rem] text-body text-ink-2" aria-live="polite">
        {shown ? <><span className="font-semibold text-ink-1">{dayOf(Date.now() - shown.ago * DAY)}</span>: {shown.count} {shown.count === 1 ? one : many}{shown.top ? `, strongest ${shown.top.value}` : ''}</>
          : 'The last 30 days. Pick a day to see only that one.'}
      </p>
      <Draw on={events}>
        <div className="flex h-36 items-end sm:h-44" role="group" aria-label="The last 30 days" onKeyDown={onKeyDown} onMouseLeave={() => setOver(null)}>
          {days.map((d, i) => (
            <button
              key={d.ago}
              type="button"
              disabled={!d.count}
              tabIndex={i === stop ? 0 : -1}
              onMouseEnter={() => setOver(i)}
              onFocus={() => setOver(i)}
              onBlur={() => setOver(null)}
              onClick={() => onDay(day === i ? null : i)}
              aria-pressed={day === i}
              aria-label={`${dayOf(Date.now() - d.ago * DAY)}, ${d.count} ${d.count === 1 ? one : many}`}
              className="group flex h-full min-w-0 flex-1 items-end px-px sm:px-[2px]"
            >
              <span
                data-grow={d.count ? '' : undefined}
                className={`block w-full rounded-t-[4px] transition-opacity duration-150 ${day != null && day !== i ? 'opacity-30' : 'group-hover:opacity-80'}`}
                style={{ height: d.count ? `${Math.max(5, (d.count / max) * 100)}%` : 2, background: d.top ? d.top.sev.color : 'rgb(var(--line-c) / 0.18)' }}
              />
            </button>
          ))}
        </div>
      </Draw>
      <div className="mt-2 flex justify-between border-t border-line-strong pt-2 text-sm tabular-nums text-ink-2">
        <span>{dayOf(Date.now() - 29 * DAY)}</span><span>{dayOf(Date.now() - 14 * DAY)}</span><span>Today</span>
      </div>
    </div>
  )
}

/* ── One event ── */
const EventLine = ({ event, feed }) => {
  const { value, sev, where } = FEEDS[feed].read(event)
  return (
    <div className="flex min-h-[4.25rem] items-center gap-4 border-b border-line py-3">
      <span className="w-[6.5rem] shrink-0 text-xl font-semibold leading-none tracking-tight tabular-nums text-ink-1">{value}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[0.9375rem] font-medium leading-snug text-ink-1">
          <span aria-hidden className="flex shrink-0 gap-[3px]">
            {[0, 1, 2, 3].map((i) => <i key={i} className="block h-3 w-[5px] rounded-[2px]" style={{ background: i <= sev.level ? sev.color : 'rgb(var(--line-c) / 0.16)' }} />)}
          </span>
          {sev.label}
        </span>
        <span className="mt-1 block break-words text-sm leading-snug text-ink-2">{where}</span>
      </span>
      <span className="shrink-0 text-right text-sm tabular-nums text-ink-2">{event.date ? timeOf(event.date) : '–'}</span>
    </div>
  )
}

const SpaceWeather = () => {
  const [flares, setFlares] = useState([])
  const [storms, setStorms] = useState([])
  const [cmes, setCmes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [failed, setFailed] = useState({}) // which of the three feeds didn't answer
  const [tab, setTab] = useKind(FEED_KEYS)
  const [day, setDay] = useState(null)       // index of the chosen bar
  const [regionId, setRegionId] = useState(null)
  const [updated, setUpdated] = useState(null)
  const [drawn, setDrawn] = useState({}) // which of the three pictures are only a drawing
  const abortRef = useRef(null)

  const fetchAll = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    const startDate = daysAgo(30)
    const endDate = todayStr()
    const opts = { signal: controller.signal }

    const [f, s, c] = await Promise.all([
      fetchFlares({ startDate, endDate }, opts),
      fetchStorms({ startDate, endDate }, opts),
      fetchCMEs({ startDate, endDate }, opts),
    ])

    if (controller.signal.aborted) return
    setError(f.error || s.error || c.error || null)
    setFailed({ flares: !!f.error, storms: !!s.error, cmes: !!c.error })
    if (Array.isArray(f.data)) setFlares(f.data)
    if (Array.isArray(s.data)) setStorms(s.data)
    if (Array.isArray(c.data)) setCmes(c.data)
    if ([f, s, c].some((r) => Array.isArray(r.data))) setUpdated(new Date())
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAll()
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [fetchAll])

  // Normalise each event set to have a `date` field, newest first
  const lists = useMemo(() => {
    const sort = (list) => list.sort((a, b) => new Date(b.date) - new Date(a.date))
    return {
      flares: sort(flares.map(f => ({ ...f, date: f.beginTime }))),
      storms: sort(storms.map(s => ({ ...s, date: s.startTime }))),
      cmes: sort(cmes.map(c => ({ ...c, date: c.startTime || (c.activityID?.slice(0, 19)) }))),
    }
  }, [flares, storms, cmes])
  const events = lists[tab]
  const strong = useMemo(() => flares.filter(f => /^[MX]/i.test(f.classType || '')).length, [flares])
  const regions = useMemo(() => regionsOf(flares), [flares])
  const region = regions.find((r) => r.id === regionId) || regions[regions.length - 1]

  const top = useMemo(() => events.reduce((best, e) => {
    const r = FEEDS[tab].read(e)
    return !best || r.power > best.power ? { ...r, date: e.date } : best
  }, null), [events, tab])

  const listed = useMemo(() => (day == null ? events : events.filter((e) => 29 - Math.floor((Date.now() - Date.parse(e.date)) / DAY) === day)), [events, day])
  const shown = useReveal(listed, { key: `${tab}|${day}`, step: 30 })
  const pickTab = (key) => { setTab(key); setDay(null) }
  const { unit } = FEEDS[tab]
  const says = FEEDS[tab][drawn[tab] ? 'drawnSays' : 'says']

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Space *weather*"
        subtitle="What the Sun threw at us in the last 30 days: flares, clouds of gas, and the storms they set off here."
        updated={updated}
        loading={loading}
        facts={[
          { label: 'flares', value: failed.flares ? null : flares.length },
          { label: 'strong ones', value: failed.flares ? null : strong, title: 'Class M and X' },
          { label: 'mass ejections', value: failed.cmes ? null : cmes.length },
          { label: storms.length === 1 ? 'storm on Earth' : 'storms on Earth', value: failed.storms ? null : storms.length },
        ]}
      />

      <FriendlyError error={error} onRetry={fetchAll} />

      <FilterChips
        label="Feed" unit={['event', 'events']} value={tab} onChange={pickTab}
        options={Object.entries(FEEDS).map(([key, f]) => ({ key, label: f.label, hue: f.hue, ...(!loading && { count: lists[key].length }) }))}
      />

      <Stage label={FEEDS[tab].label} className="!bg-black">
        <div className="grid items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Sun feed={tab} regions={regions} region={region} onRegion={setRegionId} drawn={drawn[tab]} onDrawn={(feed, is) => setDrawn((now) => ({ ...now, [feed]: is }))} />
          <div className="min-w-0 space-y-8 p-5 pt-2 sm:p-8 lg:pl-4 lg:pr-10">
            {loading ? <div className="relative h-72 overflow-hidden rounded-2xl"><StageWait>Reading the last 30 days</StageWait></div> : (
              <>
                <div>
                  <p className="text-body text-ink-2">{top ? `Strongest in 30 days, ${dayOf(top.date)}` : failed[tab] ? 'This feed is not answering' : 'Nothing in 30 days'}</p>
                  {top && (
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="text-5xl font-semibold leading-none tracking-tight tabular-nums sm:text-6xl" style={{ color: top.sev.color }}>{top.value}</span>
                      <span className="text-lg text-ink-1">{top.sev.label}</span>
                    </p>
                  )}
                  <p className="mt-4 max-w-md text-body text-ink-2">
                    {tab === 'flares' && region
                      ? <>Region <span className="font-semibold text-ink-1">{region.id}</span> faces us now: {region.count} {region.count === 1 ? 'flare' : 'flares'}, the strongest {region.best}. {says}</>
                      : says}
                  </p>
                </div>
                <Timeline events={events} feed={tab} day={day} onDay={setDay} />
              </>
            )}
          </div>
        </div>
      </Stage>

      {!loading && (
        <section>
          <SectionHeader trailing={day != null && <Button className="!min-h-[44px] !rounded-full !px-5" onClick={() => setDay(null)}>Show all 30 days</Button>}>
            {day == null ? `Latest ${unit[1]}` : `${FEEDS[tab].label} on ${dayOf(Date.now() - (29 - day) * DAY)}`}
          </SectionHeader>
          {listed.length === 0 ? (
            <Notice title={failed[tab] ? 'This feed is not answering' : 'A quiet month'}>
              {failed[tab] ? 'The other two still work. Try again in a moment.' : `No ${unit[1]} in the last 30 days.`}
            </Notice>
          ) : (
            <AutoLoad feed={shown} unit={unit} how="row" className="grid grid-cols-1 gap-x-10 lg:grid-cols-2">
              {shown.items.map((ev, i) => <EventLine key={`${tab}-${i}`} event={ev} feed={tab} />)}
            </AutoLoad>
          )}
        </section>
      )}
    </div>
  )
}

export default SpaceWeather
