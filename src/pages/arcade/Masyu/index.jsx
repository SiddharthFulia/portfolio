// /codex/masyu: one closed necklace through the cells, shaped by white and black pearls.
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import LoopDesk from '../../../components/arcade/puzzle/loop/LoopDesk'
import { isNew } from '../../../components/arcade/puzzle/useCoach'
import * as engine from './engine'
import makeNecklace from './necklace'
import salon, { PAD } from './salon'
import './masyu.css'

const RULES = [
  { heading: 'Goal', body: 'String every pearl on one closed chain. The chain goes through the middles of cells, never crosses itself and never branches. It does not have to visit every cell.' },
  { heading: 'White pearls', body: 'The chain goes straight through a white pearl, and turns in the cell just before it, just after it, or both.' },
  { heading: 'Black pearls', body: 'The chain turns on a black pearl, and runs straight through the next cell on both sides.' },
  { heading: 'Where to start', body: 'Look at the border. A white pearl there can only be passed along the edge. A black pearl on the border or next to it must send chain inwards. When three white pearls sit next to each other, the chain crosses their row at each of them.' },
  { heading: 'Mouse and touch', body: 'Drag from cell to cell to lay the chain. Drag back to take the last piece away, or start on a piece to lift it off.\nTap between two cells for a piece, tap again for pins, and once more to clear it. Pins are your own notes: no chain here. The Pins button or the right mouse button sets them straight away.' },
  { heading: 'Keyboard', body: 'The arrow keys move over the cells. Hold Shift with an arrow to lay chain that way, or to lift it off. X switches between chain and pins.\nZ undoes, Y redoes, H gives a hint, N deals a new puzzle and R starts this one again.' },
  { heading: 'Difficulty', body: 'Every puzzle has exactly one answer and never needs a guess. A pearl gets a setting of gold when it is strung as it should be and a red ring when it no longer can be.\nEasy is 6×6 and gives way one pearl at a time. Medium is 8×8 and needs you to think a few steps ahead. Hard is 9×9, with longer chains of “if this, then that”.' },
]

// The very first tray is always the same: a black pearl in a corner, a white one on the edge.
const FIRST = 14
const deal = (mode) => {
  const n = engine.size(mode)
  return isNew('masyu') && mode === 'Easy' ? engine.open(mode, pickFresh('masyu', mode, n, () => FIRST / n), 0) : engine.deal(mode)
}

const place = {
  theme: 'salon', still: salon, live: makeNecklace,
  sounds: { undo: 'slide', redo: 'tick', clear: 'slide', fresh: 'paper' },
  hear: (sfx, mark, n) => {
    // Fine links that fall on velvet, a little higher with each piece; a pin; links lifted off.
    if (mark === 1) for (let k = 0; k < 4; k++) sfx.beep({ freq: 2150 + Math.min(n, 12) * 70 + ((k * 7 + n * 3) % 5) * 190, type: 'sine', dur: 0.045, gain: 0.022, delay: k * 0.032 })
    else if (mark) sfx.beep({ freq: 3100, type: 'sine', dur: 0.03, gain: 0.025, sweep: -700 })
    else for (let k = 0; k < 3; k++) sfx.beep({ freq: 1900 - k * 210, type: 'sine', dur: 0.04, gain: 0.018, delay: k * 0.028 })
  },
}

const Chain = () => <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#f0c25a" strokeWidth="2.4"><ellipse cx="6.5" cy="12" rx="4.5" ry="3.2" /><ellipse cx="17.5" cy="12" rx="4.5" ry="3.2" /><path d="M9 12h6" strokeLinecap="round" /></g></svg>
const Pins = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l11 11M17 7L6 18" stroke="#ded7ea" strokeWidth="2.2" strokeLinecap="round" /><circle cx="6.5" cy="6.5" r="2.7" fill="#fff" /><circle cx="17.5" cy="6.5" r="2.7" fill="#fff" /></svg>
const TOOLS = [{ name: 'Chain', does: 'Lay chain', icon: <Chain /> }, { name: 'Pins', icon: <Pins /> }]

const closing = ({ clues }, { rings: [ring] }) => `${clues.filter(Boolean).length} pearls on ${ring.length} pieces of chain`

export default function Masyu() {
  return (
    <LoopDesk
      title="Masyu" slug="masyu" hue="#ee86a8" goal="One closed chain through every pearl: straight on white ones, turning on black ones."
      rules={RULES} engine={engine} deal={deal} pad={PAD} place={place} tools={TOOLS} ending={3400} closing={closing} again={['Next necklace', 'New']}
    />
  )
}
