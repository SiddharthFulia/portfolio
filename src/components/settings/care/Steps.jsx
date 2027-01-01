// The lines a job has written, one under the other. Those of a cleaning and a restart begin with what they are about.
import { Check, Minus, X } from 'lucide-react'
import { aboutOf, inUse } from './rules'
import { spoken } from './work'

const MARK = { good: <Check size={14} strokeWidth={2.5} />, bad: <X size={14} strokeWidth={2.5} />, plain: <Minus size={14} /> }

/** `live`: the job still runs, so its last line is the one at work. */
export default function Steps({ lines: all, live = false }) {
  const lines = spoken(all)
  return (
    <ol className="cr-steps">
      {lines.map((l, i) => {
        const about = aboutOf(l.step), at = live && i === lines.length - 1 && l.ok == null, how = at ? 'now' : l.ok === true ? 'good' : l.ok === false && !inUse(l) ? 'bad' : 'plain'
        return <li key={l.n ?? i} data-how={how}><span aria-hidden className="cr-mark">{MARK[how]}</span><span>{about && <b>{about} </b>}{l.say}{how === 'bad' && <span className="sr-only"> (did not work)</span>}</span></li>
      })}
    </ol>
  )
}
