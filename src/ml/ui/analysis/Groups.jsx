// A model that finds groups: how well each one hangs together, what sets it apart, how many there are, and whether they match known classes.
import { useMemo, useRef, useState } from 'react'
import { Select } from 'antd'
import * as A from '../../core/analysis.js'
import { startRun } from '../../core/client.js'
import { standardise, takeRows } from '../../core/data.js'
import { Button } from '../../../components/ui'
import { num } from '../../stage/fmt.js'
import { Mark } from '../../stage/marks.jsx'
import View from '../../stage/View.jsx'
import * as S from './say.js'
import { Chapter, Say, WithNumbers, Working } from './parts.jsx'
import { useWidth, useWork } from './use.js'

const tone = (i) => 'abcdefgh'[i % 8]
/** The rows of the run as the model measured them: brought to one scale when it did that. */
export function asMeasured(f) {
  const { data, at, result } = f, X = at.rows && at.n < data.n ? takeRows(data.X, data.d, at.rows) : data.X
  return result.params?.scale ? standardise(X, at.n, data.d).X : X
}

/** Every row as a thin line, longest first, group under group: a full shape is a group that hangs together, a tail to the left rows in the wrong place. */
function Leaves({ s }) {
  const [box, w] = useWidth(), left = Math.min(110, w * 0.26), gap = 10, count = s.groups.reduce((a, g) => a + g.values.length, 0), high = Math.max(200, Math.min(440, 46 * s.groups.length + 60)), room = high - 30 - gap * (s.groups.length - 1)
  const lo = Math.min(0, Math.floor(Math.min(...s.groups.flatMap((g) => [g.values.at(-1) ?? 0])) * 5) / 5), X = (v) => left + ((v - lo) / (1 - lo)) * (w - left - 8)
  let y = 4
  return (
    <div ref={box}>{w > 0 && (
      <svg width={w} height={high} role="img" aria-label={S.silhouette(s)}>
        {[lo, 0, 0.25, 0.5, 0.75, 1].filter((v, i, a) => a.indexOf(v) === i).map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={0} y2={high - 24} className="mla-hair" /><text x={X(v)} y={high - 6} textAnchor={v === 1 ? 'end' : 'middle'}>{num(v)}</text></g>)}
        {s.groups.map((g) => {
          const h = Math.max(4, (g.values.length / count) * room), top = y, step = h / Math.max(1, g.values.length)
          y += h + gap
          let path = `M${X(0)} ${top}`
          g.values.forEach((v, i) => { path += `L${X(v).toFixed(1)} ${(top + i * step).toFixed(1)}L${X(v).toFixed(1)} ${(top + (i + 1) * step).toFixed(1)}` })
          return <g key={g.id}><path d={`${path}L${X(0)} ${top + h}Z`} style={{ fill: `var(--ml-${tone(g.id)})` }} /><text className="mla-leaf" x={0} y={top + h / 2 + 4}>{w < 420 ? g.id + 1 : S.group(g.id)}</text></g>
        })}
        <line x1={X(s.mean)} x2={X(s.mean)} y1={0} y2={high - 24} className="mla-mark" strokeDasharray="5 4" />
      </svg>
    )}</div>
  )
}
export function Apart({ f }) {
  const w = useWork(() => A.silhouetteOf(asMeasured(f), f.at.n, f.data.d, f.at.p), f), s = w.value
  return (
    <Chapter title="How well each group hangs together" say={s ? S.silhouette(s) : 'Every row is compared with its own group and with the nearest other one.'} note={`A line to the right: the row is much nearer to its own group. To the left of 0: it would fit better in another one.${s?.sampled ? ` ${S.sample(s.rows, s.n)}` : ''}`}>
      {!s ? <Working of={w} onStop={w.stop}>Measuring the distances</Working> : s.groups.length > 1 ? (
        <WithNumbers name="the groups" table={() => ({ head: ['Group', 'Rows', 'Mean', 'Nearer to another'], rows: s.groups.map((g) => [S.group(g.id), num(g.n), num(g.mean, 2), S.percent(g.below, 0)]) })}>
          <Leaves s={s} />
          <p className="ml-small">The dashed line is the mean of all rows, {num(s.mean, 2)}.</p>
        </WithNumbers>
      ) : null}
    </Chapter>
  )
}

/** The mean of each column in each group, in deviations from the mean of all rows. */
export function Traits({ f }) {
  const m = useMemo(() => { const { data, at } = f; return A.groupMeans(at.rows && at.n < data.n ? takeRows(data.X, data.d, at.rows) : data.X, at.n, data.d, at.p) }, [f])
  const d = f.data.d, cols = useMemo(() => Array.from({ length: d }, (_, j) => j).sort((a, b) => { const r = (j) => { let lo = Infinity, hi = -Infinity; for (let g = 0; g < m.ids.length; g++) { const v = m.values[g * d + j]; lo = Math.min(lo, v); hi = Math.max(hi, v) } return hi - lo }; return r(b) - r(a) }).slice(0, 12), [m, d])
  if (m.ids.length < 2 || d < 2) return null
  const groups = m.ids.slice(0, 12)
  return (
    <Chapter title="What sets the groups apart" say={groups.slice(0, 3).map((_, g) => S.groupTraits(m, f, undefined, g)).join(' ')} note={`The numbers say how far a group is from the mean of all rows: 1 is high, −1 is low, 0 is average.${d > cols.length ? ` The ${cols.length} columns that differ most, out of ${num(d)}.` : ''}`}>
      <div className="mla-cross mla-traits" tabIndex={0} role="region" aria-label="Means of the groups">
        <table style={{ '--k': groups.length }}>
          <caption className="sr-only">Rows are columns of the table, columns are the groups</caption>
          <thead><tr><td />{groups.map((g) => <th key={g} scope="col"><Mark i={g} /><span>{groups.length > 6 ? g + 1 : S.group(g)}</span></th>)}</tr></thead>
          <tbody>{cols.map((j) => <tr key={j}><th scope="row" title={f.columns[j]}><span>{S.bare(f.columns[j])}</span></th>{groups.map((g, i) => { const v = m.values[i * d + j]; return <td key={g} style={{ background: `color-mix(in oklab, var(--ml-${v < 0 ? 'cool' : 'warm'}) ${Math.round(Math.min(1, Math.abs(v) / 2) ** 0.9 * 90)}%, var(--mla-none))` }}>{num(Math.round(v * 100) / 100, 2)}</td> })}</tr>)}</tbody>
        </table>
      </div>
    </Chapter>
  )
}

/** The groups against classes that are known but were not shown to the model. */
export function Known({ f }) {
  const { data, at, truth } = f, c = useMemo(() => {
    const k = truth.length, ids = f.groups.groups.map((g) => g.id), at_ = new Map(ids.map((g, i) => [g, i])), counts = Array.from({ length: k }, () => new Float64Array(ids.length + 1)), sum = new Float64Array(k)
    for (let i = 0; i < at.n; i++) { const r = data.y[at.rows ? at.rows[i] : i]; if (!counts[r]) continue; counts[r][at_.get(at.p[i]) ?? ids.length]++; sum[r]++ }
    return { ids, counts, sum, none: counts.some((r) => r[ids.length]) }
  }, [f, data, at, truth])
  const rand = f.scores.find((s) => s.id === 'rand')
  return (
    <Chapter title="Against the classes you know" say={S.knownClasses(c, truth, rand?.value)} note="The model never saw these classes.">
      <div className="mla-cross" tabIndex={0} role="region" aria-label="Groups and known classes">
        <table style={{ '--k': c.ids.length }}>
          <caption className="sr-only">Rows are the known classes, columns the groups of the model</caption>
          <thead><tr><td />{c.ids.map((g) => <th key={g} scope="col"><Mark i={g} /><span>{c.ids.length > 6 ? g + 1 : S.group(g)}</span></th>)}{c.none && <th scope="col"><span>None</span></th>}</tr></thead>
          <tbody>{truth.map((t, r) => c.sum[r] > 0 && <tr key={r}><th scope="row"><span>{t}</span></th>{Array.from(c.counts[r].slice(0, c.ids.length + (c.none ? 1 : 0)), (v, j) => <td key={j} data-plain data-none={!v || undefined} style={{ '--share': `${v ? 10 + Math.round((v / c.sum[r]) * 62) : 0}%` }}>{num(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </Chapter>
  )
}

const COUNT = ['k', 'groups', 'clusters', 'components']
/** The setting that says how many groups there are, or null. */
export const groupSetting = (f) => f.model?.params?.find((p) => COUNT.includes(p.id) && p.kind === 'whole') ?? null
export function HowMany({ f, run }) {
  const live = useRef(null), setting = groupSetting(f), { data, result } = f, { slug, way, seed, params } = run.job, now = result.params?.[setting.id] ?? params?.[setting.id], [by, setBy] = useState('within')
  const Z = useMemo(() => asMeasured(f), [f])
  const w = useWork(async function* go() {
    const ks = Array.from({ length: Math.min(10, setting.max, data.n - 1) }, (_, i) => i + 1).filter((k) => k >= setting.min), out = []
    for (const k of ks) {
      const r = live.current = startRun(slug, { data, params: { ...params, [setting.id]: k }, way, seed, look: false }, {})
      try { const got = await r.result, p = got?.seen?.predictions; if (p) out.push({ k, within: A.withinGroups(Z, p.length, data.d, p), sil: got.scores.train.silhouette ?? NaN }) } catch { /* this number of groups does not work with these rows */ } finally { r.drop() }
      yield { done: k - ks[0] + 1, of: ks.length, points: [...out] }
    }
    return { points: out }
  }, result, { auto: false })
  const pts = w.value?.points ?? w.now?.points ?? [], busy = w.state === 'working', sil = by === 'sil', good = sil ? pts.filter((p) => Number.isFinite(p.sil)) : pts
  const view = useMemo(() => (good.length > 1 ? { title: sil ? 'Silhouette' : 'Distance left inside the groups', x: good.map((p) => p.k), whole: true, lines: [{ label: sil ? 'Silhouette' : 'Distance left', y: good.map((p) => (sil ? p.sil : p.within)), tone: 'main' }], at: now, axes: { x: 'Groups', y: sil ? 'Silhouette' : 'Sum of squared distances' } } : null), [w.value, w.now, sil, now]) // eslint-disable-line react-hooks/exhaustive-deps
  const ks = pts.map((p) => p.k), sils = pts.map((p) => p.sil)
  return (
    <Chapter title="How many groups are there?" say={w.value ? S.elbow(ks, A.elbowOf(ks, pts.map((p) => p.within)), sils.some(Number.isFinite) ? sils : null) : 'The same model looks for 1 group, 2 groups and so on up to 10. Where the distances stop falling quickly, more groups bring little.'}
      aside={<>{!busy && <Button className="mla-start !min-h-[44px]" onClick={w.start}>{w.value ? 'Run it again' : 'Find out'}</Button>}{view && <label className="mla-pick"><span>Show</span><Select aria-label="What the curve shows" value={by} onChange={setBy} options={[{ value: 'within', label: 'Distance left inside the groups' }, { value: 'sil', label: 'Silhouette' }]} /></label>}</>}>
      {busy && <Working of={w} onStop={() => { live.current?.stop(); w.stop() }}>{w.now?.of ? `Looking for ${w.now.done} of ${w.now.of}` : 'Looking for one group'}</Working>}
      {view && <View id="series" view={view} head high="auto" />}
    </Chapter>
  )
}
/** How large the groups are. */
export const Sizes = ({ f }) => {
  const g = f.groups.groups, top = Math.max(...g.map((e) => e.n), 1)
  return <div className="mla-classes"><dl>{g.slice(0, 12).map((e) => <div key={e.id}><dt><Mark i={e.id} />{S.group(e.id)}</dt><dd><span className="mla-len"><i style={{ width: `${(e.n / top) * 100}%`, '--tone': `var(--ml-${tone(e.id)})` }} /></span><strong>{num(e.n)}</strong><em>{S.percent(e.n / f.groups.n, 0)}</em></dd></div>)}</dl><Say className="ml-small">{S.sizes(f.groups)}</Say></div>
}
