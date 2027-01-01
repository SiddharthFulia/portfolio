// Thousands of lines, of which only those that can be seen are in the page. The list follows
// the newest one until somebody scrolls up; then what they read stays where it is, whatever
// comes or goes above and below.
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, CircleX, TriangleAlert, UnfoldVertical } from 'lucide-react'
import { Button } from '../../ui'
import { clockOf, follows, indexFrom, leftSays, LEVEL, nameOf, newSays, newSince, offsetsOf, onShow, piecesOf, rowAt } from './pcLines'

/** What a row takes before it was measured. */
function guess({ line }, width, few) {
  if (!line) return 44
  const wide = width > 640, lines = Math.max(1, Math.ceil((line.text.length * 7.5) / Math.max(100, width - (wide ? 290 : 28)))) + (wide ? 0 : 1)
  return Math.max(few ? 47 : 0, lines * 20 + 6)
}
const SIGN = { warn: <TriangleAlert size={13} strokeWidth={2.2} />, error: <CircleX size={13} strokeWidth={2.2} /> }

const Row = memo(function Row({ row: { n, line, left }, name, word, lit, onAround }) {
  if (!line) return <div data-n={n} className="pl-left"><span>{leftSays(left)}</span></div>
  const { level, text } = line
  return (
    <div data-n={n} className="pl-row" data-level={level} data-lit={lit || undefined}>
      <time>{clockOf(line.at)}</time>
      <span className="pl-who">{name}</span>
      <p>{LEVEL[level] && <b className="pl-mark">{SIGN[level]}{LEVEL[level]}</b>}{word ? piecesOf(text, word).map(([t, hit], i) => (hit ? <mark key={i}>{t}</mark> : t)) : text}</p>
      {onAround && <Button variant="bare" className="pl-around" aria-label="Show what came before and after it" title="Show what came before and after it" onClick={() => onAround(n)}><UnfoldVertical aria-hidden size={16} /></Button>}
    </div>
  )
})

//   rows   of pcLines.js     few   only some lines are on show, because they were looked for
//   older  there were more before the first one     newest   the number of the last line of all     onReading(n)   the line somebody reads, null: they follow the newest
//   onAll()   shows all lines again     empty   what is said when there is none     sum   how many they are
export default function LogLines({ rows, names, word, few, older, newest, onReading, onAll, empty, sum }) {
  const box = useRef(null), heights = useRef(new Map()), width = useRef(0), before = useRef(0)
  // place: n is the line at the upper edge and dy how far it is scrolled past it, top where that was; last: the newest line when following ended
  const [place, setPlace] = useState({ follow: true, n: 0, dy: 0, top: 0, last: 0 }), [high, setHigh] = useState(420), [round, setRound] = useState(0), [lit, setLit] = useState(null)

  const offsets = useMemo(() => offsetsOf(rows, (r) => heights.current.get(r.n) ?? guess(r, width.current, few)), [rows, round]) // eslint-disable-line react-hooks/exhaustive-deps -- round: something was measured
  const all = offsets.at(-1), lowest = Math.max(0, all - high)
  const wanted = place.follow ? lowest : Math.min(lowest, Math.max(0, offsets[Math.min(indexFrom(rows, place.n), Math.max(0, rows.length - 1))] + place.dy))
  const [from, to] = onShow(offsets, wanted, high)

  const forget = useCallback(() => { heights.current.clear(); setRound((n) => n + 1) }, [])
  useLayoutEffect(() => {
    const el = box.current, see = () => { if (!el.clientHeight) return; setHigh(el.clientHeight); if (Math.abs(el.clientWidth - width.current) > 0.5) { width.current = el.clientWidth; forget() } }
    see()
    const o = new ResizeObserver(see)
    o.observe(el)
    return () => o.disconnect()
  }, [forget])
  // The same line is higher with a button in it than without.
  useLayoutEffect(forget, [few, forget])

  useLayoutEffect(() => {
    const el = box.current
    if (!el.clientHeight) return // behind another tab: nothing can be measured, and everything stays as it is
    let other = false
    for (const row of el.querySelectorAll('[data-n]')) {
      const n = Number(row.dataset.n), h = row.getBoundingClientRect().height
      if (h && Math.abs((heights.current.get(n) ?? 0) - h) > 0.25) { heights.current.set(n, h); other = true }
    }
    if (heights.current.size > 20_000) heights.current = new Map([...heights.current].slice(-10_000))
    if (other) { setRound((n) => n + 1); return }
    if (!place.follow && lowest < 1) { onReading(null); setPlace((was) => ({ ...was, follow: true })); return } // all of it can be seen
    if (place.follow) { const low = el.scrollHeight - el.clientHeight; if (Math.abs(el.scrollTop - low) > 0.5) el.scrollTop = low } else if (Math.abs(wanted - place.top) > 0.5) {
      // Only by how much the line has moved: somebody may be scrolling right now.
      el.scrollTop += wanted - place.top
      setPlace((was) => ({ ...was, top: wanted }))
    }
    before.current = el.scrollTop
  }, [rows, offsets, place, wanted, lowest, onReading])

  const scrolled = () => {
    const el = box.current, top = el.scrollTop, follow = follows(place.follow, { top, before: before.current, below: el.scrollHeight - el.clientHeight - top })
    before.current = top
    const i = rowAt(offsets, top), n = rows[i]?.n ?? 0
    if (follow && place.follow) return
    onReading(follow ? null : n)
    setPlace((was) => ({ follow, n, dy: top - offsets[i], top, last: was.follow ? newest : was.last }))
  }
  const toEnd = () => { onReading(null); setPlace((was) => ({ ...was, follow: true })); setLit(null); box.current.focus({ preventScroll: true }) }
  const around = useCallback((n) => {
    onReading(n); setLit(n); onAll()
    setPlace({ follow: false, n, dy: -box.current.clientHeight / 3, top: box.current.scrollTop, last: newest })
    box.current.focus({ preventScroll: true })
  }, [onReading, onAll, newest])

  const fresh = place.follow ? 0 : newSince(rows, place.last, few), away = !place.follow && lowest > 0
  return (
    <div className="pl-book">
      <div ref={box} className="pl-box" role="log" aria-live="off" aria-label="What the programs on the PC write" tabIndex={0} data-own-corner data-lenis-prevent data-few={few || undefined} onScroll={scrolled}>
        {rows.length ? (
          <div className="pl-all" style={{ height: all }}>
            <div style={{ transform: `translateY(${offsets[from]}px)` }}>
              {rows.slice(from, to).map((r) => <Row key={r.n} row={r} name={r.line && nameOf(names, r.line.program)} word={word} lit={lit === r.n} onAround={few ? around : undefined} />)}
            </div>
          </div>
        ) : empty && <p className="pl-none">{empty}</p>}
      </div>
      {away && <Button variant={fresh ? 'primary' : 'secondary'} className="pl-new" icon={<ArrowDown size={16} />} onClick={toEnd}>{newSays(fresh)}</Button>}
      <p className="pl-sum">{[sum, older && !few && 'older ones are no longer kept here'].filter(Boolean).join('; ')}</p>
    </div>
  )
}
