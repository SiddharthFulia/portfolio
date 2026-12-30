// The studio for the ear: a hum that waits, a bang, water, a shutter.
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
export const hum = () => sfx.going({ filterFreq: 120, filterQ: 5, filter: 'lowpass' })
export const bang = () => {
  sfx.noise({ dur: 0.05, gain: 0.3, filterFreq: 3400, filter: 'highpass' })
  sfx.beep({ freq: 340, type: 'triangle', dur: 0.09, gain: 0.2, sweep: -260 })
  sfx.beep({ freq: 1320, type: 'sine', dur: 0.12, gain: 0.05 })
}
export const splash = (delay = 0) => {
  sfx.noise({ dur: 0.38, gain: 0.13, filterFreq: 900, sweep: 1500, filter: 'bandpass', filterQ: 0.7, delay })
  for (let i = 0; i < 6; i++) { const f = 420 + Math.random() * 700; sfx.beep({ freq: f, type: 'sine', dur: 0.06, gain: 0.03, sweep: f * 0.8, delay: delay + 0.12 + i * 0.055 + Math.random() * 0.03 }) }
}
export const shutter = () => { strike('steel', 0.6, { size: 1.3 }); strike('coil', 0.5, { size: 0.7, delay: 0.045 }); sfx.buzz(12) }
export const early = () => { strike('felt', 0.9); sfx.beep({ freq: 196, type: 'triangle', dur: 0.28, gain: 0.09, sweep: -60 }); sfx.buzz(50) }
export const paper = (delay = 0) => sfx.noise({ dur: 0.14, gain: 0.05, filterFreq: 2400, sweep: -900, filter: 'bandpass', filterQ: 0.6, delay })
export const won = () => [587.33, 880, 1174.66].forEach((f, i) => sfx.beep({ freq: f, type: 'triangle', dur: 0.3, gain: 0.055, delay: 0.3 + i * 0.1 }))
export const record = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { sfx.beep({ freq: f, type: 'triangle', dur: 0.34, gain: 0.06, delay: 0.3 + i * 0.09 }) })
