// Small jobs on sound files, all in the browser.
import { baseName } from "../../parts/files.js";
import { problem } from "../../problem.js";
import { lasting } from "./clock.js";
import { sampleFile } from "./soundEdit.js";
import { SAVE_AS, SOUND, named, openSound, saveSound } from "./sound.js";
import { effect } from "./synth.js";
import { resample, speedAndPitch } from "./stretch.js";
import { blend, channels, db, fade, gain, join, peakOf, quietParts, reverse, slice, toDb, wavOf } from "./wave.js";

const tool = (o) => ({ kind: "files", accept: SOUND, example: () => [sampleFile()], title: o.many ? "Drop sounds here" : "Drop a sound here", note: "MP3, WAV, M4A, OGG, FLAC, or a film with sound", ...o });
const lengthIn = (s) => s.chs[0].length / s.rate;

export const joinSounds = tool({
  example: () => [sampleFile(), new File([wavOf([effect("tada")], 44100)], "ta-da.wav", { type: "audio/wav" })],
  many: true, order: true, least: 2, verb: "Join", short: "Add a second sound, then put them in order with the arrows.",
  fields: [
    { id: "how", label: "Between two", type: "choice", options: [["cut", "Nothing"], ["gap", "A pause"], ["fade", "Fade over"]], wide: true },
    { id: "gap", label: "How long", type: "slider", min: 0.1, max: 10, step: 0.1, default: 1, unit: " s", when: (v) => v.how !== "cut" },
    { id: "even", label: "Bring all to the same peak", hint: "Helps when one recording is much quieter than the others.", type: "switch" }, SAVE_AS,
  ],
  async run(files, v, { progress, signal }) {
    const all = [];
    for (const [i, f] of files.entries()) { all.push(await openSound(f)); progress((0.6 * (i + 1)) / files.length); if (signal.aborted) return null; }
    const rate = Math.max(...all.map((s) => s.rate)), wide = Math.max(...all.map((s) => Math.min(2, s.chs.length)));
    if (all.reduce((n, s) => n + lengthIn(s), 0) > 5400) problem("Together they are longer than 90 minutes, too much for the memory of a browser.");
    let out = null;
    for (const s of all) {
      let chs = await resample(s.chs.slice(0, 2), rate / s.rate, { signal });
      if (wide === 2) chs = channels(chs, "stereo");
      if (v.even) { const p = peakOf(chs); if (p > 0.001) chs = gain(chs, db(-1) / p); }
      const n = Math.round(v.gap * rate);
      out = !out ? chs : v.how === "fade" ? blend(out, chs, n) : v.how === "gap" ? join(out, out.map(() => new Float32Array(n)), chs) : join(out, chs);
    }
    return { ...(await saveSound({ rate, chs: out }, v.as, named(files[0], "joined"), { signal, progress: (p) => progress(0.7 + p * 0.3) })), note: `${files.length} sounds, ${lasting(out[0].length / rate)}` };
  },
});

export const reverseSound = tool({
  many: true, each: true, auto: true, fields: [SAVE_AS],
  async run(file, v, o) { const s = await openSound(file); return saveSound({ ...s, chs: reverse(s.chs) }, v.as, named(file, "reversed"), o); },
});

export const soundToWav = tool({
  many: true, each: true, verb: "Make WAV",
  fields: [
    { id: "bits", label: "Bits", type: "choice", options: [["16", "16"], ["24", "24"], ["32", "32 float"]] },
    { id: "rate", label: "Samples a second", type: "choice", options: [["keep", "As they are"], ["48000", "48,000"], ["44100", "44,100"], ["32000", "32,000"], ["22050", "22,050"], ["16000", "16,000"], ["8000", "8,000"]] },
    { id: "side", label: "Channels", type: "choice", options: [["keep", "As they are"], ["mono", "Mono"], ["stereo", "Stereo"], ["left", "Only the left one"], ["right", "Only the right one"], ["swap", "Left and right swapped"]] },
  ],
  async run(file, v, { signal, progress }) {
    const s = await openSound(file), rate = v.rate === "keep" ? s.rate : Number(v.rate), chs = await resample(channels(s.chs, v.side), rate / s.rate, { signal, progress });
    return { ...(await saveSound({ rate, chs }, "wav", baseName(file.name), { bits: Number(v.bits) })), note: `${rate.toLocaleString("en-US")} Hz, ${v.bits} bit, ${chs.length === 1 ? "mono" : chs.length === 2 ? "stereo" : `${chs.length} channels`}` };
  },
});

export const changeVolume = tool({
  many: true, each: true, verb: "Change",
  fields: [
    { id: "how", label: "Volume", type: "choice", options: [["full", "As loud as it goes"], ["by", "By a step"], ["keep", "As it is"]], wide: true },
    { id: "by", label: "Louder or quieter", type: "slider", min: -30, max: 30, step: 0.5, default: 6, show: (n) => `${n > 0 ? "+" : ""}${n} dB`, hint: "+6 dB doubles the waves, +10 dB sounds about twice as loud.", when: (v) => v.how === "by", wide: true },
    { id: "in", label: "Fade in", type: "slider", min: 0, max: 15, step: 0.5, default: 0, unit: " s" }, { id: "out", label: "Fade out", type: "slider", min: 0, max: 15, step: 0.5, default: 0, unit: " s" }, SAVE_AS,
  ],
  async run(file, v, o) {
    const s = await openSound(file), peak = peakOf(s.chs), n = s.chs[0].length;
    if (peak < 1e-5) problem("There is only silence in this file.");
    const most = db(-0.3) / peak, want = v.how === "full" ? most : v.how === "by" ? db(v.by) : 1, k = v.how === "by" && v.by > 0 ? Math.max(1, Math.min(want, most)) : want;
    let chs = gain(s.chs, k);
    if (v.in) chs = fade(chs, 0, Math.min(n, Math.round(v.in * s.rate)), true);
    if (v.out) chs = fade(chs, Math.max(0, n - Math.round(v.out * s.rate)), n, false);
    const got = toDb(k), said = `${got >= 0.05 ? "+" : ""}${(Math.abs(got) < 0.05 ? 0 : got).toFixed(1)} dB`;
    return { ...(await saveSound({ ...s, chs }, v.as, named(file, "volume"), o)), note: v.how === "by" && want > k + 0.001 ? `${said}, not more: louder than that it would crackle` : said };
  },
});

export const speedAndPitchTool = tool({
  verb: "Change",
  fields: [
    { id: "tempo", label: "Speed", type: "slider", min: 0.5, max: 2, step: 0.05, default: 0.8, show: (n) => `${n}x`, wide: true, hint: "The pitch stays where it is, for practising a song or typing up an interview." },
    { id: "semi", label: "Pitch", type: "slider", min: -12, max: 12, step: 1, default: 0, show: (n) => (n ? `${n > 0 ? "+" : ""}${n} semitones` : "as it is"), wide: true, hint: "12 semitones are one octave." },
    { id: "cents", label: "Fine tuning", type: "slider", min: -50, max: 50, default: 0, show: (n) => (n ? `${n > 0 ? "+" : ""}${n} cents` : "none") }, SAVE_AS,
  ],
  async run([file], v, { progress, signal }) {
    const semi = Number(v.semi) + Number(v.cents) / 100;
    if (Number(v.tempo) === 1 && !semi) problem("Move one of the sliders first. This would change nothing.");
    const s = await openSound(file), chs = await speedAndPitch(s.chs, s.rate, Number(v.tempo), semi, { signal, progress: (p) => progress(p * 0.9) });
    return { ...(await saveSound({ rate: s.rate, chs }, v.as, named(file, `${v.tempo === 1 ? "" : `${v.tempo}x`}${semi ? `${semi > 0 ? "+" : ""}${semi}` : ""}`), { signal })), note: `${lasting(chs[0].length / s.rate)}, was ${lasting(lengthIn(s))}` };
  },
});

export const removeSilence = tool({
  many: true, each: true, verb: "Cut the pauses",
  fields: [
    { id: "level", label: "Quiet means below", type: "slider", min: -70, max: -20, default: -42, unit: " dB", hint: "Move it to the right when there is noise in the background.", wide: true },
    { id: "least", label: "Pauses longer than", type: "slider", min: 0.2, max: 5, step: 0.1, default: 0.7, unit: " s" }, { id: "keep", label: "Leave of each pause", type: "slider", min: 0, max: 1, step: 0.05, default: 0.3, unit: " s" }, SAVE_AS,
  ],
  async run(file, v, o) {
    const s = await openSound(file), n = s.chs[0].length, quiet = quietParts(s.chs, s.rate, db(v.level), v.least * s.rate), half = Math.round((v.keep * s.rate) / 2);
    if (!quiet.length) return { text: `There is no pause longer than ${v.least} seconds below ${v.level} dB in "${file.name}". Move the first slider to the right if you can hear one.`, label: "Nothing to cut" };
    if (quiet.length === 1 && quiet[0][0] === 0 && quiet[0][1] === n) problem("All of it is quieter than that. Move the first slider to the left.");
    let out = null, at = 0;
    const soft = Math.round(s.rate * 0.006), add = (a, b) => { if (b <= a) return; const p = slice(s.chs, a, b); out = out ? blend(out, p, soft) : p; };
    for (const [a, b] of quiet) { add(at, a === 0 ? 0 : Math.min(b, a + half)); at = b === n ? n : Math.max(a + (a === 0 ? 0 : half), b - half); }
    add(at, n);
    return { ...(await saveSound({ ...s, chs: out }, v.as, named(file, "without-pauses"), o)), note: `${quiet.length} ${quiet.length === 1 ? "pause" : "pauses"} cut, ${lasting((n - out[0].length) / s.rate)} shorter` };
  },
});

export const loopMaker = tool({
  verb: "Make the loop",
  fields: [
    { id: "over", label: "Fade the end into the start", type: "slider", min: 0.05, max: 8, step: 0.05, default: 1, unit: " s", hint: "Long for wind, rain or pads, short for a beat.", wide: true },
    { id: "times", label: "Times in the file", type: "slider", min: 1, max: 20, default: 4, hint: "With 1 you get the loop itself, for a program that repeats it." }, SAVE_AS,
  ],
  async run([file], v, { signal, progress }) {
    const s = await openSound(file), n = s.chs[0].length, k = Math.round(v.over * s.rate);
    if (n < k * 2.2) problem(`This sound has only ${lasting(n / s.rate)}. Fade over less than ${lasting((n / s.rate) * 0.45)}.`);
    // the last part is laid under the first one, so that the end leads into the start without a step
    const once = blend(slice(s.chs, n - k, n), slice(s.chs, 0, n - k), k), all = v.times > 1 ? join(...Array(Number(v.times)).fill(once)) : once;
    if (all[0].length / s.rate > 5400) problem("That would be longer than 90 minutes. Choose fewer times.");
    return { ...(await saveSound({ ...s, chs: all }, v.as, named(file, "loop"), { signal, progress })), note: `The loop has ${lasting(once[0].length / s.rate)}${v.as === "m4a" ? ". M4A adds a tiny pause at the start; use WAV for a loop without a gap" : ""}` };
  },
});
