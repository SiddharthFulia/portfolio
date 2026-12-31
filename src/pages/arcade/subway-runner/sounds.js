// The sounds of the run, made from the shared notes and noises (sfx.js).
import { getSfx } from '../../../components/arcade/sfx'

export default function makeSounds() {
  const s = getSfx()
  let row = 0, last = 0, ended = 0
  const { noise, beep } = s
  const ring = (notes, dur, gain, type = 'sine') => notes.forEach((freq, i) => beep({ freq, type, dur: dur * (1 - i * 0.12), gain: gain / (1 + i * 0.5) }))
  // What each thing says when somebody runs into it; `p` is how hard.
  const things = {
    board: (p) => { beep({ freq: 210, type: 'triangle', dur: 0.09, gain: 0.13 * p, sweep: -90 }); noise({ dur: 0.07, gain: 0.12 * p, filterFreq: 1500, filterQ: 1.4 }); noise({ dur: 0.05, gain: 0.06 * p, filterFreq: 2300, delay: 0.09 }) },
    drum: (p) => { beep({ freq: 120, type: 'triangle', dur: 0.22, gain: 0.16 * p, sweep: -45 }); beep({ freq: 246, type: 'sine', dur: 0.12, gain: 0.07 * p, sweep: -60 }); noise({ dur: 0.08, gain: 0.08 * p, filterFreq: 900 }) },
    rolls: () => { noise({ dur: 0.95, gain: 0.07, filterFreq: 260, sweep: -90, filterQ: 1.2 }); for (let i = 0; i < 5; i++) beep({ freq: 92 - i * 4, type: 'triangle', dur: 0.09, gain: 0.05 - i * 0.007, delay: 0.1 + i * 0.15 }) },
    pipe: (p) => { ring([196, 523, 811, 1270], 0.9, 0.075 * p); noise({ dur: 0.06, gain: 0.1 * p, filterFreq: 3000 }) },
    water: () => { noise({ dur: 1.3, gain: 0.075, filterFreq: 4200, sweep: -2600, filter: 'bandpass', filterQ: 0.5 }); noise({ dur: 0.35, gain: 0.05, filterFreq: 7000, filter: 'highpass' }) },
    wheel: () => ring([1320, 1980, 2870], 0.32, 0.03),
    sign: (p) => { ring([311, 742, 1180, 1690], 0.8, 0.06 * p); noise({ dur: 0.09, gain: 0.11 * p, filterFreq: 2400 }); [0.3, 0.62, 0.98].forEach((delay, i) => beep({ freq: 1480 - i * 90, type: 'triangle', dur: 0.1, gain: 0.018, sweep: 160, delay })) },
    lampOut: () => { beep({ freq: 1900, type: 'triangle', dur: 0.05, gain: 0.03, sweep: -1200 }); noise({ dur: 0.05, gain: 0.05, filterFreq: 5200, filter: 'highpass' }) },
    lamp: () => ring([1760, 2640], 0.14, 0.022),
    cloth: (p) => { for (let i = 0; i < 4; i++) noise({ dur: 0.1, gain: (0.1 - i * 0.018) * p, filterFreq: 700 - i * 60, sweep: 500, filterQ: 0.9, delay: i * 0.085 }) },
    tin: (k) => { ring([640 * k, 1490 * k, 2210 * k], 0.22, 0.045, 'triangle'); noise({ dur: 0.16, gain: 0.07, filterFreq: 900, sweep: -500, filterQ: 1.6, delay: 0.02 }) },
    duct: (p) => { ring([87, 174, 233, 466], 1.1, 0.11 * p, 'triangle'); beep({ freq: 150, type: 'sine', dur: 0.7, gain: 0.07 * p, sweep: 46, delay: 0.05 }); noise({ dur: 0.35, gain: 0.08 * p, filterFreq: 1400, sweep: -900 }) },
  }
  return {
    thing: (name, power = 1) => things[name](Math.min(1.2, power)),
    start() { s.beep({ freq: 1250, type: 'sine', dur: 0.12, gain: 0.05 }); s.beep({ freq: 1250, type: 'sine', dur: 0.3, gain: 0.05, delay: 0.16 }); s.noise({ dur: 0.5, gain: 0.03, filterFreq: 500, sweep: 1400, delay: 0.1 }) },
    step(left) { s.noise({ dur: 0.045, gain: 0.022, filterFreq: left ? 620 : 760, filterQ: 1.2 }) },
    lane() { s.noise({ dur: 0.14, gain: 0.045, filterFreq: 900, sweep: 1500, filter: 'bandpass', filterQ: 0.8 }) },
    jump() { s.beep({ freq: 300, type: 'triangle', dur: 0.16, gain: 0.055, sweep: 260 }); s.noise({ dur: 0.12, gain: 0.03, filterFreq: 1400, sweep: 900 }) },
    land() { s.beep({ freq: 120, type: 'sine', dur: 0.09, gain: 0.1, sweep: -50 }); s.noise({ dur: 0.07, gain: 0.05, filterFreq: 520 }) },
    slide() { s.noise({ dur: 0.5, gain: 0.05, filterFreq: 2600, sweep: -1900, filter: 'bandpass', filterQ: 0.7 }) },
    /** Coins in a row climb a scale; a pause begins it again. */
    coin(now) { row = now - last < 900 ? row + 1 : 0; last = now; s.climb(row % 13); s.beep({ freq: 2093, type: 'sine', dur: 0.05, gain: 0.018 }) },
    /** `more`: another one is on already, so this one only joins in. */
    pickup(kind, more) {
      const up = { magnet: [392, 494, 587], shield: [523, 659, 784], boost: [440, 660, 880, 1320] }[kind]
      up.forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.24, gain: more ? 0.042 : 0.07, delay: i * 0.06 }))
      if (kind === 'boost') s.noise({ dur: 0.8, gain: more ? 0.03 : 0.05, filterFreq: 400, sweep: 2600 })
      s.buzz(14)
    },
    /** One of them has only a moment left. */
    soon() { for (const delay of [0, 0.13]) s.beep({ freq: 1180, type: 'sine', dur: 0.05, gain: 0.03, delay }) },
    /** It is over. Several at once are one sound. */
    spent(now) { if (now - ended < 300) return; ended = now; s.beep({ freq: 520, type: 'triangle', dur: 0.2, gain: 0.04, sweep: -220 }) },
    saved() { [2400, 3100, 3700, 2900].forEach((freq, i) => s.beep({ freq, type: 'sine', dur: 0.24, gain: 0.035, delay: i * 0.035 })); s.noise({ dur: 0.34, gain: 0.11, filterFreq: 5200, sweep: -3400, filter: 'bandpass', filterQ: 0.6 }); s.beep({ freq: 150, type: 'sine', dur: 0.2, gain: 0.12, sweep: -70 }); s.buzz(35) },
    /** The body and the thing meet; the thing has its own voice above. */
    crash(hit) {
      const flat = hit === 'splat' || hit === 'side'
      s.beep({ freq: flat ? 150 : 175, type: 'sine', dur: 0.2, gain: 0.15, sweep: -95 })
      s.noise({ dur: flat ? 0.12 : 0.08, gain: flat ? 0.14 : 0.08, filterFreq: flat ? 1700 : 900, sweep: -600 })
      if (hit === 'splat') s.beep({ freq: 760, type: 'sine', dur: 0.42, gain: 0.03, sweep: -520, delay: 0.32 }) // slides down it
      if (hit === 'plow') s.noise({ dur: 0.5, gain: 0.05, filterFreq: 1900, sweep: -1300, filter: 'bandpass', filterQ: 0.8, delay: 0.1 })
      s.buzz(60)
    },
    /** … and then the ground. */
    falls(hit) { const p = hit === 'plow' ? 0.5 : 1; s.beep({ freq: 105, type: 'sine', dur: 0.24, gain: 0.15 * p, sweep: -50 }); s.noise({ dur: 0.14, gain: 0.09 * p, filterFreq: 620, sweep: -300 }); [1240, 1560, 1240].forEach((freq, i) => s.beep({ freq, type: 'sine', dur: 0.12, gain: 0.012, sweep: 120, delay: 0.3 + i * 0.17 })) },
    place(i) { [[392, 523, 659], [440, 587, 740], [330, 440, 554]][i].forEach((freq, k) => s.beep({ freq, type: 'triangle', dur: 0.5, gain: 0.05, delay: k * 0.09 })) },
    won() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.5, gain: 0.07, delay: 0.3 + i * 0.09 })); s.buzz(30) },
    best() { [523, 659, 784, 1047, 1319].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.4, gain: 0.07, delay: i * 0.08 })) },
  }
}
