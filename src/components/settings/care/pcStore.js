// The PC with the graphics card: asked for while somebody looks at it. An order for it is a
// job like the ones of the server, with a log of its own; several can run at a time, one for
// each program, and none of them keeps the server from anything.
import { useSyncExternalStore } from 'react'
import { CareError, getPc, openCare, pressPc, readJob } from '../../../api/care'
import { follow } from './follow'

const EVERY = 5000, SOON = 1500, RARELY = 60_000
//   pc     the last answer of GET /admin/care/pc     error   why there is no newer one
//   jobs   id -> { lines, end, names, verb, mode, away }, the orders seen from this page
let now = { pc: null, error: null, jobs: {} }
const ears = new Set(), following = new Map()
const set = (change) => { now = { ...now, ...change }; ears.forEach((f) => f()) }
const change = (id, more) => set({ jobs: { ...now.jobs, [id]: { ...now.jobs[id], ...more } } })

const STAYS = 20_000 // what worked out is said for a while, then the state beside it says enough
const forget = (id) => { const jobs = { ...now.jobs }; delete jobs[id]; set({ jobs }) }

function watch(id, names = [], verb = null, mode = null) {
  if (!id || now.jobs[id]) return
  change(id, { lines: [], end: null, names, verb, mode, away: null })
  following.set(id, follow({
    read: (after, how) => readJob(id, after, how),
    onLine: (line) => change(id, { lines: [...now.jobs[id].lines, line], ...(line.step === 'affected' && !now.jobs[id].names.includes('script') && { names: (line.items ?? []).map((i) => i.id) }) }),
    onAway: (away) => change(id, { away }),
    onEnd: (end) => { following.delete(id); change(id, { end, away: null }); look(); if (end.end === 'done') setTimeout(forget, STAYS, id) },
    onGone: () => { following.delete(id); change(id, { end: { end: 'failed', say: 'How this ended can\'t be read any more. Look at what runs there now.' } }) },
  }))
}

let asking = null, timer = null
export function look() {
  asking ??= getPc().then((pc) => { set({ pc, error: null }); watch(pc.script?.job, ['script']); for (const p of pc.programs) watch(p.job, [p.name]) }, (error) => set({ error })).finally(() => { asking = null })
  return asking
}
function tick() {
  clearTimeout(timer)
  if (!ears.size) return
  timer = setTimeout(async () => { if (!document.hidden) await look(); tick() }, now.error && now.error.code !== 'AWAY' ? RARELY : following.size ? SOON : EVERY)
}
const anew = () => { look().then(tick) }
function subscribe(f) {
  ears.add(f)
  if (ears.size === 1) { look(); tick(); window.addEventListener('sid-vault-change', anew) }
  return () => { ears.delete(f); if (!ears.size) { clearTimeout(timer); window.removeEventListener('sid-vault-change', anew) } }
}
const usePc = () => useSyncExternalStore(subscribe, () => now)
export default usePc

/** An order without an answer may have arrived all the same. → has it turned up? */
async function find(names, old) {
  for (let i = 0; i < 20; i += 1) {
    await new Promise((go) => setTimeout(go, 3000)); await look()
    if ([...(now.pc?.programs ?? []), { ...now.pc?.script, name: 'script' }].some((p) => p.job && names.includes(p.name) && !old.has(p.job))) return true
  }
  return false
}
/** Sends an order to the PC. Throws a CareError when it can't be given. UNSURE and its `later`: as in store.js. */
export async function press(order, password) {
  if (password !== undefined) await openCare(password)
  const names = order.names ?? order.list.map((i) => i.key), old = new Set([now.pc?.script?.job, ...(now.pc?.programs.map((p) => p.job) ?? [])])
  try { const job = await pressPc(order.pc); watch(job.id, names, order.pc.do, order.pc.mode) } catch (e) { if (e.data?.job) watch(e.data.job.id, e.data.job.ids); look(); throw e.code === 'AWAY' ? new CareError('UNSURE', '', { later: find(names, old) }) : e }
  look(); tick()
}
/** The newest order that is about this program, if this page has seen one. */
export const orderOf = (jobs, name) => Object.entries(jobs).filter(([, j]) => j.names.includes(name)).map(([id, j]) => ({ id, ...j })).at(-1) ?? null
