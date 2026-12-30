// The sounds of the run, made from the shared notes and noises (sfx.js).
import { getSfx } from '../../../components/arcade/sfx'

export default function makeSounds() {
  const s = getSfx()
  let row = 0, last = 0
  return {
    start() { s.beep({ freq: 1250, type: 'sine', dur: 0.12, gain: 0.05 }); s.beep({ freq: 1250, type: 'sine', dur: 0.3, gain: 0.05, delay: 0.16 }); s.noise({ dur: 0.5, gain: 0.03, filterFreq: 500, sweep: 1400, delay: 0.1 }) },
    step(left) { s.noise({ dur: 0.045, gain: 0.022, filterFreq: left ? 620 : 760, filterQ: 1.2 }) },
    lane() { s.noise({ dur: 0.14, gain: 0.045, filterFreq: 900, sweep: 1500, filter: 'bandpass', filterQ: 0.8 }) },
    jump() { s.beep({ freq: 300, type: 'triangle', dur: 0.16, gain: 0.055, sweep: 260 }); s.noise({ dur: 0.12, gain: 0.03, filterFreq: 1400, sweep: 900 }) },
    land() { s.beep({ freq: 120, type: 'sine', dur: 0.09, gain: 0.1, sweep: -50 }); s.noise({ dur: 0.07, gain: 0.05, filterFreq: 520 }) },
    slide() { s.noise({ dur: 0.5, gain: 0.05, filterFreq: 2600, sweep: -1900, filter: 'bandpass', filterQ: 0.7 }) },
    /** Coins in a row climb a scale; a pause begins it again. */
    coin(now) { row = now - last < 900 ? row + 1 : 0; last = now; s.climb(row % 13); s.beep({ freq: 2093, type: 'sine', dur: 0.05, gain: 0.018 }) },
    pickup(kind) {
      const up = { magnet: [392, 494, 587], shield: [523, 659, 784], boost: [440, 660, 880, 1320] }[kind]
      up.forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.24, gain: 0.07, delay: i * 0.06 }))
      if (kind === 'boost') s.noise({ dur: 0.8, gain: 0.05, filterFreq: 400, sweep: 2600 })
      s.buzz(14)
    },
    spent() { s.beep({ freq: 520, type: 'triangle', dur: 0.2, gain: 0.04, sweep: -220 }) },
    saved() { [2400, 3100, 3700, 2900].forEach((freq, i) => s.beep({ freq, type: 'sine', dur: 0.24, gain: 0.035, delay: i * 0.035 })); s.noise({ dur: 0.34, gain: 0.11, filterFreq: 5200, sweep: -3400, filter: 'bandpass', filterQ: 0.6 }); s.beep({ freq: 150, type: 'sine', dur: 0.2, gain: 0.12, sweep: -70 }); s.buzz(35) },
    crash() { s.beep({ freq: 130, type: 'sine', dur: 0.32, gain: 0.17, sweep: -85 }); s.noise({ dur: 0.3, gain: 0.13, filterFreq: 1100, sweep: -850 }); s.noise({ dur: 0.5, gain: 0.05, filterFreq: 2600, sweep: -1900, delay: 0.08 }); s.buzz(60) },
    place(i) { [[392, 523, 659], [440, 587, 740], [330, 440, 554]][i].forEach((freq, k) => s.beep({ freq, type: 'triangle', dur: 0.5, gain: 0.05, delay: k * 0.09 })) },
    won() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.5, gain: 0.07, delay: 0.3 + i * 0.09 })); s.buzz(30) },
    best() { [523, 659, 784, 1047, 1319].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.4, gain: 0.07, delay: i * 0.08 })) },
  }
}
