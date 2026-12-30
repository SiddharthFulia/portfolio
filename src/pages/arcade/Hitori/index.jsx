// /codex/hitori: turn tiles over until no number repeats in a row or column.
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import ShadeDesk from '../../../components/arcade/puzzle/shade/ShadeDesk'
import { isNew } from '../../../components/arcade/puzzle/useCoach'
import * as engine from './engine'
import room, { RIM } from './room'
import makeTiles from './tiles'
import './hitori.css'

const { KEPT, SHADED } = engine

const RULES = [
  { heading: 'Goal', body: 'Turn tiles over until no number is seen twice in any row or column. When it is right, the turned tiles flower.' },
  { heading: 'Rules', body: 'Turned tiles never touch by a side; corners are fine.\nThe tiles you leave must stay connected, side by side, in one piece.' },
  { heading: 'Good first moves', body: 'In 5 2 5 the middle tile stays, because one of the 5s goes and turned tiles never touch. Of two equal numbers side by side one always stays, so any other equal number in that line goes. Everything beside a turned tile stays.' },
  { heading: 'Mouse and touch', body: 'Tap a tile to turn it over, tap again to ring it, once more to clear it. Drag to mark many tiles at once. The Ring button or the right mouse button rings a tile straight away.\nA ring is your own note: this one stays. Dark numbers still repeat somewhere; paler ones do not.' },
  { heading: 'Keyboard', body: 'The arrow keys move, Enter turns a tile over and X rings it.\nZ undoes, Y redoes, H gives a hint, N deals a new puzzle and R starts this one again.' },
  { heading: 'Difficulty', body: 'Every puzzle has exactly one answer and never needs a guess.\nEasy is 6×6 and every step follows directly from the rules. Medium is 8×8 and now and then asks "what if this one stayed?". Hard is 9×9 and asks it more often, and further ahead.' },
]

// The very first tray is always the same: three equal numbers in a line, two of them neighbours.
const FIRST = 49
const deal = (mode) => {
  const n = engine.size(mode)
  return isNew('hitori') && mode === 'Easy' ? engine.open(mode, pickFresh('hitori', mode, n, () => FIRST / n)) : engine.deal(mode)
}

const place = {
  theme: 'tearoom', still: room, live: makeTiles,
  sounds: { undo: 'slide', redo: 'place', clear: 'slide', fresh: 'place' },
  hear: (sfx, mark, n) => {
    const up = Math.min(n, 10)
    // A tile clacks onto lacquer, a brush goes round, a tile comes back.
    if (mark === SHADED) { sfx.noise({ dur: 0.1, gain: 0.05, filterFreq: 900, sweep: 700, filter: 'bandpass', filterQ: 0.8 }); sfx.beep({ freq: 1180 + up * 46, type: 'triangle', dur: 0.045, gain: 0.08, delay: 0.15 }); sfx.beep({ freq: 330 + up * 12, type: 'sine', dur: 0.08, gain: 0.13, sweep: -90, delay: 0.15 }); sfx.noise({ dur: 0.025, gain: 0.1, filterFreq: 3400, filter: 'bandpass', filterQ: 1, delay: 0.15 }) } else if (mark === KEPT) sfx.noise({ dur: 0.2, gain: 0.09, filterFreq: 1500 + up * 60, sweep: 900, filter: 'bandpass', filterQ: 1.2 })
    else { sfx.beep({ freq: 260, type: 'sine', dur: 0.07, gain: 0.1, sweep: 60 }); sfx.noise({ dur: 0.03, gain: 0.06, filterFreq: 2400, filter: 'bandpass', filterQ: 1 }) }
  },
}

const Turned = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="#2b3f8c" stroke="#e2b55a" strokeWidth="1.8" /><path d="M6 16a3 3 0 0 1 6 0M12 16a3 3 0 0 1 6 0M9 11.500a3 3 0 0 1 6 0" fill="none" stroke="#e2b55a" strokeWidth="1.5" strokeLinecap="round" /></svg>
const Ring = () => <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="#f8eed6" /><path d="M9.5 6.600a6 6 0 1 0 3.4-.6" fill="none" stroke="#22409c" strokeWidth="2.3" strokeLinecap="round" /></svg>
const TOOLS = [{ name: 'Turn', icon: <Turned /> }, { name: 'Ring', icon: <Ring /> }]

const label = (p, marks, view, i) => [p.nums[i], marks[i] === SHADED && 'turned over', marks[i] === KEPT && 'stays', view.faults.some((f) => f.cells.includes(i)) && 'breaks a rule'].filter(Boolean).join(', ')

const REASON = {
  touch: () => 'Turned tiles never touch, so everything beside this one stays.',
  // Without a ring on the one that stays, say why it does.
  repeat: (s, k, p, marks) => `${marks && marks[s.from[0]] !== KEPT ? `The ${k} with the dashes is beside a turned tile, so it stays.` : `One ${k} already stays in this line.`} ${s.cells.length > 1 ? 'The others go' : 'This one goes'}.`,
  between: (s, k, p) => `One of the two ${p.nums[s.from[0]]}s around this tile must go, and turned tiles never touch, so it stays.`,
  pair: (s, k) => `Of two ${k}s side by side one has to stay, so this ${k} goes.`,
  cut: () => 'Turning this over would cut the tiles in two, so it stays.',
}
const ENDS = { touch: 'two turned tiles would have to touch', repeat: 'a number would have to repeat', between: 'two turned tiles would have to touch', pair: 'a number would have to repeat', cut: 'the tiles would be cut in two' }
const why = (s, p, marks) => {
  const k = p.nums[s.cells[0]]
  return s.rounds ? `This ${k} ${s.value === KEPT ? 'stays. If it went' : 'goes. If it stayed'}, ${ENDS[s.kind]}.` : REASON[s.kind](s, k, p, marks)
}

const FAULT = { touch: 'Two turned tiles touch here.', repeat: 'These two are the same number, so they can\'t both stay.', cut: 'These tiles are cut off from the rest.' }
const status = (view, moves) => (!moves ? 'Tap a tile to turn it over, again to ring it.' : view.left ? `${view.left} numbers still repeat.` : 'Nothing repeats any more.')
const closing = ({ n, answer }) => `${answer.filter((v) => v === SHADED).length} of ${n * n} tiles turned over`

export default function Hitori() {
  return (
    <ShadeDesk
      slug="hitori" title="Hitori" goal="Turn tiles over until no number repeats in a row or column." hue="#e8614a" rules={RULES} engine={engine} deal={deal}
      place={place} rim={RIM} tools={TOOLS} label={label} why={why} fault={(f) => FAULT[f.kind]} status={status}
      won="Every number stands alone in its row and column." ending={3200} closing={closing} again={['Next tray', 'New']}
    />
  )
}
