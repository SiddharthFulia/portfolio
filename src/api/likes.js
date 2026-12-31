// Likes, plays and time of the games. For its likes a browser is known to the server
// by a random key it makes with the first one; only its hash is kept there. It is not
// the key of the scoreboards. Plays and time are sent without anything about anybody.
import { get, post } from './request';
import { ENDPOINTS } from './endpoints';

const KEY = 'codex.likes.key';
let made; // when nothing can be stored, the key lasts until the next visit

function browserKey(make) {
  if (made) return made;
  try { made = localStorage.getItem(KEY) || undefined; } catch { /* private mode */ }
  if (!made && make) {
    made = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(KEY, made); } catch { /* private mode */ }
  }
  return made;
}
/** For an account: what this browser liked as a guest goes to it. Undefined when it never liked anything. */
export const likesKey = () => browserKey(false);
const asMe = (make) => { const key = browserKey(make); return { timeout: 9000, headers: key ? { 'X-Client-Key': key } : {} }; };

/** { games: { [game]: { likes, plays, seconds } }, mine: [game] }, or null without an answer */
export const readCounts = () => get(ENDPOINTS.GAMES_COUNTS, {}, asMe(false)).then((r) => r.data ?? null, () => null);

/** { likes, mine }, or { error } with a sentence for the visitor */
export async function sendLike(game, on) {
  try {
    const { data } = await post(ENDPOINTS.GAMES_LIKE, { game, on }, asMe(true));
    if (data) return data;
  } catch (err) {
    if (err.status && err.status < 500) return { error: err.message };
  }
  return { error: navigator.onLine === false ? "You're offline, so this was not saved." : "This can't be saved right now. Try again in a minute." };
}

const PLAYED = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}${ENDPOINTS.GAMES_PLAYED}`;
/** Goes out while the page is being closed too. As plain text, because a closing page
    can't wait for the question whether JSON may be sent to another address. */
export function sendPlayed(entry) {
  const body = JSON.stringify(entry);
  if (navigator.sendBeacon?.(PLAYED, body)) return;
  fetch(PLAYED, { method: 'POST', body, keepalive: true }).catch(() => {});
}
