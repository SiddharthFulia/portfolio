// Glass on brass: a marble rolls, leaps and rings in the cup it falls into. The
// red ones ring a little lower. Every jump of a chain is one step higher.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const STEPS = [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52]

export function land(red, delay = 0, n = 0, force = 1) {
  const f = (red ? 880 : 1046.5) * STEPS[Math.min(n, 7)]
  sfx.noise({ dur: 0.014, gain: 0.16 * force, filterFreq: 5200, filterQ: 1.2, filter: 'bandpass', delay })
  sfx.beep({ freq: f * 2.9, type: 'sine', dur: 0.06, gain: 0.06 * force, delay })
  sfx.beep({ freq: f, type: 'sine', dur: 0.36, gain: 0.06 * force, delay })
  sfx.beep({ freq: f * 2.01, type: 'sine', dur: 0.2, gain: 0.022 * force, delay })
}
export const lift = () => { sfx.noise({ dur: 0.012, gain: 0.08, filterFreq: 6000, filterQ: 1, filter: 'bandpass' }); sfx.beep({ freq: 1960, type: 'sine', dur: 0.09, gain: 0.03 }) }
export const roll = (ms) => { for (let i = 0; i < 5; i++) sfx.noise({ dur: 0.05, gain: 0.03, filterFreq: 1500 + (i % 2) * 500, filterQ: 2.4, filter: 'bandpass', delay: (i * ms) / 5200 }) }
// A marble is home: its star in the picture beside the board lights up.
export const home = (n, delay = 0) => [1, 1.5].forEach((k, i) => sfx.beep({ freq: 392 * STEPS[Math.min(n - 1, 7)] * k, type: 'sine', dur: 0.7, gain: 0.045, delay: delay + i * 0.08 }))
export const cannot = () => { sfx.beep({ freq: 220, type: 'sine', dur: 0.09, gain: 0.1, sweep: -50 }); sfx.buzz(20) }
export function sweep(n) { for (let i = 0; i < Math.min(n, 20); i++) land(i % 2 === 0, 0.25 + i * 0.035 + Math.random() * 0.03, Math.floor(Math.random() * 5), 0.25) }
export const won = () => [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((freq, i) => { sfx.beep({ freq, type: 'sine', dur: 0.9, gain: 0.07, delay: i * 0.12 }); sfx.beep({ freq: freq * 2, type: 'sine', dur: 0.4, gain: 0.02, delay: i * 0.12 }) })
export const lost = () => [523.25, 466.16, 392, 311.13].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.7, gain: 0.07, delay: i * 0.2 }))
