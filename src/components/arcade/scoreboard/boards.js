// Which games have a scoreboard and what counts there. The server has the same
// list (services/games/boards.js) with what is possible in each of them; a game
// that stands only here is refused there.
import { CASTS } from '../runner/casts.js'

// What a list is sorted by. `more`: the highest first, else the lowest.
export const KINDS = {
  points: { more: true, column: 'Score', say: (v) => v.toLocaleString() },
}

// `cast`: the name is the figure one runs with. `ends`: the states in which a
// round is over, if not both. `note`: one sentence more in the window.
const points = { kind: 'points' }
export const BOARDS = {
  'subway-runner': { ...points, cast: 'subway', unit: ' m' },
  'temple-runner': { ...points, cast: 'temple', unit: ' m' },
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
}

export const MODES = ['Easy', 'Medium', 'Hard']
export const PEOPLE = [...CASTS.subway, ...CASTS.temple]
export const nameOf = (id) => PEOPLE.find((p) => p.id === id)?.name ?? ''
/** Who one can be in a game: the five one runs with, else all ten. */
export const peopleOf = (board) => CASTS[board.cast] ?? PEOPLE

export const sayValue = (board, value) => KINDS[board.kind].say(value) + (board.unit ?? '')
export const isBetter = (board, a, b) => (KINDS[board.kind].more ? a > b : a < b)
