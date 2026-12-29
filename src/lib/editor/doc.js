// The project document: how it is built and read. Times in seconds, places as
// fractions of the frame. Nothing here changes a document; see ops.js for that.

import { clipLength, sourceTime } from './spec';

export { clipLength, sourceTime };
export const MIN_CLIP = 0.1;
export const IMAGE_SEC = 4;
export const TEXT_SEC = 4;
const EPS = 1e-4;

export const uid = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-3)}`;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const near = (a, b, tol = 1e-3) => Math.abs(a - b) <= tol;
export const round = (v, places = 4) => { const p = 10 ** places; return Math.round(v * p) / p; };

export const SHAPES = [
  { id: '16:9', label: 'Wide', hint: 'YouTube, TV, laptops', width: 1920, height: 1080 },
  { id: '9:16', label: 'Tall', hint: 'Reels, Shorts, Stories', width: 1080, height: 1920 },
  { id: '1:1', label: 'Square', hint: 'Feeds and profiles', width: 1080, height: 1080 },
  { id: '4:5', label: 'Portrait', hint: 'Feed posts on phones', width: 1080, height: 1350 },
];
export const shapeOf = (doc) => SHAPES.find((s) => Math.abs(s.width / s.height - doc.width / doc.height) < 0.01) || null;

export const NO_COLOR = {
  brightness: 0, contrast: 0, saturation: 0, temperature: 0, tint: 0, hue: 0, gamma: 0,
  sharpen: 0, blur: 0, vignette: 0, grain: 0,
};
export const NO_CROP = { l: 0, t: 0, r: 0, b: 0 };
export const NO_CHROMA = { on: false, color: '#00c800', similarity: 0.3, blend: 0.1 };
export const NO_TRANSITION = { type: 'none', duration: 0 };
export const NO_EQ = { bass: 0, treble: 0 };
export const NO_MASK = { type: 'none', radius: 0.2, feather: 0 };

export function newTrack(kind, name) {
  return { id: uid('t'), kind, name, muted: false, hidden: false, locked: false, volume: 1, clips: [] };
}

export function newDoc({ width = 1920, height = 1080, fps = 30 } = {}) {
  return {
    v: 1, width, height, fps,
    background: { type: 'color', color: '#000000' },
    markers: [],
    bin: [],
    ui: { magnet: true },
    tracks: [newTrack('visual', 'Video'), newTrack('audio', 'Sound')],
  };
}

const BASE = {
  start: 0, in: 0, out: 1, speed: 1, reverse: false, freeze: 0,
  volume: 1, fadeIn: 0, fadeOut: 0, denoise: false, duck: false,
  fit: 'contain', x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, flipH: false, flipV: false,
  crop: NO_CROP, blend: 'normal', color: NO_COLOR, look: 'none', lookAmount: 1,
  chroma: NO_CHROMA, transition: NO_TRANSITION, mask: NO_MASK, pixelate: 0, eq: NO_EQ, pan: 0,
  keys: {}, userKeys: {}, anim: null,
};

export const newMediaClip = (media, patch = {}) => ({
  ...BASE, id: uid('c'), type: 'media', mediaId: media.id,
  out: media.kind === 'image' ? IMAGE_SEC : media.durationSec || 1,
  ...patch,
});
export const newOverlayClip = (overlay, patch = {}) => ({ ...BASE, id: uid('c'), type: 'overlay', overlay, out: TEXT_SEC, ...patch });

/** A document from the server or from an older version of the page, with every field in place. */
export function normaliseDoc(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const doc = {
    ...newDoc(), ...d,
    background: { type: 'color', color: '#000000', ...d.background },
    markers: Array.isArray(d.markers) ? d.markers : [],
    bin: Array.isArray(d.bin) ? d.bin : [],
    ui: { magnet: true, ...d.ui },
  };
  doc.tracks = (Array.isArray(d.tracks) && d.tracks.length ? d.tracks : newDoc().tracks).map((t) => ({
    ...newTrack(t.kind === 'audio' ? 'audio' : 'visual', ''), ...t,
    clips: (t.clips || []).map((c) => ({
      ...BASE, ...c,
      color: { ...NO_COLOR, ...c.color }, crop: { ...NO_CROP, ...c.crop }, chroma: { ...NO_CHROMA, ...c.chroma },
      transition: { ...NO_TRANSITION, ...c.transition }, mask: { ...NO_MASK, ...c.mask }, eq: { ...NO_EQ, ...c.eq },
      keys: c.keys || {}, userKeys: c.userKeys || c.keys || {},
    })).sort((a, b) => a.start - b.start),
  }));
  return doc;
}

// ── Reading ────────────────────────────────────────────────────

export const clipEnd = (c) => c.start + clipLength(c);
export const covers = (c, t) => t >= c.start - EPS && t < clipEnd(c) - EPS;

export function docLength(doc) {
  let end = 0;
  for (const t of doc.tracks) for (const c of t.clips) end = Math.max(end, clipEnd(c));
  return end;
}

export const allClips = (doc) => doc.tracks.flatMap((t) => t.clips);

export function findClip(doc, id) {
  for (const track of doc.tracks) {
    const clip = track.clips.find((c) => c.id === id);
    if (clip) return { clip, track };
  }
  return null;
}

export const mainTrack = (doc) => doc.tracks.find((t) => t.kind === 'visual') || null;
export const isMain = (doc, track) => mainTrack(doc)?.id === track.id;

/** The clip right before this one on its track, when the two touch. */
export function touching(track, clip, fps = 30) {
  return track.clips.find((c) => c !== clip && near(clipEnd(c), clip.start, 0.6 / fps)) || null;
}

export const usedMedia = (doc) => new Set([...doc.bin, ...allClips(doc).map((c) => c.mediaId).filter(Boolean)]);

export const frame = (doc, t) => Math.round(t * doc.fps) / doc.fps;
export const isOverlay = (c) => c.type === 'overlay';
export const isWords = (c) => isOverlay(c) && (c.overlay.kind === 'text' || c.overlay.kind === 'caption');

// ── Words ──────────────────────────────────────────────────────

const two = (n) => String(n).padStart(2, '0');

/** 1:02.40, or 1:02:12 with a frame rate (minutes, seconds, frames). */
export function clock(t, fps) {
  const s = Math.max(0, t);
  if (fps) {
    const total = Math.round(s * fps);
    const f = total % Math.round(fps);
    const sec = Math.floor(total / Math.round(fps));
    return `${two(Math.floor(sec / 60))}:${two(sec % 60)}:${two(f)}`;
  }
  return `${Math.floor(s / 60)}:${two(Math.floor(s % 60))}`;
}
export function seconds(t) {
  if (t < 60) return `${round(t, 1)} s`;
  const s = Math.round(t);
  return `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
}
export function bytes(n) {
  if (!Number.isFinite(n)) return '';
  const K = 1024;
  if (n < K ** 2) return `${Math.max(1, Math.round(n / K))} KB`;
  if (n < K ** 3) return `${round(n / K ** 2, n < 10 * K ** 2 ? 1 : 0)} MB`;
  return `${round(n / K ** 3, n < 10 * K ** 3 ? 1 : 0)} GB`;
}