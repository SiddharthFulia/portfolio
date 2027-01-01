// Is the GPU worker on? One answer per tab, shared by everything that shows it.
//
//   'local'     the RTX 5090 PC: is it on at all?           GET /api/ai-video/providers
//   'picture'…  does its program for that work run?         same answer, the kinds: lib/pcWork.js
//   'cloud'     the rented GPU (role "worker" there)        same answer
//   'zsky'      the ZSky service: does it take our key?     same answer
//   'sentinel'  the 5090's live link for Sentinel           GET /api/sentinel/status
//
// Each address has one timer, running only while something on screen needs it
// and the tab is visible. Read it with hooks/useWorkerStatus.js.
import { getVideoProviders } from '../api/ai'
import { get } from '../api/request'
import { ENDPOINTS } from '../api/endpoints'
import { WORK, statesOf } from './pcWork'

const EVERY = 15_000        // the server calls a worker online for 30 s after its last sign of life
const RETRY = 4_000         // first retry after a failed request
const FRESH = 20_000        // an older answer is not shown again, we check first
const MISSES = 2            // failed requests in a row before "unknown"
const HOLD = 350            // "checking" stays at least this long, so it never blinks
const BUSY_FOR = 5 * 60_000 // a job that says nothing for this long no longer counts as a sign of life

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const CHECKING = { status: 'checking', known: null, busy: false, pcOn: false }

function createFeed(sources, load) {
  const raw = {}                 // source → { status, known, pcOn }; known = last real answer, pcOn = offline, but only its program is missing
  const shown = {}               // source → snapshot handed to React
  const jobs = {}                // source → Map(token → expiry timer)
  const listeners = new Set()
  let timer = null, loading = false, misses = 0
  let answeredAt = 0, checkingSince = Date.now(), version = 0

  for (const s of sources) { raw[s] = { status: 'checking', known: null, pcOn: false }; shown[s] = CHECKING; jobs[s] = new Map() }

  const publish = () => {
    let changed = false
    for (const s of sources) {
      const busy = jobs[s].size > 0 || (s === 'local' && WORK.some((k) => jobs[k]?.size))
      // A job reporting progress proves the worker is on, even if it is too busy to say so.
      const next = busy ? { status: 'online', known: 'online', busy, pcOn: false } : { ...raw[s], busy }
      const was = shown[s]
      if (was.status !== next.status || was.known !== next.known || was.busy !== next.busy || was.pcOn !== next.pcOn) { shown[s] = next; changed = true }
    }
    if (changed) listeners.forEach((fn) => fn())
  }

  const setAll = (status) => { for (const s of sources) raw[s] = { ...raw[s], status } }

  const learn = (answer) => {
    for (const s of sources) if (s in answer) { const status = answer[s] === 'idle' ? 'offline' : answer[s]; raw[s] = { status, known: status, pcOn: answer[s] === 'idle' } }
    answeredAt = Date.now()
    misses = 0
  }

  const recheck = () => {
    setAll('checking')
    checkingSince = Date.now()
  }

  const schedule = (ms) => {
    clearTimeout(timer)
    timer = listeners.size && !document.hidden ? setTimeout(poll, ms) : null
  }

  async function poll() {
    if (loading || document.hidden) return
    clearTimeout(timer)
    loading = true
    const asked = version
    const answer = await load().catch(() => null)
    if (sources.some((s) => raw[s].status === 'checking')) await wait(HOLD - (Date.now() - checkingSince))
    loading = false
    if (document.hidden) return               // the return to the tab asks again
    if (asked === version) {                  // a pushed status is newer than this answer
      if (answer) learn(answer)
      else if (++misses >= MISSES) setAll('unknown')
      publish()
    }
    schedule(misses === 1 ? RETRY : EVERY)
  }

  const onVisible = () => {
    if (document.hidden) { clearTimeout(timer); return }
    if (Date.now() - answeredAt > FRESH) { recheck(); publish() }
    poll()
  }

  return {
    read(source) {
      // First look after a while away: start from "checking", not from an old answer.
      if (!listeners.size && !jobs[source].size && answeredAt && Date.now() - answeredAt > FRESH) {
        recheck()
        for (const s of sources) shown[s] = { ...raw[s], busy: false }
        answeredAt = 0
      }
      return shown[source]
    },
    subscribe(fn) {
      if (!listeners.size) {
        document.addEventListener('visibilitychange', onVisible)
        if (raw[sources[0]].status === 'checking') checkingSince = Date.now()
        const age = Date.now() - answeredAt
        listeners.add(fn)
        if (age > EVERY) poll()
        else schedule(EVERY - age)
      } else listeners.add(fn)
      return () => {
        listeners.delete(fn)
        if (listeners.size) return
        clearTimeout(timer)
        document.removeEventListener('visibilitychange', onVisible)
      }
    },
    push(source, online) {
      version++
      learn({ [source]: online ? 'online' : 'offline' })
      publish()
    },
    /** A job on this worker showed life. Returns a function that ends it. */
    working(source, token) {
      const end = (alive) => {
        if (!jobs[source].has(token)) return
        clearTimeout(jobs[source].get(token))
        jobs[source].delete(token)
        // It was at work a moment ago: ask again soon rather than fall back to an old "offline".
        if (alive && !jobs[source].size && raw[source].status !== 'online') {
          raw[source] = { status: 'online', known: 'online', pcOn: false }
          version++
          schedule(8_000)
        }
        publish()
      }
      clearTimeout(jobs[source].get(token))
      jobs[source].set(token, setTimeout(() => end(false), BUSY_FOR))
      publish()
      return end
    },
  }
}

const queue = createFeed(['local', 'cloud', 'zsky', ...WORK], async () => {
  const { data } = await getVideoProviders()
  return data ? statesOf(data) : null
})

const sentinel = createFeed(['sentinel'], async () => {
  const res = await get(ENDPOINTS.SENTINEL_STATUS, {}, { timeout: 6000, once: true })
  if ((res?.data ?? res)?.workerOnline) return { sentinel: 'online' }
  // Live pictures need the open link itself. Is the PC on without it, then the words say so.
  const { data } = await getVideoProviders()
  return { sentinel: data?.pc?.on ? 'idle' : 'offline' }
})

export const feedFor = (source) => (source === 'sentinel' ? sentinel : queue)

/** The live socket knows before the next poll does. */
export const pushWorkerStatus = (source, online) => feedFor(source).push(source, online)

/** What runs this video job? null when none of my machines does (hosted service). */
export const workerForProvider = (provider) =>
  (provider === 'local' || provider === 'optimized' ? 'video' : provider === 'worker' ? 'cloud' : null)
