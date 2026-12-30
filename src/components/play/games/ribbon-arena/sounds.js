import { getSfx } from '../../../arcade/sfx'

const s = getSfx()
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5]

export const eat = (row) => s.beep({ freq: NOTES[row % 8] * (row >= 8 ? 1.5 : 1), type: 'sine', dur: 0.13, gain: 0.05 })
export const feast = () => [0, 2, 4, 7].forEach((n, i) => s.beep({ freq: NOTES[n], type: 'triangle', dur: 0.3, gain: 0.06, delay: i * 0.05 }))
export const caught = () => { [4, 5, 7].forEach((n, i) => s.beep({ freq: NOTES[n], type: 'triangle', dur: 0.26, gain: 0.07, delay: i * 0.07 })); s.buzz(18) }
export const torn = (near) => { s.noise({ dur: 0.5, gain: 0.13 * near, filterFreq: 2600, sweep: -2100, filter: 'bandpass', filterQ: 0.8 }); s.noise({ dur: 0.16, gain: 0.1 * near, filterFreq: 5200, filter: 'highpass' }) }
export const fallen = () => { torn(1); s.beep({ freq: 330, type: 'triangle', dur: 0.5, gain: 0.08, sweep: -190, delay: 0.05 }); s.buzz(60) }
export const again = () => { s.beep({ freq: 392, type: 'sine', dur: 0.12, gain: 0.06 }); s.beep({ freq: 587, type: 'sine', dur: 0.2, gain: 0.06, delay: 0.09 }) }
export const last = () => s.tick()
export const start = () => { s.noise({ dur: 0.35, gain: 0.05, filterFreq: 900, sweep: 2800, filter: 'bandpass' }); s.beep({ freq: 784, type: 'triangle', dur: 0.4, gain: 0.08 }) }
/** The silk in the air while one rushes. */
export const silk = () => s.going({ filterFreq: 1500, filterQ: 0.7 })
