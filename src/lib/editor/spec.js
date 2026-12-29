// What a project means, in one place. The page previews with this file and the
// server renders with it, so both show the same picture and play the same sound.
//
// It lives in sid-be/services/editor/spec.js and is copied unchanged to
// portfolio/src/lib/editor/spec.js. Plain ES module: no imports, no Node or
// browser APIs, no state. Change it here first, then copy it.
//
//   const tl = compile(doc, media)          once per change; media: { [mediaId]: Media }
//   const { layers } = sceneAt(tl, frame, W, H)   what to draw, bottom to top
//   soundsOf(tl), duckCurve(tl, peaks), clipGain(...)   what to play
//
// ORDER OF STEPS for one picture ("picture" = the cropped source, u and v run
// 0..1 from its top left):
//    1 source frame at srcT      2 crop            3 flip
//    4 scale to layer.w x layer.h
//    5 pixelate   6 blur   7 sharpen
//    8 chroma key: alpha from the colour at this point (keyAlpha)
//    9 colour and look, one lookup table (buildLut, trilinear)
//   10 vignette  11 grain
//   12 shape mask (alpha)       13 opacity
//   14 place: centre layer.cx, layer.cy, turned layer.rotation degrees clockwise
//   15 gate: the reveal shape of a transition, in frame space (alpha)
//   16 blend onto everything below:  out = below * (1 - a) + B(below, colour) * a
// All colour maths is on sRGB values as stored, 0..1. Scale and turn with
// premultiplied alpha, or cut-out edges get a dark line.

export const VERSION = 1;

// ── What a project may hold ────────────────────────────────────

export const DOC = {
  bytes: 1024 * 1024, tracks: 20, clips: 500, markers: 200, bin: 300, keysPerProp: 200, overlayFrames: 400,
  minSide: 240, maxSide: 3840, maxAspect: 3, name: 120,
};
export const FPS = [24, 25, 30, 50, 60];
export const HEIGHTS = [480, 720, 1080];                    // of the SHORTER side of the frame
export const FORMATS = ['mp4', 'webm', 'gif', 'mp3'];
export const QUALITIES = ['small', 'good', 'best'];
export const FITS = ['contain', 'cover'];
export const EASES = ['linear', 'in', 'out', 'inout'];
export const BLENDS = ['normal', 'screen', 'multiply', 'overlay', 'lighten', 'darken', 'difference'];
export const OVERLAY_KINDS = ['text', 'shape', 'sticker', 'caption'];
export const MASKS = ['none', 'rounded', 'circle', 'ellipse', 'diamond', 'hexagon', 'star', 'heart'];
export const GIF = { height: 480, fps: 15, seconds: 30 };   // what a GIF export is held to

// [lowest, highest, untouched]
export const RANGE = {
  speed: [0.25, 4, 1], volume: [0, 2, 1], fade: [0, 60, 0], freeze: [0, 600, 0],
  x: [-10, 10, 0], y: [-10, 10, 0], scale: [0.01, 10, 1], rotation: [-3600, 3600, 0], opacity: [0, 1, 1],
  crop: [0, 0.95, 0], lookAmount: [0, 1, 1], similarity: [0, 1, 0.3], keyBlend: [0, 1, 0.1],
  bass: [-24, 24, 0], treble: [-24, 24, 0], pan: [-1, 1, 0],
  radius: [0, 1, 0.2], feather: [0, 1, 0], pixelate: [0, 1, 0], transition: [0.1, 3, 0.5], time: [0, 86400, 0],
};
// Everything in clip.color runs -1..1 with 0 = untouched. These have no opposite,
// so a value below 0 counts as 0.
export const COLOR_FIELDS = ['brightness', 'contrast', 'saturation', 'temperature', 'tint', 'hue', 'gamma', 'sharpen', 'blur', 'vignette', 'grain'];
export const ONE_SIDED = ['sharpen', 'blur', 'grain'];
export const KEY_PROPS = ['x', 'y', 'scale', 'rotation', 'opacity', 'volume'];

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, [lo, hi, rest]) => (isNum(v) ? clamp(v, lo, hi) : rest);

export const ID = /^[A-Za-z0-9_-]{1,64}$/;
export const HEX = /^#[0-9a-fA-F]{6}$/;
export const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// ── Checking a project ─────────────────────────────────────────

/** Everything wrong with a project, as [{ path, message }]. Unknown fields are fine. */
export function checkDoc(doc) {
  const wrong = [];
  const bad = (path, message) => { if (wrong.length < 20) wrong.push({ path, message }); };
  const range = (o, key, [lo, hi], path) => { if (o[key] !== undefined && o[key] !== null && !(isNum(o[key]) && o[key] >= lo && o[key] <= hi)) bad(`${path}.${key}`, `must be a number from ${lo} to ${hi}`); };
  const oneOf = (o, key, list, path) => { if (o[key] !== undefined && o[key] !== null && !list.includes(o[key])) bad(`${path}.${key}`, `must be one of ${list.join(', ')}`); };
  const flag = (o, key, path) => { if (o[key] !== undefined && o[key] !== null && typeof o[key] !== 'boolean') bad(`${path}.${key}`, 'must be true or false'); };
  const id = (o, key, path) => { if (typeof o[key] !== 'string' || !ID.test(o[key])) bad(`${path}.${key}`, 'must be a short id (letters, digits, - and _)'); };
  const hex = (o, key, path) => { if (o[key] !== undefined && o[key] !== null && !(typeof o[key] === 'string' && HEX.test(o[key]))) bad(`${path}.${key}`, 'must be a colour like #1a2b3c'); };
  const list = (v, max, path) => { if (v === undefined || v === null) return []; if (!Array.isArray(v)) { bad(path, 'must be a list'); return []; } if (v.length > max) { bad(path, `can hold ${max} at most`); return []; } return v; };
  const part = (o, key, path) => { if (o[key] === undefined || o[key] === null) return null; if (!isObj(o[key])) { bad(`${path}.${key}`, 'must be an object'); return null; } return o[key]; };

  if (!isObj(doc)) return [{ path: 'doc', message: 'must be an object' }];
  if (doc.v !== VERSION) bad('v', `must be ${VERSION}`);
  for (const key of ['width', 'height']) if (!Number.isInteger(doc[key]) || doc[key] % 2 || doc[key] < DOC.minSide || doc[key] > DOC.maxSide) bad(key, `must be an even number from ${DOC.minSide} to ${DOC.maxSide}`);
  if (doc.width > 0 && doc.height > 0 && Math.max(doc.width / doc.height, doc.height / doc.width) > DOC.maxAspect + 1e-6) bad('width', `the frame can be ${DOC.maxAspect} times as long as it is wide at most`);
  if (!FPS.includes(doc.fps)) bad('fps', `must be one of ${FPS.join(', ')}`);
  const bg = part(doc, 'background', 'doc');
  if (bg) { oneOf(bg, 'type', ['color', 'blur'], 'background'); hex(bg, 'color', 'background'); }
  list(doc.markers, DOC.markers, 'markers').forEach((m, i) => {
    if (!isObj(m)) return bad(`markers[${i}]`, 'must be an object');
    if (!isNum(m.t)) bad(`markers[${i}].t`, 'must be a number');
    if (m.label !== undefined && (typeof m.label !== 'string' || m.label.length > DOC.name)) bad(`markers[${i}].label`, `can hold ${DOC.name} characters at most`);
  });
  list(doc.bin, DOC.bin, 'bin').forEach((m, i) => { if (typeof m !== 'string' || !ID.test(m)) bad(`bin[${i}]`, 'must be a media id'); });

  let clips = 0;
  list(doc.tracks, DOC.tracks, 'tracks').forEach((track, ti) => {
    const tp = `tracks[${ti}]`;
    if (!isObj(track)) return bad(tp, 'must be an object');
    id(track, 'id', tp);
    if (!['visual', 'audio'].includes(track.kind)) bad(`${tp}.kind`, 'must be visual or audio');
    if (track.name !== undefined && (typeof track.name !== 'string' || track.name.length > DOC.name)) bad(`${tp}.name`, `can hold ${DOC.name} characters at most`);
    for (const key of ['muted', 'hidden', 'locked']) flag(track, key, tp);
    range(track, 'volume', RANGE.volume, tp);
    list(track.clips, DOC.clips, `${tp}.clips`).forEach((c, ci) => {
      const p = `${tp}.clips[${ci}]`;
      clips += 1;
      if (!isObj(c)) return bad(p, 'must be an object');
      id(c, 'id', p);
      if (!['media', 'overlay'].includes(c.type)) return bad(`${p}.type`, 'must be media or overlay');
      if (c.type === 'media') id(c, 'mediaId', p);
      for (const key of ['start', 'in', 'out']) if (!isNum(c[key]) || c[key] < 0 || c[key] > RANGE.time[1]) bad(`${p}.${key}`, 'must be a time in seconds');
      if (isNum(c.in) && isNum(c.out) && c.out <= c.in && !(c.freeze > 0)) bad(`${p}.out`, 'must be later than in');
      for (const key of ['speed', 'freeze', 'volume', 'x', 'y', 'scale', 'rotation', 'opacity', 'lookAmount', 'pan', 'pixelate']) range(c, key, RANGE[key], p);
      range(c, 'fadeIn', RANGE.fade, p); range(c, 'fadeOut', RANGE.fade, p);
      for (const key of ['reverse', 'denoise', 'duck', 'flipH', 'flipV']) flag(c, key, p);
      oneOf(c, 'fit', FITS, p); oneOf(c, 'blend', BLENDS, p); oneOf(c, 'look', Object.keys(LOOKS), p);
      const crop = part(c, 'crop', p);
      if (crop) {
        for (const key of ['l', 't', 'r', 'b']) range(crop, key, RANGE.crop, `${p}.crop`);
        if ((crop.l || 0) + (crop.r || 0) > 0.98 || (crop.t || 0) + (crop.b || 0) > 0.98) bad(`${p}.crop`, 'cuts everything away');
      }
      const color = part(c, 'color', p);
      if (color) for (const key of COLOR_FIELDS) range(color, key, [-1, 1], `${p}.color`);
      const chroma = part(c, 'chroma', p);
      if (chroma) { flag(chroma, 'on', `${p}.chroma`); hex(chroma, 'color', `${p}.chroma`); range(chroma, 'similarity', RANGE.similarity, `${p}.chroma`); range(chroma, 'blend', RANGE.keyBlend, `${p}.chroma`); }
      const mask = part(c, 'mask', p);
      if (mask) { oneOf(mask, 'type', MASKS, `${p}.mask`); range(mask, 'radius', RANGE.radius, `${p}.mask`); range(mask, 'feather', RANGE.feather, `${p}.mask`); }
      const eq = part(c, 'eq', p);
      if (eq) { range(eq, 'bass', RANGE.bass, `${p}.eq`); range(eq, 'treble', RANGE.treble, `${p}.eq`); }
      const tr = part(c, 'transition', p);
      if (tr) { oneOf(tr, 'type', ['none', ...Object.keys(TRANSITIONS)], `${p}.transition`); range(tr, 'duration', [0, RANGE.transition[1]], `${p}.transition`); }
      const keys = part(c, 'keys', p);
      if (keys) for (const prop of KEY_PROPS) list(keys[prop], DOC.keysPerProp, `${p}.keys.${prop}`).forEach((k, ki) => {
        const kp = `${p}.keys.${prop}[${ki}]`;
        if (!isObj(k) || !isNum(k.t) || Math.abs(k.t) > RANGE.time[1]) return bad(kp, 'needs a time');
        if (!isNum(k.v) || k.v < RANGE[prop][0] || k.v > RANGE[prop][1]) bad(`${kp}.v`, `must be a number from ${RANGE[prop][0]} to ${RANGE[prop][1]}`);
        oneOf(k, 'ease', EASES, kp);
      });
      if (c.type === 'overlay') {
        const o = part(c, 'overlay', p);
        if (!o) return bad(`${p}.overlay`, 'is missing');
        const op = `${p}.overlay`;
        oneOf(o, 'kind', OVERLAY_KINDS, op);
        id(o, 'key', op);
        const box = part(o, 'box', op);
        if (box) for (const key of ['w', 'h']) if (!isNum(box[key]) || box[key] <= 0 || box[key] > 4) bad(`${op}.box.${key}`, 'must be a number above 0, up to 4');
        list(o.frames, DOC.overlayFrames, `${op}.frames`).forEach((f, fi) => {
          if (!isObj(f) || !isNum(f.t)) return bad(`${op}.frames[${fi}]`, 'needs a time');
          id(f, 'key', `${op}.frames[${fi}]`);
        });
      }
    });
  });
  if (clips > DOC.clips) bad('tracks', `a project can hold ${DOC.clips} clips at most`);
  return wrong;
}

export const emptyDoc = (width = 1920, height = 1080, fps = 30) => ({
  v: VERSION, width, height, fps, background: { type: 'color', color: '#000000' }, markers: [], bin: [],
  tracks: [{ id: 'v1', kind: 'visual', name: 'Video', muted: false, hidden: false, locked: false, volume: 1, clips: [] }, { id: 'a1', kind: 'audio', name: 'Sound', muted: false, hidden: false, locked: false, volume: 1, clips: [] }],
});

/** A clip with every field the renderer reads present and inside its range. */
export function cleanClip(c) {
  const color = {};
  for (const key of COLOR_FIELDS) color[key] = num(c.color?.[key], [ONE_SIDED.includes(key) ? 0 : -1, 1, 0]);
  const keys = {};
  for (const prop of KEY_PROPS) {
    const list = Array.isArray(c.keys?.[prop]) ? c.keys[prop].filter((k) => isNum(k?.t) && isNum(k?.v)) : [];
    if (list.length) keys[prop] = list.map((k) => ({ t: k.t, v: num(k.v, RANGE[prop]), ease: EASES.includes(k.ease) ? k.ease : 'linear' })).sort((a, b) => a.t - b.t);
  }
  const freeze = num(c.freeze, RANGE.freeze);
  const start = num(c.start, RANGE.time);
  const from = num(c.in, RANGE.time);
  const o = c.type === 'overlay' && isObj(c.overlay) ? c.overlay : null;
  return {
    id: c.id, type: c.type, mediaId: c.type === 'media' ? c.mediaId : null,
    start, in: from, out: Math.max(from, num(c.out, RANGE.time)), speed: num(c.speed, RANGE.speed), reverse: !!c.reverse, freeze,
    volume: num(c.volume, RANGE.volume), fadeIn: num(c.fadeIn, RANGE.fade), fadeOut: num(c.fadeOut, RANGE.fade),
    denoise: !!c.denoise, duck: !!c.duck, pan: num(c.pan, RANGE.pan),
    eq: { bass: num(c.eq?.bass, RANGE.bass), treble: num(c.eq?.treble, RANGE.treble) },
    fit: FITS.includes(c.fit) ? c.fit : 'contain',
    x: num(c.x, RANGE.x), y: num(c.y, RANGE.y), scale: num(c.scale, RANGE.scale), rotation: num(c.rotation, RANGE.rotation), opacity: num(c.opacity, RANGE.opacity),
    flipH: !!c.flipH, flipV: !!c.flipV,
    crop: { l: num(c.crop?.l, RANGE.crop), t: num(c.crop?.t, RANGE.crop), r: num(c.crop?.r, RANGE.crop), b: num(c.crop?.b, RANGE.crop) },
    blend: BLENDS.includes(c.blend) ? c.blend : 'normal',
    color, look: LOOKS[c.look] ? c.look : 'none', lookAmount: num(c.lookAmount, RANGE.lookAmount),
    pixelate: num(c.pixelate, RANGE.pixelate),
    chroma: { on: !!c.chroma?.on, color: HEX.test(c.chroma?.color || '') ? c.chroma.color : '#00ff00', similarity: num(c.chroma?.similarity, RANGE.similarity), blend: num(c.chroma?.blend, RANGE.keyBlend) },
    mask: { type: MASKS.includes(c.mask?.type) ? c.mask.type : 'none', radius: num(c.mask?.radius, RANGE.radius), feather: num(c.mask?.feather, RANGE.feather) },
    transition: TRANSITIONS[c.transition?.type] && c.transition.duration > 0 ? { type: c.transition.type, duration: num(c.transition.duration, RANGE.transition) } : null,
    keys,
    overlay: o && { key: o.key, box: { w: isNum(o.box?.w) ? clamp(o.box.w, 0.001, 4) : 1, h: isNum(o.box?.h) ? clamp(o.box.h, 0.001, 4) : 1 }, frames: (Array.isArray(o.frames) ? o.frames : []).filter((f) => isNum(f?.t) && ID.test(f?.key || '')).map((f) => ({ t: f.t, key: f.key })).sort((a, b) => a.t - b.t) },
  };
}

// ── Time ───────────────────────────────────────────────────────

/** How long a clip lasts on the timeline, in seconds. */
export function clipLength(c) {
  if (c.freeze > 0) return c.freeze;
  return Math.max(0, (c.out - c.in) / (c.speed || 1));
}

export const frameCount = (seconds, fps) => Math.round(seconds * fps);
/** The frame that is on screen at a time. */
export const frameAt = (seconds, fps) => Math.floor(seconds * fps + 1e-4);

/**
 * The moment in the source shown by a clip, `n` frames after its start. The
 * frame on screen is the newest source frame at or before this time (plus 1 ms,
 * because containers round their times). n may run past the end: that is how the
 * outgoing side of a transition goes on.
 */
export function sourceTime(clip, n, fps, mediaSeconds = Infinity) {
  const last = Math.max(0, mediaSeconds - 0.001);
  if (clip.freeze > 0) return clamp(clip.in, 0, last);
  const t = clip.reverse ? clip.out - ((n + 1) * clip.speed) / fps : clip.in + (n * clip.speed) / fps;
  return clamp(t, 0, last);
}

export function ease(name, p) {
  if (name === 'in') return p * p;
  if (name === 'out') return 1 - (1 - p) * (1 - p);
  if (name === 'inout') return p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
  return p;
}

/**
 * The value of x, y, scale, rotation, opacity or volume, t seconds after the
 * clip's start. Keys replace the fixed value. A key's ease shapes the way from
 * that key to the next one. Before the first and after the last key the value holds.
 */
export function valueAt(clip, prop, t) {
  const keys = clip.keys?.[prop];
  if (!keys?.length) return clip[prop];
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i += 1) {
    const a = keys[i - 1]; const b = keys[i];
    if (t < b.t) return b.t - a.t < 1e-9 ? b.v : mix(a.v, b.v, ease(a.ease, (t - a.t) / (b.t - a.t)));
  }
  return keys[keys.length - 1].v;
}

/** fadeIn and fadeOut, straight lines. They apply to the picture and to the sound. */
export function fadeAt(clip, t, length) {
  let f = 1;
  if (clip.fadeIn > 0) f = Math.min(f, clamp(t / clip.fadeIn));
  if (clip.fadeOut > 0) f = Math.min(f, clamp((length - t) / clip.fadeOut));
  return f;
}

// ── Place ──────────────────────────────────────────────────────

/** Output size for a chosen height (the shorter side), always even. */
export function outputSize(doc, height) {
  const k = height / Math.min(doc.width, doc.height);
  const even = (v) => Math.max(2, Math.round((v * k) / 2) * 2);
  return { width: even(doc.width), height: even(doc.height) };
}

/** The size of a picture on screen at scale 1. Crop is taken off before fitting. */
export function baseSize(clip, mediaW, mediaH, W, H) {
  if (clip.overlay) return { w: clip.overlay.box.w * W, h: clip.overlay.box.h * H };
  const w = Math.max(1, mediaW * (1 - clip.crop.l - clip.crop.r));
  const h = Math.max(1, mediaH * (1 - clip.crop.t - clip.crop.b));
  const k = clip.fit === 'cover' ? Math.max(W / w, H / h) : Math.min(W / w, H / h);
  return { w: w * k, h: h * k };
}

/**
 * Where a clip is, in output pixels, t seconds after its start. x and y are the
 * way from the middle of the frame to the middle of the clip, as fractions of
 * the frame's width and height. rotation is clockwise degrees.
 */
export function placeClip(clip, mediaW, mediaH, W, H, t) {
  const base = baseSize(clip, mediaW, mediaH, W, H);
  const s = valueAt(clip, 'scale', t);
  return {
    w: base.w * s, h: base.h * s,
    cx: W * (0.5 + valueAt(clip, 'x', t)), cy: H * (0.5 + valueAt(clip, 'y', t)),
    rotation: valueAt(clip, 'rotation', t), opacity: valueAt(clip, 'opacity', t),
  };
}

/** The four corners of a layer: top left, top right, bottom left, bottom right. */
export function cornersOf({ w, h, cx, cy, rotation }) {
  const a = (rotation * Math.PI) / 180; const c = Math.cos(a); const s = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}

const holds = (layer, points) => {
  const a = (-layer.rotation * Math.PI) / 180; const c = Math.cos(a); const s = Math.sin(a);
  return points.every(([x, y]) => {
    const dx = x - layer.cx; const dy = y - layer.cy;
    return Math.abs(dx * c - dy * s) <= layer.w / 2 + 0.51 && Math.abs(dx * s + dy * c) <= layer.h / 2 + 0.51;
  });
};
/** True when nothing of the frame shows around the layer (its alpha is not looked at). */
export const fillsFrame = (layer, W, H) => holds(layer, [[0, 0], [W, 0], [0, H], [W, H]]);

// ── Transitions ────────────────────────────────────────────────
// A transition runs over the first `duration` seconds of the new clip. Clips stay
// where they are on the timeline: the outgoing clip goes on with source material
// past its out point and holds its last frame when there is none. If no clip on
// the same track ends exactly where this one starts, only the incoming side plays.
// Transitions never change the sound.

const FULL = { dx: 0, dy: 0, scale: 1, opacity: 1, gate: null };
const slide = (dx, dy) => (p) => { const e = 1 - ease('inout', p); return { in: { dx: dx * e, dy: dy * e } }; };
const push = (dx, dy) => (p) => { const e = ease('inout', p); return { in: { dx: dx * (1 - e), dy: dy * (1 - e) }, out: { dx: -dx * e, dy: -dy * e } }; };
const gate = (field) => (p) => ({ in: { gate: { field, p } } });
const dip = (color) => (p) => ({ in: { opacity: p >= 0.5 ? 1 : 0 }, out: { opacity: p < 0.5 ? 1 : 0 }, cover: { color, opacity: p < 0.5 ? p * 2 : 2 - p * 2 } });

export const TRANSITIONS = {
  fade:       { label: 'Crossfade',      at: (p) => ({ in: { opacity: p } }) },
  fadeBlack:  { label: 'Dip to black',   at: dip('#000000') },
  fadeWhite:  { label: 'Dip to white',   at: dip('#ffffff') },
  dissolve:   { label: 'Dissolve',       at: gate('dissolve') },
  slideLeft:  { label: 'Slide left',     at: slide(1, 0) },
  slideRight: { label: 'Slide right',    at: slide(-1, 0) },
  slideUp:    { label: 'Slide up',       at: slide(0, 1) },
  slideDown:  { label: 'Slide down',     at: slide(0, -1) },
  pushLeft:   { label: 'Push left',      at: push(1, 0) },
  pushRight:  { label: 'Push right',     at: push(-1, 0) },
  pushUp:     { label: 'Push up',        at: push(0, 1) },
  pushDown:   { label: 'Push down',      at: push(0, -1) },
  wipeLeft:   { label: 'Wipe left',      at: gate('left') },
  wipeRight:  { label: 'Wipe right',     at: gate('right') },
  wipeUp:     { label: 'Wipe up',        at: gate('up') },
  wipeDown:   { label: 'Wipe down',      at: gate('down') },
  diagonal:   { label: 'Diagonal',       at: gate('diagonal') },
  clock:      { label: 'Clock',          at: gate('clock') },
  circleOpen: { label: 'Circle open',    at: gate('circleOpen') },
  circleClose:{ label: 'Circle close',   at: gate('circleClose') },
  splitH:     { label: 'Doors sideways', at: gate('splitH') },
  splitV:     { label: 'Doors up and down', at: gate('splitV') },
  blinds:     { label: 'Blinds',         at: gate('blinds') },
  zoomIn:     { label: 'Zoom in',        at: (p) => ({ in: { opacity: p }, out: { scale: 1 + 0.5 * ease('in', p) } }) },
  zoomOut:    { label: 'Zoom out',       at: (p) => ({ in: { opacity: p, scale: 1.5 - 0.5 * ease('out', p) } }) },
};
const FADES = new Set(['fade', 'zoomIn', 'zoomOut']);

// A gate reveals the incoming picture: each point of the frame has a number
// 0..1 (the field) and shows once progress has passed it, with a soft edge.
export const GATE_SOFT = 0.04;
export const DISSOLVE_ROWS = 90;

const cellNoise = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; };

/** The field of a gate at u, v (0..1 from the frame's top left); aspect = W / H. */
export function gateField(field, u, v, aspect) {
  switch (field) {
    case 'left': return 1 - u;
    case 'right': return u;
    case 'up': return 1 - v;
    case 'down': return v;
    case 'diagonal': return (u + v) / 2;
    case 'splitH': return Math.abs(u - 0.5) * 2;
    case 'splitV': return Math.abs(v - 0.5) * 2;
    case 'blinds': { const b = v * 8; return b - Math.floor(b); }
    case 'clock': { const a = Math.atan2((u - 0.5) * aspect, 0.5 - v) / (2 * Math.PI); return a < 0 ? a + 1 : a; }
    case 'dissolve': return cellNoise(Math.floor(u * aspect * DISSOLVE_ROWS), Math.floor(v * DISSOLVE_ROWS));
    default: {
      const d = Math.hypot((u - 0.5) * aspect, v - 0.5) / Math.hypot(0.5 * aspect, 0.5);
      return field === 'circleClose' ? 1 - d : d;
    }
  }
}
/** How much of the incoming picture shows where the field has this value. */
export const gateAlpha = (value, p) => clamp((p * (1 + GATE_SOFT) - value) / GATE_SOFT);

/** A gate field as a w x h Float32Array, sampled at pixel centres. */
export function rasterGate(field, w, h, aspect = w / h) {
  const out = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) out[i] = gateField(field, (x + 0.5) / w, (y + 0.5) / h, aspect);
  return out;
}

// ── The timeline, ready to ask ─────────────────────────────────

/**
 * Turns a project into something quick to ask about. media maps an id to
 * { kind, width, height, durationSec, hasAudio, alpha }; a clip whose media is
 * missing or not ready keeps its place but shows and plays nothing.
 * Clips on one track may not overlap: a later clip cuts the earlier one short.
 */
export function compile(doc, media = {}) {
  const { fps } = doc;
  const tracks = (doc.tracks || []).map((track, index) => {
    const clips = (track.clips || []).map(cleanClip).map((clip) => {
      const length = clipLength(clip);
      const s = frameCount(clip.start, fps);
      return { clip, media: clip.type === 'media' ? media[clip.mediaId] || null : null, track: index, s, e: Math.max(s + 1, frameCount(clip.start + length, fps)), length, prev: null, trans: null };
    }).sort((a, b) => a.s - b.s);
    const kept = [];
    clips.forEach((c, i) => {
      const next = clips[i + 1];
      if (next && next.s < c.e) c.e = next.s;
      if (c.e <= c.s) return;
      const before = kept[kept.length - 1];
      if (c.clip.transition) c.trans = { type: c.clip.transition.type, n: clamp(frameCount(c.clip.transition.duration, fps), 1, c.e - c.s) };
      if (before && before.e >= c.s) c.prev = before;
      kept.push(c);
    });
    return { id: track.id, kind: track.kind, hidden: !!track.hidden, muted: !!track.muted, volume: num(track.volume, RANGE.volume), clips: kept };
  });
  let frames = 0;
  for (const t of tracks) for (const c of t.clips) frames = Math.max(frames, c.e);
  const bg = doc.background || {};
  return { width: doc.width, height: doc.height, fps, frames, seconds: frames / fps, background: { type: bg.type === 'blur' ? 'blur' : 'color', color: HEX.test(bg.color || '') ? bg.color : '#000000' }, tracks };
}

export const hasPicture = (c) => !!c.clip.overlay || (!!c.media && c.media.kind !== 'audio' && c.media.width > 0);
/** Whether a clip lets anything below it show through inside its own box. */
export const isSolid = (c) => !!c.media && !c.media.alpha && !c.clip.chroma.on && c.clip.mask.type === 'none' && c.clip.blend === 'normal';

function layerOf(c, frame, W, H, fps, role, mod) {
  const { clip } = c; const n = frame - c.s; const t = n / fps;
  const at = placeClip(clip, c.media?.width || 0, c.media?.height || 0, W, H, t);
  const m = { ...FULL, ...mod };
  let overlayKey = null;
  if (clip.overlay) { overlayKey = clip.overlay.key; for (const f of clip.overlay.frames) if (f.t <= t + 1e-6) overlayKey = f.key; }
  return {
    kind: 'picture', role, clip, media: c.media, track: c.track, n, overlayKey,
    srcT: clip.overlay ? 0 : sourceTime(clip, c.media.kind === 'image' ? 0 : n, fps, c.media.kind === 'image' ? Infinity : c.media.durationSec),
    w: at.w * m.scale, h: at.h * m.scale, cx: at.cx + m.dx * W, cy: at.cy + m.dy * H, rotation: at.rotation,
    opacity: at.opacity * fadeAt(clip, t, c.length) * m.opacity, gate: m.gate, solid: isSolid(c),
  };
}

// Backdrop for background.type "blur": the lowest picture from a file, filling
// the frame, blurred and darkened. Crop and flips apply, everything else doesn't.
export const BACKDROP = { blur: 0.04, light: 0.55 };      // sigma as a fraction of H, factor on the colour

/**
 * What is on screen in one frame, bottom to top. Layer kinds:
 *   color     fill the frame with .color
 *   backdrop  see BACKDROP; .clip .media .srcT .opacity
 *   picture   .clip .media | .overlayKey, .srcT, .w .h .cx .cy .rotation .opacity .gate
 *             gate = null | { field, p, inverse }: alpha *= gateAlpha(field, p), or 1 - that
 *             .n = frames since the clip's start
 *   cover     fill the frame with .color at .opacity (dip to black or white)
 */
export function sceneAt(tl, frame, W = tl.width, H = tl.height) {
  const layers = [{ kind: 'color', color: tl.background.color }];
  const { fps } = tl;
  let backdrop = tl.background.type === 'blur';
  for (const track of tl.tracks) {
    if (track.kind !== 'visual' || track.hidden) continue;
    const c = track.clips.find((k) => frame >= k.s && frame < k.e);
    if (!c) continue;
    const n = frame - c.s;
    const now = hasPicture(c);
    const p = c.trans && n < c.trans.n ? (n + 1) / (c.trans.n + 1) : null;
    const before = p !== null && c.prev && hasPicture(c.prev) ? c.prev : null;
    const state = p === null ? {} : TRANSITIONS[c.trans.type].at(p);

    if (backdrop && ((now && c.media) || before?.media)) {
      backdrop = false;
      const add = (k, opacity) => layers.push({ kind: 'backdrop', clip: k.clip, media: k.media, track: k.track, n: frame - k.s, srcT: sourceTime(k.clip, k.media.kind === 'image' ? 0 : frame - k.s, fps, k.media.kind === 'image' ? Infinity : k.media.durationSec), opacity });
      if (before?.media) add(before, 1);
      if (now && c.media) add(c, before?.media ? p : 1);
    }
    const incoming = now ? layerOf(c, frame, W, H, fps, 'in', state.in) : null;
    if (before) {
      const out = { ...state.out };
      const outgoing = layerOf(before, frame, W, H, fps, 'out', out);
      // Under a solid picture that hides it, the outgoing side stays whole and the
      // two mix cleanly. Otherwise it has to leave by itself as the other arrives.
      const visible = cornersOf(outgoing).map(([x, y]) => [clamp(x, 0, W), clamp(y, 0, H)]);
      const hidden = incoming?.solid && c.clip.opacity === 1 && !c.clip.keys.opacity && !c.clip.fadeIn && holds(incoming, visible);
      if (!hidden && FADES.has(c.trans.type)) outgoing.opacity *= 1 - p;
      const g = state.in?.gate;
      if (!hidden && g) outgoing.gate = { ...g, inverse: true };
      if (outgoing.opacity > 0) layers.push(outgoing);
    }
    if (incoming && incoming.opacity > 0) layers.push(incoming);
    if (state.cover) layers.push({ kind: 'cover', track: c.track, color: state.cover.color, opacity: state.cover.opacity });
  }
  return { frame, layers };
}

// ── Colour ─────────────────────────────────────────────────────

const LUMA = [0.2126, 0.7152, 0.0722];
const luma = (c) => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];

// Every look is a set of numbers for lookColor(). mono: weights for black and
// white. gain, gamma: per channel. low, high: tint added to shadows and lights.
// fade: how far black is lifted.
export const LOOKS = {
  none:     { label: 'None' },
  vivid:    { label: 'Vivid',     sat: 1.35, contrast: 1.12 },
  warm:     { label: 'Warm',      sat: 1.08, gain: [1.08, 1.01, 0.9] },
  cool:     { label: 'Cool',      sat: 1.02, gain: [0.92, 1, 1.1] },
  golden:   { label: 'Golden',    sat: 1.1, contrast: 1.06, gain: [1.1, 1.02, 0.84], high: [0.05, 0.03, -0.04] },
  sunset:   { label: 'Sunset',    sat: 1.15, gain: [1.1, 0.96, 0.92], low: [0.05, -0.01, 0.06], high: [0.05, 0.01, -0.06] },
  teal:     { label: 'Teal and orange', sat: 1.12, contrast: 1.1, low: [-0.06, 0.02, 0.06], high: [0.07, 0.01, -0.07] },
  cinema:   { label: 'Cinema',    sat: 0.88, contrast: 1.18, gamma: [0.96, 0.98, 1], low: [-0.02, 0.01, 0.03], high: [0.03, 0.01, -0.03], fade: 0.03 },
  bleach:   { label: 'Bleached',  sat: 0.45, contrast: 1.35, gain: [1.04, 1.04, 1.02] },
  faded:    { label: 'Faded',     sat: 0.8, contrast: 0.88, fade: 0.12 },
  vintage:  { label: 'Vintage',   sat: 0.72, contrast: 0.95, gain: [1.08, 1, 0.82], low: [0.05, 0.02, 0.04], fade: 0.07 },
  retro:    { label: 'Retro',     sat: 0.9, gamma: [1.08, 1, 0.92], low: [0.02, 0, 0.09], high: [0.06, 0.05, -0.08], fade: 0.05 },
  dusk:     { label: 'Dusk',      sat: 0.85, contrast: 1.08, gamma: [0.88, 0.9, 1], low: [0, 0, 0.07] },
  arctic:   { label: 'Arctic',    sat: 0.7, contrast: 1.05, gain: [0.94, 1.02, 1.12], high: [-0.02, 0.01, 0.04] },
  forest:   { label: 'Forest',    sat: 0.95, contrast: 1.05, gain: [0.94, 1.05, 0.9], low: [-0.01, 0.03, 0] },
  neon:     { label: 'Neon',      sat: 1.5, contrast: 1.15, low: [0.07, -0.03, 0.12], high: [-0.03, 0.02, 0.05] },
  mono:     { label: 'Black and white', mono: [0.2126, 0.7152, 0.0722] },
  noir:     { label: 'Noir',      mono: [0.35, 0.55, 0.1], contrast: 1.45, gamma: [0.9, 0.9, 0.9] },
  silver:   { label: 'Silver',    mono: [0.25, 0.6, 0.15], contrast: 0.95, gain: [0.99, 1.01, 1.05], fade: 0.06 },
  sepia:    { label: 'Sepia',     mono: [0.3, 0.59, 0.11], gain: [1.08, 0.9, 0.68], fade: 0.03 },
};

export function lookColor(name, c) {
  const k = LOOKS[name];
  if (!k || name === 'none') return c;
  let out = c;
  if (k.mono) { const y = c[0] * k.mono[0] + c[1] * k.mono[1] + c[2] * k.mono[2]; out = [y, y, y]; }
  if (k.sat !== undefined) { const y = luma(out); out = out.map((v) => mix(y, v, k.sat)); }
  if (k.gain) out = out.map((v, i) => v * k.gain[i]);
  if (k.gamma) out = out.map((v, i) => Math.max(0, v) ** (1 / k.gamma[i]));
  if (k.contrast) out = out.map((v) => (v - 0.5) * k.contrast + 0.5);
  if (k.low || k.high) {
    const y = clamp(luma(out)); const low = (1 - y) * (1 - y); const high = y * y;
    out = out.map((v, i) => v + (k.low ? k.low[i] * low : 0) + (k.high ? k.high[i] * high : 0));
  }
  if (k.fade) out = out.map((v) => k.fade + clamp(v) * (1 - k.fade));
  return out.map((v) => clamp(v));
}

/** Rotation of the hue by h * 180 degrees, as a 3 x 3 matrix (the CSS one). */
function hueMatrix(h) {
  const a = h * Math.PI; const c = Math.cos(a); const s = Math.sin(a);
  return [
    [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928],
    [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283],
    [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072],
  ];
}

/** The colour sliders and the look, for one colour [r, g, b] in 0..1. */
export function adjustColor(rgb, color, look = 'none', amount = 1) {
  let c = rgb;
  if (color.brightness) { const k = 2 ** color.brightness; c = c.map((v) => v * k); }
  if (color.contrast) { const k = color.contrast > 0 ? 1 + 1.5 * color.contrast : 1 + 0.75 * color.contrast; c = c.map((v) => (v - 0.5) * k + 0.5); }
  if (color.gamma) { const k = 2 ** -color.gamma; c = c.map((v) => Math.max(0, v) ** k); }
  if (color.temperature) c = [c[0] * (1 + 0.25 * color.temperature), c[1], c[2] * (1 - 0.25 * color.temperature)];
  if (color.tint) c = [c[0], c[1] * (1 - 0.2 * color.tint), c[2]];
  if (color.saturation) { const y = luma(c); c = c.map((v) => mix(y, v, 1 + color.saturation)); }
  if (color.hue) { const m = hueMatrix(color.hue); c = m.map((r) => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]); }
  c = c.map((v) => clamp(v));
  if (look !== 'none' && amount > 0) { const l = lookColor(look, c); c = c.map((v, i) => mix(v, l[i], amount)); }
  return c;
}

// Green screen: distance in the colour plane only, so shadows on the screen count
// as the same green. Below `similarity` a pixel is gone, then it fades in over `blend`.
const cbcr = ([r, g, b]) => { const y = luma([r, g, b]); return [(b - y) / 1.8556, (r - y) / 1.5748]; };
const keyDistance = (rgb, key) => { const a = cbcr(rgb); const b = cbcr(key); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
export function keyAlpha(rgb, chroma) {
  if (!chroma.on) return 1;
  return clamp((keyDistance(rgb, rgbOf(chroma.color)) - chroma.similarity * 0.5) / (chroma.blend * 0.5 + 0.01));
}
/** Takes the screen's colour off edges and reflections. Runs before adjustColor. */
export function removeSpill(rgb, chroma) {
  if (!chroma.on) return rgb;
  const key = rgbOf(chroma.color);
  const top = key.indexOf(Math.max(...key));
  if (key[top] - Math.max(...key.filter((_, i) => i !== top)) < 0.1) return rgb;      // a grey or mixed key spills nothing
  const near = 1 - clamp((keyDistance(rgb, key) - (chroma.similarity + chroma.blend) * 0.5) / 0.25);
  const limit = Math.max(...rgb.filter((_, i) => i !== top));
  return rgb.map((v, i) => (i === top ? mix(v, Math.min(v, limit), near) : v));
}

export const LUT_SIZE = 33;
export const KEY_LUT_SIZE = 65;
/** Does the clip need the colour table at all? */
export const needsLut = (clip) => clip.chroma.on || (clip.look !== 'none' && clip.lookAmount > 0) || ['brightness', 'contrast', 'saturation', 'temperature', 'tint', 'hue', 'gamma'].some((k) => clip.color[k] !== 0);

function table(size, fn, channels) {
  const out = new Float32Array(size * size * size * channels);
  let i = 0;
  for (let b = 0; b < size; b += 1) for (let g = 0; g < size; g += 1) for (let r = 0; r < size; r += 1) {
    const v = fn([r / (size - 1), g / (size - 1), b / (size - 1)]);
    if (channels === 1) out[i++] = v; else { out[i++] = v[0]; out[i++] = v[1]; out[i++] = v[2]; }
  }
  return out;
}
/** Colour, look and spill of a clean clip as one RGB table, red fastest, read with trilinear interpolation. */
export const buildLut = (clip, size = LUT_SIZE) => table(size, (c) => adjustColor(removeSpill(c, clip.chroma), clip.color, clip.look, clip.lookAmount), 3);
/** The same for keyAlpha: one number per entry. The page may call keyAlpha per pixel instead. */
export const buildKeyLut = (clip, size = KEY_LUT_SIZE) => table(size, (c) => keyAlpha(c, clip.chroma), 1);

// ── Effects on the picture ─────────────────────────────────────

/** Gaussian blur: sigma as a fraction of the picture's height on screen (layer.h). */
export const blurSigma = (clip) => clip.color.blur * 0.05;
/** Sharpen: colour * (1 + 4k) - k * (up + down + left + right), one output pixel away, edges repeated. */
export const sharpenAmount = (clip) => clip.color.sharpen * 0.75;
/** Pixelate: the picture in this many cells, each cell in its average colour. */
export function pixelGrid(clip, w, h) {
  if (!(clip.pixelate > 0)) return null;
  const short = Math.round(120 * (8 / 120) ** clip.pixelate);
  return w >= h ? { cols: Math.max(1, Math.round((short * w) / h)), rows: short } : { cols: short, rows: Math.max(1, Math.round((short * h) / w)) };
}
/** Vignette at u, v of the picture: mix the colour this far towards black (above 0) or white (below 0). */
export function vignetteAt(clip, u, v) {
  const d = Math.hypot(u - 0.5, v - 0.5) / Math.SQRT1_2;
  return Math.abs(clip.color.vignette) * 0.85 * smooth(0.3, 1, d);
}

// Grain: colour + (tile - 128) / 255 * grain, the same number on r, g and b.
// The tile repeats, one tile pixel covers grainCell(H) output pixels (nearest),
// and it jumps to another place every frame.
export const GRAIN_TILE = 256;
let tile = null;
export function grainTile() {
  if (tile) return tile;
  tile = new Uint8Array(GRAIN_TILE * GRAIN_TILE);
  let s = 0x9e3779b9;
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < tile.length; i += 1) {
    let n = 0;
    for (let k = 0; k < 6; k += 1) n += rnd();
    tile[i] = clamp(Math.round(128 + (n - 3) * 40), 0, 255);
  }
  return tile;
}
export const grainCell = (H) => Math.max(1, Math.round(H / 540));
/** Where the tile starts in a frame of the timeline, in tile pixels. */
export const grainOffset = (frame) => ({ x: (frame * 97) % GRAIN_TILE, y: (frame * 57) % GRAIN_TILE });

// Shape masks, in the picture's own space. Distances are in units of the shorter
// side; below 0 is inside. Star and heart are drawn into the middle square.
function polygon(x, y, points) {
  let d = Infinity; let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [ax, ay] = points[j]; const [bx, by] = points[i];
    const ex = bx - ax; const ey = by - ay;
    const t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey));
    d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -d : d;
}
const ring = (n, radius, turn = -Math.PI / 2) => Array.from({ length: n }, (_, i) => { const r = Array.isArray(radius) ? radius[i % 2] : radius; const a = turn + (i * 2 * Math.PI) / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
const HEXAGON = ring(6, 0.5);
const STAR = ring(10, [0.5, 0.21]);
const HEART = Array.from({ length: 48 }, (_, i) => { const a = (i * 2 * Math.PI) / 48; return [(16 * Math.sin(a) ** 3) / 34, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 34]; });

/** Alpha of the shape mask at u, v; aspect = picture width / height; pixel = one output pixel in units of the shorter side. */
export function maskAt(mask, u, v, aspect, pixel = 0.002) {
  if (mask.type === 'none') return 1;
  const sx = aspect >= 1 ? aspect : 1; const sy = aspect >= 1 ? 1 : 1 / aspect;
  const x = (u - 0.5) * sx; const y = (v - 0.5) * sy;
  let d;
  if (mask.type === 'circle') d = Math.hypot(x, y) - 0.5;
  else if (mask.type === 'ellipse') { const k = Math.hypot(x / (sx / 2), y / (sy / 2)); const g = Math.hypot(x / (sx / 2) ** 2, y / (sy / 2) ** 2); d = g > 1e-9 ? (k * (k - 1)) / g : -0.5; }
  else if (mask.type === 'diamond') d = (Math.abs(x) / (sx / 2) + Math.abs(y) / (sy / 2) - 1) / Math.hypot(2 / sx, 2 / sy);
  else if (mask.type === 'hexagon') d = polygon(x, y, HEXAGON);
  else if (mask.type === 'star') d = polygon(x, y, STAR);
  else if (mask.type === 'heart') d = polygon(x, y, HEART);
  else {                                                   // rounded: radius 1 = half the shorter side
    const r = mask.radius * 0.5; const qx = Math.abs(x) - sx / 2 + r; const qy = Math.abs(y) - sy / 2 + r;
    d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }
  const soft = Math.max(pixel, mask.feather * 0.25);       // the soft edge lies inside the shape
  return clamp(-d / soft + (mask.feather > 0 ? 0 : 0.5));
}
/** The shape mask as w x h bytes, sampled at pixel centres. */
export function rasterMask(mask, w, h) {
  const out = new Uint8Array(w * h); const aspect = w / h; const pixel = 1 / Math.min(w, h);
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) out[i] = Math.round(maskAt(mask, (x + 0.5) / w, (y + 0.5) / h, aspect, pixel) * 255);
  return out;
}

// ── Sound ──────────────────────────────────────────────────────
// source -> bass and treble shelves -> pan -> gain -> sum. Speed keeps the pitch.

export const PEAK_RATE = 50;                                // peaks per second, 0..255
export const EQ = { bassHz: 100, trebleHz: 3000 };          // BiquadFilterNode lowshelf and highshelf

/** Volume, keys and fades of a clip, t seconds after its start. */
export const clipGain = (clip, t, length = clipLength(clip)) => valueAt(clip, 'volume', t) * fadeAt(clip, t, length);

/** Everything that can be heard. A freeze is silent; a clip on an audio track may use a video's sound. */
export function soundsOf(tl) {
  const out = [];
  for (const track of tl.tracks) {
    if (track.muted || !(track.volume > 0)) continue;
    for (const c of track.clips) {
      if (!c.media?.hasAudio || c.clip.freeze > 0) continue;
      if (!(c.clip.volume > 0) && !c.clip.keys.volume) continue;
      out.push({ ...c, clip: c.clip, trackVolume: track.volume, from: c.s / tl.fps, to: c.e / tl.fps });
    }
  }
  return out;
}

export const DUCK = { above: 0.04, to: 0.2, attack: 0.12, release: 0.5 };
/**
 * Ducking: clips with `duck` on go down to DUCK.to while any other clip is
 * louder than DUCK.above. peaks maps a mediaId to its list of peaks (0..255).
 * Gives the gain for all ducking clips, PEAK_RATE values per second of timeline.
 */
export function duckCurve(tl, peaks) {
  const n = Math.ceil(tl.seconds * PEAK_RATE) + 1;
  const loud = new Uint8Array(n);
  for (const s of soundsOf(tl)) {
    if (s.clip.duck) continue;
    const list = peaks[s.clip.mediaId];
    if (!list?.length) continue;
    for (let i = Math.max(0, Math.ceil(s.from * PEAK_RATE)); i < n && i / PEAK_RATE < s.to; i += 1) {
      const t = i / PEAK_RATE - s.from;
      const src = s.clip.reverse ? s.clip.out - t * s.clip.speed : s.clip.in + t * s.clip.speed;
      const level = (list[Math.floor(src * PEAK_RATE)] || 0) / 255;
      if (level * clipGain(s.clip, t, s.length) * s.trackVolume > DUCK.above) loud[i] = 1;
    }
  }
  const out = new Float32Array(n);
  let g = n && loud[0] ? DUCK.to : 1;
  const down = 1 - Math.exp(-1 / (DUCK.attack * PEAK_RATE)); const up = 1 - Math.exp(-1 / (DUCK.release * PEAK_RATE));
  for (let i = 0; i < n; i += 1) { const goal = loud[i] ? DUCK.to : 1; g += (goal - g) * (goal < g ? down : up); out[i] = g; }
  return out;
}

/** Pan for stereo sound, as StereoPannerNode does it: [LL, LR, RL, RR], LR = left input into the right output. */
export function panGains(pan) {
  const x = (pan <= 0 ? pan + 1 : pan) * (Math.PI / 2);
  return pan <= 0 ? [1, 0, Math.cos(x), Math.sin(x)] : [Math.cos(x), Math.sin(x), 0, 1];
}

/** Coefficients [b0, b1, b2, a1, a2] of BiquadFilterNode's lowshelf ("bass") or highshelf ("treble"). */
export function shelf(kind, gainDb, rate) {
  const A = 10 ** (gainDb / 40); const w = (2 * Math.PI * (kind === 'bass' ? EQ.bassHz : EQ.trebleHz)) / rate;
  const c = Math.cos(w); const al = (Math.sin(w) / 2) * Math.SQRT2; const k = 2 * Math.sqrt(A) * al; const s = kind === 'bass' ? 1 : -1;
  const a0 = A + 1 + s * (A - 1) * c + k;
  return [
    (A * (A + 1 - s * (A - 1) * c + k)) / a0, (s * 2 * A * (A - 1 - s * (A + 1) * c)) / a0, (A * (A + 1 - s * (A - 1) * c - k)) / a0,
    (-s * 2 * (A - 1 + s * (A + 1) * c)) / a0, (A + 1 + s * (A - 1) * c - k) / a0,
  ];
}
