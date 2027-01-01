// Settings → Server: what is at work right now, and the two kinds of restart. Each row says
// beforehand what would become of it. During a restart the rows stay where they are and say
// what the server tells about them, until it is over.
import { useState } from 'react'
import { Bone, Button } from '../../ui'
import { trouble, upFor } from './rules'
import { effect, inLine, isRestart, placeOf, rowsOf, standing, stateOf, tally } from './work'
import './work.css'

const SHOWN = 8

/** How far it is, as a ring. Nobody knows: a dot. */
function Ring({ part, tone }) {
  const known = part != null, r = 8, round = 2 * Math.PI * r
  return (
    <svg aria-hidden viewBox="0 0 22 22" className="wk-ring" data-tone={tone}>
      <circle cx="11" cy="11" r={r} className="wk-ring-bed" />
      {known ? <circle cx="11" cy="11" r={r} className="wk-ring-part" strokeDasharray={round} strokeDashoffset={round * (1 - Math.min(1, Math.max(0, part)))} /> : <circle cx="11" cy="11" r="3.5" className="wk-ring-dot" />}
    </svg>
  )
}

function Row({ row, away, over }) {
  const [word, tone] = stateOf(row, away, over), told = row.touched || away, started = Date.parse(row.startedAt)
  return (
    <li className="wk-row">
      <Ring part={row.progress} tone={tone} />
      <div className="wk-name">
        <b>{row.label}</b>
        <span>{[placeOf(row), Number.isFinite(started) && `for ${upFor(row.startedAt)}`, row.progress > 0 && row.progress < 1 && `${Math.round(row.progress * 100)}% done`].filter(Boolean).join(', ')}</span>
      </div>
      {told ? <p className="wk-state" data-tone={tone} key={word}>{word}</p> : (
        <dl className="wk-would">
          <div><dt>Restart</dt><dd data-bad={row.normal === 'ends' || undefined}>{effect(row, 'normal')}</dd></div>
          <div><dt>Force</dt><dd data-bad={row.force === 'ends' || undefined}>{effect(row, 'force')}</dd></div>
        </dl>
      )}
    </li>
  )
}

//   state   useCare()     stream   useWork()     onAsk(mode)   opens the question for everything
export default function Working({ state, stream, busy, onAsk }) {
  const { work, live, error } = stream, { job, lines } = state, [all, setAll] = useState(false)
  if (error?.code === 'OLD' && !work) return null // a server from before: the restart of everything stands at the processes
  const rows = rowsOf(work, job, lines), some = all ? rows : rows.slice(0, SHOWN), told = isRestart(job) && rows.some((r) => r.touched)
  const silent = error && error.code !== 'AWAY' ? trouble(error) : 'The server doesn\'t answer right now.'
  return (
    <section id="at-work" aria-label="At work right now" className="hs-panel sv-box">
      <div className="sv-box-head wk-head">
        <div><h3>At work right now</h3><p role="status">{!work ? (live ? 'Asking the server.' : silent) : told ? `${tally(rows, !live, !!job?.end)}.` : live ? standing(work) : `${silent} This is from before.`}</p></div>
        <div className="wk-do">
          <Button className="!min-h-11" disabled={busy || !work} onClick={() => onAsk('normal')}>Restart</Button>
          <Button className="!min-h-11" variant="danger" disabled={busy || !work} onClick={() => onAsk('force')}>Force restart</Button>
        </div>
      </div>
      {!work ? <Bone className="h-28" /> : rows.length ? <ul className="wk-list" aria-label="What is at work">{some.map((r) => <Row key={r.id} row={r} away={!live} over={!!job?.end} />)}</ul> : <p className="hs-none">Nothing long is at work. A restart would interrupt nothing.</p>}
      {rows.length > SHOWN && <Button variant="subtle" className="!min-h-11 !px-0" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</Button>}
      {work?.waiting.length > 0 && <p className="wk-line"><b>In line</b> <span>{inLine(work.waiting)}</span></p>}
    </section>
  )
}
