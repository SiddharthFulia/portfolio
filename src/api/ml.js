// Training on the server and on the graphics card (/api/ml). Contract: sid-be/services/ml/README.md
//
// Every refusal is an MlError { code, message, field, status, retryAfterMs, data }, and
// src/ml/ui/flow/words.js has the words and the way out for each code. Not through
// request.js: that one drops these fields, sends no cookie and opens the vault's window.
// Rows of a visitor travel in the body only, never in an address, a log or an error.
import { browserKey } from '../lib/browserKey'
import { who } from '../lib/player/card'
import { ASIDE } from '../lib/player/keys'
import { createFrameParser } from '../components/swarm/lib/sse'
import { squeeze } from '../ml/ui/run/pack.js'

const BASE = `${import.meta.env.VITE_BE_URL || 'http://localhost:4001'}/api/ml`
const PATIENCE = 20_000, LONG = 180_000 // an answer, and an answer to something large

export class MlError extends Error {
  constructor(code, message, more = {}) {
    super(message)
    Object.assign(this, { name: 'MlError', code, field: null, status: 0, retryAfterMs: null, data: null, ...more })
  }
}

/* ── Who is asking ── the cookie of the account, and the key of this browser. Somebody who
   came in without bringing their things along left them here for later: then the key stays
   at home, or the account would take them. */
const waits = () => { try { return who().kind === 'player' && localStorage.getItem(`${ASIDE}guest`) !== null } catch { return false } }
const headers = (more) => ({ ...(waits() ? {} : { 'X-Client-Key': browserKey() }), ...more })

/* ── Requests ── */
const rest = (ms, signal) => new Promise((go, no) => {
  const t = setTimeout(go, ms)
  signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason) }, { once: true })
})
/** The n-th pause: longer each time, and never the same for two people. */
export const pauseOf = (n, { first = 600, most = 20_000 } = {}) => Math.min(most, first * 2 ** n) * (0.5 + Math.random() * 0.5)

const silent = () => (navigator.onLine === false
  ? new MlError('OFFLINE', 'This device is offline.')
  : new MlError('AWAY', 'The server does not answer right now.'))

async function refusal(res) {
  let body = null
  try { body = await res.json() } catch { /* a page of the web server, not an answer of ours */ }
  const seconds = Number(res.headers.get('Retry-After'))
  const code = body?.code ?? ({ 413: 'TOO_LARGE', 429: 'RATE_MINUTE', 502: 'ASLEEP', 503: 'ASLEEP', 504: 'ASLEEP' })[res.status] ?? (res.status >= 500 ? 'SERVER' : 'UNKNOWN')
  return new MlError(code, body?.message ?? 'The server had a problem. Try again in a moment.', {
    status: res.status, field: body?.field ?? null, data: body?.data ?? null, retryAfterMs: body?.retryAfterMs ?? (seconds > 0 ? seconds * 1000 : null),
  })
}
// Nothing of ours has looked at the request yet, so it may go out again.
const PASSING = new Set(['AWAY', 'ASLEEP'])

async function once(method, path, { json, bytes, zipped, more, signal, timeout, raw }) {
  const body = bytes ?? (json === undefined ? undefined : JSON.stringify(json))
  const kind = method === 'GET' ? {} : { 'X-Player': '1', 'Content-Type': bytes ? 'application/octet-stream' : 'application/json', ...(zipped ? { 'Content-Encoding': 'gzip' } : {}) }
  const ends = new AbortController(), end = () => ends.abort(), late = setTimeout(end, timeout)
  if (signal?.aborted) end()
  signal?.addEventListener('abort', end)
  let res
  try {
    res = await fetch(BASE + path, { method, body, credentials: 'include', cache: 'no-store', signal: ends.signal, headers: headers({ ...kind, ...more }) })
    if (res.ok) return raw ? await res.arrayBuffer() : (await res.json()).data
  } catch {
    if (signal?.aborted) throw signal.reason
    throw silent()
  } finally { clearTimeout(late); signal?.removeEventListener('abort', end) }
  throw await refusal(res)
}
/** `tries`: how often it may go out. Whatever can be asked twice without harm is asked three times. */
async function call(method, path, how = {}) {
  const { tries = method === 'POST' ? 1 : 3, timeout = how.bytes || how.raw ? LONG : PATIENCE, signal } = how
  for (let n = 0; ; n += 1) {
    try { return await once(method, path, { ...how, timeout }) } catch (e) {
      if (!(e instanceof MlError) || !PASSING.has(e.code) || n + 1 >= tries) throw e
      await rest(pauseOf(n), signal)
    }
  }
}
const send = async (method, path, bytes, how = {}) => { const s = await squeeze(bytes); return call(method, path, { ...how, bytes: s.bytes, zipped: s.gzip }) }
const at = encodeURIComponent
/** What is gone already counts as deleted: the first answer may have been lost. */
const drop = (path) => call('DELETE', path).catch((e) => { if (e.code === 'NOT_FOUND') return { deleted: true }; throw e })
const query = (o = {}) => { const q = new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString(); return q && `?${q}` }

export const getStatus = (signal) => call('GET', '/status', { tries: 1, timeout: 8000, signal })
export const getSets = () => call('GET', '/sets').then((d) => d.items)

/** A word for one order (`request` in the run): the same order twice is one run, also when the first answer got lost. */
export const orderId = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
/** A new run: `run` as JSON, or `bytes`, a pack whose head has it (run/pack.js). */
export const newRun = ({ run, bytes }, { signal } = {}) => (bytes ? send('POST', '/runs', bytes, { signal, tries: 3 }) : call('POST', '/runs', { signal, tries: 3, json: run })).then((d) => d.run)
export const listRuns = (where, signal) => call('GET', `/runs${query(where)}`, { signal })
export const getRun = (id, signal) => call('GET', `/runs/${at(id)}`, { signal }).then((d) => d.run)
export const compareRuns = (ids) => call('GET', `/runs/compare${query({ ids: ids.join(',') })}`)
export const stopRun = (id) => call('POST', `/runs/${at(id)}/stop`, { tries: 3 }).then((d) => d.run)
/* Only a run that reads a file can rest. To go on, the same file has to be there again: `print` says which one it is. */
export const pauseRun = (id) => call('POST', `/runs/${at(id)}/pause`).then((d) => d.run)
export const resumeRun = (id, print) => call('POST', `/runs/${at(id)}/resume`, { json: print ? { print } : {} }).then((d) => d.run)
/** To the line of another place. What it had learned begins anew there. */
export const moveRun = (id, where) => call('POST', `/runs/${at(id)}/move`, { json: { where } }).then((d) => d.run)
/** One piece of a file. Order, retries and gzip are the business of src/ml/data/send.js. */
export const putPiece = (id, pass, part, bytes, { gzip, check, signal } = {}) => call('PUT', `/runs/${at(id)}/pieces/${pass}/${part}`, { bytes, zipped: gzip, signal, tries: 1, timeout: 95_000, more: { 'X-Piece-Sum': check } })
export const nameRun = (id, name) => call('PATCH', `/runs/${at(id)}`, { json: { name } }).then((d) => d.run)
export const deleteRun = (id) => drop(`/runs/${at(id)}`)
export const getRunModel = (id, signal) => call('GET', `/runs/${at(id)}/model`, { signal, timeout: LONG })

export const listModels = (where, signal) => call('GET', `/models${query(where)}`, { signal })
export const getModel = (id, signal) => call('GET', `/models/${at(id)}`, { signal, timeout: LONG })
export const nameModel = (id, name) => call('PATCH', `/models/${at(id)}`, { json: { name } }).then((d) => d.model)
export const deleteModel = (id) => drop(`/models/${at(id)}`)

/** A data set from its pack (run/pack.js): { n, d, type, name, source, columns, recipe } and the numbers. */
export const newDataset = (bytes, { signal } = {}) => send('POST', '/datasets', bytes, { signal }).then((d) => d.dataset)
export const listDatasets = (where, signal) => call('GET', `/datasets${query(where)}`, { signal })
export const getDataset = (id, signal) => call('GET', `/datasets/${at(id)}`, { signal }).then((d) => d.dataset)
export const getRows = (id, signal) => call('GET', `/datasets/${at(id)}/rows`, { signal, raw: true })
export const changeDataset = (id, change) => call('PATCH', `/datasets/${at(id)}`, { json: change }).then((d) => d.dataset)
export const deleteDataset = (id) => drop(`/datasets/${at(id)}`)

/** How much there is of this visitor: { runs, datasets, models, bytes, maxBytes, atWork, most } */
export const getMine = (signal) => call('GET', '/mine', { signal })
/** All of it at once, what is at work is ended first -> { runs, datasets, models, bytes } that were there. */
export const deleteMine = () => call('DELETE', '/mine', { json: { sure: true }, timeout: LONG }).then((d) => d.deleted)

/* ── Streams ── */
const SILENCE = 45_000 // a heartbeat comes well inside this
/** Reads one stream of events until it ends, breaks or falls silent. A refusal is thrown as an MlError. */
async function read(path, { end, onOpen, onEvent }) {
  let quiet = setTimeout(() => end.abort(), SILENCE)
  try {
    const res = await fetch(BASE + path, { credentials: 'include', cache: 'no-store', signal: end.signal, headers: headers({ Accept: 'text/event-stream' }) })
    if (!res.ok) throw await refusal(res)
    onOpen?.()
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader(), parse = createFrameParser()
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return
      clearTimeout(quiet); quiet = setTimeout(() => end.abort(), SILENCE)
      for (const event of parse(value)) { if (end.signal.aborted) return; onEvent(event) }
    }
  } finally { clearTimeout(quiet) }
}
/** The live state of the places and of the own runs (ui/flow/status.js), once: who wants more opens it again. `end`: an AbortController. */
export const readLive = (end, onEvent) => read('/live', { end, onEvent })

/* ── Following a run ── */
const OVER = new Set(['run.done', 'run.failed', 'run.stopped'])

/**
 * Every event of a run in order, until it is over. A stream that drops goes on where it stopped,
 * with pauses that grow; being online again ends a pause at once.
 *   onEvent(event)   onLink('open' | 'lost' | 'full': all streams are taken)   onGone(error): it can't be read any more
 * → { stop() }
 */
export function followRun(id, { after = 0, onEvent, onLink, onGone }) {
  let seq = after, over = false, turn = 0, open = null, wake = null
  const wait = (ms) => new Promise((go) => {
    const done = () => { clearTimeout(t); window.removeEventListener('online', done); wake = null; go() }
    const t = setTimeout(done, ms)
    window.addEventListener('online', done)
    wake = done
  })
  const hear = (event) => {
    if (over) return
    turn = 0
    // A place in the line and the pieces that are wanted have no number: only the newest counts.
    if (event.seq) { if (event.seq <= seq) return; seq = event.seq }
    onEvent(event)
    if (OVER.has(event.type)) { over = true; open.abort() }
  }
  (async () => {
    while (!over) {
      let more = 0, full = false
      open = new AbortController()
      try { await read(`/runs/${at(id)}/events${query({ after: seq })}`, { end: open, onOpen: () => onLink?.('open'), onEvent: hear }) } catch (e) {
        if (over) return
        if (e instanceof MlError && e.status >= 400 && e.status < 500 && e.status !== 429) { over = true; onGone?.(e); return }
        more = e.retryAfterMs ?? 0; full = e.code === 'BUSY'
      }
      if (over) return
      if (full) onLink?.('full')
      else if (turn > 0) onLink?.('lost') // the first time nobody has to know
      await wait(Math.max(more, pauseOf(turn, { first: 400 })))
      turn += 1
    }
  })()
  return { stop() { over = true; open?.abort(); wake?.() } }
}
