// Runs JavaScript and Python of a visitor in their own browser:
//
//   runHere({ lang, problem, code, inputs, onTest, onLoad, signal, limit, fine })
//     → { results: [{ text, changed, ms, printed } or { fault, text, line, ms, printed }], fault, stopped }
//
//   limit   ms for one call, else that of the problem
//   fine    false: a call that is over in no time is not timed again for a better number
//
// The code runs in a cage (src/lib/cage.js). When its time is up the cage is taken
// away, and the worker with it. The page itself never runs a line of it.
//
// The time of a test is that of the call alone, on this computer. What takes longer than
// the limit is too slow; up to half of it more, at most a second, is waited for, because
// something else may have been in the way: then it runs once more and the better one counts.
import guardSource from '../code/guard.js?raw'
import { snake, support } from '../code/programs.js'
import { fieldsOf, isClass, stays } from '../code/langs/shared.js'
import { openCage } from '../../lib/cage.js'
import harness from './harness.py?raw'
import jsWorker from './js-worker.js?raw'
import { LIMITS, limitsOf } from './limits.js'
import { pyodideFiles } from './pyodide-files.js'
import pythonWorker from './python-worker.js?raw'

function place(source, data, files) {
  const box = { gone: false, hear: null, tell: (m) => end.tell(m), end() { box.gone = true; end() } }
  let end
  box.ready = new Promise((ok, no) => {
    const late = setTimeout(() => no(new Error('late')), 60000)
    box.hear = (said) => { clearTimeout(late); if (said?.kind === 'ready') ok(box); else no(new Error(said?.text)) }
    end = openCage(source, data, (said) => box.hear?.(said), files)
  })
  return box
}

/* ── Python stays loaded between two runs ── */
let kept = null
async function python(onLoad) {
  if (kept && !kept.gone) return kept.ready
  const files = await pyodideFiles(onLoad)
  onLoad?.(1)
  kept = place(pythonWorker, { harness, memory: LIMITS.python }, files)
  return kept.ready
}
export const dropPython = () => { kept?.end(); kept = null }

const jobs = {
  js: (problem, code, inputs, more) => ({ code, guard: guardSource.replace(/^export /gm, ''), support: support('js', problem), call: callOf(problem, (x) => x), inputs, output: LIMITS.output, answer: LIMITS.answer, ...more }),
  python: (problem, code, inputs, more) => ({ job: JSON.stringify({ code, support: support('python', problem), call: callOf(problem, snake), inputs, output: LIMITS.output, answer: LIMITS.answer }), count: inputs.length, ...more }),
}
function callOf(problem, own) {
  const { call } = problem
  return {
    name: isClass(problem) ? call.name : own(call.name), takes: fieldsOf(problem), stays: stays(problem),
    ...(isClass(problem) && { calls: Object.keys(call.takes).find((k) => call.takes[k].type === 'calls'), does: Object.fromEntries(Object.keys(call.does).map((v) => [v, own(v)])) }),
  }
}

// How long the page waits before it takes the worker away, in ms. Python stops itself first and can then name the line.
const HARD = { js: 100, python: 900 }, OURS = 15000, FINE = 1500, LINE = 500
/** Until when a call may run: what is over the limit by less gets a second try. */
const most = (limit) => limit + Math.min(limit / 2, 1000)

/** One worker, from the test `from` on. → { next: where another one goes on, late: the test at which it was taken away } or what ends it all */
async function stretch({ lang, problem, code, inputs, from, limit, fine, careful, submit, results, hear, onLoad, signal }) {
  let box
  try { box = lang === 'python' ? await python(onLoad) : await place(jsWorker).ready } catch (e) { if (lang === 'python') dropPython(); return { fault: { fault: 'unready', text: e?.message } } }
  if (signal?.aborted) { if (lang !== 'python') box.end(); return { stopped: true } }

  // Only messages with this word count. It is made for this run and reaches the
  // worker through the port, before a line of the visitor's code has run.
  const token = Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(36)).join('')
  return new Promise((done) => {
    let at = from - 1, began = 0, before, timer, held = null
    const finish = (out, hard = lang !== 'python') => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
      if (hard) box.end()
      if (hard && box === kept) kept = null
      else box.hear = null
      done(out)
    }
    const stop = () => finish({ stopped: true }, true)
    const watch = (ms, then) => { clearTimeout(timer); timer = setTimeout(then, ms) }
    const tell = (i, result) => { results[i] = result; hear?.(i, result) }
    const late = () => { if (at >= from) tell(at, { fault: before ? 'slow' : 'cut', ms: before ?? performance.now() - began }); finish({ late: at }, true) }
    // It had its answer, and only the better number was missing.
    const enough = () => { tell(held.i, held.result); finish({ next: held.i + 1 }, true) }
    signal?.addEventListener('abort', stop)
    box.hear = (data) => {
      if (data?.token !== token) return
      const { token: _, kind, i, ...result } = data
      if (kind === 'whole') finish({ fault: result }, lang !== 'python' || result.dead)
      else if (kind === 'start') { at = i < 0 ? from - 1 : from + i; began = performance.now(); before = result.again; watch(most(limit) + HARD[lang], late) } else if (kind === 'time') { held.result.ms = result.ms; tell(held.i, held.result); held = null; watch(OURS, late) } else if (kind === 'done') {
        const { more, ...rest } = result
        if (more) { held = { i: from + i, result: rest }; watch(FINE, enough); return }
        tell(from + i, rest)
        if (rest.dead) finish({}, true); else { at = from + i + 1; began = performance.now(); watch(OURS, late) }
      } else if (kind === 'end') finish({})
    }
    watch(OURS, late)
    box.tell({ token, ...jobs[lang](problem, code, inputs.slice(from), { limit, most: most(limit), fine, careful, submit }) })
  })
}

export async function runHere({ lang, problem, code, inputs, onTest, onLoad, signal, limit = limitsOf(problem, lang).time, fine = true, submit = false }) {
  const results = Array(inputs.length).fill(null)
  if (code.length > LIMITS.code) return { results, fault: { fault: 'large' } }
  const whole = new AbortController(), stop = () => whole.abort(), all = setTimeout(stop, LIMITS.whole)
  signal?.addEventListener('abort', stop)
  const run = { lang, problem, code, inputs, limit, submit, results, hear: onTest, onLoad, signal: whole.signal }
  try {
    let out = {}
    for (let from = 0, first = fine; from < inputs.length; first = false) {
      out = await stretch({ ...run, from, fine: first })
      if (out.next === undefined) break
      from = out.next
    }
    if (out.stopped && !signal?.aborted) {
      const at = results.findIndex((r) => !r)
      results[at] = { fault: 'whole', ms: null }
      onTest?.(at, results[at])
      return { results }
    }
    if (out.late === undefined || lang !== 'js') return { results, ...(out.late === -1 && { fault: { fault: 'cut' } }), ...(out.fault && { fault: out.fault }), ...(out.stopped && { stopped: true }) }
    // The page had to end it, so nobody knows where it was. Once more, with a look at the clock in every loop.
    const { late } = out, again = [], { fault } = await stretch({ ...run, inputs: [inputs[Math.max(0, late)]], from: 0, limit: LINE, careful: true, results: again, hear: null })
    const line = late < 0 ? fault?.line : again[0]?.fault === 'slow' ? again[0].line : undefined
    if (late < 0) return { results, fault: { fault: 'cut', line } }
    results[late] = { ...results[late], line }
    return { results }
  } finally { clearTimeout(all); signal?.removeEventListener('abort', stop) }
}
