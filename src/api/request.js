import { requireVaultUnlock } from '../contexts/VaultContext';
import { readAnswer, unparsed } from '../lib/plainError';
import { keyFor } from '../lib/browserKey';
import { askAgain } from '../lib/askAgain';
import box from '../lib/vaultBox';
import { isOrder } from '../lib/orderPlaces';
import { placeOrder, useless } from './order';

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001';

// Pull the vault JWT from localStorage on every request. Cheap (no parse),
// always returns the latest value (no stale state if user logged in/out
// mid-session). BE only enforces it on protected routes — sending it on
// open routes is harmless.
const vaultToken = () => { try { return localStorage.getItem('sid-vault-token'); } catch { return null; } };
export function vaultHeaders() {
  const t = vaultToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

// Detect "the BE said no, you need vault auth" — either a 401 status
// or the explicit code we use in some controllers. We treat both the
// same: silently pop the vault modal, await login, retry the request
// once. If the user cancels we bubble the original 401 to the caller.
function isVaultMissing(res, body) {
  if (res.status === 401) return !body?.code || body.code === 'VAULT_REQUIRED'; // e.g. NSFW_BLOCKED is not a vault miss
  if (body?.code === 'VAULT_REQUIRED') return true;
  return false;
}

// Run a fetch, and if it comes back asking for vault, pause until the
// user unlocks then retry exactly once. `runRequest` is a thunk that
// makes the fetch call fresh each time so the Authorization header is
// re-read after login. Anything other than a vault-miss bubbles up.
// Somebody who closed the box isn't asked again by what the page does on its
// own (lib/vaultBox.js). `name`: the method and the address; a lookup needs it,
// without one the request counts as something that somebody has pressed.
export async function withVaultRetry(runRequest, name = '') {
  const sent = vaultToken(), from = box.begins();
  if (sent) box.opened();
  const res = await runRequest();
  if (res.ok) return res;

  // Only peek at the body if it might be a vault gate — we don't want
  // to consume the body on every successful request.
  let body = null;
  if (res.status === 401 || res.status === 403) {
    try { body = await res.clone().json(); } catch {}
  }
  if (!isVaultMissing(res, body)) return res;

  // The vault was opened while this one was on its way: the refusal is about the login before.
  const now = vaultToken();
  if (now && now !== sent) return runRequest();
  // a token the server just refused has expired: drop it, or the prompt is skipped
  if (now) try { localStorage.removeItem('sid-vault-token'); window.dispatchEvent(new Event('sid-vault-change')); } catch {}
  if (!box.mayAsk(name, from)) return res;
  const unlocked = await requireVaultUnlock();
  if (!unlocked) return res;       // user cancelled — return original 401
  return runRequest();              // retry with the freshly-stored token
}

// A lookup without an answer is asked twice more before anybody hears of it. `once: true` is for
// those who ask at intervals or want to know at once.
export async function get(endpoint, params = {}, options = {}) {
  const url = new URL(endpoint, BE_URL);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });

  const runRequest = () => fetch(url.toString(), {
    method: 'GET',
    headers: { 'Content-Type': 'application/json', ...vaultHeaders(), ...keyFor(endpoint), ...options.headers },
    signal: options.signal || (options.timeout ? AbortSignal.timeout(options.timeout) : undefined),
  });

  const res = await withVaultRetry(options.once ? runRequest : () => askAgain(runRequest, { signal: options.signal, useless }), `GET ${url}`);

  if (!res.ok) {
    // Try to read the error message from JSON body
    let msg = `Request failed: ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) msg = unparsed(body.message);
    } catch {}

    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }

  return readAnswer(res);
}

// `lookup: true`: it only asks, and the question travels in the body so that no name gets into an address.
// What costs work goes out under a key, so that it is carried out once however often it arrives
// (lib/order.js). `options.of`: what the order is about, where its body alone doesn't say it.
const LEAST = 30_000; // the server waits up to 20 s for the first of two orders before it answers the second
export async function post(endpoint, body = {}, options = {}) {
  const text = JSON.stringify(body), ordered = isOrder(endpoint);
  const timeout = ordered && options.timeout ? Math.max(LEAST, options.timeout) : options.timeout;
  const send = (key) => withVaultRetry(() => fetch(`${BE_URL}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...vaultHeaders(), ...keyFor(endpoint), ...options.headers, ...key },
    body: text,
    signal: options.signal || (timeout ? AbortSignal.timeout(timeout) : undefined),
  }), `${options.lookup ? 'GET' : 'POST'} ${endpoint}`);

  const res = ordered ? await placeOrder(endpoint, [text, options.of ?? ''], send, { signal: options.signal, patience: timeout }) : await send();

  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    let data = null, code, retryAfterMs;
    try {
      const b = await res.json();
      if (b?.message) msg = unparsed(b.message);
      ({ data, code, retryAfterMs } = b ?? {});
    } catch {}
    const err = Object.assign(new Error(msg), { code, retryAfterMs });
    err.status = res.status;
    err.data = data; // e.g. { kind: 'busy' } from the picture tools
    throw err;
  }
  return readAnswer(res);
}

export async function del(endpoint, options = {}) {
  const runRequest = () => fetch(`${BE_URL}${endpoint}`, {
    method: 'DELETE',
    headers: { ...vaultHeaders(), ...keyFor(endpoint), ...options.headers },
    signal: options.signal || (options.timeout ? AbortSignal.timeout(options.timeout) : undefined),
  });

  const res = await withVaultRetry(runRequest, `DELETE ${endpoint}`);
  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try { const b = await res.json(); if (b?.message) msg = unparsed(b.message); } catch {}
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return readAnswer(res);
}

export async function patch(endpoint, body = {}, options = {}) {
  const runRequest = () => fetch(`${BE_URL}${endpoint}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...vaultHeaders(), ...keyFor(endpoint), ...options.headers },
    body: JSON.stringify(body),
    signal: options.signal || (options.timeout ? AbortSignal.timeout(options.timeout) : undefined),
  });

  const res = await withVaultRetry(runRequest, `PATCH ${endpoint}`);
  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try { const b = await res.json(); if (b?.message) msg = unparsed(b.message); } catch {}
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return readAnswer(res);
}
