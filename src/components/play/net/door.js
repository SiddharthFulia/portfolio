// Where the rooms are and how a browser comes in: for the line of the tab (link.js)
// and for the one look from outside (waiting.js).
export const API = import.meta.env.VITE_BE_URL || 'http://localhost:4001', ADDRESS = import.meta.env.VITE_ROOMS_URL || API.replace(/^http/, 'ws')
const KEY = 'sid-play-key'

export const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')

let key = null
export function browserKey() {
  if (key) return key
  try { key = localStorage.getItem(KEY) } catch { /* private mode */ }
  if (!key) {
    key = newKey()
    try { localStorage.setItem(KEY, key) } catch { /* lasts until the tab closes */ }
  }
  return key
}

/** Says whom a connection counts for. A new one every time: it is good for a minute. */
export async function ticket(ms = 4000) {
  const res = await fetch(`${API}/api/rooms/ticket`, { cache: 'no-store', signal: AbortSignal.timeout(ms) })
  if (!res.ok) throw Object.assign(new Error('no ticket'), { line: res.status === 429 ? 'busy' : undefined })
  return (await res.json()).data.ticket
}
