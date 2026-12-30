// Stone on stone: a hard short click with the body of the slab under it. Slate
// is dull, pearl is bright, and stones that turn one after the other climb.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const NOTES = [523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66]

export function put(pearl, delay = 0) {
  sfx.noise({ dur: 0.028, gain: 0.3, filterFreq: pearl ? 3400 : 2300, filterQ: 1.3, filter: 'bandpass', delay })
  sfx.beep({ freq: pearl ? 2250 : 1640, type: 'sine', dur: 0.045, gain: 0.05, sweep: -260, delay })
  sfx.beep({ freq: 270, type: 'sine', dur: 0.09, gain: 0.17, sweep: -130, delay })
}
export function turn(n, pearl, delay = 0) {
  sfx.noise({ dur: 0.02, gain: 0.13, filterFreq: pearl ? 3900 : 2700, filterQ: 1.4, filter: 'bandpass', delay })
  sfx.beep({ freq: NOTES[Math.min(n, 6)] * (pearl ? 1 : 0.5), type: 'triangle', dur: 0.3, gain: pearl ? 0.03 : 0.045, delay })
}
export const reach = () => sfx.tick()
export const cannot = () => { sfx.beep({ freq: 170, type: 'sine', dur: 0.1, gain: 0.1, sweep: -40 }); sfx.buzz(20) }
export const pass = () => [392, 349.23].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.22, gain: 0.05, delay: i * 0.13 }))

// All stones go back into the bowls.
export function sweep(n) {
  for (let i = 0; i < Math.min(n, 22); i++) {
    const delay = 0.08 + i * 0.024 + Math.random() * 0.03
    sfx.noise({ dur: 0.022, gain: 0.07 + Math.random() * 0.06, filterFreq: 1900 + Math.random() * 2300, filterQ: 1.2, filter: 'bandpass', delay })
  }
}
const run = (list, gap, rest) => list.forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.5, gain: 0.055, delay: i * gap, ...rest }))
export const won = () => run([392, 523.25, 587.33, 783.99, 1046.5], 0.12)
export const lost = () => run([392, 349.23, 293.66, 261.63], 0.17, { gain: 0.045 })
export const drawn = () => run([392, 392], 0.2)
