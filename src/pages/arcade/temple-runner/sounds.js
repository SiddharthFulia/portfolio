// What one hears in the ruins. Coins in a row climb a scale, stone answers with
// a low knock, and the monkey is heard before it is seen.
import { getSfx } from '../../../components/arcade/sfx'

export default function makeSounds() {
  const s = getSfx()
  let row = 0, rowAt = 0, foot = 0, quiet = 3, beat = 0
  const hoot = (freq, gain, delay = 0) => { s.beep({ freq, type: 'sine', dur: 0.17, gain, sweep: freq * 0.42, delay }); s.noise({ dur: 0.1, gain: gain * 0.22, filterFreq: freq * 2, filter: 'bandpass', filterQ: 2, delay }) }
  const bark = (freq, gain, delay = 0) => { s.beep({ freq, type: 'sawtooth', dur: 0.09, gain, sweep: freq * 0.7, delay }); s.noise({ dur: 0.08, gain: gain * 0.8, filterFreq: 1900, filter: 'bandpass', filterQ: 1.4, delay }) }
  // Struck wood and struck stone: a short tone with an overtone that is not quite in tune.
  const wood = (freq, gain = 0.09, delay = 0) => { s.beep({ freq, type: 'sine', dur: 0.2, gain, delay }); s.beep({ freq: freq * 3.93, type: 'sine', dur: 0.05, gain: gain * 0.3, delay }) }
  const stone = (freq, gain = 0.06, delay = 0) => { s.beep({ freq, type: 'sine', dur: 0.7, gain, delay }); s.beep({ freq: freq * 2.76, type: 'sine', dur: 0.24, gain: gain * 0.35, delay }) }
  const uff = (freq, gain = 0.07, delay = 0) => { s.beep({ freq, type: 'triangle', dur: 0.16, gain, sweep: -freq * 0.45, delay }); s.noise({ dur: 0.13, gain: gain * 0.55, filterFreq: freq * 3, sweep: -freq, filter: 'bandpass', filterQ: 1.6, delay }) }
  const sounds = {
    coin() {
      const now = performance.now()
      row = now - rowAt < 900 ? row + 1 : 0
      rowAt = now
      s.climb(Math.min(row, 12))
      s.beep({ freq: 2637, type: 'sine', dur: 0.09, gain: 0.018, delay: 0.02 })
      return row + 1
    },
    gem() { [659, 880, 1109, 1319, 1760].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.42 - i * 0.03, gain: 0.055, delay: i * 0.055 })); s.buzz(18) },
    jump() { s.noise({ dur: 0.16, gain: 0.035, filterFreq: 500, sweep: 1500, filter: 'bandpass' }); s.beep({ freq: 210, type: 'sine', dur: 0.12, gain: 0.05, sweep: 150 }) },
    land() { s.beep({ freq: 120, type: 'sine', dur: 0.1, gain: 0.11, sweep: -60 }); s.noise({ dur: 0.08, gain: 0.05, filterFreq: 900 }) },
    slide() { s.noise({ dur: 0.5, gain: 0.05, filterFreq: 1500, sweep: -900, filter: 'bandpass', filterQ: 0.8 }) },
    lane() { s.noise({ dur: 0.09, gain: 0.022, filterFreq: 1100, sweep: 700, filter: 'bandpass' }) },
    edge() { s.beep({ freq: 150, type: 'sine', dur: 0.07, gain: 0.07, sweep: -50 }) },
    // the stones before a corner light up
    now() { s.beep({ freq: 784, type: 'triangle', dur: 0.09, gain: 0.05 }); s.beep({ freq: 784, type: 'triangle', dur: 0.09, gain: 0.05, delay: 0.12 }) },
    turned() { [587, 880, 1175].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.3, gain: 0.05, delay: i * 0.05 })); s.beep({ freq: 98, type: 'sine', dur: 0.2, gain: 0.1, sweep: -30 }) },
    // a foot against a rock, vines in the face
    stub() { s.beep({ freq: 170, type: 'sine', dur: 0.12, gain: 0.17, sweep: -100 }); s.noise({ dur: 0.07, gain: 0.12, filterFreq: 1300 }); s.noise({ dur: 0.3, gain: 0.05, filterFreq: 700, sweep: -400, delay: 0.05 }); uff(330, 0.075, 0.07); s.buzz(30) },
    smack() { s.noise({ dur: 0.045, gain: 0.17, filterFreq: 2300, filter: 'bandpass', filterQ: 0.7 }); s.noise({ dur: 0.34, gain: 0.08, filterFreq: 4200, sweep: -2600, filter: 'bandpass', filterQ: 0.6, delay: 0.02 }); uff(420, 0.07, 0.07); s.buzz(30) },
    power(kind) { if (kind === 'magnet') [220, 330, 440, 554].forEach((f, i) => wood(f, 0.1, i * 0.07)); else [523, 784, 1047].forEach((f, i) => stone(f, 0.06, i * 0.08)); s.buzz(18) },
    low(kind) { for (const delay of [0, 0.15]) if (kind === 'magnet') wood(440, 0.045, delay); else stone(1047, 0.022, delay) },
    spent(kind) { if (kind === 'magnet') { wood(330, 0.05); wood(220, 0.05, 0.09) } else { stone(784, 0.03); stone(523, 0.03, 0.1) } },
    saved(vine) { if (vine) s.noise({ dur: 0.3, gain: 0.09, filterFreq: 3800, sweep: -2200, filter: 'bandpass', filterQ: 0.6 }); else { s.beep({ freq: 130, type: 'sine', dur: 0.14, gain: 0.15, sweep: -70 }); s.noise({ dur: 0.26, gain: 0.11, filterFreq: 1700, sweep: -1200 }) } stone(1175, 0.06); stone(1568, 0.04, 0.05); s.buzz(24) },
    carried() { [392, 587, 784, 1175].forEach((f, i) => stone(f, 0.05, i * 0.06)); s.buzz(18) },
    mission() { s.win() },
    level() { s.level() },
    won() { s.win(); [1319, 1568].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.7, gain: 0.05, delay: 0.38 + i * 0.12 })) },
    best() { [523, 659, 784, 1047, 1319].forEach((freq, i) => s.beep({ freq, type: 'triangle', dur: 0.5, gain: 0.05, delay: i * 0.08 })) },
    end(cause) {
      if (cause === 'gap') { s.noise({ dur: 0.2, gain: 0.07, filterFreq: 900, sweep: -500 }); uff(470, 0.06, 0.05) }
      else if (cause === 'corner') s.noise({ dur: 0.55, gain: 0.09, filterFreq: 1500, sweep: -900, filter: 'bandpass', filterQ: 1.2 }) // heels over stone
      else s.boom()
      s.buzz(40)
    },
    // far: a call through the trees, near: chatter, close: right behind you;
    // drop: down they go, below: they have arrived, a long way down
    call(what, loud = 0.5) {
      if (what === 'drop') { s.beep({ freq: 640, type: 'sine', dur: 0.95, gain: 0.05, sweep: -520 }); s.noise({ dur: 1, gain: 0.05, filterFreq: 1500, sweep: -1200, filter: 'bandpass' }) }
      else if (what === 'below') [[0, 1], [0.24, 0.45], [0.5, 0.2]].forEach(([delay, k]) => { s.beep({ freq: 82, type: 'sine', dur: 0.22, gain: 0.13 * k, sweep: -36, delay }); s.noise({ dur: 0.34, gain: 0.07 * k, filterFreq: 420, sweep: -260, delay }); uff(240, 0.03 * k, delay + 0.09) })
      else if (what === 'far') { hoot(330, 0.022); hoot(392, 0.026, 0.24); hoot(466, 0.02, 0.46) }
      else if (what === 'near') { const g = 0.03 + 0.03 * loud; for (let i = 0; i < 4; i++) bark(430 + i * 45, g, i * 0.1) }
      else if (what === 'close') { const g = 0.05; bark(620, g); bark(760, g, 0.09); s.beep({ freq: 900, type: 'sawtooth', dur: 0.32, gain: 0.035, sweep: 500, delay: 0.18 }) }
      else if (what === 'yelp') s.beep({ freq: 1150, type: 'triangle', dur: 0.32, gain: 0.07, sweep: -800 })
      else if (what === 'step') s.beep({ freq: 74, type: 'sine', dur: 0.07, gain: 0.03 + 0.1 * loud, sweep: -20 })
    },
    // steps of the runner, and what lives here: birds by day, crickets by night
    pass(dt, { speed, ground, hour, monkey }) {
      if (ground && speed > 2) {
        foot -= dt * (2.4 + speed * 0.26)
        if (foot < 0) { foot += 1; s.noise({ dur: 0.045, gain: 0.026, filterFreq: 620 + Math.random() * 260 }) }
      }
      quiet -= dt
      if (quiet < 0) {
        quiet = 2.2 + Math.random() * 4
        if (hour > 1.6 && hour < 2.6) for (let i = 0; i < 5; i++) s.beep({ freq: 4100, type: 'sine', dur: 0.03, gain: 0.006, delay: i * 0.055 })
        else { const f = 1900 + Math.random() * 1200; for (let i = 0; i < 3; i++) s.beep({ freq: f * (1 + i * 0.08), type: 'sine', dur: 0.08, gain: 0.008, sweep: i % 2 ? -400 : 500, delay: i * 0.12 }) }
      }
      // a heart that beats faster the nearer it is
      if (monkey > 0) { beat -= dt * (1.1 + monkey * 1.7); if (beat < 0) { beat += 1; s.beep({ freq: 58, type: 'sine', dur: 0.12, gain: 0.12, sweep: -18 }); s.beep({ freq: 52, type: 'sine', dur: 0.1, gain: 0.08, sweep: -15, delay: 0.16 }) } }
    },
  }
  return sounds
}
