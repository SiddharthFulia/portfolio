// Our own judge on the server (/api/judge). Contract: sid-be/services/judge/README.md
//
//   languagesThere(signal)                    what it can run, which versions, how long the line is
//   order(body, signal)                       → { id, position, estimateMs }
//   follow(id, { hear, again, over, signal }) every event once, also over a connection that breaks
//   cancel(id)                                the visitor doesn't want it any more; nobody waits for the answer
//
// Every refusal is a JudgeError { code, message, field, status, retryAfterMs }. Two codes are
// made here: AWAY, no answer came, and OLD, a server without this judge.
// The code of a visitor travels in the body only, never in an address, a log or an error.
import { browserKey } from '../../lib/browserKey'
import { who } from '../../lib/player/card'
import { ASIDE } from '../../lib/player/keys'

const BASE = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}/api/judge`
const PATIENCE = 15_000, SILENCE = 40_000, TRIES = 8 // the server says something at least every 15 s

export class JudgeError extends Error {
  constructor(code, message, more = {}) {
    super(message)
    Object.assign(this, { name: 'JudgeError', code, field: null, status: 0, retryAfterMs: null, ...more })
  }
}
// Who is asking, as for /api/ml: the cookie of the account and the key of this browser. Somebody who came
// in without bringing their things along left them here for later: then the key stays at home.
const waits = () => { try { return who().kind === 'player' && localStorage.getItem(`${ASIDE}guest`) !== null } catch { return false } }
const headers = (more) => ({ ...(waits() ? {} : { 'X-Client-Key': browserKey() }), ...more })
const CHANGES = { 'X-Player': '1', 'Content-Type': 'application/json' }

const silent = () => new JudgeError('AWAY', navigator.onLine === false ? 'You are offline.' : 'The server does not answer right now.')
async function refusal(res) {
  let body = null
  try { body = await res.json() } catch { /* a page of the web server, not an answer of ours */ }
  const more = { status: res.status, field: body?.field ?? null, retryAfterMs: body?.retryAfterMs ?? (Number(res.headers.get('Retry-After')) * 1000 || null) }
  if (res.status === 404 && !body?.code) return new JudgeError('OLD', 'This server has no judge yet.', more)
  return new JudgeError(body?.code ?? (res.status >= 500 ? 'AWAY' : 'UNKNOWN'), body?.message ?? 'That did not work. Try again in a moment.', more)
}
async function call(method, path, { body, signal, timeout = PATIENCE, keepalive, own = true } = {}) {
  const ends = new AbortController(), end = () => ends.abort(), late = setTimeout(end, timeout)
  if (signal?.aborted) end()
  signal?.addEventListener('abort', end)
  let res
  try {
    res = await fetch(BASE + path, { method, keepalive, cache: 'no-store', credentials: own ? 'include' : 'omit', signal: ends.signal, headers: own ? headers(method === 'GET' ? {} : CHANGES) : {}, body: body && JSON.stringify(body) })
    if (res.ok) return (await res.json()).data
  } catch {
    if (signal?.aborted) throw signal.reason
    throw silent()
  } finally { clearTimeout(late); signal?.removeEventListener('abort', end) }
  throw await refusal(res)
}

/** The same for everybody, so it says nothing about who asks. */
export const languagesThere = (signal) => call('GET', '/languages', { own: false, signal, timeout: 8000 })
export const order = (body, signal) => call('POST', '/runs', { body, signal })
export const cancel = (id) => { call('DELETE', `/runs/${encodeURIComponent(id)}`, { keepalive: true }).catch(() => { /* nobody listens any more, so it ends by itself */ }) }

/* ── What the server tells ── */
/** Text of an event stream in, { id, data } of every whole event out. */
export function eventsIn() {
  let rest = ''
  return (text) => {
    const parts = (rest + text).split(/\r?\n\r?\n/), out = []
    rest = parts.pop()
    for (const part of parts) {
      let id, data = ''
      for (const row of part.split(/\r?\n/)) { if (row.startsWith('id:')) id = Number(row.slice(3)); else if (row.startsWith('data:')) data += `${data && '\n'}${row.slice(5).replace(/^ /, '')}` }
      if (data) try { out.push({ id, data: JSON.parse(data) }) } catch { /* not for us */ }
    }
    return out
  }
}
const rest = (ms, signal) => new Promise((go, no) => {
  const t = setTimeout(go, ms)
  signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason) }, { once: true })
})
const pause = (n) => Math.min(12_000, 400 * 2 ** n) * (0.6 + Math.random() * 0.4)

/**
 * Listens until hear() gives back something else than undefined, and gives that on. What hear() throws ends it too.
 *   again()   the connection is gone for now
 *   over()    the server has ended the stream: was that all? Then not undefined, as in hear()
 */
export async function follow(id, { hear, again, over, signal }) {
  let last = 0, trouble
  for (let n = 0; n < TRIES; n++) {
    const ends = new AbortController(), end = () => ends.abort()
    let quiet = setTimeout(end, PATIENCE)
    signal?.addEventListener('abort', end)
    try {
      const res = await fetch(`${BASE}/runs/${encodeURIComponent(id)}/events${last ? `?after=${last}` : ''}`, { credentials: 'include', cache: 'no-store', signal: ends.signal, headers: headers({ Accept: 'text/event-stream' }) })
      if (!res.ok) {
        trouble = await refusal(res)
        // Too many tabs listen: it may be let in later. Everything else that is said about this run stays as it is.
        if (trouble.status < 500 && trouble.status !== 429) throw Object.assign(trouble, { final: true })
        throw trouble
      }
      const reader = res.body.getReader(), text = new TextDecoder(), read = eventsIn()
      for (;;) {
        clearTimeout(quiet)
        quiet = setTimeout(end, SILENCE)
        const { done, value } = await reader.read()
        if (done) break
        for (const { id: at, data } of read(text.decode(value, { stream: true }))) {
          if (at > 0) { if (at <= last) continue; last = at }
          n = 0
          let out
          try { out = hear(data) } catch (e) { end(); throw Object.assign(e, { final: true }) }
          if (out !== undefined) { end(); return out }
        }
      }
    } catch (e) {
      if (signal?.aborted) throw signal.reason
      if (e.final) throw e
    } finally { clearTimeout(quiet); signal?.removeEventListener('abort', end) }
    const out = over?.()
    if (out !== undefined) return out
    again?.()
    await rest(Math.max(trouble?.retryAfterMs ?? 0, pause(n)), signal)
    trouble = null
  }
  throw silent()
}
