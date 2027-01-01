// What the library asks the server (/api/algo): stars, what somebody has solved, their
// runs. Contract: sid-be/services/algo/README.md
//
// Every refusal is an AlgoError { code, message, status, retryAfterMs }. Two of its codes
// are made here: AWAY, no answer came, and OLD, a server that doesn't know these routes yet.
// Code of a visitor travels in the body only, never in an address, a log or an error.
import { browserKey, hasKey } from '../../lib/browserKey'
import { who } from '../../lib/player/card'
import { ASIDE } from '../../lib/player/keys'

const BASE = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}/api/algo`

export class AlgoError extends Error {
  constructor(code, message, more = {}) {
    super(message)
    Object.assign(this, { name: 'AlgoError', code, status: 0, retryAfterMs: null, ...more })
  }
}

/* Who is asking: the cookie of the account and the key of this browser, as for /api/ml. What a
   guest has here goes to the account with the first request that brings both. Somebody who came
   in without bringing their things along left them for later: then the key stays at home. */
const waits = () => { try { return who().kind === 'player' && localStorage.getItem(`${ASIDE}guest`) !== null } catch { return false } }

async function call(method, path, { body, signal, timeout = 15_000, cache = 'no-store', keepalive, open = false } = {}) {
  const more = method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-Player': '1' }
  const own = !open && (method === 'GET' ? hasKey() : true) && !waits() ? { 'X-Client-Key': browserKey() } : {}
  let res
  try {
    res = await fetch(BASE + path, {
      method, credentials: open ? 'omit' : 'include', cache, keepalive, headers: { ...own, ...more }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
      signal: signal ? AbortSignal.any?.([signal, AbortSignal.timeout(timeout)]) ?? signal : AbortSignal.timeout(timeout),
    })
  } catch {
    if (signal?.aborted) throw signal.reason
    throw new AlgoError('AWAY', navigator.onLine === false ? 'You are offline.' : 'The server does not answer right now.')
  }
  let answer = null
  try { answer = await res.json() } catch { /* a page of the web server, not an answer of ours */ }
  if (res.ok && answer?.status) return answer.data
  const { code, message, retryAfterMs } = answer ?? {}
  if (res.status === 404 && !code) throw new AlgoError('OLD', 'This is not possible here yet.', { status: 404 })
  throw new AlgoError(code ?? (res.status >= 500 ? 'AWAY' : 'UNKNOWN'), message ?? 'That did not work. Try again in a moment.', { status: res.status, retryAfterMs: retryAfterMs ?? (Number(res.headers.get('Retry-After')) * 1000 || null) })
}
const at = encodeURIComponent
// The server writes the names of languages out, the page has short ones (code/languages.js).
const LANG = { javascript: 'js', typescript: 'ts' }, langHere = (id) => LANG[id] ?? id
const runHere = (run) => ({ ...run, lang: langHere(run.lang) })
const mineHere = (mine) => ({ ...mine, solved: mine.solved.map((s) => ({ ...s, ...(s.lang && { lang: langHere(s.lang) }), ...(s.langs && { langs: s.langs.map(langHere) }) })) })
const query = (o) => { const q = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString(); return q && `?${q}` }

/** { stars: { slug: n }, solved: { slug: n } }, the same for everybody. The browser asks with its ETag.
    `open`: without cookie and key, because nobody has to say who they are. It is also how a server without these
    routes is known: its 404 doesn't allow cookies, and the browser would show no answer at all. */
export const getCounts = () => call('GET', '/counts', { cache: 'no-cache', open: true })
/** { stars: [{ slug, at }], solved: [{ slug, at, lang, langs, ms }], tried: [{ slug, at, runs }] } */
export const getMine = () => call('GET', '/mine').then(mineHere)
/** What was solved before the server kept it. The answer is the same as of getMine(). */
export const bringSolved = (solved) => call('PUT', '/mine/solved', { body: { solved } }).then(mineHere)
/** { starred, count }: the number of everybody after this press. */
export const putStar = (slug, on) => call(on ? 'PUT' : 'DELETE', `/stars/${at(slug)}`)

/** → { id }. `ms` in milliseconds, `memory` in bytes. */
export const sendRun = (run) => call('POST', '/runs', { body: run })
/** { runs, next, total }; `next` goes back as `after`. */
export const listRuns = (where, signal) => call('GET', `/runs${query(where)}`, { signal }).then((d) => ({ ...d, runs: d.runs.map(runHere) }))
/** One run with its code and error; code is null when it is no longer kept. */
export const getRun = (id, signal) => call('GET', `/runs/${at(id)}`, { signal }).then((d) => runHere(d.run))
/** What is gone already counts as deleted: the first answer may have been lost. */
export const deleteRun = (id) => call('DELETE', `/runs/${at(id)}`).catch((e) => { if (e.code === 'NOT_FOUND') return { deleted: true }; throw e })
/** what: some of 'runs', 'solved', 'stars' → { deleted: { runs, solved, stars } } */
export const deleteMine = (what) => call('DELETE', '/mine', { body: { sure: true, what } })
/** { days: [{ day: '2027-01-01', runs, accepted }] }, only days with something. */
export const getDays = (weeks) => call('GET', `/mine/days${query({ weeks, offset: -new Date().getTimezoneOffset() })}`)
