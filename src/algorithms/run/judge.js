// One press on Run or Submit: every test gets one result, and one sentence says
// how it went.
//
//   judge({ lang, problem, code, tests, onTest, onLoad, signal })
//     → { tests: [{ ...test, status, got, want, long, changed, ms, line, text, printed }], fault, stopped, passed }
//     changed   the argument that should have stayed as it was: then the answer counts as wrong
//     long   letters of a wrong answer that found no room in what the sandbox prints
//
// status  right · wrong · slow · error · loud (printed too much) · skipped
import { languageOf, withoutMarks } from '../code/languages.js'
import { isRight } from '../code/tests.js'
import { testsFor } from '../code/fit.js'
import { canMark } from '../code/room.js'
import { runHere } from './here.js'
import { runThere } from './server.js'
import { LIMITS, limitsOf } from './limits.js'

// What the right answers are is worked out by our own last approach, which has
// passed all tests before it was published. Once for each test and visit.
const known = new WeakMap()
async function answers(problem, tests, signal) {
  const of = known.get(problem) ?? known.set(problem, new Map()).get(problem)
  const key = (t) => `${t.group} ${t.name} ${t.group === 'own' ? JSON.stringify(t.input) : ''}`
  const open = tests.filter((t) => t.want === undefined && !of.has(key(t)))
  if (open.length) {
    const { results } = await runHere({ lang: 'js', problem, code: withoutMarks(problem.approaches.at(-1).code.js).text, inputs: open.map((t) => t.input), signal })
    results.forEach((r, i) => { if (r?.text !== undefined) of.set(key(open[i]), JSON.parse(r.text)) })
  }
  return tests.map((t) => (t.want === undefined ? { ...t, want: of.get(key(t)) } : t))
}

export async function judge({ lang, problem, code, tests, onTest, onLoad, signal }) {
  const here = languageOf(lang).runs === 'here'
  if (code.length > LIMITS.code) return { tests: [], fault: { fault: 'large' } }
  const worked = async (some) => (signal?.aborted ? some.map((t) => ({ ...t, want: null })) : answers(problem, some, signal))
  const list = here ? await worked(tests) : await testsFor(lang, problem, code, tests, worked)
  if (!list) return { tests: [], fault: { fault: 'full' } }
  if (signal?.aborted) return { tests: [], stopped: true }
  const verdict = (t, r) => {
    if (!r) return { ...t, status: 'skipped' }
    const { text, value, fault, mark, ...rest } = r
    if (fault) return { ...t, ...rest, text, fault, status: fault === 'slow' || fault === 'ended' ? 'slow' : fault === 'loud' ? 'loud' : 'error' }
    if (r.changed && value === undefined && text === undefined) return { ...t, ...rest, status: 'wrong' }
    if (mark !== undefined) {
      if (!canMark(problem)) return { ...t, ...rest, status: 'loud', fault: 'long' }
      if (t.want === undefined) return { ...t, ...rest, status: 'unknown' }
      const right = isRight(problem, { mark }, t.want)
      return { ...t, ...rest, ...(right && { got: t.want }), status: right ? 'right' : 'wrong' }
    }
    let got = value
    if (text !== undefined) try { got = JSON.parse(text) } catch { return { ...t, ...rest, status: 'error', fault: 'error', text: 'The answer could not be read' } }
    return { ...t, ...rest, got, status: t.want === undefined ? 'unknown' : isRight(problem, { out: got }, t.want, t.input) && !r.changed ? 'right' : 'wrong' }
  }
  const run = here ? runHere : runThere
  const out = await run({ lang, problem, code, inputs: list.map((t) => t.input), signal, onLoad, onTest: (i, r) => onTest?.(i, verdict(list[i], r), list.length) })
  const judged = list.map((t, i) => verdict(t, out.results[i]))
  return { tests: out.fault ? [] : judged, fault: out.fault, stopped: out.stopped, printed: out.printed, passed: !out.fault && !out.stopped && judged.every((t) => t.status === 'right') }
}

const inA = (s) => (s < 90 ? `${Math.ceil(s)} seconds` : s < 5400 ? `${Math.ceil(s / 60)} minutes` : `${Math.ceil(s / 3600)} hours`)
/** The sentence of the server, and when to come back if it does not say so itself. */
const refused = (text, wait) => `${text || 'The compiler service takes no more runs right now.'}${wait && !/\b(again|next|wait)\b/i.test(text) ? ` Try again in ${inA(wait)}.` : ''} JavaScript and Python run in your browser as often as you like.`

/** One plain sentence for what stopped a run. */
export function faultSaid({ fault, text, line, wait }, lang) {
  const at = line ? ` in line ${line}` : '', seconds = limitsOf(null, lang).time / 1000
  switch (fault) {
    case 'slow': return `Stopped after ${seconds} seconds${at}. Is there a loop that never ends?`
    case 'ended': return `It ended here without an answer: too slow, too much memory, or a crash.${text ? ` ${text}` : ''}`
    case 'loud': return 'Stopped: it printed or returned too much.'
    case 'late': return 'The compiler service took all of its 3 seconds before the first test began. Press again.'
    case 'long': return 'The answer is too long: the compiler service has room for about 1,000 letters in all tests together.'
    case 'deep': return `The calls went too deep${at}. Is the case missing that ends them?`
    case 'memory': return `It ran out of memory${at}.`
    case 'spelling': return `This cannot be read${at}: ${text}`
    case 'compile': return `It does not compile${at}.`
    case 'missing': return 'The function from the task is not there. Keep its name as it is in the empty solution.'
    case 'large': return `The code may have up to ${LIMITS.code / 1024} KB.`
    case 'full': return 'The code and the samples together are too long for the compiler service, which takes 20 KB.'
    case 'unready': return 'Python could not be loaded. Check the connection and try again, or use JavaScript, which needs nothing.'
    case 'refused': return refused(text, wait)
    case 'away': return 'The compiler service does not answer right now. JavaScript and Python run in your browser.'
    case 'crash': return `The program crashed.${text ? ` ${text}` : ''}`
    default: return `${text || 'Something went wrong'}${at}`
  }
}
