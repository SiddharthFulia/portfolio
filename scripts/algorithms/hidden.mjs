// The hidden tests of a problem (`hidden` in its file, see src/algorithms/code/tests.js),
// held against its own solutions and against the wrong answers in the same file:
//
//   makeTests(p, bad)          its tests with their inputs. Each is made twice and has to come out the same
//   checkReach(p, tests, bad)  the numbers in `limits`, and the smallest and largest of each field, are there
//   claimsOf, timeComplaint    what has to get through does so in every language, what is called too slow is
import { inputOf, nearOn, slowOn, testsOf } from '../../src/algorithms/code/tests.js'
import { STANDARD } from '../../src/algorithms/code/languages.js'
import { problemWith, sameAnswer } from '../../src/algorithms/code/values.js'
import { limitsOf } from '../../src/algorithms/run/limits.js'
import { spell } from '../../src/algorithms/scene/words.js'

/** One of the few small inputs that the page rolls by itself. Nobody wrote it. */
export const rolled = (t) => /^Random \d+$/.test(t.name)
const count = (n) => Math.round(n).toLocaleString('en-US')

/* ── The inputs ── */
// Only the dice they are given: with any others a test that failed could pass the next time.
const withoutChance = (f) => {
  const own = Math.random
  Math.random = () => { throw new Error('takes Math.random. Take r, or a test is another one each time') }
  try { return f() } finally { Math.random = own }
}
const minusZero = (v) => Object.is(v, -0) || (!!v && typeof v === 'object' && Object.values(v).some(minusZero))
export function makeTests(p, bad) {
  const out = []
  let tests = []
  try { tests = withoutChance(() => testsOf(p)) } catch (e) { bad(`random fails: ${e.message}`) }
  for (const t of tests) {
    try {
      const input = withoutChance(() => inputOf(t))
      if (t.make && JSON.stringify(withoutChance(() => t.make())) !== JSON.stringify(input)) bad(`the test “${t.name}” is another one each time it is made`)
      if (minusZero(input)) bad(`the test “${t.name}” holds a -0. A program gets its input as text, where that is a 0, so our own solution could see another number than everybody else`)
      const no = problemWith(p.call, input, false)
      if (no) bad(`the test “${t.name}” is not allowed by call: ${no}`)
      out.push({ ...t, input })
    } catch (e) { bad(`the test “${t.name}” cannot be made: ${e.message}`) }
  }
  const seen = new Map()
  for (const t of out) { const k = JSON.stringify(t.input); if (seen.has(k) && !rolled(t)) bad(`the test “${t.name}” is the same as “${seen.get(k)}”`); seen.set(k, t.name) }
  return out
}

/* ── The limits of the task ── */
// The fewest and most entries and the smallest and largest number of each field
function reachOf({ takes }, inputs) {
  const of = {}
  for (const [key, field] of Object.entries(takes)) {
    const r = { least: Infinity, upTo: -Infinity, min: Infinity, max: -Infinity }
    const walk = (v) => { if (typeof v === 'number') { if (v < r.min) r.min = v; if (v > r.max) r.max = v } else if (Array.isArray(v)) for (const x of v) walk(x) }
    for (const x of inputs) {
      const v = x[key], items = field.type === 'tree' ? v.filter((y) => y !== null) : v.cells ?? v
      if (typeof items === 'string' || Array.isArray(items)) { r.least = Math.min(r.least, items.length); r.upTo = Math.max(r.upTo, items.length) }
      walk(v.cells ?? v)
    }
    of[key] = r
  }
  return of
}
// A place or a number of entries can only be as large as the list it belongs to: then the end of any list will do.
function atTheEnd({ takes }, key, inputs) {
  const most = (v) => (typeof v === 'number' ? v : Array.isArray(v) ? v.reduce((m, x) => Math.max(m, most(x)), -Infinity) : -Infinity), sizeOf = (v) => (typeof v === 'number' ? v : (v.cells ?? v).length)
  return Object.entries(takes).some(([k, f]) => {
    const less = (['int', 'long'].includes(f.type) ? f.max : f.upTo) - takes[key].max
    return k !== key && (less === 0 || less === 1) && inputs.some((x) => most(x[key].cells ?? x[key]) === sizeOf(x[k]) - less)
  })
}
const SAYS = { least: 'at least', upTo: 'up to', min: 'down to', max: 'up to' }
export function checkReach(p, tests, bad) {
  // A sample counts too: whoever hands in an answer has to pass it like all others.
  const own = p.hidden ? tests.filter((t) => !rolled(t)) : tests, inputs = own.map((t) => t.input)
  const of = reachOf(p.call, inputs), there = new Set(Object.values(of).flatMap(Object.values)), which = 'test'
  for (const l of p.limits) {
    if (l.met) { if (!inputs.some((x) => l.met(x))) bad(`no ${which} comes to the limit “${l.is}”`); continue }
    for (const [n] of l.is.matchAll(/-?\d[\d,]*/g)) if (!there.has(+n.replaceAll(',', ''))) bad(`the limit “${l.is}” names ${n}, but no ${which} comes to it`)
  }
  for (const [key, field] of Object.entries(p.call.takes)) for (const f of p.hidden ? Object.keys(SAYS) : ['upTo']) {
    if (field[f] === undefined || of[key][f] === field[f] || !Number.isFinite(of[key][f])) continue
    if (f === 'max' && atTheEnd(p.call, key, inputs)) continue
    bad(`${key} ${f === 'least' || f === 'upTo' ? `has ${SAYS[f]} ${count(field[f])} entries` : `goes ${SAYS[f]} ${count(field[f])}`}, the ${f === 'least' ? 'shortest' : f === 'min' ? 'smallest' : f === 'upTo' ? 'longest' : 'largest'} in a ${which} is ${count(of[key][f])}`)
  }
}

/* ── Time ── */
// The server's processor is about three times slower than this one. So what has to get
// through may take a third of its limit here. In a tight loop it is as fast as this one, and
// while others work here this one is the slower of the two: what is called too slow has to take
// twice its limit here. Anything between is neither, and `near` says so.
export const MARGIN = 3, SURE = 2
/** The tests with a size, and what is claimed about them: [{ way, lang, test, slow, near }]. */
export const claimsOf = (p, tests, langs = STANDARD) => p.approaches.flatMap((a, way) => langs.flatMap((lang) => tests.filter((t) => t.make).map((test) => ({ way, a, lang, test, slow: slowOn(test, a.id).includes(lang), near: nearOn(test, a.id).includes(lang) }))))
// Out of memory, or a recursion that is too deep: it does not get through either, and it is the size that stops it.
const TOO_LARGE = /max_size|length_error|bad_array_new|NegativeArraySize|integer overflow|array size exceeds|array length/i
const tooLarge = (r) => !!r.error && (['memory', 'deep'].includes(r.fault) || TOO_LARGE.test(r.error))
/** What is wrong with one run: r is { out, ms } or { error, late }. Null when all is well. */
export function timeComplaint(p, { a, lang, test, slow, near }, r, want) {
  const { time } = limitsOf(p, lang), last = a === p.approaches.at(-1), at = `${a.id}, ${lang}: “${test.name}”`, most = time / MARGIN
  if (!r) return { late: true, text: `${at} has no answer` }
  if ((slow || near) && tooLarge(r)) return null
  if (r.error && !r.late) return { text: `${at} ends with ${r.error}${!last && tooLarge(r) ? `. Say so in \`catches\` of that test: '${a.id}', or '${a.id}: ${lang}' when other languages get through` : ''}` }
  if (!r.late && want !== undefined && !sameAnswer(p, r.out, want, test.input)) return { text: `${at} gives ${spell(r.out).slice(0, 80)}, not ${spell(want).slice(0, 80)}` }
  if (slow && near) return { text: `${at} stands in \`catches\` and in \`near\`. It can be one of them only` }
  if (near) return null
  if (slow) return r.late || r.ms > SURE * time ? null : { text: `${at} takes ${count(r.ms)} ms, its limit is ${count(time)}, and \`catches\` says it is too slow. Make an input that gives it more work, then a larger one: here it has to take more than ${count(SURE * time)}. Or move ${lang} to \`near\` there` }
  const late = r.late || r.ms > time
  if (late) return { late: true, text: last ? `${at} takes more than the ${count(time)} ms it has` : `${at} takes more than the ${count(time)} ms it has. Say so in \`catches\` of that test: '${a.id}', or '${a.id}: ${lang}' when other languages get through` }
  if (r.ms > most) return { late: true, text: `${at} takes ${count(r.ms)} of ${count(time)} ms. ${last ? `Up to ${count(most)} are safe, because the server is slower` : 'That is neither fast nor slow for sure, because the server is slower: take another size, or say so in `near`'}` }
  return null
}
