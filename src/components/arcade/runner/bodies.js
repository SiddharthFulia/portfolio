// The modelled bodies: made beside the page, once each, and kept until the page
// is left. body(id) → a promise of { geometry, bind, strings, loose, tips, round }.
import { BufferAttribute, BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three'

const made = new Map()

const Z = new Vector3(0, 0, 1), one = new Vector3(1, 1, 1)
function unpack({ bind, strings, loose, tips, round, index, ...parts }) {
  const geometry = new BufferGeometry()
  for (const [name, list] of Object.entries(parts)) geometry.setAttribute(name, new BufferAttribute(list, { rest: 4, skinIndex: 4, skinWeight: 4 }[name] ?? 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return {
    geometry, strings, loose, tips, round,
    bind: bind.map(([x, y, z, turn, size]) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(Z, turn), size ? new Vector3(...size) : one)),
  }
}

// One body is half a second of work and more on a slow device, and a match needs up to
// eight at once: a few workers share them, and one core stays free for the page.
const MOST = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))
const jobs = [], busy = new Map() // what nobody has begun, and each worker with what it is at
let broken = false
const here = async (id) => { const { default: model } = await import('./people'); return model(id) }
const fail = () => {
  broken = true
  const left = [...busy.values(), ...jobs.splice(0)]
  for (const worker of busy.keys()) worker.terminate()
  busy.clear()
  for (const { id, done } of left) here(id).then(done)
}
const next = (worker) => {
  const job = jobs.shift()
  if (!job) { busy.delete(worker); worker.terminate(); return }
  busy.set(worker, job)
  worker.postMessage(job.id)
}
const hire = () => {
  const worker = new Worker(new URL('./bodies.worker.js', import.meta.url), { type: 'module' })
  worker.onerror = fail
  worker.onmessage = ({ data }) => { const { done } = busy.get(worker); next(worker); done(data.body) }
  return worker
}
const ask = (id) => new Promise((done) => {
  if (broken) { here(id).then(done); return }
  jobs.push({ id, done })
  if (busy.size < MOST) try { next(hire()) } catch { fail() }
})

export default function body(id) {
  if (!made.has(id)) made.set(id, ask(id).then(unpack))
  return made.get(id)
}
