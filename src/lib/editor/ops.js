// Every edit, as a plain function from one document to the next. None of them
// knows about the page: they take a document and return a new one, sharing all
// the parts that didn't change (which is also what makes undo cheap).
import {
  MIN_CLIP, NO_TRANSITION, clamp, clipEnd, clipLength, covers, findClip, frame,
  isMain, mainTrack, near, newMediaClip, newTrack, round, uid,
} from './doc';

const EPS = 1e-4;
const byStart = (a, b) => a.start - b.start;
const at = (clip, start) => (near(clip.start, start, 1e-6) ? clip : { ...clip, start: round(Math.max(0, start), 6) });
const withClips = (track, clips) => ({ ...track, clips: [...clips].sort(byStart) });

export const mapTrack = (doc, trackId, fn) => ({ ...doc, tracks: doc.tracks.map((t) => (t.id === trackId ? fn(t) : t)) });

/** Changes the named clips. `patch` is an object or a function of the clip. */
export function patchClips(doc, ids, patch) {
  const want = new Set(ids);
  return {
    ...doc,
    tracks: doc.tracks.map((t) => (t.clips.some((c) => want.has(c.id))
      ? withClips(t, t.clips.map((c) => (want.has(c.id) ? { ...c, ...(typeof patch === 'function' ? patch(c, t) : patch) } : c)))
      : t)),
  };
}

// ── Tidying up after a change ──────────────────────────────────

/** Puts the clips of a track end to end. */
const packed = (track) => {
  let t = 0;
  return { ...track, clips: track.clips.map((c) => { const n = at(c, t); t = clipEnd(n); return n; }) };
};

/** Moves later clips right, only as far as needed, so nothing overlaps. */
export function pushed(track) {
  let end = 0;
  return { ...track, clips: track.clips.map((c) => { const n = c.start < end - EPS ? at(c, end) : c; end = clipEnd(n); return n; }) };
}

/**
 * The last step of every edit. With the magnet on, the main track closes up and
 * text, sound and overlays travel with the clip they started on.
 *   before  the document the edit began from (to see which clips moved)
 *   held    clips that were moved on purpose and stay where they were put
 */
export function settle(doc, before, held = []) {
  const main = mainTrack(doc);
  if (!main || !doc.ui.magnet) return { ...doc, tracks: doc.tracks.map(pushed) };
  const tidy = packed(main);
  const was = before && mainTrack(before);
  const moved = new Map();
  if (was) {
    for (const c of tidy.clips) {
      const old = was.clips.find((o) => o.id === c.id);
      if (old && !near(old.start, c.start)) moved.set(c.id, c.start - old.start);
    }
  }
  const keep = new Set(held);
  const shiftFor = (clip) => {
    if (!moved.size || keep.has(clip.id)) return 0;
    const old = findClip(before, clip.id)?.clip;
    if (!old || !near(old.start, clip.start)) return 0;   // changed by the edit itself
    const host = was.clips.find((m) => covers(m, old.start));
    // What goes on far beyond that clip, like music under the whole film, belongs to the film.
    if (!host || clipEnd(old) > clipEnd(host) + Math.max(1, clipLength(host) / 2)) return 0;
    return moved.get(host.id) || 0;
  };
  return {
    ...doc,
    tracks: doc.tracks.map((t) => {
      if (t.id === main.id) return tidy;
      if (t.locked || !moved.size) return pushed(t);
      return pushed(withClips(t, t.clips.map((c) => { const d = shiftFor(c); return d ? at(c, c.start + d) : c; })));
    }),
  };
}

// ── Finding a place ────────────────────────────────────────────

const free = (track, start, len, except = new Set()) =>
  track.clips.every((c) => except.has(c.id) || clipEnd(c) <= start + EPS || c.start >= start + len - EPS);

/** Puts a clip on a track. Where it doesn't fit, it goes to the nearer side of what is there and later clips move over. */
function putOn(track, clip) {
  const len = clipLength(clip);
  if (free(track, clip.start, len)) return withClips(track, [...track.clips, clip]);
  const hit = track.clips.find((c) => clipEnd(c) > clip.start + EPS && c.start < clip.start + len - EPS);
  const before = clip.start < hit.start || clip.start - hit.start < clipLength(hit) / 2;
  const start = before ? Math.min(clip.start, hit.start) : clipEnd(hit);
  let end = start + len;
  const rest = track.clips.map((c) => {
    if (c.start < start - EPS || (!before && c === hit)) return c;
    const n = c.start < end - EPS ? at(c, end) : c;
    end = Math.max(end, clipEnd(n));
    return n;
  });
  return withClips(track, [...rest, at(clip, start)]);
}

/** Puts a clip into a row that is kept end to end: the place is counted by the middles it has passed. */
function putInRow(track, clip, row) {
  const left = clip.start;
  const right = clipEnd(clip);
  const own = row.find((c) => c.id === clip.id);
  const others = track.clips;
  const index = others.filter((o) => {
    const old = row.find((c) => c.id === o.id) || o;
    const middle = old.start + clipLength(old) / 2;
    if (own && old.start > own.start) return right > middle;
    return left > middle;
  }).length;
  const next = [...others.slice(0, index), clip, ...others.slice(index)];
  return packed({ ...track, clips: next });
}

/** A visual or audio track with room, or a new one. Returns { doc, trackId }. */
function roomFor(doc, kind, start, len, { prefer, name, avoidMain = false } = {}) {
  const main = mainTrack(doc);
  const usable = (t) => t.kind === kind && !t.locked && !(avoidMain && t.id === main?.id) && free(t, start, len);
  const wanted = doc.tracks.find((t) => t.id === prefer);
  const track = (wanted && usable(wanted) && wanted) || doc.tracks.find(usable);
  if (track) return { doc, trackId: track.id };
  const added = newTrack(kind, name || (kind === 'audio' ? 'Sound' : 'Overlay'));
  return { doc: insertTrack(doc, added), trackId: added.id };
}

function insertTrack(doc, track, index) {
  const tracks = [...doc.tracks];
  if (index === undefined) {
    // New pictures go on top of the pictures, new sound below the sound.
    const last = tracks.map((t) => t.kind).lastIndexOf(track.kind);
    index = last < 0 ? (track.kind === 'visual' ? 0 : tracks.length) : last + 1;
  }
  tracks.splice(index, 0, track);
  return { ...doc, tracks };
}

// ── Tracks ─────────────────────────────────────────────────────

export const addTrack = (doc, kind) => insertTrack(doc, newTrack(kind, kind === 'audio' ? 'Sound' : 'Overlay'));
export const patchTrack = (doc, id, patch) => mapTrack(doc, id, (t) => ({ ...t, ...patch }));
export const removeTrack = (doc, id) => ({ ...doc, tracks: doc.tracks.filter((t) => t.id !== id) });
export function moveTrack(doc, id, by) {
  const i = doc.tracks.findIndex((t) => t.id === id);
  const j = i + by;
  if (i < 0 || !doc.tracks[j] || doc.tracks[j].kind !== doc.tracks[i].kind) return doc;
  const tracks = [...doc.tracks];
  [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
  return { ...doc, tracks };
}

/** Empty overlay and sound tracks add nothing: they go when their last clip does. */
export function dropEmptyTracks(doc, before) {
  const main = mainTrack(doc);
  const firstAudio = doc.tracks.find((t) => t.kind === 'audio');
  return {
    ...doc,
    tracks: doc.tracks.filter((t) => t.clips.length || t.id === main?.id || t.id === firstAudio?.id
      || !before.tracks.find((b) => b.id === t.id)?.clips.length),
  };
}

// ── Adding ─────────────────────────────────────────────────────

/**
 * Brings a file onto the timeline.
 *   t        where; by default pictures go to the end of the main track, sound to the playhead
 *   onTop    as a small picture over the others
 */
export function addMedia(doc, media, { t, playhead = 0, trackId, onTop = false } = {}) {
  const sound = media.kind === 'audio';
  const clip = newMediaClip(media);
  const start = frame(doc, Math.max(0, t ?? playhead));
  if (trackId) {
    const track = doc.tracks.find((x) => x.id === trackId);
    if (track && !track.locked && (track.kind === 'audio') === sound) {
      const row = track.clips;
      return {
        doc: mapTrack(doc, trackId, (x) => (doc.ui.magnet && isMain(doc, x) ? putInRow(x, { ...clip, start }, row) : putOn(x, { ...clip, start }))),
        ids: [clip.id],
      };
    }
  }
  if (sound || onTop) {
    const placed = { ...clip, start, ...(onTop ? { scale: 0.36, x: 0.28, y: 0.26 } : {}) };
    const room = roomFor(doc, sound ? 'audio' : 'visual', start, clipLength(clip), { avoidMain: onTop });
    return { doc: mapTrack(room.doc, room.trackId, (x) => putOn(x, placed)), ids: [clip.id] };
  }
  const main = mainTrack(doc);
  if (!main || main.locked) {
    const room = roomFor(doc, 'visual', start, clipLength(clip), { name: 'Video' });
    return { doc: mapTrack(room.doc, room.trackId, (x) => putOn(x, { ...clip, start })), ids: [clip.id] };
  }
  const end = main.clips.reduce((m, c) => Math.max(m, clipEnd(c)), 0);
  return { doc: mapTrack(doc, main.id, (x) => putOn(x, { ...clip, start: end })), ids: [clip.id] };
}

/**
 * A song is mostly longer than the film, and would go on over a black picture.
 * New music ends with the pictures and fades out; its edge can be pulled longer.
 */
export function endWithPictures(doc, mediaIds) {
  const want = new Set(mediaIds);
  const end = Math.max(0, ...doc.tracks.filter((t) => t.kind === 'visual').flatMap((t) => t.clips).filter((c) => c.type === 'media').map(clipEnd));
  const long = doc.tracks.filter((t) => t.kind === 'audio').flatMap((t) => t.clips).filter((c) => want.has(c.mediaId) && c.start < end - 1 && clipEnd(c) > end + 0.5);
  return patchClips(doc, long.map((c) => c.id), (c) => ({ out: round(c.in + (end - c.start) * c.speed, 6), fadeOut: Math.min(1.5, (end - c.start) / 4) }));
}

/** Puts a text, shape, sticker or caption on top, at `t`. */
export function addOverlay(doc, clip, { t = 0, prefer, name = 'Text' } = {}) {
  const start = frame(doc, Math.max(0, t));
  const room = roomFor(doc, 'visual', start, clipLength(clip), { prefer, name, avoidMain: true });
  return { doc: mapTrack(room.doc, room.trackId, (x) => putOn(x, { ...clip, start })), ids: [clip.id], trackId: room.trackId };
}

export function addSound(doc, clip, t) {
  const start = frame(doc, Math.max(0, t));
  const room = roomFor(doc, 'audio', start, clipLength(clip), {});
  return { doc: mapTrack(room.doc, room.trackId, (x) => putOn(x, { ...clip, start })), ids: [clip.id] };
}

// ── Moving ─────────────────────────────────────────────────────

/**
 * Moves clips by `dt` seconds and onto the track under the pointer.
 *   target   { trackId } or { newTrack: 'visual' | 'audio' } for the clip that is held
 *   heldId   the clip under the pointer
 */
export function moveClips(doc, ids, { dt, heldId, target }) {
  const want = new Set(ids);
  const held = findClip(doc, heldId);
  if (!held) return doc;
  let base = doc;
  let targetId = target?.trackId || held.track.id;
  if (target?.newTrack && target.newTrack === held.track.kind) {
    const added = newTrack(held.track.kind, held.track.kind === 'audio' ? 'Sound' : 'Overlay');
    base = insertTrack(doc, added, target.index);
    targetId = added.id;
  }
  const rows = (kind) => base.tracks.filter((t) => t.kind === kind);
  const same = rows(held.track.kind);
  const targetTrack = base.tracks.find((t) => t.id === targetId);
  const step = targetTrack && targetTrack.kind === held.track.kind && !targetTrack.locked
    ? same.findIndex((t) => t.id === targetId) - same.findIndex((t) => t.id === held.track.id) : 0;

  const earliest = Math.min(...base.tracks.flatMap((t) => t.clips).filter((c) => want.has(c.id)).map((c) => c.start));
  const by = Math.max(dt, -earliest);
  const moving = [];
  for (const track of base.tracks) {
    const list = rows(track.kind);
    const to = list[clamp(list.indexOf(track) + (track.kind === held.track.kind ? step : 0), 0, list.length - 1)];
    for (const c of track.clips) if (want.has(c.id)) moving.push({ clip: { ...c, start: frame(doc, c.start + by) }, to: to.locked ? track.id : to.id });
  }
  const main = mainTrack(base);
  return {
    ...base,
    tracks: base.tracks.map((track) => {
      const incoming = moving.filter((m) => m.to === track.id).map((m) => m.clip).sort(byStart);
      const stay = track.clips.filter((c) => !want.has(c.id));
      if (!incoming.length && stay.length === track.clips.length) return track;
      let next = { ...track, clips: stay };
      const row = base.ui.magnet && track.id === main?.id;
      for (const clip of incoming) next = row ? putInRow(next, clip, track.clips) : putOn(next, clip);
      return next;
    }),
  };
}

/** Moves clips by whole frames, without pushing anything aside. */
export function nudge(doc, ids, dt) {
  let out = doc;
  for (const id of ids) {
    const f = findClip(out, id);
    if (!f || f.track.locked) continue;
    const start = Math.max(0, f.clip.start + dt);
    if (free(f.track, start, clipLength(f.clip), new Set([id]))) out = patchClips(out, [id], { start });
  }
  return out;
}

// ── Cutting ────────────────────────────────────────────────────

const shiftKeys = (keys, by) => Object.fromEntries(Object.entries(keys || {}).map(([k, list]) => [k, list.map((p) => ({ ...p, t: round(p.t - by, 5) }))]));

/** The part of a clip from `from` to `to`, both counted from its start. */
export function part(clip, from, to) {
  const len = clipLength(clip);
  const out = { ...clip, start: clip.start + from };
  if (clip.freeze > 0) out.freeze = round(to - from, 6);
  else if (clip.reverse) { out.out = round(clip.out - from * clip.speed, 6); out.in = round(clip.out - to * clip.speed, 6); }
  else { out.in = round(clip.in + from * clip.speed, 6); out.out = round(clip.in + to * clip.speed, 6); }
  if (from > EPS) {
    out.fadeIn = 0;
    out.transition = NO_TRANSITION;
    out.userKeys = shiftKeys(clip.userKeys, from);
    if (clip.anim) out.anim = { ...clip.anim, in: null };
    if (clip.overlay?.typing) out.overlay = { ...clip.overlay, typing: { ...clip.overlay.typing, sec: clip.overlay.typing.sec || len, at: round((clip.overlay.typing.at || 0) - from, 5) } };
  }
  if (to < len - EPS) {
    out.fadeOut = 0;
    if (out.anim) out.anim = { ...out.anim, out: null };
  }
  return out;
}

/** Cuts in two at time `t`. Returns { doc, ids: the right-hand parts }. */
export function split(doc, t, ids) {
  const cut = frame(doc, t);
  const want = ids && new Set(ids);
  const made = [];
  const tracks = doc.tracks.map((track) => {
    if (track.locked) return track;
    const clips = track.clips.flatMap((c) => {
      if (want && !want.has(c.id)) return [c];
      const d = cut - c.start;
      if (d < MIN_CLIP / 2 || clipLength(c) - d < MIN_CLIP / 2) return [c];
      const right = { ...part(c, d, clipLength(c)), id: uid('c') };
      made.push(right.id);
      return [part(c, 0, d), right];
    });
    return clips.length === track.clips.length ? track : { ...track, clips };
  });
  return made.length ? { doc: { ...doc, tracks }, ids: made } : { doc, ids: [] };
}

/** What S cuts when nothing under the playhead is selected: the main clip there, otherwise everything there. */
export function under(doc, t) {
  const open = doc.tracks.filter((x) => !x.locked && !x.hidden);
  const main = mainTrack(doc);
  const inMain = open.includes(main) && main.clips.find((c) => covers(c, t));
  if (inMain) return [inMain.id];
  return open.flatMap((x) => x.clips.filter((c) => covers(c, t))).map((c) => c.id);
}

/**
 * Moves one edge of a clip to time `t`.
 *   length  how long the source file is (0 = no limit: pictures, text)
 *   final   false while dragging: the edge follows the pointer even over a neighbour
 */
export function trim(doc, id, edge, t, { length = 0, final = true } = {}) {
  const f = findClip(doc, id);
  if (!f || f.track.locked) return doc;
  const { clip, track } = f;
  const row = doc.ui.magnet && isMain(doc, track);
  const i = track.clips.indexOf(clip);
  const len = clipLength(clip);
  const speed = clip.speed || 1;
  const limited = length > 0 && !(clip.freeze > 0);
  // Source left over before the clip's first and after its last frame.
  const head = limited ? (clip.reverse ? length - clip.out : clip.in) / speed : Infinity;
  const tail = limited ? (clip.reverse ? clip.in : length - clip.out) / speed : Infinity;

  let from = 0;
  let to = len;
  if (edge === 'start') {
    const floor = row ? -Infinity : i > 0 ? clipEnd(track.clips[i - 1]) : 0;
    from = clamp(frame(doc, t) - clip.start, Math.max(-head, floor - clip.start), len - MIN_CLIP);
  } else {
    const ceil = row || i === track.clips.length - 1 ? Infinity : track.clips[i + 1].start;
    to = clamp(frame(doc, t) - clip.start, MIN_CLIP, Math.min(len + tail, ceil - clip.start));
  }
  if (near(from, 0, 1e-6) && near(to, len, 1e-6)) return doc;

  const next = { ...clip, start: clip.start + from };
  if (clip.freeze > 0) next.freeze = round(to - from, 6);
  else if (clip.reverse) { next.out = round(clip.out - from * speed, 6); next.in = round(clip.out - to * speed, 6); }
  else { next.in = round(clip.in + from * speed, 6); next.out = round(clip.in + to * speed, 6); }
  // A picture has no time of its own: count from zero again.
  if (!limited && !(clip.freeze > 0)) { next.out = round(next.out - next.in, 6); next.in = 0; }
  if (from) {
    next.userKeys = shiftKeys(clip.userKeys, from);
  }
  next.start = final ? Math.max(0, next.start) : next.start;
  const clips = track.clips.map((c) => (c.id === id ? next : c));
  const live = row && edge === 'end' ? packed({ ...track, clips }) : { ...track, clips };
  return mapTrack(doc, track.id, () => live);
}

/** Takes clips away. With `ripple` the rest of their track closes up. */
export function removeClips(doc, ids, { ripple = false } = {}) {
  const want = new Set(ids);
  return {
    ...doc,
    tracks: doc.tracks.map((track) => {
      if (track.locked || !track.clips.some((c) => want.has(c.id))) return track;
      let gone = 0;
      const clips = [];
      for (const c of track.clips) {
        if (want.has(c.id)) gone += clipLength(c);
        else clips.push(ripple && gone ? at(c, c.start - gone) : c);
      }
      return { ...track, clips };
    }),
  };
}

/** Closes every gap on a track, keeping the order. */
export const closeGaps = (doc, trackId) => mapTrack(doc, trackId, (track) => {
  if (!track.clips.length) return track;
  let end = track.clips[0].start;
  if (isMain(doc, track)) end = 0;
  return { ...track, clips: track.clips.map((c) => { const n = at(c, end); end = clipEnd(n); return n; }) };
});
export const hasGaps = (doc, track) => track.clips.some((c, i) => c.start - (i ? clipEnd(track.clips[i - 1]) : isMain(doc, track) ? 0 : c.start) > 0.01);

// ── Copies ─────────────────────────────────────────────────────

/** What goes on the clipboard: the clips with their track kind and their place relative to the first one. */
export function copyClips(doc, ids) {
  const want = new Set(ids);
  const items = [];
  doc.tracks.forEach((track) => {
    for (const c of track.clips) if (want.has(c.id)) items.push({ kind: track.kind, trackId: track.id, clip: c });
  });
  const first = Math.min(...items.map((i) => i.clip.start));
  return items.map((i) => ({ ...i, offset: i.clip.start - first }));
}

export function pasteClips(doc, items, t) {
  let out = doc;
  const ids = [];
  for (const { kind, trackId, clip, offset } of items) {
    const copy = { ...clip, id: uid('c'), start: frame(doc, t + offset) };
    const main = mainTrack(out);
    if (kind === 'visual' && trackId === main?.id && !main.locked && out.ui.magnet) {
      const row = main.clips;
      out = mapTrack(out, main.id, (x) => putInRow(x, copy, row));
    } else {
      const room = roomFor(out, kind, copy.start, clipLength(copy), { prefer: trackId, avoidMain: trackId !== main?.id });
      out = mapTrack(room.doc, room.trackId, (x) => putOn(x, copy));
    }
    ids.push(copy.id);
  }
  return { doc: out, ids };
}

/** Copies placed right after the last of the originals. */
export function duplicate(doc, ids) {
  const items = copyClips(doc, ids);
  if (!items.length) return { doc, ids: [] };
  const end = Math.max(...items.map((i) => clipEnd(i.clip)));
  return pasteClips(doc, items, end);
}

// ── Sound, speed, still ────────────────────────────────────────

/** Puts the sound of video clips on a sound track of its own. */
export function detachSound(doc, ids) {
  let out = doc;
  const made = [];
  for (const id of ids) {
    const f = findClip(out, id);
    if (!f || f.track.kind !== 'visual' || f.clip.type !== 'media') continue;
    const c = f.clip;
    const sound = {
      ...newMediaClip({ id: c.mediaId, kind: 'audio', durationSec: c.out }),
      start: c.start, in: c.in, out: c.out, speed: c.speed, reverse: c.reverse,
      volume: c.volume || 1, fadeIn: c.fadeIn, fadeOut: c.fadeOut, denoise: c.denoise, label: c.label,
    };
    const room = roomFor(out, 'audio', c.start, clipLength(c), {});
    out = mapTrack(room.doc, room.trackId, (x) => putOn(x, sound));
    out = patchClips(out, [id], { volume: 0, detached: true });
    made.push(sound.id);
  }
  return { doc: out, ids: made };
}

export function setSpeed(doc, ids, speed) {
  const want = clamp(speed, 0.25, 4);
  return patchClips(doc, ids, (c) => {
    if (c.freeze > 0 || c.type !== 'media') return {};
    const ratio = c.speed / want;
    const stretch = (keys) => Object.fromEntries(Object.entries(keys || {}).map(([k, list]) => [k, list.map((p) => ({ ...p, t: round(p.t * ratio, 5) }))]));
    return { speed: want, userKeys: stretch(c.userKeys) };
  });
}

/** Holds the frame at `t` for `sec` seconds, between the two halves of the clip. */
export function freezeFrame(doc, id, t, sec = 2) {
  const f = findClip(doc, id);
  if (!f || f.track.locked || f.clip.type !== 'media' || f.clip.freeze > 0) return { doc, ids: [] };
  const { clip, track } = f;
  const d = clamp(frame(doc, t) - clip.start, 0, clipLength(clip));
  const src = clip.reverse ? clip.out - d * clip.speed : clip.in + d * clip.speed;
  const still = {
    ...clip, id: uid('c'), start: clip.start + d, in: round(Math.max(0, src), 6), out: round(src + 0.04, 6), freeze: sec, reverse: false, speed: 1,
    volume: 0, fadeIn: 0, fadeOut: 0, transition: NO_TRANSITION, keys: {}, userKeys: {}, anim: null,
  };
  const pieces = [];
  if (d > MIN_CLIP / 2) pieces.push(part(clip, 0, d));
  pieces.push(still);
  if (clipLength(clip) - d > MIN_CLIP / 2) {
    const right = part(clip, d, clipLength(clip));
    pieces.push({ ...right, id: pieces.length > 1 ? uid('c') : clip.id, start: right.start + sec });
  }
  const clips = track.clips.flatMap((c) => (c === clip ? pieces : [c.start > clip.start ? { ...c } : c]));
  return { doc: mapTrack(doc, track.id, (x) => pushed({ ...x, clips })), ids: [still.id] };
}

// ── Markers ────────────────────────────────────────────────────

export function toggleMarker(doc, t, label = '') {
  const time = frame(doc, t);
  const there = doc.markers.find((m) => near(m.t, time, 0.5 / doc.fps));
  return {
    ...doc,
    markers: there ? doc.markers.filter((m) => m !== there) : [...doc.markers, { t: time, label }].sort((a, b) => a.t - b.t),
  };
}
