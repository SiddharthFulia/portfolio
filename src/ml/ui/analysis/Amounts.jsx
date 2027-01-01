// A model that answers with a number: answers against the truth, what is left over, and whether something is left to learn along a column.
import { useMemo, useState } from 'react'
import { Select } from 'antd'
import * as A from '../../core/analysis.js'
import { num } from '../../stage/fmt.js'
import View from '../../stage/View.jsx'
import * as S from './say.js'
import { Chapter, Histogram, WithNumbers } from './parts.jsx'
import Mistakes, { worstRows } from './Mistakes.jsx'

const MOST = 2500 // points a picture shows; the worst ones are always among them
/** Row places that are enough for a picture: evenly picked ones and the ones named. */
const some = (n, must = []) => { if (n <= MOST) return Array.from({ length: n }, (_, i) => i); const s = new Set(must); for (let i = 0; i < MOST; i++) s.add(Math.floor((i * n) / MOST)); return [...s] }

export function Against({ f }) {
  const { y, p, n } = f.at, [pick, setPick] = useState(0), [list] = useMemo(() => worstRows(f), [f]), unit = S.unitOf(f.target), name = S.bare(f.target)
  const base = useMemo(() => {
    const on = some(n, list.map((w) => w.i)), x = on.map((i) => y[i]), a = on.map((i) => p[i])
    let lo = Infinity, hi = -Infinity
    for (let i = 0; i < n; i++) { lo = Math.min(lo, y[i], p[i]); hi = Math.max(hi, y[i], p[i]) }
    const air = (hi - lo || 1) * 0.04, ends = [lo - air, hi + air]
    return { title: 'Answer and truth', x, lines: [{ label: 'Answer', y: a, tone: 'a', dots: true }], diagonal: true, span: ends, range: ends, axes: { x: `Really${unit ? `, ${unit}` : ''}`, y: `Answer${unit ? `, ${unit}` : ''}` } }
  }, [y, p, n, list, unit])
  const view = useMemo(() => (list[pick] ? { ...base, mark: [list[pick].real, list[pick].said] } : base), [base, list, pick])
  return (
    <Chapter title={`${name.charAt(0).toUpperCase()}${name.slice(1)}, answered and real`} say={S.againstReal(f.r, y, p, f.rowName, f)} note={S.explained(f.all.r2, f.target)}>
      <View id="series" view={view} head high="auto" />
      {n > 1 && !f.r.exact && <><h4 className="mla-h4 mla-gap-top">The rows it is farthest off</h4><Mistakes f={f} list={list} pick={pick} onPick={setPick} /></>}
    </Chapter>
  )
}

export function LeftOver({ f }) {
  const { r, n, mean, sd } = f.r
  const { shape, line, plot, view } = useMemo(() => {
    const shape = A.histogramOf(r), plot = A.normalPlot(r), wide = shape.edges[1] - shape.edges[0], lo = shape.edges[0], hi = shape.edges.at(-1)
    const line = sd > 0 && n >= 10 ? Array.from({ length: 61 }, (_, i) => { const x = lo + ((hi - lo) * i) / 60; return [x, ((n * wide) / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-((x - mean) ** 2) / (2 * sd * sd))] }) : null
    const ends = [plot.x[0], plot.x.at(-1)]
    return { shape, line, plot, view: { title: 'Against a normal distribution', x: plot.x, lines: [{ label: 'Errors', y: plot.y, tone: 'a', dots: true }, { label: 'Normal distribution', x: ends, y: ends.map((x) => plot.middle + plot.slope * x), tone: 'quiet' }], band: { low: plot.low, high: plot.high, tone: 'quiet' }, axes: { x: 'Expected, in\u00a0deviations', y: `Error${S.unitOf(f.target) ? `, ${S.unitOf(f.target)}` : ''}` } } }
  }, [r, n, mean, sd, f.target])
  return (
    <Chapter wide title="What is left over" say={S.errors(f.r, f)} note="An error is the truth less the answer: on the right of 0 the answer was too low.">
      <div className="mla-halves">
        <div>
          <p className="mla-h4">How often each size of error comes</p>
          <WithNumbers name="the errors" table={() => ({ head: ['From', 'To', 'Rows'], rows: shape.counts.map((c, i) => [num(shape.edges[i]), num(shape.edges[i + 1]), num(c)]) })}>
            <Histogram shape={shape} tone="a" line={line} mark={0} high={280} name={`Error${S.unitOf(f.target) ? `, ${S.unitOf(f.target)}` : ''}`} words={S.errors(f.r, f)} />
          </WithNumbers>
        </div>
        <div><View id="series" view={view} head high={300} /><p className="ml-small">{S.normal(plot)}</p></div>
      </div>
    </Chapter>
  )
}

export function AlongColumns({ f }) {
  const { data, at } = f, { r } = f.r, m = Math.min(f.columns.length, 60)
  const all = useMemo(() => Array.from({ length: m }, (_, j) => { const x = Float64Array.from(at.rows, (i) => data.X[i * data.d + j]), options = f.options[j]; return { j, x, options, a: A.errorsAlong(x, r, { kind: options ? 'class' : 'number', k: options?.length ?? 0 }) } }), [data, at, r, m, f.options])
  const first = useMemo(() => [...all].sort((a, b) => (a.a.chance ?? 1) - (b.a.chance ?? 1))[0]?.j ?? 0, [all]), [j, setJ] = useState(first), { x, a, options } = all[j] ?? all[0]
  const view = useMemo(() => {
    const on = some(x.length), order = [...a.parts].sort((p, q) => p.x - q.x), px = order.map((p) => p.x)
    return { title: 'Error along the column', x: px, lines: [{ label: 'Mean error', y: order.map((p) => p.mean), tone: 'main' }, { label: 'Error of a row', x: on.map((i) => x[i]), y: on.map((i) => r[i]), tone: 'a', dots: true }, { label: 'No error', x: [Math.min(...x), Math.max(...x)], y: [0, 0], tone: 'quiet', dash: true }], band: { low: order.map((p) => p.low), high: order.map((p) => p.high), tone: 'main' }, axes: { x: f.columns[j], y: `Error${S.unitOf(f.target) ? `, ${S.unitOf(f.target)}` : ''}` } }
  }, [x, r, a, j, f.columns, f.target])
  return (
    <Chapter title="Is there something left to learn?" say={S.along(a, f.columns[j], { target: f.target, classes: options }, m)} note="A good model leaves errors without a pattern: their mean stays near 0 everywhere. The band is where the mean can lie by chance."
      aside={m > 1 && <label className="mla-pick"><span>Along the column</span><Select showSearch optionFilterProp="label" aria-label="The column the errors are shown along" value={j} onChange={setJ} options={all.map((e) => ({ value: e.j, label: f.columns[e.j] }))} /></label>}>
      <View id="series" view={view} head high="auto" />
    </Chapter>
  )
}
