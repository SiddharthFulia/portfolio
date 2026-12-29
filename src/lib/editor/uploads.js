// Uploads in pieces. One queue for the whole tab, so a file goes on uploading
// when you leave a project and open another one.
//
// A file is cut into chunks, several travel at once, and the server remembers
// which it has: after a lost connection or a reload the rest is sent, nothing
// twice. The file itself can't be kept across a reload, so it has to be picked
// again; its fingerprint is how the server recognises it.
import * as api from '../../api/editor';
import { probeFile } from './probe';
import { seconds } from './doc';
import { refusal } from './room';

const PARALLEL = 4;
const CHUNK = 4 * 1024 * 1024;
const TICK = 120;

const items = new Map();       // media id → item
const listeners = new Set();
const local = new Map();       // media id → { url, file }: what this tab can play without the server
let limits = null;
let retryTimer = null;
let retryIn = 1000;
let tickTimer = null;
let pollTimer = null;
let wakeLock = null;

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const digest = async (data) => (crypto.subtle ? hex(await crypto.subtle.digest('SHA-256', data)) : null);

/** The same file gives the same fingerprint, also after a reload. Reads its ends only. */
async function fingerprint(file) {
  const edge = 256 * 1024;
  const head = await file.slice(0, edge).arrayBuffer();
  const tail = await file.slice(Math.max(0, file.size - edge)).arrayBuffer();
  const about = new TextEncoder().encode(`${file.name}|${file.size}|${file.lastModified}`);
  const all = new Uint8Array(about.length + head.byteLength + tail.byteLength);
  all.set(about); all.set(new Uint8Array(head), about.length); all.set(new Uint8Array(tail), about.length + head.byteLength);
  return (await digest(all)) || `${file.size}-${file.lastModified}-${file.name}`.replace(/[^\w.-]/g, '').slice(0, 64);
}

const view = (item) => ({
  id: item.id, name: item.name, bytes: item.bytes, state: item.state, error: item.error,
  sent: Math.min(item.bytes, item.sent + [...item.flying.values()].reduce((a, f) => a + f.loaded, 0)),
  speed: item.speed, left: item.left, progress: item.progress ?? null,
});

function tell(type, item, media) { for (const fn of listeners) fn({ type, item: view(item), media }); }

function progress() {
  if (tickTimer) return;
  tickTimer = setTimeout(() => {
    tickTimer = null;
    const now = performance.now();
    for (const item of items.values()) {
      if (item.state !== 'uploading') continue;
      const { sent } = view(item);
      item.track.push([now, sent]);
      while (item.track.length > 2 && now - item.track[0][0] > 4000) item.track.shift();
      const [t0, s0] = item.track[0];
      item.speed = now - t0 > 400 ? Math.max(0, (sent - s0) / ((now - t0) / 1000)) : item.speed;
      item.left = item.speed > 0 ? (item.bytes - sent) / item.speed : null;
      tell('progress', item);
    }
  }, TICK);
}

function pump() {
  let flying = 0;
  for (const item of items.values()) flying += item.flying.size;
  // Files in turn, so a small one isn't stuck behind a large one.
  for (let found = true; found && flying < PARALLEL;) {
    found = false;
    for (const item of items.values()) {
      if (item.state !== 'uploading' || !item.todo.length || flying >= PARALLEL) continue;
      send(item, item.todo.shift());
      flying += 1;
      found = true;
    }
  }
  keepAwake();
}

async function send(item, index) {
  const ctrl = new AbortController();
  const piece = { ctrl, loaded: 0 };
  item.flying.set(index, piece);
  const blob = item.file.slice(index * item.chunk, Math.min(item.bytes, (index + 1) * item.chunk));
  try {
    const sha = await digest(await blob.arrayBuffer());
    if (ctrl.signal.aborted) return;
    await api.putChunk(item.id, index, blob, { sha, signal: ctrl.signal, onProgress: (n) => { piece.loaded = n; progress(); } });
    item.flying.delete(index);
    item.sent += blob.size;
    retryIn = 1000;
    progress();
    if (!item.todo.length && !item.flying.size) await finish(item);
  } catch (err) {
    item.flying.delete(index);
    if (item.state === 'gone') return;
    item.todo.unshift(index);
    if (err.name === 'AbortError') return;
    trouble(item, err);
  }
  pump();
}

async function finish(item) {
  if (item.state !== 'uploading') return;
  item.state = 'finishing';
  try {
    const media = await api.completeUpload(item.id);
    item.state = media.status === 'ready' ? 'ready' : 'processing';
    item.file = null;
    tell('media', item, media);
    if (item.state === 'ready') items.delete(item.id); else poll();
  } catch (err) {
    item.state = 'uploading';
    // Pieces that got lost on the way: the server says which ones it has.
    if (Array.isArray(err.data?.missing)) { item.todo = err.data.missing; item.sent = item.bytes - item.todo.length * item.chunk; pump(); return; }
    item.closing = true;
    trouble(item, err);
  }
}

function trouble(item, err) {
  const again = err.code === 'NETWORK' || (err.status >= 500 && err.code !== 'DISK_FULL') || err.status === 429 || err.code === 'CHUNK_HASH';
  if (!again) {
    for (const f of item.flying.values()) f.ctrl.abort();
    item.state = err.code === 'NOT_FOUND' ? 'lost' : 'failed';
    item.error = err.message;
    tell('state', item);
    return;
  }
  if (item.state === 'uploading') { item.state = 'waiting'; item.error = err.code === 'NETWORK' ? null : err.message; item.speed = 0; item.track = []; tell('state', item); }
  for (const f of item.flying.values()) f.ctrl.abort();
  if (retryTimer) return;
  retryTimer = setTimeout(retry, Math.max(err.retryAfterMs || 0, retryIn));
  retryIn = Math.min(20_000, retryIn * 1.8);
}

function retry() {
  clearTimeout(retryTimer);
  retryTimer = null;
  for (const item of items.values()) {
    if (item.state !== 'waiting') continue;
    item.state = 'uploading';
    tell('state', item);
    if (item.closing) { item.closing = false; finish(item); }
  }
  pump();
}

/** Files that arrived are being prepared on the server; ask how far it is. */
function poll(wait = 700) {
  if (pollTimer) return;
  pollTimer = setTimeout(async () => {
    pollTimer = null;
    const waiting = [...items.values()].filter((i) => i.state === 'processing');
    for (const item of waiting) {
      try {
        const media = await api.getMedia(item.id);
        if (media.status === 'ready' || media.status === 'failed') {
          item.state = media.status;
          item.error = media.error || null;
          tell('media', item, media);
          items.delete(item.id);
        } else {
          item.progress = media.progress ?? null;
          tell('state', item);
          if (media.urls?.strip || media.urls?.peaks) tell('media', item, media);
        }
      } catch (err) {
        if (err.status === 404) { items.delete(item.id); item.state = 'lost'; tell('state', item); }
      }
    }
    if (waiting.length) poll(document.hidden ? 5000 : Math.min(2500, wait * 1.15));
  }, wait);
}

// A phone that goes to sleep stops the upload.
async function keepAwake() {
  const busy = [...items.values()].some((i) => i.state === 'uploading');
  if (busy && !wakeLock && navigator.wakeLock) {
    try { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } catch { wakeLock = null; }
  } else if (!busy && wakeLock?.release) { const w = wakeLock; wakeLock = null; w.release().catch(() => {}); }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { retryIn = 1000; if (retryTimer) retry(); });
  window.addEventListener('beforeunload', (e) => {
    if ([...items.values()].some((i) => ['uploading', 'waiting', 'paused', 'finishing'].includes(i.state))) { e.preventDefault(); e.returnValue = ''; }
  });
}

export const uploads = {
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  all: () => [...items.values()].map(view),
  busy: (ids) => [...items.values()].filter((i) => (!ids || ids.has(i.id)) && !['ready', 'failed', 'lost'].includes(i.state)),
  localUrl: (id) => local.get(id)?.url || null,
  setLimits(next) { limits = next; },

  /**
   * Starts (or goes on with) a file. Resolves as soon as the server knows it,
   * with the Media to edit with; the bytes follow in the background.
   */
  async add(file) {
    if (!file.size) throw new Error(`"${file.name}" is empty.`);
    const no = await refusal(file, limits);
    if (no) throw new Error(no);
    const [print, about] = await Promise.all([fingerprint(file), probeFile(file)]);
    if (!about.kind) throw new Error(`"${file.name}" isn't a video, sound or picture file.`);
    if (limits?.maxMediaSec && about.durationSec > limits.maxMediaSec + 1) throw new Error(`"${file.name}" is ${seconds(about.durationSec)} long. One file can be up to ${seconds(limits.maxMediaSec)}. Cut it into parts first.`);
    const { media, received = [] } = await api.startUpload({ name: file.name, bytes: file.size, type: file.type || about.type, fingerprint: print })
      .catch((err) => { throw Object.assign(err, { message: `"${file.name}" wasn't added. ${err.message}` }); });
    // The next file of the same choice has that much less.
    if (limits && media.status === 'uploading' && !received.length) limits = { ...limits, usedBytes: limits.usedBytes + file.size, roomBytes: limits.roomBytes === undefined ? undefined : Math.max(0, limits.roomBytes - file.size) };

    if (about.playable && !local.has(media.id)) local.set(media.id, { url: URL.createObjectURL(file), file });
    const known = media.status === 'ready' || media.status === 'processing';
    const merged = {
      ...media,
      kind: media.kind || about.kind,
      durationSec: media.durationSec || about.durationSec || 0,
      width: media.width || about.width || 0,
      height: media.height || about.height || 0,
      local: local.get(media.id)?.url || null,
    };
    if (items.has(media.id) || media.status === 'ready') return merged;

    const chunk = media.chunkBytes || limits?.chunkBytes || CHUNK;
    const have = new Set(received);
    const count = Math.ceil(file.size / chunk);
    const item = {
      id: media.id, name: file.name, bytes: file.size, file, chunk, state: known ? 'processing' : 'uploading', error: null,
      todo: known ? [] : Array.from({ length: count }, (_, i) => i).filter((i) => !have.has(i)),
      flying: new Map(), sent: 0, speed: 0, left: null, track: [],
    };
    for (const i of have) item.sent += Math.min(chunk, file.size - i * chunk);
    items.set(media.id, item);
    tell('state', item);
    if (known) poll(); else if (!item.todo.length) finish(item); else pump();
    return merged;
  },

  /** A file the server is still preparing, seen when a project is opened. */
  watch(media) {
    if (items.has(media.id) || media.status !== 'processing') return;
    items.set(media.id, { id: media.id, name: media.name, bytes: media.bytes, state: 'processing', error: null, todo: [], flying: new Map(), sent: media.bytes, speed: 0, left: null, track: [] });
    poll();
  },
  pause(id) {
    const item = items.get(id);
    if (!item || !['uploading', 'waiting'].includes(item.state)) return;
    item.state = 'paused'; item.speed = 0; item.track = [];
    for (const f of item.flying.values()) f.ctrl.abort();
    tell('state', item);
    pump();
  },
  resume(id) {
    const item = items.get(id);
    if (!item || !['paused', 'failed', 'waiting'].includes(item.state) || !item.file) return;
    item.state = 'uploading'; item.error = null;
    tell('state', item);
    if (!item.todo.length && !item.flying.size) finish(item); else pump();
  },
  /** Stops the upload and removes what arrived. */
  async cancel(id) {
    const item = items.get(id);
    if (item) {
      item.state = 'gone';
      for (const f of item.flying.values()) f.ctrl.abort();
      items.delete(id);
      pump();
    }
    this.forget(id);
    await api.deleteMedia(id, true).catch((err) => { if (err.status !== 404) throw err; });
  },
  forget(id) {
    const l = local.get(id);
    if (l) { URL.revokeObjectURL(l.url); local.delete(id); }
  },
  localFile: (id) => local.get(id)?.file || null,
};
