// Settings → Server tab: the version that runs and the newest one, what is at work right now,
// the processes, the code runner, the PC with the graphics card, and what was done from here before. Deploying
// and restarting ask first, and the job they start stands at the lower edge with its steps
// (care/Dock.jsx), also while the server is away.
import { useEffect, useRef, useState } from 'react'
import { DownOutlined, ReloadOutlined } from '@ant-design/icons'
import { openVault, readJob } from '../../api/care'
import { Bone, Button } from '../ui'
import CodeRunner, { useCodeRunner } from './care/CodeRunner'
import Dock from './care/Dock'
import Full from './care/Full'
import GraphicsPc from './care/GraphicsPc'
import { pcOrder } from './care/pc'
import usePc, { press } from './care/pcStore'
import Question from './care/Question'
import { orderFor } from './care/room'
import { count, day, deployOrder, DOES, jobDid, moment, playingSays, restartOrder, size, statusOf, took, trouble, unsure, upFor, wellOf } from './care/rules'
import Steps from './care/Steps'
import useCare, { begin, force, hasKey, isTaken, look } from './care/store'
import { forceNow, isRestart, restartWork, rowsOf, touches } from './care/work'
import Working from './care/Working'
import useWork from './care/workStore'
import { NoAnswer, Nothing, Stale } from './house/States'
import './house/house.css'
import './care/care.css'

const SHOWN = 6 // of the last jobs

const Version = ({ what, v }) => (
  <div className="sv-version">
    <dt>{what}</dt>
    <dd><b>{v.title || 'No title'}</b><span>{[v.id && <code key="id">{v.id.slice(0, 7)}</code>, v.at && <span key="at">{day(v.at)}</span>]}</span></dd>
  </div>
)

function Lead({ care, error, busy, atWork, onAsk, asking, onAgain }) {
  const { version, playing, bootsByItself } = care, newest = version?.newest, behind = newest?.behind ?? null
  return (
    <section aria-label="Version" className="hs-panel hs-lead">
      <div className="hs-top"><h2 className="text-h3 text-ink-1">Server</h2><Button variant="subtle" className="hs-icon" aria-label="Refresh" title="Refresh" loading={asking} icon={<ReloadOutlined />} onClick={onAgain} /></div>
      <div className="hs-lead-in">
        <div>
          {behind > 0 ? <p className="hs-hero">{behind.toLocaleString('en-GB')}<span>{behind === 1 ? 'change' : 'changes'} not deployed yet</span></p>
            : <p className="sv-word">{behind === 0 ? 'Up to date' : 'Not known'}<span>{behind === 0 ? 'The newest version runs.' : version ? 'Whether there is a newer version couldn\'t be found out just now.' : 'Which version runs couldn\'t be found out just now.'}</span></p>}
          <div className="sv-do">
            {behind === 0 ? <Button size="large" disabled={busy} onClick={() => onAsk(deployOrder(version, playing, true, atWork))}>Install and restart anyway</Button>
              : <Button size="large" variant="primary" disabled={busy} onClick={() => onAsk(deployOrder(version, playing, false, atWork))}>Deploy the newest version</Button>}
          </div>
        </div>
        <div>
          <dl className="sv-versions">
            {behind > 0 && <Version what="Newest" v={newest} />}
            {version && <Version what="Runs now" v={version} />}
          </dl>
          <ul className="sv-facts">
            {playing != null && <li>{playingSays(playing)}</li>}
            {bootsByItself != null && <li>{bootsByItself ? 'After a restart of the whole machine, the site comes back by itself.' : 'After a restart of the whole machine, the site would not come back by itself.'}</li>}
          </ul>
        </div>
      </div>
      {error?.code === 'VAULT' ? <div className="cr-away sv-shut"><p role="alert"><b>The vault is closed</b> <span>These are the numbers from before.</span></p><Button onClick={async () => { if (await openVault()) onAgain() }}>Open the vault</Button></div> : <Stale error={error} />}
    </section>
  )
}

//   all   can everything be restarted from here? Otherwise that stands with what is at work
function Processes({ care, job, lines, away, busy, all, onRestart }) {
  const { processes = [] } = care
  return (
    <section aria-label="Processes" className="hs-panel sv-box">
      <div className="sv-box-head"><h3>Processes</h3>{all && processes.length > 1 && <Button className="!min-h-11" disabled={busy} onClick={() => onRestart(['all'])}>Restart all</Button>}</div>
      {processes.length ? (
        <ul className="sv-list">
          {processes.map((p) => {
            const well = wellOf(p.status), up = well === true, open = unsure(p.name, job, away, lines, p.status)
            return (
              <li key={p.name} className="sv-process">
                <div className="sv-name"><b>{p.name}</b><span>{DOES[p.name]}</span></div>
                <p className="sv-status" data-well={open ? 'open' : well}><i aria-hidden />{open ?? statusOf(p.status)}</p>
                <dl>
                  <div><dt>{up ? 'Up for' : 'Since'}</dt><dd>{up ? upFor(p.since) : moment(p.since) || 'not known'}</dd></div>
                  <div><dt>Memory</dt><dd>{p.memory ? size(p.memory) : 'none'}</dd></div>
                  <div><dt>Processor</dt><dd>{p.cpu == null ? 'not known' : `${Math.round(p.cpu)}%`}</dd></div>
                  <div><dt>Restarts</dt><dd>{(p.restarts ?? 0).toLocaleString('en-GB')}</dd></div>
                </dl>
                <Button className="!min-h-11" disabled={busy} aria-label={`Restart ${p.name}`} onClick={() => onRestart([p.name])}>Restart</Button>
              </li>
            )
          })}
        </ul>
      ) : <p className="hs-none">PM2 knows no process of the site.</p>}
    </section>
  )
}

/** Nothing has come yet. Takes it long, the server is at work, and that is said. */
function Waiting() {
  const [long, setLong] = useState(false)
  useEffect(() => { const t = setTimeout(setLong, 6000, true); return () => clearTimeout(t) }, [])
  return <><section className="hs-panel sv-wait"><Bone className="h-56" /><p role="status">{long && 'The server is still looking. While it works hard, this can take up to a minute.'}</p></section><Bone className="h-72" /><Bone className="h-40" /></>
}

/** One job of before. Its steps are only fetched when somebody opens it. */
function Past({ job, items }) {
  const [lines, setLines] = useState(null), [wrong, setWrong] = useState(null)
  const open = async (e) => {
    if (!e.currentTarget.open || lines) return
    const got = [], stop = new AbortController()
    setWrong(null)
    try { await readJob(job.id, 0, { signal: stop.signal, onOpen() {}, onEvent: (l) => { got.push(l); if (l.end) stop.abort() } }) } catch (why) { if (!stop.signal.aborted) return setWrong(why) }
    setLines(got)
  }
  const result = !job.end ? 'At work' : job.end === 'done' ? (job.freedBytes > 0 ? `${size(job.freedBytes)} got free` : 'Done') : 'Didn\'t finish'
  return (
    <li>
      <details onToggle={open}>
        <summary className="sv-past">
          <DownOutlined aria-hidden className="hs-turn" />
          <span className="sv-name"><b>{jobDid(job, items)}</b><span>{[moment(job.startedAt), took(job)].filter(Boolean).join(', ')}</span></span>
          <span className="sv-result" data-end={job.end || undefined}>{result}</span>
        </summary>
        <div className="sv-steps">{wrong ? <p className="cr-why">{wrong.code === 'NO_JOB' ? 'The steps of this job are no longer kept.' : trouble(wrong)}</p> : !lines ? <Bone className="h-16" /> : lines.length ? <Steps lines={lines} /> : <p className="cr-why">It wrote nothing down.</p>}</div>
      </details>
    </li>
  )
}
function Before({ jobs, items }) {
  const [all, setAll] = useState(false), some = all ? jobs : jobs?.slice(0, SHOWN)
  return (
    <section aria-label="The last jobs" className="hs-panel sv-box">
      <div className="sv-box-head"><h3>The last jobs</h3></div>
      {!jobs ? <Bone className="h-24" /> : jobs.length ? <ul className="sv-list">{some.map((j) => <Past key={j.id} job={j} items={items} />)}</ul> : <p className="hs-none">Nothing was done from here yet.</p>}
      {jobs?.length > SHOWN && <Button variant="subtle" className="!min-h-11 !px-0" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${jobs.length}`}</Button>}
    </section>
  )
}

//   onStorage()   leads to the tab where the disk can be cleaned
export default function ServerTab({ onStorage }) {
  const state = useCare(), { care, error, jobs, job, gone } = state, [mine, setMine] = useState(false), [asking, setAsking] = useState(false)
  const stream = useWork(), { work } = stream, graphics = usePc(), { pc } = graphics, runner = useCodeRunner(state)
  // The question. What it is about changes while it is open, so the order is put together anew each time:
  // { order } as it is, { restart: names, mode }, { pc: [verb, program], mode } or { now: true }, to stop waiting.
  const [ask, setAsk] = useState(null), last = useRef(null)
  const order = !ask ? null : ask.order ?? (ask.restart ? restartWork(ask.restart, ask.mode, { processes: care?.processes, playing: care?.playing, work }) : ask.pc ? { ...pcOrder(...ask.pc, ask.mode, pc), wrong: ask.wrong } : job ? forceNow(job, rowsOf(work, job, state.lines)) : null)
  // These come right after the rest. They are waited for a moment, so that nothing moves down for them.
  const [late, setLate] = useState(false), known = !!care, whole = known && (late || ((work || stream.error) && (pc || graphics.error) && (runner.room || runner.error)))
  useEffect(() => { if (!known) return undefined; const t = setTimeout(setLate, 2000, true); return () => clearTimeout(t) }, [known])
  const again = async () => { setAsking(true); runner.again(); await look(); setAsking(false) }
  const busy = isTaken(state), open = (next) => { setMine(false); last.current = next; setAsk(next) }, onAsk = (next) => open({ order: next })
  const onRestart = (names, mode = 'normal') => open(work ? { restart: names, mode } : { order: restartOrder(names, care.processes, care.playing) })
  const toPc = (program) => document.getElementById(`pc-${program}`)?.focus({ preventScroll: true })
  // Beside the steps are the logs, and they come into sight. Only once the question is gone: as long as it is there, the page can't be scrolled.
  const toLogs = () => document.querySelector('#pc-logs[data-open]')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  // What was just restarted is watched in its rows.
  const toWork = () => { setMine(true); if (work && last.current.restart) document.getElementById('at-work')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  // Starting takes nothing away from anybody, so with a good key it needs no question.
  const onPc = (verb, program, mode) => { const next = { pc: [verb, program], mode }; if (verb === 'start' && hasKey()) press(pcOrder(verb, program, mode, pc)).then(() => toPc(program), (wrong) => open({ ...next, wrong })); else open(next) }
  // A switch is switched, and asks only when the password is needed or it didn't work.
  const onRunner = (what) => { const next = orderFor(what, runner.room); if (what.startsWith('switch') && hasKey()) begin(next).then(() => setMine(true), (wrong) => onAsk({ ...next, wrong })); else onAsk(next) }
  const alone = (inside) => <section className="hs-panel">{inside}</section>
  const shut = error?.code === 'VAULT'
  return (
    <div className="hs">
      <Full disk={care?.disk} onClean={care?.supported ? onStorage : null} />
      {shut && !care ? alone(<div role="alert" className="hs-state"><p className="hs-state-head">The vault is closed</p><p>Open it again to look after the server.</p><Button size="large" onClick={async () => { if (await openVault()) again() }}>Open the vault</Button></div>)
        : error?.code === 'OLD' ? alone(<Nothing head="This server can't do that yet">It can be deployed and restarted from here as soon as its next version runs.</Nothing>)
          : error && !care ? alone(<NoAnswer status={error.status === 404 ? 0 : error.status} what="These things" onAgain={again} />)
            : !care || (care.supported && !whole) ? <Waiting />
              : !care.supported ? alone(<Nothing head="Only on the Linux server">{care.why || 'The machine that answers here isn\'t the Linux server, so there is nothing to look after.'}</Nothing>)
                : <>
                  <Lead care={care} error={state.away === null ? error : null} busy={busy} atWork={work?.items.filter((i) => touches(i, ['all'])).length} asking={asking} onAsk={onAsk} onAgain={again} />
                  <Working state={state} stream={stream} busy={busy} onAsk={(mode) => onRestart(['all'], mode)} />
                  <Processes care={care} job={gone ? null : job} lines={state.lines} away={state.away} busy={busy} all={!work} onRestart={onRestart} />
                  <CodeRunner runner={runner} state={state} busy={busy} onAsk={onAsk} onPress={onRunner} onStorage={onStorage} />
                  <GraphicsPc state={graphics} onAsk={onPc} />
                  <Before jobs={jobs} items={care.items} />
                </>}
      <Dock care={state} mine={mine} ending={work?.ending} low={!!work && isRestart(job)} onForce={() => open({ now: true })} />
      <Question order={order} begin={order?.pc ? press : order?.force ? force : begin} onMode={(mode) => setAsk((was) => ({ ...was, mode, wrong: null }))} onInstead={() => open({ pc: ['restart', 'script'], mode: 'normal' })} onDone={() => { if (last.current.pc) { toPc(last.current.pc[1]); if (last.current.pc[0] !== 'start') toLogs() } else toWork() }} onClose={() => setAsk(null)} />
    </div>
  )
}
