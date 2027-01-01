// The job at work, at the lower edge of Settings → Storage and Settings → Server: there it
// stays in sight wherever somebody has scrolled to, and nothing on the page moves for it.
// While nothing is at work, `children` stand there.
import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Link2, TriangleAlert } from 'lucide-react'
import { openVault } from '../../../api/care'
import { Button } from '../../ui'
import Copy from './Copy'
import { awaySays, brokeOff, clock, endOf, jobEnd, jobTitle, LOOK, took, trouble } from './rules'
import Steps from './Steps'
import { again, put } from './store'
import { canForce, isBack, letsGo, secondsLeft } from './work'
import './care.css'

function useClock(on) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!on) return undefined
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [on])
  return now
}

function Away({ job, since, now }) {
  const { late, head, text } = awaySays(job, (now - since) / 1000)
  return (
    <div className="cr-away" data-late={late || undefined}>
      <p role={late ? 'alert' : 'status'}><b>{head}</b> <span>{text}</span></p>
      {late && <div className="cr-look">{LOOK.map((l) => <Copy key={l} line={l} />)}<Button className="!min-h-11" onClick={again}>Try now</Button></div>}
    </div>
  )
}

/** What came by GitHub: no steps to show, and it goes by itself. */
function Theirs({ busy, away }) {
  const now = useClock(away !== null)
  return (
    <section aria-label="The job at work" className="cr-work">
      <div className="cr-head"><span aria-hidden className="cr-sign"><i /></span><div className="min-w-0 flex-1" role="status"><h3>A deploy is at work</h3><p>{busy.say || 'GitHub is bringing a new version to the server right now.'} The buttons are back when it is done.</p></div></div>
      {away !== null && <Away job={{ kind: 'deploy' }} since={away} now={now} />}
    </section>
  )
}

function Work({ care: { job, lines, away, held, gone, care }, mine, ending, onForce }) {
  const live = !job.end && !gone, now = useClock(live), [open, setOpen] = useState(true), id = useId(), head = useRef(null), log = useRef(null), low = useRef(true)
  const items = care?.items
  // The one who started it is taken there: the button that was pressed is asleep meanwhile.
  useEffect(() => { if (mine) head.current?.focus({ preventScroll: true }) }, [job.id, mine])
  // New lines are followed, until somebody scrolls up to read.
  useEffect(() => { const el = log.current; if (el && low.current) el.scrollTop = el.scrollHeight }, [lines, open, away])
  // After a restart everything runs long before the job is over: it still sees to it that the work goes on.
  const back = live && isBack(job, lines, care?.processes), waits = live && !!onForce && away === null && !held && canForce(job, lines, now), left = secondsLeft(ending, now)
  const title = job.end && !gone ? jobEnd(job, items) : back ? jobEnd({ ...job, end: 'done' }, items) : jobTitle(job, items)
  const began = Date.parse(job.startedAt)
  return (
    <section aria-label="The job at work" className="cr-work" data-end={endOf(job)}>
      <div className="cr-head">
        <span aria-hidden className="cr-sign">{job.end === 'done' ? <Check size={18} strokeWidth={2.5} /> : endOf(job) === 'used' ? <Link2 size={18} /> : job.end || gone ? <TriangleAlert size={18} /> : <i />}</span>
        <div className="min-w-0 flex-1">
          <h3 ref={head} tabIndex={-1}>{title}</h3>
          <p>{job.end ? [brokeOff(job) && 'It stopped before the end', took(job) && `It took ${took(job)}`].filter(Boolean).join('. ') : gone ? 'It can\'t be followed any more' : back ? 'Still looking after what was at work' : Number.isFinite(began) ? <>At work for <span className="tabular-nums">{clock((now - began) / 1000)}</span></> : 'At work'}</p>
        </div>
        {lines.length > 0 && <Button variant="subtle" className="cr-icon" aria-expanded={open} aria-controls={id} aria-label={open ? 'Hide the steps' : 'Show the steps'} title={open ? 'Hide the steps' : 'Show the steps'} icon={<ChevronDown size={18} className={open ? '' : 'rotate-180'} />} onClick={() => setOpen(!open)} />}
        {(job.end || gone) && <Button className="!min-h-11" onClick={put}>Close</Button>}
      </div>
      <p role="status" className="sr-only">{job.end ? title : ''}</p>
      {waits && <div className="cr-away cr-now"><p>{left > 0 ? <>What is at work has up to <b className="tabular-nums">{clock(left)}</b> more to finish</> : 'What is at work may still finish'}</p><Button className="!min-h-11" variant="danger" onClick={onForce}>Force it now</Button></div>}
      {away !== null && !job.end && <Away job={job} since={away} now={now} />}
      {held && away === null && !job.end && <div className="cr-away"><p role="status"><b>The steps can't be shown right now</b> <span>{held.code === 'TOO_MANY_OPEN' ? 'This page is open in too many places. Close one of them, and the steps follow.' : 'The job goes on. This page tries again by itself.'}</span></p></div>}
      {gone && <div className="cr-away" data-late><p role="alert">{gone.code === 'NO_JOB' ? 'The server doesn\'t know this job any more.' : trouble(gone)}</p>{gone.code !== 'NO_JOB' && <Button className="!min-h-11" onClick={async () => { if (gone.code !== 'VAULT' || await openVault()) again() }}>{gone.code === 'VAULT' ? 'Open the vault' : 'Try again'}</Button>}</div>}
      <div ref={log} id={id} role="log" aria-label="Steps" tabIndex={open && lines.length > 6 ? 0 : undefined} className="cr-log" hidden={!open || !lines.length} data-lenis-prevent onScroll={(e) => { const el = e.currentTarget; low.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24 }}>
        <Steps lines={lines} live={live && away === null} />
      </div>
    </section>
  )
}

//   care     what useCare() says     mine   the job was started here just now
//   ending   { until }, while a normal restart waits     onForce   opens the question to stop waiting
//   low      rows above it tell of the same job, so it takes less room
export default function Dock({ care, mine, ending, onForce, low, children }) {
  const { job, gone } = care, busy = care.care?.busy, theirs = busy && !busy.id && (!job || job.end || gone || letsGo(job, care.lines))
  if (!job && !theirs && !children) return null
  return <div className="cr-dock" data-own-corner data-low={low || undefined}>{theirs ? <Theirs busy={busy} away={care.away} /> : job ? <Work care={care} mine={mine} ending={ending} onForce={onForce} /> : children}</div>
}
