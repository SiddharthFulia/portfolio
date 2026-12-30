// /codex/slitherlink: one closed fence between the posts, each number counts its sides.
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import LoopDesk from '../../../components/arcade/puzzle/loop/LoopDesk'
import { isNew } from '../../../components/arcade/puzzle/useCoach'
import * as engine from './engine'
import makeFence from './fence'
import meadow, { PAD } from './meadow'
import './slither.css'

const RULES = [
  { heading: 'Goal', body: 'Build one closed fence along the sides of the squares. It never crosses itself, never branches, and there is only one of it. When it is right, the sheep come in.' },
  { heading: 'Numbers', body: 'A number says how many of the four sides of its square have fence. Squares without a number can have any count. A number fades when it has what it needs and turns red when it can no longer come out right.' },
  { heading: 'Where to start', body: 'A 0 has no fence at all, so cross out its sides. A 3 in a corner always uses the two sides on the corner. Two 3s side by side share a side and each has one on the far side too. A fence that reaches a post must leave it again.' },
  { heading: 'Mouse and touch', body: 'Drag from post to post to build. Drag back to take the last piece away, or start on a fence to pull it out.\nTap a side for fence, tap again for a cross, and once more to clear it. Crosses are your own notes: no fence here. The Cross button or the right mouse button sets them straight away.' },
  { heading: 'Keyboard', body: 'The arrow keys move over the posts. Hold Shift with an arrow to build that way, or to pull out. X switches between fence and crosses.\nZ undoes, Y redoes, H gives a hint, N deals a new puzzle and R starts this one again.' },
  { heading: 'Difficulty', body: 'Every puzzle has exactly one answer and never needs a guess.\nEasy is 5×5 and gives way one number at a time. Medium is 7×7 and needs you to think a few steps ahead. Hard is 8×8, with longer chains of “if this, then that”.' },
]

// The very first meadow is always the same: it has a 3 between two 0s.
const FIRST = 76
const deal = (mode) => {
  const n = engine.size(mode)
  return isNew('slitherlink') && mode === 'Easy' ? engine.open(mode, pickFresh('slitherlink', mode, n, () => FIRST / n), 0) : engine.deal(mode)
}

// A post driven in, a little higher with each piece of the same stroke.
const place = {
  theme: 'meadow', still: meadow, live: makeFence,
  sounds: { undo: 'slide', redo: 'place', clear: 'slide', fresh: 'paper' },
  hear: (sfx, mark, n) => {
    if (mark === 1) { sfx.beep({ freq: 205 + Math.min(n, 12) * 13, type: 'sine', dur: 0.08, gain: 0.16, sweep: -80 }); sfx.noise({ dur: 0.03, gain: 0.09, filterFreq: 2400, filter: 'bandpass', filterQ: 0.9 }); sfx.beep({ freq: 640 + Math.min(n, 12) * 38, type: 'triangle', dur: 0.05, gain: 0.03, delay: 0.012 }) } else if (mark) sfx.tick()
    else sfx.beep({ freq: 150, type: 'sine', dur: 0.09, gain: 0.12, sweep: 70 })
  },
}

const Fence = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9h20M2 16h20" stroke="#d8d9c8" strokeWidth="2.6" /><path d="M4 20V6l2-2.500L8 6v14zM10 20V6l2-2.500L14 6v14zM16 20V6l2-2.500L20 6v14z" fill="#fff" /></svg>
const Twigs = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#ecd29a" strokeWidth="3.400" strokeLinecap="round" /></svg>
const TOOLS = [{ name: 'Fence', does: 'Build', icon: <Fence /> }, { name: 'Cross', icon: <Twigs /> }]

const closing = ({ n }, { rings: [ring] }) => {
  let area = 0
  ring.forEach((v, k) => { const to = ring[(k + 1) % ring.length], c = n + 1; area += (v % c) * Math.floor(to / c) - (to % c) * Math.floor(v / c) })
  return `${ring.length} pieces of fence around ${Math.abs(area) / 2} squares of grass`
}

export default function Slitherlink() {
  return (
    <LoopDesk
      title="Slitherlink" slug="slitherlink" hue="#a5d65c" goal="Build one closed fence. A number says how many of its sides have fence."
      rules={RULES} engine={engine} deal={deal} pad={PAD} place={place} tools={TOOLS} ending={2900} closing={closing} again={['Next meadow', 'New']}
    />
  )
}
