// Between the page and the worker, and between files and canvases.
import { baseName } from "../../parts/files.js";
import { WRITES_WEBP, canvas, decode, toBlob } from "../../parts/pictures.js";
import { problem } from "../../problem.js";
import { isMoving, setDpi, writeBmp, writeIco, writeTiff } from "./formats.js";

// ── The worker. Previews and full pictures each have their own: a full one is
// stopped when the settings change, a preview is soon done. ──
function lane() {
  let worker = null, n = 0;
  const waiting = new Map();
  const end = (error) => { worker?.terminate(); worker = null; const all = [...waiting.values()]; waiting.clear(); all.forEach((w) => w.no(error)); };
  return (msg, transfer = [], signal) => new Promise((ok, no) => {
    signal?.throwIfAborted();
    if (!worker) {
      worker = new Worker(new URL("./work.worker.js", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); if (data.error) w?.no(new Error(data.error)); else w?.ok(data.out); };
      worker.onerror = (e) => end(new Error(e.message || "The worker stopped."));
    }
    const id = ++n;
    waiting.set(id, { ok, no });
    signal?.addEventListener("abort", () => waiting.has(id) && end(new DOMException("Stopped", "AbortError")), { once: true });
    worker.postMessage({ ...msg, id }, transfer);
  });
}
const lanes = { live: lane(), full: lane() };
const laneOf = (at) => lanes[at?.full ? "full" : "live"];

/** Runs steps [["blur", {…}], …] of pixels.js or artwork.js over a canvas: another canvas, or what the last step gives back. */
export async function pixels(source, steps, at) {
  const c = source.getContext ? source : drawn(source, source.width, source.height, { read: true });
  const { data, width, height } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  const other = steps.flatMap(([, p]) => (p?.other ? [p.other.data.buffer] : []));
  const out = await laneOf(at)({ img: { data, width, height }, steps }, [data.buffer, ...other], at?.signal);
  if (!(out?.data instanceof Uint8ClampedArray)) return out;
  const r = canvas(out.width, out.height);
  r.getContext("2d").putImageData(new ImageData(out.data, out.width, out.height), 0, 0);
  return Object.assign(r, { facts: out });
}
export const call = (name, params, transfer, at) => laneOf(at)({ call: name, params }, transfer, at?.signal);
export const pixelsOf = (pic) => { const c = pic.getContext ? pic : drawn(pic, pic.width, pic.height, { read: true }), { data, width, height } = c.getContext("2d").getImageData(0, 0, c.width, c.height); return { data, width, height }; };

// ── Canvases ──
/** A picture at another size. Much smaller ones are halved step by step: one big step would leave jagged lines. */
export function drawn(pic, width, height, { back = null, read = false, sharp = false } = {}) {
  let from = pic, w = pic.width, h = pic.height;
  while (!sharp && w > width * 2 && h > height * 2) { w = Math.max(width, Math.round(w / 2)); h = Math.max(height, Math.round(h / 2)); const c = canvas(w, h), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(from, 0, 0, w, h); from = c; }
  const c = canvas(width, height), x = c.getContext("2d", { willReadFrequently: read });
  if (back) { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); }
  x.imageSmoothingEnabled = !sharp; x.imageSmoothingQuality = "high";
  x.drawImage(from, 0, 0, c.width, c.height);
  return c;
}
/** Draws a picture so that it fills a rectangle. x and y say which part stays when something is cut off. */
export function cover(ctx, pic, x, y, w, h, px = 0.5, py = 0.5, zoom = 1) {
  const k = Math.max(w / pic.width, h / pic.height) * zoom, sw = w / k, sh = h / k;
  ctx.drawImage(pic, (pic.width - sw) * px, (pic.height - sh) * py, sw, sh, x, y, w, h);
}
export function hasClear(c) { const { data } = pixelsOf(c.width * c.height > 1e6 ? drawn(c, c.width / 4, c.height / 4) : c); for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true; return false; }

// ── Files ──
export const EXT = { jpeg: "jpg", png: "png", webp: "webp", gif: "gif", bmp: "bmp", tiff: "tiff", ico: "ico" };
/** The kinds somebody can choose from. WebP is not among them in a browser that can't write it. */
export const kinds = (...list) => list.filter(([id]) => id !== "webp" || WRITES_WEBP);
const CALLED = { gif: "GIF", bmp: "BMP", webp: "WebP", avif: "AVIF", heic: "HEIC", heif: "HEIC", tiff: "TIFF", jxl: "JPEG XL", "svg+xml": "SVG" };
/** What a file becomes when "As it was" is chosen, and a word about it when no browser can write that kind: { to, note }. */
export function keepAs(file, c) {
  const kind = file?.type.split("/")[1] ?? "";
  if (kind === "jpeg" || kind === "png" || (kind === "webp" && WRITES_WEBP)) return { to: kind, note: "" };
  // these are made for photos, and a photo as PNG would be many times larger
  const to = ["avif", "heic", "heif", "tiff", "jxl", "webp"].includes(kind) && !hasClear(c) ? "jpeg" : "png";
  return { to, note: CALLED[kind] ? `${CALLED[kind]} becomes ${to === "jpeg" ? "JPG" : "PNG"}` : "" };
}
/** Of an animation only the first picture is worked on. That has to be said. */
export async function onlyFirst(file) {
  if (!/gif|png|webp|avif/.test(file?.type)) return "";
  return isMoving(new Uint8Array(await file.arrayBuffer())) ? "Only the first picture of the animation" : "";
}
/** A number as people write it: 12,5 is 12.5. */
export const asNumber = (s) => Number(String(s).trim().replace(",", "."));
export const sayAll = (...list) => list.filter(Boolean).join(". ");
export async function fileOf(c, to, { quality = 0.92, back = "#ffffff", dpi } = {}) {
  if (to === "bmp" || to === "tiff") { const img = pixelsOf(c), clear = hasClear(c); return new Blob([(to === "bmp" ? writeBmp : writeTiff)(img, { clear, dpi })], { type: `image/${to}` }); }
  if (to === "ico") return icon(c);
  let from = c;
  if (to === "jpeg") from = drawn(c, c.width, c.height, { back });
  const blob = await toBlob(from, `image/${to}`, quality);
  return dpi && to !== "webp" ? new Blob([setDpi(new Uint8Array(await blob.arrayBuffer()), dpi)], { type: blob.type }) : blob;
}
/** An icon file with several sizes. Pictures that are not square get see-through edges. */
export async function icon(pic, sizes = [16, 32, 48, 256]) {
  const list = [];
  for (const size of sizes) {
    const c = canvas(size, size), k = size / Math.max(pic.width, pic.height), w = Math.max(1, Math.round(pic.width * k)), h = Math.max(1, Math.round(pic.height * k));
    c.getContext("2d").drawImage(drawn(pic, w, h), Math.round((size - w) / 2), Math.round((size - h) / 2));
    list.push({ size, png: new Uint8Array(await (await toBlob(c)).arrayBuffer()) });
  }
  return Object.assign(new Blob([writeIco(list)], { type: "image/x-icon" }), { list });
}
export const named = (file, tag, to) => `${baseName(file.name)}${tag ? `-${tag}` : ""}.${EXT[to] ?? to}`;

/** Fonts of the site, ready to be drawn. Everything else is on the device. */
export const FONTS = [["sans", "Work Sans", '"Work Sans", sans-serif'], ["serif", "Instrument Serif", '"Instrument Serif", serif'], ["mono", "Geist Mono", '"Geist Mono", monospace'], ["impact", "Impact", 'Impact, "Arial Black", "Haettenschweiler", "Anton", sans-serif'], ["georgia", "Georgia", "Georgia, serif"], ["system", "System", "system-ui, sans-serif"], ["hand", "Handwriting", '"Segoe Script", "Bradley Hand", "Snell Roundhand", "Dancing Script", "Comic Sans MS", cursive']];
export const fontOf = (id) => (FONTS.find((f) => f[0] === id) ?? FONTS[0])[2];
export const ready = (font) => document.fonts.load(font).catch(() => {});

export async function copyPicture(blob) {
  // Safari wants the promise, not the finished file
  await navigator.clipboard.write([new ClipboardItem({ "image/png": Promise.resolve(blob).then(async (b) => { const f = await b; if (f.type === "image/png") return f; const pic = await decode(f); return toBlob(drawn(pic, pic.width, pic.height)); }) })]);
}

// ── Pictures of this site to try things with ──
const kept = new Map();
export const EXAMPLES = { page: "A page on a table", screen: "A screenshot", evening: "The same screenshot, later", tilted: "A crooked horizon", portrait: "A drawn face", travel: "A photo with a place and a date", mountain: "Snow and pines in the evening", tokyo: "A street in the rain", surfer: "A surfer", samurai: "A samurai", watercolor: "A painted mountain", robot: "A robot with a book", runner: "A running figure", dragon: "A dragon" };
const load = async (id) => { const r = await fetch(`/cards/image/${id}.webp`); if (!r.ok) problem("The example could not be loaded."); return new File([await r.blob()], `example-${id}.webp`, { type: "image/webp" }); };
async function draw(id) { const { DRAWN } = await import("./examples.js"); const made = await DRAWN[id](example); return new File([made.getContext ? await toBlob(made, "image/jpeg", 0.92) : made], `example-${id}.jpg`, { type: "image/jpeg" }); }
export function example(id) {
  if (!kept.has(id)) kept.set(id, (["page", "screen", "tilted", "travel", "evening", "portrait"].includes(id) ? draw(id) : load(id)).catch((e) => { kept.delete(id); throw e; }));
  return kept.get(id);
}
