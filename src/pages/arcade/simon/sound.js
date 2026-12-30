// A wine glass that is struck: a clear tone that beats a little against itself,
// overtones that are no harmonics, and the click of the spoon.
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const PARTS = [[1, 0.075, 1], [1.004, 0.045, 1.15], [2.32, 0.026, 0.55], [4.25, 0.012, 0.3], [6.63, 0.006, 0.16]]
export function ring(freq, long = 1.1, force = 1, delay = 0) {
  for (const [k, gain, dur] of PARTS) sfx.beep({ freq: freq * 2 * k, type: 'sine', dur: Math.max(0.16, long * dur), gain: gain * force, delay })
}
export const spoon = () => { strike('glass', 0.35, { gain: 0.7 }); sfx.buzz(10) }
export const right = (freqs) => freqs.forEach((f, i) => ring(f, 0.9, 0.3, 0.05 + i * 0.055))
export const whole = (freqs) => [...freqs, freqs[0] * 2].forEach((f, i) => { ring(f, 1.9, 0.5, i * 0.07); ring(f / 2, 1.6, 0.25, i * 0.07) })
export const wrong = () => {
  strike('glass', 0.9, { size: 2.6 })
  sfx.beep({ freq: 147, type: 'triangle', dur: 0.5, gain: 0.09, sweep: -50 })
  sfx.beep({ freq: 155.6, type: 'triangle', dur: 0.5, gain: 0.07, sweep: -54 })
  sfx.buzz(60)
}
export const lamp = () => sfx.tick()
