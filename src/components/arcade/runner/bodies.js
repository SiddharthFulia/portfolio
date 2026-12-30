// The modelled bodies: made beside the page, once each, and kept until the page
// is left. body(id) → a promise of { geometry, bind, strings, loose, tips, round }.
import { BufferAttribute, BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three'

const made = new Map(), waiting = new Map()
let worker = null, broken = false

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

const here = async (id) => { const { default: model } = await import('./people'); return model(id) }
const fail = () => {
  broken = true
  worker?.terminate()
  worker = null
  for (const [id, done] of waiting) here(id).then(done)
  waiting.clear()
}
const ask = (id) => new Promise((done) => {
  if (!worker && !broken) {
    try {
      worker = new Worker(new URL('./bodies.worker.js', import.meta.url), { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        waiting.get(data.id)?.(data.body)
        waiting.delete(data.id)
        if (!waiting.size) { worker.terminate(); worker = null }
      }
    } catch { broken = true }
  }
  if (broken) { here(id).then(done); return }
  waiting.set(id, done)
  worker.postMessage(id)
})

export default function body(id) {
  if (!made.has(id)) made.set(id, ask(id).then(unpack))
  return made.get(id)
}
