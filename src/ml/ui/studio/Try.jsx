// The trained model at work: a form made from the columns. It starts with a real row, and the answer changes while a value moves.
import { useEffect, useMemo, useRef, useState } from 'react'
import { InputNumber, Select } from 'antd'
import { Shuffle } from 'lucide-react'
import { Button, Slider } from '../../../components/ui'
import { dateIn, dateText } from '../../data/cells.js'
import { Mark } from '../../stage/marks.jsx'
import { num } from '../../stage/fmt.js'
import Along, { useAlong } from './Along'
import { many, valuesOf } from './facts.js'
import { cells, rowOf } from '../../data/import.js'

const FIRST = 8

/** As many places behind the point as the column has, and no more than its range needs. */
const placesOf = (c, list) => {
  if (c.whole || !(c.max > c.min)) return 0
  let most = 0
  for (let i = 0; i < Math.min(list.length, 400); i++) { const t = String(list[i]), at = t.indexOf('.'); if (at >= 0 && !t.includes('e')) most = Math.max(most, t.length - at - 1) }
  return Math.min(most || 12, Math.max(0, 3 - Math.floor(Math.log10(c.max - c.min))), 12)
}
const round = (v, places) => (Number.isFinite(v) ? Number(v.toFixed(places)) : null)
function Field({ column: c, value, along, onChange }) {
  const label = <span className="ml-param-name">{c.name}</span>
  if (c.kind === 'class') return <label className="ml-param mlst-field">{label}<Select showSearch={c.classes.length > 8} size="large" aria-label={c.name} value={value ?? undefined} placeholder="Choose" onChange={onChange} options={c.classes.map((v) => ({ value: v, label: v }))} /></label>
  const v = value === null || value === undefined ? NaN : Number(value), step = 10 ** -c.places
  return (
    <div className="ml-param mlst-field">{label}
      {c.kind === 'date' ? <output>{Number.isFinite(v) ? dateText(v) : '–'}</output> : <InputNumber className="mlst-number" value={round(v, c.places)} step={step} onChange={(x) => x !== null && onChange(x)} aria-label={`${c.name}, as a number`} controls={false} />}
      <Along of={along} at={(v - c.min) / (c.max - c.min || 1)} />
      <Slider min={c.min} max={c.max} step={c.whole ? 1 : (c.max - c.min) / 1000 || 1} value={Number.isFinite(v) ? Math.min(c.max, Math.max(c.min, v)) : c.min} onChange={(x) => onChange(round(x, c.places))} tooltip={{ open: false }} aria-label={c.name} />
    </div>
  )
}

export default function Try({ run, table, recipe, data, result, task }) {
  const columns = useMemo(() => recipe.columns.map((r) => {
    const c = table.columns.find((x) => x.name === r.name) ?? r, out = { ...c, kind: r.kind, classes: r.classes }
    if (r.kind !== 'class') { const list = valuesOf(table, c); let low = Infinity, high = -Infinity, whole = true; for (const v of list) { if (v < low) low = v; if (v > high) high = v; if (whole && !Number.isInteger(v)) whole = false } Object.assign(out, { min: low, max: high, whole }); out.places = placesOf(out, list) }
    return out
  }), [recipe, table])
  const [row, setRow] = useState(null), [values, setValues] = useState({}), [answer, setAnswer] = useState(null), [all, setAll] = useState(false), [touched, setTouched] = useState(false), turn = useRef(0)
  const held = result.rows?.test, whole = data.n === table.n

  const load = (i) => {
    const [texts] = cells(table, i, i + 1), next = {}
    for (const c of columns) { const t = texts[table.columns.findIndex((x) => x.at === c.at)] ?? ''; next[c.name] = c.kind === 'class' ? t : c.kind === 'date' ? dateIn(t) : exact(table, c, i) }
    setRow({ i, truth: recipe.target ? texts[table.columns.findIndex((x) => x.name === recipe.target.name)] : null }); setValues(next); setTouched(false)
  }
  const other = () => { const from = whole && held?.length ? held : null, k = Math.floor(Math.random() * (from?.length ?? table.n)); load(from ? from[k] : k) }
  useEffect(() => { load(whole && held?.length ? held[0] : 0) }, [result]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!row) return
    const mine = ++turn.current, { x, missing } = rowOf(recipe, values)
    if (!x) { setAnswer({ missing }); return }
    run.predict(x, 1, { proba: true }).then(({ values: v, proba }) => { if (mine === turn.current) setAnswer({ value: v[0], proba: proba && [...proba] }) }, () => { if (mine === turn.current) setAnswer(null) })
  }, [values, recipe, run, row])

  const some = useMemo(() => (all ? columns : columns.slice(0, FIRST)), [all, columns]), along = useAlong({ run, recipe, columns: some, values, task, classes: data.classes, on: !!row })
  const names = data.classes, sorted = answer?.proba && names ? answer.proba.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p).slice(0, 6) : null
  const truth = row?.truth && Number.isFinite(Number(row.truth)) ? num(Number(row.truth), 5) : row?.truth, typical = result.scores.test?.mae ?? result.scores.train?.mae
  const said = !answer || answer.missing ? '–' : task === 'regression' ? num(answer.value, 4) : task === 'classification' ? names?.[answer.value] : task === 'anomaly' ? (answer.value ? 'Unusual' : 'Usual') : answer.value < 0 ? 'No group' : `Group ${answer.value + 1}`
  return (
    <div className="mlst-try-it">
      <div className="mlst-form" data-few={columns.length < 3 || undefined}>
        {some.map((c) => <Field key={c.name} column={c} value={values[c.name]} along={along?.[c.name]} onChange={(v) => { setValues((o) => ({ ...o, [c.name]: v })); setTouched(true) }} />)}
        {columns.length > FIRST && <Button className="!min-h-[44px]" onClick={() => setAll(!all)}>{all ? 'Show fewer values' : `Show all ${many(columns.length)} values`}</Button>}
      </div>
      <div className="ml-panel mlst-answer">
        <p className="ml-small">{task === 'regression' || task === 'classification' ? <>The model says for <b>{recipe.target.name}</b></> : 'The model says'}</p>
        <p className="mlst-said" aria-live="polite">{task === 'classification' && answer?.value >= 0 && <Mark i={answer.value} size={22} />}{said}</p>
        {answer?.missing && <p className="ml-small">It needs a value for {answer.missing.slice(0, 3).join(', ')}.</p>}
        {sorted && <ul className="mlst-proba" aria-label="How sure it is">{sorted.map(({ p, i }) => <li key={i}><span>{names[i]}</span><i style={{ '--p': p, background: `var(--ml-${'abcdefgh'[i % 8]})` }} /><b className="ml-num">{(p * 100).toFixed(p > 0.995 || p < 0.005 ? 1 : 0)} %</b></li>)}</ul>}
        {task === 'regression' && Number.isFinite(typical) && <p className="ml-small">On rows it had not seen it was wrong by <b className="ml-num">{num(typical)}</b> on average.</p>}
        {row && <p className="ml-small">{touched ? 'Your own values now.' : <>These are the values of row <span className="ml-num">{many(row.i + 1)}</span>{whole && held?.length ? ', which it has not learned from' : ''}.{truth ? <> In the table it says <b>{truth}</b>.</> : ''}</>}</p>}
        <Button icon={<Shuffle size={16} />} className="!min-h-[44px]" onClick={other}>Take another row</Button>
      </div>
    </div>
  )
}
const exact = (table, c, i) => { const v = table.values[i * (table.slots ?? table.columns.length) + (c.slot ?? c.at)]; return Number.isFinite(v) ? v : null }
