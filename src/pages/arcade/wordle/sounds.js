// What the hall sounds like: flaps, keys of a machine, a chime before the
// announcement, a train.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const chime = (notes, gap, gain) => notes.forEach((freq, i) => { sfx.beep({ freq, type: 'sine', dur: 0.75, gain, delay: i * gap }); sfx.beep({ freq: freq * 2.004, type: 'triangle', dur: 0.4, gain: gain * 0.3, delay: i * gap }) })

export default {
  // Many flaps in one moment are a little louder, not many times as loud.
  clack(n) {
    const gain = 0.045 + Math.min(4, n) * 0.012
    sfx.noise({ dur: 0.022, gain, filterFreq: 1900 + Math.random() * 1500, filterQ: 1.3, filter: 'bandpass' })
    sfx.beep({ freq: 210 + Math.random() * 60, type: 'triangle', dur: 0.022, gain: gain * 0.5, sweep: -80 })
  },
  key() { sfx.noise({ dur: 0.03, gain: 0.04, filterFreq: 900, filter: 'bandpass' }); sfx.buzz(6) },
  no() { sfx.beep({ freq: 150, type: 'square', dur: 0.09, gain: 0.035 }); sfx.beep({ freq: 142, type: 'square', dur: 0.12, gain: 0.035, delay: 0.12 }); sfx.buzz(30) },
  won() {
    chime([523.25, 659.25, 783.99, 1046.5], 0.17, 0.075)
    sfx.noise({ dur: 2.2, gain: 0.05, filterFreq: 240, sweep: -120, delay: 0.3 })
    for (let i = 0; i < 6; i++) sfx.noise({ dur: 0.05, gain: 0.05 - i * 0.006, filterFreq: 420, delay: 0.4 + i * (0.17 + i * 0.05) })
  },
  lost() {
    chime([392, 311.13, 261.63], 0.26, 0.07)
    sfx.noise({ dur: 2.4, gain: 0.05, filterFreq: 320, sweep: -230, delay: 0.5 })
    for (let i = 0; i < 9; i++) sfx.noise({ dur: 0.05, gain: 0.045, filterFreq: 420, delay: 0.6 + i * 0.16 })
  },
}
