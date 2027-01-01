// The parts of JUDGE in the form that was agreed, played with what is there today.
// Goes as soon as src/algorithms/run has them.
import { LANGUAGES, languageOf, withoutMarks } from '../code/languages.js'
import { inputOf, testsOf } from '../code/tests.js'
import { faultSaid as said, judge as old } from '../run/judge.js'
import { runHere } from '../run/here.js'

export { dropPython } from '../run/here.js'
export const faultSaid = said
const VERDICTS = { accepted: 'Accepted', wrong: 'Wrong answer', time: 'Time limit exceeded', memory: 'Memory limit exceeded', error: 'Runtime error', compile: 'Compile error', output: 'Output limit exceeded', stopped: 'Stopped' }
export const verdictSaid = (v) => VERDICTS[v] ?? 'Not run'
const STATUS = { right: 'Right', wrong: 'Wrong', slow: 'Too slow', memory: 'Too much memory', error: 'Error', loud: 'Too much output', skipped: 'Not run', unknown: 'Ran' }
export const statusSaid = (s) => STATUS[s]
export const limitsOf = (problem) => ({ time: problem.time ?? 1000, memory: problem.memory ?? 256 })
export const limitSaid = (problem) => { const { time, memory } = limitsOf(problem); return `${time / 1000} s · ${memory} MB` }
export const languagesNow = () => LANGUAGES.filter((l) => l.runs).map((l) => ({ id: l.id, name: l.name, versions: [], ready: true, where: l.runs === 'here' ? 'here' : 'service' }))
export const loadLanguages = async () => languagesNow()

export async function answerOf(problem, test, signal) {
  const { results } = await runHere({ lang: 'js', problem, code: withoutMarks(problem.approaches.at(-1).code.js).text, inputs: [inputOf(test)], signal })
  return results[0]?.text === undefined ? undefined : JSON.parse(results[0].text)
}

const BY = { wrong: 'wrong', slow: 'time', memory: 'memory', error: 'error', loud: 'output', skipped: 'error' }
export async function judge({ lang, problem, code, kind, own = [], only, open, signal, onTest, onLoad, onLine }) {
  const all = testsOf(problem, only ? 'submit' : kind), tests = [...all.filter((t) => !only || only.includes(t.name)).map((t) => ({ ...t, input: inputOf(t) })), ...own.filter((t) => !only || only.includes(t.name)).map((t) => ({ ...t, group: 'own' }))]
  const limit = limitsOf(problem).time, where = languageOf(lang).runs === 'here' ? 'here' : 'service'
  const form = (t) => { const status = t.fault === 'memory' ? 'memory' : t.status, { input, want, got, ...rest } = t; return { ...rest, status, limit, memory: null, ms: t.ms ?? null, ...((open || t.group !== 'hidden') && { input, want, got }) } }
  onLine?.({ stage: where === 'here' ? 'running' : 'compiling' })
  const out = await old({ lang, problem, code, tests, signal, onLoad, onTest: (i, t, n) => onTest?.(i, form(t), n) })
  const list = out.tests.map(form), bad = list.find((t) => t.status !== 'right'), ran = list.map((t) => t.ms).filter((x) => x !== null)
  return { kind, lang, verdict: out.stopped ? 'stopped' : out.fault ? (out.fault.fault === 'compile' || out.fault.fault === 'spelling' ? 'compile' : null) : bad ? BY[bad.status] ?? 'wrong' : 'accepted', passed: list.filter((t) => t.status === 'right').length, total: list.length, ms: ran.length ? Math.max(...ran) : null, memory: null, compileMs: null, tests: list, stopped: !!out.stopped, fault: out.fault, printed: out.printed, where }
}
