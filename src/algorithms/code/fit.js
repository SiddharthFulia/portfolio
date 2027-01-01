// The public compiler service takes a program of 20 KB and lets it print about 1,000
// letters. Here the tests of a problem are made smaller until they fit into that.
//
//   testsFor(lang, problem, code, tests, answer)   the tests as one program can take them. One that was made smaller
//                                                  has another name, and in `from` the one it had before
import { given } from './langs/shared.js'
import { builder, program } from './programs.js'
import { ROOM, canMark } from './room.js'
import { inputOf } from './tests.js'
import { problemWith } from './values.js'

const FEW = 40
// Another size is another input, and not each one keeps the rules of the task: half of 41 is no whole number, 20 of 12
// entries are not there. Then the sizes near it are tried, first below and then above, and without any the test is left out.
const TRIES = 60
function smaller({ call }, t, least = FEW, share = 0.6) {
  const from = Math.max(least, Math.floor(t.size * share)), below = Math.min(TRIES, from - least + 1)
  for (let i = 0; i < 2 * TRIES; i++) {
    const size = i < below ? from - i : from + i - below + 1
    if (size >= t.size) break
    let input
    try { input = t.make(size) } catch { continue }
    if (!problemWith(call, input, false)) return { ...t, from: t.from ?? t.name, size, input, want: undefined, name: t.name.replace(/size .*/, `size ${size.toLocaleString('en-US')}`) }
  }
  return []
}

// The program holds all its tests. A regular
// input of any length is short in there (code/short.js), so the hardest one often keeps its size.
const SOURCE = 19400
// Where the size is the side of a grid, 40 is still 1,600 cells. Such inputs may get smaller than the others.
const GRID = { letters: 1000, least: 8 }
/** The tests that fit into one program: the one that takes most of it shrinks, until they do. */
export function fitTests(lang, problem, code, tests) {
  const calls = Object.keys(problem.call.takes).find((k) => problem.call.takes[k].type === 'calls'), known = new Map()
  const lettersOf = ({ input }) => given(builder(lang), problem, input).join().length + (calls ? JSON.stringify(input[calls]).length : 0)
  const letters = (t) => known.get(t) ?? known.set(t, lettersOf(t)).get(t)
  // The inputs alone being too long is seen without writing the program.
  const fits = (list) => list.reduce((sum, t) => sum + letters(t), 0) < SOURCE && new TextEncoder().encode(program(lang, problem, code, list.map((t) => t.input), { token: 'xyz' })).length <= SOURCE
  const least = (t) => (t.size > FEW ? FEW : letters(t) > GRID.letters ? GRID.least : Infinity)
  const longest = (some) => some.reduce((a, t) => (letters(t) > (a ? letters(a) : 0) ? t : a), null)
  let list = [...tests]
  for (let round = 0; round < 150; round++) {
    if (fits(list)) return list
    const top = longest(list.filter((t) => t.size > least(t))), out = longest(list.filter((t) => t.group !== 'sample' && t.group !== 'own')) ?? list.at(-1)
    if (top) list = list.flatMap((t) => (t === top ? smaller(problem, t, least(t)) : t))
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
  if (free.some((i) => can(tests[i]) && long[i] > SHOWN.long)) return tests.flatMap((t, i) => (can(t) && long[i] > SHOWN.long ? smaller(problem, t, SHOWN.least, Math.max(0.05, Math.min(0.8, SHOWN.long / long[i]))) : t))
  if (!free.length) return null
  const top = free.reduce((a, i) => (long[i] > long[a] ? i : a))
  return tests.filter((_, i) => i !== top)
}

/** Two tests can come down to the same size. The page knows a test by its name, so the second one gets another, or goes when it is the same input. */
function apart(list) {
  const seen = new Map()
  return list.flatMap((t) => {
    const same = seen.get(t.name) ?? seen.set(t.name, []).get(t.name), input = JSON.stringify(t.input)
    if (same.includes(input) && t.from) return []
    return same.push(input) > 1 ? { ...t, from: t.from ?? t.name, name: `${t.name} (${same.length})` } : t
  })
}

/** The tests as one program can take them, with their right answers. `answer` works those out. */
export async function testsFor(lang, problem, code, tests, answer) {
  const chosen = fitTests(lang, problem, code, tests.map((t) => ({ ...t, input: inputOf(t) })))
  if (!chosen) return null
  let list = await answer(chosen)
  for (let less = fitAnswers(problem, list); less; less = fitAnswers(problem, list)) list = await answer(less)
  return apart(list)
}
