// Calls by the minute or by the hour: one quiet column each, in one colour. What a column says stands
// in the line above, always in the same place: pointed at, touched, or walked through with the arrow keys.
// Errors are dots under the line on which the columns stand, so that they need no second colour in a column.
//
//   at       the beginning of each column (Date)
//   values   calls, the last column is still running
//   bad      errors, or null where they aren't counted by the column
//   span     '60', '24' or '168': how a column is called, see guide.js
//   rest     { value, words, more } to stand there while no column is chosen; `more` only where there is room
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { calls, count, number, time, weekday, when } from '../guide'

const STEPS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6, Home: -1e3, End: 1e3 }

/** The lowest round number over the highest column. */
const roundOver = (n) => { const ten = 10 ** Math.floor(Math.log10(Math.max(1, n))); return [1, 2, 3, 4, 5, 6, 8, 10].map((m) => m * ten).find((m) => m >= n) }

const column = (x, wide, high, floor) => {
  const r = Math.min(4, wide / 2, high), y = floor - high
  return `M${x} ${floor}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + wide - r}Q${x + wide} ${y} ${x + wide} ${y + r}V${floor}Z`
}

export default function Columns({ at, values, bad = null, span, rest, label, small = false }) {
  const box = useRef(null), [[width, height], setSize] = useState([0, 0]), [on, setOn] = useState(null)
  const n = values.length
  useLayoutEffect(() => {
    const sizes = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]))
    sizes.observe(box.current)
    return () => sizes.disconnect()
  }, [])
  useEffect(() => setOn(null), [span])

  const top = roundOver(Math.max(1, ...values)), lines = !values.some(Boolean) ? [] : top % 2 === 0 && !small ? [top, top / 2] : [top]
  const pitch = width / Math.max(1, n), wide = Math.min(14, pitch * 0.64), x = (i) => i * pitch + (pitch - wide) / 2
  const bar = (i) => (values[i] && height ? column(x(i), wide, Math.max(2, (values[i] / top) * height), height) : '')
  const there = on != null && on < n, errors = bad?.some(Boolean)
  const said = (i) => [calls(values[i]), bad?.[i] ? count(bad[i], 'error', 'errors') : ''].filter(Boolean).join(', ')
  const named = (i) => (i === n - 1 ? 'now' : when(at[i], span))

  // The time below: the ends, and as many between as fit.
  const step = span === '60' ? (width < 420 ? 30 : 15) : span === '24' ? (width < 420 ? 12 : 6) : width < 420 ? 8 : 4
  const under = at.map((d, i) => i).filter((i) => (n - 1 - i) % step === 0 && x(i) > 14)

  const point = (e) => setOn(Math.min(n - 1, Math.max(0, Math.floor((e.clientX - box.current.getBoundingClientRect().left) / pitch))))
  const key = (e) => {
    const far = STEPS[e.key]
    if (!far || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    setOn((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + far)))
  }
  return (
    <figure className="ag-chart" data-small={small || undefined}>
      <figcaption className="ag-read">
        <span><b>{there ? said(on) : rest.value}</b> {there ? named(on) : <>{rest.words}<i className="ag-most">{rest.more}</i></>}</span>
        {errors && !small && <span className="ag-key"><i aria-hidden className="ag-dot" />an error in this {span === '60' ? 'minute' : 'time'}</span>}
      </figcaption>
      <div className="ag-plot">
        <div
          ref={box} className="ag-cols" role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={Math.max(1, n)} aria-valuenow={(there ? on : n - 1) + 1} aria-valuetext={there ? `${named(on)}, ${said(on)}` : `${rest.value} ${rest.words}`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOn(null) }} onKeyDown={key} onBlur={() => setOn(null)}
        >
          {lines.map((l) => <i key={l} className="ag-line" style={{ bottom: `${(l / top) * 100}%` }} />)}
          <svg width={width} height={height} aria-hidden data-on={there || undefined}>
            <path className="ag-bars" d={values.map((_, i) => (i === n - 1 ? '' : bar(i))).join('')} />
            <path className="ag-bars ag-running" d={bar(n - 1)} />
          </svg>
          {there && <svg width={width} height={height} aria-hidden><path className="ag-hair" d={`M${x(on) + wide / 2} 0V${height}`} /><path className="ag-bars" d={bar(on)} /></svg>}
          {errors && bad.map((b, i) => (b ? <i key={i} className="ag-dot ag-under" style={{ left: x(i) + wide / 2 }} /> : null))}
        </div>
        <div className="ag-scale" aria-hidden>{lines.map((l) => <span key={l} style={{ bottom: `${(l / top) * 100}%` }}>{number(l)}</span>)}</div>
        <div className="ag-times" aria-hidden>{width > 0 && under.map((i) => <span key={i} style={{ left: i === n - 1 ? width : x(i) + wide / 2, translate: i === n - 1 ? '-100%' : '-50%' }}>{i === n - 1 ? 'Now' : span === '168' ? weekday(at[i]) : time(at[i])}</span>)}</div>
      </div>
    </figure>
  )
}
