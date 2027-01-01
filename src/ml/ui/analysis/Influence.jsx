// What a trained model looks at: each column shuffled in turn, and what the answer does when one column is moved. Both ask the model itself.
import { useMemo, useState } from 'react'
import * as A from '../../core/analysis.js'
import { takeRows } from '../../core/data.js'
import { Button } from '../../../components/ui'
import { num } from '../../stage/fmt.js'
import View from '../../stage/View.jsx'
import * as S from './say.js'
import { Chapter, Say, WithNumbers, Working } from './parts.jsx'
import { useWork } from './use.js'

const ROWS = 800, COLUMNS = 30
const pearsonAbs = (x, p) => { const { r } = A.pearson(x, p); return Number.isFinite(r) ? Math.abs(r) : 0 }

/** The rows the questions are asked about, and the columns that are shuffled. */
export function ground(f) {
  const { data, at } = f, step = Math.max(1, at.n / ROWS), on = Array.from({ length: Math.min(at.n, ROWS) }, (_, i) => Math.floor(i * step)), rows = Int32Array.from(on, (i) => at.rows[i]), X = Float64Array.from(takeRows(data.X, data.d, rows)), n = rows.length, d = data.d
  const columns = d <= (data.picture ? 100 : COLUMNS) ? null : Array.from({ length: d }, (_, j) => [j, pearsonAbs(Float64Array.from({ length: n }, (__, i) => X[i * d + j]), on.map((i) => at.p[i]))]).sort((a, b) => b[1] - a[1]).slice(0, COLUMNS).map((e) => e[0])
  return { X, n, d, y: Float64Array.from(on, (i) => at.y[i]), columns }
}

/** What the model loses with each column shuffled, as a walk for drive(). G: ground(f) */
export const shuffled = (f, run, G) => A.importanceOf({ ...G, ask: async (X, n) => (await run.predict(X, n)).values, repeats: G.n * G.d > 40000 ? 3 : 5, seed: f.result.seed ?? 1,
  score: (p) => { let s = 0; for (let i = 0; i < G.n; i++) s += f.k ? +(p[i] === G.y[i]) : -Math.abs(p[i] - G.y[i]); return s / G.n } })
/** Columns that go together so closely that one can stand in for the other. */
export function twinsOf(m, G) {
  if (!m || m.columns.length < 2) return []
  const top = m.columns.slice(0, 6).map((c) => c.j), col = (j) => Float64Array.from({ length: G.n }, (_, i) => G.X[i * G.d + j]), out = []
  for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) { const v = pearsonAbs(col(top[a]), col(top[b])); if (v >= 0.9) out.push({ a: top[a], b: top[b], v }) }
  return out.sort((a, b) => b.v - a.v)
}
/** [height, width] when the columns are the places of a picture. */
export const photoOf = (f, G) => (f.data.picture && f.data.picture[0] * f.data.picture[1] === G.d && !G.columns ? f.data.picture : null)
/** How much is lost, in few words. */
export const lost = (f) => (v) => (f.k ? S.points(Math.max(0, v)).replace('points', 'pts').replace('point', 'pt').replace('less than', 'under') : S.value(Math.max(0, v), f.target))

export default function Influence({ f, run }) {
  const G = useMemo(() => ground(f), [f]), kind = f.k ? 'class' : 'number', [pick, setPick] = useState(null)
  const w = useWork(() => shuffled(f, run, G), G), m = w.value, twins = useMemo(() => twinsOf(m, G), [m, G])
  const list = m?.columns ?? w.now?.now ?? [], top = Math.max(...list.map((c) => c.mean + c.sd), 1e-12), at = pick ?? m?.columns[0]?.j ?? null, unit = lost(f)
  const title = f.columns.length > 1 ? 'What it looks at' : 'What it makes of the column'
  if (w.state === 'failed') return <Chapter title={title} say="The model could not be asked again, so this part stays empty." aside={<Button className="mla-start !min-h-[44px]" onClick={w.start}>Try again</Button>} />
  const many = f.columns.length > 1, photo = photoOf(f, G)
  const asking = !m && (w.state === 'working' ? <Working of={w} onStop={w.stop}>{w.now?.of ? `Asking the model, ${w.now.done} of ${w.now.of}` : 'Asking the model'}</Working> : w.state === 'idle' && <Button className="mla-start !min-h-[44px]" onClick={w.start}>Work it out</Button>)
  if (photo) return (
    <Chapter title="Where it looks" say={m ? S.pixels(m, photo) : 'One place of the picture after the other is shuffled, so that it says nothing any more. What the model loses shows how much it leans on it.'} note="The stronger a place is lit, the more right answers are lost when it is shuffled.">
      {asking}<Heat list={list} size={photo} words={m ? S.pixels(m, photo) : 'The picture is being worked out.'} />
    </Chapter>
  )
  return (
    <Chapter wide={many} title={title} say={m && f.columns.length > 1 ? S.importance(m, f, kind, twins) : m ? 'The model has one column to go by. This is what it makes of it.' : 'One column after the other is shuffled, so that it says nothing any more. What the model loses shows how much it leans on it.'}
      note={m && f.columns.length > 1 ? `Each bar is what the model loses with that column shuffled, ${f.k ? 'in points of accuracy' : 'as a greater mean error'}. Press a column to see what it does.${G.columns ? ` The ${COLUMNS} columns that go most with its answers, out of ${num(G.d)}.` : ''}` : null}>
      {asking}
      {list.length > 0 && <div className={many ? 'mla-halves' : undefined}>
      {many && <div>
        <WithNumbers name="what the model looks at" table={() => ({ head: ['Column', 'Loses', 'More or less'], rows: list.map((c) => [f.columns[c.j], unit(c.mean), unit(c.sd)]) })}>
          <ul className="mla-lean" aria-label="The columns, the most important first">
            {list.slice(0, 10).map((c) => (
              <li key={c.j}><Button variant="bare" aria-pressed={at === c.j} disabled={!m} onClick={() => setPick(c.j)}>
                <span title={f.columns[c.j]}>{S.bare(f.columns[c.j])}</span>
                <span className="mla-len"><i style={{ width: `${Math.max(0, c.mean / top) * 100}%` }} />{c.sd / top > 0.025 && c.mean > 0 && <em style={{ left: `${Math.max(0, (c.mean - c.sd) / top) * 100}%`, width: `${((Math.min(c.mean, c.sd) + c.sd) / top) * 100}%` }} />}</span>
                <span className="ml-num">{unit(c.mean)}</span>
              </Button></li>
            ))}
          </ul>
        </WithNumbers>
      </div>}
      <div>{m && at !== null && <Moved key={at} f={f} run={run} G={G} j={at} />}</div>
      </div>}
    </Chapter>
  )
}

/** What each place of a picture is worth to the model. */
function Heat({ list, size: [h, w], words }) {
  const top = Math.max(...list.map((c) => c.mean), 1e-12), of = new Map(list.map((c) => [c.j, c.mean]))
  return <svg className="mla-heat" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={words}>{Array.from({ length: h * w }, (_, j) => <rect key={j} x={(j % w) + 0.04} y={Math.floor(j / w) + 0.04} width={0.92} height={0.92} rx={0.12} style={{ fill: `color-mix(in oklab, rgb(var(--accent-c)) ${Math.round(Math.max(0, (of.get(j) ?? 0) / top) ** 0.8 * 100)}%, var(--mla-none))` }}>{of.has(j) && <title>{`Row ${Math.floor(j / w) + 1}, column ${(j % w) + 1}: ${S.points(Math.max(0, of.get(j)))}`}</title>}</rect>)}</svg>
}

/** One column is moved for all rows while everything else stays: what the model answers on the whole. */
function Moved({ f, run, G, j }) {
  const sure = !!f.at.P && f.k > 0, { k } = f, options = f.options[j], name = f.columns[j], outs = k || 1, about = k === 2 ? f.focus : 0
  const w = useWork(() => A.dependenceOf({ X: G.X, n: G.n, d: G.d, column: j, outs, single: about, steps: 24, values: options ? Float64Array.from(options, (_, i) => i) : null, ask: async (X, n) => {
    const a = await run.predict(X, n, { proba: sure })
    if (!k) return a.values
    if (a.proba) return a.proba
    const one = new Float64Array(n * k); for (let i = 0; i < n; i++) one[i * k + a.values[i]] = 1
    return one
  } }), G)
  const dep = w.value
  const { view, out } = useMemo(() => {
    if (!dep) return {}
    const reach = dep.means.map((v) => Math.max(...v) - Math.min(...v)), order = reach.map((_, c) => c).sort((a, b) => reach[b] - reach[a]), out = k === 2 ? f.focus : order[0], shown = !k ? [0] : k === 2 ? [f.focus] : order.slice(0, 5).sort((a, b) => a - b), x = Array.from(dep.at)
    const singles = !k || k === 2 ? dep.singles.filter((_, i) => i % 2 === 0).map((s, i) => ({ label: `Row ${i + 1}`, y: Array.from(s), tone: 'quiet', mute: true })) : []
    const lo = x[0], hi = x.at(-1), rug = Array.from({ length: G.n }, (_, i) => G.X[i * G.d + j]).filter((v) => v >= lo && v <= hi).slice(0, 400)
    return { out, view: { title: k ? (sure ? 'Probability' : 'Share of the answers') : 'Answer', x, lines: [...shown.map((c) => ({ label: k ? f.classes[c] : 'Mean of all rows', y: Array.from(dep.means[c]), tone: k ? 'abcdefgh'[c % 8] : 'main', wide: 2.75 })), ...singles], rug, ...(k ? { range: [0, 1.02] } : {}), axes: { x: name, y: k ? (sure ? 'Probability' : 'Share') : f.target } } }
  }, [dep, k, sure, f, name, G, j])
  const only = view?.lines.filter((l) => l.tone !== 'quiet') ?? []
  return (
    <div className="mla-moved">
      <h4 className="mla-h4">When only <b className="mla-name">{S.bare(name)}</b> changes</h4>
      {!dep && <Working of={w} onStop={w.state === 'working' ? w.stop : null}>{w.state === 'failed' ? 'The model could not be asked.' : 'Moving the column'}</Working>}
      {dep && (
        <>
          <Say className="ml-small" as="p">{S.dependence(dep, name, { target: f.target, options, share: k > 0 && !sure }, k ? f.classes[out] : null, out)}</Say>
          {options ? <Choices dep={dep} f={f} options={options} out={out} /> : dep.at.length > 1 && <><View id="series" view={view} high={260} />
            {only.length > 1 && <ul className="mla-key">{only.map((l) => <li key={l.label}><i style={{ '--tone': `var(--ml-${l.tone})` }} />{l.label}</li>)}</ul>}
            <p className="ml-small">{view.lines.length > only.length ? 'The strong line is the mean, each thin one a single row. ' : ''}The ticks at the bottom are rows: where there are few, the model is guessing.</p></>}
        </>
      )}
    </div>
  )
}
const Choices = ({ dep, f, options, out }) => { const v = dep.means[out], top = f.k ? 1 : Math.max(...Array.from(v, Math.abs), 1e-12); return <dl className="mla-versus">{options.map((o, i) => <div key={o}><dt>{o}</dt><dd><span className="mla-len"><i style={{ width: `${(Math.abs(v[i]) / top) * 100}%`, '--tone': 'rgb(var(--accent-c))' }} /></span><strong>{f.k ? S.percent(v[i], 0) : S.value(v[i], f.target)}</strong></dd></div>)}</dl> }
