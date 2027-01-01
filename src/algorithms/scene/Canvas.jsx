// Draws one view of a scene as SVG. A layout (scene/layouts) says which shapes a
// step has and where; here every shape keeps its key from step to step, so what
// moves is seen moving, what is new comes up and what is gone fades.
//
// React writes the elements. Their places are written by one animation frame loop
// straight into the DOM, so a step does not render sixty times.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LAYOUTS } from './layouts/index.js'
import { BAND_SIZE, TAG_SIZE } from './layouts/names.js'
import { wide } from './layouts/parts.js'

const ease = (t) => 1 - (1 - t) ** 3
const num = (x) => Math.round(x * 100) / 100

const QUEEN = 'M-9 7h18l2-13-6 5-5-9-5 9-6-5zM-9 9.5h18v2.5h-18z'

function edgePath([x1, y1, x2, y2, bend = 0]) {
  if (!bend) return `M${num(x1)} ${num(y1)}L${num(x2)} ${num(y2)}`
  const d = Math.hypot(x2 - x1, y2 - y1) || 1
  return `M${num(x1)} ${num(y1)}Q${num((x1 + x2) / 2 + ((y2 - y1) / d) * bend * 1.5)} ${num((y1 + y2) / 2 - ((x2 - x1) / d) * bend * 1.5)} ${num(x2)} ${num(y2)}`
}
function headPath([x1, y1, x2, y2, bend = 0]) {
  const d = Math.hypot(x2 - x1, y2 - y1) || 1
  const cx = bend ? (x1 + x2) / 2 + ((y2 - y1) / d) * bend * 1.5 : x1, cy = bend ? (y1 + y2) / 2 - ((x2 - x1) / d) * bend * 1.5 : y1
  const a = Math.atan2(y2 - cy, x2 - cx), at = (turn, l) => `${num(x2 + Math.cos(a + turn) * l)} ${num(y2 + Math.sin(a + turn) * l)}`
  return `M${num(x2)} ${num(y2)}L${at(2.72, 9)}L${at(Math.PI, 6.5)}L${at(-2.72, 9)}Z`
}

// Writes the numbers of a shape into its elements.
const put = {
  cell(el, [x, y, w, h]) {
    el.setAttribute('transform', `translate(${num(x)} ${num(y)})`)
    const [box, inner] = el.children
    box.setAttribute('width', num(Math.max(0, w))); box.setAttribute('height', num(Math.max(0, h)))
    inner?.setAttribute('transform', `translate(${num(w / 2)} ${num(h / 2)})`)
  },
  pair(el, [x, y, w, h]) {
    el.setAttribute('transform', `translate(${num(x)} ${num(y)})`)
    el.firstChild.setAttribute('width', num(w)); el.firstChild.setAttribute('height', num(h))
  },
  node(el, [x, y, r]) { el.setAttribute('transform', `translate(${num(x)} ${num(y)})`); el.firstChild.setAttribute('r', num(r)) },
  edge(el, v) { el.firstChild.setAttribute('d', edgePath(v)); if (el.children[1]) el.children[1].setAttribute('d', el.dataset.stop ? `M${num(v[2])} ${num(v[3] - 7)}V${num(v[3] + 7)}` : headPath(v)) },
  band(el, [x, y, w, h, tx, ty]) {
    el.setAttribute('transform', `translate(${num(x)} ${num(y)})`)
    el.firstChild.setAttribute('width', num(Math.max(0, w))); el.firstChild.setAttribute('height', num(Math.max(0, h)))
    el.children[1]?.setAttribute('x', num(tx)); el.children[1]?.setAttribute('y', num(ty))
  },
  tube(el, [x, y, w, h]) { el.firstChild.setAttribute('d', el.dataset.open ? `M${x} ${y}H${num(x + w)}M${x} ${num(y + h)}H${num(x + w)}` : `M${num(x + w)} ${y}H${x + 12}Q${x} ${y} ${x} ${y + 12}V${num(y + h - 12)}Q${x} ${num(y + h)} ${x + 12} ${num(y + h)}H${num(x + w)}`) },
  poly(el, v) { el.firstChild.setAttribute('points', v.map(num).join(' ')) },
  text(el, [x, y]) { el.setAttribute('transform', `translate(${num(x)} ${num(y)})`) },
  tag(el, [x, y, beside, foot]) {
    put.text(el, [x, y]); el.lastChild.setAttribute('x', num(beside))
    if (el.children[1]) el.firstChild.setAttribute('d', `M${num(foot - 5)} ${el.dataset.down ? -6 : 6}L0 0L${num(foot + 5)} ${el.dataset.down ? -6 : 6}Z`)
  },
}
put.pill = put.text
put.over = put.text

const LETTER = (size) => ({ fontSize: size, dy: '0.355em' })
const Body = ({ s }) => {
  switch (s.t) {
    case 'cell': return (
      <>
        <rect rx={s.flat ? 0 : s.round ?? 8} className="alg-fill" />
        {s.queen ? <path d={QUEEN} className="alg-queen" /> : <text className="alg-ink" textAnchor="middle" {...LETTER(s.size ?? 14)}>{s.text}</text>}
      </>
    )
    case 'pair': return (
      <>
        <rect rx="8" className="alg-fill" />
        <path d={`M${s.split - 1} 1v36`} className="alg-split" />
        <text className="alg-ink" textAnchor="middle" x={(s.split - 1) / 2} y="19" {...LETTER(s.size)}>{s.text}</text>
        <text className="alg-ink alg-strong" textAnchor="middle" x={s.split - 1 + (s.v[2] - s.split + 1) / 2} y="19" {...LETTER(s.size)}>{s.value}</text>
      </>
    )
    case 'node': return <><circle className="alg-fill" /><text className="alg-ink" textAnchor="middle" {...LETTER(s.size ?? 14)}>{s.text}</text></>
    case 'over': return <text className="alg-ink alg-over" textAnchor="middle" {...LETTER(s.size)}>{s.text}</text>
    case 'edge': return <><path className="alg-line" />{(s.arrow || s.stop) && <path className={s.stop ? 'alg-line' : 'alg-arrow'} />}</>
    case 'band': return <><rect rx={s.frame ? 3 : 12} className="alg-band" />{s.text && <text fontSize={BAND_SIZE} className="alg-name">{s.text}</text>}</>
    case 'tube': return <path className="alg-tube" />
    case 'poly': return <polygon className="alg-band" />
    case 'tag': return (
      <>
        {!s.lane && <path className="alg-tip" />}
        <text y={s.down ? -10 : 19} textAnchor="middle" fontSize={TAG_SIZE} className={s.down ? 'alg-name alg-halo' : 'alg-name'}>{s.text}</text>
      </>
    )
    case 'pill': {
      const h = s.size + 8, w = Math.max(h, wide(s.text, s.size) + 11)
      return <><rect className="alg-pill" x={num(-w / 2)} y={num(-h / 2)} width={num(w)} height={num(h)} rx={num(h / 2)} /><text fontSize={s.size} dy="0.355em" textAnchor="middle" className="alg-ink alg-strong">{s.text}</text></>
    }
    default: return <text fontSize={s.size ?? 13} textAnchor={s.start ? 'start' : s.end ? 'end' : 'middle'} className={`${s.strong ? 'alg-word' : 'alg-quiet'} ${s.halo ? 'alg-halo' : ''}`}>{s.text}</text>
  }
}
// All that Shape and Body read. What is missing here stays as it was when only that changes.
const LOOK = ['t', 'text', 'value', 'tone', 'hue', 'ground', 'size', 'split', 'round', 'lane', 'queen', 'strong', 'start', 'end', 'arrow', 'stop', 'faint', 'dash', 'open', 'down', 'halo', 'flat', 'frame']
const Shape = memo(function Shape({ s, gone, hold }) {
  return (
    <g ref={(el) => hold(s.k, gone, el)} className={gone ? 'alg-gone' : 'alg-new'} data-tone={s.tone} data-hue={s.hue} data-ground={s.ground} data-faint={s.faint || undefined} data-dash={s.dash || undefined} data-open={s.open || undefined} data-stop={s.stop || undefined} data-down={s.down || undefined} data-frame={s.frame}>
      <Body s={s} />
    </g>
  )
}, (a, b) => a.gone === b.gone && LOOK.every((k) => a.s[k] === b.s[k]) && (a.s.t !== 'pair' || a.s.v[2] === b.s.v[2]))

/** The width that is there. It is measured before the first picture is painted, so nothing comes late. */
export function useWidth() {
  const box = useRef(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const see = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    setW(box.current.clientWidth)
    see.observe(box.current)
    return () => see.disconnect()
  }, [])
  return [box, w]
}

/** `scale` below 1 draws it smaller, with more in a row. `rows` are the states of all rows in
    the picture, `mates` a Set they share when there are several: they are pushed sideways as one. */
export default function Canvas({ view, states, rows, mates, state, width, scale = 1, ms = 380 }) {
  const layout = LAYOUTS[view.type]
  const plan = useMemo(() => (width ? layout.plan(states, width / scale, view, rows) : null), [layout, states, rows, width, scale, view])
  const shapes = useMemo(() => (plan ? layout.draw(state, plan) : []), [layout, state, plan])

  // What the step before had and this one has not stays for a moment, and fades.
  const before = useRef({ shapes: [], plan: null })
  const gone = useMemo(() => {
    if (before.current.plan !== plan) return []
    const here = new Set(shapes.map((s) => s.k))
    return before.current.shapes.filter((s) => !here.has(s.k) && s.t !== 'edge')
  }, [shapes, plan])

  const els = useRef(new Map()), lost = useRef(new Map()), places = useRef(new Map())
  const hold = useRef((k, isGone, el) => { const m = isGone ? lost.current : els.current; if (el) m.set(k, el); else m.delete(k) }).current
  const frame = useRef(0)
  const scroller = useRef(null)

  useLayoutEffect(() => {
    if (!plan) return undefined
    const fresh = before.current.plan !== plan
    before.current = { shapes, plan }
    for (const s of gone) { const el = lost.current.get(s.k); if (el) put[s.t](el, places.current.get(s.k)?.now ?? s.v) }
    const next = new Map(), moving = []
    for (const s of shapes) {
      const el = els.current.get(s.k), old = places.current.get(s.k)
      const jump = fresh || ms < 60 || !old || old.t !== s.t || old.now.length !== s.v.length
      const spot = { t: s.t, now: jump ? s.v : old.now }
      next.set(s.k, spot)
      if (!el) continue
      put[s.t](el, spot.now)
      if (!jump && s.v.some((x, i) => Math.abs(x - old.now[i]) > 0.3)) moving.push({ el, spot, from: old.now, to: s.v })
      else spot.now = s.v
    }
    places.current = next
    cancelAnimationFrame(frame.current)
    if (!moving.length) return undefined
    const start = performance.now()
    const tick = (t) => {
      const p = Math.min(1, Math.max(0, (t - start) / ms)), e = ease(p)
      for (const m of moving) { m.spot.now = p === 1 ? m.to : m.from.map((x, i) => x + (m.to[i] - x) * e); put[m.spot.t](m.el, m.spot.now) }
      if (p < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return undefined
  }, [shapes, gone, plan, ms])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // A drawing that is wider than the page follows what the step is about.
  const over = plan && plan.w * scale > width + 1.5 // fit.js allows 1, and the width here is rounded
  const me = useRef({ box: null, at: [], marked: [], fresh: [] }).current
  useEffect(() => {
    if (!over || !mates) return undefined
    const box = scroller.current
    const along = () => {
      if (Math.abs(box.scrollLeft - me.put) < 1.5) return // only the echo of a mate
      me.put = undefined
      for (const m of mates) if (m !== me) { m.box.scrollLeft = box.scrollLeft; m.put = m.box.scrollLeft }
    }
    me.box = box
    mates.add(me); box.addEventListener('scroll', along, { passive: true })
    return () => { mates.delete(me); box.removeEventListener('scroll', along) }
  }, [mates, over, me])
  useEffect(() => {
    if (!over) return
    const about = (is) => shapes.filter((s) => is(s) && s.t !== 'edge' && s.t !== 'band').map((s) => s.v[0])
    me.at = about((s) => s.tone === 'now' || s.t === 'tag')
    me.marked = ['bad', 'pair', 'good'].map((tone) => about((s) => s.tone === tone)).find((x) => x.length) ?? []
    const { was } = me
    me.was = new Map(shapes.map((s) => [s.k, s.text]))
    me.fresh = was ? about((s) => s.tone && s.tone !== 'gone' && s.text !== undefined && was.get(s.k) !== s.text) : []
    // Without a place in focus it is about what is marked: all of it, or its beginning if that is too wide.
    const all = mates ? [...mates] : [me]
    let focus = all.flatMap((m) => m.at)
    // Rows that move together: a value that one of them has just got is shown, with the place in focus if both fit.
    const fresh = all.length > 1 ? all.flatMap((m) => m.fresh) : [], both = [...focus, ...fresh]
    if (fresh.length && focus.length) focus = (Math.max(...both) - Math.min(...both) + 50) * scale <= width ? both : fresh
    const at = focus.length ? focus : all.flatMap((m) => m.marked)
    if (!at.length) return
    const box = mates ? all[0].box : scroller.current, left = Math.min(...at) * scale, end = (Math.max(...at) + 50) * scale
    const long = !focus.length && end - left > box.clientWidth, right = long ? left + 50 * scale : end
    if (long && at.some((x) => x * scale >= box.scrollLeft && (x + 50) * scale <= box.scrollLeft + box.clientWidth)) return
    if (left < box.scrollLeft + 16 || right > box.scrollLeft + box.clientWidth) box.scrollTo({ left: Math.max(0, (left + right) / 2 - box.clientWidth / 2), behavior: ms < 60 ? 'auto' : 'smooth' })
  }, [shapes, over, scale, width, ms, mates, me])

  if (!plan) return null
  return (
    <div ref={scroller} data-lenis-prevent-horizontal={over || undefined} className={over ? 'alg-wide' : undefined}>
      <svg aria-hidden width={num(plan.w * scale)} height={num(plan.h * scale)} viewBox={`0 0 ${num(plan.w)} ${num(plan.h)}`} className="alg-svg">
        {gone.map((s) => <Shape key={`~${s.k}`} s={s} gone hold={hold} />)}
        {shapes.map((s) => <Shape key={s.k} s={s} hold={hold} />)}
      </svg>
    </div>
  )
}
