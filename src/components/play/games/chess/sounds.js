// Turned wood with felt under it, set down on a wooden board.
import { getSfx } from '../../../arcade/sfx'

const sfx = getSfx()
function put(low, delay = 0, force = 1) {
  sfx.noise({ dur: 0.045, gain: 0.13 * force, filterFreq: low ? 620 : 820, filterQ: 0.8, filter: 'bandpass', delay })
  sfx.beep({ freq: low ? 148 : 178, type: 'triangle', dur: 0.1, gain: 0.22 * force, sweep: -60, delay })
  sfx.beep({ freq: low ? 430 : 520, type: 'sine', dur: 0.04, gain: 0.05 * force, sweep: -110, delay })
}

/** `san` says what kind of move it was. `glide`: how long the piece is on its way, in ms. */
export function move(san, white, glide = 0) {
  const at = glide / 1000
  if (san.includes('x')) { sfx.beep({ freq: 610, type: 'triangle', dur: 0.045, gain: 0.12, sweep: -190, delay: at * 0.8 }); put(!white, at + 0.03, 1.1) } else put(!white, at)
  if (san.startsWith('O')) put(!white, at + 0.13, 0.8)
  if (san.includes('=')) [659.25, 987.77].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.4, gain: 0.05, delay: at + 0.08 + i * 0.09 }))
  if (san.includes('+')) sfx.beep({ freq: 587.33, type: 'sine', dur: 0.24, gain: 0.06, delay: at + 0.05 })
}
export const cannot = () => { sfx.beep({ freq: 140, type: 'triangle', dur: 0.08, gain: 0.11, sweep: -40 }); sfx.buzz(20) }

const tune = (list, gap) => list.forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.42, gain: 0.06, delay: i * gap }))
export const won = () => tune([392, 493.88, 587.33, 783.99], 0.13)
export const lost = () => tune([392, 349.23, 311.13, 261.63], 0.19)
export const drawn = () => tune([392, 392], 0.2)
