// One press on Run or Submit: every test gets one result, and the whole a verdict.
//
//   judge({ lang, version, problem, code, kind, own, only, open, signal, onTest, onLoad, onLine })
//     kind     'run': the samples and `own` [{ name, input }] · 'submit': all tests
//     only     [names]: these tests and no others
//     open     hidden tests show their input, the answers and what was printed
//     onTest   (i, test, count), as soon as one is over
//     onLoad   (0..1) while Python is loaded
//     onLine   { stage: 'queued', position, estimateMs } · { stage: 'compiling' | 'running' } · { stage: 'again' }, the
//              connection is gone for now. With again: true it begins anew: forget the tests told so far
//
//   → { kind, lang, version, verdict, passed, total, ms, memory, compileMs, tests, stopped, fault, where, limits, id, instead }
//     verdict  accepted · wrong · time · memory · error · compile · output · stopped · unknown, null when nothing ran
//     tests    [{ name, group, breaks, size…, status, ms, memory, limit, input, want, got, printed, changed, long, fault, text, line }]
//     status   right · wrong · slow · memory · error · loud · skipped · unknown
//     ms       of the slowest test; memory in MB or null
//     where    'here' in this browser · 'server' ours · 'service' the public compiler service
//     id       its name in the visitor's history, when the server has written it down
//     instead  why the server didn't do it, a sentence, when the browser did it in its place
//     fault    { fault, text, line } that stopped all of it. Words: run/words.js
//
// JavaScript and Python do small tests in the browser, at once. All else is for our server; when
// it is full or away those two go on here. What does the work is loaded with the first press.
import { STANDARD, languageOf, withoutMarks } from '../code/languages.js'
import { inputOf, isRight, keyOf, testsOf } from '../code/tests.js'
import { languagesNow, loadLanguages, notReady, serverLost } from './languages.js'
import { LIMITS, limitsHere, limitsOf } from './limits.js'

let browser = null
const here = () => (browser ??= import('./here.js').catch((e) => { browser = null; throw e }))
/** Python stays loaded between two runs. This lets it go. */
export const dropPython = () => { browser?.then((m) => m.dropPython(), () => {}) }
/** The tests that were made smaller for the last run of a problem, by language: one of them can be asked for alone. */
const smaller = new WeakMap()
const rest = (ms) => new Promise((go) => { setTimeout(go, ms) })

/* ── The right answers ── worked out by our own last approach, which has passed all tests
   before it was published. Once for each test and visit. */
const known = new WeakMap()
async function answers(problem, tests, signal) {
  const of = known.get(problem) ?? known.set(problem, new Map()).get(problem)
  const open = tests.filter((t) => t.want === undefined && !of.has(keyOf(t)))
  if (open.length && !signal?.aborted) {
    const { runHere } = await here(), { results } = await runHere({ lang: 'js', problem, code: withoutMarks(problem.approaches.at(-1).code.js).text, inputs: open.map((t) => t.input), signal, limit: 10_000, fine: false })
    results.forEach((r, i) => { if (r?.text !== undefined) of.set(keyOf(open[i]), JSON.parse(r.text)) })
  }
  return tests.map((t) => (t.want === undefined && of.has(keyOf(t)) ? { ...t, want: of.get(keyOf(t)) } : t))
}
/** The right answer to one test, also to one that has not run, or undefined. */
export const answerOf = async (problem, test, signal) => (await answers(problem, [{ ...test, input: inputOf(test) }], signal))[0].want

/* ── What became of a test ── */
const STATUS = { slow: 'slow', cut: 'slow', whole: 'slow', memory: 'memory', loud: 'loud', long: 'loud' }
function told(problem, t, r, limit) {
  const { input, ...about } = t
  if (!r) return { ...about, input, status: 'skipped', ms: null, memory: null, limit }
  const { text, fault, wrong, ms = null, ...more } = r, form = { ...about, input, ...more, ms, memory: null, limit }
  if (fault) return { ...form, status: STATUS[fault] ?? 'error', fault, ...(text && { text }) }
  if (ms > limit) return { ...form, status: 'slow', fault: 'slow' }
  if (wrong || r.changed) return { ...form, status: 'wrong' }
  if (text === undefined) return { ...form, status: 'unknown' }
  let got
  try { got = JSON.parse(text) } catch { return { ...form, status: 'error', fault: 'unread' } }
  return { ...form, got, status: t.want === undefined ? 'unknown' : isRight(problem, { out: got }, t.want, input) ? 'right' : 'wrong' }
}
/** A hidden test says its name, how it went and what went wrong, and never its input or an answer. The same as from our server. */
const closed = ({ name, group, size, status, ms, memory, limit, fault, text, line, changed }) => ({ name, group, ...(size && { size }), status, ms, memory, limit, ...(fault && { fault }), ...(fault && text && { text }), ...(line && { line }), ...(changed && { changed }) })

const VERDICT = { wrong: 'wrong', slow: 'time', memory: 'memory', error: 'error', loud: 'output' }
function verdictOf(tests, { fault, stopped }) {
  if (stopped) return 'stopped'
  if (fault) return { compile: 'compile', spelling: 'compile', missing: 'compile', slow: 'time', memory: 'memory', error: 'error', crash: 'error', loud: 'output' }[fault.fault] ?? null
  const bad = tests.find((t) => t.status in VERDICT)
  return bad ? VERDICT[bad.status] : tests.length && tests.every((t) => t.status === 'right') ? 'accepted' : 'unknown'
}

/** What went wrong before the first call, like a function that isn't there, belongs to the first test, as on our server. */
const FIRST = /^(missing|error|slow|cut|deep|memory|loud)$/
function atFirst({ fault, results, ...out }) {
  if (!FIRST.test(fault?.fault)) return { ...out, results, fault }
  return { ...out, results: [{ ms: null, ...fault }, ...results.slice(1)] }
}

/* ── The ways a press can go ── */
const NOT_THERE = new Set(['OLD', 'NOT_READY', 'AWAY', 'QUESTION'])
const OTHER = 'The page and our server have different versions of this question right now.'
const INPUT = new Set(['VALIDATION', 'CLIENT_KEY', 'INPUT']) // it would be refused again

export async function judge({ lang, version, problem, code, kind = 'run', own = [], only, open = false, signal, onTest, onLoad, onLine }) {
  const limits = limitsOf(problem, lang), wanted = ({ name }) => !only || only.includes(name)
  const mine = only || kind === 'run' ? own.filter(wanted).map((t) => ({ ...t, group: 'own' })) : []
  let tests = testsOf(problem, only ? 'run' : kind).filter(wanted)
  if (!only) smaller.set(problem, { ...smaller.get(problem), [lang]: [] })
  else if (tests.length + mine.length < only.length) {
    const some = (smaller.get(problem)?.[lang] ?? []).filter(wanted)
    tests = [...some, ...testsOf(problem, 'submit').filter((t) => wanted(t) && !some.some((s) => s.name === t.name))]
  }
  tests.push(...mine)
  const shown = (t) => (open || t.group !== 'hidden' ? t : closed(t))
  const whole = (out) => {
    const ran = out.tests.map((t) => t.ms).filter((ms) => ms !== null)
    return { kind: only ? 'run' : kind, lang, version, verdict: verdictOf(out.tests, out), passed: out.tests.filter((t) => t.status === 'right').length, total: out.tests.length || tests.length, ms: ran.length ? Math.max(...ran) : null, memory: null, compileMs: null, stopped: false, limits, ...out, ...(out.fault && { fault: { limit: (out.limits ?? limits).time, ...out.fault } }), tests: out.tests.map(shown) }
  }
  const no = (fault, more) => whole({ tests: [], fault, where: null, ...more })
  const stopped = () => whole({ tests: [], stopped: true, where: null })
  if (code.length > LIMITS.code) return no({ fault: 'large' })

  const byHere = async (more) => {
    onLine?.({ stage: 'running', ...(more && { again: true }) })
    const { runHere } = await here(), list = await answers(problem, tests.map((t) => ({ ...t, input: inputOf(t) })), signal)
    const may = limitsHere(problem, lang, tests.some((t) => t.group === 'hidden'))
    if (signal?.aborted) return stopped()
    const out = atFirst(await runHere({ lang, problem, code, inputs: list.map((t) => t.input), signal, limit: may.time, submit: kind === 'submit' && !only, onLoad, onTest: (i, r) => onTest?.(i, shown(told(problem, list[i], r, may.time)), list.length) }))
    return whole({ tests: out.fault ? [] : list.map((t, i) => told(problem, t, out.results[i], may.time)), fault: out.fault, stopped: !!out.stopped, printed: out.fault?.printed, where: 'here', limits: may, ...more })
  }
  const byService = async (more) => {
    onLine?.({ stage: 'compiling', ...(more && { again: true }) })
    const service = await import('./service.js'), out = await service.byService({ lang, problem, code, tests, answers: (some) => answers(problem, some, signal), signal })
    const list = out.tests.map((t, i) => told(problem, t, out.results[i], limits.time))
    if (!only && out.tests.length) smaller.set(problem, { ...smaller.get(problem), [lang]: out.tests.filter((t) => t.from) })
    if (!out.fault && !out.stopped) list.forEach((t, i) => onTest?.(i, shown(t), list.length))
    return whole({ tests: out.fault ? [] : list, fault: out.fault, stopped: !!out.stopped, printed: out.printed, where: 'service', ...more })
  }

  const inBrowser = languageOf(lang).runs === 'here', entryNow = () => languagesNow().find((l) => l.id === lang)
  let entry = entryNow()
  const usual = !version || (entry.versions.find((v) => v.id === version)?.default ?? true)
  if (inBrowser && usual && tests.every((t) => t.group !== 'hidden')) return byHere()
  await Promise.race([loadLanguages(), rest(2500)])
  if (signal?.aborted) return stopped()
  entry = entryNow()
  if (entry.where === 'here') return byHere()
  if (entry.where === 'service') return byService()
  if (!entry.ready) return no({ fault: navigator.onLine === false ? 'offline' : entry.soon && !serverLost() ? 'later' : 'away' })
  try {
    const { onServer } = await import('./server.js')
    return await onServer({ problem, lang, version, code, kind, tests, only, open, limits, signal, onTest, onLine })
  } catch (e) {
    if (signal?.aborted) return stopped()
    if (!e?.code) throw e
    if (e.code === 'NOT_READY' || e.code === 'OLD') notReady()
    const instead = e.code === 'QUESTION' ? OTHER : e.message
    if (inBrowser && !INPUT.has(e.code)) return byHere({ instead })
    if (STANDARD.includes(lang) && NOT_THERE.has(e.code)) return byService({ instead })
    return no({ fault: e.code === 'AWAY' && navigator.onLine === false ? 'offline' : e.code === 'AWAY' || e.code === 'OLD' ? 'away' : 'refused', text: e.message, wait: e.retryAfterMs / 1000 || 0 })
  }
}
