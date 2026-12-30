// Shells of almond and sugar: a soft landing, and a bite. Quiet and short.
import { getSfx } from '../../../components/arcade/sfx'

const s = getSfx()
const bite = (delay, pitch) => { s.noise({ dur: 0.045, gain: 0.075, filterFreq: 2600 * pitch, delay, filter: 'bandpass', filterQ: 1.2 }); s.noise({ dur: 0.07, gain: 0.05, filterFreq: 1150 * pitch, sweep: -500, delay: delay + 0.02, filter: 'bandpass', filterQ: 0.9 }) }

export default {
  pick: () => s.beep({ freq: 620, type: 'sine', dur: 0.045, gain: 0.04, sweep: 160 }),
  // A run of jumps with the same sweet climbs a little.
  jump: (run = 0) => {
    const up = 1 + Math.min(run, 6) * 0.045
    bite(0.07, up); bite(0.19, up * 0.92)
    s.beep({ freq: 250, type: 'sine', dur: 0.08, gain: 0.12, sweep: -90, delay: 0.23 }); s.beep({ freq: 1560 * up, type: 'sine', dur: 0.05, gain: 0.022, delay: 0.235 })
    s.buzz(8)
  },
  back: () => { s.beep({ freq: 330, type: 'sine', dur: 0.07, gain: 0.07, sweep: 120 }); s.noise({ dur: 0.05, gain: 0.03, filterFreq: 1500, filter: 'bandpass' }) },
  no: () => s.beep({ freq: 210, type: 'sine', dur: 0.09, gain: 0.07, sweep: -50 }),
  fresh: () => { for (let i = 0; i < 5; i++) s.beep({ freq: 900 + i * 130, type: 'sine', dur: 0.05, gain: 0.022, delay: 0.04 + i * 0.05 }) },
}
