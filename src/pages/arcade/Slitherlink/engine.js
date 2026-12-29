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
  Easy: { n: 5, depth: 1, looks: 5, keep: 13, paired: true },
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

const lines = (k) => `${k} ${k === 1 ? 'line' : 'lines'}`
export const words = {
  point: 'dot',
  clues: 'numbers',
  idle: 'Drag from dot to dot to draw. Tap an edge for a line, again for a cross.',
  clue: ({ k }, moves) => {
    if (!k) return 'A 0 has no lines around it, so all its sides are crossed out.'
    return moves[0][1] === LINE ? `This ${k} needs every side it has left.` : `This ${k} already has its ${k === 1 ? 'line' : lines(k)}, so its other sides are crossed out.`
  },
  fail: ({ k }) => `the marked ${k} could not have exactly ${lines(k)}`,
}
