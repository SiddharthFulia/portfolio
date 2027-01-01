// One run in a list: what came out, in which language, how fast, when. Opened it shows
// the test it failed at, the error and the code, which can go back into the editor.
// Its code is fetched when it is opened, not with the list.
import { memo, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown, Copy, Cpu, Hourglass, SquarePen, Terminal, Trash2, TriangleAlert, X } from 'lucide-react'
import { Button } from '../../components/ui'
import { pathOf } from '../entry.js'
import CodeView from '../ui/CodeView'
import { getRun } from './api.js'
import { verdictOf } from './verdicts.js'
import { langSaid, many, memorySaid, timeSaid, versionSaid, whenSaid, whereTimed } from './words.js'

const SIGNS = { accepted: Check, 'wrong-answer': X, 'time-limit': Hourglass, 'memory-limit': Cpu, 'runtime-error': TriangleAlert, 'compile-error': Terminal, 'output-limit': Terminal }
export function Sign({ verdict, size = 13 }) {
  const v = verdictOf(verdict), Icon = SIGNS[v.id] ?? X
  return <i className="am-sign" data-tone={v.tone} aria-hidden><Icon size={size} strokeWidth={2.6} /></i>
}

const NOT = { away: 'Not saved yet, no connection', later: 'Not saved yet, new question', old: null }
const GROUP = { sample: 'a sample', hidden: 'a hidden test', own: 'your own test' }

function CopyIt({ text }) {
  const [said, setSaid] = useState('')
  useEffect(() => { if (!said) return undefined; const t = setTimeout(() => setSaid(''), 1800); return () => clearTimeout(t) }, [said])
  return <Button className="!min-h-[44px]" icon={said === 'Copied' ? <Check size={17} /> : <Copy size={17} />} onClick={() => navigator.clipboard.writeText(text).then(() => setSaid('Copied'), () => setSaid('Not allowed here'))}>{said || 'Copy'}</Button>
}

// Twice, because nothing brings it back.
function DeleteIt({ onDelete }) {
  const [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [failed, setFailed] = useState('')
  useEffect(() => { if (!sure || busy) return undefined; const t = setTimeout(() => setSure(false), 5000); return () => clearTimeout(t) }, [sure, busy])
  const press = async () => {
    if (!sure) { setSure(true); setFailed(''); return }
    setBusy(true)
    try { await onDelete() } catch (e) { setFailed(e.message); setBusy(false); setSure(false) }
  }
  return (
    <>
      <Button variant={sure ? 'danger' : 'subtle'} className="!min-h-[44px]" disabled={busy} icon={<Trash2 size={17} />} onClick={press}>{busy ? 'Deleting' : sure ? 'Really delete it' : 'Delete'}</Button>
      {failed && <span role="alert" className="am-not">{failed}</span>}
    </>
  )
}

function Opened({ run, title, onOpen, onDelete }) {
  const whole = run.code !== undefined || (run.hasCode === false && !run.hasError)
  const [full, setFull] = useState(whole ? run : null), [failed, setFailed] = useState(null), [turn, setTurn] = useState(0)
  useEffect(() => {
    if (whole) { setFull(run); return undefined }
    const mine = new AbortController()
    setFailed(null)
    getRun(run.id, mine.signal).then(setFull, (e) => { if (!mine.signal.aborted) setFailed(e.code === 'NOT_FOUND' ? 'This run is no longer there.' : e.message) })
    return () => mine.abort()
  }, [run, whole, turn])
  const facts = [run.kind === 'submit' ? 'Submitted' : 'Run, not submitted', versionSaid(run.lang, run.version), `${run.passed} of ${many(run.total, 'test')} right`, whereTimed(run)].filter(Boolean).join(' · ')
  return (
    <div className="am-open">
      <p>{facts}</p>
      {run.failed?.name && <p>It failed at <b>{run.failed.name}</b>{GROUP[run.failed.group] ? `, ${GROUP[run.failed.group]}` : ''}.</p>}
      {full?.error && <pre className="am-error" tabIndex={0} role="region" aria-label="The error">{full.error}</pre>}
      {failed ? <p role="alert">{failed} <Button variant="subtle" className="!min-h-[44px]" onClick={() => setTurn(turn + 1)}>Try again</Button></p>
        : !full ? <div className="am-wait" aria-label="Loading the code" />
          : full.code ? <CodeView code={full.code} lang={full.lang} label={`Code of this run in ${langSaid(run.lang)}`} />
            : <p>The code of this run is no longer kept.</p>}
      <div className="am-do">
        {full?.code && onOpen && <Button variant="primary" className="!min-h-[44px]" icon={<SquarePen size={17} />} onClick={() => onOpen({ slug: run.slug, lang: full.lang, version: full.version ?? null, code: full.code })}>Open in the editor</Button>}
        {full?.code && <CopyIt text={full.code} />}
        {title && <Link to={pathOf(run.slug)} className="am-to">To the question</Link>}
        <DeleteIt onDelete={onDelete} />
      </div>
    </div>
  )
}

/** underDay: the day stands above it, the time of day is enough. */
export default memo(function Run({ run, title, note, underDay = false, onOpen, onDelete }) {
  const [open, setOpen] = useState(false), v = verdictOf(run.verdict), head = useRef(null)
  const figures = { lang: langSaid(run.lang), ms: timeSaid(run.ms), memory: memorySaid(run.memory) }
  return (
    <li className="am-run" data-open={open || undefined}>
      <Button ref={head} variant="bare" className="am-run-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Sign verdict={run.verdict} />
        <span className="am-run-what">{title ? <><b>{title}</b><span>{v.name}{note ? <>{' · '}{note}</> : null}</span></> : <b>{v.name}</b>}</span>
        <span className="am-run-figures">
          {Object.entries(figures).map(([k, f]) => f && <span key={k} data-of={k}>{f}</span>)}
          <time dateTime={new Date(run.at).toISOString()}>{NOT[run.not] ?? (run.not && run.not !== 'old' ? 'Not saved' : whenSaid(run.at, underDay))}</time>
        </span>
        <ChevronDown size={18} aria-hidden />
      </Button>
      {open && <Opened run={run} title={title} onOpen={onOpen} onDelete={onDelete} />}
      {open && run.not && !(run.not in NOT) && <p className="am-not">Not saved: {run.not}</p>}
      {open && run.not === 'later' && <p className="am-note">Our server does not have this question yet. The run is sent again when you come back to this tab in a few minutes.</p>}
    </li>
  )
})
