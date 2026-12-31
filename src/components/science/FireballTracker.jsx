// FireballTracker: rocks that burned up in the atmosphere, from NASA CNEOS.
//
//   map       the Earth at night; the years since 1988 play once and every
//             fireball flares up where and when it fell, as bright as it was
//   years     a bar per year with the slider under it: drag to any moment
//   list      biggest, fastest or newest first; from and to ask the feed again

import { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react'
import { fetchFireballs } from '../../api/nasa'
import { ModuleHero, Stage, StageWait, SectionHeader, FilterChips, FriendlyError, Notice, Field, fieldClass, Facts } from './ModuleShell'
import WorldMap, { NORTH, SOUTH, Pin, x, y } from './WorldMap'
import { AutoLoad, Button, Slider, useReveal } from '../ui'
import '../../styles/picked.css'

// CNEOS sends two energies: `energy` is the light radiated (10^10 J) and
// `impact-e` is the total impact energy, already in kt of TNT.
const ktOf = (fb) => parseFloat(fb['impact-e']) || 0
const tntOf = (kt) => (kt >= 10 ? `${Math.round(kt).toLocaleString()} kt` : kt >= 1 ? `${kt.toFixed(1)} kt` : `${Math.round(kt * 1000)} t`)
const pointOf = (fb) => (fb.lat && fb.lon ? [parseFloat(fb.lon) * (fb['lon-dir'] === 'W' ? -1 : 1), parseFloat(fb.lat) * (fb['lat-dir'] === 'S' ? -1 : 1)] : null)
const whenOf = (fb) => new Date(`${fb.date.replace(' ', 'T')}Z`)
const dayOf = (fb) => whenOf(fb).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const placeOf = (fb) => (fb.lat && fb.lon ? `${fb.lat}° ${fb['lat-dir']}, ${fb.lon}° ${fb['lon-dir']}` : 'Place not logged')
const num = (v, unit) => (Number.isFinite(parseFloat(v)) ? `${parseFloat(v).toFixed(1)} ${unit}` : null)
const yearOf = (d) => d.getUTCFullYear() + (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 31_557_600_000
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const PLAY_MS = 15_000   // the whole record
const FLASH_MS = 900

/* ── Embers and flashes. `now` is a year with its fraction. ── */
function paint(ctx, w, h, rocks, now, msPerYear) {
  const unit = w / 360
  ctx.clearRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'lighter'
  for (const r of rocks) {
    if (r.t > now) break
    const px = r.x * unit
    const py = r.y * unit
    const age = ((now - r.t) * msPerYear) / FLASH_MS
    const size = r.size * Math.max(0.62, unit / 3.2)
    ctx.fillStyle = `rgba(255,138,48,${0.5 + r.size * 0.03})`
    ctx.beginPath(); ctx.arc(px, py, size * 0.55, 0, 7); ctx.fill()
    ctx.drawImage(r.big ? paint.glowBig : paint.glow, px - size * 3, py - size * 3, size * 6, size * 6)
    if (age < 1) {
      const out = 1 - (1 - age) ** 3
      const flash = size * (4 + 14 * out)
      ctx.globalAlpha = 1 - age
      ctx.drawImage(paint.flash, px - flash, py - flash, flash * 2, flash * 2)
      ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(px, py, size * (1 + 9 * out), 0, 7); ctx.stroke()
      ctx.globalAlpha = 1
    }
  }
  ctx.globalCompositeOperation = 'source-over'
}
const light = (stops) => {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  stops.forEach(([at, color]) => r.addColorStop(at, color)); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return c
}

const Night = ({ rocks, from, to, selected, onSelect, children }) => {
  const canvas = useRef(null)
  const time = useRef(to)
  const [now, setNow] = useState(to)          // what the slider and the year show
  const [playing, setPlaying] = useState(false)
  const msPerYear = PLAY_MS / Math.max(0.5, to - from)

  const draw = useCallback(() => {
    const el = canvas.current
    if (!el) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = el.offsetWidth
    const h = el.offsetHeight
    if (el.width !== Math.round(w * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr) }
    paint.glow ||= light([[0, 'rgba(255,150,60,0.55)'], [0.35, 'rgba(255,110,30,0.16)'], [1, 'rgba(255,90,20,0)']])
    paint.glowBig ||= light([[0, 'rgba(255,214,140,0.9)'], [0.3, 'rgba(255,130,40,0.35)'], [1, 'rgba(255,90,20,0)']])
    paint.flash ||= light([[0, '#fff'], [0.12, 'rgba(255,226,170,0.9)'], [0.4, 'rgba(255,140,50,0.3)'], [1, 'rgba(255,90,20,0)']])
    const ctx = el.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    paint(ctx, w, h, rocks, time.current, msPerYear)
  }, [rocks, msPerYear])

  // Plays once when the record arrives; standing still for those who asked for calm.
  useLayoutEffect(() => {
    const go = rocks.length > 1 && !calm()
    time.current = go ? from : to
    setNow(time.current)
    setPlaying(go)
    draw()
  }, [rocks, from, to, draw])

  useEffect(() => {
    if (!playing) return undefined
    let frame = 0
    let last = 0
    const step = (t) => {
      // A jump in time (the tab was away) is not made up for.
      if (last) time.current += Math.min(50, t - last) / msPerYear
      last = t
      const over = time.current > to + FLASH_MS / msPerYear
      if (over) time.current = to + 1
      draw()
      setNow((n) => { const at = Math.min(to, time.current); return Math.abs(at - n) > 0.24 || over ? at : n })
      if (over) setPlaying(false)
      else frame = requestAnimationFrame(step)
    }
    const seen = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame)
      last = 0
      if (entries.at(-1).isIntersecting) frame = requestAnimationFrame(step)
    })
    seen.observe(canvas.current)
    return () => { seen.disconnect(); cancelAnimationFrame(frame) }
  }, [playing, draw, msPerYear, to])

  useEffect(() => {
    const ro = new ResizeObserver(() => draw())
    ro.observe(canvas.current)
    return () => ro.disconnect()
  }, [draw])

  const toggle = () => {
    if (!playing && time.current >= to) time.current = from
    setPlaying(!playing)
  }
  const seek = (v) => { setPlaying(false); time.current = v; setNow(v); draw() }

  // One bar per year
  const years = useMemo(() => {
    const first = Math.floor(from)
    const list = Array.from({ length: Math.floor(to) - first + 1 }, (_, i) => ({ year: first + i, count: 0 }))
    rocks.forEach((r) => { list[Math.floor(r.t) - first].count += 1 })
    return list
  }, [rocks, from, to])
  const most = Math.max(1, ...years.map((v) => v.count))
  const fallen = useMemo(() => rocks.filter((r) => r.t <= now).length, [rocks, now])
  const at = selected && pointOf(selected)

  return (
    <Stage label="Map of the fireballs">
      <div className="relative">
        <WorldMap
          look="night" focus={at || [40, 0]} label={`${rocks.length} fireballs on a map of the Earth at night`}
          onPick={(lng, lat, reach) => {
            let best = null
            rocks.forEach((r) => {
              if (r.t > time.current) return
              const far = Math.hypot(r.x - x(lng), r.y - y(lat))
              if (far < reach && (!best || far - r.size * 0.3 < best.far)) best = { far: far - r.size * 0.3, r }
            })
            if (best) onSelect(best.r.fb)
          }}
          under={<canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />}
        >
          {at && (
            <g key={selected.date}>
              <circle className="ev-ping" cx={x(at[0])} cy={y(at[1])} r="8" fill="none" stroke="#ffd9a0" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <Pin at={at} hue="#ff8a30" size={11} active />
            </g>
          )}
        </WorldMap>
        <p aria-hidden className="pointer-events-none absolute bottom-3 left-5 leading-none sm:bottom-5 sm:left-8">
          <span className="block text-4xl font-semibold tracking-tight tabular-nums sm:text-6xl">{Math.floor(Math.min(now, to))}</span>
          <span className="mt-2 block text-sm tabular-nums text-ink-2 sm:text-body">{fallen.toLocaleString()} {fallen === 1 ? 'fireball' : 'fireballs'} so far</span>
        </p>
      </div>

      <div className="flex items-end gap-4 border-t border-line px-5 pb-4 pt-5 sm:gap-6 sm:px-8 sm:pb-5">
        <Button variant="primary" aria-label={playing ? 'Pause' : 'Play the years'} className="!min-h-[48px] !w-12 !shrink-0 !rounded-full !p-0" onClick={toggle}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="mx-auto h-5 w-5">{playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}</svg>
        </Button>
        <div className="min-w-0 flex-1">
          <div aria-hidden className="flex h-12 items-end gap-px sm:gap-[3px]">
            {years.map(({ year, count }) => (
              <span key={year} className="min-w-0 flex-1 rounded-t-[3px] transition-colors duration-200" style={{ height: `${Math.max(4, (count / most) * 100)}%`, background: year <= now ? '#ff9a45' : 'rgb(255 255 255 / 0.2)' }} />
            ))}
          </div>
          <Slider min={from} max={to} step={0.1} value={Math.min(now, to)} onChange={seek} tooltip={{ formatter: (v) => Math.floor(v) }} ariaLabelForHandle="Year" ariaValueTextFormatterForHandle={(v) => String(Math.floor(v))} className="!mx-0 !mb-0 !mt-1" />
          <div className="flex justify-between text-sm tabular-nums text-ink-2"><span>{Math.floor(from)}</span><span>{Math.floor(to)}</span></div>
        </div>
      </div>
      {children}
    </Stage>
  )
}

/* ── One line of the list ── */
const FireballLine = ({ fb, active, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    aria-pressed={active}
    className={`picked-glass flex min-h-[4.5rem] w-full items-center gap-4 rounded-2xl px-3 py-3 text-left transition-colors sm:px-4 ${active ? '' : 'hover:bg-surface-1'}`}
  >
    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center">
      <i className="block rounded-full bg-[#ff8a30]" style={{ width: sizeOf(ktOf(fb)) * 1.8, height: sizeOf(ktOf(fb)) * 1.8, boxShadow: `0 0 ${sizeOf(ktOf(fb)) * 1.6}px #ff8a30` }} />
    </span>
    <span className="w-[5.25rem] shrink-0 text-xl font-semibold leading-none tracking-tight tabular-nums text-ink-1">{tntOf(ktOf(fb))}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-[0.9375rem] font-medium leading-snug text-ink-1">{dayOf(fb)}</span>
      <span className="mt-0.5 block break-words text-sm leading-snug text-ink-2">{[num(fb.vel, 'km/s'), num(fb.alt, 'km up')].filter(Boolean).join(' · ') || placeOf(fb)}</span>
    </span>
    <span className="hidden shrink-0 text-right text-sm tabular-nums text-ink-2 sm:block">{placeOf(fb)}</span>
  </button>
)

const sizeOf = (kt) => Math.max(2.2, Math.min(11, 2.2 + Math.log10(kt * 10 + 1) * 2.3))

const FireballTracker = () => {
  const [fireballs, setFireballs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [ranged, setRanged] = useState(false)
  const [sortBy, setSortBy] = useState('energy') // default: biggest first
  const [updated, setUpdated] = useState(null)
  const abortRef = useRef(null)
  const stageRef = useRef(null)

  const fetchData = useCallback(async (start, end) => {
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    const params = { 'req-loc': true }
    if (start) params['date-min'] = start
    if (end) params['date-max'] = end

    const { data, error: err } = await fetchFireballs(params, { signal: controller.signal })
    if (controller.signal.aborted) return
    if (err) { setError(err); setLoading(false); return }

    // An empty range comes back as { count: 0 } with no `data` at all.
    if (data) {
      const fields = data.fields || []
      const parsed = (data.data || []).map(row => {
        const obj = {}
        fields.forEach((f, i) => { obj[f] = row[i] })
        return obj
      })
      setFireballs(parsed)
      setSelected(parsed.reduce((big, fb) => (pointOf(fb) && (!big || ktOf(fb) > ktOf(big)) ? fb : big), null))
      setRanged(!!(start || end))
      setUpdated(new Date())
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
    return () => { if (abortRef.current) abortRef.current.abort() }
  }, [fetchData])

  const sorted = useMemo(() => {
    const list = [...fireballs]
    if (sortBy === 'energy') list.sort((a, b) => ktOf(b) - ktOf(a))
    else if (sortBy === 'velocity') list.sort((a, b) => (parseFloat(b.vel) || 0) - (parseFloat(a.vel) || 0))
    else list.sort((a, b) => new Date(b.date) - new Date(a.date))
    return list
  }, [fireballs, sortBy])
  const shown = useReveal(sorted, { key: sortBy, step: 60 })

  // In the order they fell, ready for the map
  const rocks = useMemo(() => fireballs.filter(pointOf).map((fb) => {
    const [lng, lat] = pointOf(fb)
    return { fb, x: x(lng), y: NORTH - Math.max(SOUTH + 1, Math.min(NORTH - 1, lat)), t: yearOf(whenOf(fb)), size: sizeOf(ktOf(fb)), big: ktOf(fb) >= 5 }
  }).sort((a, b) => a.t - b.t), [fireballs])
  const largest = useMemo(() => fireballs.reduce((max, fb) => Math.max(max, ktOf(fb)), 0), [fireballs])
  const avgVel = useMemo(() => {
    const withVel = fireballs.filter(fb => parseFloat(fb.vel))
    if (!withVel.length) return 0
    return withVel.reduce((s, fb) => s + parseFloat(fb.vel), 0) / withVel.length
  }, [fireballs])

  const submitRange = (e) => {
    e.preventDefault()
    fetchData(dateRange.start, dateRange.end)
  }
  const resetRange = () => {
    setDateRange({ start: '', end: '' })
    fetchData()
  }
  const selectFromList = (fb) => {
    setSelected(fb)
    if (pointOf(fb)) stageRef.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })
  }

  return (
    <div className="space-y-8">
      <ModuleHero
        title="Fireball *tracker*"
        subtitle="Rocks from space that burned up over our heads. The size of each light is the energy it let go, counted in tonnes of TNT."
        updated={updated}
        loading={loading}
        facts={[
          { label: ranged ? 'in these dates' : 'since 1988', value: error ? null : fireballs.length },
          { label: 'biggest one', value: largest ? tntOf(largest) : null },
          { label: 'average speed', value: avgVel ? `${avgVel.toFixed(1)} km/s` : null },
        ]}
      />

      {error && <FriendlyError error={error} onRetry={() => fetchData(dateRange.start, dateRange.end)} />}

      {!error && (loading && !rocks.length ? (
        <Stage label="Loading" className="aspect-[4/5] sm:aspect-[2/1]"><StageWait>Going through every fireball since 1988</StageWait></Stage>
      ) : rocks.length > 0 && (
        <div ref={stageRef} className="scroll-mt-24" data-mo-wait={loading}>
          <Night rocks={rocks} from={rocks[0].t} to={rocks[rocks.length - 1].t} selected={selected} onSelect={setSelected}>
            {selected && (
              <div className="border-t border-line p-5 sm:p-8" aria-live="polite">
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
                  <div className="min-w-0">
                    <p className="text-body text-ink-2">{placeOf(selected)}</p>
                    <h2 className="mt-1.5 text-2xl font-semibold leading-tight tracking-tight sm:text-[1.75rem]">
                      {dayOf(selected)}, {whenOf(selected).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })} UTC
                    </h2>
                  </div>
                  <Facts items={[
                    { label: 'of TNT', value: tntOf(ktOf(selected)) },
                    { label: 'speed', value: num(selected.vel, 'km/s') },
                    { label: 'height', value: num(selected.alt, 'km') },
                  ]} />
                </div>
              </div>
            )}
          </Night>
        </div>
      ))}

      {!error && (
        <section>
          <SectionHeader>All fireballs</SectionHeader>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <FilterChips
              label="Sort fireballs"
              options={[
                { key: 'energy',   label: 'Biggest first' },
                { key: 'velocity', label: 'Fastest first' },
                { key: 'date',     label: 'Newest first' },
              ]}
              value={sortBy}
              onChange={setSortBy}
            />
            <form onSubmit={submitRange} className="grid w-full grid-cols-2 items-end gap-3 sm:flex sm:w-auto">
              <Field label="From" className="sm:w-44">
                <input type="date" value={dateRange.start} max={dateRange.end || undefined} onChange={(e) => setDateRange(p => ({ ...p, start: e.target.value }))} className={fieldClass} />
              </Field>
              <Field label="To" className="sm:w-44">
                <input type="date" value={dateRange.end} min={dateRange.start || undefined} onChange={(e) => setDateRange(p => ({ ...p, end: e.target.value }))} className={fieldClass} />
              </Field>
              <Button htmlType="submit" className="!min-h-[48px] !rounded-xl !px-5 !font-semibold last:col-span-2" loading={loading && fireballs.length > 0}>Show</Button>
              {(ranged || dateRange.start || dateRange.end) && <Button variant="subtle" className="!min-h-[48px] !rounded-xl !px-4" onClick={resetRange}>All dates</Button>}
            </form>
          </div>

          {sorted.length === 0 && !loading && <Notice title="No fireballs in these dates" action="All dates" onAction={resetRange}>The record starts in April 1988.</Notice>}
          <AutoLoad feed={shown} unit={['fireball', 'fireballs']} how="row" className="-mx-3 grid grid-cols-1 gap-x-6 gap-y-1 sm:-mx-4 lg:grid-cols-2">
            {shown.items.map((fb) => (
              <FireballLine key={`${fb.date}${fb.energy}${fb.lat}`} fb={fb} active={selected === fb} onSelect={() => selectFromList(fb)} />
            ))}
          </AutoLoad>
        </section>
      )}
    </div>
  )
}

export default FireballTracker
