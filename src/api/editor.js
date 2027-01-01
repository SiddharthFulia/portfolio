// Client for the video editor API (/api/editor).
//
// Same workspace key as the agent chat: each browser owns its own projects and
// files. Errors are EditorError with { code, status, data, retryAfterMs }.
import { getWorkspaceKey } from './swarm';
import { noAnswer } from '../lib/plainError';
import { placeOrder } from './order';

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001';
const BASE = `${BE_URL}/api/editor`;

export class EditorError extends Error {
  constructor(message, { code = 'UNKNOWN', status = 0, retryAfterMs = null, data = null } = {}) {
    super(message);
    this.name = 'EditorError';
    Object.assign(this, { code, status, retryAfterMs, data });
  }
}

const offline = () => new EditorError(noAnswer(), { code: 'NETWORK' });
const id = encodeURIComponent;

const fromBody = (status, body, retryAfter) => new EditorError(body?.message || 'The server had a problem. Try again in a moment.', {
  code: body?.code || (status >= 500 ? 'SERVER' : 'UNKNOWN'),
  status,
  retryAfterMs: body?.retryAfterMs ?? (Number(retryAfter) > 0 ? Number(retryAfter) * 1000 : null),
  data: body?.data ?? null,
});

//   ordered   it costs work: it goes out under a key, and again when a restart was in the way (lib/order.js).
//             What it is about, where the request alone doesn't say it, or true
async function call(method, path, { body, raw, type, signal, timeout = 20_000, keepalive, ordered } = {}) {
  const ctrl = new AbortController();
  const cancel = () => ctrl.abort();
  const timer = setTimeout(cancel, timeout);
  signal?.addEventListener('abort', cancel);
  try {
    const headers = { 'X-Workspace-Key': getWorkspaceKey() };
    if (body) headers['Content-Type'] = 'application/json';
    if (raw) headers['Content-Type'] = type;
    const text = raw ?? (body ? JSON.stringify(body) : undefined);
    const ask = (key) => fetch(BASE + path, { method, headers: { ...headers, ...key }, body: text, signal: ctrl.signal, keepalive });
    const res = ordered ? await placeOrder(`/api/editor${path}`, [text, JSON.stringify(ordered)], ask, { signal: ctrl.signal, patience: timeout, ownKey: true }) : await ask();
    if (!res.ok) throw fromBody(res.status, await res.json().catch(() => null), res.headers.get('Retry-After'));
    return (await res.json()).data;
  } catch (err) {
    if (err instanceof EditorError || signal?.aborted) throw err;
    throw offline();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

/** Links from the API may be relative to it. */
export const fileUrl = (url) => (url && url.startsWith('/') ? BE_URL + url : url || null);
const media = (m) => m && ({ ...m, urls: Object.fromEntries(Object.entries(m.urls || {}).map(([k, v]) => [k, fileUrl(v)])) });
const render = (r) => r && ({ ...r, url: fileUrl(r.url), posterUrl: fileUrl(r.posterUrl) });
const project = (p) => p && ({ ...p, posterUrl: fileUrl(p.posterUrl), media: (p.media || []).map(media), renders: (p.renders || []).map(render) });
const list = (data) => (Array.isArray(data) ? data : data?.items || []);

export const getLimits = () => call('GET', '/limits');

// ── Files ──────────────────────────────────────────────────────

export const startUpload = async (file, signal) => {
  const data = await call('POST', '/media', { body: file, signal });
  return { ...data, media: media(data.media) };
};
export const completeUpload = async (mediaId) => media(await call('POST', `/media/${id(mediaId)}/complete`, { body: {}, timeout: 60_000 }));
export const listMedia = async () => list(await call('GET', '/media')).map(media);
export const getMedia = async (mediaId) => media(await call('GET', `/media/${id(mediaId)}`));
export const deleteMedia = (mediaId, force = false) => call('DELETE', `/media/${id(mediaId)}${force ? '?force=1' : ''}`);

/** Asks for a copy of the sound without background noise; follow cleanStatus. */
export const cleanMedia = async (mediaId) => media(await call('POST', `/media/${id(mediaId)}/clean`, { body: {}, ordered: true }));

/** One piece of a file. XMLHttpRequest, because fetch can't say how far an upload is. */
export function putChunk(mediaId, index, blob, { sha, onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const done = (fn, value) => { signal?.removeEventListener('abort', abort); fn(value); };
    xhr.open('PUT', `${BASE}/media/${id(mediaId)}/chunks/${index}`);
    xhr.setRequestHeader('X-Workspace-Key', getWorkspaceKey());
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    if (sha) xhr.setRequestHeader('X-Chunk-Sha256', sha);
    xhr.timeout = 180_000;
    xhr.upload.onprogress = (e) => onProgress?.(e.loaded);
    xhr.onload = () => {
      let body = null;
      try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) done(resolve, body?.data);
      else done(reject, fromBody(xhr.status, body, xhr.getResponseHeader('Retry-After')));
    };
    xhr.onerror = () => done(reject, offline());
    xhr.ontimeout = () => done(reject, offline());
    xhr.onabort = () => done(reject, new DOMException('Stopped', 'AbortError'));
    if (signal?.aborted) { done(reject, new DOMException('Stopped', 'AbortError')); return; }
    signal?.addEventListener('abort', abort);
    xhr.send(blob);
  });
}

// ── Projects ───────────────────────────────────────────────────

export const listProjects = async () => list(await call('GET', '/projects')).map((p) => ({ ...p, posterUrl: fileUrl(p.posterUrl) }));
export const createProject = async (title, doc) => project(await call('POST', '/projects', { body: { title, doc } }));
export const getProject = async (projectId, signal) => project(await call('GET', `/projects/${id(projectId)}`, { signal }));
export const saveProject = (projectId, body, opts) => call('PUT', `/projects/${id(projectId)}`, { body, ...opts });
export const duplicateProject = async (projectId) => project(await call('POST', `/projects/${id(projectId)}/duplicate`, { body: {} }));
export const deleteProject = (projectId) => call('DELETE', `/projects/${id(projectId)}`);
export const putOverlay = (projectId, key, blob) => call('PUT', `/projects/${id(projectId)}/overlays/${id(key)}`, { raw: blob, type: 'image/png', timeout: 60_000 });

// ── Exports ────────────────────────────────────────────────────

/** `state`: how the project stands. The same settings after a change are another film. */
export const startRender = async (projectId, settings, state = null) => render(await call('POST', `/projects/${id(projectId)}/renders`, { body: settings, timeout: 40_000, ordered: [state] }));
export const getRender = async (renderId) => render(await call('GET', `/renders/${id(renderId)}`));
export const stopRender = async (renderId) => render(await call('POST', `/renders/${id(renderId)}/stop`, { body: {} }));
export const listRenders = async () => list(await call('GET', '/renders')).map(render);
export const deleteRender = (renderId) => call('DELETE', `/renders/${id(renderId)}`);
