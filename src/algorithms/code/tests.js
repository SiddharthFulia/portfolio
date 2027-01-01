// The tests of a problem, like on a judge:
//
//   samples   the examples of the page
//   hidden    what `hidden` of the file says: special cases, the largest sizes, inputs made
//             to break usual mistakes. Between the small and the large ones stand a few
//             from `random`, to find what nobody thought of
//
//   testsOf(problem, 'run' | 'submit')   in the order they run, see below
//   inputOf(test)                        its input, made now when it is a large one
//   countTests(problem, kind)            how many, without making one
//   slowIn(problem, id)                  the languages in which an approach of the page is too slow
//   isRight(problem, r, want, input)     is this the right answer?
//
// The numbers behind "random" are always the same, so a test that failed fails again.
import { languageOf, STANDARD } from './languages.js'
import { given } from './langs/shared.js'
import { program } from './programs.js'
import { ROOM, canMark, markOf } from './room.js'
import { dice, sameAnswer } from './values.js'

const SMALL = 6
const ROLLED = 'Mistakes nobody thought of: a small input, rolled by dice.'
const seedOf = (name) => { let h = 7; for (const c of name) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0; return 1 + (h % 1e6) }

// Files written before `hidden` say the same in `cases` and `large`, without sentences.
const sizes = (name, n, make) => ({ name: `${name}, size ${n.toLocaleString('en-US')}`, size: n, make })
const hiddenOf = ({ hidden, cases = [], large = [], worst }) => hidden ?? [...cases, ...large.flatMap((n) => [sizes('Random', n, 'random'), ...(worst ? [sizes('Hardest', n, 'worst')] : [])])]

function made(problem, { name, size, make }) {
  const by = make === 'worst' ? (_, n) => problem.worst(n) : make === 'random' ? problem.random : make
  return (n = size) => by(dice(seedOf(name)), n)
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
 */
export function testsOf(problem, kind = 'submit') {
  const samples = problem.examples.map((e, i) => ({ name: `Sample ${i + 1}`, group: 'sample', input: e.in, want: e.out }))
  if (kind === 'run') return samples
  const hidden = hiddenOf(problem), said = ({ name, size, breaks, catches }) => ({ name, group: 'hidden', ...(size && { size }), ...(breaks && { breaks }), ...(catches && { catches }) })
  return [
    ...samples,
    ...hidden.filter((h) => !h.make).map((h) => ({ ...said(h), input: h.in })),
    ...Array.from({ length: SMALL }, (_, i) => ({ name: `Random ${i + 1}`, group: 'hidden', breaks: ROLLED, input: problem.random(dice(900 + i)) })),
    ...hidden.filter((h) => h.make).map((h) => ({ ...said(h), make: made(problem, h) })),
  ]
}
export const inputOf = (test) => test.input ?? test.make()

/** How many that are, without making them. */
export const countTests = (problem, kind = 'submit') => problem.examples.length + (kind === 'run' ? 0 : hiddenOf(problem).length + SMALL)

const caught = (entry) => { const [what, langs] = entry.split(/: (?=(?:\w+, )*\w+$)/); return { what, langs: langs ? langs.split(', ') : STANDARD } }
/** What `catches` of a test says about an approach: the languages in which it takes too long there. */
export const slowOn = (test, id) => (test.catches ?? []).map(caught).filter((c) => c.what === id).flatMap((c) => c.langs)
/** The languages in which an approach of the page is right but too slow for the largest tests. */
export const slowIn = (problem, id) => { const on = new Set(hiddenOf(problem).flatMap((h) => slowOn(h, id))); return STANDARD.filter((l) => on.has(l)) }

const FEW = 40
// Another size is another input, and not each one keeps the rules of the task: some look for the next one that does.
function smaller({ call }, t, least = FEW, share = 0.6) {
  let size = Math.max(least, Math.floor(t.size * share)), input = t.make(size)
  while (size > least && call.valid?.(input)) input = t.make(--size)
  return { ...t, size, input, want: undefined, name: t.name.replace(/size .*/, `size ${size.toLocaleString('en-US')}`) }
}

// The public compiler service takes a program of 20 KB with all tests in it. A regular
// input of any length is short in there (code/short.js), so the hardest one often keeps its size.
const SOURCE = 19400
// Where the size is the side of a grid, 40 is still 1,600 cells. Such inputs may get smaller than the others.
const GRID = { letters: 1000, least: 8 }
/** The tests that fit into one program: the one that takes most of it shrinks, until they do. */
export function fitTests(lang, problem, code, tests) {
  const calls = Object.keys(problem.call.takes).find((k) => problem.call.takes[k].type === 'calls'), known = new Map()
  const lettersOf = ({ input }) => given(languageOf(lang), problem, input).join().length + (calls ? JSON.stringify(input[calls]).length : 0)
  const letters = (t) => known.get(t) ?? known.set(t, lettersOf(t)).get(t)
  // The inputs alone being too long is seen without writing the program.
  const fits = (list) => list.reduce((sum, t) => sum + letters(t), 0) < SOURCE && new TextEncoder().encode(program(lang, problem, code, list.map((t) => t.input), { token: 'xyz' })).length <= SOURCE
  const least = (t) => (t.size > FEW ? FEW : letters(t) > GRID.letters ? GRID.least : Infinity)
  const longest = (some) => some.reduce((a, t) => (letters(t) > (a ? letters(a) : 0) ? t : a), null)
  let list = [...tests]
  for (let round = 0; round < 150; round++) {
    if (fits(list)) return list
    const top = longest(list.filter((t) => t.size > least(t))), out = longest(list.filter((t) => t.group !== 'sample' && t.group !== 'own')) ?? list.at(-1)
    if (top) list = list.map((t) => (t === top ? smaller(problem, t, least(t)) : t))
    else if (list.length > problem.examples.length) list = list.filter((t) => t !== out)
    else return null
  }
  return null
}

// It also lets a program print no more than about 1,000 letters. A mark can stand for most
// answers (code/room.js). Where the page has to see the answer itself, all of them have to fit.
const SHOWN = { long: 90, least: 5 }
/** The same tests with shorter answers, or null when they are short enough. */
export function fitAnswers(problem, tests) {
  if (canMark(problem)) return null
  const long = tests.map((t) => JSON.stringify(t.want ?? null).length), room = ROOM.all - ROOM.prints - ROOM.error - ROOM.end - 5
  if (long.reduce((sum, n) => sum + Math.max(ROOM.least, Math.ceil(n * 1.2) + 5), 0) <= room) return null
  const can = (t) => t.size > SHOWN.least, free = tests.map((_, i) => i).filter((i) => tests[i].group !== 'sample' && tests[i].group !== 'own')
  if (free.some((i) => can(tests[i]) && long[i] > SHOWN.long)) return tests.map((t, i) => (can(t) && long[i] > SHOWN.long ? smaller(problem, t, SHOWN.least, Math.max(0.05, Math.min(0.8, SHOWN.long / long[i]))) : t))
  if (!free.length) return null
  const top = free.reduce((a, i) => (long[i] > long[a] ? i : a))
  return tests.filter((_, i) => i !== top)
}

/** The tests as one program can take them, with their right answers. `answer` works those out. */
export async function testsFor(lang, problem, code, tests, answer) {
  const chosen = fitTests(lang, problem, code, tests.map((t) => ({ ...t, input: inputOf(t) })))
  if (!chosen) return null
  let list = await answer(chosen)
  for (let less = fitAnswers(problem, list); less; less = fitAnswers(problem, list)) list = await answer(less)
  return list
}

/** Is it right? `r` is { out } or, for an answer too long to be printed, { mark }. */
export const isRight = (problem, r, want, input) => (r.mark === undefined ? sameAnswer(problem, r.out, want, input) : canMark(problem) && r.mark === markOf(problem, want))
