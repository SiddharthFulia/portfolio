// Instruments that can be played live and rendered into a file with the same code.
import { drum, pianoNote } from "./synth.js";
import { guarded } from "./devices.js";
import { hzOf } from "./hear.js";
import { gain, peakOf } from "./wave.js";

const buffers = new WeakMap();
/** The samples of a sound as something this context can play; each is made only once. */
export function bufferFor(ctx, key, make) {
  let kept = buffers.get(ctx);
  if (!kept) buffers.set(ctx, kept = new Map());
  if (!kept.has(key)) { const chs = [make()].flat(), b = ctx.createBuffer(chs.length, chs[0].length, ctx.sampleRate); chs.forEach((c, i) => b.copyToChannel(c, i)); kept.set(key, b); }
  return kept.get(key);
}
export function playBuffer(ctx, out, buffer, when, loud = 1) {
  const s = ctx.createBufferSource(), g = ctx.createGain();
  g.gain.value = loud; s.buffer = buffer; s.connect(g).connect(out); s.start(Math.max(when, ctx.currentTime));
  return s;
}
export const playDrum = (ctx, out, kind, when, loud) => playBuffer(ctx, out, bufferFor(ctx, `d${kind}`, () => drum(kind, ctx.sampleRate)), when, loud);

const waves = new WeakMap();
const PARTIALS = { organ: [0, 1, 0.8, 0.55, 0.45, 0, 0.22, 0, 0.28], strings: [0, 1, 0.62, 0.42, 0.31, 0.24, 0.19, 0.15, 0.12, 0.1, 0.08] };
function waveOf(ctx, kind) { let w = waves.get(ctx); if (!w) waves.set(ctx, w = {}); w[kind] ??= ctx.createPeriodicWave(new Float32Array(PARTIALS[kind].length), new Float32Array(PARTIALS[kind]), { disableNormalization: false }); return w[kind]; }
export const INSTRUMENT_NAMES = { piano: "Piano", organ: "Organ", strings: "Strings", box: "Music box" };

/** Starts a note; the answer ends it: off(when). */
export function startNote(ctx, out, kind, midi, when = ctx.currentTime, loud = 1) {
  const g = ctx.createGain(), at = Math.max(when, ctx.currentTime), end = (src, over) => (then = ctx.currentTime) => { const t = Math.max(then, at + 0.03, ctx.currentTime); g.gain.setTargetAtTime(0, t, over); src.forEach((s) => { try { s.stop(t + over * 8); } catch { /* it has ended by itself */ } }); };
  g.connect(out);
  if (kind === "piano") { const s = ctx.createBufferSource(); s.buffer = bufferFor(ctx, `p${midi}`, () => pianoNote(midi, ctx.sampleRate)); g.gain.value = loud * 1.15; s.connect(g); s.start(at); return end([s], midi > 88 ? 0.4 : 0.07); } // the highest strings of a piano have no damper
  if (kind === "box") {
    const f = hzOf(midi + 12), src = [[1, 0.3, 1.1], [3.01, 0.1, 0.35], [5.4, 0.05, 0.14]].filter(([k]) => f * k < 18000).map(([k, a, long]) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = f * k; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(a * loud, at + 0.003); e.gain.setTargetAtTime(0, at + 0.004, long); o.connect(e).connect(g); o.start(at); o.stop(at + 8); return o; });
    return end(src, 0.5);
  }
  const rise = { organ: 0.012, strings: 0.14 }[kind], top = { organ: 0.19, strings: 0.2 }[kind] * loud, src = (kind === "strings" ? [-6, 6] : [0]).map((cents) => { const o = ctx.createOscillator(); o.setPeriodicWave(waveOf(ctx, kind)); o.frequency.value = hzOf(midi); o.detune.value = cents; o.connect(g); o.start(at); return o; });
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(top / Math.sqrt(src.length), at + rise);
  if (kind === "strings") { const v = ctx.createOscillator(), d = ctx.createGain(); v.frequency.value = 5.2; d.gain.setValueAtTime(0, at); d.gain.linearRampToValueAtTime(6, at + 0.7); v.connect(d); src.forEach((o) => d.connect(o.detune)); v.start(at); src.push(v); }
  return end(src, { organ: 0.02, strings: 0.12 }[kind]);
}

/** Notes [{ at, midi, long }] as a sound that can be saved. */
export async function render(notes, kind, rate = 44100, tail = 2) {
  const long = Math.max(0.1, ...notes.map((n) => n.at + n.long)) + tail, ctx = new OfflineAudioContext(2, Math.ceil(long * rate), rate), all = ctx.createGain();
  guarded(ctx, all);
  notes.forEach((n) => startNote(ctx, all, kind, n.midi, n.at)(n.at + n.long));
  const b = await ctx.startRendering();
  const chs = [b.getChannelData(0), b.getChannelData(1)], top = peakOf(chs);
  return { rate, chs: top > 0.95 ? gain(chs, 0.95 / top) : chs };
}
