// Glazed tiles on mortar. Quiet, because one hears them eighty times a game.
import { getSfx } from '../../../components/arcade/sfx'

const s = getSfx()
const NOTES = [659.25, 739.99, 830.61, 987.77, 1108.73]

export default {
  set: (n) => { s.beep({ freq: 1500 + n * 45, type: 'sine', dur: 0.05, gain: 0.05, sweep: -260, delay: 0.13 }); s.beep({ freq: 210, type: 'sine', dur: 0.07, gain: 0.13, sweep: -80, delay: 0.135 }); s.noise({ dur: 0.04, gain: 0.06, filterFreq: 3200, delay: 0.13, filter: 'bandpass', filterQ: 0.9 }); s.buzz(8) },
  chalk: () => s.pencil(2),
  out: () => { s.noise({ dur: 0.07, gain: 0.05, filterFreq: 1500, sweep: 1400, filter: 'bandpass', filterQ: 0.8 }); s.beep({ freq: 900, type: 'sine', dur: 0.04, gain: 0.03, sweep: 300 }) },
  crack: () => { s.noise({ dur: 0.05, gain: 0.1, filterFreq: 4200, filter: 'highpass' }); s.noise({ dur: 0.09, gain: 0.07, filterFreq: 1900, delay: 0.035, filter: 'bandpass', filterQ: 1.4 }); s.beep({ freq: 300, type: 'triangle', dur: 0.09, gain: 0.05, sweep: -140 }) },
  hint: () => { s.beep({ freq: 1318.5, type: 'sine', dur: 0.18, gain: 0.04 }); s.beep({ freq: 1975.5, type: 'sine', dur: 0.24, gain: 0.03, delay: 0.07 }) },
  // A row, column or box is done; more at once climb higher.
  done: (many) => { for (let i = 0; i < Math.min(5, many + 1); i++) s.beep({ freq: NOTES[i], type: 'triangle', dur: 0.26, gain: 0.05, delay: 0.18 + i * 0.075 }) },
  no: () => s.tick(),
  won: () => { for (let i = 0; i < 6; i++) s.beep({ freq: [329.63, 415.3, 493.88, 659.25, 830.61, 987.77][i], type: 'triangle', dur: 0.6, gain: 0.06, delay: 0.3 + i * 0.11 }) },
}
