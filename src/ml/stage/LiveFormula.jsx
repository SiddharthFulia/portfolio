// A formula with the numbers of this moment beside it. The signs that have a number now are in the colour of the model,
// and the ones whose number has just changed light up. KaTeX comes with this file and only with it.
//
//   <LiveFormula tex="d = \lVert x - \mu_j \rVert" signs={[['\\mu_j', 'centre j']]} put={{ d: 0.84 }} />
//   <Formulas run={run} math={page.math} />      the formula at work (`eq`, `put`) of the frame on show, at a height that stays
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { fitted, onLetters, onRoom } from './fitting.js'
import { num, told } from './fmt.js'
import { frameOf, useRead, useSaid } from './read.js'
import { marked, partsOf, rowsOf, signsOf } from './tex.js'
import './stage.css'

// The browser asks for a font when it first lays out a letter of it, one lot after the other, and each lot changes every width. So the usual ones are asked for at once.
for (const f of ['1em KaTeX_Main', 'italic 1em KaTeX_Math', ...[1, 2, 3, 4].map((n) => `1em KaTeX_Size${n}`)]) document.fonts?.load?.(f).catch(() => {})

const made = new Map()
function html(tex, display) {
  const key = (display ? 'd' : 'i') + tex
  if (!made.has(key)) {
    if (made.size > 500) made.clear()
    made.set(key, katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', output: 'htmlAndMathml', trust: ({ command }) => command === '\\htmlData' }))
  }
  return made.get(key)
}
// Parts that stand side by side can go one under the other, and in a narrow box (`loose`) so do the lines of an aligned formula.
const lines = (tex, loose) => (loose ? rowsOf(tex) : [tex]).map((row) => `<div class="mls-line">${partsOf(row).map((t) => html(t, true)).join('')}</div>`).join('')
// Where the marks don't fit into the formula it is shown without them.
function drawn(tex, signs, loose) {
  for (const t of [signs.length ? marked(tex, signs) : tex, tex]) try { return lines(t, loose) } catch { /* the next one */ }
  return katex.renderToString(tex, { displayMode: true, throwOnError: false, strict: 'ignore' })
}
const sign = (tex) => { try { return html(tex, false) } catch { return null } }
const textOf = (v) => (typeof v === 'number' ? num(v, 4) : told(v))

/** The numbers beside a formula. `room`: unseen, it only keeps the height. */
const Puts = ({ list, put, fresh, room }) => (
  <dl className="mls-puts" data-ghost={room || undefined} aria-hidden={room || undefined}>
    {list.map(({ key, tex: t, say }) => <div key={key} data-lit={fresh?.includes(key) || undefined} title={say || undefined}><dt><Sign tex={t} /></dt><dd>{textOf(put[key])}</dd></div>)}
  </dl>
)
const Sign = memo(function Sign({ tex }) { const h = sign(tex); return h ? <span dangerouslySetInnerHTML={{ __html: h }} /> : <span>{tex}</span> })

function LiveFormula({ tex, signs, put, longest, title, off = false }) {
  const list = useMemo(() => signsOf(put, signs), [put, signs]), wide = useMemo(() => signsOf(longest, signs), [longest, signs]), keys = list.map((s) => s.key).join('\n')
  const [loose, setLoose] = useState(false), need = useRef(0)
  const inside = useMemo(() => drawn(tex ?? '', list, loose), [tex, keys, signs, loose]) // eslint-disable-line react-hooks/exhaustive-deps
  const box = useRef(null), before = useRef({}), [fresh, setFresh] = useState([])
  useLayoutEffect(() => {
    const was = before.current
    before.current = put ?? {}
    setFresh(was && Object.keys(was).length ? Object.keys(put ?? {}).filter((k) => was[k] !== put[k]) : [])
  }, [put])
  useLayoutEffect(() => { for (const e of box.current.querySelectorAll('[data-put]')) e.toggleAttribute('data-lit', fresh.includes(list[e.dataset.put]?.key)) }, [fresh, inside, list])
  // A wide formula becomes a little smaller; one that is much too wide is broken into lines; and what still doesn't fit can be pulled.
  useLayoutEffect(() => {
    const el = box.current
    const over = () => el.scrollWidth - el.clientWidth - el.scrollLeft > 2, more = () => el.toggleAttribute('data-more', over())
    let here = true, was = 0
    const fit = () => fitted(el, function* () {
      if (!here) return
      el.style.fontSize = ''
      yield
      const room = el.clientWidth
      was = room
      if (!room) return
      if (!loose) need.current = el.scrollWidth
      if (room / need.current < 0.84 !== loose) { setLoose(!loose); return }
      // Twice, because not everything in a formula shrinks with its letters. The last few pixels may go a little below the usual limit.
      let size = 1
      for (const least of [0.72, 0.68]) { const k = room / el.scrollWidth; if (k >= 0.999) break; yield; size = Math.max(least, size * k * 0.985); el.style.fontSize = `${size}em`; yield }
      const on = over()
      yield
      el.toggleAttribute('data-more', on)
    })
    fit()
    // On a first visit the fonts of the formulas may come after them, and then every width is another one, also that in one line.
    const deaf = onLetters(() => { if (loose) setLoose(false); else fit() }), blind = onRoom(el.parentElement, (width) => { if (Math.abs(width - was) >= 1) fit() })
    el.addEventListener('scroll', more, { passive: true })
    return () => { here = false; deaf(); blind(); el.removeEventListener('scroll', more) }
  }, [inside, loose])
  return (
    <div className="mls-formula" data-ghost={off || undefined} aria-hidden={off || undefined}>
      {title && <p className="mls-formula-name">{title}</p>}
      <div ref={box} className="mls-tex" data-loose={loose || undefined} dangerouslySetInnerHTML={{ __html: inside }} />
      {(list.length > 0 || wide.length > 0) && <div className="mls-puts-room">{wide.length > 0 && <Puts list={wide} put={longest} room />}{list.length > 0 && <Puts list={list} put={put} fresh={fresh} />}</div>}
    </div>
  )
}
export default memo(LiveFormula)

const weight = (put) => Object.entries(put ?? {}).reduce((n, [k, v]) => n + k.length + textOf(v).length + 4, 0)
/** Which formulas a run uses, and for each the frame with the longest numbers: they keep the room. */
function useUsed(run) {
  const seen = useRef({ frames: null, n: 0, by: new Map() }), count = useRead(run, (r) => r.count, 200)
  return useMemo(() => {
    const s = seen.current
    if (s.frames !== run.frames || s.n > count) Object.assign(s, { frames: run.frames, n: 0, by: new Map() })
    for (; s.n < count; s.n++) { const f = run.frames[s.n]; if (f?.eq) { const w = weight(f.put), old = s.by.get(f.eq); if (!old || w > old.w) s.by.set(f.eq, { w, put: f.put }) } }
    return [...s.by].map(([eq, { put }]) => ({ eq, put }))
  }, [run, count])
}
export function Formulas({ run, math = [] }) {
  const used = useUsed(run), said = useSaid(run)
  let at = said
  while (at > 0 && !run.frames[at]?.eq) at-- // a frame without a formula keeps the one before
  const frame = frameOf(run, at), now = math.find((m) => m.id === frame?.eq)
  const room = used.map((u) => ({ ...u, m: math.find((m) => m.id === u.eq) })).filter((u) => u.m)
  useEffect(() => () => { if (made.size > 400) made.clear() }, [])
  // Every formula stays in the page with its last numbers and is only shown or hidden: a new one each time would have to be measured each time.
  const last = useRef({})
  if (now) last.current[now.id] = frame.put
  const all = now && !room.some((u) => u.eq === now.id) ? [...room, { eq: now.id, put: frame.put, m: now }] : room
  if (!all.length) return null
  return (
    <div className="mls-formulas">
      {all.map(({ eq, put, m }) => <LiveFormula key={eq} tex={m.tex} signs={m.signs} put={last.current[eq] ?? put} longest={put} title={m.title} off={eq !== now?.id} />)}
    </div>
  )
}
