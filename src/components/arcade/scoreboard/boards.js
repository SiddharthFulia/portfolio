// Which games have a scoreboard and what counts there. The server has the same
// list (services/games/boards.js) with what is possible in each of them; a game
// that stands only here is refused there.
import { CASTS } from '../runner/casts.js'

const number = (v) => v.toLocaleString()
const counted = (one, many) => (v) => `${number(v)} ${v === 1 ? one : many}`
/** 83000 -> 1:23, 83400 -> 1:23.4 */
export const clockOf = (ms) => {
  const tenths = Math.floor(ms / 100), s = Math.floor(tenths / 10)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${tenths % 10 ? `.${tenths % 10}` : ''}`
}
/** '1:23', '01:23' or '83s' in milliseconds; the clocks of the games. */
const msOf = (text) => {
  const [, m = 0, s] = /^(?:(\d+):)?(\d+)s?$/.exec(text) ?? []
  return s === undefined ? null : (Number(m) * 60 + Number(s)) * 1000
}

// What a list is sorted by, and how a result is written. `then`: of two that are
// equal the quicker one stands higher, so its time stands there too.
export const KINDS = {
  points: { column: 'Score', say: number },
  time: { column: 'Time', say: clockOf },
  moves: { column: 'Moves', say: counted('move', 'moves'), then: true },
  strokes: { column: 'Strokes', say: counted('stroke', 'strokes'), then: true },
}

export const MODES = ['Easy', 'Medium', 'Hard']
const plain = ({ score }) => ({ value: Math.floor(Number(score)) || 0 })
const base = { modes: MODES, ends: ['over', 'won'], read: plain }
const points = { ...base, kind: 'points' }
const time = { ...base, kind: 'time', ends: ['won'], read: ({ score }) => { const value = msOf(score); return value === null ? null : { value } } }
// The pencil puzzles say themselves when a result counts (puzzle/usePuzzle.js).
const pencil = { ...time, read: () => null, note: 'What counts is a new puzzle, solved in one go and without hints.' }
const overFewest = { ...pencil, kind: 'moves', column: 'Moves over the fewest', say: (v) => (v ? `+${v}` : 'Fewest'), note: 'What counts is how many moves more than the fewest a new board took, in one go and without hints. Of two the same the quicker one stands higher.' }
const names = (list) => list.map((name, i) => ({ key: String(i + 1), label: name }))
const TESTS = [{ key: 'single', label: 'Single' }, { key: 'sequence', label: 'Average' }, { key: 'stroop', label: 'Stroop' }]

// cast   the name is the figure one runs with
// modes  the difficulties that have a list; [''] when it changes nothing about the
//        levels and all share one
// levels lists for single levels, songs or tests
// ends   the states of GameShell in which a round is over
// read   the result from what the game hands to GameShell: { value, level, seconds },
//        or null when this round does not count
// note   one sentence more in the window
export const BOARDS = {
  'subway-runner': { ...points, cast: 'subway', say: (v) => `${number(v)} m` },
  'temple-runner': { ...points, cast: 'temple', say: (v) => `${number(v)} m` },
  flappy: points,
  'doodle-jump': points,
  'icy-tower': { ...points, column: 'Highest floor' },
  tetris: points,
  twenty48: { ...points, note: 'What counts is the board each difficulty begins with: 3 × 3, 4 × 4 or 5 × 5.' },
  galaga: points,
  'space-invaders': points,
  asteroids: points,
  centipede: points,
  tempest: points,
  defender: points,
  'missile-command': points,
  breakout: points,
  pinball: points,
  pacman: { ...points, ends: ['over'] }, // a cleared maze says 'won', and the round goes on
  frogger: points,
  'bullet-hell': points,

  'tower-defense': { ...points, column: 'Wave', say: (v) => `Wave ${v}` },
  whack: points,
  simon: points,
  'rhythm-tap': { ...points, levels: names(['Neon Pulse', 'Rush Hour', 'Storm Front']), read: ({ score, level }) => ({ value: score, level: String(level)[0] }) },
  'rope-cutter': points,

  golf: { ...base, kind: 'strokes', ends: ['won'], note: 'Nine holes. Of two with as many strokes the quicker one stands higher.' },
  sokoban: { ...base, kind: 'moves', ends: ['won'], modes: [''], levels: Array.from({ length: 20 }, (_, i) => ({ key: String(i + 1), label: String(i + 1), name: `Level ${i + 1}` })), read: ({ score, level }) => (Number(level) ? { value: Number(score) || 0, level: String(level) } : null), note: 'Of two with as many moves the quicker one stands higher.' },
  'lights-out': overFewest,
  'rush-hour': overFewest,

  minesweeper: { ...time, read: ({ score }) => ({ value: Math.max(1000, msOf(score)) }) },
  // With a hint it does not count. The full number of them: 6 on Easy, 3 on Medium.
  sudoku: { ...time, modes: ['Easy', 'Medium'], note: 'Solved without hints. Hard shows no clock, so it has no list.', read: (at) => (at.numbers[0].value === { Easy: 6, Medium: 3 }[at.difficulty] ? time.read(at) : null) },
  slitherlink: pencil,
  nurikabe: pencil,
  masyu: pencil,
  hitori: pencil,
  nonogram: pencil,
  kakuro: pencil,
  'bridges-hashi': pencil,
  reaction: {
    ...time, levels: TESTS, say: (v) => (v < 1000 ? `${v} ms` : `${(v / 1000).toFixed(2)} s`),
    read: ({ score, numbers }) => { const [, n, unit] = /^([\d.]+) (ms|s)$/.exec(score) ?? []; return { value: Math.round(n * (unit === 's' ? 1000 : 1)) || 0, level: { Trials: 'sequence', Correct: 'stroop' }[numbers[0]?.label] ?? 'single' } },
  },
  'mini-rts': { ...time, note: 'The time in which the red castle fell.', read: ({ numbers }) => ({ value: msOf(numbers.find((n) => n.label === 'Time').value) }) },
}

export const PEOPLE = [...CASTS.subway, ...CASTS.temple]
export const nameOf = (id) => PEOPLE.find((p) => p.id === id)?.name ?? ''
/** Who one can be in a game: the five one runs with, else all ten. */
export const peopleOf = (board) => CASTS[board.cast] ?? PEOPLE

/** What a visitor picks for a round, and what is therefore sent with it. */
export const pickOf = (board) => (board.modes[0] ? 'difficulty' : 'level')
export const columnOf = (board) => board.column ?? KINDS[board.kind].column
export const sayValue = (board, value) => (board.say ?? KINDS[board.kind].say)(value)
/** What the lists are sorted by, the lowest first, as on the server. */
export const rankOf = (kind, { value, seconds }) => (kind === 'points' ? -value : kind === 'time' ? value : value * 100_000 + seconds)
