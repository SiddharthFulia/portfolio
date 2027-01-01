// "Try it yourself": an editor with an empty solution, Run for the samples and own
// tests, Submit for all tests, and what came out of each.
//
// Nothing here runs code: run/judge.js does, in a sandboxed frame or through the
// compiler service. All it gives back is shown as text.
import { memo, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Play, Plus, RotateCcw, Square, Trash2, Undo2 } from 'lucide-react'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { still } from '../../components/redesign/motion'
import { useMedia } from '../../components/swarm/lib/hooks'
import { LANGUAGES, languageOf } from '../code/languages.js'
import { helpers, program, spoken, starter } from '../code/programs.js'
import { countTests, inputOf, testsOf } from '../code/tests.js'
import { faultSaid, judge } from '../run/judge.js'
import { dropPython } from '../run/here.js'
import { LIMITS } from '../run/limits.js'
import { spell } from '../scene/words'
import CodeView from './CodeView'
import Editor from './Editor'
import Fields, { readAll, typedAll } from './OwnTests'
import { draftOf, keepDraft, markSolved } from './progress'

export const RUNS = LANGUAGES.filter((l) => l.runs)
const names = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0])
const SENT = names(LANGUAGES.filter((l) => l.runs === 'server').map((l) => l.name))
const RANK = { right: 1, unknown: 1, skipped: 2 } // what failed comes first in the list
const SAYS = { right: 'Right', wrong: 'Wrong', slow: 'Too slow', error: 'Error', loud: 'Too much output', skipped: 'Not run', unknown: 'Ran' }
const said = (t) => (t.changed ? 'Input changed' : SAYS[t.status])
const cut = (text, n = 600) => (text.length > n ? `${text.slice(0, n)} … (${text.length.toLocaleString('en-US')} letters)` : text)
const time = (ms) => (ms < 1 ? 'under 1 ms' : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch { return false }
}
export function saveFile(name, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function CopyButton({ text, label = 'Copy', ...props }) {
  const [done, setDone] = useState('')
  useEffect(() => { if (!done) return undefined; const t = setTimeout(() => setDone(''), 1800); return () => clearTimeout(t) }, [done])
  return <Button className="!min-h-[44px]" icon={done === 'yes' ? <Check size={17} /> : <Copy size={17} />} onClick={async () => setDone(await copyText(text()) ? 'yes' : 'no')} {...props}>{done === 'yes' ? 'Copied' : done === 'no' ? 'Not allowed here' : label}</Button>
}

const Detail = memo(function Detail({ test, problem, lang, printed = test.printed }) {
  const rows = [
    ['Input', cut(spoken(problem, test.input))],
    test.want !== undefined && ['Wanted', cut(spell(test.want))],
    test.got !== undefined && ['Got', cut(spell(test.got))],
    test.got === undefined && test.long && ['Got', `${test.status === 'wrong' ? 'A different answer' : 'An answer'}, too long to show here (${test.long.toLocaleString('en-US')} letters)`],
    test.fault && ['What happened', faultSaid(test, lang)],
    test.changed && ['What happened', `The input ${test.changed} is not as it was before the call. This task wants it unchanged.`],
    printed?.trim() && ['Printed', cut(printed.trimEnd(), 4000)],
  ].filter(Boolean)
  return (
    <dl className="alg-detail">
      {rows.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
    </dl>
  )
})

function sum({ tests, fault, stopped, passed, all }, lang) {
  if (stopped) return 'Stopped.'
  if (fault) return faultSaid(fault, lang)
  const right = tests.filter((t) => t.status === 'right').length, bad = tests.find((t) => !/^(right|unknown)$/.test(t.status))
  if (passed) return all ? `Solved. All ${tests.length} tests are right.` : `All ${tests.length} are right. Submit runs the other tests too.`
  if (!bad) return `${right} of ${tests.length} are right.`
  return `${right} of ${tests.length} tests are right. “${bad.name}”: ${said(bad).toLowerCase()}.`
}

export default function Panel({ problem, lang, onLang, solved, given }) {
  const { slug, call } = problem, id = useId()
  const empty = useMemo(() => starter(lang, problem), [lang, problem])
  const [codes, setCodes] = useState({}) // language → what stands in the editor
  const [before, setBefore] = useState(null) // what a reset or a solution replaced
  const code = codes[lang] ?? draftOf(slug, lang) ?? empty
  const [note, setNote] = useState('')
  const [run, setRun] = useState(null) // { busy, all, count, done, load } while it runs, then the result
  const [shown, setShown] = useState(null)
  const [own, setOwn] = useState([]), [adding, setAdding] = useState(false)
  const [texts, setTexts] = useState(() => typedAll(call, problem.examples[0].in)), [wrong, setWrong] = useState(null)
  const stop = useRef(null)
  const here = languageOf(lang).runs === 'here'
  const beside = useMedia('(min-width: 900px)') // details of a test: beside the list, or under the test
  const made = useRef(null), total = countTests(problem), largest = useMemo(() => Math.max(0, ...testsOf(problem).map((t) => t.size ?? 0)), [problem])
  const extra = useMemo(() => helpers(lang, problem), [lang, problem])

  useEffect(() => () => { stop.current?.abort(); dropPython() }, [])
  useEffect(() => { stop.current?.abort(); setRun(null); setShown(null); setNote(''); setBefore(null) }, [lang])

  // A solution from below, put here with "Open in the editor".
  const write = (next, keep) => { setBefore(keep ?? null); setCodes((c) => ({ ...c, [lang]: next })); setRun(null); setNote('') }
  const took = useRef(null)
  useEffect(() => { if (given && given !== took.current && given.lang === lang) { took.current = given; write(given.code, code === empty ? null : code) } })

  const later = useRef(0)
  useEffect(() => {
    if (codes[lang] === undefined) return undefined
    later.current = setTimeout(() => keepDraft(slug, lang, codes[lang] === empty ? null : codes[lang]), 400)
    return () => clearTimeout(later.current)
  }, [codes, lang, slug, empty])

  const start = async (all) => {
    stop.current?.abort()
    const mine = new AbortController()
    stop.current = mine
    const tests = (made.current ??= testsOf(problem).map((t) => ({ ...t, input: inputOf(t) }))), list = all ? tests : [...tests.filter((t) => t.group === 'sample'), ...own]
    setNote(''); setShown(null)
    setRun({ busy: true, all, count: list.length, done: 0 })
    const live = (change) => { if (stop.current === mine) setRun((r) => (r?.busy ? { ...r, ...change(r) } : r)) }
    let out
    try {
      out = await judge({ lang, problem, code, tests: list, signal: mine.signal, onLoad: (part) => live(() => ({ load: part })), onTest: (i, t, count) => live((r) => ({ load: undefined, count, done: r.done + 1 })) })
    } catch { out = { tests: [], fault: { fault: 'error', text: 'Something went wrong on this page. Try again.' } } }
    if (stop.current !== mine) return
    stop.current = null
    out.tests.sort((a, b) => (RANK[a.status] ?? 0) - (RANK[b.status] ?? 0))
    setRun({ ...out, all, code })
    if (all && out.passed) markSolved(slug)
    setShown(out.tests.length ? 0 : null)
  }

  // What came out is brought into sight, as little as needed: the test that failed,
  // or the sentence when all is well. Later the test that is chosen.
  const panel = useRef(null), told = useRef(null)
  useEffect(() => {
    if (!run || run.busy || run.stopped) return
    const fresh = told.current !== run, find = (of) => panel.current.querySelector(of)
    told.current = run
    const to = fresh && run.passed ? find('.alg-status') : find('.alg-one') ?? find('.alg-out') ?? find('.alg-status')
    to.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })
  }, [run, shown])

  const add = () => {
    const { input, ...no } = readAll(call, texts, false)
    if (!input) { setWrong(no); return }
    if (own.length >= LIMITS.ownTests) { setWrong({ wrong: `Up to ${LIMITS.ownTests} own tests.` }); return }
    setWrong(null)
    setOwn([...own, { name: `Own ${(own.at(-1)?.n ?? 0) + 1}`, n: (own.at(-1)?.n ?? 0) + 1, group: 'own', input }])
  }

  const detail = run?.tests?.[shown] && <div id={`${id}test`} className="alg-one"><Detail test={run.tests[shown]} printed={run.tests[shown].printed ?? run.printed} problem={problem} lang={lang} /></div>
  const errorLine = run && !run.busy && run.code === code ? run.fault?.line ?? run.tests?.[shown]?.line : undefined
  return (
    <div ref={panel} className="alg-panel">
      <div className="alg-bar">
        <CategoryRail label="Language" options={RUNS.map((l) => ({ key: l.id, label: l.name }))} value={lang} onChange={onLang} small />
        <div className="alg-tools">
          <CopyButton text={() => code} title="Copy the code" />
          <Button className="!min-h-[44px]" icon={<Download size={17} />} onClick={() => saveFile(`${lang === 'java' ? 'Main' : slug}.${languageOf(lang).ext}`, program(lang, problem, code, problem.examples.map((e) => e.in), { wants: problem.examples.map((e) => e.out) }))} title="A file that runs the samples">Download</Button>
          {before !== null
            ? <Button className="!min-h-[44px]" icon={<Undo2 size={17} />} onClick={() => write(before)}>Bring mine back</Button>
            : <Button className="!min-h-[44px]" icon={<RotateCcw size={17} />} disabled={code === empty} onClick={() => write(empty, code)} title="Back to the empty solution">Reset</Button>}
        </div>
      </div>

      {extra && <CodeView code={extra} lang={lang} label="Already there for your solution" />}
      <Editor key={lang} value={code} lang={lang} label={`Your solution in ${languageOf(lang).name}`} errorLine={errorLine} onChange={(v) => { setCodes((c) => ({ ...c, [lang]: v })); setNote('') }} onRun={() => !run?.busy && start(false)} onRefuse={setNote} />

      <div className="alg-go">
        {run?.busy
          ? <Button variant="danger" className="!min-h-[48px] !px-6" icon={<Square size={16} />} onClick={() => { stop.current?.abort(); stop.current = null; setRun({ tests: [], stopped: true }) }}>Stop</Button>
          : (
            <>
              <Button variant="primary" className="!min-h-[48px] !px-6" icon={<Play size={17} />} onClick={() => start(false)}>Run</Button>
              <Button className="!min-h-[48px] !px-6" icon={<Check size={17} />} onClick={() => start(true)}>Submit</Button>
            </>
          )}
        <p className="alg-hint alg-where">
          {here
            ? `Run does the samples, Submit all ${total} tests. It runs in your browser, nothing is sent.${lang === 'python' ? ' The first run loads Python, about 5 MB.' : ''}`
            : `${SENT} are sent to an outside service that compiles and runs them. Leave out anything private.`}
        </p>
      </div>

      <div className="alg-outcome">
        <div role="status" className="alg-status" data-kind={run && !run.busy ? (run.passed ? 'right' : run.stopped ? 'none' : 'wrong') : undefined}>
          {note || (run?.busy ? (run.load !== undefined ? `Loading Python, ${Math.round(run.load * 100)} %` : run.done ? `Test ${Math.min(run.done + 1, run.count)} of ${run.count}` : here ? 'Starting' : 'Compiling and running, this takes a moment') : run ? sum(run, lang) : solved ? 'You have solved this one.' : '')}
          {run?.busy && <i className="alg-load" style={{ '--part': run.load ?? (run.done / Math.max(1, run.count)) }} />}
        </div>
        {run?.fault?.fault === 'compile' && <pre className="alg-out" tabIndex={0}>{run.fault.text}</pre>}

        {run?.tests?.length > 0 && (
          <div className="alg-results">
            <ul>
              {run.tests.map((t, i) => (
                <li key={t.name}>
                  <Button variant="bare" className="alg-test" data-status={t.status} data-on={i === shown || undefined} aria-pressed={i === shown} aria-controls={`${id}test`} onClick={() => setShown(i)}>
                    <i aria-hidden /><span>{t.name}</span><small>{said(t)}{t.ms !== undefined && t.status === 'right' ? `, ${time(t.ms)}` : ''}</small>
                  </Button>
                  {!beside && i === shown && detail}
                </li>
              ))}
            </ul>
            {beside && detail}
          </div>
        )}
        {run?.all && !run.busy && largest > 0 && (
          <p className="alg-hint">{here ? `The largest test has size ${largest.toLocaleString('en-US')}.` : `The compiler service takes 20 KB with all tests in it, so the large tests are smaller here than in JavaScript and Python, where they go up to ${largest.toLocaleString('en-US')}.`}</p>
        )}

        <div className="alg-own">
          <Button variant="subtle" className="!min-h-[44px] !px-2" icon={<Plus size={17} />} aria-expanded={adding} onClick={() => setAdding(!adding)}>Add a test of your own</Button>
          {own.length > 0 && <ul>{own.map((t) => <li key={t.n}><span><b>{t.name}</b> {cut(spoken(problem, t.input), 90)}</span><Button variant="subtle" className="!h-11 !w-11 !p-0" icon={<Trash2 size={16} />} aria-label={`Remove ${t.name}`} onClick={() => setOwn(own.filter((x) => x !== t))} /></li>)}</ul>}
          {adding && <Fields problem={problem} texts={texts} onChange={(t) => { setTexts(t); setWrong(null) }} wrong={wrong} onEnter={add}><Button htmlType="submit" className="!min-h-[48px]">Add</Button></Fields>}
        </div>
      </div>
    </div>
  )
}
