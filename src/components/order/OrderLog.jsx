// What becomes of an order: one short line that says how it stands, and behind it everything that
// happened so far, with times. Closed it asks the server nothing: what it says comes from the page.
// Open it is live, as long as the tab is looked at.
//
//   <OrderLog queue="image" job={job.imageId} state={job.status} />
//
//   queue   image, video, lipsync, audio, mesh, deepfake, room, download, …: the name of its line on the server
//   state   how the page knows it stands: queued, processing, completed, failed, …
//   open    true: open from the beginning (the owner's view)
import { useEffect, useId, useRef, useState } from 'react'
import { DownOutlined } from '@ant-design/icons'
import { askLog, readLog } from '../../api/orderLog'
import { Button } from '../ui'
import { addLines, followLog, isOver, nowSays } from './log'
import './order-log.css'

const CLOCK = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const clock = (at) => { const t = Date.parse(at ?? ''); return Number.isNaN(t) ? '' : CLOCK.format(t) }

/** Is this tab looked at? */
function useSeen() {
  const [seen, setSeen] = useState(() => !document.hidden)
  useEffect(() => { const look = () => setSeen(!document.hidden); document.addEventListener('visibilitychange', look); return () => document.removeEventListener('visibilitychange', look) }, [])
  return seen
}

function useLog(queue, job, on, state) {
  const seen = useSeen(), [log, setLog] = useState({ lines: [], state: null, end: false, away: false, gone: false })
  // What failed can be put into the line once more: then its log goes on after its end.
  const done = log.gone || (log.end && isOver(state))
  useEffect(() => {
    if (!on || !seen || done) return undefined
    const put = (change) => setLog((was) => ({ ...was, ...change(was) }))
    put(() => ({ state: null, end: false }))
    return followLog({
      read: (since, how) => readLog(queue, job, since, how),
      ask: (since) => askLog(queue, job, since),
      onFrame: (f) => put((was) => ({ lines: addLines(was.lines, f.lines), state: f.state ?? was.state, end: !!f.end })),
      onAway: (away) => put(() => ({ away })),
      onGone: () => put(() => ({ gone: true, away: false })),
    })
  }, [queue, job, on, seen, done])
  return log
}

function Lines({ log }) {
  const box = useRef(null), stays = useRef(true), { lines } = log
  // The newest line is in sight, unless somebody has scrolled up to read.
  useEffect(() => { const el = box.current; if (el && stays.current) el.scrollTop = el.scrollHeight }, [lines])
  const onScroll = (e) => { const el = e.currentTarget; stays.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24 }
  if (!lines.length) return <p className="ol-none" role="status">{log.gone ? 'There is no log for this one.' : log.away ? 'The server doesn\'t answer right now. This goes on by itself.' : 'Asking the server.'}</p>
  return (
    <>
      <ol ref={box} className="ol-lines" onScroll={onScroll} data-lenis-prevent tabIndex={lines.length > 6 ? 0 : undefined} aria-label="What happened so far">
        {lines.map((l) => (
          <li key={l.n} data-step={l.step}>
            <time dateTime={l.at ?? undefined}>{clock(l.at)}</time>
            <i aria-hidden />
            <span>{l.say}{l.step === 'work' && l.part != null && <span className="ol-part" role="img" aria-label={`${Math.round(l.part * 100)}% done`}><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, l.part))})` }} /></span>}</span>
          </li>
        ))}
      </ol>
      {log.away && <p className="ol-none" role="status">The server doesn't answer right now. This goes on by itself.</p>}
    </>
  )
}

function Log({ queue, job, state, open: first = false, className = '' }) {
  const [open, setOpen] = useState(first), id = useId(), log = useLog(queue, job, open, state)
  // Whoever is further knows better: the page asks now and then, the log hears it at once.
  const { word, tone } = nowSays(log.state && !isOver(state) ? log.state : state, log.lines)
  return (
    <section className={`ol ${className}`} data-open={open || undefined} aria-label="What becomes of this order">
      <Button variant="bare" className="ol-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <i aria-hidden className="ol-dot" data-tone={tone} />
        <b>{word}</b>
        <span>{open ? 'Hide the log' : 'Show the log'}</span>
        <DownOutlined aria-hidden className="ol-turn" />
      </Button>
      <div id={id} hidden={!open}>{open && <Lines log={log} />}</div>
    </section>
  )
}

/** Another order begins with a log of its own. */
export default function OrderLog(props) {
  return props.job == null || props.job === '' ? null : <Log key={`${props.queue} ${props.job}`} {...props} />
}
