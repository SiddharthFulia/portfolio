// /codex/nurikabe: let the sea into a sandbank until only the numbered islands are left.
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import ShadeDesk from '../../../components/arcade/puzzle/shade/ShadeDesk'
import { isNew } from '../../../components/arcade/puzzle/useCoach'
import * as engine from './engine'
import lagoon, { RIM } from './lagoon'
import makeTide from './tide'
import './nurikabe.css'

const { LAND, SEA } = engine

const RULES = [
  { heading: 'Goal', body: 'Every square is sea or land. Let the water in so that each number sits on its own island of exactly that many squares. When it is right, a boat sails through.' },
  { heading: 'Rules', body: 'Islands never touch by a side; corners are fine.\nEach island holds one number.\nAll the sea is connected.\nThe sea never fills a 2×2 block.' },
  { heading: 'Good first moves', body: 'A 1 has sea on every side. A square between two numbers must be sea. Where three squares of a 2×2 block are sea, the fourth is land. Squares that no number can reach are sea.' },
  { heading: 'Mouse and touch', body: 'Tap a square for sea, tap again for a starfish, once more to clear it. Drag to mark many squares at once, or drag out from a number to lay starfish on its island. The Land button or the right mouse button lays them straight away.\nA starfish is your own note: this stays land. The sea alone solves the puzzle.' },
  { heading: 'Keyboard', body: 'The arrow keys move, Enter lets the water in and X lays a starfish.\nZ undoes, Y redoes, H gives a hint, N deals a new puzzle and R starts this one again.' },
  { heading: 'Difficulty', body: 'Every puzzle has exactly one answer and never needs a guess.\nEasy is 6×6 and every step follows directly from the rules. Medium is 8×8 and now and then asks "what if this were sea?". Hard is 9×9 and asks it more often, and further ahead.' },
]

// The very first lagoon is always the same: a 1 in the open, then squares between islands.
const FIRST = 50
const deal = (mode) => {
  const n = engine.size(mode)
  return isNew('nurikabe') && mode === 'Easy' ? engine.open(mode, pickFresh('nurikabe', mode, n, () => FIRST / n)) : engine.deal(mode)
}

const place = {
  theme: 'lagoon', still: lagoon, live: makeTide,
  sounds: { undo: 'slide', redo: 'slide', clear: 'slide', fresh: 'slide' },
  hear: (sfx, mark, n) => {
    const up = Math.min(n, 10)
    // A wave that runs up the sand, a soft pat on dry sand, water that drains.
    if (mark === SEA) { sfx.noise({ dur: 0.34, gain: 0.11, filterFreq: 520 + up * 45, sweep: 900, filter: 'bandpass', filterQ: 0.7 }); sfx.beep({ freq: 300 + up * 24, type: 'sine', dur: 0.12, gain: 0.07, sweep: 190, delay: 0.03 }) } else if (mark === LAND) sfx.noise({ dur: 0.07, gain: 0.13, filterFreq: 1500 + up * 60, sweep: -700, filter: 'bandpass', filterQ: 0.8 })
    else sfx.noise({ dur: 0.24, gain: 0.08, filterFreq: 1300, sweep: -900, filter: 'bandpass', filterQ: 0.7 })
  },
}

const Wave = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 9c3 0 3-3 6-3s3 3 6 3 3-3 6-3c1.5 0 2.3.7 3 1.500V20H1.500z" fill="#1fb0b8" /><path d="M1.5 9c3 0 3-3 6-3s3 3 6 3 3-3 6-3c1.5 0 2.3.7 3 1.500M2 15c2.6 0 2.6-2.4 5.3-2.400S10 15 12.6 15s2.6-2.4 5.3-2.400c1.6 0 2.6.9 3.6 1.6" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" /></svg>
const Starfish = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.5 6 6.5.6-5 4.2 1.6 6.400L12 16.800l-5.6 3.400L8 13.8 3 9.6 9.5 9z" fill="#f58446" stroke="#f58446" strokeWidth="2" strokeLinejoin="round" /></svg>
const TOOLS = [{ name: 'Sea', icon: <Wave /> }, { name: 'Land', icon: <Starfish /> }]

const label = (p, marks, view, i) => [
  p.clues[i] ? `number ${p.clues[i]}` : ['empty', 'sea', 'land'][marks[i]], view.done[i] && 'finished island', view.faults.some((f) => f.cells.includes(i)) && 'breaks a rule',
].filter(Boolean).join(', ')

const REASON = {
  full: (s) => (s.clue === 1 ? 'A 1 is an island by itself, so there is sea on every side.' : `The ${s.clue} is complete, so there is sea all around it.`),
  joined: () => 'This square touches two islands, and islands stay apart, so it is sea.',
  pool: () => 'With sea here too, these four squares would be a 2×2 block, so it is land.',
  small: (s) => `Without this square the ${s.clue} could not grow to its full size, so it is land.`,
  lonely: () => 'This is the only way for the marked land to reach a number, so it is land.',
  far: () => 'No number is close enough to reach this square, so it is sea.',
  big: (s) => `Land here would make an island bigger than its ${s.clue}, so it is sea.`,
  cut: () => 'The sea has to stay connected, and it can only do that through this square.',
}
const ENDS = {
  full: () => 'an island would grow too big', joined: () => 'two islands would have to touch', pool: () => 'a 2×2 block of sea could not be avoided', small: (s) => `the ${s.clue} would run out of room`,
  lonely: () => 'some land could never reach a number', far: () => 'some land could never reach a number', big: () => 'an island would grow too big', cut: () => 'the sea would be cut in two',
}
const why = (s) => (s.rounds ? `This is ${s.value === SEA ? 'sea' : 'land'}. If it were ${s.value === SEA ? 'land' : 'sea'}, ${ENDS[s.kind](s)}.` : REASON[s.kind](s))

const FAULT = {
  pool: () => 'These four squares make a 2×2 block of sea.',
  joined: () => 'Two islands touch here. Keep sea between them.',
  big: (f) => `This island is already bigger than its ${f.clue}.`,
  small: (f) => `The ${f.clue} has no room left to grow.`,
  lonely: () => 'This land is closed in without a number.',
  cut: () => 'This part of the sea is cut off from the rest.',
}
const status = (view, moves) => (moves ? `${view.islands} of ${view.total} islands finished.` : 'Tap to let the water in. Drag to mark many squares.')
const closing = ({ clues, answer }) => `${clues.filter(Boolean).length} islands in ${answer.filter((v) => v === SEA).length} squares of sea`

export default function Nurikabe() {
  return (
    <ShadeDesk
      slug="nurikabe" title="Nurikabe" goal="Let the sea in. Each number is an island of that many squares." hue="#3fc6c4" rules={RULES} engine={engine} deal={deal}
      place={place} rim={RIM} tools={TOOLS} label={label} fixed={(p, i) => p.clues[i] > 0} why={why} fault={(f) => FAULT[f.kind](f)} status={status}
      won="One sea, and every island the right size." ending={3000} closing={closing} again={['Next lagoon', 'New']}
    />
  )
}
