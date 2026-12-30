// Three small pieces of music, made on the spot. The band plays drums, bass and
// chords; the tune is what the player hits. A note that is missed is not heard.
// The quick notes that are not asked for the band plays too, softly.
//   const band = compose(track)
//   band.play(from, to, now)    starts what lies between two moments of the track
//   band.tune(note, judge)      the player's own note
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'

const sfx = getSfx()
const kick = (d, v = 1) => { sfx.beep({ freq: 132, type: 'sine', dur: 0.2, gain: 0.2 * v, sweep: -92, delay: d }); sfx.noise({ dur: 0.012, gain: 0.05 * v, filterFreq: 3200, delay: d }) }
const clap = (d, v = 1) => { for (const [k, w] of [[0, 0.5], [0.011, 0.6], [0.024, 1]]) sfx.noise({ dur: 0.1 * w + 0.02, gain: 0.07 * v * w, filterFreq: 1700, filter: 'bandpass', filterQ: 0.8, delay: d + k }) }
const snare = (d, v = 1) => { sfx.noise({ dur: 0.14, gain: 0.085 * v, filterFreq: 1900, filter: 'highpass', delay: d }); sfx.beep({ freq: 210, type: 'triangle', dur: 0.08, gain: 0.07 * v, sweep: -60, delay: d }) }
const hat = (d, v = 1, open) => sfx.noise({ dur: open ? 0.16 : 0.03, gain: 0.022 * v, filterFreq: 7600, filter: 'highpass', delay: d })
const bass = (d, f, dur, type = 'triangle') => { sfx.beep({ freq: f, type, dur, gain: type === 'triangle' ? 0.11 : 0.045, delay: d }); sfx.beep({ freq: f * 2, type: 'sine', dur: dur * 0.7, gain: 0.03, delay: d }) }

// Sixteen sixteenths: x loud, o soft, O open.
const STYLES = {
  neon:  { kick: 'x.......x..o....', snare: '....x.......x...', hat: '..x...x...x...xo', bass: 'x.....x.x...x...', chords: 'x.......x.......', hit: clap, tone: 'triangle', chord: ['triangle', 0.024, 1.5] },
  rush:  { kick: 'x...x...x...x...', snare: '....x.......x...', hat: 'o.O.o.O.o.O.o.O.', bass: 'x..x..x.x..x.xx.', chords: '..x..x....x..x..', hit: clap, tone: 'triangle', chord: ['square', 0.011, 0.13] },
  storm: { kick: 'x.x.......x..x..', snare: '....x..o.o..x..o', hat: 'x.xxx.xxx.xxx.xx', bass: 'xxx.xx.xxxx.xx.x', chords: 'x...............', hit: snare, tone: 'sawtooth', chord: ['sawtooth', 0.012, 1.1] },
}
const CHORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]] // over one root in minor
const up = (f, n) => f * 2 ** (n / 12)

export function compose({ id, bpm, root, duration, quiet = [] }) {
  const s = STYLES[id], step = 15000 / bpm, low = root / (root > 300 ? 8 : 4)
  const last = Math.floor((duration - 900) / step / 16) * 16
  function beat(i, d) {
    const at = i % 16, chord = CHORDS[Math.floor(i / 16) % 4], loud = (row) => ({ x: 1, O: 1, o: 0.45 })[row[at]]
    if (i > last) return
    if (i === last) { kick(d); strike('bell', 0.6, { at: root * 2, delay: d }); CHORDS[0].forEach((n) => sfx.beep({ freq: up(root, n), type: 'triangle', dur: 1.6, gain: 0.04, delay: d })); return }
    if (loud(s.kick)) kick(d, loud(s.kick))
    if (loud(s.snare)) s.hit(d, loud(s.snare))
    if (loud(s.hat)) hat(d, loud(s.hat), s.hat[at] === 'O')
    if (loud(s.bass)) bass(d, up(low, chord[0] + (at % 8 === 6 ? 12 : 0)), (step / 1000) * 1.6, id === 'storm' ? 'sawtooth' : 'triangle')
    if (loud(s.chords)) chord.forEach((n) => sfx.beep({ freq: up(root, n), type: s.chord[0], dur: s.chord[2], gain: s.chord[1], delay: d }))
  }
  return {
    step,
    play(from, to, now) {
      for (let i = Math.ceil(from / step - 1e-6); i * step < to - 1e-6; i++) beat(i, Math.max(0, (i * step - now) / 1000))
      for (const n of quiet) if (n.t >= from && n.t < to) sfx.beep({ freq: n.melody * 2, type: s.tone, dur: 0.2, gain: s.tone === 'sawtooth' ? 0.014 : 0.036, delay: Math.max(0, (n.t - now) / 1000) })
    },
    // How strongly the kick drum is moving the air right now, for the loudspeakers.
    push(t) { const i = Math.floor(t / step); for (let k = 0; k < 4; k++) if (i - k >= 0 && i - k <= last && 'xo'.includes(s.kick[(i - k) % 16])) return Math.exp(-(t - (i - k) * step) / 90); return 0 },
    tune(note, judge) {
      const v = judge === 'perfect' ? 1 : judge === 'great' ? 0.85 : 0.65, f = note.melody * 2
      strike('rubber', 0.55 * v, { size: 0.8 })
      sfx.beep({ freq: f, type: s.tone, dur: 0.26, gain: (s.tone === 'sawtooth' ? 0.035 : 0.09) * v })
      sfx.beep({ freq: f * 2, type: 'sine', dur: 0.4, gain: 0.03 * v })
      if (judge === 'perfect') sfx.beep({ freq: f * 3, type: 'sine', dur: 0.3, gain: 0.014 })
      sfx.buzz(8)
    },
  }
}
export const empty = () => strike('felt', 0.35)
export const lost = () => sfx.beep({ freq: 150, type: 'triangle', dur: 0.12, gain: 0.05, sweep: -50 })
export const bravo = (root) => [0, 4, 7, 12, 16].forEach((n, i) => sfx.beep({ freq: up(root * 2, n), type: 'triangle', dur: 0.5, gain: 0.06, delay: i * 0.09 }))
export const cheer = () => { sfx.noise({ dur: 1.8, gain: 0.06, filterFreq: 1200, sweep: 500, filter: 'bandpass', filterQ: 0.5 }); for (let i = 0; i < 16; i++) sfx.noise({ dur: 0.03, gain: 0.03, filterFreq: 1500 + Math.random() * 900, filter: 'bandpass', filterQ: 1, delay: 0.1 + Math.random() * 1.3 }) }
