// Masyu rules: one loop through the middles of cells. It runs straight through a
// white pearl and turns in the cell before or after it. It turns on a black
// pearl and runs straight through the next cell on both sides.
import pickFresh from '../../../components/arcade/puzzle/pickFresh.js'
import { count, take } from '../../../components/arcade/puzzle/loop/bank.js'
import { across, grid, LINE, outline, trace } from '../../../components/arcade/puzzle/loop/grid.js'
import { canMeet, isMet, makeModel } from '../../../components/arcade/puzzle/loop/solver.js'
import BANK from './bank.js'

export const NONE = 0, WHITE = 1, BLACK = 2

// `depth`: how many steps ahead a player must look. `over`: a puzzle that gives
// way at this depth is too easy for the level. The rest shapes the bank.
const mixed = (least) => (clues) => [WHITE, BLACK].every((kind) => clues.filter((k) => k === kind).length >= least)
export const LEVELS = {
  Easy: { n: 6, depth: 1, looks: 4, keep: 9, good: mixed(2) },
  Medium: { n: 8, depth: 4, over: 1, looks: 30, good: mixed(3) },
  Hard: { n: 9, depth: 8, over: 4, looks: 60, good: mixed(3) },
}
export const loopSize = (n) => n - 1
export const board = (n) => grid(n, n)

// The edges a pearl has a say in: the four around it, then the next one on in each direction.
const reach = (g, v) => {
  const near = g.out[v]
  return [...near, ...near.map((e, d) => (e < 0 ? -1 : g.out[across(g, e, v)][d]))]
}
const fits = (kind, on) => {
  const used = [0, 1, 2, 3].filter((d) => on[d])
  if (used.length !== 2) return false
  const straight = used[1] - used[0] === 2, runsOn = used.filter((d) => on[d + 4]).length
  return kind === WHITE ? straight && runsOn < 2 : !straight && runsOn === 2
}
const WAYS = [NONE, WHITE, BLACK].map((kind) => Array.from({ length: 256 }, (_, m) => Array.from({ length: 8 }, (_, i) => (m >> i) & 1)).filter((on) => fits(kind, on)))

function pearl(g, cell, kind) {
  const all = reach(g, cell), here = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => all[i] >= 0)
  const ok = WAYS[kind].filter((on) => all.every((e, i) => e >= 0 || !on[i])).map((on) => here.reduce((m, i, k) => m | (on[i] << k), 0))
  return { cell, kind, all, edges: here.map((i) => all[i]), ok }
}
export const cluesOf = (n, lines) => board(n).out.map((_, v) => {
  const on = reach(board(n), v).map((e) => e >= 0 && lines[e] === LINE)
  return fits(WHITE, on) ? WHITE : fits(BLACK, on) ? BLACK : NONE
})

const models = new WeakMap()
export function model(puzzle) {
  const g = board(puzzle.n)
  if (!models.has(puzzle)) models.set(puzzle, makeModel(g, puzzle.clues.flatMap((kind, cell) => (kind ? [pearl(g, cell, kind)] : []))))
  return models.get(puzzle)
}

export function open(mode, id, way) {
  const { n } = LEVELS[mode], [inside, shown] = take(BANK[mode], n - 1, n, id, way)
  const answer = outline(n - 1, inside)
  return { n, clues: cluesOf(n, answer).map((kind, i) => (shown[i] ? kind : NONE)), answer }
}
export const size = (mode) => count(BANK[mode], LEVELS[mode].n - 1, LEVELS[mode].n)
export const deal = (mode, random = Math.random) => open(mode, pickFresh('masyu', mode, size(mode), random), Math.floor(random() * 8))
export const start = ({ n }) => new Array(board(n).size).fill(0)
export const solved = (puzzle, marks) => trace(board(puzzle.n), marks).single && model(puzzle).clues.every((rule) => isMet(rule, marks))

// Per cell: 'met', 'broken' or ''. A white pearl is met once its turn is drawn too.
export function states(puzzle, marks) {
  const g = board(puzzle.n), list = new Array(puzzle.clues.length).fill('')
  const turns = ({ cell, all }, d) => marks[all[d]] === LINE && marks[all[d + 4]] !== LINE && g.out[across(g, all[d], cell)].filter((e) => marks[e] === LINE).length === 2
  for (const rule of model(puzzle).clues) {
    const met = isMet(rule, marks) && (rule.kind === BLACK || [0, 1, 2, 3].some((d) => turns(rule, d)))
    list[rule.cell] = met ? 'met' : canMeet(rule, marks) ? '' : 'broken'
  }
  return list
}

const NAMES = ['up', 'right', 'down', 'left']
const KIND = ['no pearl', 'white pearl', 'black pearl']
// A cell in words, for a screen reader.
export const say = ({ n, clues }, marks, i) => {
  const arms = NAMES.filter((_, d) => marks[board(n).out[i][d]] === LINE)
  return `${KIND[clues[i]]}, ${arms.length ? `chain ${arms.join(' and ')}` : 'no chain'}`
}
export const words = {
  point: 'cell',
  clues: 'pearls',
  line: 'chain',
  one: 'chain',
  the: 'the chain',
  edge: 'side',
  idle: 'Drag from cell to cell to lay the chain. Tap between two cells for a piece, again for pins.',
  crowd: 'A necklace never branches: no more than two pieces at a cell.',
  early: 'This necklace is closed, but it is not the whole answer yet.',
  won: 'The necklace is closed, and every pearl is on it.',
  clue: ({ kind, all }, moves, marks) => {
    const of = (mark, from) => [0, 1, 2, 3].filter((d) => moves.some(([e, m]) => e === all[d + from] && m === mark))
    const near = of(LINE, 0), shut = of(2, 0), runs = of(LINE, 4)
    if (kind === WHITE) {
      if (near.length) return `The chain goes straight through a white pearl, so here it runs ${near[0] % 2 ? 'left to right' : 'up and down'}.`
      if (shut.length) return 'The chain goes straight through a white pearl, and this way is blocked.'
      return 'The chain turns just beside a white pearl. One side runs straight, so the other must turn.'
    }
    if (near.length) return `The chain turns on a black pearl and needs two clear steps each way, so it goes ${near.map((d) => NAMES[d]).join(' and ')}.`
    if (runs.length) return 'The chain turns on a black pearl, then runs straight through the next cell.'
    if (shut.some((d) => marks[all[(d + 2) % 4]] === LINE)) return 'The chain turns on a black pearl, so it cannot carry straight on.'
    return `The chain needs two clear steps from a black pearl, and there is no room going ${shut.map((d) => NAMES[d]).join(' or ')}.`
  },
  fail: ({ kind }) => `the marked ${kind === WHITE ? 'white' : 'black'} pearl could not be passed`,
}
