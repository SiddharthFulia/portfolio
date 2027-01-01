// What a visitor has done before: the line about a run that still goes on, and the lists of runs, tables and trained models.
import { useEffect, useState } from 'react'
import { Button } from '../../../components/ui'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { MODELS } from '../../list.js'
import { many } from './facts.js'
import { flow, Saved, Soon } from './others'
import { PLACES } from './Sentence'

const title = (slug) => MODELS.find((m) => m.slug === slug)?.title ?? 'A model'
const wordsOf = (r) => `${title(r.model)}${r.data?.rows ? ` on ${many(r.data.rows)} rows` : r.name ? ` on ${r.name}` : ''} ${r.status === 'paused' ? 'rests and can go on' : r.status === 'queued' ? 'waits for its turn' : 'is still training'}${r.where && r.where !== 'browser' ? ` on ${PLACES[r.where]}` : ''}.`

/** One quiet line, only when something really goes on. `not`: the run that is on the page already. */
export function Going({ not, onOpen }) {
  const [list, setList] = useState([])
  useEffect(() => { let here = true; flow().then((m) => m.goingOn?.()).then((l) => here && setList(l ?? []), () => {}); return () => { here = false } }, [])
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
