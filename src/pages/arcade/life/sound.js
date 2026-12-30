// Life on a stone in the sun: a small thumb piano for the generations, taps on slate
// for the hand. Every sound follows a press: the cells only play once Play is on.
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24] // five notes, so anything fits together
const note = (i) => 261.6 * 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, i))] / 12)
const sfx = getSfx()
let lastNote = 0, lastTouch = 0

const pluck = (freq, gain, delay = 0) => { sfx.beep({ freq, type: 'sine', dur: 0.5, gain, delay }); sfx.beep({ freq: freq * 5.4, type: 'sine', dur: 0.06, gain: gain * 0.25, delay }) }

// How many were born, against how many live, picks the note; at most five a second.
export function generation(life, now) {
  if (now - lastNote < 195 || !life.born) return
  lastNote = now
  const lively = Math.sqrt(life.born / Math.max(1, life.count))
  pluck(note(Math.round(lively * 9) + (life.gen % 3) - 1), 0.028 + Math.min(0.022, life.born / 8000))
  if (life.gen % 8 < 1) pluck(note(0) / 2, 0.04)
}
export function touch(on, height) {
  const now = performance.now()
  if (now - lastTouch < 45) return
  lastTouch = now
  if (on) { strike('stone', 0.16, { size: 0.25, gain: 0.5 }); pluck(note(Math.round((1 - height) * 10)), 0.03) } else sfx.noise({ dur: 0.07, gain: 0.05, filterFreq: 1900, sweep: 900 })
}
export const lay = () => { [0, 2, 4, 6].forEach((n, i) => pluck(note(n + 1), 0.045, i * 0.055)); strike('stone', 0.4, { size: 0.5 }) }
export const task = () => { [3, 5, 7, 10].forEach((n, i) => pluck(note(n), 0.06, i * 0.1)); pluck(note(0), 0.06, 0.4); sfx.buzz(30) }
export const link = () => [4, 7].forEach((n, i) => pluck(note(n), 0.05, i * 0.09))
