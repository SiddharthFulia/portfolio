// Moving pictures: made from photos, taken apart, faster, slower or backwards.
import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import { baseName } from "../../parts/files";
import { canvas, decode, toBlob } from "../../parts/pictures";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem";
import { board } from "./board";
import { isMoving } from "./formats";
import { measureGif, retime } from "./gif";
import { call, cover, drawn, pixelsOf } from "./lib";
import { Samples, zipOf } from "./parts";

const FULL = { full: true }, bytesOf = async (f) => new Uint8Array(await f.arrayBuffer());
/** Frames one after another into a GIF, in the worker. paint(i) gives a canvas or pixels. */
export async function writeGif({ width, height, count, paint, delay, loops = 0, colors = 256, mix = true, clear = false, signal, progress }) {
  const id = Math.random(), at = { ...FULL, signal }; await call("gifStart", { id, width, height, loops, colors, mix, clear }, [], at);
  for (let i = 0; i < count; i++) { signal?.throwIfAborted(); const p = paint(i), { data } = p.getContext ? pixelsOf(p) : p; await call("gifAdd", { id, data, delay: Math.max(2, Math.round(delay(i) / 10)) }, [data.buffer], at); progress?.((i + 1) / count); }
  return new Blob([await call("gifDone", { id }, [], at)], { type: "image/gif" });
}

// ── Photos to a GIF ──
const order = (n, v) => { const l = Array.from({ length: n }, (_, i) => i); return v.bounce && n > 2 ? [...l, ...l.slice(1, -1).reverse()] : l; };
const sizeFor = (pics, v) => { const L = Number(v.size), { width: w, height: h } = pics[0], r = v.shape === "square" ? 1 : v.shape === "wide" ? 16 / 9 : v.shape === "tall" ? 9 / 16 : w / h; return [Math.max(2, Math.round(r >= 1 ? L : L * r)), Math.max(2, Math.round(r >= 1 ? L / r : L))]; };
const FADE = 5;
/** Every frame with its time in thousandths of a second. */
export function framesOf(n, v) { const l = order(n, v), out = []; l.forEach((i, k) => { const next = l[(k + 1) % l.length]; out.push({ a: i, ms: v.time * 1000 }); if (v.fade && l.length > 1 && (k < l.length - 1 || v.loops === "0")) for (let f = 1; f <= FADE; f++) out.push({ a: i, b: next, t: f / (FADE + 1), ms: 60 }); }); return out; }
function still(pics, v, W, H) {
  const made = new Map(), one = (i) => { if (!made.has(i)) { const { pic } = pics[i], c = canvas(W, H), x = c.getContext("2d"), k = (v.fit === "cut" ? Math.max : Math.min)(W / pic.width, H / pic.height), s = drawn(pic, pic.width * k, pic.height * k); x.fillStyle = v.back; x.fillRect(0, 0, W, H); if (v.fit === "cut") cover(x, s, 0, 0, W, H); else x.drawImage(s, Math.round((W - s.width) / 2), Math.round((H - s.height) / 2)); made.set(i, c); } return made.get(i); };
  return (f) => { if (!f.t) return one(f.a); const c = canvas(W, H), x = c.getContext("2d"); x.drawImage(one(f.a), 0, 0); x.globalAlpha = f.t; x.drawImage(one(f.b), 0, 0); return c; };
}
function Play({ live, v }) {
  const ref = useRef(null), film = live.value?.film;
  useEffect(() => {
    if (!film || !ref.current) return undefined; const c = ref.current, x = c.getContext("2d"); let timer, i = 0, rounds = 0; c.width = film.W; c.height = film.H;
    const step = () => { const f = film.frames[i]; x.drawImage(film.paint(f), 0, 0); i++; if (i === film.frames.length) { i = 0; rounds++; if (Number(v.loops) && rounds >= Number(v.loops)) return; } timer = setTimeout(step, f.ms); };
    step(); return () => clearTimeout(timer);
  }, [film, v.loops]);
  return <canvas ref={ref} className="im-play" role="img" aria-label="The film as it will play" />;
}
export const gifMaker = board({
  samples: ["mountain", "surfer", "tokyo", "dragon"], tag: "animation", most: 200, edge: 700, edgeFull: 1000, saveAs: [["gif", "GIF"]], Over: Play,
  fields: [
    { id: "time", label: "Each picture stays", type: "slider", min: 0.04, max: 4, step: 0.02, default: 0.8, unit: " s" }, { id: "fade", label: "Fade from one to the next", type: "switch" }, { id: "bounce", label: "Forwards, then backwards", type: "switch" },
    { id: "loops", label: "Plays", type: "choice", options: [["0", "For ever"], ["1", "Once"], ["3", "3 times"]] }, { id: "size", label: "Longest side", type: "choice", options: [["480", "480"], ["320", "320"], ["640", "640"], ["800", "800"]] },
    { id: "shape", label: "Shape", type: "choice", options: [["first", "As it is"], ["square", "Square"], ["wide", "Wide"], ["tall", "Tall"]], wide: true }, { id: "fit", label: "Pictures of another shape", type: "choice", options: [["cut", "Cut off"], ["pad", "Add edges"]] }, { id: "back", label: "Edges", type: "color", default: "#101014", when: (v) => v.fit === "pad" },
    { id: "colors", label: "Colours", type: "choice", options: [["256", "256, best"], ["96", "96"], ["32", "32, small"]] },
  ],
  said: (v, { out }) => (out?.film ? `${out.film.W} × ${out.film.H} px, ${(out.film.frames.reduce((n, f) => n + f.ms, 0) / 1000).toFixed(1)} seconds` : ""),
  draw(pics, v, { full }) {
    const [W, H] = sizeFor(pics, v), frames = framesOf(pics.length, v), paint = still(pics, v, W, H); if (full && W * H * frames.length > 260e6) problem("That would be a very large GIF. Take a smaller size, fewer pictures or no fades.");
    const c = canvas(W, H); c.getContext("2d").drawImage(paint(frames[0]), 0, 0); return Object.assign(c, { film: { frames, paint, W, H } });
  },
  files: { gif: ({ film: { frames, paint, W, H } }, v, _, signal) => writeGif({ width: W, height: H, count: frames.length, paint: (i) => paint(frames[i]), delay: (i) => frames[i].ms, loops: Number(v.loops), colors: Number(v.colors), signal }) },
});

// ── A GIF to pictures ──
// every picture lies unpacked in memory, four bytes for each pixel
const fits = (w, h, n) => { if (w * h * n * 4 > 900e6) problem(`${n} pictures of ${w} × ${h} px are too much for the memory of a browser. Make the animation smaller or shorter first.`); };
/** All frames of an animation. GIF is read here; other kinds by the browser, when it can. */
export async function readFilm(file, most = 2000) {
  const b = await bytesOf(file);
  if (String.fromCharCode(...b.subarray(0, 3)) === "GIF") { const m = measureGif(b); fits(m.width, m.height, m.count); const g = await call("readGif", { bytes: b, most }, [], FULL).catch(() => problem("That GIF is damaged.")); if (!g.frames.length) problem("There is no picture in that GIF."); return { ...g, frames: g.frames.map((f) => ({ ms: (f.delay < 2 ? 10 : f.delay) * 10, data: f.data })) }; }
  const Reader = window.ImageDecoder;
  if (!(await Reader?.isTypeSupported(file.type || "image/webp").catch(() => false))) {
    const pic = await decode(file); if (isMoving(b)) problem("This browser can only take GIF files apart. Chrome, Edge and Firefox can do this one too.");
    return { width: pic.width, height: pic.height, loops: 0, clear: true, frames: [{ ms: 100, data: pixelsOf(pic).data }] };
  }
  // both promises fail for a damaged file, and both have to be waited for
  const d = new Reader({ data: b, type: file.type || "image/webp" }); try { await Promise.all([d.tracks.ready, d.completed]); } catch { problem("That file is not a picture this browser can open."); }
  const n = Math.min(most, d.tracks.selectedTrack?.frameCount ?? 1), frames = []; let W = 0, H = 0;
  for (let i = 0; i < n; i++) { const { image } = await d.decode({ frameIndex: i }); W = image.displayWidth; H = image.displayHeight; if (!i) fits(W, H, n); const c = canvas(W, H); c.getContext("2d").drawImage(image, 0, 0); frames.push({ ms: (image.duration ?? 100000) / 1000, data: pixelsOf(c).data }); image.close(); }
  d.close(); return { width: W, height: H, loops: 0, clear: true, frames };
}
const show = (f, W, H) => { const c = canvas(W, H); c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(f.data), W, H), 0, 0); return c; };
const Films = ({ open }) => <Samples open={(l) => makeSample(l).then(open)} ids={["surfer"]} />;
/** A small film to try things with: a photo that comes closer. */
async function makeSample([file]) { const pic = await decode(file), W = 320, H = Math.round((320 * pic.height) / pic.width), blob = await writeGif({ width: W, height: H, count: 16, delay: () => 80, paint: (i) => { const c = canvas(W, H); cover(c.getContext("2d"), pic, 0, 0, W, H, 0.45, 0.55, 1 + i * 0.045); return c; } }); return [new File([blob], "example-surfer.gif", { type: "image/gif" })]; }
const film = { kind: "files", accept: "image/gif,image/webp,image/png,image/avif", auto: true, title: "Open your GIF", Before: Films };
export const gifToFrames = {
  ...film,
  fields: [{ id: "what", label: "Save as", type: "choice", options: [["each", "Single pictures"], ["sheet", "One sheet"]] }, { id: "every", label: "Take every", type: "slider", min: 1, max: 20, default: 1, show: (n) => (Number(n) === 1 ? "picture" : `${n}${n === 2 ? "nd" : n === 3 ? "rd" : "th"} picture`) }],
  async run([file], { what, every }, { progress, signal }) {
    const { width: W, height: H, frames: all } = await readFilm(file), frames = all.filter((_, i) => i % every === 0), name = baseName(file.name), pad = String(all.length).length, seconds = all.reduce((n, f) => n + f.ms, 0) / 1000;
    const facts = { stats: all.length === 1 ? [["Pictures", 1], ["Size in pixels", `${W} × ${H}`]] : [["Pictures", all.length], ["Size in pixels", `${W} × ${H}`], ["Length", `${seconds.toFixed(1)} s`], ["Per second", seconds ? (all.length / seconds).toFixed(1) : "0"]], note: all.length === 1 ? "This file has a single picture, it doesn't move." : null };
    if (what === "sheet") { const cols = Math.ceil(Math.sqrt((frames.length * H) / W)) || 1, rows = Math.ceil(frames.length / cols), k = Math.min(1, 12000 / (cols * W), 12000 / (rows * H)), w = Math.round(W * k), h = Math.round(H * k), c = canvas(cols * w, rows * h), x = c.getContext("2d"); frames.forEach((f, i) => x.drawImage(show(f, W, H), (i % cols) * w, Math.floor(i / cols) * h, w, h)); return [facts, { blob: await toBlob(c), name: `${name}-sheet.png`, note: `${cols} × ${rows} pictures of ${w} × ${h} px` }]; }
    const out = []; for (const [i, f] of frames.entries()) { if (signal.aborted) return null; out.push({ blob: await toBlob(show(f, W, H)), name: `${name}-${String(i * every + 1).padStart(pad, "0")}.png`, n: i * every + 1, at: all.slice(0, i * every).reduce((n, g) => n + g.ms, 0) / 1000 }); progress((i + 1) / frames.length); }
    if (out.length === 1) return [facts, out[0]];
    return [{ ...facts, node: <Frames list={out} /> }, { blob: await zipOf(out), name: `${name}-pictures.zip`, note: `${out.length} PNG files` }];
  },
};
const Frame = ({ blob, name, n, at }) => { const url = useUrl(blob); return <li><Button variant="bare" onClick={() => saveBlob(blob, name)} aria-label={`Save picture ${n}, ${at.toFixed(2)} seconds in`} title="Save this one"><img src={url} alt="" loading="lazy" /><span>{`${n} · ${at.toFixed(2)} s`}</span></Button></li>; };
function Frames({ list }) { const [most, setMost] = useState(60); return <><p className="tl-hint">Press one to save it on its own.</p><ul className="im-frames">{list.slice(0, most).map((f) => <Frame key={f.name} {...f} />)}</ul>{list.length > most && <Button variant="secondary" className="!min-h-[44px]" onClick={() => setMost(most + 120)}>{`Show more of ${list.length}`}</Button>}</>; }
export const editGif = {
  ...film, accept: "image/gif",
  fields: [
    { id: "speed", label: "Speed", type: "slider", min: 0.25, max: 5, step: 0.05, default: 1, show: (n) => `${Number(n).toFixed(2)} ×` }, { id: "way", label: "Direction", type: "choice", options: [["on", "Forwards"], ["back", "Backwards"], ["both", "There and back"]], wide: true },
    { id: "loops", label: "Plays", type: "choice", options: [["same", "As it was"], ["0", "For ever"], ["1", "Once"]] }, { id: "size", label: "Size", type: "slider", min: 10, max: 100, step: 5, default: 100, unit: "%" }, { id: "from", label: "Start at", type: "slider", min: 0, max: 95, default: 0, unit: "%" }, { id: "until", label: "End at", type: "slider", min: 5, max: 100, default: 100, unit: "%" }, { id: "colors", label: "Colours", type: "choice", options: [["256", "All"], ["96", "96"], ["32", "32, small"]] },
  ],
  async run([file], v, { progress, signal }) {
    const name = `${baseName(file.name)}-new.gif`, same = v.way === "on" && v.size === 100 && v.from === 0 && v.until === 100 && v.colors === "256"; if (v.until <= v.from) problem("The end has to come after the start.");
    const g = await readFilm(file); if (g.frames.length === 1) problem("This GIF has a single picture, it doesn't move.");
    // times alone are changed inside the file, so nothing of the pictures is lost
    if (same) { const blob = new Blob([retime(await bytesOf(file), { speed: v.speed, ...(v.loops === "same" ? {} : { loops: Number(v.loops) }) })], { type: "image/gif" }); return { blob, name, note: `${(g.frames.reduce((n, f) => n + f.ms, 0) / 1000 / v.speed).toFixed(1)} s, was ${(g.frames.reduce((n, f) => n + f.ms, 0) / 1000).toFixed(1)} s. The pictures are untouched` }; }
    const n = g.frames.length, cut = g.frames.slice(Math.floor((v.from / 100) * n), Math.max(Math.floor((v.from / 100) * n) + 1, Math.ceil((v.until / 100) * n))), list = v.way === "back" ? [...cut].reverse() : v.way === "both" && cut.length > 2 ? [...cut, ...cut.slice(1, -1).reverse()] : cut, k = v.size / 100, W = Math.max(1, Math.round(g.width * k)), H = Math.max(1, Math.round(g.height * k));
    const blob = await writeGif({ width: W, height: H, count: list.length, paint: (i) => (k === 1 ? { data: new Uint8ClampedArray(list[i].data) } : drawn(show(list[i], g.width, g.height), W, H)), delay: (i) => list[i].ms / v.speed, loops: v.loops === "same" ? g.loops : Number(v.loops), colors: Number(v.colors), clear: g.clear, signal, progress });
    return { blob, name, note: `${W} × ${H} px, ${list.length} pictures, ${(list.reduce((s, f) => s + f.ms, 0) / 1000 / v.speed).toFixed(1)} s` };
  },
};
