// What a visitor starts and what costs work (a film, a download, a message of the chat) goes out
// under a key. The server carries out one key once, and gives the same answer to whoever sends it again.
// So a press can be repeated without anybody getting two films for it:
//
//   - quietly, when the server was away for a moment or cut the line while it took the order
//   - by the visitor, who presses again because no answer came, also after the page was loaded anew
//
// A key belongs to one press. It is kept until an answer is there, and then a press is a new order, also
// with the same settings. Changed settings are a new order at once. Kept in sessionStorage, so each tab
// has its own: a number for what was ordered, the key and the time, nothing of what somebody wrote.
// Nothing of the browser is needed in here, so that node can test it (scripts/test-queues.mjs).

export const HEADER = 'Idempotency-Key'
const SLOT = 'sid-orders', LASTS = 30 * 60_000, MOST = 30

/* ── Keys ── */
/** 22 signs out of A-Z, a-z, 0-9 and _: also good in a job's number and for /api/ml. */
export const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/=+$/, '').replace(/\+/g, '_').replace(/\//g, '0')

/** A number for a text, the same for the same text. 53 bits, quick also for a photo of 25 MB (cyrb53). */
function sum(text, a = 0xdeadbeef, b = 0x41c6ce57) {
  for (let i = 0; i < text.length; i += 1) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
/** What of a thing tells it from another. A file isn't read for it: its name, size and date are enough. */
const wordsOf = (x) => {
  if (typeof x === 'string') return x
  if (typeof Blob !== 'undefined' && x instanceof Blob) return `file ${x.name ?? ''} ${x.size} ${x.lastModified ?? ''} ${x.type}`
  if (Array.isArray(x)) return x.map(wordsOf).join('\n')
  return JSON.stringify(x) ?? ''
}
export const markOf = (path, content) => sum(`${path}\n${wordsOf(content)}`)

let held = null // mark -> { key, at }
const read = () => {
  if (held) return held
  held = new Map()
  try { for (const [mark, one] of Object.entries(JSON.parse(sessionStorage.getItem(SLOT)) ?? {})) if (typeof one?.key === 'string' && Number.isFinite(one.at)) held.set(mark, one) } catch { /* switched off, or nothing that we wrote */ }
  return held
}
const write = () => {
  try { if (held.size) sessionStorage.setItem(SLOT, JSON.stringify(Object.fromEntries(held))); else sessionStorage.removeItem(SLOT) } catch { /* then it lasts as long as the page */ }
}
/** The key of an order that still has no answer, or a new one. */
export function keyOf(mark, now = Date.now()) {
  const all = read()
  for (const [m, { at }] of all) if (now - at > LASTS || at > now) all.delete(m)
  const key = all.get(mark)?.key ?? newKey()
  keep(mark, key, now)
  return key
}
function keep(mark, key, now) {
  const all = read() // the one that was touched last stands last
  all.delete(mark); all.set(mark, { key, at: now })
  while (all.size > MOST) all.delete(all.keys().next().value)
  write()
}
/** The key under which this will go out: for a job whose number the page makes itself. */
export const orderKey = (path, content) => keyOf(markOf(path, content))
const over = new Set() // keys that have their answer: nothing that is still under way with one of them may bring it back
/** There is an answer: the next press is a new order. */
export function settle(mark, key = read().get(mark)?.key) {
  over.add(key)
  if (read().get(mark)?.key === key) { read().delete(mark); write() }
}
const hold = (mark, key, now) => { if (!over.has(key)) keep(mark, key, now) }

/* ── Sending ── */
export const WAITS = [700, 1500, 3000, 6000]   // ms before it is looked whether the server is back
const MORE = 2                                 // how often an order goes out again
const LOST = [502, 503, 504]                   // the web server in front says so while nobody is behind it
const AT_IT = 'ORDER_BUSY', GONE = 'RESTARTED' // the first of the same key is still being taken; the last words of a server that goes

const ended = (signal) => signal.reason ?? new DOMException('The call was ended', 'AbortError')
const rest = (ms, signal) => new Promise((go, stop) => {
  const end = () => { clearTimeout(timer); stop(ended(signal)) }
  if (signal?.aborted) { stop(ended(signal)); return }
  const timer = setTimeout(() => { signal?.removeEventListener('abort', end); go() }, ms)
  signal?.addEventListener('abort', end, { once: true })
})

/** The answer with all of its body: a line that is cut in the middle of it is no answer. */
async function whole(res) {
  const body = await res.text()
  return new Response([101, 204, 205, 304].includes(res.status) ? null : body, { status: res.status, statusText: res.statusText, headers: res.headers })
}
/** 'there': the server has said how it stands, also that it refuses, or that the job was deleted since. 'busy': it is
    still taking the first one. 'lost': nobody has answered for it. 'open': something has, but not in words of ours. */
async function verdict(res) {
  if (res.ok) return ['there']
  const body = await res.clone().json().catch(() => null)
  if (body?.code === AT_IT) return ['busy', body.retryAfterMs]
  if (body?.code === GONE) return ['lost']
  const own = !!(body?.message || body?.code || body?.error || body?.retryAfterMs || res.headers.get('Retry-After'))
  return [own || res.status < 500 ? 'there' : LOST.includes(res.status) ? 'lost' : 'open']
}

/**
 * Carries out one order and gives its answer, a Response.
 *   send(headers)   sends it, with these headers as well → Response. Throws a TypeError when nobody answered, as fetch does
 *   content         what was ordered: a text, a file, or a list of both
 *   knows()         → true: the server is there and keeps keys. false: it is there and doesn't know them, then
 *                   nothing is ever sent twice. null: nobody answers
 *   useless()       nobody waits for it any more, or there is no connection
 *   patience        how long an order that is still being taken is waited for, in ms
 */
export async function order(path, content, send, { signal, knows, useless = () => false, waits = WAITS, patience = 60_000, now = Date.now, chance = Math.random } = {}) {
  const mark = markOf(path, content), key = keyOf(mark, now()), from = now()
  for (let again = 0; ;) {
    let res, lost
    try {
      res = await whole(await send({ [HEADER]: key }))
      const [how, later] = await verdict(res)
      if (how === 'there') { settle(mark, key); return res }
      if (how === 'open') { hold(mark, key, now()); return res }
      if (how === 'busy') {
        const ms = Math.min(5000, Math.max(300, later || 1000))
        if (now() - from + ms > patience || useless()) { hold(mark, key, now()); return res }
        await rest(ms, signal)
        continue
      }
    } catch (e) {
      hold(mark, key, now()) // it may have arrived
      if (!(e instanceof TypeError)) throw e // ended, or its time was up
      lost = e
    }
    // Nobody has answered. Once the server is back and knows the key, it goes out again.
    let back = null
    if (again < MORE) for (const ms of waits) {
      if (signal?.aborted || useless()) break
      await rest(ms * (0.9 + chance() * 0.2), signal)
      if (useless()) break
      back = await knows()
      if (back !== null) break
    }
    if (back === false) settle(mark, key) // a server from before: then a press is a press, as ever
    if (back) { again += 1; continue }
    if (lost) throw lost
    return res
  }
}
