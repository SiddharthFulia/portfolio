// A formula with the numbers of this moment beside it. The signs that have a number now are in the colour of the model,
// and the ones whose number has just changed light up. KaTeX comes with this file and only with it.
//
//   <LiveFormula tex="d = \lVert x - \mu_j \rVert" signs={[['\\mu_j', 'centre j']]} put={{ d: 0.84 }} />
//   <Formulas run={run} math={page.math} />      the formula at work (`eq`, `put`) of the frame on show, at a height that stays
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { readable } from '../core/fit.js'
import { num } from './fmt.js'
import { frameOf, useRead, useSaid } from './read.js'
import { marked, signsOf } from './tex.js'
import './stage.css'

const made = new Map()
function html(tex, display) {
  const key = (display ? 'd' : 'i') + tex
  if (!made.has(key)) {
    if (made.size > 500) made.clear()
    made.set(key, katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: 'ignore', output: 'htmlAndMathml', trust: ({ command }) => command === '\\htmlData' }))
  }
  return made.get(key)
}
// Where the marks don't fit into the formula it is shown without them.
function drawn(tex, signs) {
  for (const t of [signs.length ? marked(tex, signs) : tex, tex]) try { return html(t, true) } catch { /* the next one */ }
  return katex.renderToString(tex, { displayMode: true, throwOnError: false, strict: 'ignore' })
}
const sign = (tex) => { try { return html(tex, false) } catch { return null } }
const textOf = (v) => (typeof v === 'number' ? num(v, 4) : readable(v ?? ''))

const Sign = memo(function Sign({ tex }) { const h = sign(tex); return h ? <span dangerouslySetInnerHTML={{ __html: h }} /> : <span>{tex}</span> })

function LiveFormula({ tex, signs, put, title, ghost = false }) {
  const list = useMemo(() => signsOf(put, signs), [put, signs]), keys = list.map((s) => s.key).join('\n')
  const inside = useMemo(() => drawn(tex ?? '', list), [tex, keys, signs]) // eslint-disable-line react-hooks/exhaustive-deps
  const box = useRef(null), before = useRef({}), [fresh, setFresh] = useState([])
  useLayoutEffect(() => {
    const was = before.current
    before.current = put ?? {}
    if (ghost) return
    setFresh(was && Object.keys(was).length ? Object.keys(put ?? {}).filter((k) => was[k] !== put[k]) : [])
  }, [put, ghost])
  useLayoutEffect(() => { for (const e of box.current.querySelectorAll('[data-put]')) e.toggleAttribute('data-lit', fresh.includes(list[e.dataset.put]?.key)) }, [fresh, inside, list])
  // A wide formula becomes a little smaller before it has to be pulled sideways.
  useLayoutEffect(() => {
    const el = box.current
    const fit = () => { el.style.fontSize = ''; const k = el.clientWidth / el.scrollWidth; if (k < 0.995) el.style.fontSize = `${Math.max(0.72, k * 0.985)}em` }
    fit()
    if (ghost) return undefined
    const see = new ResizeObserver(fit)
    see.observe(el.parentElement)
    return () => see.disconnect()
  }, [inside, ghost])
  return (
    <div className="mls-formula" data-ghost={ghost || undefined} aria-hidden={ghost || undefined}>
      {title && <p className="mls-formula-name">{title}</p>}
      <div ref={box} className="mls-tex" dangerouslySetInnerHTML={{ __html: inside }} />
      {list.length > 0 && (
        <dl className="mls-puts">
          {list.map(({ key, tex: t, say }) => <div key={key} data-lit={fresh.includes(key) || undefined} title={say || undefined}><dt><Sign tex={t} /></dt><dd>{textOf(put[key])}</dd></div>)}
        </dl>
      )}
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
  if (!room.length) return null
  return (
    <div className="mls-formulas">
      {room.map(({ eq, put, m }) => <LiveFormula key={eq} tex={m.tex} signs={m.signs} put={put} title={m.title} ghost />)}
      {now && <LiveFormula key={`now ${now.id}`} tex={now.tex} signs={now.signs} put={frame.put} title={now.title} />}
    </div>
  )
}
