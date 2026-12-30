// AsteroidTracker: every near-Earth object that came past in the last seven days.
//
//   lanes     the Earth on the left, one lane a day, each rock as far away as it
//             really passed; a click takes the nearest rock
//   chosen    its distance, size, speed and the page about it at JPL
//   list      nearest, biggest or by date, and only the hazardous ones
//
// "Hazardous" is NASA's class: bigger than about 140 m on an orbit that can come
// within 7.5 million km. It does not mean that one is on its way to us.

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { fetchAsteroids, formatNumber, todayStr, daysAgo } from '../../api/nasa'
import { ModuleHero, Stage, StageWait, SectionHeader, FilterChips, FriendlyError, Notice, Facts } from './ModuleShell'
import { Result } from '../redesign/motion'
import { AutoLoad, Button, useReveal } from '../ui'
import '../../styles/picked.css'

const AU_KM = 149_597_870.7
const LD_KM = 384_400 // the distance of the Moon

const nameOf = (a) => a.name.replace(/[()]/g, '').trim()
const kmOf = (a) => parseFloat(a.close_approach_data?.[0]?.miss_distance?.kilometers || 0)
const speedOf = (a) => parseFloat(a.close_approach_data?.[0]?.relative_velocity?.kilometers_per_hour || 0)
const sizesOf = (a) => [a.estimated_diameter?.meters?.estimated_diameter_min || 0, a.estimated_diameter?.meters?.estimated_diameter_max || 0]
const dayOf = (date, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(date).toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' })
const farOf = (km) => (km >= 1e6 ? `${(km / 1e6).toFixed(1)}M km` : `${formatNumber(Math.round(km))} km`)
const moons = (km) => (km / LD_KM < 10 ? (km / LD_KM).toFixed(1) : Math.round(km / LD_KM))
const timeOf = (a) => a.close_approach_data?.[0]?.close_approach_date_full?.split(' ')[1]

/* ── A rock: the same lumps for the same asteroid every time ── */
const rockLook = (a) => {
  let n = +a.id % 9973
  const r = (low, high) => { n = (n * 7919 + 104729) % 99991; return Math.round(low + (n / 99991) * (high - low)) }
  return {
    borderRadius: `${r(38, 62)}% ${r(38, 62)}% ${r(36, 64)}% ${r(36, 64)}% / ${r(38, 62)}% ${r(38, 62)}% ${r(38, 62)}% ${r(38, 62)}%`,
    rotate: `${r(-60, 60)}deg`,
  }
}
const pixels = (a) => Math.min(38, 6 + Math.sqrt((sizesOf(a)[0] + sizesOf(a)[1]) / 2) * 1.05)

const Rock = ({ asteroid, size = pixels(asteroid), className = '', style }) => (
  <span
    aria-hidden
    className={`rock block ${asteroid.is_potentially_hazardous_asteroid ? 'rock-hot' : ''} ${className}`}
    style={{ width: size, height: size * 0.86, ...rockLook(asteroid), ...style }}
  />
)

/* ── The lanes ── */
const START = 15 // where the Moon's side of space begins, in percent of the width
const Lanes = ({ asteroids, days, onlyHazardous, chosen, onChoose }) => {
  const far = Math.max(10, ...asteroids.map((a) => kmOf(a) / LD_KM))
  const at = useCallback((ld) => START + Math.sqrt(ld / far) * (95 - START), [far])
  const placed = useMemo(() => {
    const inLane = {}
    return [...asteroids].sort((a, b) => kmOf(a) - kmOf(b)).map((a) => {
      const lane = days.indexOf(a.approach_date)
      const k = (inLane[lane] = (inLane[lane] || 0) + 1)
      return { a, x: at(kmOf(a) / LD_KM), y: ((lane + 0.5 + [0, -0.2, 0.2][k % 3]) / days.length) * 100 }
    })
  }, [asteroids, days, at])
  const marks = [1, 10, 50, 100, 150].filter((m) => m <= far)

  // The nearest rock to the finger, so nobody has to hit six pixels.
  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    let best = null
    placed.forEach((p) => {
      if (onlyHazardous && !p.a.is_potentially_hazardous_asteroid) return
      const d = Math.hypot(e.clientX - box.left - (p.x / 100) * box.width, e.clientY - box.top - (p.y / 100) * box.height)
      if (d < 44 && (!best || d < best.d)) best = { d, a: p.a }
    })
    if (best) onChoose(best.a)
  }

  return (
    <>
      <div role="img" aria-label={`${asteroids.length} asteroids and how far from the Earth they passed. The list below has them all.`} className="relative h-[25rem] cursor-pointer overflow-hidden sm:h-[27rem]" onClick={pick}>
        <div aria-hidden className="rock-earth absolute top-1/2 [translate:0_-50%] rounded-full" />
        {days.map((d, i) => (
          <div key={d} className="absolute inset-x-0" style={{ top: `${(i / days.length) * 100}%`, height: `${100 / days.length}%` }}>
            {i > 0 && <i className="absolute left-[16%] right-0 top-0 h-px bg-white/[0.07]" />}
          </div>
        ))}
        {marks.map((m) => <i key={m} aria-hidden className="absolute bottom-0 top-0 w-px bg-white/[0.08]" style={{ left: `${at(m)}%` }} />)}
        <span aria-hidden className="absolute top-1/2 h-3 w-3 [translate:-50%_-50%] rounded-full bg-[radial-gradient(circle_at_30%_35%,#f4f1ea,#8f8b84)]" style={{ left: `${at(1)}%` }} />
        {placed.map(({ a, x, y }, i) => {
          const on = chosen?.id === a.id
          const dim = onlyHazardous && !a.is_potentially_hazardous_asteroid
          return (
            <span key={a.id} aria-hidden className={`absolute transition-opacity duration-300 ${on ? 'z-[2]' : ''}`} style={{ left: `${x}%`, top: `${y}%`, opacity: dim ? 0.12 : 1 }}>
              <span className="rock-in absolute" style={{ animationDelay: `${i * 22}ms`, '--from': `${40 + (i % 5) * 9}vw` }}>
                <span className="absolute block -translate-x-1/2 -translate-y-1/2"><Rock asteroid={a} /></span>
                {on && <i className="absolute [translate:-50%_-50%] rounded-full border-2 border-white" style={{ width: pixels(a) + 16, height: pixels(a) + 16 }} />}
              </span>
              {on && <span className={`absolute whitespace-nowrap rounded-md bg-black/75 px-2 text-sm font-semibold leading-6 text-white ${x > 60 ? 'right-6' : 'left-6'} ${y > 50 ? 'bottom-3' : 'top-3'}`}>{nameOf(a)}</span>}
            </span>
          )
        })}
        {days.map((d, i) => <span key={d} aria-hidden className="absolute left-4 z-[1] -translate-y-1/2 text-sm font-medium text-white [text-shadow:0_1px_6px_#000] sm:left-6" style={{ top: `${((i + 0.5) / days.length) * 100}%` }}>{dayOf(d, { weekday: 'short', day: 'numeric' })}</span>)}
      </div>
      <div aria-hidden className="relative h-14 border-t border-line text-sm tabular-nums text-ink-2">
        {marks.map((m) => <span key={m} className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap" style={{ left: `${at(m)}%` }}>{m === 1 ? 'Moon' : `${m}×`}</span>)}
        <span className="absolute bottom-1 right-4 sm:right-6">times the distance of the Moon</span>
      </div>
    </>
  )
}

/* ── One line of the list ── */
const AsteroidLine = ({ asteroid, active, onSelect }) => {
  const km = kmOf(asteroid)
  const [low, high] = sizesOf(asteroid)
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`picked-glass flex min-h-[4.75rem] w-full items-center gap-4 rounded-2xl px-3 py-3 text-left transition-colors sm:px-4 ${active ? '' : 'hover:bg-surface-1'}`}
    >
      <span className="flex w-10 shrink-0 justify-center"><Rock asteroid={asteroid} /></span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[0.9375rem] font-medium leading-snug text-ink-1">{nameOf(asteroid)}{asteroid.is_potentially_hazardous_asteroid && <span className="ml-2 whitespace-nowrap text-sm font-semibold tone-rose">Hazardous</span>}</span>
        <span className="mt-0.5 block text-sm leading-snug text-ink-2">{Math.round((low + high) / 2)} m · {dayOf(asteroid.approach_date)}</span>
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block text-[0.9375rem] font-semibold text-ink-1">{farOf(km)}</span>
        <span className="mt-0.5 block text-sm text-ink-2">{moons(km)}× Moon</span>
      </span>
    </button>
  )
}

const AsteroidTracker = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [sortBy, setSortBy] = useState('distance') // default: nearest first
  const [showHazardousOnly, setShowHazardousOnly] = useState(false)
  const [chosenId, setChosenId] = useState(null)
  const [updated, setUpdated] = useState(null)
  const abortRef = useRef(null)
  const stageRef = useRef(null)

  const fetchData = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    const { data: d, error: e } = await fetchAsteroids({
      start_date: daysAgo(6),
      end_date: todayStr(),
    }, { signal: controller.signal })

    if (controller.signal.aborted) return
    if (e) { setError(e); setLoading(false); return }
    if (d) { setData(d); setUpdated(new Date()) }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [fetchData])

  const allAsteroids = useMemo(() => {
    if (!data?.near_earth_objects) return []
    return Object.entries(data.near_earth_objects).flatMap(([date, objs]) =>
      objs.map(o => ({ ...o, approach_date: date }))
    )
  }, [data])
  const days = useMemo(() => [...new Set(allAsteroids.map((a) => a.approach_date))].sort().reverse(), [allAsteroids])

  const filteredSorted = useMemo(() => {
    let list = [...allAsteroids]
    if (showHazardousOnly) list = list.filter(a => a.is_potentially_hazardous_asteroid)
    list.sort((a, b) => {
      if (sortBy === 'size') return sizesOf(b)[1] - sizesOf(a)[1]
      if (sortBy === 'date') return new Date(b.approach_date) - new Date(a.approach_date) || kmOf(a) - kmOf(b)
      return kmOf(a) - kmOf(b)
    })
    return list
  }, [allAsteroids, sortBy, showHazardousOnly])
  const shown = useReveal(filteredSorted, { key: `${sortBy}|${showHazardousOnly}`, step: 36 })

  const hazCount = useMemo(() => allAsteroids.filter(a => a.is_potentially_hazardous_asteroid).length, [allAsteroids])
  const total = data?.element_count ?? allAsteroids.length
  const nearest = useMemo(() => allAsteroids.reduce((best, a) => (!best || kmOf(a) < kmOf(best) ? a : best), null), [allAsteroids])
  const chosen = filteredSorted.find((a) => a.id === chosenId) || (showHazardousOnly ? filteredSorted[0] : nearest)

  const choose = (a) => {
    setChosenId(a.id)
    stageRef.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Asteroid *tracker*"
        subtitle="Every known rock that came past the Earth in the last seven days, and how far it missed us."
        updated={updated}
        loading={loading}
        facts={[
          { label: 'this week', value: data ? total : null },
          { label: 'hazardous class', value: data ? hazCount : null, title: 'Bigger than about 140 m on an orbit that can come within 7.5 million km' },
          { label: 'closest', value: nearest ? farOf(kmOf(nearest)) : null },
        ]}
      />

      <FriendlyError error={error} onRetry={fetchData} />

      {loading && !data ? (
        <Stage label="Loading" className="h-[29rem]"><StageWait>Looking up the last seven days</StageWait></Stage>
      ) : allAsteroids.length > 0 && (
        <div ref={stageRef} className="scroll-mt-24">
          <Stage label="How far they passed">
            <Lanes asteroids={allAsteroids} days={days} onlyHazardous={showHazardousOnly} chosen={chosen} onChoose={(a) => setChosenId(a.id)} />
            {chosen && (
              <Result on={chosen.id} how="side" quiet>
                <div className="grid gap-6 border-t border-line p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end" aria-live="polite">
                  <div className="min-w-0">
                    <p className="text-body text-ink-2">{dayOf(chosen.approach_date, { weekday: 'long', day: 'numeric', month: 'long' })}{timeOf(chosen) && `, ${timeOf(chosen)} UTC`}</p>
                    <h2 className="mt-1.5 break-words text-2xl font-semibold leading-tight tracking-tight sm:text-[1.75rem]">{nameOf(chosen)}</h2>
                    <p className="mt-2 text-body text-ink-2">
                      {chosen.is_potentially_hazardous_asteroid ? 'Big and on an orbit that comes close: NASA keeps an eye on it.' : 'Too small or too far off to worry about.'}{' '}
                      The gap was {(kmOf(chosen) / AU_KM * 100).toFixed(1)}% of the way to the Sun.
                    </p>
                    {chosen.nasa_jpl_url && (
                      <Button variant="subtle" className="!-ml-3 mt-2 min-h-[44px] !rounded-full !px-3 !text-ink-1" href={chosen.nasa_jpl_url} target="_blank" rel="noopener noreferrer">
                        Its orbit at JPL
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="ml-1 h-4 w-4"><path d="M7 17 17 7M8 7h9v9" /></svg>
                      </Button>
                    )}
                  </div>
                  <Facts items={[
                    { label: 'away', value: farOf(kmOf(chosen)) },
                    { label: 'the way to the Moon', value: `${moons(kmOf(chosen))}×` },
                    { label: 'across', value: `${Math.round(sizesOf(chosen)[0])}–${Math.round(sizesOf(chosen)[1])} m` },
                    { label: 'speed', value: `${formatNumber(Math.round(speedOf(chosen)))} km/h` },
                  ]} />
                </div>
              </Result>
            )}
          </Stage>
        </div>
      )}

      {data && (
        <section>
          <SectionHeader>All of them</SectionHeader>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <FilterChips
              label="Sort asteroids"
              options={[
                { key: 'distance', label: 'Nearest first' },
                { key: 'size',     label: 'Biggest first' },
                { key: 'date',     label: 'Newest first' },
              ]}
              value={sortBy}
              onChange={setSortBy}
            />
            <FilterChips
              kind="toggle"
              marks={false}
              label="Hazard filter"
              unit={['asteroid', 'asteroids']}
              options={[{ key: 'hazard', label: 'Only hazardous', count: hazCount, hue: 'var(--rose)' }]}
              value={showHazardousOnly ? 'hazard' : null}
              onChange={() => setShowHazardousOnly(v => !v)}
            />
          </div>

          <AutoLoad feed={shown} unit={['asteroid', 'asteroids']} how="row" className="-mx-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:-mx-4 lg:grid-cols-2">
            {shown.items.map((a) => <AsteroidLine key={a.id} asteroid={a} active={chosen?.id === a.id} onSelect={() => choose(a)} />)}
          </AutoLoad>

          {filteredSorted.length === 0 && (
            <Notice title={showHazardousOnly ? 'None of that class this week' : 'Nothing came past this week'} action={showHazardousOnly ? 'Show all' : null} onAction={() => setShowHazardousOnly(false)}>
              {showHazardousOnly ? 'Everything that came past was small or stayed far away.' : 'That is rare. Look again tomorrow.'}
            </Notice>
          )}
        </section>
      )}
    </div>
  )
}

export default AsteroidTracker
