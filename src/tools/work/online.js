// Keeping work on the server as well, so that it can be opened on another
// device. Off until somebody turns it on. The key is made here, the server
// stores only its hash, and it doubles as the restore code. Contract at the top
// of sid-be routes/toolbox/index.js. Files are never part of this.
import { allWork, currentOf, dropWork, getWork, putWork, setCurrent } from "./device";

const SERVER = import.meta.env.VITE_BE_URL || "http://localhost:4001";
export const API = `${SERVER}/api/toolbox`;
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford: no I, L, O, U
const KEY = "sid-tools:key";
const ON = "sid-tools:online";
const AGREED = "sid-tools:agreed";
const MOST = 250 * 1024;

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private window */ } };

let key = read(KEY);
export function toolsKey() {
  if (!key) { key = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => LETTERS[b % 32]).join(""); write(KEY, key); }
  return key;
}
export const restoreCode = () => toolsKey().match(/.{4}/g).join("-");
export const cleanCode = (s) => s.toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/[IL]/g, "1").replace(/O/g, "0");
export const isCode = (s) => cleanCode(s).length === 32 && [...cleanCode(s)].every((c) => LETTERS.includes(c));

export class ServerError extends Error { constructor(message, code, status) { super(message); this.code = code; this.status = status; } }

export async function toolbox(path, { method = "GET", body, signal, timeout = 15000 } = {}) {
  const res = await fetch(`${API}${path}`, {
    method, signal: signal ?? AbortSignal.timeout(timeout),
    headers: { "X-Toolbox-Key": toolsKey(), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body && JSON.stringify(body),
  }).catch((e) => { throw e.name === "AbortError" ? e : new ServerError("The server can't be reached right now.", "OFFLINE", 0); });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok || answer.status === false) throw new ServerError(answer.message || "The server could not do that.", answer.code, res.status);
  return answer.data;
}
export const fileUrl = (path) => `${SERVER}${path}`;

// ── On or off ──────────────────────────────────────────────────
const listeners = new Set();
export const isOnline = () => read(ON) === "1";
export const onOnlineChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = () => listeners.forEach((fn) => fn());

export async function turnOn() {
  write(ON, "1"); tell();
  await sync();
}
export function turnOff() { write(ON, null); write(AGREED, null); tell(); }

const small = (w) => new TextEncoder().encode(JSON.stringify(w.data)).length <= MOST;

// For every piece of work the version both sides last agreed on: [the server's
// time, this browser's time]. So no two clocks are compared unless both changed.
const agreed = () => { try { return JSON.parse(read(AGREED)) ?? {}; } catch { return {}; } };
const agree = (id, pair) => { const all = agreed(); if (pair) all[id] = pair; else delete all[id]; write(AGREED, JSON.stringify(all)); };

async function send(w) {
  const kept = await toolbox(`/work/${w.id}`, { method: "PUT", body: { tool: w.tool, title: w.title, data: { state: w.data, hasFiles: !!w.hasFiles } } });
  agree(w.id, [kept.updatedAt, w.updatedAt]);
}
async function fetchOne(t) {
  const { data } = await toolbox(`/work/${t.id}`);
  await putWork({ id: t.id, tool: t.tool, title: t.title, data: data.state, hasFiles: data.hasFiles, updatedAt: t.updatedAt });
  agree(t.id, [t.updatedAt, t.updatedAt]);
  if (!currentOf(t.tool)) setCurrent(t.tool, t.id);
}

/**
 * Brings both sides together and returns the ids that came from the server. Of
 * two changed versions the later one wins. What another device deleted stays in
 * this browser, but isn't sent again until somebody goes on with it.
 */
export async function sync() {
  const [here, { items }] = await Promise.all([allWork(), toolbox("/work")]);
  const seen = agreed();
  const there = new Map(items.map((i) => [i.id, i]));
  const fetched = [];
  for (const w of here) {
    const t = there.get(w.id), [theirs, mine] = seen[w.id] ?? [];
    const changedHere = w.updatedAt !== mine, changedThere = t && t.updatedAt !== theirs;
    if (changedThere && !(changedHere && w.updatedAt > t.updatedAt)) { await fetchOne(t); fetched.push(t.id); }
    else if (changedHere && small(w)) await send(w);
  }
  const have = new Set(here.map((w) => w.id));
  for (const t of items) if (!have.has(t.id)) { await fetchOne(t); fetched.push(t.id); }
  return fetched;
}

let last = 0;
/** For every time a page opens or comes back to the front. Quiet, and not more often than needed. */
export async function syncSometimes() {
  if (!isOnline() || Date.now() - last < 10_000) return [];
  last = Date.now();
  return sync().catch(() => []);
}

const waiting = new Map();
/** Sends a piece of work a little after the last change to it. */
export function sendLater(id) {
  if (!isOnline()) return;
  clearTimeout(waiting.get(id));
  waiting.set(id, setTimeout(async () => {
    waiting.delete(id);
    const w = await getWork(id);
    if (w && small(w)) send(w).then(tell, tell);
  }, 2500));
}

export async function forget(id) {
  clearTimeout(waiting.get(id));
  if (isOnline()) await toolbox(`/work/${id}`, { method: "DELETE" }).catch((e) => { if (e.status !== 404) throw e; }); // 404: it never got there
  agree(id, null);
  await dropWork(id);
}
export const forgetOnline = () => toolbox("/work", { method: "DELETE" });

/** On another device: take over the key and fetch what belongs to it. */
export async function restore(code) {
  const before = key;
  key = cleanCode(code);
  try {
    const { items } = await toolbox("/work");
    write(KEY, key); write(ON, "1"); write(AGREED, null); tell();
    await sync();
    return items.length;
  } catch (e) { key = before; throw e; }
}
