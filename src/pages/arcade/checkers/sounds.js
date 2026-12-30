// Wood on wood: a short knock with a hollow board under it. The dark pieces of
// the computer knock a little lower.
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()

export function put(dark, delay = 0, force = 1) {
  sfx.noise({ dur: 0.03, gain: 0.2 * force, filterFreq: dark ? 1250 : 1600, filterQ: 1.1, filter: 'bandpass', delay })
  sfx.beep({ freq: dark ? 205 : 245, type: 'triangle', dur: 0.085, gain: 0.24 * force, sweep: -95, delay })
  sfx.beep({ freq: dark ? 610 : 730, type: 'sine', dur: 0.035, gain: 0.09 * force, sweep: -120, delay })
}
export const lift = () => { sfx.noise({ dur: 0.05, gain: 0.05, filterFreq: 2100, filterQ: 0.8, filter: 'bandpass' }); sfx.beep({ freq: 520, type: 'sine', dur: 0.04, gain: 0.05, sweep: 120 }) }
export const slide = () => sfx.noise({ dur: 0.17, gain: 0.05, filterFreq: 950, filterQ: 0.7, filter: 'bandpass' })
// A piece is knocked off the board and lands with the others.
export function take(n, delay = 0) {
  sfx.noise({ dur: 0.022, gain: 0.26, filterFreq: 2500 + n * 260, filterQ: 1.5, filter: 'bandpass', delay })
  sfx.beep({ freq: 880 + n * 120, type: 'triangle', dur: 0.05, gain: 0.11, sweep: -240, delay })
  put(true, delay + 0.36, 0.45)
}
export function crown(delay = 0) {
  put(false, delay, 0.9)
  ;[1174.66, 1760, 2349.32].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.75 - i * 0.14, gain: 0.05 - i * 0.012, delay: delay + 0.02 + i * 0.07 }))
}
export const cannot = () => { sfx.beep({ freq: 150, type: 'triangle', dur: 0.08, gain: 0.13, sweep: -40 }); sfx.buzz(20) }
export function sweep(n) {
  for (let i = 0; i < Math.min(n, 18); i++) put(i % 2 === 0, 0.12 + i * 0.026 + Math.random() * 0.03, 0.22 + Math.random() * 0.2)
}
export const chirp = (delay = 0) => [[3500, 900], [4300, -700], [3500, 900]].forEach(([freq, sweep], i) => sfx.beep({ freq, type: 'sine', dur: 0.07, gain: 0.02, sweep, delay: delay + i * 0.11 }))

// Little tunes on bars of wood.
const bars = (list, gap) => list.forEach((freq, i) => { sfx.beep({ freq, type: 'sine', dur: 0.3, gain: 0.12, delay: i * gap }); sfx.beep({ freq: freq * 3.9, type: 'sine', dur: 0.06, gain: 0.045, delay: i * gap }) })
export const won = () => { bars([392, 493.88, 587.33, 783.99, 587.33, 783.99, 987.77], 0.11); chirp(0.9) }
export const lost = () => bars([392, 329.63, 293.66, 246.94], 0.18)
export const drawn = () => bars([392, 392, 329.63], 0.18)
