// Every column has its own note, the same for both players: yours high, the
// computer's an octave below. They fit together in any order.
import { getSfx } from '../../../components/arcade/sfx'

const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33]
const sfx = getSfx()

export const take = () => sfx.tick()
export const full = () => { sfx.beep({ freq: 150, type: 'sine', dur: 0.12, gain: 0.12, sweep: -40 }); sfx.buzz(24) }

// Let go now, down after 0.7 of `ms`, and once more after the small jump.
export function fall(col, mine, ms) {
  const at = ms * 0.0007, freq = NOTES[col] * (mine ? 2 : 1)
  sfx.noise({ dur: 0.05, gain: 0.03, filterFreq: 2600 })
  sfx.beep({ freq: 190, type: 'sine', dur: 0.09, gain: 0.16, sweep: -90, delay: at })
  sfx.noise({ dur: 0.04, gain: 0.08, filterFreq: 2000, delay: at })
  sfx.beep({ freq, type: 'triangle', dur: 0.26, gain: mine ? 0.06 : 0.075, delay: at })
  sfx.noise({ dur: 0.03, gain: 0.035, filterFreq: 1500, delay: at * 1.42 })
}

export const lit = (n, mine) => sfx.beep({ freq: [392, 440, 523.25, 659.25][n] * (mine ? 1 : 0.5), type: 'triangle', dur: 0.3, gain: 0.075 })
export const won = () => sfx.win()
export const lost = () => [329.63, 293.66, 220].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.32, gain: 0.06, delay: i * 0.14 }))
export const drawn = () => [392, 392].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.2, gain: 0.06, delay: i * 0.18 }))

// The bar at the bottom opens and the discs rattle down, few or many.
export function pour(n) {
  sfx.slide()
  for (let i = 0; i < Math.min(n, 16); i++) {
    const delay = 0.12 + i * 0.034 + Math.random() * 0.03
    sfx.noise({ dur: 0.035, gain: 0.05, filterFreq: 1300 + Math.random() * 1600, delay })
    if (i % 2) sfx.beep({ freq: 150 + Math.random() * 90, type: 'sine', dur: 0.06, gain: 0.07, sweep: -50, delay })
  }
}
export const undo = () => { sfx.slide(); sfx.beep({ freq: 330, type: 'sine', dur: 0.1, gain: 0.05, sweep: 160 }) }
