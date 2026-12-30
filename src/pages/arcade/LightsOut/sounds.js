// What the house sounds like: old light switches, a bell, and a music box when
// everybody sleeps.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const note = (freq, delay, gain) => { sfx.beep({ freq, type: 'sine', dur: 0.9, gain, delay }); sfx.beep({ freq: freq * 3.01, type: 'sine', dur: 0.22, gain: gain * 0.22, delay }) }

export default {
  flip(on) {
    sfx.noise({ dur: 0.018, gain: 0.085, filterFreq: on ? 3400 : 2100, filterQ: 1.4, filter: 'bandpass' })
    sfx.beep({ freq: on ? 620 : 330, type: 'triangle', dur: on ? 0.07 : 0.05, gain: 0.05, sweep: on ? 90 : -120 })
  },
  bell() { sfx.beep({ freq: 1480, type: 'triangle', dur: 0.12, gain: 0.04 }); sfx.beep({ freq: 1865, type: 'triangle', dur: 0.2, gain: 0.03, delay: 0.05 }) },
  night() { [784, 659.25, 698.46, 587.33, 659.25, 523.25, 392, 523.25].forEach((freq, i) => note(freq, 0.65 + i * 0.27 + (i > 5 ? 0.14 : 0), 0.055)) },
}
