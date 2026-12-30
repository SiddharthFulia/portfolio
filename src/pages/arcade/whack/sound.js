// What one hears on deck: wood, water, a bell, and a note for each hit in a row.
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const RUN = [293.66, 349.23, 392, 440, 523.25] // D minor, five notes: the way sailors sing
const note = (n) => RUN[n % 5] * 2 ** Math.min(2, Math.floor(n / 5))
const bell = (at = 1046, force = 0.6, delay = 0) => { strike('bell', force, { at, delay, gain: 1.1 }); sfx.beep({ freq: at / 2, type: 'sine', dur: 1.1, gain: 0.035 * force, delay }) }

export const plop = (golden) => {
  const f = 170 + Math.random() * 90
  sfx.beep({ freq: f, type: 'sine', dur: 0.09, gain: 0.05, sweep: f * 1.7 })
  if (golden) [1568, 2093].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.22, gain: 0.03, delay: 0.03 + i * 0.07 }))
}
export const duck = () => sfx.beep({ freq: 330, type: 'sine', dur: 0.1, gain: 0.022, sweep: -190 })
export function hit(combo, golden) {
  strike('wood', 0.8, { size: 1.15 })
  sfx.noise({ dur: 0.13, gain: 0.085, filterFreq: 1500, sweep: -1050, filter: 'bandpass', filterQ: 1.4 }) // wet
  const f = note(Math.min(14, combo - 1))
  sfx.beep({ freq: f, type: 'triangle', dur: 0.2, gain: 0.07, delay: 0.02 })
  sfx.beep({ freq: f * 4, type: 'sine', dur: 0.07, gain: 0.02, delay: 0.02 })
  if (golden) [1, 1.25, 1.5, 2].forEach((k, i) => strike('bell', 0.55, { at: 1046 * k, delay: 0.05 + i * 0.06 }))
  sfx.buzz(golden ? 30 : 12)
}
export const thud = () => { strike('wood', 0.5, { size: 2.1 }); sfx.noise({ dur: 0.05, gain: 0.03, filterFreq: 420 }) }
export const watch = () => { bell(880, 0.55); bell(880, 0.45, 0.24) }
export const second = () => bell(1174, 0.35)
export const wave = (power = 1) => {
  sfx.noise({ dur: 1.1, gain: 0.05 * power, filterFreq: 420, sweep: 1500, filter: 'bandpass', filterQ: 0.5 })
  sfx.noise({ dur: 1.4, gain: 0.05 * power, filterFreq: 2600, sweep: -1900, delay: 0.3 })
}
export const covers = () => { for (let i = 0; i < 5; i++) strike('wood', 0.5 + Math.random() * 0.4, { size: 1.6 - i * 0.12, delay: 0.05 + i * 0.075 }) }
export const goal = () => { [784, 988, 1175, 1568].forEach((f, i) => bell(f, 0.75, i * 0.13)); bell(1568, 0.6, 0.72); sfx.buzz(40) }
export const over = () => { [0, 0.26, 0.8, 1.06].forEach((d) => bell(784, 0.7, d)) }
export const sea = () => sfx.going({ filterFreq: 380, filterQ: 0.4, filter: 'lowpass' })
