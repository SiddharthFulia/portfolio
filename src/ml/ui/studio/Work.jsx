// What a visitor has done before: the line about a run that still goes on, and the lists of runs, tables and trained models.
import { useCallback, useEffect, useState } from 'react'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { useRuns } from '../flow/status.js'
import { MODELS } from '../../list.js'
import { many } from './facts.js'
import { flow, Saved, Soon } from './others'
import { PLACES } from './Sentence'

const title = (slug) => MODELS.find((m) => m.slug === slug)?.title ?? 'A model'
const wordsOf = (r) => `${title(r.model)}${r.data?.rows ? ` on ${many(r.data.rows)} rows` : r.name ? ` on ${r.name}` : ''} ${r.status === 'paused' ? 'rests and can go on' : r.status === 'queued' ? 'waits for its turn' : 'is still training'}${r.where && r.where !== 'browser' ? ` on ${PLACES[r.where]}` : ''}.`

const GOES = new Set(['queued', 'feeding', 'running', 'paused'])
/** One quiet line, only when something really goes on. It listens as long as there is such a run, so that it says how things stand and leaves when it is over. `not`: the run that is on the page already. */
export function Going({ not, onOpen }) {
  const [list, setList] = useState([])
  const ask = useCallback(() => flow().then((m) => m.goingOn?.()).then((l) => setList(l ?? []), () => {}), [])
  useEffect(() => { ask() }, [ask])
  useRuns(list.length > 0, ({ run, id, again }) => {
    if (again) ask()
    else setList((old) => (run && GOES.has(run.status) ? (old.some((r) => r.id === run.id) ? old.map((r) => (r.id === run.id ? run : r)) : [run, ...old]) : old.filter((r) => r.id !== (run?.id ?? id))))
  })
  const left = list.filter((r) => r.id !== not), [r] = left
  if (!r) return null
  return <div className="mlst-going" role="status"><i aria-hidden /><p>{wordsOf(r)}{left.length > 1 ? ` ${left.length - 1} more.` : ''}</p><Button className="!min-h-[44px]" onClick={() => onOpen(r.id)}>Show it</Button></div>
}

const KINDS = [['runs', 'Runs'], ['datasets', 'Tables'], ['models', 'Trained models']]
export default function Work({ start = 'runs', onRun, onTable, onCompare }) {
  const [kind, setKind] = useState(start)
  return (
    <div className="mlst-work">
      <CategoryRail kind="filter" label="Saved work" value={kind} onChange={setKind} options={KINDS.map(([key, label]) => ({ key, label }))} marks={false} bare />
      <Soon high={200}><Saved key={kind} kind={kind} onOpen={(x) => (kind === 'datasets' ? onTable(x) : onRun(kind === 'models' ? x.runId : x.id))} onCompare={onCompare} /></Soon>
    </div>
  )
}
