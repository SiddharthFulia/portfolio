// What the page knows about the server, shared by Settings → Storage and Settings → Server:
// one job runs at a time, and it is the same one in both. It is asked for only while one of
// them is on show. The job goes on being followed when the tab changes, and after a reload:
// its id waits in the session, the password and its key never do.
import { useSyncExternalStore } from 'react'
import { CareError, forceJob, getCare, getJobs, hasKey, newJob, openCare, readJob } from '../../../api/care'
import { follow } from './follow'
import { sameOrder, withNames } from './rules'

const EVERY = 10_000, SOON = 3000, RARELY = 60_000 // an older server learns these routes only with its next version
const MARK = 'sid-care-job'
const remember = (id) => { try { if (id) sessionStorage.setItem(MARK, id); else sessionStorage.removeItem(MARK) } catch { /* switched off */ } }
const remembered = () => { try { return sessionStorage.getItem(MARK) } catch { return null } }

//   care   the last answer of GET /admin/care      error   why there is none, or no newer one
//   jobs   the last 50, null: not known yet
//   job    the one that runs, or ended here and is still on show     lines   what it has written
//   away   since when the server doesn't answer    gone    why the job can't be followed
//   held   why its lines can't be read right now
//   ended  how many jobs have ended here           last    the id of the newest of them
let now = { care: null, error: null, jobs: null, job: null, lines: [], away: null, held: null, gone: null, ended: 0, last: null }
const ears = new Set()
const set = (change) => { now = { ...now, ...change }; ears.forEach((f) => f()) }

let following = null, timer = null, asking = null
const running = () => !!now.job && !now.job.end && !now.gone
/** A deploy of GitHub holds the same lock, without an id and without lines: nothing to follow, only to wait for. */
const theirs = () => !running() && !!now.care?.busy && !now.care.busy.id

/** An answer asked for before the end of a job may still call it at work. Its own last line knows better. */
const over = (care, id) => (care?.busy?.id && care.busy.id === id ? { ...care, busy: null } : care)

function finish(end) {
  following?.stop(); following = null
  const { lines } = now, job = { ...now.job, end: end.end, freedBytes: end.freedBytes ?? null, code: end.code ?? null, endedAt: end.at ?? end.endedAt ?? lines.at(-1)?.at ?? null }
  set({ care: over(now.care, job.id), jobs: now.jobs?.map((j) => (j.id === job.id ? { ...j, ...job } : j)) ?? null, job, lines: end.say ? [...lines, { ...end, ok: end.ok ?? end.end === 'done' }] : lines, ended: now.ended + 1, last: job.id, away: null, held: null })
}

function watch(job) {
  if (!job.id || (now.job?.id === job.id && following)) return
  following?.stop()
  remember(job.id)
  set({ job, lines: [], away: null, held: null, gone: null })
  const mine = follow({
    read: (after, how) => readJob(job.id, after, how),
    onLine: (line) => set({ lines: [...now.lines, line] }),
    onAway: (away) => { set({ away }); if (away === null) look() },
    onHeld: (held) => set({ held }),
    onEnd: (end) => { finish(end); look() },
    onGone: (gone) => { following = null; if (gone.code === 'NO_JOB') remember(null); set({ gone }) },
  })
  following = mine
}

/** Asks how things are. Several who ask at once share one answer. */
export function look() {
  asking ??= (async () => {
    try {
      const [fresh, jobs] = await Promise.all([getCare().then(withNames), getJobs().catch(() => now.jobs)]), care = over(fresh, now.last)
      set({ care, jobs, error: null, ...(!following && { away: null }) })
      if (running()) { // its lines can't be read: the end of it stands in the list, too
        const end = now.held && jobs?.find((j) => j.id === now.job.id && j.end)
        if (end) finish(end)
      } else {
        const id = remembered()
        if (care.busy?.id) watch(care.busy)
        else if (!now.job && id) { const job = jobs?.find((j) => j.id === id); if (job) watch({ ...job, end: null }); else remember(null) }
      }
    } catch (error) { set({ error, ...(theirs() && error.code === 'AWAY' && { away: now.away ?? Date.now() }) }) } finally { asking = null }
  })()
  return asking
}
function tick() {
  clearTimeout(timer)
  if (!ears.size) return
  timer = setTimeout(async () => { if (!document.hidden && (now.away === null || !following) && now.error?.code !== 'VAULT') await look(); tick() }, now.error?.code === 'OLD' ? RARELY : theirs() || now.held ? SOON : EVERY)
}
const seen = () => { if (!document.hidden && ears.size) { following?.now(); if (now.error?.code !== 'VAULT') look() } }

function subscribe(f) {
  ears.add(f)
  if (ears.size === 1) { look(); tick(); document.addEventListener('visibilitychange', seen); window.addEventListener('online', seen) }
  return () => { ears.delete(f); if (!ears.size) { clearTimeout(timer); document.removeEventListener('visibilitychange', seen); window.removeEventListener('online', seen) } }
}
const useCare = () => useSyncExternalStore(subscribe, () => now)
export default useCare
export { hasKey }

/** Starts a job. Throws a CareError when it doesn't begin. `password`: when the key is missing or over. */
export async function begin(order, password) {
  if (password !== undefined) await openCare(password)
  const newest = (jobs) => jobs?.find((j) => j.kind === order.kind), before = newest(now.jobs)?.id
  try { watch(await newJob(order)) } catch (e) {
    const other = e.code === 'BUSY' ? e.data?.job : null
    if (other?.id) watch(other); else if (other) { set({ care: { ...now.care, busy: other } }); tick() }
    // A browser sends a request again when its connection broke, and then hears that its own job is at work.
    if (other && sameOrder(other, order)) return
    if (e.code !== 'AWAY') throw e
    // The answer may have been lost on its way: then the job runs all the same. Isn't it there yet, it may
    // still be about to begin, and the next looks find it.
    setTimeout(look, SOON)
    try {
      const [care, jobs] = await Promise.all([getCare().then(withNames), getJobs()]), job = newest(jobs)
      set({ care, jobs, error: null })
      if (job && job.id !== before) { watch({ ...job, end: null }); return }
    } catch { /* no answer to this either */ }
    throw new CareError('UNSURE', '')
  }
}
/** Stops the waiting of a normal restart. Its answer may get lost, because the server goes at once: then the job itself shows how it goes on. */
export async function force(order, password) {
  if (password !== undefined) await openCare(password)
  try { await forceJob(order.force) } catch (e) { if (e.code !== 'AWAY') throw e; following?.now(); return }
  if (now.job?.id === order.force) set({ job: { ...now.job, mode: 'force' } })
}
/** Takes a job that is over, or can't be followed, off the page. */
export function put() { following?.stop(); following = null; remember(null); set({ job: null, lines: [], away: null, held: null, gone: null }) }
/** Tries again at once. */
export function again() { following?.now(); if (now.gone) { const { job } = now; set({ job: null, gone: null }); watch({ ...job, end: null }) } return look() }
