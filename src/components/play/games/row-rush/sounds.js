import { getSfx } from '../../../arcade/sfx'

const s = getSfx()
const NOTES = [392, 493.88, 587.33, 783.99]

export const move = () => s.noise({ dur: 0.03, gain: 0.035, filterFreq: 2600, filter: 'bandpass', filterQ: 1.2 })
export const turn = () => { s.noise({ dur: 0.05, gain: 0.045, filterFreq: 1700, sweep: 900, filter: 'bandpass', filterQ: 1 }); s.beep({ freq: 640, type: 'sine', dur: 0.03, gain: 0.02 }) }
/** The comb of the loom beats the cloth down; harder after a drop. */
export const laid = (hard) => { s.beep({ freq: hard ? 150 : 175, type: 'sine', dur: 0.09, gain: hard ? 0.15 : 0.09, sweep: -70 }); s.noise({ dur: 0.04, gain: hard ? 0.08 : 0.04, filterFreq: 1300 }); if (hard) s.buzz(8) }
export const pulled = (rows, streak) => {
  s.noise({ dur: 0.24 + rows * 0.05, gain: 0.09, filterFreq: 1100, sweep: 3000, filter: 'bandpass', filterQ: 0.8 })
  for (let i = 0; i < rows; i++) s.beep({ freq: NOTES[i] * (1 + Math.min(4, streak - 1) * 0.06), type: 'triangle', dur: 0.24, gain: 0.07, delay: i * 0.055 })
  s.buzz(rows > 1 ? 24 : 12)
}
export const coming = () => { s.beep({ freq: 246.94, type: 'triangle', dur: 0.12, gain: 0.07 }); s.beep({ freq: 220, type: 'triangle', dur: 0.16, gain: 0.07, delay: 0.1 }) }
export const risen = (rows) => { s.noise({ dur: 0.22, gain: 0.13, filterFreq: 520, sweep: -260 }); s.beep({ freq: 96, type: 'sine', dur: 0.2, gain: 0.13, sweep: -30 }); s.buzz(20 + rows * 8) }
export const out = () => { [523.25, 440, 349.23].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.3, gain: 0.07, delay: i * 0.11 })); s.buzz(60) }
export const otherOut = () => s.beep({ freq: 587.33, type: 'sine', dur: 0.2, gain: 0.05, sweep: -160 })
export const won = () => s.win()
