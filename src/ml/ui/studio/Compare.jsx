// Runs beside each other: those of this visit below a result, and those that were chosen from the saved ones (?compare=a,b).
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../../components/ui'
import { followText } from '../../../components/effects/follow-text'
import { compareRuns } from '../../../api/ml.js'
import { loadSet, setOf } from '../../data/index.js'
import { MODELS } from '../../list.js'
import { useRead } from '../run/training.js'
import { plural } from './facts.js'
import { analysis, SideBySide, Soon, Trouble } from './others'

const titleOf = (slug) => MODELS.find((m) => m.slug === slug)?.title ?? 'A model'
/** Each run with a name of its own: the second one with the same model is “Ridge regression 2”. */
function named(runs) {
  const seen = {}
  return runs.map((r) => { const n = (seen[r.model] = (seen[r.model] ?? 0) + 1); return { ...r, name: n > 1 ? `${r.title} ${n}` : r.title } })
}

/** The finished runs of this visit that learned the same thing from the same table as the one on the page. */
export function useKept(t, job) {
  const [list, set] = useState([]), count = useRef(0), [state, remote] = useRead(t, (r) => [r.state, r.remote?.id])
  const about = job && job.source.kind !== 'model' && (job.data || job.large || job.only) ? JSON.stringify([job.source.kind, job.source.id ?? job.source.name, job.large?.bytes ?? job.table?.n, job.task, job.full?.target?.name]) : null
  useEffect(() => {
    if (state !== 'done' || !about) return undefined
    let here = true
    analysis().then(({ runOf }) => {
      if (!here || !runOf || !t.result) return
      const run = runOf(t, { id: remote ?? `visit-${++count.current}`, data: { ...(t.result.data ?? job.data ?? { n: job.rows, d: job.d }), title: job.source.name }, task: job.task, title: job.entry.title })
      set((old) => [...old.filter((e) => e.run.id !== run.id), { about, run }].slice(-12))
    }, () => {})
    return () => { here = false }
  }, [state, job]) // eslint-disable-line react-hooks/exhaustive-deps
  const runs = useMemo(() => named(list.filter((e) => e.about === about).slice(-6).map((e) => e.run)), [list, about])
  return { runs, drop: (id) => set((old) => old.filter((e) => e.run.id !== id)) }
}

export function Beside({ runs, onDrop }) {
  return (
    <section className="ml-part" aria-labelledby="mlst-beside">
      <h2 id="mlst-beside" className="text-h2">Beside your <span className="serif-accent text-grad">other runs</span></h2>
      <p className="ml-lead mlst-line">{plural(runs.length, 'model')} have learned from this table since you opened the page.</p>
      <Soon high={320}><SideBySide runs={runs} onDrop={runs.length > 2 ? onDrop : null} /></Soon>
    </section>
  )
}

/** The rows a run was measured on are only at hand for the samples; of other tables the scores are compared. */
async function runsOf(ids) {
  const [{ runs }, { runOf }] = await Promise.all([compareRuns(ids), analysis()])
  return named(await Promise.all(runs.map(async (r) => {
    const title = titleOf(r.model), of = r.data ?? {}, set = of.kind === 'set' ? setOf(of.id) : null
    const data = set ? await loadSet(of.id, set.made ? { rows: of.rows, seed: of.from?.seed, noise: of.from?.noise } : undefined).catch(() => null) : null
    return runOf(r, { id: r.id, title, task: MODELS.find((m) => m.slug === r.model)?.task, data: data ?? { title: String(r.name ?? '').replace(`, ${title}`, '') || null, n: of.rows, d: of.features } })
  })))
}
export function Chosen({ ids, onIds, onOpen, onBack }) {
  const [runs, set] = useState(null), [trouble, setTrouble] = useState(null), [turn, again] = useState(0), all = useRef('')
  useEffect(() => {
    if (ids.length && ids.every((id) => all.current.includes(id))) return undefined // one less: the others are here
    let here = true
    set(null); setTrouble(null)
    runsOf(ids).then((list) => { if (here) { all.current = ids.join(); set(list) } }, (e) => here && setTrouble(e))
    return () => { here = false }
  }, [ids.join(), turn]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => runs?.filter((r) => ids.includes(r.id)), [runs, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <header className="mlst-head mlst-beside-head">
        <h1 ref={followText} className="text-title">Your runs, <span className="serif-accent text-grad">side by side</span></h1>
        <p className="ml-lead" role="status">{trouble ? 'They could not be fetched.' : shown ? `${plural(shown.length, 'run')}, and what sets them apart.` : 'Fetching them.'}</p>
        <Button icon={<ArrowLeft size={17} />} className="!min-h-[44px]" onClick={onBack}>Back to the start</Button>
      </header>
      {trouble && <Soon high={0}><Trouble of={trouble} on={{ retry: () => again((k) => k + 1) }} quiet /></Soon>}
      <div className="mlst-side">{shown && <Soon high={480}><SideBySide runs={shown} onOpen={onOpen} onDrop={shown.length > 2 ? (id) => onIds(ids.filter((x) => x !== id)) : null} /></Soon>}</div>
    </>
  )
}
