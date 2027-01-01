// After the training: how good it is, the model at work, and what one takes along.
import { useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import { Button } from '../../../components/ui'
import { useRead } from '../run/training.js'
import { Analysis, Report, Scores, Soon } from './others'
import Take from './Take'
import Try from './Try'

export default function Result({ run, job }) {
  const result = useRead(run, (t) => t.result), [report, setReport] = useState(false)
  const { slug, model, page, data, full, table, task, entry, source } = job, names = useMemo(() => ({ classes: data.classes, target: full.target?.name, columns: data.names }), [data, full])
  if (!result) return null
  const of = { model: { slug, model, page }, data, run, result, names }
  return (
    <>
      <section className="ml-part" aria-labelledby="mlst-good">
        <header className="mlst-titled"><h2 id="mlst-good" className="text-h2">How good <span className="serif-accent text-grad">is it?</span></h2>
          <Button icon={<FileText size={17} />} className="!min-h-[44px]" onClick={() => setReport(true)}>Report</Button></header>
        <Soon><Scores result={result} data={data} task={task} /></Soon>
      </section>
      {model.predict && model.task !== 'reduction' && (
        <section className="ml-part" aria-labelledby="mlst-try">
          <h2 id="mlst-try" className="text-h2">Try it with your <span className="serif-accent text-grad">values</span></h2>
          <p className="ml-lead">Move a value and see what the model makes of it. The picture over a value shows what it would say if only that one moved.</p>
          <Try run={run} table={table} recipe={full} data={data} result={result} task={task} />
        </section>
      )}
      <section className="ml-part mlst-analysis" aria-label="What the numbers say"><Soon high={400}><Analysis {...of} /></Soon></section>
      <section className="ml-part" aria-labelledby="mlst-keep">
        <h2 id="mlst-keep" className="text-h2">Take it <span className="serif-accent text-grad">with you</span></h2>
        <Take run={run} table={table} recipe={full} data={data} task={task} slug={slug} title={entry.title} name={source.name} />
      </section>
      {report && <Soon><Report {...of} name={`${source.name}, ${entry.title}`} onClose={() => setReport(false)} /></Soon>}
    </>
  )
}
