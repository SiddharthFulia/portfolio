// Opening sounds with the browser's own decoder, and saving them.
import { problem } from "../../problem.js";
import { baseName } from "../../parts/files.js";
import { mp4Of } from "./box.js";
import { resample, rest } from "./stretch.js";
import { rateOf, wavOf } from "./wave.js";

export const SOUND = "audio/*,video/*,.mp3,.m4a,.wav,.flac,.ogg,.opus,.aac,.aiff,.webm,.mkv,.mov";
const MOST = 45 * 60;

/** The length of a file, read from its head. NaN when the browser can't tell. */
function lengthOf(file) {
  return new Promise((ok) => {
    const url = URL.createObjectURL(file), a = document.createElement("audio"), end = (v) => { clearTimeout(late); a.removeAttribute("src"); URL.revokeObjectURL(url); ok(v); }, late = setTimeout(() => end(NaN), 4000);
    a.preload = "metadata"; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(NaN); a.src = url;
  });
}
/** A sound file, or the sound of a film: { rate, chs }. It keeps the rate it was made with. */
export async function openSound(file) {
  if (!globalThis.OfflineAudioContext) problem("This browser can't work with sound here. Chrome, Edge, Firefox and Safari can.");
  const long = await lengthOf(file); // a fresh recording can say Infinity
  if ((Number.isFinite(long) && long > MOST) || file.size > 6e8) problem(`"${file.name}" is longer than 45 minutes or too large for the memory of a browser. Cut it into parts first, with a program on your computer.`);
  const bytes = await file.arrayBuffer(), rate = Math.min(192000, Math.max(8000, rateOf(new Uint8Array(bytes)) ?? 48000));
  let b;
  try { b = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes); } catch { problem(`I can't find a sound in "${file.name}" that this browser can play. MP3, WAV, M4A, OGG and FLAC work, and films that have a sound.`); }
  if (!b.length) problem(`"${file.name}" is empty.`);
  return { rate, chs: Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)) };
}

const aac = (rate, n) => ({ codec: "mp4a.40.2", sampleRate: rate, numberOfChannels: n, bitrate: n > 1 ? 192000 : 128000 });
/** Can this browser write M4A? Most on Windows, Mac and phones can. */
export async function canSaveSmall() { try { return (await AudioEncoder.isConfigSupported(aac(48000, 2))).supported; } catch { return false; } }
/** AAC packets of a sound, for an M4A or for a film. */
export async function aacTrack({ rate, chs }, { signal, progress } = {}) {
  const at = rate === 44100 ? 44100 : 48000, two = (rate === at ? chs : await resample(chs, at / rate, { signal })).slice(0, 2), config = aac(at, two.length), samples = [];
  let head = null, failed = null;
  const enc = new AudioEncoder({ output: (c, meta) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); samples.push(d); head ??= meta?.decoderConfig?.description; }, error: (e) => { failed = e; } });
  enc.configure(config);
  const n = two[0].length, step = 1024 * 16;
  for (let i = 0; i < n; i += step) {
    const m = Math.min(step, n - i), data = new Float32Array(m * two.length);
    two.forEach((c, k) => data.set(c.subarray(i, i + m), k * m));
    const a = new AudioData({ format: "f32-planar", sampleRate: at, numberOfFrames: m, numberOfChannels: two.length, timestamp: Math.round((i / at) * 1e6), data });
    enc.encode(a); a.close();
    if (failed) throw failed;
    await rest(signal); progress?.(i / n);
    while (enc.encodeQueueSize > 20) await new Promise((r) => setTimeout(r, 5));
  }
  await enc.flush(); enc.close();
  if (failed) throw failed;
  return { kind: "audio", scale: at, channels: two.length, bitrate: config.bitrate, config: head && new Uint8Array(head.buffer ?? head, head.byteOffset ?? 0, head.byteLength), samples, lengths: samples.map(() => 1024) };
}

/** The choice every tool that saves a sound has. */
export const SAVE_AS = { id: "as", label: "Save as", type: "choice", options: [["wav", "WAV"], ["m4a", "M4A, ten times smaller"]] };
/** A sound as a file, ready to download. */
export async function saveSound(sound, as, name, o = {}) {
  if (as !== "m4a") return { blob: new Blob([wavOf(sound.chs, sound.rate, o.bits ?? 16)], { type: "audio/wav" }), name: `${name}.wav` };
  if (!(await canSaveSmall())) problem("This browser can't write M4A. Choose WAV, that works everywhere.");
  return { blob: new Blob([mp4Of([await aacTrack(sound, o)], "M4A ")], { type: "audio/mp4" }), name: `${name}.m4a` };
}
export const named = (file, what) => `${baseName(file.name)}-${what}`;
/** Plays samples: returns a function that stops it. */
export function bufferOf(ctx, { rate, chs }, a = 0, b = chs[0].length) {
  const buf = ctx.createBuffer(chs.length, Math.max(1, b - a), rate);
  chs.forEach((c, i) => buf.copyToChannel(c.subarray(a, b), i));
  return buf;
}
