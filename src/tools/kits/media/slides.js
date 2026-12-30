// A film out of pictures, with a sound if there is one. Made with the
// browser's own video encoder and written as an MP4 here.
import { problem } from "../../problem.js";
import { canvas, decode } from "../../parts/pictures.js";
import { mp4Of } from "./box.js";
import { clockOf, lasting } from "./clock.js";
import { checkStop } from "./film.js";
import { aacTrack, canSaveSmall, openSound } from "./sound.js";
import { fadePart } from "./wave.js";

const FPS = 30, SIZES = { wide: [16, 9], up: [9, 16], square: [1, 1], post: [4, 5] };
/** Which pictures are seen at a time: [[index, how much, how far it is through]]. */
export function seenAt(t, n, seconds, fade) {
  const i = Math.min(n - 1, Math.floor(t / seconds)), into = t - i * seconds, over = Math.min(fade, seconds);
  const through = (k) => Math.min(1, (t - k * seconds) / (seconds + over));
  if (i > 0 && over > 0 && into < over) { const p = into / over, s = p * p * (3 - 2 * p); return [[i - 1, 1, through(i - 1)], [i, s, through(i)]]; }
  return [[i, 1, through(i)]];
}
/** A sound cut or repeated to a length, with an end that fades. */
export function soundFor({ rate, chs }, seconds) {
  const n = Math.round(seconds * rate), long = chs[0].length, two = chs.slice(0, 2).map((c) => Float32Array.from({ length: n }, (_, i) => c[i % long]));
  const end = Math.min(2, seconds / 3);
  return { rate, chs: fadePart(two, Math.round(n - end * rate), n, false) };
}

async function encoderFor(w, h) {
  if (typeof VideoEncoder === "undefined") problem("This browser can't make films. Chrome, Edge and Safari can.");
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.42e01f"]) { const c = { codec, width: w, height: h, bitrate: Math.round(w * h * 3.4), framerate: FPS, avc: { format: "avc" } }; if ((await VideoEncoder.isConfigSupported(c).catch(() => null))?.supported) return c; }
  return problem("This browser can't write H.264 at this size. Choose 720p, or try Chrome, Edge or Safari.");
}

export const slideshow = {
  kind: "files", accept: "image/*,audio/*,.mp3,.m4a,.wav", many: true, order: true, verb: "Make the film", title: "Drop your pictures here", note: "And a song, if you like",
  fields: [
    { id: "shape", label: "Shape", type: "choice", options: [["wide", "16:9"], ["up", "9:16"], ["square", "1:1"], ["post", "4:5"]] }, { id: "size", label: "Size", type: "choice", options: [["720", "720p"], ["1080", "1080p"]] },
    { id: "seconds", label: "Each picture", type: "slider", min: 0.5, max: 15, step: 0.5, unit: " s", default: 3 }, { id: "fade", label: "Fading over", type: "slider", min: 0, max: 2, step: 0.1, unit: " s", default: 0.6 },
    { id: "fit", label: "Pictures", type: "choice", options: [["whole", "Whole"], ["fill", "Fill the frame"]] }, { id: "move", label: "Slow zoom", hint: "Every picture moves a little", type: "switch", default: true },
  ],
  async run(files, v, { progress, signal }) {
    const pics = files.filter((f) => !/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|ogg|flac)$/i.test(f.name)), songs = files.filter((f) => !pics.includes(f));
    if (!pics.length) problem("Add at least one picture. A sound alone makes no film.");
    if (songs.length > 1) problem("Only one sound fits under the film. Take the others away.");
    const total = pics.length * v.seconds, [a, b] = SIZES[v.shape], s = Number(v.size), W = a >= b ? Math.round((s * a) / b / 2) * 2 : s, H = a >= b ? s : Math.round((s * b) / a / 2) * 2;
    if (total > 600) problem(`That is a film of ${lasting(total)}. Up to 10 minutes work here: show each picture for a shorter time.`);
    const config = await encoderFor(W, H), slides = [];
    for (const f of pics) { checkStop(signal); slides.push(slideOf(await decode(f), W, H, v.fit)); }
    const samples = [], keys = []; let head = null, failed = null;
    const enc = new VideoEncoder({ output: (c, meta) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); samples.push(d); keys.push(c.type === "key"); head ??= meta?.decoderConfig?.description; }, error: (e) => { failed = e; } });
    enc.configure(config);
    const c = canvas(W, H), x = c.getContext("2d"), n = Math.round(total * FPS);
    x.imageSmoothingQuality = "high";
    try {
      for (let i = 0; i < n; i++) {
        checkStop(signal); if (failed) throw failed;
        const seen = seenAt(i / FPS, slides.length, v.seconds, v.fade);
        for (const [k, much, through] of seen) { x.globalAlpha = much; slides[k](x, v.move ? 1 + 0.07 * (k % 2 ? 1 - through : through) : 1); }
        x.globalAlpha = 1;
        const frame = new VideoFrame(c, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
        enc.encode(frame, { keyFrame: i % (FPS * 2) === 0 }); frame.close();
        while (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 2));
        if (i % 10 === 0) { progress((i / n) * 0.95); await new Promise((r) => setTimeout(r, 0)); }
      }
      await enc.flush();
    } finally { if (enc.state !== "closed") enc.close(); }
    if (failed) throw failed;
    const tracks = [{ kind: "video", scale: FPS * 1000, w: W, h: H, config: new Uint8Array(head.buffer ?? head, head.byteOffset ?? 0, head.byteLength), samples, lengths: samples.map(() => 1000), keys }];
    if (songs.length) { if (!(await canSaveSmall())) problem("This browser can't put sound into an MP4. Take the sound away, or try Chrome, Edge or Safari."); const cut = soundFor(await openSound(songs[0]), total); tracks.push(await aacTrack({ rate: cut.rate, chs: cut.chs }, { signal })); }
    progress(1);
    return [{ blob: new Blob([mp4Of(tracks)], { type: "video/mp4" }), name: "slideshow.mp4", note: `${pics.length} ${pics.length === 1 ? "picture" : "pictures"}, ${clockOf(total, 1)}, ${W} x ${H}${songs.length ? ", with sound" : ""}` }];
  },
};
/** Draws one picture into the frame, a little larger when `k` is over 1. */
function slideOf(pic, W, H, fit) {
  const s = (fit === "fill" ? Math.max : Math.min)(W / pic.width, H / pic.height), w = pic.width * s, h = pic.height * s, over = 1.08, c = canvas(w * over, h * over), full = Math.max(W / pic.width, H / pic.height);
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(pic, 0, 0, c.width, c.height);
  let back = null;
  if (fit !== "fill" && (w < W - 1 || h < H - 1)) { // behind it the same picture, small and drawn large again, which blurs it
    const t = canvas(W / 40, H / 40), y = t.getContext("2d"), bw = (pic.width * full) / 40, bh = (pic.height * full) / 40; y.imageSmoothingQuality = "high"; y.drawImage(pic, (t.width - bw) / 2, (t.height - bh) / 2, bw, bh); y.fillStyle = "rgb(0 0 0 / 0.35)"; y.fillRect(0, 0, t.width, t.height);
    back = canvas(W, H); const z = back.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(t, 0, 0, W, H);
  }
  pic.close?.();
  return (to, k) => { if (back) to.drawImage(back, 0, 0); else if (to.globalAlpha === 1) { to.fillStyle = "#000"; to.fillRect(0, 0, W, H); } to.drawImage(c, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k); };
}
