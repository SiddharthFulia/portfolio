// After the training: how good it is, the model at work, and what one takes along.
import { useEffect, useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import { Button } from '../../../components/ui'
import { still } from '../../../components/redesign/motion'
import { creditOf, setOf } from '../../data/index.js'
import { useRead } from '../run/training.js'
import { endingOf, isBare } from './ending.js'
import { fieldsOf } from './facts.js'
import { namesOf } from './Kinds.jsx'
import { Beside } from './Compare'
import { Analysis, analysis, NotKept, Report, Soon } from './others'
import Take from './Take'
import Try from './Try'

/** The model at work. Needs the recipe that turns a row of the table into numbers. */
export function Use({ run, job, result }) {
  const { slug, model, table, data, task, entry, source, large } = job, full = result.recipe ?? job.full, set = source.kind === 'sample' ? setOf(source.id) : null
  // of a large file the page has the beginning only, and the run knows the ranges of all of it
  const fields = useMemo(() => (table && full && full !== job.full ? fieldsOf(table, full).map((f) => { const c = result.columns?.find((x) => x.name === f.name); return c && Number.isFinite(c.min) && Number.isFinite(c.max) ? { ...f, min: c.min, max: c.max } : f }) : job.fields), [table, full, job, result])
  if (!full || !fields || !model.predict || model.task === 'reduction') return null
  const classes = full.target?.classes ?? data?.classes ?? null, whole = !!table && !!data && data.n === table.n
  return (
    <>
      <section className="ml-part" aria-labelledby="mlst-try">
        <h2 id="mlst-try" className="text-h2">Try it with your <span className="serif-accent text-grad">values</span></h2>
        <p className="ml-lead mlst-line">Move a value and see what the model makes of it. The picture above shows its answer along the whole column.</p>
        <Try run={run} fields={fields} table={table} recipe={full} classes={classes} whole={whole} result={result} task={task} />
      </section>
      <section className="ml-part" aria-labelledby="mlst-keep">
        <h2 id="mlst-keep" className="text-h2">Take it <span className="serif-accent text-grad">with you</span></h2>
        <Take run={run} table={large ? null : table} recipe={full} fields={fields} classes={classes} task={task} slug={slug} title={entry.title} name={source.name} set={set?.source.url ? set : null} />
      </section>
    </>
  )
}

const own = (page) => page && { ...page, about: page.about?.replace(/ Here it [^.]*\./g, '') } // “Here it learns to read digits.” is said of the page of the model, not of these rows
const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' })
/** `beside`: { runs, drop } of this visit.   `onOther`: for somebody who wants to try another model on the same table. */
export default function Result({ run, job, beside, onOther }) {
  const [result, ending] = useRead(run, (t) => [t.result, endingOf(t)]), [report, setReport] = useState(false), [can, setCan] = useState(false)
  // a run that read a large file in pieces brings the rows its answers belong to: a fair sample of all of them
  const { slug, model, page, full, entry, source } = job, data = result?.data ?? job.data
  const names = useMemo(() => ({ classes: data?.classes ?? full?.target?.classes ?? namesOf(job.only) ?? undefined, target: full?.target?.name, columns: job.names }), [data, full, job.names, job.only])
  useEffect(() => { analysis().then((m) => setCan(!!m.Report), () => {}) }, [])
  if (!result || (ending && isBare(result))) return null
  const of = { model: { slug, model, page: own(page) }, data, run, result, names, task: job.task }
  return (
    <>
      <section className="ml-part mlst-analysis" aria-labelledby="mlst-good">
        <header className="mlst-titled"><h2 id="mlst-good" className="text-h2">How good <span className="serif-accent text-grad">is it?</span></h2>
          <div className="mlst-row">{model.predict && model.task !== 'reduction' && full && <Button className="!min-h-[44px]" onClick={() => jump('mlst-try')}>Try it with your values</Button>}
            {beside.runs.length > 1 && <Button className="!min-h-[44px]" onClick={() => jump('mlst-beside')}>Beside your other runs</Button>}
            {onOther && <Button className="!min-h-[44px]" onClick={onOther}>Try another model</Button>}
            {can && <Button icon={<FileText size={17} />} className="!min-h-[44px]" onClick={() => setReport(true)}>Report</Button>}</div></header>
        {ending && <p className="mlst-ending">{ending} These are the scores of what it had learned by then.</p>}
        <Soon high={320}><Analysis {...of} /></Soon>
      </section>
      {beside.runs.length > 1 && <Beside runs={beside.runs} onDrop={beside.drop} />}
      <Soon high={0}><NotKept run={run} /></Soon>
      <Use run={run} job={job} result={result} />
      {report && <Soon><Report {...of} credit={source.kind === 'sample' ? creditOf(source.id) : ''} name={`${source.name}, ${entry.title}`} onClose={() => setReport(false)} /></Soon>}
    </>
  )
}
