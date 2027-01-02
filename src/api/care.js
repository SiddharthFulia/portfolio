// Looking after the server from the settings (/api/admin/care): cleaning its disk, deploying,
// restarting. Only the owner gets here, with the login of the vault. Whatever changes
// something also needs a key, for which the password is asked once more. The key lives in
// this file as long as the page is open, and nowhere else.
//
// Every refusal is a CareError { code, status, message, data, retryAfterMs }. Not through
// request.js: that one drops these, and opens the vault's window by itself, also for a
// question the page only asks in the background.
import { requireVaultUnlock } from '../contexts/VaultContext'
import { createFrameParser } from '../components/swarm/lib/sse'
import { failureIn, patiently, withKeyOfNow } from './careAnswer'

const API = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}/api`, BASE = `${API}/admin/care`
// For an answer. The server gives itself more time for some of them, so the page waits a little longer than that: it asks
// PM2, git and the disk how things are (60 s), measures every folder in the home folder (110 s), and lets a job begin (30 s).
// SILENCE: between two signs of life in a stream.
const PATIENCE = 15_000, LOOKS = 65_000, MEASURES = 115_000, BEGIN = 35_000, SILENCE = 45_000
const TOKEN = 'sid-vault-token'

export class CareError extends Error {
  constructor(code, message, more = {}) { super(message); Object.assign(this, { name: 'CareError', code, status: 0, data: null, retryAfterMs: null, ...more }) }
}

let key = null
export const hasKey = () => key !== null
/** The server doesn't take this one any more. Came a new one meanwhile, that stays. */
const dropKey = (sent = key) => { if (sent === key) key = null }

const vaultKey = () => { try { return localStorage.getItem(TOKEN) } catch { return null /* switched off */ } }
const headers = (more, mine = true) => { const token = vaultKey(); return { ...(token && { Authorization: `Bearer ${token}` }), ...(mine && key && { 'X-Care-Key': key }), ...more } }
// src/api/queues.js and src/api/orderLog.js ask in the same way, with whole paths (/admin/queues/…, /orders/…). There the vault is enough. The PC's logs (/admin/pc/…) have a whole path too, and need the second key.
const isWhole = (path) => /^\/(admin|orders)\//.test(path), urlOf = (path) => (isWhole(path) ? API : BASE) + path, needsKey = (path) => !isWhole(path) || path.startsWith('/admin/pc/')
/** The window of the vault. → true once it is open again. */
export async function openVault() {
  try { localStorage.removeItem(TOKEN); window.dispatchEvent(new Event('sid-vault-change')) } catch { /* switched off */ }
  return requireVaultUnlock()
}

const silent = () => (navigator.onLine === false ? new CareError('OFFLINE', 'This device is offline.') : new CareError('AWAY', 'The server does not answer right now.'))
async function refusal(res, sent) {
  let body = null
  try { body = await res.json() } catch { /* a page of the web server, not an answer of ours */ }
  const code = body?.code ?? (res.status === 401 ? 'VAULT' : res.status === 404 ? 'OLD' : res.status >= 502 && res.status <= 504 ? 'AWAY' : 'UNKNOWN')
  if (code === 'CARE_KEY') dropKey(sent)
  return new CareError(code === 'VAULT_REQUIRED' ? 'VAULT' : code, body?.message ?? '', { status: res.status, data: body?.data ?? null, retryAfterMs: body?.retryAfterMs ?? null })
}

/** → the answer, once the server agrees to give one. */
const send = (path, init, more) => withKeyOfNow(vaultKey, async () => {
  const sent = key
  let res
  try { res = await fetch(urlOf(path), { cache: 'no-store', ...init, headers: headers(more, needsKey(path)) }) } catch { throw silent() }
  if (!res.ok) throw await refusal(res, sent)
  return res
})

export async function once(method, path, body, patience = PATIENCE, who = null) {
  const sent = key, res = await send(path, { method, signal: AbortSignal.timeout(patience), body: body && JSON.stringify(body) }, { ...(body && { 'Content-Type': 'application/json' }), ...who })
  let got
  try { got = await res.json() } catch { throw silent() }
  const failed = failureIn(got)
  if (!failed) return got.data
  if (failed.code === 'CARE_KEY') dropKey(sent)
  throw new CareError(failed.code, failed.message, { ...failed, status: 500 })
}
/** For what the owner does: a vault that closed meanwhile is opened first. */
export async function wanted(method, path, body, patience) {
  try { return await once(method, path, body, patience) } catch (e) {
    if (e.code !== 'VAULT' || !(await openVault())) throw e
    return once(method, path, body, patience)
  }
}

export async function getCare() {
  const sent = key, care = await once('GET', '', undefined, LOOKS)
  if (sent && sent === key && care.open === null) dropKey() // its time is over, or the server was restarted
  return care
}
export const getJobs = () => once('GET', '/jobs').then((d) => (Array.isArray(d) ? d : d.jobs ?? d.items ?? []))
/** The code runner: what is there, and what its setup could put there. Each question lets a script look on the server. */
export const getJudge = () => once('GET', '/judge', undefined, LOOKS)
export const getHome = () => patiently((left) => wanted('GET', '/home', undefined, left), { most: MEASURES })
/** The second key. Was the vault closed meanwhile, the same password opens that too: nobody types it twice. */
export async function openCare(password) {
  // Too many tries of the password are something else than too many requests.
  const ask = () => once('POST', '/open', { password }).catch((e) => { if (e.code === 'TOO_MANY') e.code = 'TRIES'; throw e })
  key = (await ask().catch(async (e) => {
    if (e.code !== 'VAULT') throw e
    let res
    try { res = await fetch(`${API}/auth/vault-login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }), signal: AbortSignal.timeout(PATIENCE) }) } catch { throw silent() }
    const body = await res.json().catch(() => null)
    if (!body?.data?.token) throw new CareError(res.status === 429 ? 'TRIES' : res.status >= 500 ? 'AWAY' : 'WRONG_PASSWORD', '', { status: res.status, retryAfterMs: body?.retryAfterMs ?? null })
    try { localStorage.setItem(TOKEN, body.data.token); window.dispatchEvent(new Event('sid-vault-change')) } catch { /* switched off */ }
    return ask()
  })).key
}
/** `lookedAt` and `shown`: what stood on the page when the owner decided (rules.js). What isn't like that any more stays. */
export const newJob = ({ kind, ids, again, mode, lookedAt, shown }) => wanted('POST', '/jobs', { kind, ids, ...(again && { again: true }), ...(mode && { mode }), ...(lookedAt && { lookedAt }), ...(shown && { shown }) }, BEGIN).then((d) => d.job)
/** A normal restart that still waits for its work stops waiting. It stays the same job. */
export const forceJob = (id) => wanted('POST', `/jobs/${encodeURIComponent(id)}/force`, {}, BEGIN)
/** The PC with the graphics card, and an order for it: { do, program, mode }. */
export const getPc = () => once('GET', '/pc')
export const pressPc = (order) => wanted('POST', '/pc', order).then((d) => d.job)

/** One connection to a stream. Ends when the server or the line ends it: whoever asked for it goes on from there.
    `parser` makes events out of the text. The usual one gives their data, without their names.
    `who`: headers that say who asks, where that isn't only the vault. */
export async function listen(path, { signal, onOpen, onEvent, parser = createFrameParser, who }) {
  const ends = new AbortController(), end = () => ends.abort()
  let quiet = setTimeout(end, PATIENCE)
  signal.addEventListener('abort', end)
  try {
    const res = await send(path, { signal: ends.signal }, { Accept: 'text/event-stream', ...who })
    onOpen()
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader(), parse = parser()
    for (;;) {
      clearTimeout(quiet); quiet = setTimeout(end, SILENCE)
      const { value, done } = await reader.read()
      if (done) return
      parse(value).forEach(onEvent)
    }
  } finally { clearTimeout(quiet); signal.removeEventListener('abort', end) }
}
/** The lines of a job, from the one after `after` on (care/follow.js). */
export const readJob = (id, after, how) => listen(`/jobs/${encodeURIComponent(id)}/events?after=${after}`, how)
/** What is at work right now: the whole first, then what changes (care/workStore.js). */
export const readWork = (how) => listen('/work/live', how)
/** The lines the programs on the PC write, of all of them or of one, from the one after `after` on (care/pcLines.js). */
export const readPcLogs = ({ program, after }, how) => listen(`/admin/pc/logs?program=${encodeURIComponent(program)}${after ? `&after=${after}` : ''}`, how)
