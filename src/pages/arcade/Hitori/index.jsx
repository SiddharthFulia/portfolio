// /codex/hitori: shade numbers until none repeats in a row or column.
import ShadeGame from '../../../components/arcade/puzzle/shade/ShadeGame'
import { KEPT, SHADED, deal, hint, solved, start, survey } from './engine'
import './hitori.css'

const RULES = [
  { heading: 'Goal', body: 'Shade cells until no number appears twice in any row or column. Shaded numbers no longer count.' },
  { heading: 'Rules', body: 'Shaded cells never touch by a side; corners are fine.\nThe cells you leave must stay connected, side by side, in one piece.' },
  { heading: 'Good first moves', body: 'In 5 2 5 the middle cell stays, because one of the 5s goes and shaded cells never touch. Of two equal numbers side by side one always stays, so any other equal number in that line goes. Everything beside a shaded cell stays.' },
  { heading: 'Controls', body: 'Tap a cell to shade it, tap again to ring it as staying, once more to clear it. Drag to mark many cells at once. The right mouse button rings a cell straight away.\nOn a keyboard: arrows move, Enter marks, X rings, Z undoes, Y redoes, H gives a hint, N deals a new puzzle.\nRings are only notes for you. Dark numbers still repeat somewhere; paler ones do not.' },
  { heading: 'Difficulty', body: 'Easy is 6×6 and every step follows directly from the rules. Medium is 8×8 and now and then asks "what if this one stayed?". Hard is 9×9 and asks it more often, and further ahead. Every puzzle has exactly one solution and never needs a guess.' },
]

const engine = { deal, start, solved, survey, hint }

function face(p, marks, view, i) {
  const gone = marks[i] === SHADED, stay = marks[i] === KEPT, bad = view.faults.some((f) => f.cells.includes(i))
  const look = [gone ? 'gone' : view.again[i] ? 'again' : 'calm', stay && 'stay', bad && 'bad'].filter(Boolean).join(' ')
  return { look, text: p.nums[i], label: [p.nums[i], gone && 'shaded', stay && 'stays', bad && 'breaks a rule'].filter(Boolean).join(', ') }
}

const REASON = {
  touch: () => 'Shaded cells never touch, so everything beside this one stays.',
  repeat: (s, k) => `One ${k} already stays in this line, so ${s.cells.length > 1 ? 'the others go' : 'this one goes'}.`,
  between: (s, k, p) => `One of the two ${p.nums[s.from[0]]}s around this cell must go, and shaded cells never touch, so it stays.`,
  pair: (s, k) => `Of two ${k}s side by side one has to stay, so this ${k} goes.`,
  cut: () => 'Shading this would cut the board in two, so it stays.',
}
const ENDS = { touch: 'two shaded cells would have to touch', repeat: 'a number would have to repeat', between: 'two shaded cells would have to touch', pair: 'a number would have to repeat', cut: 'the board would be cut in two' }
const why = (s, p) => {
  const k = p.nums[s.cells[0]]
  return s.rounds ? `This ${k} ${s.value === KEPT ? 'stays. If it went' : 'goes. If it stayed'}, ${ENDS[s.kind]}.` : REASON[s.kind](s, k, p)
}

const FAULT = { touch: 'Two shaded cells touch here.', repeat: 'These two are the same number, so they can\'t both stay.', cut: 'These cells are cut off from the rest of the board.' }
const status = (view, moves) => (!moves ? 'Tap to shade, again to ring. Drag to mark many.' : view.left ? `${view.left} numbers still repeat.` : 'Nothing repeats any more.')

export default function Hitori() {
  return <ShadeGame slug="hitori" title="Hitori" goal="Shade numbers until none repeats in a row or column." rules={RULES} engine={engine} noteName="Ring" face={face} why={why} fault={(f) => FAULT[f.kind]} status={status} />
}
