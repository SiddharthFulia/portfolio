// The sounds of the three floors: wood, stone and brass under the feet, the water or
// the wheels below. `near` is 1 for what happens to oneself and less for what is far away.
import { getSfx } from '../../../arcade/sfx'

const FLOORS = {
  harbour: { crack: [210, 'triangle', 0.09], noise: 1100, step: 330, deep: 'water' },
  orchard: { crack: [150, 'sine', 0.12], noise: 720, step: 240, deep: 'water' },
  clockwork: { crack: [640, 'triangle', 0.22], noise: 3200, step: 720, deep: 'wheels' },
}

export default function makeSounds(name) {
  const s = getSfx(), f = FLOORS[name]
  let quiet = 0
  const wobble = (k = 0.12) => 1 + (Math.random() - 0.5) * k
  return {
    crack(near) {
      const now = performance.now()
      if (now < quiet || near < 0.08) return
      quiet = now + 45
      const [freq, type, dur] = f.crack
      s.beep({ freq: freq * wobble(), type, dur, gain: 0.06 * near, sweep: -freq * 0.4 })
      s.noise({ dur: 0.05, gain: 0.07 * near, filterFreq: f.noise * wobble(0.4), filter: 'bandpass' })
    },
    fall(near) {
      if (near < 0.15) return
      s.noise({ dur: 0.32, gain: 0.045 * near, filterFreq: 600, sweep: -420 })
      s.beep({ freq: 120 * wobble(), type: 'sine', dur: 0.25, gain: 0.07 * near, sweep: -60 })
    },
    back(near) { s.beep({ freq: 520 * wobble(0.06), type: 'sine', dur: 0.12, gain: 0.03 * near, sweep: 260 }) },
    step(near) { s.noise({ dur: 0.025, gain: 0.018 * near, filterFreq: f.step * wobble(0.3), filter: 'bandpass' }) },
    jump(near) { s.beep({ freq: 290 * wobble(0.05), type: 'sine', dur: 0.14, gain: 0.055 * near, sweep: 240 }) },
    land(near, hard) { s.noise({ dur: 0.06, gain: (0.03 + 0.05 * hard) * near, filterFreq: f.step }); s.beep({ freq: 105, type: 'sine', dur: 0.08, gain: (0.04 + 0.08 * hard) * near, sweep: -40 }) },
    wind(near) { s.noise({ dur: 0.24, gain: 0.03 * near, filterFreq: 500, sweep: 1300, filter: 'bandpass' }) },
    push(near) {
      s.beep({ freq: 170 * wobble(), type: 'triangle', dur: 0.12, gain: 0.15 * near, sweep: -90 })
      s.noise({ dur: 0.08, gain: 0.1 * near, filterFreq: 900 })
      if (near === 1) s.buzz(25)
    },
    out(near) {
      if (f.deep === 'water') { s.noise({ dur: 0.5, gain: 0.12 * near, filterFreq: 1400, sweep: -1000 }); s.beep({ freq: 330, type: 'sine', dur: 0.3, gain: 0.06 * near, sweep: -230 }) } else {
        for (let i = 0; i < 4; i++) s.beep({ freq: 480 * wobble(0.5), type: 'triangle', dur: 0.12, gain: 0.05 * near, delay: i * 0.07 })
      }
      if (near === 1) { s.beep({ freq: 392, type: 'sine', dur: 0.3, gain: 0.05, sweep: -120, delay: 0.15 }); s.buzz(60) }
    },
    go() { s.beep({ freq: 784, type: 'sine', dur: 0.12, gain: 0.07 }); s.beep({ freq: 1175, type: 'sine', dur: 0.25, gain: 0.06, delay: 0.09 }) },
    won(own) {
      (own ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 659.25]).forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.3, gain: own ? 0.07 : 0.04, delay: i * 0.09 }))
    },
  }
}
