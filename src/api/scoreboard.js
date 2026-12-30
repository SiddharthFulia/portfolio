// The scoreboards of the games. A browser is known to the server by a random key
// it makes when it first puts something on a board; only its hash is kept there.
import { del, get, post } from './request';
import { ENDPOINTS } from './endpoints';

const KEY = 'codex.board.key';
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
const asMe = (make) => { const key = browserKey(make); return { timeout: 9000, headers: key ? { 'X-Client-Key': key } : {} }; };

const AWAY = "The scoreboard can't be reached right now.";
// An answer that says no carries a sentence for the visitor. No answer has none.
async function ask(what) {
  try {
    const { data } = await what();
    return data ? { data } : { error: AWAY, away: true };
  } catch (err) {
    return err.status && err.status < 500 ? { error: err.message } : { error: AWAY, away: true };
  }
}

export const readBoard = ({ game, difficulty, level, span }) => ask(() => get(ENDPOINTS.GAMES_BOARD, { game, difficulty, level, span }, asMe(false)));
export const sendScore = (entry) => ask(() => post(ENDPOINTS.GAMES_BOARD, entry, asMe(true)));
export const removeMyLines = () => ask(() => del(ENDPOINTS.GAMES_BOARD, asMe(true)));
