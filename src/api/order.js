// One order under its key (lib/order.js), with what this browser knows: whether the server keeps keys,
// and whether anybody still waits for the answer.
//
//   const res = await placeOrder('/api/room/analyze', file, (key) => fetch(url, { method: 'POST', headers: { ...key }, body }))
import { browserKey } from '../lib/browserKey';
import { order } from '../lib/order';

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001';

// Whoever leaves the page ends its requests: that is no reason to ask again.
let left = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => { left = true; });
  window.addEventListener('pageshow', () => { left = false; });
}
export const useless = () => left || navigator.onLine === false;

/** Is the server back, and does it keep keys? null: nobody answers. Only asked when an order got no answer: a
    restart may have brought another version, so what was true before says nothing. */
async function knows() {
  try {
    const res = await fetch(`${BE_URL}/api/health`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    return res.ok ? (await res.json())?.data?.orderKeys === true : null;
  } catch { return null; }
}

/** `content`: what was ordered, a text, a file, or a list of both. `send(key)` → Response, as fetch does it; `key` are
    the headers that belong to the order. With them goes who orders, the same for the repeat: the address of a phone changes.
    `ownKey`: this part of the site has a key of its own for that and sends it anyway. */
export const placeOrder = (path, content, send, { ownKey, ...how } = {}) => order(path, content, (key) => send(ownKey ? key : { ...key, 'X-Client-Key': browserKey() }), { knows, useless, ...how });

/** For what goes out with XMLHttpRequest, because fetch can't say how far an upload is: the same answer fetch would give. */
export const sendLoud = ({ method = 'POST', url, headers = {}, body, onProgress, signal }) => new Promise((go, stop) => {
  const x = new XMLHttpRequest();
  const end = () => x.abort();
  const done = (how, value) => { signal?.removeEventListener('abort', end); how(value); };
  x.open(method, url);
  for (const [name, value] of Object.entries(headers)) x.setRequestHeader(name, value);
  x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total); };
  x.onload = () => {
    const later = x.getResponseHeader('Retry-After');
    done(go, new Response(x.responseText, { status: x.status, headers: later ? { 'Retry-After': later } : {} }));
  };
  x.onerror = () => done(stop, new TypeError('Failed to fetch'));
  x.onabort = () => done(stop, new DOMException('Stopped', 'AbortError'));
  if (signal?.aborted) { stop(new DOMException('Stopped', 'AbortError')); return; }
  signal?.addEventListener('abort', end);
  x.send(body);
});
