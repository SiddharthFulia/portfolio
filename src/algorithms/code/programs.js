// Whole programs around a solution: the inputs written into the source, and a
// main that calls the solution and prints what came out. One program runs all
// inputs, because the public sandbox allows few requests.
//
//   program(lang, problem, code, inputs, { token })   for the sandbox and the tests
//   program(lang, problem, code, inputs, { wants })   to save: prints answer and expected answer
//   starter(lang, problem)                            an empty solution to fill in
//
// Each answer is a line  @@token number microseconds json   or   @!token number error
// so that what the solution prints itself is not taken for an answer.
import { spell } from '../scene/words.js'
import { languageOf } from './languages.js'
import { given, isClass, snake, some, verbCall, verbs } from './langs/shared.js'

export { snake }
export const program = (lang, problem, code, inputs, more = {}) => languageOf(lang).build({ problem, code, inputs, ...more })
export const starter = (lang, problem) => languageOf(lang).starter(problem)
export const canBuild = (lang) => !!languageOf(lang).build

/** The node classes a solution may use, for the visitor to read. */
export const helpers = (lang, problem) => { const l = languageOf(lang); return l.parts ? some(l, problem, ['tree', 'list']).trim() : '' }

/** For the languages that run in the browser: what to run first, and the expression whose value is the answer. */
export function expression(lang, problem, input) {
  const l = languageOf(lang), args = given(l, problem, input).join(', '), own = lang === 'python' ? snake : (x) => x
  if (!isClass(problem)) return ['', `${own(problem.call.name)}(${args})`]
  const list = verbs(problem, input).map((v) => `it__.${verbCall(l, problem, v, own(v[0]))}`).join(', ')
  return [lang === 'python' ? `it__ = ${problem.call.name}(${args})` : `var it__ = new ${problem.call.name}(${args})`, `[${list}]`]
}
/** The node classes and the converters that such an expression needs. */
export const support = (lang, problem) => some(languageOf(lang), problem, ['tree', 'treeOf', 'list', 'listOf', 'plain'])

/** How a call reads for a person: nums = [3, 8], target = 11. For a class what it is made with, then the calls: room = 3: put(5), get(). */
export function spoken(problem, input) {
  const fields = Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([k]) => `${k} = ${spell(input[k])}`).join(', ')
  if (!isClass(problem)) return fields
  return `${fields && `${fields}: `}${verbs(problem, input).map(([verb, ...args]) => `${verb}(${args.map(spell).join(', ')})`).join(', ')}`
}

/** Reads what the sandbox printed: answers, errors, and the prints of the solution itself. */
export function readPrinted(text, count, token = '') {
  const results = Array(count).fill(null), printed = []
  for (const line of text.split('\n')) {
    const mine = token ? line.slice(2).startsWith(token) : true, rest = line.slice(2 + token.length)
    const ok = mine && line.startsWith('@@') && rest.match(/^ (\d+) (\d+) (.*)$/), bad = mine && line.startsWith('@!') && rest.match(/^ (\d+) (.*)$/)
    if (ok && +ok[1] < count) { let out; try { out = JSON.parse(ok[3]) } catch { out = ok[3] } results[+ok[1]] = { out, ms: +ok[2] / 1000 } } else if (bad && +bad[1] < count) results[+bad[1]] = { error: bad[2] }
    else printed.push(line)
  }
  return { results, printed: printed.join('\n').replace(/\n{2,}/g, '\n').trim() }
}
