// Texts, shapes and stickers: one drawing per name. The name is a hash of all
// that decides how it looks, so the same drawing serves the preview, undo, a
// copied clip and the PNG that the export uses.
import { boxOf, cssFont, drawOverlay, letters } from './draw';
import { fontReady } from './fonts';
import { round } from './doc';

const LONGEST = 4096;           // the server takes no larger PNG
const CACHE = 220e6;            // bytes of drawings kept

const recipes = new Map();      // key → { overlay, doc: { width, height }, density, count, active }
const drawings = new Map();     // key → { canvas, bytes }
let held = 0;
const fontListeners = new Set();

/** Two rounds of cyrb53: plenty for names inside one project. */
function hash(text) {
  const run = (seed) => {
    let a = 0xdeadbeef ^ seed; let b = 0x41c6ce57 ^ seed;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text.charCodeAt(i);
      a = Math.imul(a ^ ch, 2654435761); b = Math.imul(b ^ ch, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  };
  return `o${run(1)}${run(7)}`;
}

const words = (o) => o.kind === 'text' || o.kind === 'caption';
const fontIs = (o) => !words(o) || fontReady(cssFont(o, 64), o.text, () => { for (const fn of fontListeners) fn(); }) === true;
/** Called when a typeface has arrived: sizes measured before were guesses. */
export const onFonts = (fn) => { fontListeners.add(fn); return () => fontListeners.delete(fn); };

function looks(o) {
  const { key, box, frames, typing, name, ...rest } = o;
  return rest;
}

function name(o, doc, density, extra) {
  const id = hash(JSON.stringify([looks(o), doc.width, doc.height, density, extra || 0]));
  if (!recipes.has(id)) recipes.set(id, { overlay: looks(o), doc: { width: doc.width, height: doc.height }, density, ...extra });
  return id;
}

const DENSITY = [1, 1.5, 2, 3, 4];
function densityFor(clip, box, doc) {
  const keys = clip.keys?.scale;
  const top = keys?.length ? Math.max(...keys.map((k) => k.v)) : clip.scale;
  const want = DENSITY.find((d) => d >= top * 0.86) || 4;
  return round(Math.min(want, LONGEST / Math.max(box.w * doc.width, box.h * doc.height)), 3);
}

/** What is written at which moment, for text that types itself or lights up word by word. */
function steps(o, length) {
  const { mode, at = 0 } = o.typing;
  const text = o.upper ? o.text.toLocaleUpperCase() : o.text;
  const sec = Math.max(0.05, o.typing.sec || (mode === 'highlight' ? length : Math.min(length * 0.7, letters(text).length * 0.055)));
  if (mode === 'letters') {
    const n = letters(text.replace(/\n/g, ' ')).length;
    const by = Math.max(1, Math.ceil(n / 160));
    const out = [];
    for (let i = 0; i < n; i += by) out.push({ t: at + (i / n) * sec, count: i });
    out.push({ t: at + sec, count: n + 1 });
    return out;
  }
  const list = text.split(/\s+/).filter(Boolean);
  const weight = list.map((w) => letters(w).length + 1.5);
  const all = weight.reduce((a, b) => a + b, 0) || 1;
  let sum = 0;
  return list.map((_, i) => {
    const t = at + (sum / all) * sec;
    sum += weight[i];
    return mode === 'words' ? { t, words: i + 1 } : { t, active: i };
  });
}

/** Adds key, box and frames to the overlay of a clip. The same object comes back when nothing changed. */
export function bakeOverlay(clip, doc) {
  const o = clip.overlay;
  fontIs(o);
  const natural = boxOf(o, doc);
  const box = { w: round(Math.min(4, natural.w), 6), h: round(Math.min(4, natural.h), 6) };
  const density = densityFor(clip, box, doc);
  const key = name(o, doc, density);
  let frames;
  if (o.typing) {
    const length = clip.freeze > 0 ? clip.freeze : (clip.out - clip.in) / (clip.speed || 1);
    frames = steps(o, length).slice(0, 400).map(({ t, ...extra }) => ({ t: round(t, 4), key: name(o, doc, density, extra) }));
  }
  if (o.key === key && o.box && Math.abs(o.box.w - box.w) < 1e-6 && Math.abs(o.box.h - box.h) < 1e-6 && JSON.stringify(o.frames) === JSON.stringify(frames)) return o;
  const { frames: _, ...rest } = o;
  return { ...rest, key, box, ...(frames ? { frames } : {}) };
}

function drawing(key) {
  const known = drawings.get(key);
  if (known) { drawings.delete(key); drawings.set(key, known); return known; }     // most recently used last
  const r = recipes.get(key);
  if (!r || !fontIs(r.overlay)) return null;
  const canvas = drawOverlay(r.overlay, r.doc, r);
  const item = { canvas, bytes: canvas.width * canvas.height * 4 };
  drawings.set(key, item);
  held += item.bytes;
  for (const [k, old] of drawings) {
    if (held <= CACHE || k === key) break;
    drawings.delete(k); held -= old.bytes; old.canvas.width = 0;
  }
  return item;
}

/** For the compositor: the drawing with this name, or null while its typeface loads. */
export function overlaySource(key) {
  const d = drawing(key);
  return d && { id: key, image: d.canvas, w: d.canvas.width, h: d.canvas.height, fresh: false, alpha: true };
}

export const overlayKeys = (doc) => {
  const keys = new Set();
  for (const t of doc.tracks) for (const c of t.clips) if (c.type === 'overlay') { keys.add(c.overlay.key); for (const f of c.overlay.frames || []) keys.add(f.key); }
  return keys;
};

/** The PNG for the export. Waits for the typeface. */
export async function overlayPng(key) {
  const r = recipes.get(key);
  if (!r) return null;
  if (words(r.overlay)) await fontReady(cssFont(r.overlay, 64), r.overlay.text);
  const make = (density) => new Promise((resolve) => { drawOverlay(r.overlay, r.doc, { ...r, density }).toBlob(resolve, 'image/png'); });
  let blob = await make(r.density);
  for (let d = r.density; blob && blob.size > 3.9e6 && d > 0.3; ) { d *= 0.7; blob = await make(d); }
  return blob;
}

/** A small drawing for menus and lists. */
export function sample(overlay, doc, height) {
  const box = boxOf(overlay, doc);
  return drawOverlay(overlay, doc, { density: height / (box.h * doc.height) });
}
