// The tests of a problem, like on a judge:
//
//   samples   the examples of the page
//   named     `cases` of the file: empty, one element, all equal, largest values
//   small     a few from `random`, to find what nobody thought of
//   large     from `random` and `worst` with the sizes in `large`
//
// The numbers behind "random" are always the same, so a test that failed fails again.
import { dice } from './values.js'
import { program } from './programs.js'

const SMALL = 6

/** [{ name, group, input, want?, make?, size? }], without the answers that have to be worked out. */
export function testsOf(problem) {
  const { examples, cases = [], large = [], random, worst } = problem
  return [
    ...examples.map((e, i) => ({ name: `Sample ${i + 1}`, group: 'sample', input: e.in, want: e.out })),
    ...cases.map((c) => ({ name: c.name, group: 'named', input: c.in })),
    ...Array.from({ length: SMALL }, (_, i) => ({ name: `Random ${i + 1}`, group: 'small', input: random(dice(900 + i)) })),
    ...large.flatMap((n) => [['Random', (k) => random(dice(77), k)], ...(worst ? [['Hardest', worst]] : [])].map(([name, make]) => ({ name: `${name}, size ${n.toLocaleString('en-US')}`, group: 'large', input: make(n), make, size: n }))),
  ]
}

/** How many that are, without making them. */
export const countTests = ({ examples, cases = [], large = [], worst }) => examples.length + cases.length + SMALL + large.length * (worst ? 2 : 1)

function smaller(t) {
  const size = Math.max(40, Math.floor(t.size * 0.6))
  return { ...t, size, input: t.make(size), want: undefined, name: t.name.replace(/size .*/, `size ${size.toLocaleString('en-US')}`) }
}

// The public compiler service takes a program of 20 KB with all tests in it.
const ROOM = 19400
/** The tests that fit into one program: large ones shrink until they do. */
export function fitTests(lang, problem, code, tests) {
  let list = [...tests]
  const size = () => new TextEncoder().encode(program(lang, problem, code, list.map((t) => t.input), { token: 'x'.repeat(12) })).length
  for (let round = 0; round < 60 && size() > ROOM; round++) {
    const top = list.reduce((a, t) => (t.size && t.size > (a?.size ?? 40) ? t : a), null)
    if (top) {
      list = list.map((t) => (t === top ? smaller(t) : t))
    } else if (list.length > problem.examples.length) list = list.slice(0, -1)
    else return null
  }
  return list
}

// It also keeps only the first 60,000 letters of what a program prints, and the answers
// to all tests of one press are one print.
const PRINTS = 50000
/** The same tests with shorter answers, or null when they are short enough. */
export function fitAnswers(tests) {
  const long = tests.map((t) => JSON.stringify(t.want ?? null).length + 40)
  if (long.reduce((a, b) => a + b, 0) <= PRINTS) return null
  const free = tests.map((_, i) => i).filter((i) => tests[i].group !== 'sample' && tests[i].group !== 'own')
  if (!free.length) return null
  const top = tests[free.reduce((a, i) => (long[i] > long[a] ? i : a))]
  return top.size > 40 ? tests.map((t) => (t === top ? smaller(t) : t)) : tests.filter((t) => t !== top)
}
