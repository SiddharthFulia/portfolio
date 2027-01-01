// Rows from a seed, as many as somebody likes: 100 MB, 1 GB or 4 GB of them. They are made while
// the model learns, piece by piece, so nothing is loaded and nothing that large is ever held.
//
//   <MakeLarge onStart={({ id, bytes, seed, rows, title, task }) => …} busy />      `large` of t.start() takes it as it is
import { useId, useState } from 'react'
import { Dices } from 'lucide-react'
import { Button } from '../../../components/ui'
import { setOf } from '../../data/index.js'
import { many, size } from './fmt.js'
import './flow.css'

const MB = 1048576, SIZES = [100 * MB, 1024 * MB, 4096 * MB]
const IDS = ['line-large', 'mixture-large', 'moons-large', 'blobs-large']
const MOST = 1e8 // rows, the same as LARGE in src/ml/data/pieces.js: after that the chance would repeat

/** The size that is really reached: two columns end at 100 million rows before they fill 4 GB. */
export function madeSize(id, bytes) {
  const row = 8 * (setOf(id).columns + 1), n = Math.min(MOST, Math.round(bytes / row))
  return { rows: n, bytes: n * row }
}

function Choice({ name, value, list, onChange }) {
  const id = useId()
  return (
    <fieldset className="mlf-choice">
      <legend>{name}</legend>
      <div>{list.map((o) => (
        <label key={o.value} data-on={o.value === value || undefined}>
          <input type="radio" className="sr-only" name={id} checked={o.value === value} onChange={() => onChange(o.value)} />
          <b className={o.num ? 'ml-num' : undefined}>{o.label}</b><span className="ml-small">{o.more}</span>
        </label>
      ))}</div>
    </fieldset>
  )
}

export default function MakeLarge({ onStart, busy = false }) {
  const [id, setId] = useState(IDS[0]), [bytes, setBytes] = useState(SIZES[1]), [seed, setSeed] = useState(1)
  const set = setOf(id), made = madeSize(id, bytes)
  return (
    <div className="mlf-make">
      <Choice name="What the rows are like" value={id} onChange={setId} list={IDS.map((v) => { const s = setOf(v); return { value: v, label: s.title.replace(', large', ''), more: `${s.columns} columns${s.classes ? `, ${s.classes} groups` : ', one number to predict'}` } })} />
      <Choice name="How many" value={bytes} onChange={setBytes} list={SIZES.map((v) => { const m = madeSize(id, v); return { value: v, label: size(m.bytes), more: `${many(m.rows)} rows`, num: true } })} />
      <div className="mlf-make-foot">
        <p className="ml-small">These rows are made piece by piece while the model learns, so nothing has to be loaded. The same seed always makes the same rows.</p>
        <div className="mlf-acts">
          <Button variant="secondary" aria-label={`Other chance, now seed ${seed}`} icon={<Dices size={18} aria-hidden="true" />} onClick={() => setSeed(1 + Math.floor(Math.random() * 99998))}>Seed <span className="ml-num">{seed}</span></Button>
          <Button variant="primary" loading={busy} onClick={() => onStart?.({ id, bytes, seed, rows: made.rows, title: set.title, task: set.task })}>Use these {many(made.rows)} rows</Button>
        </div>
      </div>
    </div>
  )
}
