// The sounds of the roofs: soles on lime, cloth, clay and wood, the wind, wings.
// `near` is 1 for the own runner and less for others.
import strike from '../../../arcade/matter'
import { getSfx } from '../../../arcade/sfx'
import { GAP, HIGH, LOW, WALL } from '../../shared/games/marigold-mile.js'

export default function makeSounds() {
  const s = getSfx(), wind = s.going({ filterFreq: 420, filterQ: 0.5 }), wobble = (k = 0.12) => 1 + (Math.random() - 0.5) * k
  const tones = (list, gap, rest) => list.forEach((freq, i) => s.beep({ freq, type: 'triangle', delay: i * gap, dur: 0.3, gain: 0.07, ...rest }))
  return {
    wind(k) { wind.to(0.045 * k, 260 + 520 * k) },
    step() { s.noise({ dur: 0.035, gain: 0.026, filterFreq: 620 * wobble(0.3), filter: 'bandpass' }) },
    jump(near) { s.beep({ freq: 300 * wobble(0.05), type: 'sine', dur: 0.15, gain: 0.05 * near, sweep: 260 }); s.noise({ dur: 0.07, gain: 0.02 * near, filterFreq: 900, sweep: 900, filter: 'bandpass' }) },
    land(near) { strike('wood', 0.3 * near, { size: 1.5 }); s.noise({ dur: 0.05, gain: 0.05 * near, filterFreq: 500 }) },
    slide(near) { s.noise({ dur: 0.42, gain: 0.05 * near, filterFreq: 1500, sweep: -900, filter: 'bandpass' }) },
    lane(near) { s.noise({ dur: 0.08, gain: 0.03 * near, filterFreq: 700, sweep: 800, filter: 'bandpass' }) },
    hit(what, near) {
      if (what === GAP) { s.beep({ freq: 105, type: 'sine', dur: 0.3, gain: 0.15 * near, sweep: 150 }); s.noise({ dur: 0.2, gain: 0.1 * near, filterFreq: 420, sweep: 500 }) } else if (what === LOW) { strike('stone', 0.8 * near); strike('wood', 0.7 * near, { delay: 0.05 }); s.noise({ dur: 0.18, gain: 0.05 * near, filterFreq: 2600, filter: 'bandpass', delay: 0.04 }) } else if (what === HIGH) { s.noise({ dur: 0.24, gain: 0.13 * near, filterFreq: 800, sweep: 900 }); strike('wood', 0.5 * near, { delay: 0.06, size: 0.8 }) } else if (what === WALL) { strike('wood', near, { size: 1.8 }); s.noise({ dur: 0.12, gain: 0.12 * near, filterFreq: 340 }) }
      if (near === 1) s.buzz(what === GAP ? 20 : 35)
    },
    gust() { s.noise({ dur: 0.7, gain: 0.08, filterFreq: 500, sweep: 1900, filter: 'bandpass' }); tones([659.25, 987.77], 0.07, { gain: 0.045, dur: 0.24 }) },
    wings(near) { for (let i = 0; i < 6; i++) s.noise({ dur: 0.045, gain: 0.03 * near, filterFreq: 900 + 120 * i, filter: 'bandpass', delay: i * 0.062 * wobble() }) },
    ahead() { tones([587.33, 880], 0.06, { gain: 0.035, dur: 0.14 }) },
    count() { s.beep({ freq: 523.25, type: 'sine', dur: 0.12, gain: 0.05 }) },
    go() { tones([783.99, 1174.66], 0.08, { type: 'sine', gain: 0.07 }) },
    home(place) { tones(place === 1 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : place < 4 ? [440, 554.37, 659.25] : [392, 493.88], 0.09, { gain: place === 1 ? 0.08 : 0.055 }) },
    stop() { wind.stop() },
  }
}
