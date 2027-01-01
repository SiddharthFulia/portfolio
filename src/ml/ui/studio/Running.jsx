// The training as it happens: the stage, the place in the line, the pieces of a large file.
import { useMemo, useState } from 'react'
import { Square } from 'lucide-react'
import { Button } from '../../../components/ui'
import { leftWords } from '../flow/fmt.js'
import { useRead } from '../run/training.js'
import { endingOf } from './ending.js'
import { many, plural, sizeOf } from './facts.js'
import { namesOf } from './Kinds.jsx'
import { Flow, Log, Look, Soon, Stage, Trouble, Waiting } from './others'
import Rounds from './Rounds'
import { planOfRounds } from './turns.js'
import { PLACES } from './Sentence'

const VIEWS = ['plane', 'values']
const CURVES = ['values'] // all that a run on the card sends of a set that only the card has
const TEXT = { running: 'It is learning', done: 'It has learned', stopped: 'Stopped early', failed: 'It did not finish' }, ENDS = 'It has stopped'
export default function Running({ run, job, on }) {
  const [state, error, trouble, remote, count, ending, ended] = useRead(run, (t) => [t.state, t.error, t.trouble, t.remote, t.count, endingOf(t), !!t.result]), { page, entry, data, task, way, show, rows, names, large } = job, d = job.fields?.length ?? job.d
  const where = remote?.where ?? job.where // the server may have taken the other place, or moved the run while it waited
  const loads = state === 'running' && where === 'gpu' && remote?.status === 'running' && remote.loads !== false && !count, [words] = useState(leftWords)
  const going = state === 'running' && !large && remote?.status === 'running', left = words(going ? remote.left ?? NaN : NaN, going ? remote.id : null), rounds = useMemo(() => (job.only ? planOfRounds(job) : null), [job])
  const status = remote?.status ?? (job.large ? 'reading' : where === 'browser' ? null : 'sending'), waits = state === 'running' && ['queued', 'sending', 'reading', 'paused'].includes(status), text = waits ? { paused: 'It rests', reading: 'First it looks through the file', sending: job.only ? null : 'The rows are on their way' }[status] ?? 'It begins soon' : status === 'stopping' || (state === 'stopped' && !ended) ? ENDS : loads ? `The graphics card is loading the ${job.only ? 'pictures' : 'rows'}` : TEXT[state]
  const drawn = count > 0 && (!waits || run.frames.some((f) => f.views)) // of a run that rests since another day only the curves are kept
  const size = [rows && `${large?.about ? 'about ' : ''}${plural(rows, 'row')}`, d && plural(d, 'column')].filter(Boolean).join(' and ')
  const card = where === 'gpu' && [remote?.memory > 0 && `${sizeOf(remote.memory)} of its memory`, remote?.temperature > 0 && `${Math.round(remote.temperature)} °C`]
  return (
    <section className="ml-part mlst-running" aria-labelledby="mlst-run-name">
      <header>
        <h2 id="mlst-run-name" className="text-h2">{state === 'failed' ? TEXT.failed : <>Watch it <span className="serif-accent text-grad">learn</span></>}</h2>
        <div className="mlst-now"><p className="ml-lead mlst-line" role="status">{state !== 'failed' && `${text}: `}{entry.title}{size && ` on ${size}`}{!loads && `, ${where === 'browser' ? 'in' : 'on'} ${PLACES[where]}`}.{data?.of ? ` They are a fair sample of your ${many(data.of)} rows.` : ''}</p>
          {state === 'running' && status !== 'stopping' && (!waits || status === 'reading' || status === 'sending') && <Button icon={<Square size={15} />} className="!min-h-[44px]" data-stop onClick={() => run.stop()}>Stop</Button>}</div>
        {ending && count > 0 && <p className="mlst-ending">{ending}</p>}
        {((card && card[0]) || (left && !rounds)) && <p className="ml-small">{card && card[0] && <>{state === 'running' ? 'The card uses' : 'The card used'} {card[0]}{card[1] && `${state === 'running' ? ' and is at' : ' and was at most'} ${card[1]}`}{card[1] && state !== 'running' ? ' warm' : ''}. </>}{!rounds && left}</p>}
        {job.notes?.length > 0 && <ul className="mlst-notes">{job.notes.slice(0, 4).map((n) => <li key={n}>{n}</li>)}</ul>}
      </header>
      <Soon high={0}><Waiting run={run} onHere={on.here} stays={!!job.only} /><Flow run={run} /></Soon>
      {waits && status === 'queued' && data && <div className="mlst-meanwhile"><h3 className="text-h3">Meanwhile, your data</h3><Soon high={420}><Look data={data} /></Soon></div>}
      {state === 'failed'
        ? <Soon><Trouble of={trouble ?? { message: error }} on={{ ...on, here: where === 'browser' ? undefined : on.here }} /></Soon>
        : state === 'stopped' && !count ? <p className="ml-small mlst-nothing">It had not learned anything yet. Train again when you like.</p>
        : (drawn || !waits) && <div className="mlst-stage"><Soon high={420}><Stage run={run} views={job.only ? CURVES : page?.stage?.views ?? VIEWS} phases={page?.phases?.filter((p) => !p.ways || p.ways.includes(way))} math={page?.math} names={{ ...(task === 'clustering' ? { class: 'Group' } : { classes: data?.classes ?? namesOf(job.only) ?? run.result?.data?.classes ?? remote?.classes ?? job.full?.target?.classes }), x: names?.[show[0]], y: show[1] === show[0] ? job.full?.target?.name : names?.[show[1]] }} beside={rounds && <Rounds run={run} plan={rounds} left={left} />} /></Soon></div>}
      <Soon high={0}><Log run={run} title={entry.title} phases={page?.phases} where={where} /></Soon>
    </section>
  )
}
