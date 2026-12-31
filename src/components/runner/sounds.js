// The sounds of the path: glass and bells, made from the shared notes (arcade/sfx.js).
import { getSfx } from '../arcade/sfx'

export default function makeSounds() {
  const s = getSfx()
  const bell = (freq, gain, dur = 0.5, delay = 0) => { s.beep({ freq, type: 'sine', dur, gain, delay }); s.beep({ freq: freq * 2.76, type: 'sine', dur: dur * 0.4, gain: gain * 0.35, delay }) }
  let row = 0, last = 0
  return {
    start() { [330, 494, 659].forEach((f, i) => bell(f, 0.045, 0.7, i * 0.11)); s.noise({ dur: 0.7, gain: 0.025, filterFreq: 500, sweep: 1600 }) },
    step(i) { s.beep({ freq: i ? 659 : 587, type: 'sine', dur: 0.07, gain: 0.012 }); s.noise({ dur: 0.035, gain: 0.012, filterFreq: 1500, filterQ: 1.2 }) },
    lane() { s.noise({ dur: 0.15, gain: 0.04, filterFreq: 1100, sweep: 1500, filter: 'bandpass', filterQ: 0.8 }) },
    jump() { s.beep({ freq: 392, type: 'triangle', dur: 0.17, gain: 0.05, sweep: 300 }) },
    land() { bell(294, 0.05, 0.2); s.noise({ dur: 0.07, gain: 0.035, filterFreq: 600 }) },
    slide() { s.noise({ dur: 0.45, gain: 0.045, filterFreq: 3000, sweep: -2000, filter: 'bandpass', filterQ: 0.8 }) },
    /** Coins in a row climb a scale; a pause begins it again. */
    coin(now) { row = now - last < 900 ? row + 1 : 0; last = now; s.climb(row % 13); s.beep({ freq: 2349, type: 'sine', dur: 0.06, gain: 0.016 }) },
    close() { s.noise({ dur: 0.26, gain: 0.06, filterFreq: 700, sweep: 2400, filter: 'bandpass', filterQ: 1.4 }) },
    gift(kind) { (kind === 'magnet' ? [440, 660, 880] : [523, 659, 988]).forEach((f, i) => bell(f, 0.055, 0.5, i * 0.07)); s.buzz(14) },
    spent() { s.beep({ freq: 520, type: 'triangle', dur: 0.2, gain: 0.04, sweep: -220 }) },
    saved() { [2400, 3100, 3700, 2900].forEach((f, i) => s.beep({ freq: f, type: 'sine', dur: 0.24, gain: 0.032, delay: i * 0.035 })); s.noise({ dur: 0.34, gain: 0.1, filterFreq: 5200, sweep: -3400, filter: 'bandpass', filterQ: 0.6 }); s.buzz(35) },
    hurt() { s.beep({ freq: 210, type: 'triangle', dur: 0.2, gain: 0.12, sweep: -110 }); s.noise({ dur: 0.24, gain: 0.07, filterFreq: 3200, sweep: -2200, filter: 'bandpass', filterQ: 0.6 }); bell(1175, 0.03, 0.3, 0.06); bell(880, 0.03, 0.4, 0.16); s.buzz(45) },
    crash() { s.beep({ freq: 140, type: 'sine', dur: 0.34, gain: 0.16, sweep: -90 }); s.noise({ dur: 0.4, gain: 0.09, filterFreq: 3800, sweep: -2900, filter: 'bandpass', filterQ: 0.6 }); [1760, 1480, 1175].forEach((f, i) => s.beep({ freq: f, type: 'sine', dur: 0.3, gain: 0.02, delay: 0.05 + i * 0.05 })); s.buzz(60) },
    falls() { s.beep({ freq: 96, type: 'sine', dur: 0.22, gain: 0.14, sweep: -40 }); s.noise({ dur: 0.16, gain: 0.05, filterFreq: 700 }); bell(392, 0.025, 0.6, 0.05) },
    place(i) { [[392, 523, 784], [440, 587, 880], [330, 494, 740]][i].forEach((f, k) => bell(f, 0.045, 0.9, k * 0.1)) },
    won() { [392, 494, 587, 784, 988, 1175, 1568].forEach((f, i) => bell(f, 0.055, 0.8, 0.15 + i * 0.1)); s.buzz(30) },
    best() { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, 0.05, 0.5, i * 0.08)) },
  }
}
