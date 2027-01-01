// From the project to a finished file: wait for the uploads, send the drawings,
// save, then follow the export on the server. The page may be closed after that.
import * as api from '../../api/editor';
import { usedMedia, allClips } from './doc';
import { overlayKeys, overlayPng } from './overlays';
import { uploads } from './uploads';

export const RUNNING = new Set(['queued', 'running']);

export function createExporter({ store, id, saver, clean: askClean, drawings = [] }) {
  const sent = new Set(drawings.map((d) => d.key));        // drawings the server has
  let timer = null;
  let stopped = false;
  let job = 0;                   // cancels the preparation when it changes

  const put = (render) => store.set((s) => ({ renders: s.renders.some((r) => r.id === render.id) ? s.renders.map((r) => (r.id === render.id ? { ...r, ...render } : r)) : [render, ...s.renders] }));
  // Only when something changed: those who wait listen to the store themselves.
  const step = (prepare) => { if (JSON.stringify(prepare) !== JSON.stringify(store.get().prepare)) store.set({ prepare }); };

  async function sendDrawings(mine) {
    const keys = [...overlayKeys(store.get().doc)].filter((k) => !sent.has(k));
    let done = 0;
    step({ step: 'drawings', done, of: keys.length });
    const next = async () => {
      while (keys.length && mine === job) {
        const key = keys.pop();
        const blob = await overlayPng(key);
        if (!blob) throw new Error("A text couldn't be drawn. Open it, change a letter and try again.");
        for (let i = 0; ; i += 1) {
          try { await api.putOverlay(id, key, blob); break; } catch (err) { if (i === 3 || (err.code !== 'NETWORK' && err.status < 500)) throw err; await new Promise((r) => { setTimeout(r, 800 * (i + 1)); }); }
        }
        sent.add(key);
        done += 1;
        if (mine === job) step({ step: 'drawings', done, of: done + keys.length });
      }
    };
    await Promise.all(Array.from({ length: 4 }, next));
  }

  /** Resolves when every file used on the timeline has arrived and is prepared. */
  function waitForFiles(mine) {
    return new Promise((resolve, reject) => {
      let over = false; let due = null;
      const later = () => { due ||= setTimeout(() => { due = null; look(); }, 60); };
      const end = (settle, value) => { over = true; clearTimeout(due); off(); off2(); settle(value); };
      const look = () => {
        if (over) return;
        if (mine !== job) { end(resolve); return; }
        const { doc, media } = store.get();
        const ids = new Set(allClips(doc).map((c) => c.mediaId).filter(Boolean));
        const open = [...ids].map((x) => media[x]).filter((m) => m && m.status !== 'ready');
        const bad = open.find((m) => m.status === 'failed');
        const alone = open.find((m) => m.status === 'uploading' && !uploads.busy(new Set([m.id])).length);
        if (bad) { end(reject, new Error(`"${bad.name}" couldn't be read. Take it off the timeline to export.`)); return; }
        if (alone) { end(reject, new Error(`"${alone.name}" isn't uploaded completely. Pick the file again in Media to finish it.`)); return; }
        const clean = allClips(doc).filter((c) => c.denoise && media[c.mediaId]?.cleanStatus && ['queued', 'none'].includes(media[c.mediaId].cleanStatus));
        // A clip can come from another project with this switched on: then nobody has asked for it here.
        for (const c of clean) if (media[c.mediaId].cleanStatus === 'none') askClean?.(c.mediaId);
        if (!open.length && !clean.length) { end(resolve); return; }
        const running = uploads.all().filter((u) => ids.has(u.id));
        step({ step: open.length ? 'uploads' : 'clean', files: open.length, sent: running.reduce((n, u) => n + u.sent, 0), bytes: running.reduce((n, u) => n + u.bytes, 0) });
      };
      // An upload somebody paused would keep the export waiting.
      for (const u of uploads.all()) if (u.state === 'paused' && allClips(store.get().doc).some((c) => c.mediaId === u.id)) uploads.resume(u.id);
      const off = store.subscribe(later);
      const off2 = uploads.subscribe(later);
      look();
    });
  }

  async function poll() {
    timer = null;
    const open = store.get().renders.filter((r) => RUNNING.has(r.status));
    if (!open.length || stopped) return;
    let failed = false;
    for (const r of open) {
      try {
        const next = await api.getRender(r.id);
        put(next);
        if (next.status === 'done') store.set({ fresh: next.id });
      } catch (err) { if (err.status === 404) store.set((s) => ({ renders: s.renders.filter((x) => x.id !== r.id) })); else failed = true; }
    }
    if (!stopped) timer = setTimeout(poll, failed ? 4000 : document.hidden ? 5000 : 900);
  }
  const follow = () => { if (!timer && !stopped) timer = setTimeout(poll, 500); };

  return {
    follow,
    async start(settings) {
      job += 1;
      const mine = job;
      try {
        store.set({ exportError: null });
        step({ step: 'uploads', files: 0 });
        await waitForFiles(mine);
        if (mine !== job) return null;
        await sendDrawings(mine);
        if (mine !== job) return null;
        step({ step: 'saving' });
        await saver.flush();
        if (mine !== job) return null;
        let render;
        try { render = await api.startRender(id, settings, store.get().rev); } catch (err) {
          if (err.code !== 'OVERLAY_MISSING') throw err;
          sent.clear();                       // the server tidied up: send them again
          await sendDrawings(mine);
          render = await api.startRender(id, settings, store.get().rev);
        }
        put(render);
        store.set((s) => ({ prepare: null, limits: s.limits && { ...s.limits, rendersLeft: Math.max(0, (s.limits.rendersLeft ?? 1) - 1) } }));
        follow();
        return render;
      } catch (err) {
        if (mine === job) store.set({ prepare: null, exportError: err.message });
        return null;
      }
    },
    cancelPreparing() { job += 1; store.set({ prepare: null }); },
    async stop(renderId) { put(await api.stopRender(renderId)); },
    async remove(renderId) { await api.deleteRender(renderId); store.set((s) => ({ renders: s.renders.filter((r) => r.id !== renderId) })); },
    end() { stopped = true; job += 1; clearTimeout(timer); },
    used: () => usedMedia(store.get().doc),
  };
}
