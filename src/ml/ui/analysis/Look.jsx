// A table before the training: how the answer is spread, what is worth knowing, every column as a picture, and what goes together.
//
//   <Look data={data} onColumn={(j, act) => …} />
//     data      as src/ml/data loads it: { X, y, n, d, columns, target, classes, missing? }. NaN in X is a missing value;
//               missing: [count for each column] are gaps that were filled before
//     onColumn  optional. Then the notes have buttons. act: 'drop' leaves the column out, 'scale' brings columns to one size
// It has headings from h3 on, stands without a box of its own, and keeps the width of its place.
import { useMemo, useState } from 'react'
import { Input, Select } from 'antd'
import { Info, OctagonAlert, Search, TriangleAlert } from 'lucide-react'
import { Button } from '../../../components/ui'
import { Mark } from '../../stage/marks.jsx'
import { num } from '../../stage/fmt.js'
import * as S from './say.js'
import { looked } from './looked.js'
import { Histogram, Mini, Say, WithNumbers, Working } from './parts.jsx'
import Triangle from './Triangle.jsx'
import { useSame, useWork } from './use.js'

const WEIGHT = { stop: [OctagonAlert, 'Important'], care: [TriangleAlert, 'Take care'], hint: [Info, 'Good to know'] }
const FIRST = 12

function Notes({ list, onColumn }) {
  if (!list.length) return <p className="mla-say">{S.noNotes}</p>
  return (
    <ul className="mla-notes">
      {list.map((n) => {
        const [Icon, word] = WEIGHT[n.weight], many = n.columns.length > 1
        return (
          <li key={n.id} data-weight={n.weight}>
            <Icon size={20} aria-hidden /><span className="sr-only">{word}: </span>
            <div><Say as="strong">{n.title}</Say><Say>{n.advice}</Say></div>
            {onColumn && n.act && <Button className="!min-h-[44px]" onClick={() => n.columns.forEach((j) => onColumn(j, n.act))}>{n.act === 'scale' ? 'Scale the columns' : many ? 'Leave them out' : 'Leave it out'}</Button>}
          </li>
        )
      })}
    </ul>
  )
}

/** The answer: how many rows of each class, or how the numbers are spread. */
function Answer({ L }) {
  const t = L.target
  if (t.kind !== 'class') return <WithNumbers name={S.bare(t.name)} table={() => spreadTable(t)}><Histogram shape={t.shape} high={220} name={t.name} words={S.spread(t)} /></WithNumbers>
  const all = Array.from(L.balance.counts, (n, i) => ({ n, i })), shown = all.length > 9 ? [...all].sort((a, b) => b.n - a.n).slice(0, 8) : all, most = L.balance.most || 1
  return (
    <div className="mla-classes">
      <dl>
        {shown.map(({ n, i }) => (
          <div key={i}>
            <dt><Mark i={i} />{S.shown(t.classes[i])}</dt>
            <dd><span className="mla-len"><i style={{ width: `${(n / most) * 100}%`, '--tone': `var(--ml-${'abcdefgh'[i % 8]})` }} /></span><strong>{n.toLocaleString('en-US')}</strong><em>{S.percent(n / L.n, 0)}</em></dd>
          </div>
        ))}
      </dl>
      {shown.length < all.length && <p className="ml-small">And {all.length - shown.length} more classes.</p>}
    </div>
  )
}
const spreadTable = (c) => ({ head: ['From', 'To', 'Rows'], rows: [...c.shape.counts].map((n, i) => [num(c.shape.edges[i], 4), num(c.shape.edges[i + 1], 4), n.toLocaleString('en-US')]) })

/** The columns of a small picture, split by the classes of the answer: [counts for each class] over the same places. */
function splitOf(c, { X, y, n, d, classes }) {
  const k = classes?.length ?? 0, class_ = c.kind === 'class', { edges } = c.shape ?? {}, m = class_ ? Math.min(40, c.counts.length) : edges.length - 1
  if (!y || k < 2 || k > 5 || !c.n) return null
  const out = Array.from({ length: k }, () => new Float64Array(m)), wide = class_ ? 1 : (edges[m] - edges[0]) / m || 1, step = Math.max(1, Math.floor(n / 20000))
  for (let i = 0; i < n; i += step) {
    const v = X[i * d + c.j], g = out[y[i]], b = class_ ? v : Math.min(m - 1, Math.floor((v - edges[0]) / wide))
    if (g && b >= 0 && b < m) g[b]++
  }
  return out
}
function Column({ c, link, top, data }) {
  const gaps = c.missing || c.filled, split = useMemo(() => splitOf(c, data), [c, data])
  return (
    <li className="mla-col">
      <h4 title={c.name}>{S.bare(c.name)}{S.unitOf(c.name) && <small> {S.unitOf(c.name)}</small>}</h4>
      <div className="mla-col-pic">{c.n ? <Mini shape={c.shape ?? { counts: [...c.counts].slice(0, 40) }} split={split} /> : null}</div>
      <p><Say as="span">{S.spread(c)}</Say>{gaps > 0 && <span className="mla-gap"><i><b style={{ width: `${Math.max(3, (gaps / (c.n + c.missing)) * 100)}%` }} /></i>{c.missing ? `${S.count(c.missing)} without a value` : `${S.count(c.filled, 'gap')} filled`}</span>}</p>
      {top && <p className="mla-link"><span className="mla-link-name">Link with the answer</span>{Number.isFinite(link) ? <><span className="mla-len"><i style={{ width: `${Math.abs(link) * 100}%` }} /></span><span className="ml-num">{Math.abs(link).toFixed(2)}</span></> : <span className="ml-small">never changes</span>}</p>}
    </li>
  )
}

function Columns({ L, data }) {
  const [text, setText] = useState(''), [sort, setSort] = useState('table'), [all, setAll] = useState(false)
  const link = useMemo(() => new Map(L.toTarget.map((t) => [t.j, t.value])), [L]), many = L.d > FIRST
  const found = useMemo(() => {
    const want = text.trim().toLowerCase(), list = L.columns.filter((c) => c.name.toLowerCase().includes(want)), by = (f) => [...list].sort((a, b) => f(b) - f(a) || a.j - b.j)
    return sort === 'link' ? by((c) => Math.abs(link.get(c.j)) || 0) : sort === 'gaps' ? by((c) => c.missing || c.filled) : list
  }, [L, text, sort, link])
  const shown = all ? found : found.slice(0, FIRST)
  return (
    <>
      {many && (
        <div className="mla-find">
          <Input allowClear prefix={<Search size={17} aria-hidden />} placeholder={`Search ${L.d.toLocaleString('en-US')} columns`} aria-label="Search the columns" value={text} onChange={(e) => setText(e.target.value)} />
          <Select aria-label="Order of the columns" value={sort} onChange={setSort} options={[{ value: 'table', label: 'As in the table' }, ...(L.toTarget.length ? [{ value: 'link', label: 'Most to do with the answer' }] : []), { value: 'gaps', label: 'Most gaps first' }]} />
        </div>
      )}
      <p className="mla-col-head" data-link={L.toTarget.length > 0 || undefined} aria-hidden><span>Name</span><span>How its values are spread{L.target?.kind === 'class' && L.balance.k <= 5 ? ', in the colours of the answer' : ''}</span><span />{L.toTarget.length > 0 && <span>Link with the answer</span>}</p>
      <ul className="mla-cols" data-link={L.toTarget.length > 0 || undefined}>{shown.map((c) => <Column key={c.j} c={c} data={data} link={link.get(c.j)} top={L.toTarget.length > 0} />)}</ul>
      {!found.length && <p className="ml-small">No column has “{text}” in its name.</p>}
      {found.length > FIRST && <Button className="mla-start !min-h-[44px]" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer columns' : `Show all ${found.length.toLocaleString('en-US')} columns`}</Button>}
    </>
  )
}

export default function Look({ data: given, onColumn = null }) {
  const data = useSame(given), w = useWork(() => looked(data), data), L = w.value
  const notes = useMemo(() => (L ? S.notes(L) : []), [L])
  if (w.state === 'failed') return <p className="mla-say" role="alert">This table could not be looked through: {w.error}</p>
  if (!L) return <div className="mla"><Working of={{ now: w.now }}>Looking through {S.count(data.n)}</Working></div>
  return (
    <div className="mla" data-part="look">
      <section className="mla-two">
        <div>
          <Say className="mla-big">{S.table(L)}</Say>
          {L.sampled && <p className="ml-small">{S.sample(L.sampled, L.n, { counted: true })}</p>}
        </div>
        {L.target && !L.target.constant && (
          <div>
            <h3 className="mla-h4">What is to be answered</h3>
            <Answer L={L} />
            <Say className="ml-small">{L.balance ? S.balance(L) : S.spread(L.target)}</Say>
          </div>
        )}
      </section>
      <section className="mla-row">
        <h3 className="text-h3">Worth knowing before you train</h3>
        <Notes list={notes} onColumn={onColumn} />
      </section>
      <section className="mla-row">
        <h3 className="text-h3">{L.d === 1 ? 'The column' : 'The columns'}</h3>
        {L.columns.some((c) => c.of) && <p className="ml-small">A column of categories stands here as yes or no for each category. This is how the model gets it.</p>}
        <Columns L={L} data={data} />
      </section>
      {L.d > 1 && L.bonds.shown.length > 1 && (
        <section className="mla-row mla-pair">
          <div className="mla-words">
            <h3 className="text-h3">What goes together</h3>
            <Say className="mla-say">{S.bonds(L)}</Say>
            {L.toTarget.length > 0 && <Say className="ml-small">{S.toAnswer(L)}</Say>}
          </div>
          <div><Triangle L={L} /></div>
        </section>
      )}
    </div>
  )
}
