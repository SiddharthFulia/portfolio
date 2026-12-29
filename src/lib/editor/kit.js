// Everything one open project needs, tied together: the store, the player,
// saving, uploads, exports, and the actions behind buttons and keys.
import * as api from '../../api/editor';
import { notice } from '../notice';
import {
  SHAPES, allClips, clamp, clipEnd, clipLength, docLength, findClip, isWords, mainTrack, near, newOverlayClip, round, usedMedia, normaliseDoc,
} from './doc';
import { frameAt, valueAt } from './spec';
import * as ops from './ops';
import { bake } from './bake';
import { createStore, selected } from './store';
import { createSaver } from './saver';
import { createExporter } from './exporter';
import { Player } from './player';
import { uploads } from './uploads';
import { localPeaks, localStrip } from './probe';
import { giveStrip, stripOf } from './strips';
import { givePeaks } from './sound';
import { onFonts } from './overlays';
import { parseSubtitles, toSrt } from './srt';
import { captionClip } from './presets';

export const KEYED = ['x', 'y', 'scale', 'rotation', 'opacity', 'volume'];
const CLIPBOARD = 'sid-edit-clipboard';

const byId = (list) => Object.fromEntries(list.map((m) => [m.id, m]));

export function createKit(project, { limits, draft, notes }) {
  const id = project.id;
  const doc = bake(draft?.doc || project.doc);
  const store = createStore({
    id, doc, title: draft?.title || project.title, rev: draft?.ask ? draft.rev : project.rev, limits,
    media: byId(project.media.map((m) => ({ ...m, local: uploads.localUrl(m.id) }))),
    renders: project.renders,
    uploads: byId(uploads.all()),
  });
  const player = new Player(store);
  const saver = createSaver({
    store, id, unsaved: !!draft,
    onNewer: (p) => takeOver(p),
    onConflict: (p) => store.set({ conflict: p || { missing: true } }),
  });
  const exporter = createExporter({ store, id, saver, drawings: project.overlays, clean: (m) => clean(m) });
  const offs = [];
  let gone = false;

  function takeOver(p) {
    store.load({ doc: bake(normaliseDoc(p.doc)), title: p.title, rev: p.rev, media: { ...store.get().media, ...byId(p.media.map((m) => ({ ...m, local: uploads.localUrl(m.id) }))) }, conflict: null });
  }

  // ── Files ────────────────────────────────────────────────────

  const drawing = [];            // files waiting for thumbnails and loudness
  let busyDrawing = false;
  async function look(media) {
    drawing.push(media);
    if (busyDrawing) return;
    busyDrawing = true;
    while (drawing.length && !gone) {
      const m = drawing.shift();
      if (!m.local) continue;
      if (m.kind === 'video' && m.width) giveStrip(m.id, await localStrip(m.local, m));
      if (m.kind !== 'image') { const p = await localPeaks(uploads.localFile(m.id)); if (p) givePeaks(m.id, p); }
    }
    busyDrawing = false;
  }

  offs.push(uploads.subscribe(({ type, item, media }) => {
    if (!store.get().media[item.id] && type !== 'media') return;
    if (type === 'media') {
      const old = store.get().media[media.id];
      if (!old) return;
      store.putMedia(media);
      if (media.status === 'ready') { store.dropUpload(media.id); if (item.state === 'ready') askLimits(); if (allClips(store.get().doc).some((c) => c.mediaId === media.id && c.denoise)) clean(media.id); }
      if (media.status === 'failed') { store.dropUpload(media.id); notice.error(`"${media.name}": ${media.error || "this file couldn't be read."}`); }
      return;
    }
    const before = store.get().uploads[item.id]?.state;
    store.putUpload(item.id, item);
    if (item.state !== before && (item.state === 'failed' || item.state === 'lost')) notice.error(`"${item.name}" stopped uploading. ${item.error || ''}`.trim());
  }));

  const askLimits = () => api.getLimits().then((l) => { uploads.setLimits(l); store.set({ limits: l }); }).catch(() => {});

  // Files the timeline uses and the project's answer doesn't have: added right before the
  // page was closed, or deleted since then. A deleted one stays visible, so its clips can be removed.
  const missing = [...new Set([...doc.bin, ...allClips(doc).map((c) => c.mediaId)])].filter((m) => m && !store.get().media[m]);
  for (const m of missing) {
    api.getMedia(m).then((x) => { store.putMedia(x); look(x); }).catch((err) => {
      if (err.status === 404) store.putMedia({ id: m, name: 'Deleted file', kind: 'video', status: 'failed', error: 'This file was deleted. Remove it, or its clips stay empty.', bytes: 0 });
    });
  }

  // Media links run out after some hours: ask for fresh ones when a file stops loading.
  const asked = new Map();
  player.onMediaError = async (mediaId, url) => {
    if (url.startsWith('blob:') || Date.now() - (asked.get(mediaId) || 0) < 20_000) return;
    asked.set(mediaId, Date.now());
    try { store.putMedia(await api.getMedia(mediaId)); player.forgetPicture(mediaId); } catch { /* stays as it is */ }
  };

  const cleaning = new Set();
  async function clean(mediaId) {
    if (cleaning.has(mediaId)) return;
    cleaning.add(mediaId);
    try { await cleaned(mediaId); } finally { cleaning.delete(mediaId); }
  }
  async function cleaned(mediaId) {
    const m = store.get().media[mediaId];
    if (!m || m.status !== 'ready' || m.urls?.clean) return;
    try {
      let next = m.cleanStatus === 'queued' ? m : await api.cleanMedia(mediaId);
      store.putMedia(next);
      while (!gone && next.cleanStatus === 'queued') { await new Promise((r) => { setTimeout(r, 1500); }); next = await api.getMedia(mediaId); store.putMedia(next); }
      if (next.cleanStatus === 'failed') notice.error(`The noise in "${next.name}" couldn't be reduced.`);
    } catch (err) { if (err.status !== 404) notice.error(err.message); }
  }

  const edit = store.edit;
  const at = () => player.time;
  const get = store.get;
  const ids = () => get().selection;
  const lengthOf = (clip) => (clip.type === 'media' ? { length: get().media[clip.mediaId]?.kind === 'image' ? 0 : get().media[clip.mediaId]?.durationSec || 0 } : { length: 0 });

  const actions = {
    // ── Bringing files in ──────────────────────────────────────
    async addFiles(files, { t, trackId, place } = {}) {
      const list = [...files];
      const added = [];
      let start = t;
      for (const file of list) {
        try {
          const media = await uploads.add(file);
          if (gone) return added;
          const { doc: d } = get();
          const first = !docLength(d) && !d.bin.length;
          const known = !!get().media[media.id];
          store.putMedia(media);
          const wanted = place || first || (added.length && added[0].placed);
          if (first && media.width && !d.ui.shaped) actions.shapeFor(media);
          const playable = media.durationSec > 0 || media.kind === 'image';
          if (!known || !d.bin.includes(media.id)) edit('Add a file', (x) => ({ ...x, bin: [...new Set([...x.bin, media.id])] }));
          if (wanted && playable && !(known && !place)) {
            edit('Add to the timeline', (x) => ops.addMedia(x, media, { t: start, trackId, playhead: at() }), { merge: 'add-files' });
            if (start !== undefined) start += media.kind === 'image' ? 4 : media.durationSec;
          } else if (wanted && !playable) notice.info(`"${media.name}" can't be played by this browser. It's ready to use once it has been uploaded and converted.`);
          added.push({ media, placed: wanted, first });
          look(media);
        } catch (err) { notice.error(err.message); }
      }
      const songs = added.filter((a) => a.placed && a.media.kind === 'audio').map((a) => a.media.id);
      if (songs.length) edit('Add to the timeline', (d) => ops.endWithPictures(d, songs), { merge: 'add-files' });
      askLimits();
      if (added.some((a) => a.first)) { store.select([]); player.seek(0); requestAnimationFrame(() => kit.ui?.fit()); }
      return added;
    },
    /** The project takes the shape of its first picture, until somebody picks one. */
    shapeFor(media) {
      const ratio = media.width / media.height;
      const best = SHAPES.reduce((a, b) => (Math.abs(Math.log(b.width / b.height / ratio)) < Math.abs(Math.log(a.width / a.height / ratio)) ? b : a));
      edit('Shape', (d) => (d.width === best.width && d.height === best.height ? d : { ...d, width: best.width, height: best.height }), { merge: 'add-files' });
    },
    place(media, opts) {
      edit('Add to the timeline', (d) => {
        const r = ops.addMedia(d, media, { playhead: at(), ...opts });
        return media.kind === 'audio' && !allClips(d).some((c) => c.mediaId === media.id) ? { ...r, doc: ops.endWithPictures(r.doc, [media.id]) } : r;
      });
    },
    async removeMedia(media) {
      const used = allClips(get().doc).some((c) => c.mediaId === media.id);
      edit('Remove a file', (d) => ({
        ...ops.removeClips(d, allClips(d).filter((c) => c.mediaId === media.id).map((c) => c.id)),
        bin: d.bin.filter((x) => x !== media.id),
      }));
      if (uploads.busy(new Set([media.id])).length) {
        try { await uploads.cancel(media.id); store.forgetMedia(media.id); } catch (err) { notice.error(err.message); }
      } else {
        try { await saver.flush(); await api.deleteMedia(media.id); store.forgetMedia(media.id); } catch (err) { if (err.status === 404) store.forgetMedia(media.id); else if (err.code !== 'IN_USE') notice.error(err.message); }
      }
      askLimits();
      return used;
    },
    clean,

    // ── Clips ──────────────────────────────────────────────────
    split(all) {
      const t = at();
      const open = selected(get()).filter(({ clip, track }) => !track.locked && t > clip.start && t < clipEnd(clip)).map(({ clip }) => clip.id);
      edit('Split', (d) => ops.split(d, t, all ? null : open.length ? open : ops.under(d, t)));
    },
    remove(ripple = false) { if (ids().length) edit('Delete', (d) => ops.removeClips(d, ids(), { ripple }), { select: [] }); },
    copy() {
      if (!ids().length) return false;
      const items = ops.copyClips(get().doc, ids());
      try { localStorage.setItem(CLIPBOARD, JSON.stringify({ from: id, items })); } catch { /* only in this tab */ }
      actions.held = { from: id, items };
      return true;
    },
    cut() { if (actions.copy()) actions.remove(); },
    paste() {
      let clip = actions.held;
      try { clip = JSON.parse(localStorage.getItem(CLIPBOARD)) || clip; } catch { /* use what this tab has */ }
      if (!clip?.items?.length) return;
      // Files of another project: this browser owns them too, so they can be used here.
      const { media } = get();
      const missing = [...new Set(clip.items.map((i) => i.clip.mediaId).filter((m) => m && !media[m]))];
      Promise.all(missing.map((m) => api.getMedia(m).then((x) => store.putMedia(x)).catch(() => {}))).then(() => {
        const items = clip.items.filter((i) => !i.clip.mediaId || get().media[i.clip.mediaId]);
        if (items.length) edit('Paste', (d) => { const r = ops.pasteClips(d, items, at()); return { ...r, doc: { ...r.doc, bin: [...new Set([...r.doc.bin, ...missing.filter((m) => get().media[m])])] } }; });
        if (items.length < clip.items.length) notice.warning('Some of the copied clips belong to files that no longer exist.');
      });
    },
    duplicate() { if (ids().length) edit('Duplicate', (d) => ops.duplicate(d, ids())); },
    selectAll() { store.select(get().doc.tracks.filter((t) => !t.locked).flatMap((t) => t.clips.map((c) => c.id))); },
    trimTo(edge) {
      const t = at();
      const list = selected(get()).filter(({ clip }) => t > clip.start && t < clipEnd(clip));
      const target = list.length ? list.map(({ clip }) => clip.id) : ops.under(get().doc, t);
      edit('Trim', (d) => target.reduce((x, cid) => { const f = findClip(x, cid); return ops.trim(x, cid, edge, t, lengthOf(f.clip)); }, d));
      const first = target[0] && findClip(get().doc, target[0]);
      if (edge === 'start' && first) player.seek(first.clip.start);
    },
    nudge(frames) { if (ids().length) edit('Move', (d) => ops.nudge(d, ids(), frames / d.fps), { merge: 'nudge', held: ids() }); },
    lift(by) {
      const [first] = selected(get());
      if (!first) return;
      const { doc: d } = get();
      const row = d.tracks.filter((t) => t.kind === first.track.kind);
      const i = row.indexOf(first.track) + by;
      const target = row[i] ? { trackId: row[i].id } : by > 0 && first.track.kind === 'visual' ? { newTrack: 'visual' } : by > 0 ? { newTrack: 'audio' } : null;
      if (target) edit('Move to another track', (x) => ops.moveClips(x, ids(), { dt: 0, heldId: first.clip.id, target }), { held: ids() });
    },
    patch(label, patch, opts = {}) { edit(label, (d) => ops.patchClips(d, opts.ids || ids(), patch), opts); },
    speed(v) { edit('Speed', (d) => ops.setSpeed(d, ids(), v), { merge: 'speed' }); },
    reverse() { edit('Reverse', (d) => ops.patchClips(d, ids(), (c) => (c.type === 'media' ? { reverse: !c.reverse } : {}))); },
    freeze(sec = 2) {
      const t = at();
      const hit = selected(get()).find(({ clip }) => clip.type === 'media' && t >= clip.start && t <= clipEnd(clip))?.clip.id
        || ops.under(get().doc, t).find((x) => findClip(get().doc, x)?.clip.type === 'media');
      if (hit) edit('Freeze frame', (d) => ops.freezeFrame(d, hit, t, sec));
    },
    detach() { edit('Detach sound', (d) => ops.detachSound(d, ids())); },
    closeGaps(trackId) {
      edit('Close gaps', (d) => {
        const list = trackId ? [trackId] : selected(get()).length ? [...new Set(selected(get()).map((s) => s.track.id))] : d.tracks.map((t) => t.id);
        return list.reduce((x, t) => ops.closeGaps(x, t), d);
      });
    },
    transition(clipId, type, duration = 0.6) {
      edit('Transition', (d) => ops.patchClips(d, [clipId], (c, track) => {
        const before = track.clips[track.clips.indexOf(c) - 1];
        const most = Math.min(3, clipLength(c), before ? clipLength(before) : clipLength(c));
        return { transition: type === 'none' ? { type: 'none', duration: 0 } : { type, duration: round(clamp(duration, 0.1, most), 3) } };
      }), { merge: `transition-${clipId}`, select: get().selection });
    },
    transitionEverywhere(type, duration) {
      edit('Transitions on every cut', (d) => ({
        ...d,
        tracks: d.tracks.map((t) => (t.kind !== 'visual' || t.locked ? t : {
          ...t,
          clips: t.clips.map((c, i) => {
            const b = t.clips[i - 1];
            if (!b || !near(clipEnd(b), c.start, 0.6 / d.fps)) return c;
            return { ...c, transition: type === 'none' ? { type: 'none', duration: 0 } : { type, duration: round(clamp(duration, 0.1, Math.min(3, clipLength(b), clipLength(c))), 3) } };
          }),
        })),
      }));
    },

    // ── Values that can move over time ─────────────────────────
    localTime: (clip) => clamp(at() - clip.start, 0, clipLength(clip)),
    valueOf: (clip, prop, t = clamp(at() - clip.start, 0, clipLength(clip))) => valueAt({ [prop]: clip[prop], keys: clip.userKeys }, prop, t),
    setValue(prop, value, { targets = ids(), label = 'Change', merge = prop } = {}) {
      edit(label, (d) => ops.patchClips(d, targets, (c) => actions.valuePatch(c, { [prop]: value })), { merge });
    },
    /** The change that gives a clip these values now: a keyframe where the property already moves, otherwise the fixed value. */
    valuePatch(c, values) {
      const t = clamp(at() - c.start, 0, clipLength(c));
      const out = {};
      let keys = c.userKeys;
      for (const [prop, v] of Object.entries(values)) {
        if (keys?.[prop]?.length) keys = { ...keys, [prop]: putKey(keys[prop], t, v, get().doc.fps) };
        else out[prop] = v;
      }
      if (keys !== c.userKeys) out.userKeys = keys;
      return out;
    },
    toggleKey(clip, props) {
      const t = actions.localTime(clip);
      const { fps } = get().doc;
      const here = props.some((p) => clip.userKeys?.[p]?.some((k) => near(k.t, t, 0.5 / fps)));
      edit(here ? 'Remove a keyframe' : 'Set a keyframe', (d) => ops.patchClips(d, [clip.id], (c) => {
        const userKeys = { ...c.userKeys };
        const out = {};
        for (const p of props) {
          const v = valueAt({ [p]: c[p], keys: c.userKeys }, p, t);
          if (here) {
            userKeys[p] = (userKeys[p] || []).filter((k) => !near(k.t, t, 0.5 / fps));
            if (!userKeys[p].length) { delete userKeys[p]; out[p] = v; }
          } else userKeys[p] = putKey(userKeys[p] || [], t, round(v, 5), fps);
        }
        return { ...out, userKeys };
      }));
    },
    clearKeys(clip, props = KEYED) {
      edit('Remove keyframes', (d) => ops.patchClips(d, [clip.id], (c) => {
        const out = { userKeys: { ...c.userKeys } };
        for (const p of props) if (c.userKeys?.[p]?.length) { out[p] = valueAt({ keys: c.userKeys }, p, actions.localTime(c)); delete out.userKeys[p]; }
        return out;
      }));
    },
    easeKeys(clip, t, ease) {
      edit('Keyframe', (d) => ops.patchClips(d, [clip.id], (c) => ({ userKeys: Object.fromEntries(Object.entries(c.userKeys).map(([p, list]) => [p, list.map((k) => (near(k.t, t, 0.5 / d.fps) ? { ...k, ease } : k))])) })));
    },

    // ── Text, captions, markers ────────────────────────────────
    addOverlay(overlay, patch = {}, opts = {}) {
      edit(opts.label || 'Add', (d) => ops.addOverlay(d, newOverlayClip(overlay, patch), { t: at(), name: opts.name, ...opts }));
      return get().selection[0];
    },
    addGroup(clips, label = 'Add') {
      const t = at();
      edit(label, (d) => {
        let out = d; const made = [];
        for (const c of clips) { const r = ops.addOverlay(out, newOverlayClip(c.overlay, c.patch), { t: t + (c.at || 0), name: 'Text' }); out = r.doc; made.push(...r.ids); }
        return { doc: out, ids: made };
      });
    },
    patchOverlay(patch, { label = 'Text', merge = 'overlay', targets = ids() } = {}) {
      edit(label, (d) => ops.patchClips(d, targets, (c) => (c.overlay ? { overlay: { ...c.overlay, ...(typeof patch === 'function' ? patch(c.overlay) : patch) } } : {})), { merge });
    },
    captions: () => allClips(get().doc).filter((c) => c.overlay?.kind === 'caption').sort((a, b) => a.start - b.start),
    addCaptions(lines, label = 'Add captions') {
      const style = actions.captions()[0]?.overlay;
      edit(label, (d) => {
        let out = d; const made = []; let prefer = out.tracks.find((t) => t.clips.some((c) => c.overlay?.kind === 'caption'))?.id;
        for (const l of lines) {
          const r = ops.addOverlay(out, captionClip(l.text, d, style, { out: Math.max(0.2, l.to - l.from) }), { t: l.from, prefer, name: 'Captions' });
          out = r.doc; prefer = r.trackId; made.push(...r.ids);
        }
        return { doc: out, ids: made.slice(0, 1) };
      });
    },
    importSrt(text) {
      const lines = parseSubtitles(text);
      if (!lines.length) { notice.error('No subtitles found in that file.'); return 0; }
      actions.addCaptions(lines.slice(0, 400), 'Import subtitles');
      if (lines.length > 400) notice.warning(`The first 400 of ${lines.length} lines were added.`);
      return lines.length;
    },
    exportSrt: () => toSrt(actions.captions().map((c) => ({ from: c.start, to: clipEnd(c), text: c.overlay.text }))),
    marker() { edit('Marker', (d) => ops.toggleMarker(d, at())); },
    nextStop(dir) {
      const { doc: d } = get();
      const t = at();
      const stops = [...new Set([0, docLength(d), ...d.markers.map((m) => m.t), ...allClips(d).flatMap((c) => [c.start, clipEnd(c)])])].sort((a, b) => a - b);
      const gap = 0.6 / d.fps;
      const next = dir > 0 ? stops.find((s) => s > t + gap) : stops.reverse().find((s) => s < t - gap);
      if (next !== undefined) player.seek(next);
    },
    setRange(edge) {
      const t = at();
      const r = get().range || { from: 0, to: player.length };
      const next = edge === 'from' ? { from: t, to: r.to > t ? r.to : player.length } : { from: r.from < t ? r.from : 0, to: t };
      store.set({ range: next.to - next.from > 0.05 ? next : null });
    },

    // ── Project ────────────────────────────────────────────────
    rename(title) { const t = title.trim().slice(0, 120); if (t && t !== get().title) { store.set({ title: t }); saver.touch(); } },
    setShape(shape) {
      edit('Shape', (d) => ({ ...d, width: shape.width, height: shape.height, ui: { ...d.ui, shaped: true } }));
    },
    patchDoc(label, patch, merge) { edit(label, (d) => ({ ...d, ...(typeof patch === 'function' ? patch(d) : patch) }), { merge }); },
    magnet() { edit('Keep clips together', (d) => ({ ...d, ui: { ...d.ui, magnet: !d.ui.magnet } })); },
    patchTrack(trackId, patch, merge) { edit('Track', (d) => ops.patchTrack(d, trackId, patch), { merge }); },
  };

  // ── First look at an opened project ──────────────────────────
  for (const m of Object.values(store.get().media)) {
    uploads.watch(m);
    if (m.local && m.status !== 'ready') look(m);
  }
  if (store.get().renders.some((r) => r.status === 'queued' || r.status === 'running')) exporter.follow();
  // Typefaces arrive later than the text: measure again and keep the result.
  offs.push(onFonts(() => {
    if (store.dragging()) return;
    const next = bake(get().doc);
    if (next !== get().doc) { store.set({ doc: next }); saver.touch(); }
  }));
  if (draft?.ask) saver.ask(project); else if (draft) saver.touch(); else if (notes !== false) saver.settled();

  const kit = {
    id, store, player, saver, exporter, uploads, actions, edit,
    takeOver,
    strip: stripOf,
    frame: () => frameAt(player.time, get().doc.fps),
    destroy() {
      gone = true;
      offs.forEach((f) => f());
      exporter.end();
      saver.stop();
      player.destroy();
    },
    used: () => usedMedia(get().doc),
    main: () => mainTrack(get().doc),
    isWords,
  };
  return kit;
}

export function putKey(list, t, v, fps) {
  const old = list.find((k) => near(k.t, t, 0.5 / fps));
  return [...list.filter((k) => k !== old), { t: round(t, 5), v, ease: old?.ease || 'inout' }].sort((a, b) => a.t - b.t);
}
