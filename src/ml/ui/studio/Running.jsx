// The training as it happens: the stage, the place in the line, the pieces of a large file.
import { useRead } from '../run/training.js'
import { many, plural } from './facts.js'
import { Flow, Soon, Stage, Trouble, Waiting } from './others'
import { PLACES } from './Sentence'

const VIEWS = ['plane', 'values']
export default function Running({ run, job, onHere }) {
  const [state, error, trouble] = useRead(run, (t) => [t.state, t.error, t.trouble]), { page, entry, data, task, way, show } = job
  const text = { running: 'It is learning', done: 'It has learned', stopped: 'Stopped early', failed: 'It did not finish' }[state]
  return (
    <section className="ml-part mlst-running" aria-labelledby="mlst-run-name">
      <header>
        <h2 id="mlst-run-name" className="text-h2">{state === 'failed' ? text : <>Watch it <span className="serif-accent text-grad">learn</span></>}</h2>
        <p className="ml-lead" role="status">{text}: {entry.title} on {plural(data.n, 'row')} and {plural(data.d, 'column')}, in {PLACES[job.where]}.{data.of ? ` They are a fair sample of your ${many(data.of)} rows.` : ''}</p>
        {job.notes?.length > 0 && <ul className="mlst-notes">{job.notes.slice(0, 4).map((n) => <li key={n}>{n}</li>)}</ul>}
      </header>
      <Soon high={0}><Waiting run={run} onHere={onHere} /><Flow run={run} /></Soon>
      {state === 'failed'
        ? <Soon><Trouble of={trouble ?? { message: error }} on={{ here: job.where === 'browser' ? undefined : onHere }} /></Soon>
        : <div className="mlst-stage"><Soon high={420}><Stage run={run} views={page?.stage?.views ?? VIEWS} phases={page?.phases?.filter((p) => !p.ways || p.ways.includes(way))} math={page?.math} names={{ ...(task === 'clustering' ? { class: 'Group' } : { classes: data.classes ?? undefined }), x: data.names[show[0]], y: show[1] === show[0] ? data.target?.name : data.names[show[1]] }} /></Soon></div>}
    </section>
  )
}
