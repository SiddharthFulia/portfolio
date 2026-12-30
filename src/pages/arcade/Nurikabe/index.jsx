// /codex/nurikabe: shade the sea around numbered islands.
import ShadeGame from '../../../components/arcade/puzzle/shade/ShadeGame'
import { LAND, SEA, deal, hint, solved, start, survey } from './engine'
import './nurikabe.css'

const RULES = [
  { heading: 'Goal', body: 'Every cell is sea or land. Shade the sea so that each number sits on its own island of exactly that many cells.' },
  { heading: 'Rules', body: 'Islands never touch by a side; corners are fine.\nEach island holds one number.\nAll the sea is connected.\nThe sea never fills a 2×2 block.' },
  { heading: 'Good first moves', body: 'A 1 has sea on every side. A cell between two numbers must be sea. Where three cells of a 2×2 block are sea, the fourth is land. Cells that no number can reach are sea.' },
  { heading: 'Controls', body: 'Tap a cell for sea, tap again for a land dot, once more to clear it. Drag to mark many cells at once, or drag out from a number to dot its island. The right mouse button places a dot straight away.\nOn a keyboard: arrows move, Enter marks, X places a dot, Z undoes, Y redoes, H gives a hint, N deals a new puzzle.\nDots are only notes for you. The sea alone solves the puzzle.' },
  { heading: 'Difficulty', body: 'Easy is 6×6 and every step follows directly from the rules. Medium is 8×8 and now and then asks "what if this were sea?". Hard is 9×9 and asks it more often, and further ahead. Every puzzle has exactly one solution and never needs a guess.' },
]

const engine = { deal, start, solved, survey, hint }
const fixed = (p, i) => p.clues[i] > 0

function face(p, marks, view, i) {
  const { n, clues } = p, clue = clues[i], sea = marks[i] === SEA, sand = view.done[i] === 1
  // Water runs up to more water and to finished islands, sand only to sand.
  const alike = (j) => (sea && marks[j] === SEA) || ((sea || sand) && view.done[j] === 1)
  const bad = view.faults.some((f) => f.cells.includes(i))
  const look = [
    sea ? 'sea' : sand ? 'sand' : marks[i] ? 'land' : 'empty', !clue && marks[i] === LAND && 'dot', bad && 'bad',
    i >= n && alike(i - n) && 'up', i < n * n - n && alike(i + n) && 'down', i % n > 0 && alike(i - 1) && 'left', i % n < n - 1 && alike(i + 1) && 'right',
  ].filter(Boolean).join(' ')
  const label = [clue ? `number ${clue}` : sea ? 'sea' : marks[i] ? 'land' : 'empty', sand && 'finished island', bad && 'breaks a rule'].filter(Boolean).join(', ')
  return { look, text: clue || '', label }
}

const REASON = {
  full: (s) => (s.clue === 1 ? 'A 1 is an island by itself, so there is sea on every side.' : `The ${s.clue} is complete, so there is sea all around it.`),
  joined: () => 'This cell touches two islands, and islands stay apart, so it is sea.',
  pool: () => 'With sea here too, these four cells would be a 2×2 block, so it is land.',
  small: (s) => `Without this cell the ${s.clue} could not grow to its full size, so it is land.`,
  lonely: () => 'This is the only way for the marked land to reach a number, so it is land.',
  far: () => 'No number is close enough to reach this cell, so it is sea.',
  big: (s) => `Land here would make an island bigger than its ${s.clue}, so it is sea.`,
  cut: () => 'The sea has to stay connected, and it can only do that through this cell.',
}
const ENDS = {
  full: () => 'an island would grow too big', joined: () => 'two islands would have to touch', pool: () => 'a 2×2 block of sea could not be avoided', small: (s) => `the ${s.clue} would run out of room`,
  lonely: () => 'some land could never reach a number', far: () => 'some land could never reach a number', big: () => 'an island would grow too big', cut: () => 'the sea would be cut in two',
}
const why = (s) => (s.rounds ? `This is ${s.value === SEA ? 'sea' : 'land'}. If it were ${s.value === SEA ? 'land' : 'sea'}, ${ENDS[s.kind](s)}.` : REASON[s.kind](s))

const FAULT = {
  pool: () => 'These four cells make a 2×2 block of sea.',
  joined: () => 'Two islands touch here. Keep sea between them.',
  big: (f) => `This island is already bigger than its ${f.clue}.`,
  small: (f) => `The ${f.clue} has no room left to grow.`,
  lonely: () => 'This land is closed in without a number.',
  cut: () => 'This part of the sea is cut off from the rest.',
}
const status = (view, moves) => (moves ? `${view.islands} of ${view.total} islands finished.` : 'Tap for sea, again for land. Drag to mark many.')

export default function Nurikabe() {
  return <ShadeGame slug="nurikabe" title="Nurikabe" goal="Shade the sea. Each number is an island of that many cells." rules={RULES} engine={engine} noteName="Dot" face={face} fixed={fixed} why={why} fault={(f) => FAULT[f.kind](f)} status={status} />
}
