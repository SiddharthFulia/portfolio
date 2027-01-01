// Client for the agent chat API (/api/swarm). Contract: sid-be/services/swarm/README.md
//
// Errors are SwarmError with { code, status, retryAfterMs, data }. This file has
// its own fetch wrapper because request.js drops those fields and opens the
// vault modal, which a visitor to the chat must never see.
import { createFrameParser } from '../components/swarm/lib/sse';
import { noAnswer } from '../lib/plainError';
import { placeOrder } from './order';

const BASE = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}/api/swarm`;

// ── Workspace key ──────────────────────────────────────────────

const STORAGE_KEY = 'sid-swarm-key';
const KEY_RE = /^[A-Za-z0-9_-]{32,64}$/;
export const isWorkspaceKey = (key) => typeof key === 'string' && KEY_RE.test(key);

export function createWorkspaceKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Held in memory too, so another tab that joins a different workspace doesn't
// change what this tab is talking to.
let workspaceKey = null;

export function getWorkspaceKey() {
  if (workspaceKey) return workspaceKey;
  try { workspaceKey = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
  if (!isWorkspaceKey(workspaceKey)) setWorkspaceKey(createWorkspaceKey());
  return workspaceKey;
}

export function setWorkspaceKey(key) {
  if (!isWorkspaceKey(key)) throw new Error('Not a workspace key');
  workspaceKey = key;
  try { localStorage.setItem(STORAGE_KEY, key); } catch { /* lives for this tab only */ }
}

// The key goes in the fragment, which browsers never send to a server.
export const workspaceLink = (key = getWorkspaceKey()) => `${window.location.origin}/ai/chat#join=${key}`;

export function keyFromHash(hash) {
  const m = /^#join=([A-Za-z0-9_-]+)$/.exec(hash || '');
  return m && isWorkspaceKey(m[1]) ? m[1] : null;
}

// ── Requests ───────────────────────────────────────────────────

export class SwarmError extends Error {
  constructor(message, { code = 'UNKNOWN', status = 0, retryAfterMs = null, data = null } = {}) {
    super(message);
    this.name = 'SwarmError';
    Object.assign(this, { code, status, retryAfterMs, data });
  }
}

const offline = () => new SwarmError(noAnswer(), { code: 'NETWORK' });

function headers(extra) {
  const h = { 'X-Workspace-Key': getWorkspaceKey(), ...extra };
  try {
    const vault = localStorage.getItem('sid-vault-token');
    if (vault) h.Authorization = `Bearer ${vault}`;
  } catch { /* storage blocked */ }
  return h;
}

async function errorFrom(res) {
  let body = null;
  try { body = await res.json(); } catch { /* not JSON */ }
  const headerSeconds = Number(res.headers.get('Retry-After'));
  return new SwarmError(body?.message || 'The server had a problem. Try again in a moment.', {
    code: body?.code || (res.status >= 500 ? 'SERVER' : 'UNKNOWN'),
    status: res.status,
    retryAfterMs: body?.retryAfterMs ?? (headerSeconds > 0 ? headerSeconds * 1000 : null),
    data: body?.data ?? null,
  });
}

//   ordered   it costs work: it goes out under a key, and again when a restart was in the way (lib/order.js).
//             Which press this was: in a chat one says "yes" twice and means two things
async function call(method, path, { body, signal, timeout = 20_000, ordered } = {}) {
  const ctrl = new AbortController();
  const cancel = () => ctrl.abort();
  const timer = setTimeout(cancel, timeout);
  signal?.addEventListener('abort', cancel);
  try {
    const text = body ? JSON.stringify(body) : undefined;
    const ask = (key) => fetch(BASE + path, {
      method,
      headers: headers({ ...(body && { 'Content-Type': 'application/json' }), ...key }),
      body: text,
      signal: ctrl.signal,
    });
    const res = ordered ? await placeOrder(`/api/swarm${path}`, [text, String(ordered)], ask, { signal: ctrl.signal, patience: timeout, ownKey: true }) : await ask();
    if (!res.ok) throw await errorFrom(res);
    return (await res.json()).data;
  } catch (err) {
    if (err instanceof SwarmError || signal?.aborted) throw err;
    throw offline();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

const id = encodeURIComponent;

export const getStatus = () => call('GET', '/status');

/** `press`: the same for "Try again" below the same message, another for every other message. */
export const sendMessage = (message, press) => call('POST', '/messages', { body: message, timeout: 90_000, ordered: press ?? 'one' });
export const listChats = () => call('GET', '/chats');
export const getChat = (chatId, signal) => call('GET', `/chats/${id(chatId)}`, { signal });
export const updateChat = (chatId, patch) => call('PATCH', `/chats/${id(chatId)}`, { body: patch });
export const deleteChat = (chatId) => call('DELETE', `/chats/${id(chatId)}`);

export const getTrace = (runId) => call('GET', `/runs/${id(runId)}/trace`);
export const stopRun = (runId) => call('POST', `/runs/${id(runId)}/stop`);

export const listMemory = () => call('GET', '/memory');
export const addMemory = (memory) => call('POST', '/memory', { body: memory });
export const updateMemory = (memoryId, patch) => call('PATCH', `/memory/${id(memoryId)}`, { body: patch });
export const deleteMemory = (memoryId) => call('DELETE', `/memory/${id(memoryId)}`);

export const listDocuments = (query = '', signal) => call('GET', `/documents${query ? `?q=${id(query)}` : ''}`, { signal });
export const createDocument = (doc) => call('POST', '/documents', { body: doc });
export const getDocument = (docId) => call('GET', `/documents/${id(docId)}`);
export const saveDocument = (docId, doc) => call('PUT', `/documents/${id(docId)}`, { body: doc });
export const deleteDocument = (docId) => call('DELETE', `/documents/${id(docId)}`);
export const listVersions = (docId) => call('GET', `/documents/${id(docId)}/versions`);
export const restoreVersion = (docId, version) => call('POST', `/documents/${id(docId)}/restore`, { body: { version } });

// ── Event stream ───────────────────────────────────────────────

const TERMINAL = new Set(['run.done', 'run.failed', 'run.stopped']);
const SILENCE_MS = 45_000;   // the server sends heartbeats well inside this
const MAX_WAIT_MS = 20_000;

const backoff = (attempt) => {
  const cap = Math.min(MAX_WAIT_MS, 500 * 2 ** (attempt - 1));
  return cap / 2 + Math.random() * (cap / 2);
};

/**
 * Follow one run until it ends. Reconnects by itself from the last event seen.
 *   onEvent(event)        every event, in order
 *   onConnection(state)   'open' | 'lost'
 *   onClosed()            the server hung up without saying how the run ended.
 *                         Resolve true if it has ended; otherwise it reconnects.
 *   onGone(error)         the run can't be read any more; nothing further comes
 * Returns { stop, reconnect }.
 */
export function followRun(runId, { after = 0, onEvent, onConnection, onClosed, onGone }) {
  let seq = after;
  let stopped = false;
  let attempt = 0;
  let connection = null;    // AbortController of the open request
  let wake = null;          // ends the current backoff early

  const pause = (ms) => new Promise((resolve) => {
    const done = () => { clearTimeout(timer); window.removeEventListener('online', done); wake = null; resolve(); };
    const timer = setTimeout(done, ms);
    window.addEventListener('online', done);
    wake = done;
  });

  // Reads one connection. Resolves true once the run has ended.
  async function read() {
    connection = new AbortController();
    const { signal } = connection;
    const res = await fetch(`${BASE}/runs/${id(runId)}/events?after=${seq}`, {
      headers: headers({ Accept: 'text/event-stream' }), signal, cache: 'no-store',
    });
    if (!res.ok) throw await errorFrom(res);

    onConnection?.('open');
    const parse = createFrameParser();
    const decoder = new TextDecoder();
    const reader = res.body.getReader();
    let watchdog;
    try {
      for (;;) {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => connection?.abort(), SILENCE_MS);
        const { value, done } = await reader.read();
        if (done) return false;
        for (const event of parse(decoder.decode(value, { stream: true }))) {
          if (stopped) return true;
          if (event.type !== 'snapshot') attempt = 0;   // every connection opens with one
          if (event.seq) {
            if (event.seq <= seq) continue;
            seq = event.seq;
          }
          onEvent(event);
          if (TERMINAL.has(event.type)) return true;
        }
      }
    } finally {
      clearTimeout(watchdog);
      reader.cancel().catch(() => {});
    }
  }

  (async () => {
    while (!stopped) {
      let wait = null;
      try {
        if (await read() || stopped || await onClosed?.()) return;
      } catch (err) {
        if (stopped) return;
        if (err instanceof SwarmError && err.status >= 400 && err.status < 500 && err.status !== 429) {
          onGone?.(err);
          return;
        }
        wait = err.retryAfterMs;
      }
      if (stopped) return;
      attempt += 1;
      if (attempt > 1) onConnection?.('lost');   // one quiet retry before saying anything
      await pause(Math.max(wait || 0, backoff(attempt)));
    }
  })();

  return {
    stop() { stopped = true; connection?.abort(); wake?.(); },
    reconnect() { if (wake) wake(); else connection?.abort(); },
  };
}
