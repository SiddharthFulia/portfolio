// Keeping work on the server as well, so that it can be opened on another
// device. Off until somebody turns it on. The key is made here, the server
// stores only its hash, and it doubles as the restore code. Contract at the top
// of sid-be routes/toolbox/index.js. Files are never part of this.
import { allWork, dropWork, getWork, putWork } from "./device";

const SERVER = import.meta.env.VITE_BE_URL || "http://localhost:4001";
export const API = `${SERVER}/api/toolbox`;
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford: no I, L, O, U
const KEY = "sid-tools:key";
const ON = "sid-tools:online";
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
export function turnOff() { write(ON, null); tell(); }

const small = (w) => new TextEncoder().encode(JSON.stringify(w.data)).length <= MOST;
const send = (w) => toolbox(`/work/${w.id}`, { method: "PUT", body: { tool: w.tool, title: w.title, data: w.data } });

/** Both sides end up with everything; of two versions the later one wins. */
export async function sync() {
  const [here, { items }] = await Promise.all([allWork(), toolbox("/work")]);
  const there = new Map(items.map((i) => [i.id, i]));
  for (const w of here) {
    const t = there.get(w.id);
    if ((!t || Date.parse(t.updatedAt) < w.updatedAt - 2000) && small(w)) await send(w);
  }
  for (const t of items) {
    const w = here.find((h) => h.id === t.id);
    const at = Date.parse(t.updatedAt);
    if (!w || w.updatedAt < at - 2000) {
      const full = await toolbox(`/work/${t.id}`);
      await putWork({ id: t.id, tool: t.tool, title: t.title, data: full.data, updatedAt: at });
    }
  }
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
  if (isOnline()) await toolbox(`/work/${id}`, { method: "DELETE" });
  await dropWork(id);
}
export const forgetOnline = () => toolbox("/work", { method: "DELETE" });

/** On another device: take over the key and fetch what belongs to it. */
export async function restore(code) {
  const before = key;
  key = cleanCode(code);
  try {
    const { items } = await toolbox("/work");
    write(KEY, key); write(ON, "1"); tell();
    await sync();
    return items.length;
  } catch (e) { key = before; throw e; }
}
