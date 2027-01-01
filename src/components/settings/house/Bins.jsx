// A few columns beside each other that are no days: the hours of a day, the weeks of a season. What one
// of them was stands in the words above, always in the same place: pointed at, touched, or walked
// through with the arrow keys. For days there is DayChart.
//
//   bins     [{ key, value, name, under }]   name: 'between 19:00 and 20:00', under: what stands below it, where it does
//   say      (value) => '14 matches'
//   rest     { value, words } to stand there while none is pointed at
//   label    what it shows, for screen readers
//   picked   the key of a column that is chosen, and onPick(key or null): a press, or Enter, chooses
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { number } from './say'
import './house.css'

const STEPS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -1e3, End: 1e3 }
const topOver = (most) => { const ten = 10 ** Math.floor(Math.log10(Math.max(1, most))); return [1, 2, 3, 4, 5, 6, 8, 10].map((m) => m * ten).find((m) => m >= most) ?? 1 }

export default function Bins({ bins, say, rest, label, picked = null, onPick }) {
  const box = useRef(null), [[width, height], setSize] = useState([0, 0]), [at, setAt] = useState(null)
  const n = bins.length, first = bins[0]?.key, chosen = picked == null ? -1 : bins.findIndex((b) => b.key === picked)
  useLayoutEffect(() => {
    const sizes = new ResizeObserver(([e]) => setSize([e.contentRect.width, e.contentRect.height]))
    sizes.observe(box.current)
    return () => sizes.disconnect()
  }, [])
  useEffect(() => setAt(null), [n, first])

  const top = topOver(Math.max(1, ...bins.map((b) => b.value))), pitch = width / Math.max(1, n), wide = Math.min(26, pitch * 0.66)
  const lines = top % 2 ? [top] : [top, top / 2], there = at != null && at < n, now = there ? at : chosen
  const bar = (i) => {
    const high = bins[i].value && height ? Math.max(2, (bins[i].value / top) * height) : 0, r = Math.min(4, wide / 2, high), x = (i + 0.5) * pitch - wide / 2, y = height - high
    return high ? `M${x} ${height}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + wide - r}Q${x + wide} ${y} ${x + wide} ${y + r}V${height}Z` : ''
  }
  const pick = (i) => onPick?.(i === chosen ? null : bins[i].key)
  const indexOf = (e) => Math.min(n - 1, Math.max(0, Math.floor((e.clientX - box.current.getBoundingClientRect().left) / pitch)))
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (onPick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (now >= 0) pick(now); return }
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    setAt((i) => Math.min(n - 1, Math.max(0, (i ?? (chosen >= 0 ? chosen : n - 1)) + step)))
  }
  const line = there ? { value: say(bins[at].value), words: bins[at].name } : rest

  return (
    <figure className="hs-chart">
      <figcaption className="hs-read"><b>{line.value}</b> <span>{line.words}</span></figcaption>
      <div className="hs-plot">
        <div
          ref={box} className="hs-days" role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={Math.max(1, n)} aria-valuenow={(now >= 0 ? now : n - 1) + 1}
          aria-valuetext={`${line.value} ${line.words}${now >= 0 && now === chosen ? ', chosen' : ''}`} style={onPick && { cursor: 'pointer' }}
          onPointerMove={(e) => setAt(indexOf(e))} onPointerDown={(e) => setAt(indexOf(e))} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(null) }} onClick={onPick && ((e) => pick(indexOf(e)))} onKeyDown={key} onBlur={() => setAt(null)}
        >
          {lines.map((l) => <i key={l} className="hs-line" style={{ bottom: `${(l / top) * 100}%` }} />)}
          <svg key={`${first}${n}`} width={width} height={height} aria-hidden data-on={now >= 0 || undefined}><path className="hs-bars" d={bins.map((_, i) => bar(i)).join('')} /></svg>
          {now >= 0 && <svg className="hs-at" width={width} height={height} aria-hidden>{there && <path className="hs-hair" d={`M${(at + 0.5) * pitch} 0V${height}`} />}<path className="hs-bars" d={chosen >= 0 && chosen !== now ? bar(chosen) + bar(now) : bar(now)} /></svg>}
        </div>
        <div className="hs-scale" aria-hidden>{lines.map((l) => <span key={l} style={{ bottom: `${(l / top) * 100}%` }}>{number(l)}</span>)}</div>
        <div className="hs-dates" aria-hidden>{width > 0 && bins.map((b, i) => (b.under ? <span key={b.key} style={{ left: i === 0 ? 0 : i === n - 1 ? width : (i + 0.5) * pitch, translate: i === 0 ? '0' : i === n - 1 ? '-100%' : '-50%' }}>{b.under}</span> : null))}</div>
      </div>
    </figure>
  )
}
