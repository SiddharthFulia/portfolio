// What one takes along: the trained model as JSON, its answers as CSV, and the model on a second table.
import { useRef, useState } from 'react'
import { Download, FileUp } from 'lucide-react'
import { Button } from '../../../components/ui'
import { finished } from '../../../lib/finished'
import { saveBlob } from '../../../lib/saveFile'
import { num } from '../../stage/fmt.js'
import { many, plural } from './facts.js'
import Credit from '../parts/Credit'
import { Trouble } from './others'
import { creditOf } from '../../data/index.js'
import { cells, prepare, readTable, withColumns } from '../../data/import.js'

const PART = 20000, clean = (name) => String(name).replace(/\.(gz|zip)$/i, '').replace(/\.[a-z]{2,7}$/i, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 50) || 'table'

/** The answers for every row of a table that the recipe can use: { columns: [{ name, get(row) → text or number }], n }. */
export async function answersFor({ run, table, recipe, task, classes, onShare }) {
  const keep = { ...recipe, target: null, columns: recipe.columns.map((c) => (c.fill === null ? { ...c, fill: NaN } : c)) } // a row with a gap stays in its place, without an answer
  const { data: d } = prepare(table, keep), { X, n } = d, values = new Float64Array(n), proba = classes && task === 'classification' ? new Float32Array(n * classes.length) : null
  const good = new Uint8Array(n)
  for (let i = 0; i < n; i++) { good[i] = 1; for (let j = 0; j < d.d; j++) if (!Number.isFinite(X[i * d.d + j])) { good[i] = 0; X[i * d.d + j] = 0 } }
  let sure = !!proba
  for (let from = 0; from < n; from += PART) {
    const rows = Math.min(PART, n - from), got = await run.predict(X.slice(from * d.d, (from + rows) * d.d), rows, { proba: sure })
    values.set(got.values, from)
    if (got.proba && sure) proba.set(got.proba, from * classes.length); else sure = false
    onShare?.((from + rows) / n)
  }
  const say = (i) => (!good[i] ? '' : classes && task === 'classification' ? classes[values[i]] : task === 'regression' ? +values[i].toPrecision(8) : task === 'anomaly' ? (values[i] ? 'unusual' : 'usual') : values[i] < 0 ? '' : `group ${values[i] + 1}`)
  const columns = [{ name: `${recipe.target?.name && (task === 'classification' || task === 'regression') ? `${recipe.target.name} ` : ''}(model)`, get: say }]
  if (sure) classes.forEach((c, k) => columns.push({ name: `chance of ${c}`, get: (i) => (good[i] ? Number(proba[i * classes.length + k].toFixed(4)) : '') }))
  return { columns, n }
}

const fileOf = (table, { columns, n }) => withColumns(table, columns.map(({ name, get }) => ({ name, values: Array.from({ length: n }, (_, i) => get(i)) })))
/** Without `table` (a run of another day, a large file, a model out of a file) there are no answers to take along. */
export default function Take({ run, table, recipe, fields, classes, task, slug, title, name, set }) {
  const pick = useRef(null), [busy, setBusy] = useState(null), [second, setSecond] = useState(null), [trouble, setTrouble] = useState(null)
  const file = `${clean(name)}-${clean(title)}`
  const guard = (what, work) => async () => {
    setBusy(what); setTrouble(null)
    try { await work(); finished('model') } catch (e) { setTrouble({ title: what === 'second' ? 'This table does not fit the model' : 'That did not work', message: e.friendly || e.message ? e.message : 'Try it once more.' }) }
    setBusy(null)
  }
  const model = guard('model', async () => {
    const saved = { made: 'siddharthfulia.com/ml', v: 1, model: slug, title, way: run.result.way, params: run.result.params, seed: run.result.seed, scores: run.result.scores, name, ...(set ? { data: creditOf(set.id) } : {}), task, fields, recipe, state: await run.save() }
    saveBlob(new Blob([JSON.stringify(saved)], { type: 'application/json' }), `${file}.json`)
  })
  const answers = guard('answers', async () => saveBlob(await fileOf(table, await answersFor({ run, table, recipe, task, classes })), `${file}.csv`))
  const again = guard('again', async () => saveBlob(await fileOf(second.table, second), `${clean(second.name)}-${clean(title)}.csv`))
  const open = (f) => guard('second', async () => {
    const other = await readTable(f, { name: f.name }), got = await answersFor({ run, table: other, recipe, task, classes })
    setSecond({ name: f.name, table: other, ...got })
  })()

  return (
    <div className="mlst-take">
      <div>
        <h3 className="text-h3">Keep the model</h3>
        <p className="ml-small">One file with everything it has learned and how your columns become numbers. Drop it on this page on another day and it works again, or read it with your own code.</p>
        <Button icon={<Download size={17} />} loading={busy === 'model'} onClick={model} className="!min-h-[48px]">Download the model</Button>
      </div>
      {table && <div>
        <h3 className="text-h3">Keep its answers</h3>
        <p className="ml-small">Your table with one more column: what the model says for each of the {many(table.n)} rows{classes && task === 'classification' ? ', and how sure it is' : ''}.</p>
        <Button icon={<Download size={17} />} loading={busy === 'answers'} onClick={answers} className="!min-h-[48px]">Download the answers</Button>
      </div>}
      <div>
        <h3 className="text-h3">Give it a second table</h3>
        <p className="ml-small">New rows with the same columns{recipe.target ? `, with or without “${recipe.target.name}”` : ''}. The model fills in its answers.</p>
        <Button icon={<FileUp size={17} />} loading={busy === 'second'} onClick={() => pick.current.click()} className="!min-h-[48px]">Choose a second file</Button>
        <input ref={pick} type="file" hidden data-second accept=".csv,.tsv,.txt,.tab,.dat,.data,.json,.jsonl,.ndjson,.geojson,.xlsx,.xlsm,.parquet,.pq,.npy,.npz,.gz,.zip,text/*,application/json" onChange={(e) => { const [f] = e.target.files; e.target.value = ''; if (f) open(f) }} />
      </div>
      {set && <div className="mlst-wide"><Credit of={set} /></div>}
      {trouble && <div className="mlst-wide"><Trouble of={trouble} quiet /></div>}
      {second && (
        <div className="mlst-wide mlst-second">
          <header><h3 className="text-h3">{second.name}</h3><p className="ml-small">{plural(second.n, 'row')} answered</p>
            <Button variant="tonal" icon={<Download size={17} />} className="!min-h-[44px]" loading={busy === 'again'} onClick={again}>Download this table</Button></header>
          <div className="ml-well mlst-few" tabIndex={0} role="region" aria-label="The first rows with their answers">
            <table><thead><tr>{[...second.columns.slice(0, 4), ...second.table.columns.slice(0, 8)].map((c, j) => <th key={j} data-new={j < Math.min(4, second.columns.length) || undefined}>{c.name}</th>)}</tr></thead>
              <tbody>{cells(second.table, 0, 6).map((r, i) => <tr key={i}>{second.columns.slice(0, 4).map((c, j) => <td key={j} data-new><b>{typeof c.get(i) === 'number' ? num(c.get(i), 5) : c.get(i) || '–'}</b></td>)}{r.slice(0, 8).map((v, j) => <td key={`c${j}`}>{Number.isFinite(Number(v)) && v !== '' ? num(Number(v), 5) : v}</td>)}</tr>)}</tbody></table>
          </div>
        </div>
      )}
    </div>
  )
}
