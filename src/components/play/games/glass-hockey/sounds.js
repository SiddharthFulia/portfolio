// The sounds of the table: felt on glass, glass on glass, and a goal.
import { getSfx } from '../../../arcade/sfx'

const loud = (hard, most) => Math.min(1, hard / most) ** 0.8

export default function makeSounds() {
  const s = getSfx(), felt = s.going({ filterFreq: 420, filterQ: 0.7 }), air = s.going({ filterFreq: 1500, filterQ: 0.5 })
  return {
    hit(hard, own) {
      const v = loud(hard, 5), up = 1 + (Math.random() - 0.5) * 0.05
      s.beep({ freq: 1250 * up, type: 'sine', dur: 0.05, gain: 0.05 + 0.16 * v, sweep: -650 })
      s.beep({ freq: 2790 * up, type: 'sine', dur: 0.16 + 0.12 * v, gain: 0.012 + 0.035 * v })
      s.beep({ freq: 4480 * up, type: 'sine', dur: 0.09, gain: 0.006 + 0.016 * v })
      s.noise({ dur: 0.03, gain: 0.03 + 0.08 * v, filterFreq: 2600, filter: 'bandpass' })
      if (own) s.buzz(6 + 12 * v)
    },
    wall(hard) {
      const v = loud(hard, 5), up = 1 + (Math.random() - 0.5) * 0.06
      s.beep({ freq: 640 * up, type: 'sine', dur: 0.07, gain: 0.03 + 0.11 * v, sweep: -260 })
      s.beep({ freq: 1910 * up, type: 'sine', dur: 0.12, gain: 0.006 + 0.022 * v })
      s.noise({ dur: 0.025, gain: 0.02 + 0.04 * v, filterFreq: 1500 })
    },
    /** All the time: how fast the own mallet rubs over the glass and how fast the puck glides. */
    glide(mallet, puck) {
      felt.to(Math.min(0.05, mallet * 0.012), 260 + mallet * 130)
      air.to(Math.min(0.014, puck * 0.004), 900 + puck * 420)
    },
    goal(ours) {
      s.beep({ freq: 98, type: 'sine', dur: 0.5, gain: 0.2, sweep: -45 })
      s.noise({ dur: 0.35, gain: 0.07, filterFreq: 500, sweep: -350 })
      const notes = ours ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568] : [659.25, 523.25, 440, 329.63]
      notes.forEach((freq, i) => {
        const delay = 0.05 + i * (ours ? 0.07 : 0.11), gain = ours ? 0.06 : 0.045
        s.beep({ freq, type: 'sine', dur: 0.55, gain, delay })
        s.beep({ freq: freq * 2.756, type: 'sine', dur: 0.2, gain: gain * 0.22, delay })
      })
      if (ours) s.buzz(40)
    },
    drop() { s.beep({ freq: 880, type: 'sine', dur: 0.06, gain: 0.07, sweep: -300 }); s.beep({ freq: 1760, type: 'sine', dur: 0.2, gain: 0.02 }) },
    go() { s.beep({ freq: 1320, type: 'sine', dur: 0.1, gain: 0.05 }) },
    /** The puck stays too long on one side. */
    late() { s.beep({ freq: 740, type: 'triangle', dur: 0.05, gain: 0.03 }) },
    stop() { felt.stop(); air.stop() },
  }
}
