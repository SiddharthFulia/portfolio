// Settings → Server, Graphics PC: what its programs write, live. Lines are only sent while
// this is open and somebody can see the page (logWatch in pcLines.js); closed, nothing is
// asked for. While a program is shut down or restarted it opens by itself, with the steps
// of that order beside it.
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Input, Select } from 'antd'
import { Check, ChevronDown, Copy, Download, ScrollText, Search, TriangleAlert } from 'lucide-react'
import { hasKey, openCare, openVault, readPcLogs } from '../../../api/care'
import { notice } from '../../../lib/notice'
import { saveBlob } from '../../../lib/saveFile'
import { Button } from '../../ui'
import LogLines from './LogLines'
import { asText, eventParser, fileName, goesDown, HIDDEN_MS, linesIn, logWatch, namesOf, nothingSays, rowsOf, standSays, stepsOf, sumSays } from './pcLines'
import { trouble } from './rules'
import Steps from './Steps'
import './pcLogs.css'

const makeWatch = () => logWatch({ read: (what, how) => readPcLogs(what, { ...how, parser: eventParser }) })
const AT_ONCE = 80 // ms in which whatever comes is drawn once

/** The stream, as long as `on`. Out of sight it ends after a while, and goes on when somebody looks again. `asked` counts up to try anew. */
function useLogs(on, program, asked) {
  const [watch] = useState(makeWatch)
  const listen = useMemo(() => (f) => {
    let t = 0
    const off = watch.listen(() => { t ||= setTimeout(() => { t = 0; f() }, AT_ONCE) })
    return () => { off(); clearTimeout(t) }
  }, [watch])
  const state = useSyncExternalStore(listen, watch.get)
  useEffect(() => {
    if (!on) return undefined
    let t = 0, rests = false
    const look = () => {
      clearTimeout(t)
      if (document.hidden) t = setTimeout(() => { rests = true; watch.stop() }, HIDDEN_MS)
      else if (rests) { rests = false; watch.open(program) } else watch.now()
    }
    watch.open(program)
    document.addEventListener('visibilitychange', look); window.addEventListener('online', watch.now)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', look); window.removeEventListener('online', watch.now); watch.stop() }
  }, [watch, on, program, asked])
  return [watch, state]
}

/** Another tab of the settings only hides this one, so it has to be looked for whether it is there to be seen. */
function useShown(box, open) {
  const [shown, setShown] = useState(true)
  useEffect(() => {
    if (!open) return undefined
    const o = new ResizeObserver(([e]) => setShown(e.contentRect.width > 0))
    o.observe(box.current)
    return () => { o.disconnect(); setShown(true) }
  }, [box, open])
  return shown
}

/** `self`: somebody has asked for the logs just now, so the field is where they go on. */
function Password({ why, self, onOpen }) {
  const [password, setPassword] = useState(''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState(why), id = useId(), field = useRef(null)
  useEffect(() => { if (self) field.current?.focus({ preventScroll: true }) }, [self])
  const go = async (e) => {
    e.preventDefault()
    if (!password || busy) return
    setBusy(true); setWrong(null)
    try { await openCare(password); onOpen() } catch (w) { setBusy(false); setPassword(''); setWrong(w); setTimeout(() => field.current?.focus()) }
  }
  return (
    <form onSubmit={go} className="cr-key">
      <div className="cr-field">
        <label htmlFor={id}>Vault password</label>
        <div className="cr-key-row"><Input.Password ref={field} id={id} size="large" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} aria-describedby={`${id}h`} /><Button size="large" htmlType="submit" variant="primary" loading={busy} disabled={!password}>Show</Button></div>
        <p id={`${id}h`}>What the programs write is private, so the password is asked once more. It is good for 15 minutes.</p>
      </div>
      <p role="alert" className="cr-wrong">{wrong && trouble(wrong)}</p>
    </form>
  )
}

/** What becomes of an order, beside the lines. Its newest step stays in sight, until somebody scrolls up to read. */
function Order({ job }) {
  const box = useRef(null), low = useRef(true), lines = stepsOf(job)
  useEffect(() => { const el = box.current; if (low.current) el.scrollTop = el.scrollHeight }, [lines.length])
  return <aside ref={box} aria-label="Steps" className="pl-steps" tabIndex={lines.length > 4 ? 0 : undefined} data-lenis-prevent onScroll={(e) => { const el = e.currentTarget; low.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24 }}><Steps lines={lines} live={!job.end} /></aside>
}

/** Copy and save take everything that is on show, also what has to be scrolled to. */
function Take({ rows, names }) {
  const [copied, setCopied] = useState(false), t = useRef(0), none = !linesIn(rows)
  useEffect(() => () => clearTimeout(t.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText(rows, names))
      setCopied(true); clearTimeout(t.current); t.current = setTimeout(setCopied, 1800, false)
    } catch { notice.info('Copying isn\'t allowed here. Save the lines as a file instead.') }
  }
  return (
    <div className="pl-take">
      <Button disabled={none} aria-label="Copy these lines" icon={copied ? <Check size={16} /> : <Copy size={16} />} onClick={copy}><span>{copied ? 'Copied' : 'Copy'}</span></Button>
      <Button disabled={none} aria-label="Save these lines as a text file" icon={<Download size={16} />} onClick={() => saveBlob(new Blob([`${asText(rows, names)}\n`], { type: 'text/plain;charset=utf-8' }), fileName())}><span>Save</span></Button>
      <span role="status" className="sr-only">{copied ? 'Copied' : ''}</span>
    </div>
  )
}

//   pc   the last answer of GET /admin/care/pc     jobs   the orders for it (pcStore.js)
export default function PcLogs({ pc, jobs }) {
  const [open, setOpen] = useState(false), [self, setSelf] = useState(false), [program, setProgram] = useState('all'), [bad, setBad] = useState(false), [word, setWord] = useState('')
  const [asked, setAsked] = useState(0), [last, setLast] = useState(null), seen = useRef(new Set()), box = useRef(null), id = useId()
  const shown = useShown(box, open), [watch, state] = useLogs(open && shown && hasKey(), program, asked), { book, gone } = state
  const rows = useMemo(() => rowsOf(book, { program, bad, word }), [book, program, bad, word]), names = useMemo(() => namesOf(pc.programs), [pc.programs])
  const shut = open && (!hasKey() || gone?.code === 'CARE_KEY'), stand = standSays(state), some = book.lines.length > 0, none = !state.can && !some // an older script: no tools for lines that can't come

  // What is shut down or restarted is watched: once for each order, and not again when somebody has closed it.
  const now = goesDown(jobs), at = now?.id, job = now ?? last
  useEffect(() => {
    if (!at || seen.current.has(at) || !(open || hasKey())) return
    seen.current.add(at)
    if (!open) { setProgram('all'); setBad(false); setWord(''); setSelf(false); setOpen(true) }
  }, [at, open])
  // The list of orders forgets one that worked out. Here its steps stay until the logs are closed.
  useEffect(() => { setLast((was) => goesDown(jobs) ?? (was && jobs[was.id] ? { id: was.id, ...jobs[was.id] } : was)) }, [jobs])

  const press = () => { if (open) setLast(null); setSelf(!open); setOpen(!open) }
  const again = () => setAsked((n) => n + 1)
  if (!open && !pc.on) return null // off or without a connection there is nothing to begin with
  return (
    <div ref={box} id="pc-logs" className="pl" data-open={open || undefined}>
      <div className="pl-head">
        <Button variant={open ? 'subtle' : 'secondary'} className="pl-open" aria-expanded={open} aria-controls={id} icon={open ? <ChevronDown size={16} className="rotate-180" /> : <ScrollText size={16} />} onClick={press}>{open ? 'Hide the logs' : 'Show the logs'}</Button>
        {!open && <p>{pc.on && pc.script === null ? 'The script on the PC is from before this page, so its lines may not come yet.' : 'What the programs write, live. Lines are only sent while you look.'}</p>}
        {open && !shut && <p className="pl-stand" data-tone={stand.tone} role="status"><i aria-hidden /><span>{stand.say}</span></p>}
        {open && gone?.code === 'VAULT' && <Button className="!min-h-11" onClick={async () => { if (await openVault()) again() }}>Open the vault</Button>}
      </div>
      <div id={id} hidden={!open}>
        {shut && <Password key={gone ? 'over' : 'new'} why={gone} self={self && !gone} onOpen={again} />}
        {open && (!shut || some) && (!none || job) && (
          <div className="pl-in" data-steps={job && !none ? '' : undefined}>
            {!none && <div className="pl-tools">
              <Select size="large" aria-label="Lines of" value={program} onChange={setProgram} options={[{ value: 'all', label: 'All programs' }, { value: 'script', label: names.script }, ...pc.programs.map((p) => ({ value: p.name, label: p.label }))]} />
              <Input size="large" allowClear aria-label="Find a word" placeholder="Find a word" prefix={<Search aria-hidden size={16} />} value={word} onChange={(e) => setWord(e.target.value)} />
              <Button className="pl-bad" variant={bad ? 'tonal' : 'secondary'} aria-pressed={bad} icon={<TriangleAlert size={16} />} onClick={() => setBad(!bad)}>Only warnings and errors</Button>
              <Take rows={rows} names={names} />
            </div>}
            {job && <Order key={job.id} job={job} />}
            {!none && <LogLines rows={rows} names={names} word={word} few={bad || !!word.trim()} older={book.older} newest={book.lines.at(-1)?.n ?? 0} onReading={watch.reading} onAll={() => { setBad(false); setWord('') }}
              empty={state.on || some ? nothingSays({ asked: stand.tone === 'live', kept: book.lines.length, bad, word }) : ''} sum={sumSays(rows, { bad, word })} />}
          </div>
        )}
      </div>
    </div>
  )
}
