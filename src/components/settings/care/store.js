// What the page knows about the server, shared by Settings → Storage and Settings → Server:
// one job runs at a time, and it is the same one in both. It is asked for only while one of
// them is on show. The job goes on being followed when the tab changes, and after a reload:
// its id waits in the session, the password and its key never do.
import { useSyncExternalStore } from 'react'
import { CareError, forceJob, getCare, getJobs, hasKey, newJob, openCare, readJob } from '../../../api/care'
import { follow } from './follow'
import { sameOrder, withNames, withoutEnded } from './rules'
import { letsGo } from './work'

const EVERY = 10_000, SOON = 3000, RARELY = 60_000 // an older server learns these routes only with its next version
const MARK = 'sid-care-job'
const remember = (id) => { try { if (id) sessionStorage.setItem(MARK, id); else sessionStorage.removeItem(MARK) } catch { /* switched off */ } }
const remembered = () => { try { return sessionStorage.getItem(MARK) } catch { return null } }

//   care   the last answer of GET /admin/care      error   why there is none, or no newer one
//   jobs   the last 50, null: not known yet
//   job    the one that runs, or ended here and is still on show     lines   what it has written
//   away   since when the server doesn't answer    gone    why the job can't be followed
//   held   why its lines can't be read right now
//   renewed  how often an order found out that the server is newer than the lists on show
//   askedAt  when the answer in `care` was asked for
//   ended  how many jobs have ended here           last    the id of the newest of them
let now = { care: null, askedAt: 0, error: null, jobs: null, job: null, lines: [], away: null, held: null, gone: null, ended: 0, last: null, renewed: 0 }
const ears = new Set()
const set = (change) => { now = { ...now, ...change }; ears.forEach((f) => f()) }

let following = null, timer = null, asking = null
const follows = () => !!now.job && !now.job.end && !now.gone
/** From its line 'after' on a job only listens, and the server may be at work on another one. */
const running = () => follows() && !letsGo(now.job, now.lines)
/** Does the server take no other order right now? */
export const isTaken = ({ care, job, lines, gone }) => (!!job && !job.end && !gone && !letsGo(job, lines)) || (!!care?.busy && !(care.busy.id && care.busy.id === job?.id && letsGo(job, lines)))
/** A deploy of GitHub holds the same lock, without an id and without lines: nothing to follow, only to wait for. */
const theirs = () => !running() && !!now.care?.busy && !now.care.busy.id

const over = new Set() // the ids of all jobs whose end was seen here

function finish(end) {
  following?.stop(); following = null
  const { lines } = now, job = { ...now.job, end: end.end, freedBytes: end.freedBytes ?? null, code: end.code ?? null, used: !!end.used, say: end.say ?? now.job.say, endedAt: end.at ?? end.endedAt ?? lines.at(-1)?.at ?? null }
  over.add(job.id)
  set({ care: withoutEnded(now.care, over), jobs: now.jobs?.map((j) => (j.id === job.id ? { ...j, ...job } : j)) ?? null, job, lines: end.say ? [...lines, { ...end, ok: end.ok ?? end.end === 'done' }] : lines, ended: now.ended + 1, last: job.id, away: null, held: null })
}

function watch(job) {
  if (!job.id || (now.job?.id === job.id && following)) return
  following?.stop()
  remember(job.id)
  set({ job, lines: [], away: null, held: null, gone: null })
  const mine = follow({
    read: (after, how) => readJob(job.id, after, how),
    onLine: (line) => { set({ lines: [...now.lines, line] }); if (line.step === 'after') look() }, // others may begin now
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
    const askedAt = Date.now()
    try {
      const [fresh, jobs] = await Promise.all([getCare().then(withNames), getJobs().catch(() => now.jobs)]), care = withoutEnded(fresh, over, jobs)
      set({ care, jobs, askedAt, error: null, ...(!following && { away: null }) })
      // Its lines can't be read: the end of it stands in the list, too.
      const end = follows() && now.held && jobs?.find((j) => j.id === now.job.id && j.end)
      if (end) finish(end)
      else if (!running()) {
        const id = remembered()
        if (care.busy?.id) watch(care.busy)
        else if (!now.job && id) { const job = jobs?.find((j) => j.id === id); if (job) watch({ ...job, end: null }); else remember(null) }
      }
    } catch (error) { set({ error, ...(theirs() && error.code === 'AWAY' && { away: now.away ?? Date.now() }) }) } finally { asking = null }
  })()
  return asking
}
/** An answer that is still on its way may not know yet what has just happened. */
export const lookAnew = async () => { await asking; return look() }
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

/** Looks for a job whose order got no answer: now, or for as long as it may still be about to begin. → has it turned up? */
async function find(isIt, tries = 1) {
  for (let i = 0; i < tries; i += 1) {
    if (i) await new Promise((go) => setTimeout(go, SOON))
    if (now.job && isIt(now.job)) return true // the page has found it by itself
    try {
      const [care, jobs] = await Promise.all([getCare().then(withNames), getJobs()]), job = jobs?.find(isIt)
      set({ care: withoutEnded(care, over, jobs), jobs, error: null })
      if (job) { watch({ ...job, end: null }); return true }
    } catch { /* no answer to this either */ }
  }
  return false
}
/** Starts a job. Throws a CareError when it doesn't begin. `password`: when the key is missing or over.
    UNSURE: nobody knows if it has begun. Its `later` is a promise: true as soon as the job turns up. */
export async function begin(order, password) {
  if (password !== undefined) await openCare(password)
  const old = now.jobs && new Set(now.jobs.map((j) => j.id)), isIt = (j) => sameOrder(j, order) && (old ? !old.has(j.id) : !j.end)
  try { watch(await newJob(order)) } catch (e) {
    const other = e.code === 'BUSY' ? e.data?.job : null
    if (other?.id) watch(other); else if (other) { set({ care: { ...now.care, busy: other } }); tick() }
    // A browser sends a request again when its connection broke, and then hears that its own job is at work.
    if (other && sameOrder(other, order)) return
    // The server wants to hear what the page has shown, and this list is from before it could say that.
    if (e.code === 'OLD_LOOK') { await lookAnew(); set({ renewed: now.renewed + 1 }); throw now.error ?? e }
    if (e.code !== 'AWAY') throw e
    // The answer may have been lost on its way, above all when the server goes at once: then the job runs all the same.
    if (await find(isIt)) return
    throw new CareError('UNSURE', '', { later: find(isIt, 40) })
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
