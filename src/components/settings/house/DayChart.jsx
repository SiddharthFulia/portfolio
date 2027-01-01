// One column for each day, or a line where the columns would be too thin to look at. What a
// day was stands in the words above, always in the same place: pointed at, touched, or
// walked through with the arrow keys.
//
//   days    [{ day: '2026-12-31', … }], every day of the time, the last one is today (UTC)
//   field   which number of a day
//   say     (value) => '14 joined'
//   rest    { value, words } to stand there while no day is chosen
//   time    the number is seconds: the scale counts in hours or minutes
//   more    (day) => what else there is to say about a day that is pointed at
//   label   what the chart shows, for screen readers
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { longDay, number, shortDay, today, weekday } from './say'

const STEPS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7, Home: -1e3, End: 1e3 }

/** The lowest round number over the highest day, and how to write it. */
function scaleOf(most, time) {
  const [unit, name] = !time ? [1, ''] : most >= 7200 ? [3600, ' h'] : most >= 120 ? [60, ' min'] : [1, ' s']
  const n = Math.max(1, most / unit), ten = 10 ** Math.floor(Math.log10(n))
  const top = [1, 2, 3, 4, 5, 6, 8, 10].map((m) => m * ten).find((m) => m >= n)
  return { top: top * unit, lines: (top % 2 === 0 ? [top, top / 2] : [top]).map((v) => ({ at: v / top, label: number(v) + name })) }
}

const column = (x, wide, high, floor) => {
  const r = Math.min(4, wide / 2, high), y = floor - high
  return `M${x} ${floor}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + wide - r}Q${x + wide} ${y} ${x + wide} ${y + r}V${floor}Z`
}

export default function DayChart({ days, field, say, rest, more, time = false, label, busy = false, className = '' }) {
  const box = useRef(null), [[width, height], setSize] = useState([0, 0]), [at, setAt] = useState(null)
  const n = days.length, first = days[0]?.day, value = (i) => days[i]?.[field] ?? 0
  useLayoutEffect(() => {
    const sizes = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]))
    sizes.observe(box.current)
    return () => sizes.disconnect()
  }, [])
  useEffect(() => setAt(null), [n, first, field])

  const most = Math.max(0, ...days.map((d) => d[field] ?? 0)), { top, lines } = scaleOf(most, time)
  const pitch = width / Math.max(1, n), thin = pitch < 5, wide = Math.min(n < 8 ? 20 : 12, pitch * 0.62)
  const x = (i) => (i + 0.5) * pitch, y = (i) => height - (value(i) / top) * height
  const bar = (i) => (value(i) && height ? column(x(i) - wide / 2, wide, Math.max(2, (value(i) / top) * height), height) : '')
  const now = days[n - 1]?.day === today() ? n - 1 : -1, there = at != null && at < n
  const nameOf = (i) => (i === now ? 'today so far' : `on ${longDay(days[i].day)}`)

  // Seven days have their names; a longer time has as many dates as fit, the first and the last among them.
  const dates = n < 8 ? days.map((_, i) => i) : Array.from({ length: width < 480 ? 3 : 5 }, (_, i, all = width < 480 ? 3 : 5) => Math.round((i * (n - 1)) / (all - 1)))
  const under = (i) => (i === now ? 'Today' : n < 8 ? weekday(days[i].day) : shortDay(days[i].day))
  const edge = (i) => (n < 8 || (i && i < n - 1) ? '-50%' : i ? '-100%' : '0%')
  const from = (i) => (n < 8 || (i && i < n - 1) ? x(i) : i ? width : 0)

  const point = (e) => { const { left } = box.current.getBoundingClientRect(); setAt(Math.min(n - 1, Math.max(0, Math.floor((e.clientX - left) / pitch)))) }
  const key = (e) => {
    const step = STEPS[e.key]
    if (!step || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    setAt((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + step)))
  }
  const line = there ? { value: say(value(at)), words: `${nameOf(at)}${more ? more(days[at]) : ''}` } : rest

  return (
    <figure className={`hs-chart ${className}`} data-busy={busy || undefined}>
      <figcaption className="hs-read"><b>{line.value}</b> <span>{line.words}</span></figcaption>
      <div className="hs-plot">
        <div
          ref={box} className="hs-days" role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={n} aria-valuenow={(there ? at : n - 1) + 1}
          aria-valuetext={there ? `${line.value} ${line.words}` : `${rest.value} ${rest.words}`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(null) }} onKeyDown={key} onBlur={() => setAt(null)}
        >
          {lines.map((l) => <i key={l.at} className="hs-line" style={{ bottom: `${l.at * 100}%` }} />)}
          <svg key={`${first}${n}${field}`} width={width} height={height} aria-hidden data-on={(there && !thin) || undefined}>
            {thin ? <><path className="hs-wash" d={`M${x(0)} ${height}${days.map((_, i) => `L${x(i)} ${y(i)}`).join('')}V${height}Z`} /><path className="hs-stroke" d={days.map((_, i) => `${i ? 'L' : 'M'}${x(i)} ${y(i)}`).join('')} /></>
              : <><path className="hs-bars" d={days.map((_, i) => (i === now ? '' : bar(i))).join('')} />{now >= 0 && <path className="hs-now" d={bar(now)} />}</>}
          </svg>
          {there && <svg className="hs-at" width={width} height={height} aria-hidden><path className="hs-hair" d={`M${x(at)} 0V${height}`} />{thin ? <circle className="hs-dot" cx={x(at)} cy={y(at)} r="5" /> : <path className="hs-bars" d={bar(at)} />}</svg>}
        </div>
        <div className="hs-scale" aria-hidden>{lines.map((l) => <span key={l.at} style={{ bottom: `${l.at * 100}%` }}>{l.label}</span>)}</div>
        <div className="hs-dates" aria-hidden>{width > 0 && dates.map((i) => <span key={i} style={{ left: from(i), translate: edge(i) }}>{under(i)}</span>)}</div>
      </div>
    </figure>
  )
}
