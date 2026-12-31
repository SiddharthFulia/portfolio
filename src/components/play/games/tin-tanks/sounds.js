// The sounds of the sandbox: clockwork, corks, marbles on wood, and tin that falls apart.
import { getSfx } from '../../../arcade/sfx'

export default function makeSounds() {
  const s = getSfx(), sand = s.going({ filterFreq: 1100, filterQ: 0.5 }), fence = s.going({ filterFreq: 170, filterQ: 1.4 })
  const wobble = (k = 0.12) => 1 + (Math.random() - 0.5) * k
  let teeth = 0
  const tin = (gain, base) => [1, 1.51, 2.24, 3.17].forEach((k, i) => s.beep({ freq: base * k * wobble(0.04), type: i % 2 ? 'sine' : 'triangle', dur: 0.32 - i * 0.05, gain: gain / (1 + i * 0.6) }))
  return {
    /** All the time: the own clockwork, and the fence that moves in. */
    drive(speed, dt, moves) {
      const v = Math.min(1, Math.abs(speed) / 3.2)
      sand.to(v * 0.014, 900 + 500 * v)
      fence.to(moves ? 0.05 : 0, 150 + 30 * Math.random())
      teeth += dt * v * 15
      if (teeth > 1) { teeth %= 1; s.beep({ freq: 2100 * wobble(0.16), type: 'square', dur: 0.012, gain: 0.011 }) }
    },
    fire(near) { s.beep({ freq: 330 * wobble(), type: 'sine', dur: 0.09, gain: 0.15 * near, sweep: 380 }); s.noise({ dur: 0.05, gain: 0.11 * near, filterFreq: 1700 }) },
    /** On wood, higher with the second time. */
    knock(near, hops) { if (near > 0.05) { s.beep({ freq: (hops ? 760 : 980) * wobble(), type: 'triangle', dur: 0.045, gain: 0.09 * near, sweep: -260 }); s.noise({ dur: 0.02, gain: 0.05 * near, filterFreq: 3200 }) } },
    done(near) { if (near > 0.05) s.noise({ dur: 0.12, gain: 0.05 * near, filterFreq: 900, sweep: -600 }) },
    lid(own) { tin(own ? 0.10 : 0.06, 520); s.noise({ dur: 0.05, gain: 0.09, filterFreq: 5200 }); if (own) s.buzz(60) },
    apart(own) {
      tin(own ? 0.11 : 0.08, 300)
      for (let i = 0; i < 5; i++) s.beep({ freq: 250 + 330 * (i % 2) + i * 60, type: 'sine', dur: 0.11, gain: 0.075, sweep: i % 2 ? -260 : 330, delay: 0.05 + i * 0.075 }) // the spring
      for (let i = 0; i < 4; i++) s.beep({ freq: 1300 * wobble(0.7), type: 'triangle', dur: 0.05, gain: 0.035, delay: 0.42 + i * 0.09 * wobble(0.5) })
      if (own) s.buzz([70, 40, 110])
    },
    empty() { s.beep({ freq: 240, type: 'square', dur: 0.02, gain: 0.035 }) },
    ready() { [0, 0.09, 0.18, 0.27, 0.36].forEach((delay, i) => s.beep({ freq: 900 + i * 90, type: 'square', dur: 0.016, gain: 0.03, delay })) }, // it is wound up
    go() { s.beep({ freq: 784, type: 'triangle', dur: 0.1, gain: 0.07 }); s.beep({ freq: 1175, type: 'triangle', dur: 0.22, gain: 0.07, delay: 0.08 }) },
    closing() { [0, 0.16].forEach((delay) => s.beep({ freq: 466, type: 'triangle', dur: 0.12, gain: 0.07, delay })) },
    won(own) { (own ? [523.25, 659.25, 783.99, 1046.5] : [392, 493.88, 587.33]).forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.26, gain: own ? 0.075 : 0.045, delay: 0.25 + i * 0.09 })) },
    stop() { sand.stop(); fence.stop() },
  }
}
