// What a thing is made of, for the ear. Every material rings in a few tones of
// its own and has a knock of its own; a hard hit is louder, brighter and longer.
//
//   strike('wood', 0.7)                 how hard, 0 to 1
//   strike('steel', 0.4, { size: 2 })   a thing twice as large sounds lower
//   strike('bell', 0.6, { at: 523 })    a bell with a pitch of its own
//
// Two hits of one material within 30 ms are one hit, the harder one.
import { getSfx } from './sfx'

// tones: [Hz, loudness, seconds]; knock: [Hz of the filter, loudness, seconds, kind]
const MATTER = {
  steel:  { tones: [[1870, 0.05, 0.16], [3060, 0.034, 0.11], [4720, 0.02, 0.07]], knock: [5200, 0.05, 0.02, 'highpass'] },
  wood:   { tones: [[196, 0.17, 0.075], [418, 0.07, 0.05]], knock: [1500, 0.1, 0.03, 'lowpass'] },
  stone:  { tones: [[640, 0.045, 0.04], [1490, 0.03, 0.03]], knock: [2600, 0.15, 0.045, 'bandpass'] },
  rubber: { tones: [[168, 0.17, 0.11]], bend: 0.55, knock: [620, 0.06, 0.03, 'lowpass'] },
  felt:   { tones: [[92, 0.12, 0.07]], knock: [380, 0.12, 0.06, 'lowpass'] },
  sand:   { tones: [], knock: [3100, 0.13, 0.16, 'bandpass'] },
  glass:  { tones: [[2480, 0.03, 0.2], [3890, 0.022, 0.15], [5630, 0.014, 0.1]], knock: [7200, 0.06, 0.05, 'highpass'] },
  paper:  { tones: [[290, 0.05, 0.045]], bend: 0.3, knock: [2300, 0.12, 0.07, 'bandpass'] }, // stretched or folded
  coil:   { tones: [[74, 0.24, 0.07], [148, 0.08, 0.04]], bend: 0.6, knock: [2100, 0.09, 0.018, 'lowpass'] }, // a magnet that pulls its iron in
  bell:   { tones: [[1, 0.1, 0.62], [2.76, 0.035, 0.3], [5.4, 0.018, 0.14]], at: 784, knock: [6000, 0.014, 0.012, 'highpass'] },
}

const last = {}
export default function strike(name, force = 0.5, { size = 1, at, gain = 1, delay = 0 } = {}) {
  const { tones, knock, bend = 0, at: own } = MATTER[name], sfx = getSfx()
  const hard = Math.max(0, Math.min(1, force)), now = performance.now(), was = last[name]
  if (hard < 0.02 || (!delay && !at && was && now - was.t < 30 && hard <= was.hard)) return
  if (!delay) last[name] = { t: now, hard }
  const loud = gain * (0.12 + 0.88 * hard ** 1.4), long = 0.7 + 0.5 * hard
  tones.forEach(([hz, vol, dur], i) => {
    const freq = own ? hz * (at ?? own) : (hz / size) * (0.985 + Math.random() * 0.03)
    const g = vol * loud * (i ? 0.35 + 0.65 * hard : 1) // a soft touch has no overtones
    if (g > 0.0006) sfx.beep({ freq, type: 'sine', dur: dur * long, gain: g, sweep: -freq * bend, delay })
  })
  const [hz, vol, dur, filter] = knock
  if (vol * loud > 0.0006) sfx.noise({ dur: dur * long, gain: vol * loud, filterFreq: (hz / size) * (0.55 + 0.45 * hard), filter, delay })
}
