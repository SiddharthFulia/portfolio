// Whole programs around a solution: the inputs written into the source, and a
// main that calls the solution and prints what came out. One program runs all
// inputs, because the public sandbox allows few requests.
//
//   program(lang, problem, code, inputs, { token })   for the sandbox and the tests
//   program(lang, problem, code, inputs, { wants })   to save: prints answer and expected answer
//   starter(lang, problem)                            an empty solution to fill in
//
// What such a program prints has to stay short. How it is written: code/room.js.
import { spell } from '../scene/words.js'
import { languageOf } from './languages.js'
import { fieldsOf, given, isClass, snake, some, stays, verbCall, verbs } from './langs/shared.js'

export { snake }
export const program = (lang, problem, code, inputs, more = {}) => languageOf(lang).build({ problem, code, inputs, ...more })
export const starter = (lang, problem) => languageOf(lang).starter(problem)
export const canBuild = (lang) => !!languageOf(lang).build

/** The node classes a solution may use, for the visitor to read. */
export const helpers = (lang, problem) => { const l = languageOf(lang); return l.parts ? some(l, problem, ['tree', 'list']).trim() : '' }

/** For the languages that run in the browser: what to run first, the expression whose value is the answer, and one that names the argument which has changed and should not have. `apart`: all arguments are made before, so that only the call itself is measured. */
export function expression(lang, problem, input, { apart = false } = {}) {
  const l = languageOf(lang), all = given(l, problem, input), args = all.join(', '), own = lang === 'python' ? snake : (x) => x
  const same = apart && !isClass(problem) ? fieldsOf(problem).map(([k]) => k) : stays(problem)
  if (same.length) {
    const keys = fieldsOf(problem).map(([k]) => k), held = (k) => `${k}__`, list = `[${same.map((k) => held(k)).join(', ')}]`, names = JSON.stringify(same)
    const first = keys.flatMap((k, i) => (same.includes(k) ? [`${lang === 'python' ? '' : 'var '}${held(k)} = ${all[i]}`] : [])), call = `${own(problem.call.name)}(${keys.map((k, i) => (same.includes(k) ? held(k) : all[i])).join(', ')})`
    return lang === 'python'
      ? [[...first, `was__ = [json.dumps(plain(x)) for x in ${list}]`].join('\n'), call, `next((k for k, x, w in zip(${names}, ${list}, was__) if json.dumps(plain(x)) != w), None)`]
      : [[...first, `var was__ = ${list}.map((x) => JSON.stringify(plain(x)))`].join(';'), call, `${names}.find((_, i) => JSON.stringify(plain(${list}[i])) !== was__[i])`]
  }
  if (!isClass(problem)) return ['', `${own(problem.call.name)}(${args})`]
  const list = verbs(problem, input).map((v) => `it__.${verbCall(l, problem, v, own(v[0]))}`).join(', ')
  return [lang === 'python' ? `it__ = ${problem.call.name}(${args})` : `var it__ = new ${problem.call.name}(${args})`, `[${list}]`]
}
/** The node classes and the converters that such an expression needs. */
export const support = (lang, problem) => some(languageOf(lang), problem, ['tree', 'treeOf', 'list', 'listOf', 'ringOf', 'plain'])

/** How a call reads for a person: nums = [3, 8], target = 11. For a class what it is made with, then the calls: room = 3: put(5), get(). */
export function spoken(problem, input) {
  const fields = Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([k]) => `${k} = ${spell(input[k])}`).join(', ')
  if (!isClass(problem)) return fields
  return `${fields && `${fields}: `}${verbs(problem, input).map(([verb, ...args]) => `${verb}(${args.map(spell).join(', ')})`).join(', ')}`
}

/** Reads what the sandbox printed (code/room.js):
    { begun, results: [{ out, ms } | { mark, long, ms } | { changed, ms } | { error, kind, line, ms } | null], printed, lost } */
export function readPrinted(text, count, token = '') {
  const results = Array(count).fill(null), from = text.indexOf(`@${token}\n`)
  if (from < 0) return { begun: false, results, printed: '', lost: 0 }
  const lines = text.slice(from).split('\n').slice(1, -1), tenths = (t) => parseInt(t, 36) / 10 // the last line is empty, or was cut off
  let at = 0, printed = '', lost = 0, first
  const next = (r) => { if (at < count) results[at++] = r }
  for (const line of lines) {
    const rest = line.slice(4), ms = tenths(line.slice(1, 4))
    if (/^=[0-9a-z]{3}/.test(line)) { let out; try { out = JSON.parse(rest) } catch { out = rest } next({ out, ms }) } else if (/^#[0-9a-z]{11,}$/.test(line)) next({ mark: rest.slice(0, 7), long: parseInt(rest.slice(7), 36), ms })
    else if (/^~[0-9a-z]{3}\w+$/.test(line)) next({ changed: rest, ms })
    else if (/^![0-9a-z]{3}[dme][0-9a-z]+:/.test(line)) {
      const [, where, said] = rest.match(/^.([0-9a-z]+):(.*)$/)
      first ??= said
      // Only the first one has room for all its words. The same one again is told as that one.
      next({ error: said.length > 11 && first.startsWith(said) ? first : said, kind: rest[0], line: parseInt(where, 36) || undefined, ms })
    } else if (line[0] === '>') printed += `${line.slice(1)}\n`
    else if (line[0] === '<') printed += line.slice(1)
    else if (/^\.[0-9a-z]+$/.test(line)) lost = parseInt(line.slice(1), 36)
  }
  return { begun: true, results, printed, lost }
}
