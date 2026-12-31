// The problems that a search or a filter leaves, a thousand of them too. Every
// eight rows are a block that has its place from the beginning, so the page never
// grows while somebody scrolls. A block is filled when it comes near the screen,
// one at a time and in a quiet moment, the nearest first. After Back the block with
// the row that was opened is filled at once, so that this row can be held in place.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { heldIn } from '../../components/redesign/motion/usePlace'
import { SECTION_BY_ID } from '../sections.js'
import { Row, stayOf } from './Practice'

const PART = 8
const quiet = window.requestIdleCallback ? (fn) => window.requestIdleCallback(fn, { timeout: 80 }) : (fn) => setTimeout(fn, 16)

const fills = new WeakMap(), near = new Set()
let watcher, busy = false
const away = (el) => { const { top, bottom } = el.getBoundingClientRect(); return Math.max(top - window.innerHeight, -bottom, 0) }
function fillNext() {
  busy = false
  const next = [...near].map((el) => [away(el), el]).sort((a, b) => a[0] - b[0])[0]?.[1]
  if (!next) return
  near.delete(next); watcher.unobserve(next); fills.get(next)()
  ask()
}
function ask() { if (!busy && near.size) { busy = true; quiet(fillNext) } }
function whenNear(el, fill) {
  watcher ??= new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) if (isIntersecting) near.add(target); else near.delete(target)
    ask()
  }, { rootMargin: '150% 0px' })
  fills.set(el, fill); watcher.observe(el)
  return () => { near.delete(el); watcher.unobserve(el) }
}

const Block = memo(function Block({ rows, solved, start }) {
  const [on, setOn] = useState(start), box = useRef(null)
  useEffect(() => (on ? undefined : whenNear(box.current, () => setOn(true))), [on])
  return (
    <div ref={box} className="alg-rows" style={on ? undefined : { '--n': rows.length }}>
      {on && rows.map((p) => <Row key={p.slug} p={p} done={!!solved[p.slug]} note={`${SECTION_BY_ID[p.section].title}, ${p.level}`} />)}
    </div>
  )
})

/** Give it another `key` for another search, so that it starts from the top. */
export default memo(function Found({ rows, solved }) {
  const list = useRef(null), { key } = useLocation()
  const [start] = useState(() => Math.ceil((window.innerHeight / 80) * (window.innerWidth < 768 ? 1 : 2) / PART))
  const [back] = useState(() => { const name = heldIn(key); return name ? Math.floor(rows.findIndex((p) => stayOf(p) === name) / PART) : -1 })
  // An empty block is as high as a filled one.
  const more = rows.length > start * PART
  useLayoutEffect(() => {
    if (!more) return undefined
    const el = list.current, measure = () => el.style.setProperty('--each', `${(el.firstElementChild.offsetHeight + 10) / PART}px`)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el.firstElementChild)
    return () => watch.disconnect()
  }, [more])
  const blocks = useMemo(() => Array.from({ length: Math.ceil(rows.length / PART) }, (_, i) => rows.slice(i * PART, (i + 1) * PART)), [rows])
  return (
    <>
      <div ref={list} className="alg-found">{blocks.map((b, i) => <Block key={b[0].slug} rows={b} solved={solved} start={i < start || i === back} />)}</div>
      <p className="sr-only" role="status">{rows.length} {rows.length === 1 ? 'problem' : 'problems'}</p>
    </>
  )
})
