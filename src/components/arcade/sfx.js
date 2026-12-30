// The sounds of the games, made on the spot: no files, one audio context for
// all of them. Everything runs through one bus: harsh waves lose their edge,
// a small room lies behind, and many sounds at once never clip.
//
//   const s = getSfx()
//   s.beep({ freq: 440, type: 'square', dur: 0.08, gain: 0.05, sweep: 0, delay: 0 })
//   s.noise({ dur: 0.25, gain: 0.08, filterFreq: 800 })
//   s.laser() s.hit() s.boom() s.pop() s.chirp() s.coin() s.thrust() s.jump() s.death() s.win()
//   s.climb(n)   the n-th note of a run upwards: chains, combos, lines
//   s.place()    a piece set down on wood, s.slide() one pushed along
//   s.tick()     the smallest answer there is, s.level() a new stage
//   s.pencil(n)  a stroke on paper, a little higher the longer the run
//   s.rub()      an eraser, s.paper() a sheet laid down
//   s.buzz(ms)   a short tremble in the hand, on phones that can
//   const roll = s.going({ filterFreq: 300 })   what lasts: a ball that rolls, a
//   rope that is pulled. roll.to(gain, freq) as often as you like, roll.stop()
//
// Nothing sounds before the first press on the page, and nothing while muted.
import { getTier } from '../../lib/perfTier'

let ctx = null, bus = null, enabled = true

// The tail of a small room: noise that fades within half a second.
const room = () => {
  const n = Math.floor(ctx.sampleRate * 0.55), buffer = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2
  }
  return buffer
}

const build = () => {
  const AC = window.AudioContext || window.webkitAudioContext
  try { ctx = new AC() } catch { return false }
  const limit = ctx.createDynamicsCompressor(), dry = ctx.createGain(), soft = ctx.createBiquadFilter()
  limit.threshold.value = -16
  limit.ratio.value = 6
  limit.connect(ctx.destination)
  dry.gain.value = 1.15
  dry.connect(limit)
  soft.type = 'lowpass'
  soft.frequency.value = 3600
  soft.connect(dry)
  if (getTier() !== 'low') {
    const echo = ctx.createConvolver(), wet = ctx.createGain()
    echo.buffer = room()
    wet.gain.value = 0.2
    dry.connect(echo).connect(wet).connect(limit)
  }
  bus = { dry, soft }
  return true
}

// All of this takes 20 to 90 ms, which the first press of a round would feel. So a
// game has it made while it stands still; it sleeps until something sounds. Before
// anybody has pressed anything on the site no browser allows it, so then it waits.
export const prepareSfx = () => {
  const make = () => { if (!ctx && enabled && build()) { noiseBuffer(); if (ctx.state === 'running') ctx.suspend().catch(() => {}) } }
  let stop = () => removeEventListener('pointerup', soon)
  const soon = () => {
    if (!window.requestIdleCallback) { const later = setTimeout(make, 600); stop = () => clearTimeout(later); return }
    const idle = requestIdleCallback(make, { timeout: 2500 })
    stop = () => cancelIdleCallback(idle)
  }
  if (navigator.userActivation?.hasBeenActive) soon()
  else addEventListener('pointerup', soon, { once: true, passive: true })
  return () => stop()
}

const ready = () => {
  if (!enabled || navigator.userActivation?.hasBeenActive === false) return false
  if (!ctx && !build()) return false
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return true
}

const beep = ({ freq = 440, type = 'square', dur = 0.08, gain = 0.06, sweep = 0, delay = 0 } = {}) => {
  if (!ready()) return
  const t = ctx.currentTime + delay, osc = ctx.createOscillator(), g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (sweep) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + sweep), t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(type === 'square' || type === 'sawtooth' ? bus.soft : bus.dry)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

let hiss = null // two seconds of noise, used from a new place each time
const noiseBuffer = () => {
  if (hiss) return hiss
  hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = hiss.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return hiss
}
const noise = ({ dur = 0.25, gain = 0.08, filterFreq = 800, filterQ = 0.6, sweep = 0, delay = 0, filter: kind = 'lowpass' } = {}) => {
  if (!ready()) return
  const t = ctx.currentTime + delay, src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain()
  src.buffer = noiseBuffer()
  src.loop = true
  filter.type = kind
  filter.Q.value = filterQ
  filter.frequency.setValueAtTime(filterFreq, t)
  if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterFreq + sweep), t + dur)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter).connect(g).connect(bus.dry)
  src.start(t, Math.random() * 1.5)
  src.stop(t + dur + 0.02)
}

// Noise that lasts and changes with what makes it. It costs nothing before the
// first `to` above zero, and is silent while muted.
const going = ({ filterFreq = 300, filterQ = 0.8, filter: kind = 'bandpass' } = {}) => {
  let src = null, filter, g
  const quiet = () => { if (src) g.gain.setTargetAtTime(0, ctx.currentTime, 0.03) }
  return {
    to(gain, freq = filterFreq) {
      if (!src && gain < 0.001) return
      if (!ready()) { quiet(); return }
      if (!src) {
        src = ctx.createBufferSource(); filter = ctx.createBiquadFilter(); g = ctx.createGain()
        src.buffer = noiseBuffer(); src.loop = true
        filter.type = kind; filter.Q.value = filterQ; filter.frequency.value = freq
        g.gain.value = 0
        src.connect(filter).connect(g).connect(bus.dry)
        src.start()
      }
      g.gain.setTargetAtTime(gain, ctx.currentTime, 0.04)
      filter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.05)
    },
    stop() { if (src) { quiet(); src.stop(ctx.currentTime + 0.2); src = null } },
  }
}

const tones = (list, gap, rest) => list.forEach((freq, i) => beep({ freq, type: 'triangle', delay: i * gap, ...rest }))
// Five notes that fit together in any order.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880]

const sounds = {
  laser: () => beep({ freq: 900, type: 'sawtooth', dur: 0.1, gain: 0.05, sweep: -700 }),
  hit: () => { beep({ freq: 320, type: 'square', dur: 0.06, gain: 0.05, sweep: -120 }); noise({ dur: 0.04, gain: 0.03, filterFreq: 2400 }) },
  boom: () => { noise({ dur: 0.42, gain: 0.12, filterFreq: 900, sweep: -780 }); beep({ freq: 110, type: 'sine', dur: 0.34, gain: 0.12, sweep: -75 }) },
  pop: () => beep({ freq: 700, type: 'triangle', dur: 0.06, gain: 0.06, sweep: -300 }),
  chirp: () => beep({ freq: 1400, type: 'triangle', dur: 0.05, gain: 0.05, sweep: 400 }),
  coin: () => { beep({ freq: 988, type: 'triangle', dur: 0.07, gain: 0.07 }); beep({ freq: 1319, type: 'triangle', dur: 0.16, gain: 0.07, delay: 0.06 }) },
  thrust: () => noise({ dur: 0.06, gain: 0.03, filterFreq: 1200 }),
  jump: () => beep({ freq: 400, type: 'triangle', dur: 0.1, gain: 0.06, sweep: 300 }),
  death: () => { beep({ freq: 260, type: 'sawtooth', dur: 0.4, gain: 0.07, sweep: -200 }); noise({ dur: 0.45, gain: 0.07, filterFreq: 700, sweep: -600 }) },
  win: () => tones([523.25, 659.25, 783.99, 1046.5], 0.09, { dur: 0.34, gain: 0.07 }),
  level: () => tones([392, 523.25, 659.25], 0.07, { dur: 0.22, gain: 0.06 }),
  climb: (n = 0) => { const i = Math.max(0, Math.min(14, n)); beep({ freq: SCALE[i % 5] * 2 ** Math.floor(i / 5), type: 'triangle', dur: 0.14, gain: 0.07 }) },
  place: () => { beep({ freq: 190, type: 'sine', dur: 0.09, gain: 0.16, sweep: -90 }); noise({ dur: 0.035, gain: 0.07, filterFreq: 1800 }) },
  slide: () => noise({ dur: 0.13, gain: 0.035, filterFreq: 700, sweep: 900 }),
  tick: () => beep({ freq: 1150, type: 'sine', dur: 0.025, gain: 0.035 }),
  pencil: (n = 1) => { const up = Math.min(n, 12) * 130; noise({ dur: 0.07, gain: 0.16, filterFreq: 2100 + up, sweep: 900, filter: 'bandpass', filterQ: 1.1 }); noise({ dur: 0.06, gain: 0.1, filterFreq: 2900 + up, sweep: -700, delay: 0.05, filter: 'bandpass', filterQ: 1.1 }) },
  rub: () => [0, 0.075, 0.15].forEach((delay, i) => noise({ dur: 0.075, gain: 0.13, filterFreq: 900 + i * 160, sweep: 420, delay, filter: 'bandpass', filterQ: 0.9 })),
  paper: () => { noise({ dur: 0.26, gain: 0.09, filterFreq: 1300, sweep: 3200, filter: 'bandpass', filterQ: 0.7 }); noise({ dur: 0.09, gain: 0.11, filterFreq: 700, sweep: -400, delay: 0.27 }) },
}

// Ten bricks in one frame are one sound, not one ten times as loud.
const last = {}
const once = Object.fromEntries(Object.entries(sounds).map(([name, play]) => [name, (n) => {
  const now = performance.now()
  if (now - (last[name] ?? -99) < 28) return
  last[name] = now
  play(n)
}]))

const api = {
  ...once,
  beep,
  noise,
  going,
  setEnabled: (v) => { enabled = !!v },
  isEnabled: () => enabled,
  buzz: (ms = 12) => { if (enabled && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms) },
}

export const getSfx = () => api
