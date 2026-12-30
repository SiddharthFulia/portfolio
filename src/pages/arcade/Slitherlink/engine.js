// Slitherlink rules: one loop along the edges between dots, and each number says
// how many of its cell's four sides the loop uses.
import pickFresh from '../../../components/arcade/puzzle/pickFresh.js'
import { count, take } from '../../../components/arcade/puzzle/loop/bank.js'
import { grid, LINE, outline, trace } from '../../../components/arcade/puzzle/loop/grid.js'
import { canMeet, isMet, makeModel } from '../../../components/arcade/puzzle/loop/solver.js'
import BANK from './bank.js'

// `depth`: how many steps ahead a player must look. `over`: a puzzle that gives
// way at this depth is too easy for the level. The rest shapes the bank.
export const LEVELS = {
  Easy: { n: 5, depth: 0, looks: 0, keep: 13, paired: true },
  Medium: { n: 7, depth: 4, over: 2, looks: 40, paired: true },
  Hard: { n: 8, depth: 8, over: 5, looks: 70, paired: true },
}
export const NONE = -1
export const loopSize = (n) => n
export const board = (n) => grid(n + 1, n + 1) // an n x n puzzle has n + 1 dots a side

// The sides of a cell, clockwise from the top.
export const sides = (n, cell) => {
  const { out } = board(n), dot = Math.floor(cell / n) * (n + 1) + (cell % n)
  return [out[dot][1], out[dot + 1][2], out[dot + n + 1][1], out[dot][2]]
}
const drawn = (n, cell, marks) => sides(n, cell).filter((e) => marks[e] === LINE).length
const WAYS = [0, 1, 2, 3].map((k) => Array.from({ length: 16 }, (_, m) => m).filter((m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + (m >> 3) === k))

export const cluesOf = (n, lines) => Array.from({ length: n * n }, (_, cell) => drawn(n, cell, lines))

const models = new WeakMap()
export function model(puzzle) {
  if (!models.has(puzzle)) models.set(puzzle, makeModel(board(puzzle.n), puzzle.clues.flatMap((k, cell) => (k === NONE ? [] : [{ cell, k, edges: sides(puzzle.n, cell), ok: WAYS[k] }]))))
  return models.get(puzzle)
}

export function open(mode, id, way) {
  const { n } = LEVELS[mode], [inside, shown] = take(BANK[mode], n, n, id, way)
  const answer = outline(n, inside)
  return { n, clues: cluesOf(n, answer).map((k, i) => (shown[i] ? k : NONE)), answer }
}
export const size = (mode) => count(BANK[mode], LEVELS[mode].n, LEVELS[mode].n)
export const deal = (mode, random = Math.random) => open(mode, pickFresh('slitherlink', mode, size(mode), random), Math.floor(random() * 8))
export const start = ({ n }) => new Array(board(n).size).fill(0)
export const solved = (puzzle, marks) => trace(board(puzzle.n), marks).single && model(puzzle).clues.every((rule) => isMet(rule, marks))

// Per cell: 'met', 'broken' or ''. A 0 has nothing to draw, so it is met once crossed out.
export function states(puzzle, marks) {
  const list = new Array(puzzle.clues.length).fill('')
  for (const rule of model(puzzle).clues) list[rule.cell] = !canMeet(rule, marks) ? 'broken' : rule.k ? (isMet(rule, marks) ? 'met' : '') : rule.edges.every((e) => marks[e]) ? 'met' : ''
  return list
}

// The cells a closed loop goes around: every line one passes from the left changes sides.
export function inside(n, marks) {
  const list = []
  for (let i = 0; i < n * n; i++) list.push((marks[sides(n, i)[3]] === LINE) !== !!(i % n && list[i - 1]))
  return list
}

// The first move to show: a 3 beside a 0, which has fence on all its other sides.
export function lesson({ n, clues }, marks) {
  for (const [i, k] of clues.entries()) {
    if (k !== 3) continue
    const own = sides(n, i), off = own.find((e) => clues.some((z, j) => z === 0 && sides(n, j).includes(e)))
    const edges = own.filter((e) => e !== off)
    if (off !== undefined && edges.some((e) => !marks[e])) return { edges, off: [off], cell: i, why: 'A 0 has no fence around it, so the 3 beside it has fence on its other three sides. Drag along them.' }
  }
  return null
}

// A cell in words, for a screen reader.
export const say = ({ n, clues }, marks, i) => `${clues[i] < 0 ? 'no number' : clues[i]}, ${drawn(n, i, marks)} built`

const pieces = (k) => `${k} ${k === 1 ? 'side' : 'sides'}`
export const words = {
  point: 'post',
  clues: 'numbers',
  line: 'fence',
  one: 'fence',
  the: 'the fence',
  edge: 'side',
  idle: 'Drag from post to post to build. Tap a side for fence, again for a cross.',
  crowd: 'A fence never branches: no more than two pieces at a post.',
  early: 'This fence is closed, but it is not the whole answer yet.',
  won: 'The fence is closed. Here come the sheep.',
  clue: ({ k }, moves) => {
    if (!k) return 'A 0 has no fence around it, so all its sides are crossed out.'
    return moves[0][1] === LINE ? `This ${k} needs every side it has left.` : `This ${k} already has fence on ${pieces(k)}, so the others are crossed out.`
  },
  fail: ({ k }) => `the marked ${k} could not have fence on exactly ${pieces(k)}`,
}
