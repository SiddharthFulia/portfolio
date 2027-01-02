// The tests of a problem, like on a judge:
//
//   samples   the examples of the page
//   hidden    what `hidden` of the file says: special cases, the largest sizes, inputs made
//             to break usual mistakes. Between the small and the large ones stand a few
//             from `random`, to find what nobody thought of
//
//   testsOf(problem, 'run' | 'submit')   in the order they run, see below
//   inputOf(test)                        its input, made now when it is a large one
//   keyOf(test)                          the same for the same input, also when it was made smaller
//   countTests(problem, kind)            how many, without making one
//   slowIn(problem, id)                  the languages in which an approach of the page is too slow
//   isRight(problem, r, want, input)     is this the right answer?
//
// The numbers behind "random" are always the same, so a test that failed fails again.
import { STANDARD } from './languages.js'
import { canMark, markOf } from './room.js'
import { dice, sameAnswer } from './values.js'

const SMALL = 6
const ROLLED = 'Mistakes nobody thought of: a small input, rolled by dice.'
const seedOf = (name) => { let h = 7; for (const c of name) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0; return 1 + (h % 1e6) }

// Files written before `hidden` say the same in `cases` and `large`, without sentences.
const sizes = (name, n, make) => ({ name: `${name}, size ${n.toLocaleString('en-US')}`, size: n, make })
export const hiddenOf = ({ hidden, cases = [], large = [], worst }) => hidden ?? [...cases, ...large.flatMap((n) => [sizes('Random', n, 'random'), ...(worst ? [sizes('Hardest', n, 'worst')] : [])])]

// A program gets its input as text, where -0 is written as 0. Our own solution works on the object and has to see the same number:
// for an angle, -0 and 0 are two different directions.
function noMinusZero(v) {
  if (v && typeof v === 'object') for (const k of Array.isArray(v) ? v.keys() : Object.keys(v)) { const x = v[k]; if (Object.is(x, -0)) v[k] = 0; else if (typeof x === 'object') noMinusZero(x) }
  return v
}

function made(problem, { name, size, make }) {
  const by = make === 'worst' ? (_, n) => problem.worst(n) : make === 'random' ? problem.random : make
  return (n = size) => noMinusZero(by(dice(seedOf(name)), n))
}

/**
 * [{ name, group, input | make, size?, want?, breaks?, catches? }], small ones first.
 *   group     sample · hidden
 *   input     what is small. What is large has `make` instead: make() gives the same input
 *             every time, as a new object, and with `size` make(n) a smaller one
 *   want      only the samples have it, the other answers are worked out by our last approach
 *   breaks    what this test catches, a sentence for the visitor
 *   catches   the wrong answers and approaches of the file that fail on it: "every-pair",
 *             or "every-pair: python, js" when only these languages are too slow for it
 *   near      approaches, written the same way, that take nearly as long there as is allowed:
 *             on one machine they get through, on another they do not. Only the first 806 have it
 */
export function testsOf(problem, kind = 'submit') {
  const samples = problem.examples.map((e, i) => ({ name: `Sample ${i + 1}`, group: 'sample', input: e.in, want: e.out }))
  if (kind === 'run') return samples
  const hidden = hiddenOf(problem), said = ({ name, size, breaks, catches, near }) => ({ name, group: 'hidden', ...(size && { size }), ...(breaks && { breaks }), ...(catches && { catches }), ...(near && { near }) })
  return [
    ...samples,
    ...hidden.filter((h) => !h.make).map((h) => ({ ...said(h), input: h.in })),
    ...Array.from({ length: SMALL }, (_, i) => ({ name: `Random ${i + 1}`, group: 'hidden', breaks: ROLLED, input: problem.random(dice(900 + i)) })),
    ...hidden.filter((h) => h.make).map((h) => ({ ...said(h), make: made(problem, h) })),
  ]
}
export const inputOf = (test) => (test.input ? noMinusZero(test.input) : test.make())
/** What its right answer is kept under. Two tests that were made smaller (code/fit.js) can have the same new name, so it is the old name and the size. */
export const keyOf = (t) => `${t.group} ${t.from ?? t.name} ${t.group === 'own' ? JSON.stringify(t.input) : t.size ?? ''}`

/** How many that are, without making them. */
export const countTests = (problem, kind = 'submit') => problem.examples.length + (kind === 'run' ? 0 : hiddenOf(problem).length + SMALL)

const caught = (entry) => { const [what, langs] = entry.split(/: (?=(?:\w+, )*\w+$)/); return { what, langs: langs ? langs.split(', ') : STANDARD } }
/** What `catches` of a test says about an approach: the languages in which it takes too long there. */
export const slowOn = (test, id, list = test.catches) => (list ?? []).map(caught).filter((c) => c.what === id).flatMap((c) => c.langs)
export const nearOn = (test, id) => slowOn(test, id, test.near ?? [])
/** The languages in which an approach of the page is right but does not get through the largest tests: too slow, or too much memory. */
export const slowIn = (problem, id) => { const on = new Set(hiddenOf(problem).flatMap((h) => slowOn(h, id))); return STANDARD.filter((l) => on.has(l)) }

/** Is it right? `r` is { out } or, for an answer too long to be printed, { mark }. */
export const isRight = (problem, r, want, input) => (r.mark === undefined ? sameAnswer(problem, r.out, want, input) : canMark(problem) && r.mark === markOf(problem, want))
