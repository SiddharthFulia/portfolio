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

// The public compiler service takes a program of 20 KB with all tests in it.
const ROOM = 19400
/** The tests that fit into one program: large ones shrink until they do. */
export function fitTests(lang, problem, code, tests) {
  let list = [...tests]
  const size = () => new TextEncoder().encode(program(lang, problem, code, list.map((t) => t.input), { token: 'x'.repeat(12) })).length
  for (let round = 0; round < 60 && size() > ROOM; round++) {
    const top = list.reduce((a, t) => (t.size && t.size > (a?.size ?? 40) ? t : a), null)
    if (top) {
      const n = Math.max(40, Math.floor(top.size * 0.6))
      list = list.map((t) => (t === top ? { ...t, size: n, input: t.make(n), want: undefined, name: t.name.replace(/size .*/, `size ${n.toLocaleString('en-US')}`) } : t))
    } else if (list.length > problem.examples.length) list = list.slice(0, -1)
    else return null
  }
  return list
}
