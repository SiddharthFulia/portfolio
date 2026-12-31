// The sounds of the loft: the roller on dry linen and in wet paint, a tin that is thrown and lands.
import { getSfx } from '../../../arcade/sfx'

export default function makeSounds() {
  const s = getSfx(), nap = s.going({ filterFreq: 900, filterQ: 0.6 }), wet = s.going({ filterFreq: 420, filterQ: 2.2 })
  const wobble = (k = 0.12) => 1 + (Math.random() - 0.5) * k
  return {
    /** All the time: how fast the own roller goes, and on what: 0 linen, 1 the own colour, 2 the other one. */
    roll(speed, on, t) {
      const v = Math.min(1, speed / 6)
      nap.to(v * (on === 0 ? 0.020 : 0.006), 700 + 500 * v)
      wet.to(v * (on === 1 ? 0.030 : on === 2 ? 0.044 : 0.010), (on === 2 ? 230 : 380) + 160 * v + 60 * Math.sin(t * 23))
    },
    throw(near) { s.noise({ dur: 0.2, gain: 0.07 * near, filterFreq: 500, sweep: 1500, filter: 'bandpass' }); s.beep({ freq: 210 * wobble(), type: 'sine', dur: 0.16, gain: 0.06 * near, sweep: 190 }) },
    splash(near) {
      if (near < 0.06) return
      s.noise({ dur: 0.3, gain: 0.17 * near, filterFreq: 1500 * wobble(0.3), sweep: -1250 })
      s.beep({ freq: 150 * wobble(), type: 'sine', dur: 0.2, gain: 0.15 * near, sweep: -95 })
      for (let i = 0; i < 4; i++) s.beep({ freq: 620 * wobble(0.7), type: 'sine', dur: 0.05, gain: 0.03 * near, sweep: 380, delay: 0.09 + i * 0.05 * wobble(0.6) })
    },
    pushed() { s.noise({ dur: 0.35, gain: 0.1, filterFreq: 700, sweep: 900, filter: 'bandpass' }); s.beep({ freq: 420, type: 'sine', dur: 0.32, gain: 0.07, sweep: -240 }); s.buzz(45) },
    /** The tin holds enough for a throw, and then it is full. */
    ready(full) { s.beep({ freq: full ? 880 : 587, type: 'sine', dur: 0.09, gain: 0.035, sweep: 160 }) },
    empty() { s.beep({ freq: 190, type: 'triangle', dur: 0.07, gain: 0.05, sweep: -50 }) },
    go() { s.beep({ freq: 698, type: 'sine', dur: 0.12, gain: 0.07 }); s.beep({ freq: 1047, type: 'sine', dur: 0.25, gain: 0.06, delay: 0.09 }) },
    last(second) { s.beep({ freq: second === 1 ? 1175 : 880, type: 'sine', dur: 0.07, gain: 0.06 }) },
    end(ours) { (ours ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 587.33]).forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.32, gain: ours ? 0.07 : 0.045, delay: i * 0.1 })) },
    stop() { nap.stop(); wet.stop() },
  }
}
