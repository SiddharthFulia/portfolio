// A sound as a picture: its waves, and its frequencies over time.
import { sampleFile } from "./soundEdit.js";
import { canvas, toBlob } from "../../parts/pictures.js";
import { clockOf, lasting } from "./clock.js";
import { fft, hann, loudness, noteOf } from "./hear.js";
import { SOUND, named, openSound } from "./sound.js";
import { rest } from "./stretch.js";
import { peakOf, peaks, toDb } from "./wave.js";

const tool = (o) => ({ kind: "files", accept: SOUND, example: () => [sampleFile()], auto: true, title: "Drop a sound here", note: "MP3, WAV, M4A, OGG, FLAC, or a film with sound", ...o });
const hex = (c, back) => (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c) ? c : back), whole = (v, least, most, back) => { const n = Math.round(Number(v)); return n >= least && n <= most ? n : back; };

export const waveformPicture = tool({
  fields: [
    { id: "style", label: "Style", type: "choice", options: [["bars", "Bars"], ["wave", "Wave"], ["half", "Half"], ["line", "Line"]], wide: true },
    { id: "color", label: "Colour", type: "color", default: "#f59e0b" }, { id: "second", label: "Second colour", type: "color", default: "#e11d48" }, { id: "clear", label: "See-through background", type: "switch", default: true }, { id: "back", label: "Background", type: "color", default: "#0a0a0e", when: (v) => !v.clear },
    { id: "w", label: "Width", type: "slider", min: 300, max: 4000, step: 10, default: 1600, unit: " px" }, { id: "h", label: "Height", type: "slider", min: 60, max: 1200, step: 10, default: 400, unit: " px" },
    { id: "bar", label: "Bars", type: "slider", min: 20, max: 300, default: 120, when: (v) => ["bars", "half"].includes(v.style) },
  ],
  async run([file], v) {
    const s = await openSound(file), w = whole(v.w, 1, 8000, 1600), h = whole(v.h, 1, 8000, 400), top = peakOf(s.chs) || 1, bars = ["bars", "half"].includes(v.style), n = bars ? Math.min(v.bar, w) : Math.min(1600, w), p = peaks(s.chs, 0, s.chs[0].length, n), y = (x) => ((1 - (x / top) * 0.96) * h) / 2, f = (x) => Math.round(x * 100) / 100;
    let d = "";
    if (bars) {
      const step = w / n, bw = Math.max(1, step * 0.62);
      for (let i = 0; i < n; i++) { const k = Math.max(-p[i * 2], p[i * 2 + 1]) / top, full = v.style === "half", bh = Math.max(bw, k * h * 0.96), x = i * step + (step - bw) / 2, r = Math.min(bw, bh) / 2, yy = full ? h - bh : (h - bh) / 2; d += `M${f(x)} ${f(yy + r)}a${f(bw / 2)} ${f(r)} 0 0 1 ${f(bw)} 0v${f(bh - 2 * r)}a${f(bw / 2)} ${f(r)} 0 0 1 ${f(-bw)} 0z`; }
    } else if (v.style === "wave") { const up = [], down = []; for (let i = 0; i < n; i++) { const x = f(((i + 0.5) * w) / n); up.push(`${x} ${f(Math.min(y(p[i * 2 + 1]), h / 2 - 0.5))}`); down.push(`${x} ${f(Math.max(y(p[i * 2]), h / 2 + 0.5))}`); } d = `M${up.join("L")}L${down.reverse().join("L")}z`; } else d = `M${Array.from({ length: n }, (_, i) => `${f(((i + 0.25) * w) / n)} ${f(y(p[i * 2]))}L${f(((i + 0.75) * w) / n)} ${f(y(p[i * 2 + 1]))}`).join("L")}`;
    const a = hex(v.color, "#f59e0b"), b = hex(v.second, a), paint = v.style === "line" ? `fill="none" stroke="url(#g)" stroke-width="${Math.max(1, w / 1200)}" stroke-linejoin="round"` : 'fill="url(#g)"';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${v.clear ? "" : `<rect width="${w}" height="${h}" fill="${hex(v.back, "#0a0a0e")}"/>`}<path d="${d}" ${paint}/></svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml" }), url = URL.createObjectURL(blob), pic = Object.assign(new Image(), { src: url });
    await pic.decode();
    const c = canvas(w, h); c.getContext("2d").drawImage(pic, 0, 0, w, h); URL.revokeObjectURL(url);
    return [{ blob: await toBlob(c), name: `${named(file, "waveform")}.png` }, { blob, name: `${named(file, "waveform")}.svg`, note: "Sharp at any size" }];
  },
});

// ── Frequencies ───────────────────────────────────────────────
const STOPS = { fire: [[0, 6, 5, 14], [0.25, 60, 15, 90], [0.5, 170, 40, 90], [0.75, 245, 125, 30], [1, 255, 250, 190]], sea: [[0, 4, 8, 20], [0.3, 10, 50, 100], [0.6, 20, 140, 160], [0.85, 130, 220, 180], [1, 245, 255, 225]], grey: [[0, 255, 255, 255], [1, 10, 10, 14]] };
const ramp = (name) => { const s = STOPS[name] ?? STOPS.fire, out = new Uint8ClampedArray(256 * 3); for (let i = 0; i < 256; i++) { const t = i / 255, k = Math.max(1, s.findIndex((x) => x[0] >= t)), a = s[k - 1], b = s[k], u = (t - a[0]) / (b[0] - a[0]); for (let c = 0; c < 3; c++) out[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * u; } return out; };
export const soundSpectrum = tool({
  fields: [
    { id: "scale", label: "Frequencies", type: "choice", options: [["log", "As we hear them"], ["even", "Even steps"]] }, { id: "look", label: "Colours", type: "choice", options: [["fire", "Fire"], ["sea", "Sea"], ["grey", "Ink"]] },
    { id: "fine", label: "Show more of", type: "choice", options: [["4096", "Pitch"], ["2048", "Both"], ["512", "Time"]], default: "2048" }, { id: "low", label: "Faintest shown", type: "slider", min: -120, max: -50, step: 5, default: -90, unit: " dB" },
  ],
  async run([file], v, { signal, progress }) {
    const s = await openSound(file), n = s.chs[0].length, x = s.chs.length > 1 ? Float32Array.from({ length: n }, (_, i) => (s.chs[0][i] + s.chs[1][i]) / 2) : s.chs[0], size = Number(v.fine), win = hann(size), half = size / 2, W = 1200, H = 480, L = 64, B = 34, most = s.rate / 2, least = v.scale === "log" ? 30 : 0;
    const c = canvas(L + W + 14, H + B + 12), g = c.getContext("2d"), pic = g.createImageData(W, H), map = ramp(v.look), sum = new Float64Array(half), row = Array.from({ length: H }, (_, y) => { const t = 1 - (y + 0.5) / H; return (v.scale === "log" ? least * (most / least) ** t : most * t) / (s.rate / size); });
    const re = new Float64Array(size), im = new Float64Array(size), line = new Float32Array(half);
    for (let i = 0; i < W; i++) {
      const from = Math.round(((i + 0.5) * n) / W - half);
      for (let k = 0; k < size; k++) { const q = from + k; re[k] = q >= 0 && q < n ? x[q] * win[k] : 0; im[k] = 0; }
      fft(re, im);
      for (let k = 0; k < half; k++) { const e = re[k] * re[k] + im[k] * im[k]; sum[k] += e; line[k] = 10 * Math.log10((e * 16) / (size * size) + 1e-14); }
      for (let y = 0; y < H; y++) {
        const p = row[y], next = y ? row[y - 1] : p, a = Math.floor(p);
        let q;
        if (next - p > 1) { q = -200; for (let k = Math.round(p); k <= next && k < half; k++) if (line[k] > q) q = line[k]; } else q = line[Math.min(half - 1, a)] * (1 - p + a) + line[Math.min(half - 1, a + 1)] * (p - a);
        const t = Math.max(0, Math.min(255, Math.round((255 * (q - v.low)) / -v.low))) * 3, o = (y * W + i) * 4;
        pic.data[o] = map[t]; pic.data[o + 1] = map[t + 1]; pic.data[o + 2] = map[t + 2]; pic.data[o + 3] = 255;
      }
      if (i % 16 === 0) { await rest(signal); progress(i / W); }
    }
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, c.width, c.height); g.putImageData(pic, L, 6);
    g.fillStyle = "#3b3947"; g.strokeStyle = "#8b8898"; g.font = "15px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "right";
    for (const f of v.scale === "log" ? [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000] : Array.from({ length: Math.floor(most / 4000) + 1 }, (_, i) => i * 4000)) { if (f > most * 0.97 || f < least) continue; const y = 6 + H * (1 - (v.scale === "log" ? Math.log(f / least) / Math.log(most / least) : f / most)); g.fillText(f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`, L - 9, Math.min(H, Math.max(14, y))); g.fillRect(L - 5, y, 5, 1); }
    g.textBaseline = "top"; const long = n / s.rate, step = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60, 120, 300, 600].find((q) => long / q <= 12) ?? 900;
    for (let t = 0; t <= long; t += step) { const px = L + (t / long) * W; g.textAlign = t === 0 ? "left" : px > L + W - 20 ? "right" : "center"; g.fillRect(px, H + 6, 1, 5); g.fillText(clockOf(t, step < 1 ? 1 : 0, step < 1), px, H + 15); }
    // the strongest frequency, between two steps of the table
    let top = Math.max(2, Math.ceil(25 / (s.rate / size))); for (let k = top; k < half - 1; k++) if (sum[k] > sum[top]) top = k;
    const [a, b, d] = [sum[top - 1], sum[top], sum[top + 1]].map((e) => Math.log(e + 1e-30)), hz = (top + (a + d - 2 * b ? (a - d) / (2 * (a + d - 2 * b)) : 0)) * (s.rate / size), peak = peakOf(s.chs), loud = loudness(s.chs, s.rate), note = noteOf(hz);
    const quiet = peak < 1e-5;
    return [{ blob: await toBlob(c), name: `${named(file, "spectrum")}.png` }, {
      stats: [["Strongest", quiet ? "silence" : `${hz.toFixed(hz < 100 ? 1 : 0)} Hz`], ["Closest note", quiet ? "none" : `${note.name}${note.octave}`], ["Peak", quiet ? "silence" : `${toDb(peak).toFixed(1)} dB`], ["Loudness", Number.isFinite(loud) ? `${loud.toFixed(1)} LUFS` : long < 0.4 ? "too short" : "silence"], ["Length", lasting(long)], ["Samples a second", s.rate.toLocaleString("en-US")]],
      note: peak > 0.999 ? "The waves touch the top. Parts of it may be cut off and sound harsh." : undefined,
    }];
  },
});
