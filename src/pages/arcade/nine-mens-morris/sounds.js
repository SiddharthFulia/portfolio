// Stone on stone, low and heavy, in a room that answers a little; and the small
// bell of the cloister when a mill is closed.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()

export function put(blue, delay = 0, force = 1) {
  sfx.noise({ dur: 0.035, gain: 0.24 * force, filterFreq: blue ? 1500 : 1900, filterQ: 1.6, filter: 'bandpass', delay })
  sfx.beep({ freq: blue ? 1180 : 1420, type: 'sine', dur: 0.05, gain: 0.06 * force, sweep: -180, delay })
  sfx.beep({ freq: 132, type: 'sine', dur: 0.13, gain: 0.3 * force, sweep: -55, delay })
  sfx.noise({ dur: 0.05, gain: 0.03 * force, filterFreq: 900, filterQ: 0.8, filter: 'bandpass', delay: delay + 0.11 })
}
// A stone pushed along the cut line.
export function scrape(ms) {
  for (let i = 0; i < 4; i++) sfx.noise({ dur: ms / 3400, gain: 0.075 - Math.abs(i - 1.5) * 0.02, filterFreq: 620 + i * 90 + Math.random() * 120, filterQ: 1.1, filter: 'bandpass', delay: (i * ms) / 4400 })
}
export const lift = () => { sfx.noise({ dur: 0.045, gain: 0.07, filterFreq: 1700, filterQ: 1, filter: 'bandpass' }); sfx.beep({ freq: 340, type: 'sine', dur: 0.05, gain: 0.06, sweep: 90 }) }
const bell = (freq, delay, gain) => [[1, 1.5, 1], [2.02, 0.9, 0.42], [2.76, 0.6, 0.3], [5.4, 0.22, 0.14]].forEach(([k, dur, much]) => sfx.beep({ freq: freq * k, type: 'sine', dur, gain: gain * much, delay }))
export const mill = (own, delay = 0) => { bell(own ? 659.25 : 440, delay, 0.085); if (own) bell(987.77, delay + 0.13, 0.05) }
export function take(blue, delay = 0) { sfx.beep({ freq: 480, type: 'sine', dur: 0.12, gain: 0.07, sweep: 260, delay }); put(blue, delay + 0.4, 0.6) }
export const cannot = () => { sfx.beep({ freq: 110, type: 'sine', dur: 0.12, gain: 0.2, sweep: -30 }); sfx.buzz(20) }
export function sweep(n) { for (let i = 0; i < Math.min(n, 18); i++) put(i % 2 === 0, 0.14 + i * 0.03 + Math.random() * 0.03, 0.2 + Math.random() * 0.2) }
export const won = () => [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * 0.2, 0.06))
export const lost = () => [440, 392, 293.66].forEach((f, i) => bell(f / 2, i * 0.34, 0.08))
export const drawn = () => [392, 392].forEach((f, i) => bell(f, i * 0.34, 0.06))
