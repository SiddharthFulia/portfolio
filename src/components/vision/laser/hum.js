// The sound of the light, made on the spot. A soft chord that opens and rises as
// the hands come closer, a note when two fingertips touch, a charge and its ring.
// Quiet on purpose, and silent until wake() is called inside a press.
const CHORDS = {
  prism: { root: 110, waves: ['triangle', 'sine', 'sine'], steps: [1, 1.5, 2.01], open: 1500 },
  ember: { root: 82.41, waves: ['sawtooth', 'triangle', 'sine'], steps: [1, 1.004, 2], open: 900 },
  silk: { root: 130.81, waves: ['sine', 'sine', 'sine'], steps: [1, 1.5, 2.25], open: 2400 },
  storm: { root: 73.42, waves: ['sawtooth', 'sawtooth', 'sine'], steps: [1, 1.497, 0.5], open: 1300 },
}
const NOTES = [4, 4.5, 5, 6, 6.75]      // five that fit together, thumb to little finger
const LOUD = 0.5

export function makeHum() {
  let ctx = null, out, voice, filter, tremble, voices = [], rise, riseGain, hiss, on = true, chord = CHORDS.prism, last = 0

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -20; limit.ratio.value = 8
    out = ctx.createGain(); out.gain.value = on ? LOUD : 0
    out.connect(limit).connect(ctx.destination)
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 200; filter.Q.value = 0.8
    voice = ctx.createGain(); voice.gain.value = 0
    tremble = ctx.createGain(); tremble.gain.value = 1
    const slow = ctx.createOscillator(), depth = ctx.createGain()
    slow.frequency.value = 4.3; depth.gain.value = 0.1
    slow.connect(depth).connect(tremble.gain); slow.start()
    voices = [0.5, 0.3, 0.16].map((g, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain()
      gain.gain.value = g; osc.detune.value = i * 3 - 3
      osc.connect(gain).connect(filter); osc.start()
      return osc
    })
    filter.connect(tremble).connect(voice).connect(out)
    rise = ctx.createOscillator(); riseGain = ctx.createGain()
    rise.type = 'triangle'; riseGain.gain.value = 0
    rise.connect(riseGain).connect(out); rise.start()
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    tune()
  }
  const tune = () => voices.forEach((o, i) => { o.type = chord.waves[i] })
  const glide = (param, to, tau = 0.08) => param.setTargetAtTime(to, ctx.currentTime, tau)
  const awake = () => ctx && on && ctx.state === 'running'

  function note(freq, dur, gain, type = 'sine', to = 0) {
    const t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, t)
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(g).connect(out); osc.start(t); osc.stop(t + dur + 0.05)
  }
  function air(dur, gain, from, to) {
    const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    src.buffer = hiss; src.loop = true
    f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(out); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05)
  }

  return {
    /** Inside a press only: browsers allow sound from there on. */
    wake() {
      try { if (!ctx) build() } catch { ctx = null; return }
      if (on) ctx.resume?.().catch(() => {})
    },
    set(sound) {
      on = sound
      if (!ctx) return
      if (on) ctx.resume?.().catch(() => {})
      glide(out.gain, on ? LOUD : 0, 0.03)
    },
    look(key) { chord = CHORDS[key] ?? CHORDS.prism; if (ctx) tune() },
    follow({ level, near, charge }, events) {
      if (!awake()) return
      glide(voice.gain, level * 0.2)
      glide(filter.frequency, 170 + near ** 1.6 * chord.open)
      const pitch = chord.root * 2 ** ((near * 7) / 12)      // up to a fifth higher
      voices.forEach((o, i) => glide(o.frequency, pitch * chord.steps[i], 0.06))
      glide(riseGain.gain, charge * 0.05, 0.05)
      glide(rise.frequency, chord.root * (2 + 4 * charge), 0.04)
      for (const e of events) {
        if (e.kind === 'touch' && ctx.currentTime - last > 0.05) { last = ctx.currentTime; const f = chord.root * NOTES[e.finger]; note(f, 1.1, 0.1); note(f * 2.76, 0.35, 0.02) }
        if (e.kind === 'release') { air(0.35 + 0.5 * e.strength, 0.05 + 0.1 * e.strength, 2600, 220); note(chord.root * 1.5, 0.5 + 0.4 * e.strength, 0.16 * e.strength + 0.05, 'sine', chord.root * 0.5) }
      }
    },
    /** Silent at once, for a hidden tab or a stopped light; follow() brings it back. */
    hush() { if (ctx) { glide(voice.gain, 0, 0.04); glide(riseGain.gain, 0, 0.03) } },
    level: () => (ctx ? voice.gain.value * out.gain.value : 0),
    close() { ctx?.close().catch(() => {}); ctx = null; voices = [] },
  }
}
