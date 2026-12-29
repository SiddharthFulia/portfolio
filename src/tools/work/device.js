// What somebody did in a tool, kept in this browser (IndexedDB): the text and
// the settings for every tool, and the files that were opened. Nothing leaves
// the device from here; keeping it online too is online.js.
//
//   work   { id, tool, title, data, updatedAt, hasFiles }
//   files  { id, files: [File], bytes, updatedAt }
const NAME = "sid-tools";
const MOST_WORK = 200;
const MOST_BYTES = 200 * 1024 * 1024; // all kept files together, the oldest go first
export const MOST_FILES = 80 * 1024 * 1024; // of one piece of work

let opening;
function open() {
  opening ??= new Promise((ok, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("work", { keyPath: "id" }).createIndex("updatedAt", "updatedAt");
      r.result.createObjectStore("files", { keyPath: "id" });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }).catch((e) => { opening = null; throw e; });
  return opening;
}
const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const on = async (store, mode, run) => ask(run((await open()).transaction(store, mode).objectStore(store)));

// A private window can refuse all of this: then the tools work and forget.
const quiet = (fallback) => () => fallback;

const listeners = new Set();
export const onWorkChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const changed = () => listeners.forEach((fn) => fn());

export const allWork = async () => (await on("work", "readonly", (s) => s.getAll()).catch(quiet([]))).sort((a, b) => b.updatedAt - a.updatedAt);
export const getWork = (id) => on("work", "readonly", (s) => s.get(id)).catch(quiet(undefined));
export const getFiles = async (id) => (await on("files", "readonly", (s) => s.get(id)).catch(quiet(undefined)))?.files ?? [];

export async function putWork(work) {
  await on("work", "readwrite", (s) => s.put(work)).catch(quiet());
  const all = await allWork();
  await Promise.all(all.slice(MOST_WORK).map((w) => dropWork(w.id)));
  changed();
}

export async function putFiles(id, files) {
  const bytes = files.reduce((n, f) => n + f.size, 0);
  if (!files.length || bytes > MOST_FILES) { await on("files", "readwrite", (s) => s.delete(id)).catch(quiet()); return !files.length; }
  const kept = await on("files", "readonly", (s) => s.getAll()).catch(quiet([]));
  let room = MOST_BYTES - bytes;
  for (const k of kept.filter((k) => k.id !== id).sort((a, b) => b.updatedAt - a.updatedAt)) {
    room -= k.bytes;
    if (room < 0) await on("files", "readwrite", (s) => s.delete(k.id)).catch(quiet());
  }
  return on("files", "readwrite", (s) => s.put({ id, files, bytes, updatedAt: Date.now() })).then(() => true, () => false);
}

export async function dropWork(id) {
  await on("work", "readwrite", (s) => s.delete(id)).catch(quiet());
  await on("files", "readwrite", (s) => s.delete(id)).catch(quiet());
  changed();
}
export async function dropAll() {
  await on("work", "readwrite", (s) => s.clear()).catch(quiet());
  await on("files", "readwrite", (s) => s.clear()).catch(quiet());
  changed();
}

// ── Small things: favourites and which piece of work a tool goes on with ──
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window */ } };

const FAVOURITES = "sid-tools:favourites";
export const favourites = () => read(FAVOURITES, []);
export function toggleFavourite(slug) {
  const now = favourites();
  write(FAVOURITES, now.includes(slug) ? now.filter((s) => s !== slug) : [slug, ...now]);
  changed();
}

const CURRENT = "sid-tools:current";
export const currentOf = (slug) => read(CURRENT, {})[slug];
export const setCurrent = (slug, id) => write(CURRENT, { ...read(CURRENT, {}), [slug]: id });
