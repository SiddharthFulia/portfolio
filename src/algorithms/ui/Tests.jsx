// What stands under the editor: the verdict, and every test with what came out of it.
//
//   Verdict   large and calm: how it went, how many passed, time and memory against
//             their limits. While it runs: the place in line, then test by test, in the
//             room where time and memory come afterwards
//   Tests     samples, own tests and hidden ones in one list, the chosen one beside it
//
// Hidden tests show their names only. `open` is true once somebody has solved the
// problem or opened a solution: then each shows its input, the right answer and the
// mistake it catches, and can be run alone. The list is one stop for the Tab key, arrow
// keys go through it: nobody has to pass twenty tests on the way to Run.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronUp, Clock, Lock, Minus, Play, Plus, Trash2, X } from 'lucide-react'
import { Button } from '../../components/ui'
import { still } from '../../components/redesign/motion'
import { pathOf } from '../entry.js'
import { spoken } from '../code/spoken.js'
import { inputOf } from '../code/tests.js'
import { verdictOf } from '../mine/verdicts.js'
import { MB, memorySaid, timeSaid } from '../mine/words.js'
import { spell } from '../scene/words'
import { answerOf } from '../run/judge.js'
import { limitsOf } from '../run/limits.js'
import { faultSaid, statusSaid, verdictSaid } from '../run/words.js'
import { lineSaid } from './inLine.js'
import { differ } from './marks.js'

const allowed = (ms) => `${ms / 1000} s`
const count = (n) => n.toLocaleString('en-US')
const cut = (text, n = 600) => (text.length > n ? `${text.slice(0, n)} … (${count(text.length)} letters)` : text)
const said = (t) => (t.changed ? 'Input changed' : statusSaid(t.status))

/* ── The verdict ── */
// Its colour is that of the history
const KIND = { good: 'right', bad: 'wrong' }
const waiting = ({ line, load }) => load !== undefined || /queued|again/.test(line?.stage)
/** { title, text, kind } for what the press came to, or for what is going on. */
export function told(run, { lang, samples, total }) {
  if (!run) return { title: 'Ready', text: `Run does the ${samples} samples, Submit all ${total} tests.`, kind: 'none' }
  if (run.busy) {
    const { line, load, done, count: of } = run
    if (load !== undefined) return { title: 'Loading Python', text: `${Math.round(load * 100)} % of about 5 MB, only this once`, kind: 'busy' }
    if (line?.stage === 'again') return { title: 'Connecting again', text: 'The run goes on meanwhile.', kind: 'busy' }
    if (line?.stage === 'queued') return { title: 'Waiting', text: lineSaid(run.queue ?? [], Date.now()), kind: 'busy' }
    if (line?.stage === 'compiling' && !done) return { title: 'Compiling', text: 'Then the tests run one after the other.', kind: 'busy' }
    return { title: 'Running', text: done < of ? `Test ${done + 1} of ${of}` : 'Almost there', kind: 'busy' }
  }
  const { verdict, passed, total: of, tests, fault, kind, only } = run, bad = tests.find((t) => t.status !== 'right')
  if (verdict === 'stopped') return { title: 'Stopped', text: 'Nothing was kept of this run.', kind: 'none' }
  if (fault) return { title: verdict ? verdictSaid(verdict) : 'Not run', text: faultSaid(fault, lang), kind: KIND[verdictOf(verdict).tone] }
  if (verdict === 'accepted' && only) return { title: 'Passed', text: `“${only}” has the right answer.`, kind: 'right' }
  if (verdict === 'accepted' && kind === 'submit') return { title: 'Accepted', text: `All ${of} tests passed.`, kind: 'right' }
  if (verdict === 'accepted') return { title: 'Right so far', text: `All ${of} passed. Submit runs all ${total} tests.`, kind: 'right' }
  if (verdict === 'unknown') return { title: verdictSaid(verdict), text: of === 1 ? 'We have no right answer to compare this one with.' : `${passed} of ${of} are right. For the others we have no answer to compare with.`, kind: 'none' }
  return { title: verdictSaid(verdict), text: `${passed} of ${of} ${of === 1 ? 'test' : 'tests'} passed.${bad && of > 1 ? ` First to fail: “${bad.name}”.` : ''}`, kind: KIND[verdictOf(verdict).tone] }
}

// Filled as far as the limit was used. Anything at all is seen: 2 % is the least.
const Meter = ({ name, text, part }) => (
  <div className="alg-meter" data-full={part >= 1 || undefined}>
    <dt>{name}</dt><dd>{text}<i aria-hidden style={{ '--part': Math.min(1, Math.max(0.02, part)) }} /></dd>
  </div>
)
function Meters({ run, problem, lang }) {
  const limit = run.limits ?? limitsOf(problem, lang), slowest = run.tests.reduce((a, t) => ((t.ms ?? -1) > (a?.ms ?? -1) ? t : a), null)
  const most = slowest?.limit ?? limit.time, late = run.verdict === 'time'
  if (!slowest && !late) return null // stopped in the first test: nobody knows its time, only that it was too long
  return (
    <dl className="alg-meters">
      <Meter name={run.where === 'here' ? 'Time on this computer' : 'Time'} text={late ? `over ${allowed(most)}` : `${timeSaid(slowest.ms)} of ${allowed(most)}`} part={late ? 1 : slowest.ms / most} />
      {run.memory !== null && run.memory !== undefined && <Meter name="Memory" text={run.verdict === 'memory' ? `over ${limit.memory} MB` : `${memorySaid(run.memory * MB).replace(' MB', '')} of ${limit.memory} MB`} part={run.verdict === 'memory' ? 1 : run.memory / limit.memory} />}
    </dl>
  )
}

export const Verdict = memo(function Verdict({ run, problem, lang, samples, total, next, raised, onRaise }) {
  const busy = !!run?.busy, queued = busy && run.load === undefined && run.line?.stage === 'queued', [, turn] = useState(0)
  // The time in line counts down by itself
  useEffect(() => {
    if (!queued) return undefined
    const t = setInterval(() => turn((n) => n + 1), 500)
    return () => clearInterval(t)
  }, [queued])
  const { title, text, kind } = told(run, { lang, samples, total })
  // One mark for each test, as soon as it runs. In line there are none yet, and their room belongs to the sentence
  const cells = busy && run.load === undefined && !queued ? Array.from({ length: run.count }, (_, i) => run.cells[i] ?? (i === run.done && !waiting(run) ? 'now' : undefined)) : []
  return (
    <div className="alg-verdict" data-kind={kind}>
      <div className="alg-told">
        <p className="alg-status" data-kind={run && !busy ? kind : undefined} aria-hidden={busy || undefined}><b key={title}>{title}</b> <span>{text}</span></p>
        <p role="status" className="sr-only">{queued ? 'It is waiting in line.' : busy ? 'It is running.' : run ? `${title}. ${text}` : ''}</p>
        {next && run?.verdict === 'accepted' && run.kind === 'submit' && !run.only && <Link to={pathOf(next.slug)} className="alg-on" title={next.title} aria-label={`Next problem: ${next.title}`}>Next problem <ArrowRight size={17} aria-hidden /></Link>}
        <Button variant="subtle" className="alg-raise !h-11 !min-h-[44px] !w-11 !min-w-0 !p-0" icon={<ChevronUp size={20} />} aria-label={raised ? 'Hide the tests' : 'Show the tests'} aria-expanded={raised} onClick={() => onRaise(!raised)} />
      </div>
      {run && !busy && <Meters run={run} problem={problem} lang={lang} />}
      {!busy && run?.instead && <p className="alg-instead">{run.instead} {run.where === 'service' ? 'The outside service for Java and C++ ran it in its place.' : 'Your browser ran it in its place.'}</p>}
      {cells.length > 0 && <div className="alg-cells" aria-hidden>{cells.map((s, i) => <i key={i} data-status={s} />)}</div>}
      {busy && run.load !== undefined && <i className="alg-load" style={{ '--part': run.load }} aria-hidden />}
      {run?.fault?.fault === 'compile' && <pre className="alg-out" tabIndex={0}>{run.fault.text}</pre>}
    </div>
  )
})

/* ── One test ── */
const Marked = ({ of }) => of.map(([text, on], i) => (on ? <mark key={i}>{text}</mark> : text))

function Detail({ problem, lang, test, printed, open, busy, onOnly, onRemove, onSolution }) {
  const { status, got, name, group } = test, locked = group === 'hidden' && !open
  const input = useMemo(() => (locked ? undefined : cut(spoken(problem, inputOf(test)))), [problem, test.name, locked]) // eslint-disable-line react-hooks/exhaustive-deps
  // The right answer to a hidden test that hasn't run yet is worked out when somebody looks at it.
  const [worked, setWorked] = useState(null), missing = !locked && test.want === undefined && group === 'hidden'
  useEffect(() => {
    if (!missing) return undefined
    const stop = new AbortController()
    answerOf(problem, test, stop.signal).then((x) => { if (!stop.signal.aborted && x !== undefined) setWorked({ name, x }) }).catch(() => {})
    return () => stop.abort()
  }, [missing, problem, name]) // eslint-disable-line react-hooks/exhaustive-deps
  const want = test.want ?? (worked?.name === name ? worked.x : undefined)
  // What is very long comes from the server with its beginning only. Then both are put side by side as far as that goes.
  const part = (text) => text?.replace(/,(?=\S)/g, ', '), short = part(test.gotCut ?? test.wantCut)?.length
  const upTo = (text) => (text !== null && short && text.length > short ? text.slice(0, short) : text)
  const wanted = upTo(want === undefined ? part(test.wantCut) ?? null : spell(want)), given = upTo(got === undefined ? part(test.gotCut) ?? null : spell(got))
  // In any order: only what one side lacks is marked. Where quite different answers are right, a difference to ours is no mistake in itself.
  const loose = typeof problem.same === 'string', several = typeof problem.same === 'function'
  const marks = useMemo(() => (status === 'wrong' && !several && wanted !== null && given !== null ? differ(wanted, given, loose) : null), [status, several, loose, wanted, given])
  const happened = [test.fault && faultSaid(test, lang), test.changed && `The input ${test.changed} is not as it was before the call. This task wants it unchanged.`].filter(Boolean)
  return (
    <div className="alg-detail">
      <div className="alg-detail-head">
        <h4>{name}{test.size > 0 && !/size/.test(name) && <small>size {count(test.size)}</small>}</h4>
        {status && <p data-status={status}>{said(test)}{status === 'right' && timeSaid(test.ms) ? `, ${timeSaid(test.ms)}` : ''}</p>}
        {!locked && <Button variant="subtle" className="!min-h-[44px] !px-3" icon={<Play size={15} />} disabled={busy} onClick={() => onOnly(name)}>Run only this</Button>}
        {group === 'own' && <Button variant="subtle" className="!h-11 !min-h-[44px] !w-11 !min-w-0 !p-0" icon={<Trash2 size={16} />} aria-label={`Remove ${name}`} onClick={() => onRemove(test)} />}
      </div>
      {!locked && test.breaks && <p className="alg-breaks">{test.breaks}</p>}
      {happened.map((text) => <p key={text} className="alg-happened">{text}</p>)}
      {locked ? (
        <div className="alg-locked">
          <p>A hidden test. Solve the problem or open a solution, and it shows its input, the right answer and the mistake it catches.</p>
          <Button className="!min-h-[44px]" onClick={onSolution}>Open a solution</Button>
        </div>
      ) : (
        <dl>
          <div><dt>Input</dt><dd>{input}</dd></div>
          {(wanted !== null || given !== null || test.long > 0) && (
            <div className="alg-pair">
              {wanted !== null && <div><dt>{several ? 'One right answer' : loose ? 'Wanted, in any order' : 'Wanted'}</dt><dd>{marks ? <Marked of={marks.want} /> : cut(wanted)}</dd></div>}
              {given !== null && <div data-bad={status === 'wrong' || undefined}><dt>Got</dt><dd>{marks ? <Marked of={marks.got} /> : cut(given)}</dd>{test.long > 0 && <dd className="alg-part">The beginning of {count(test.long)} letters</dd>}</div>}
              {given === null && test.long > 0 && <div><dt>Got</dt><dd>{status === 'wrong' ? 'A different answer' : 'An answer'}, too long to show here ({count(test.long)} letters)</dd></div>}
            </div>
          )}
          {printed?.trim() && <div><dt>Printed</dt><dd>{cut(printed.trimEnd(), 4000)}</dd></div>}
        </dl>
      )}
    </div>
  )
}

/* ── All of them ── */
const ICONS = { right: Check, wrong: X, error: X, loud: X, memory: X, slow: Clock, skipped: Minus, unknown: Minus }
function Sign({ test, locked, now }) {
  const Icon = ICONS[test.status] ?? (locked ? Lock : null)
  return <i className="alg-sign" data-status={test.status} data-now={now || undefined} aria-hidden>{Icon && <Icon size={12} strokeWidth={3} />}</i>
}

export const Tests = memo(function Tests({ problem, lang, run, rows, open, chosen, onChoose, onOnly, onRemove, onSolution, adding, onAdding, form, id }) {
  const list = useRef(null), at = Math.max(0, rows.findIndex((t) => t.name === chosen)), test = rows[at], busy = !!run?.busy, turning = busy && !waiting(run)
  // The chosen row is brought into sight inside its own list, never by moving the page.
  useEffect(() => {
    const box = list.current, row = box.querySelector('[aria-pressed=true]')
    if (!row) return
    const b = box.getBoundingClientRect(), r = row.getBoundingClientRect(), behavior = still() ? 'auto' : 'smooth'
    if (r.top < b.top || r.bottom > b.bottom) box.scrollTo({ top: box.scrollTop + r.top - b.top - (b.height - r.height) / 2, behavior })
    if (r.left < b.left || r.right > b.right) box.scrollTo({ left: box.scrollLeft + r.left - b.left - (b.width - r.width) / 2, behavior })
  }, [at, adding])
  const onKeyDown = (e) => {
    const to = { ArrowDown: at + 1, ArrowRight: at + 1, ArrowUp: at - 1, ArrowLeft: at - 1, Home: 0, End: rows.length - 1 }[e.key]
    if (to === undefined || !rows[to] || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    onChoose(rows[to].name)
    list.current.querySelectorAll('.alg-test')[to].focus({ preventScroll: true })
  }
  const groups = [['sample', 'Samples'], ['own', 'Your own'], ['hidden', 'Hidden']]
  return (
    <div className="alg-tests">
      <div ref={list} className="alg-list-of-tests" data-lenis-prevent>
        {groups.map(([group, name]) => {
          const some = rows.filter((t) => t.group === group)
          return some.length > 0 && (
            <ul key={group} aria-label={`${name} tests`} data-group={group} onKeyDown={onKeyDown}>
              {some.map((t) => (
                <li key={t.name}>
                  <Button variant="bare" className="alg-test" data-status={t.status} aria-pressed={t === test && !adding} tabIndex={t === test ? undefined : -1} aria-controls={id} onClick={() => onChoose(t.name)}>
                    <Sign test={t} locked={group === 'hidden' && !open} now={turning && run.now === t.name} /><span>{t.name}</span>
                    <small>{t.status ? (t.status === 'right' ? timeSaid(t.ms)?.replace('under ', '< ') ?? 'Right' : said(t)) : ''}</small>
                  </Button>
                </li>
              ))}
            </ul>
          )
        })}
        <Button variant="bare" className="alg-test alg-add" aria-expanded={adding} onClick={() => onAdding(!adding)}><Plus size={17} aria-hidden /><span>Add a test of your own</span></Button>
      </div>
      <div id={id} className="alg-one" data-lenis-prevent role="region" aria-label={adding ? 'A test of your own' : `Test ${test.name}`}>
        {adding ? form : <Detail key={test.name} problem={problem} lang={lang} test={test} printed={test.printed ?? run?.printed} open={open} busy={busy} onOnly={onOnly} onRemove={onRemove} onSolution={onSolution} />}
      </div>
    </div>
  )
})
