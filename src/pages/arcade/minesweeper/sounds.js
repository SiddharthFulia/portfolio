// What the garden sounds like: stone on moss, a rake in gravel, bamboo, a koto.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const KOTO = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99] // D, E flat, G, A, B flat
const pluck = (n, delay, gain) => { sfx.beep({ freq: KOTO[n], type: 'triangle', dur: 0.42, gain, delay }); sfx.beep({ freq: KOTO[n] * 2.01, type: 'sine', dur: 0.16, gain: gain * 0.4, delay }) }

export default {
  open(cells) {
    sfx.beep({ freq: 168, type: 'sine', dur: 0.06, gain: 0.11, sweep: -60 })
    sfx.noise({ dur: 0.07, gain: 0.032, filterFreq: 2600, filter: 'bandpass' })
    if (cells < 5) return
    sfx.noise({ dur: Math.min(0.34, 0.12 + cells * 0.004), gain: 0.03, filterFreq: 1500, sweep: 1900, filter: 'bandpass', delay: 0.03 })
    for (let i = 0; i < Math.min(4, 1 + cells / 14); i++) pluck([0, 2, 3, 5][i] , 0.03 + i * 0.055, 0.045)
  },
  flag() { sfx.beep({ freq: 640, type: 'triangle', dur: 0.05, gain: 0.09, sweep: -210 }); sfx.beep({ freq: 230, type: 'sine', dur: 0.06, gain: 0.08, sweep: -70, delay: 0.03 }); sfx.buzz(9) },
  ask() { sfx.noise({ dur: 0.05, gain: 0.05, filterFreq: 3400, filter: 'bandpass' }); sfx.noise({ dur: 0.05, gain: 0.04, filterFreq: 2700, filter: 'bandpass', delay: 0.07 }) },
  clear() { sfx.beep({ freq: 420, type: 'triangle', dur: 0.05, gain: 0.06, sweep: 160 }) },
  no() { sfx.beep({ freq: 118, type: 'sine', dur: 0.06, gain: 0.07, sweep: -36 }) },
  lost() { sfx.boom(); sfx.beep({ freq: 74, type: 'sine', dur: 0.7, gain: 0.1, sweep: -40, delay: 0.04 }); for (let i = 0; i < 4; i++) sfx.beep({ freq: 150 - i * 12, type: 'sine', dur: 0.06, gain: 0.05, sweep: -50, delay: 0.32 + i * 0.12 }); sfx.buzz(60) },
  won() { [0, 2, 3, 5, 6, 7].forEach((n, i) => pluck(n, i * 0.1, 0.075)) },
}
