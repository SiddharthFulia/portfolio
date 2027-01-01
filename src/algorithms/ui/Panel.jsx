// Where somebody writes: the editor with its language and version, the tests under it,
// and Run and Submit, which are always in sight.
//
// Nothing here runs code: run/judge.js does, in a sandboxed frame or on a server. All it
// gives back is shown as text.
import { memo, useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CornerDownLeft, Download, IndentIncrease, Play, RotateCcw, Square, Undo2 } from 'lucide-react'
import { Button } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { still } from '../../components/redesign/motion'
import { useMedia } from '../../components/swarm/lib/hooks'
import { LANGUAGES, languageOf } from '../code/languages.js'
import { savedFile } from '../code/save.js'
import { spoken } from '../code/spoken.js'
import { helpers, starter } from '../code/starters.js'
import { countTests, inputOf, testsOf } from '../code/tests.js'
import { faultSaid, judge } from '../run/judge.js'
import { dropPython } from '../run/here.js'
import { LIMITS } from '../run/limits.js'
import CodeView from './CodeView'
import { USUAL, deskNow, keepDesk } from './desk.js'
import Divider from './Divider'
import Editor from './Editor'
import { CopyButton, saveFile } from './files'
import LangPicker from './LangPicker'
import Fields, { readAll, typedAll } from './OwnTests'
import { draftOf, keepDraft, markSolved } from './progress'
import { dropPython, judge, languagesNow, loadLanguages } from './standin.js'
import { Tests, Verdict } from './Tests'

const NONE = []
const SIGNS = ['(', '[', '{', ')', ']', '}', ':', ';', '=', '<', '>', '"', "'", '+', '-', '*', '/', '%', '!', '&', '|', '_', '#', ',', '.']
// A press on a key of this row leaves the keyboard of the phone where it is.
const Keys = memo(function Keys({ editor, onRun }) {
  const key = (name, act, sign) => <Button key={name} variant="bare" aria-label={name} tabIndex={-1} onPointerDown={(e) => e.preventDefault()} onClick={() => act(editor.current)}>{sign ?? name}</Button>
  return (
    <div className="alg-keys" role="group" aria-label="Signs for the code">
      <div>
        {key('Indent', (e) => e.tab(), <IndentIncrease size={19} aria-hidden />)}
        {key('Undo', (e) => e.undo(), <Undo2 size={18} aria-hidden />)}
        {key('One to the left', (e) => e.step(-1), <ArrowLeft size={18} aria-hidden />)}
        {key('One to the right', (e) => e.step(1), <ArrowRight size={18} aria-hidden />)}
        {key('New line', (e) => e.type('\n'), <CornerDownLeft size={18} aria-hidden />)}
        {SIGNS.map((s) => key(s, (e) => e.type(s)))}
      </div>
      <Button variant="primary" className="!min-h-[44px] !px-4" icon={<Play size={16} />} onPointerDown={(e) => e.preventDefault()} onClick={onRun}>Run</Button>
    </div>
  )
})

// The rows above and below the editor stay as they are while somebody types.
const Bar = memo(function Bar({ lead, now, langs, lang, onLang, version, versions, onVersion, untouched, back, onDownload, onReset }) {
  return (
    <div className="alg-bar">
      <div className="alg-tools">{lead}<LangPicker lang={lang} langs={langs} onLang={onLang} version={version} versions={versions} onVersion={onVersion} /></div>
      <div className="alg-tools alg-small">
        <CopyButton text={() => now.code} title="Copy the code" />
        <Button className="!min-h-[44px]" icon={<Download size={17} />} onClick={onDownload} title="A file that runs the samples">Download</Button>
        {back
          ? <Button variant="tonal" className="!min-h-[44px]" icon={<Undo2 size={17} />} onClick={onReset} title="Bring mine back">Bring mine back</Button>
          : <Button className="!min-h-[44px]" icon={<RotateCcw size={17} />} disabled={untouched} onClick={onReset} title="Back to the empty solution">Reset</Button>}
      </div>
    </div>
  )
})
const Go = memo(function Go({ dock, note, where, busy, onRun, onSubmit, onStop }) {
  return (
    <div className="alg-go">
      {dock}
      <p className="alg-hint alg-where" data-note={note ? '' : undefined} role={note ? 'alert' : undefined}>{note || where}</p>
      {busy
        ? <Button variant="danger" className="!min-h-[48px] !px-6" icon={<Square size={16} />} onClick={onStop}>Stop</Button>
        : (
          <>
            <Button className="!min-h-[48px] !px-5" icon={<Play size={17} />} onClick={onRun} title="Run the samples (Ctrl and Enter)">Run</Button>
            <Button variant="primary" className="!min-h-[48px] !px-5" icon={<Check size={17} />} onClick={onSubmit} title="Run all tests">Submit</Button>
          </>
        )}
    </div>
  )
})

/**
 *   given     { code, lang } to put into the editor, a new object each time
 *   open      are the hidden tests open?
 *   lead      shown before the language, `dock` before Run
 *   onRan     (result, code) after a press that came to an end
 *   hold      { focus() } of the editor
 */
export default memo(function Panel({ problem, lang, onLang, open, given, lead, dock, next, onSolution, onRan, onTyping, hold }) {
  const { slug, call, examples } = problem, id = useId()
  const empty = useMemo(() => starter(lang, problem), [lang, problem])
  const [codes, setCodes] = useState({}) // language → what stands in the editor
  const [before, setBefore] = useState(null) // what a reset or a solution replaced
  const code = codes[lang] ?? draftOf(slug, lang) ?? empty
  const [note, setNote] = useState('')
  // While it runs { busy, kind, count, done, cells, by, now, line, queue, load }, then the result with `by` and `code`. `by` has what came out of each test, by its name.
  const [run, setRun] = useState(null)
  const [chosen, setChosen] = useState('Sample 1'), [raised, setRaised] = useState(false)
  const [own, setOwn] = useState([]), [adding, setAdding] = useState(false)
  const [texts, setTexts] = useState(() => typedAll(call, examples[0].in)), [wrong, setWrong] = useState(null)
  const [low, setLow] = useState(() => deskNow().low)
  const stop = useRef(null), editor = useRef(null)
  const extra = useMemo(() => helpers(lang, problem), [lang, problem])
  const base = useMemo(() => testsOf(problem, 'submit'), [problem]), total = countTests(problem)

  const [langs, setLangs] = useState(languagesNow), [picked, setPicked] = useState({}) // language → version
  useEffect(() => { let here = true; loadLanguages().then((l) => here && l && setLangs(l), () => {}); return () => { here = false } }, [])
  const entry = langs.find((l) => l.id === lang), versions = entry?.versions ?? NONE
  const version = versions.find((v) => v.id === picked[lang])?.id ?? (versions.find((v) => v.default) ?? versions[0])?.id

  useImperativeHandle(hold, () => ({ focus: () => editor.current.focus() }), [])
  useEffect(() => () => { stop.current?.abort(); dropPython() }, [])
  useEffect(() => { stop.current?.abort(); stop.current = null; setRun(null); setNote(''); setBefore(null) }, [lang])

  const write = (text, keep) => { setBefore(keep ?? null); setCodes((c) => ({ ...c, [lang]: text })); setRun(null); setNote('') }
  // A solution, or an earlier run, put here with "Open in the editor".
  const took = useRef(null)
  useEffect(() => {
    if (!given || given === took.current || given.lang !== lang) return
    took.current = given
    if (given.version) setPicked((p) => ({ ...p, [lang]: given.version }))
    write(given.code, code === empty || code === given.code ? null : code)
  }, [given, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  // Kept a moment after the last letter, and at once when somebody leaves: another page, another tab, another language.
  const due = useRef(null)
  const keepNow = useCallback(() => { const write = due.current; due.current = null; write?.() }, [])
  useEffect(() => {
    if (codes[lang] === undefined) return undefined
    due.current = () => keepDraft(slug, lang, codes[lang] === empty ? null : codes[lang])
    const later = setTimeout(keepNow, 400)
    return () => clearTimeout(later)
  }, [codes, lang, slug, empty, keepNow])
  useEffect(() => keepNow, [lang, slug, keepNow])
  useEffect(() => {
    const away = () => { if (document.visibilityState === 'hidden') keepNow() }
    window.addEventListener('pagehide', keepNow)
    document.addEventListener('visibilitychange', away)
    return () => { window.removeEventListener('pagehide', keepNow); document.removeEventListener('visibilitychange', away) }
  }, [keepNow])

  // What a press needs, as it is at that moment. So the buttons and lists below don't change while somebody types.
  const now = useRef({}).current
  Object.assign(now, { code, lang, version, own, open, run, onRan, before, empty, write })
  const start = useCallback(async (kind, only) => {
    stop.current?.abort()
    const mine = new AbortController()
    stop.current = mine
    const { code: text, lang: l, own: tests } = now, by = only ? { ...now.run?.by } : {}, mark = {}
    if (only) delete by[only]
    const due = only ? [only] : [...base.filter((t) => kind === 'submit' || t.group === 'sample').map((t) => t.name), ...(kind === 'run' ? tests.map((t) => t.name) : [])]
    setNote(''); setAdding(false); setRaised(true)
    setRun({ busy: true, kind, count: due.length, done: 0, cells: [], by, now: due[0] })
    if (only) setChosen(only)
    const live = (change) => { if (stop.current === mine) setRun((r) => (r?.busy ? { ...r, ...change(r) } : r)) }
    let out
    try {
      out = await judge({
        lang: l, version: now.version, problem, code: text, kind, own: kind === 'run' ? tests : [], only: only && [only], open: now.open, signal: mine.signal,
        onLoad: (part) => live(() => ({ load: part })),
        onLine: (line) => {
          // It begins anew there: what was told so far is forgotten.
          if (line.again) for (const name of Object.keys(mark)) delete mark[name]
          const queue = (r) => (line.stage === 'queued' ? [...(r.queue ?? []), { at: Date.now(), position: line.position, estimateMs: line.estimateMs, again: line.again }] : r.queue)
          live((r) => ({ line, queue: queue(r), ...(line.again && { done: 0, cells: [], by, now: due[0] }) }))
        },
        onTest: (i, t, count) => live((r) => {
          const cells = [...r.cells]; cells[i] = t.status
          mark[t.name] = t
          return { load: undefined, line: undefined, count: count ?? r.count, done: r.done + 1, cells, by: { ...by, ...mark }, now: due[i + 1] }
        }),
      })
    } catch { out = { kind, lang: l, verdict: null, passed: 0, total: 0, tests: [], fault: { fault: 'error', text: 'Something went wrong on this page. Try again.' } } }
    if (stop.current !== mine) return
    stop.current = null
    for (const t of out.tests) by[t.name] = t
    setRun({ ...out, by, only, code: text })
    const bad = out.tests.find((t) => t.status !== 'right')
    if (bad && !only) setChosen(bad.name)
    if (kind === 'submit' && !only && out.verdict === 'accepted') markSolved(slug)
    if (!only) now.onRan?.(out, text)
  }, [problem, slug, base, now])
  const onRun = useCallback(() => { if (!now.run?.busy) { if (window.matchMedia('(pointer: coarse)').matches) document.activeElement?.blur(); start('run') } }, [start, now])
  const onSubmit = useCallback(() => start('submit'), [start])
  const onStop = useCallback(() => { stop.current?.abort(); stop.current = null; setRun({ kind: now.run.kind, verdict: 'stopped', tests: [], total: 0, by: {} }) }, [now])
  const onOnly = useCallback((name) => start(now.own.some((t) => t.name === name) || /^Sample \d+$/.test(name) ? 'run' : 'submit', name), [start, now])

  const onFocus = useCallback((is) => { if (is) setRaised(false); onTyping?.(is) }, [onTyping])
  const onChange = useCallback((v) => { setCodes((c) => ({ ...c, [lang]: v })); setNote('') }, [lang])

  const onVersion = useCallback((v) => setPicked((p) => ({ ...p, [lang]: v })), [lang])
  const onReset = useCallback(() => { const { before: old, code: mine, empty: bare } = now; if (old !== null) now.write(old); else now.write(bare, mine) }, [now])
  const onDownload = useCallback(async () => saveFile(`${lang === 'java' ? 'Main' : slug}.${languageOf(lang).ext}`, await savedFile(lang, problem, now.code)), [lang, slug, problem, now])

  const add = () => {
    const { input, ...no } = readAll(call, texts, false)
    if (!input) { setWrong(no); return }
    if (own.length >= LIMITS.ownTests) { setWrong({ wrong: `Up to ${LIMITS.ownTests} own tests.` }); return }
    const n = (own.at(-1)?.n ?? 0) + 1
    setWrong(null); setAdding(false)
    setOwn([...own, { name: `Own ${n}`, n, group: 'own', input }]); setChosen(`Own ${n}`)
  }
  const onRemove = useCallback((t) => { setOwn((list) => list.filter((x) => x.name !== t.name)); setChosen('Sample 1') }, [])
  const onChoose = useCallback((name) => { setAdding(false); setChosen(name) }, [])

  // The service for Java and C++ has no room for the largest inputs: then the list has the names and sizes it really ran.
  const by = run?.by
  const rows = useMemo(() => {
    const ran = run && !run.busy && run.kind === 'submit' && !run.only && run.tests.length ? run.tests : null
    const list = ran?.some((t) => !base.some((b) => b.name === t.name)) ? ran : base, head = list.filter((t) => t.group === 'sample'), rest = list.filter((t) => t.group !== 'sample')
    return [...head, ...own, ...rest].map((t) => (by?.[t.name] ? { ...t, ...by[t.name] } : t))
  }, [base, own, run, by])

  const errorLine = run && !run.busy && run.code === code ? run.fault?.line ?? run.by?.[chosen]?.line : undefined
  const where = entry?.where === 'here' ? 'It runs in your browser, nothing is sent.' : entry?.where === 'service' ? 'Java and C++ are sent to an outside service that compiles and runs them. Leave out anything private.' : 'It runs on our server, in a room of its own that is gone afterwards.'
  const form = adding && (
    <div className="alg-own">
      <h4>A test of your own</h4>
      <Fields problem={problem} texts={texts} onChange={(t) => { setTexts(t); setWrong(null) }} wrong={wrong} onEnter={add}><Button htmlType="submit" className="!min-h-[48px]">Add</Button></Fields>
    </div>
  )
  return (
    <div className="alg-panel" style={{ '--low': low }}>
      <Bar lead={lead} now={now} langs={langs} lang={lang} onLang={onLang} version={version} versions={versions} onVersion={onVersion} untouched={code === empty} back={before !== null} onDownload={onDownload} onReset={onReset} />

      {extra && <details className="alg-extra"><summary>Already there for your solution</summary><CodeView code={extra} lang={lang} label="Already there for your solution" /></details>}
      <Editor key={lang} ref={editor} value={code} lang={lang} label={`Your solution in ${languageOf(lang).name}`} errorLine={errorLine} onChange={onChange} onRun={onRun} onRefuse={setNote} onFocus={onFocus} />
      <Keys editor={editor} onRun={onRun} />

      <Divider flat label="Code and tests" name="--low" value={low} usual={USUAL.low} least={0.16} most={0.72} onDone={(x) => { setLow(x); keepDesk({ low: x }) }} />
      <div className="alg-outcome" data-raised={raised || undefined}>
        <Verdict run={run} problem={problem} lang={lang} version={version} samples={examples.length} total={total} next={next} raised={raised} onRaise={setRaised} />
        <Tests id={`${id}test`} problem={problem} lang={lang} run={run} rows={rows} open={open} chosen={chosen} onChoose={onChoose} onOnly={onOnly} onRemove={onRemove} onSolution={onSolution} adding={adding} onAdding={setAdding} form={form} />
      </div>

      <Go dock={dock} note={note} where={where} busy={!!run?.busy} onRun={onRun} onSubmit={onSubmit} onStop={onStop} />
    </div>
  )
})
