// The heart of the studio: the plan as one sentence. Each part that can be changed is a button in the sentence and unfolds below it.
import { Button } from '../../../components/ui'
import { many, plural } from './facts.js'

export const PLACES = { browser: 'this browser', server: 'the server', gpu: 'the graphics card' }
const ENDING = /(\.(csv|tsv|tab|txt|dat|data|json|jsonl|ndjson|geojson|xlsx|xlsm|parquet|pq|npy|npz))?(\.(gz|zip))?$/i
const short = (text, most = 26) => (text.length > most ? `${text.slice(0, most - 1).trimEnd()}…` : text)

// of a set that only the graphics card has, the set and the model can be chosen; the rest is as it is
const FIXED = new Set(['question', 'columns', 'where'])

function Part({ id, tone, plan, children, title }) {
  const on = plan.open === id
  if (plan.facts.only && FIXED.has(id)) return <b>{children}</b>
  return (
    <Button variant="bare" className="mlst-part" style={{ '--hue': `var(--ml-${tone})` }} title={title} aria-expanded={on} aria-controls={on ? 'mlst-open' : undefined} data-part={id}
      onClick={() => plan.put({ open: on ? null : id })}>{children}</Button>
  )
}

/** `where`: the place it is, or would be when nobody picks one. */
export default function Sentence({ plan, where }) {
  const { source, facts, task, entry } = plan, { answer, used, asks } = facts
  const question = <Part id="question" tone="main" plan={plan} title={answer?.name}>{asks ? short(answer?.name ?? 'a column') : { clustering: 'find groups', anomaly: 'find unusual rows', reduction: 'make fewer columns' }[task]}</Part>
  return (
    <p className="mlst-sentence">
      Take <Part id="data" tone="a" plan={plan} title={source.name}>{short(source.name.replace(ENDING, ''))}</Part> and {asks && 'predict '}{question}{' '}
      {asks ? 'from' : task === 'reduction' ? 'out of' : 'by'} <Part id="columns" tone="d" plan={plan}>{used.length === 1 ? 'one column' : `${many(used.length)} columns`}</Part>{' '}
      with <Part id="model" tone="c" plan={plan}>{entry ? short(entry.title) : 'no model yet'}</Part>{' '}
      {where === 'browser' ? 'in' : 'on'} <Part id="where" tone="h" plan={plan}>{PLACES[where]}</Part>.
    </p>
  )
}
export const rowsText = (table) => `${plural(table.n, 'row')}, ${plural(table.d ?? table.columns.length, 'column')}`
