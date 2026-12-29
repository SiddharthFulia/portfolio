// One open project: the document, what is selected, undo and redo. Components
// read it with useEditor(selector); everything that moves with every frame
// (the playhead, meters) stays out of here, in the player.
import { allClips, clamp, findClip } from './doc';
import { dropEmptyTracks, removeClips, settle } from './ops';
import { bake } from './bake';

const HISTORY = 200;
const MERGE_MS = 900;

export function createStore(initial) {
  let state = {
    doc: null, title: '', rev: 0,
    media: {},            // id → Media, with `local` = object URL while this tab has the file
    uploads: {},          // id → progress of a running upload
    renders: [],
    limits: null,
    selection: [],        // clip ids
    tool: 'media',        // open panel on the left
    tab: null,            // open section on the right
    stage: 'move',        // 'move' | 'crop' | 'pick'
    zoom: 60,             // timeline pixels per second
    snapping: true,
    loop: false,
    range: null,          // { from, to } in seconds, for the export and for looping
    save: { state: 'saved' },
    playing: false,
    past: [], future: [],
    ...initial,
  };
  const listeners = new Set();
  const changes = new Set();       // called after the document changed for good
  let drag = null;                 // { label, from, selection } while something is being dragged
  let last = { key: null, at: 0 };

  const emit = () => { for (const fn of listeners) fn(); };
  const set = (patch) => {
    const next = typeof patch === 'function' ? patch(state) : patch;
    if (!next) return;
    state = { ...state, ...next };
    emit();
  };

  const alive = (doc, selection) => {
    const ids = new Set(allClips(doc).map((c) => c.id));
    const left = selection.filter((id) => ids.has(id));
    return left.length === selection.length ? selection : left;
  };

  const finish = (doc, before, held) => {
    const done = bake(dropEmptyTracks(settle(doc, before, held), before), before);
    return done;
  };

  const record = (before, selection, label) => ({ past: [...state.past.slice(-HISTORY + 1), { doc: before, selection, label }], future: [] });

  const changed = (label) => { for (const fn of changes) fn(state.doc, label); };

  const store = {
    get: () => state,
    set,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    onChange(fn) { changes.add(fn); return () => changes.delete(fn); },

    /**
     * One edit. `recipe` gets the document and returns a new one, or { doc, ids }
     * to select what it made.
     *   merge  edits with the same key in quick succession become one undo step (sliders, typing)
     *   held   clips that were placed on purpose, see settle()
     */
    edit(label, recipe, { merge = null, held, select } = {}) {
      if (drag) store.commit();
      const before = state.doc;
      const result = recipe(before);
      const out = result?.tracks ? { doc: result } : result;
      if (!out || !out.doc || out.doc === before) return false;
      const doc = finish(out.doc, before, held || out.ids);
      const now = Date.now();
      const joined = merge && last.key === merge && now - last.at < MERGE_MS && state.past.length;
      last = { key: merge, at: now };
      const selection = alive(doc, select || (out.ids?.length ? out.ids : state.selection));
      set({ doc, selection, ...(joined ? { future: [] } : record(before, state.selection, label)) });
      changed(label);
      return true;
    },

    // A drag: preview() as often as you like, one undo step at the end.
    begin(label) { drag = { label, from: state.doc, selection: state.selection }; last.key = null; },
    dragging: () => !!drag,
    preview(recipe, { settled = false, held } = {}) {
      if (!drag) return;
      const result = recipe(drag.from);
      const doc = result?.tracks ? result : result?.doc;
      if (!doc) return;
      set({ doc: settled ? bake(settle(doc, drag.from, held), drag.from) : bake(doc, drag.from) });
    },
    commit({ held } = {}) {
      if (!drag) return false;
      const { from, label, selection } = drag;
      drag = null;
      if (state.doc === from) return false;
      const doc = finish(state.doc, from, held);
      set({ doc, selection: alive(doc, state.selection), ...record(from, selection, label) });
      changed(label);
      return true;
    },
    cancel() {
      if (!drag) return;
      const { from } = drag;
      drag = null;
      set({ doc: from });
    },
    dragSource: () => drag?.from || state.doc,

    undo() { travel('past', 'future'); },
    redo() { travel('future', 'past'); },

    select(ids, { add = false, toggle = false } = {}) {
      const list = Array.isArray(ids) ? ids : [ids];
      let selection = list;
      if (toggle) selection = state.selection.includes(list[0]) ? state.selection.filter((x) => !list.includes(x)) : [...state.selection, ...list];
      else if (add) selection = [...new Set([...state.selection, ...list])];
      if (selection.length === state.selection.length && selection.every((x, i) => x === state.selection[i])) return;
      set({ selection, stage: 'move' });
    },

    /** Replaces the document without an undo step: opening, or taking over another tab's version. */
    load(patch) {
      drag = null;
      last.key = null;
      set({ past: [], future: [], selection: [], range: null, ...patch });
    },

    putMedia(news) {
      const old = state.media[news.id];
      // Until the server has looked at a file it knows less about it than this page.
      const media = Object.fromEntries(Object.entries(news).filter(([k, v]) => v || !old?.[k] || !['kind', 'durationSec', 'width', 'height'].includes(k)));
      // "No sound" is only true once the file has been looked at.
      if (media.status !== 'ready' && !media.hasAudio && media.kind !== 'image') media.hasAudio = undefined;
      set({ media: { ...state.media, [media.id]: { ...old, ...media, local: media.local ?? old?.local, localPeaks: media.localPeaks ?? old?.localPeaks, localStrip: media.localStrip ?? old?.localStrip } } });
    },
    dropMedia(id) {
      const { [id]: gone, ...media } = state.media;
      const { [id]: _, ...uploads } = state.uploads;
      set({ media, uploads });
      return gone;
    },
    /** The server deleted this file: undo must not bring back clips that have no picture any more. */
    forgetMedia(id) {
      store.dropMedia(id);
      const without = (doc) => {
        const list = allClips(doc).filter((c) => c.mediaId === id).map((c) => c.id);
        if (!list.length && !doc.bin.includes(id)) return doc;
        return { ...finish(removeClips(doc, list), doc), bin: doc.bin.filter((x) => x !== id) };
      };
      const clean = (steps) => steps.map((s) => { const doc = without(s.doc); return doc === s.doc ? s : { ...s, doc }; });
      const past = clean(state.past);
      // The step that took the file out changes nothing now.
      if (past.length && JSON.stringify(past[past.length - 1].doc) === JSON.stringify(state.doc)) past.pop();
      set({ past, future: clean(state.future) });
    },
    putUpload(id, patch) {
      set({ uploads: { ...state.uploads, [id]: { ...state.uploads[id], ...patch } } });
    },
    dropUpload(id) { if (state.uploads[id]) { const { [id]: _, ...uploads } = state.uploads; set({ uploads }); } },
    setZoom(zoom) { set({ zoom: clamp(zoom, 2, 600) }); },
  };

  function travel(fromKey, toKey) {
    if (drag) store.cancel();
    const from = state[fromKey];
    if (!from.length) return;
    const step = from[from.length - 1];
    last.key = null;
    set({
      doc: step.doc,
      selection: alive(step.doc, step.selection),
      [fromKey]: from.slice(0, -1),
      [toKey]: [...state[toKey], { doc: state.doc, selection: state.selection, label: step.label }],
    });
    changed(step.label);
  }

  return store;
}

/** The selected clips with their tracks, in timeline order. */
export function selected(state) {
  return state.selection.map((id) => findClip(state.doc, id)).filter(Boolean).sort((a, b) => a.clip.start - b.clip.start);
}
