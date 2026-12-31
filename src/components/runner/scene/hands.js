// The carved hands as geometry, made beside the page: hands() → { bowl, reach, far }; far: the bowl again, coarse.
import { BufferAttribute, BufferGeometry, TorusGeometry } from 'three'
import kit from './kit'

const NAMES = ['bowl', 'reach', 'far']

// a band of gold round the wrist
const cuff = () => {
  const b = kit()
  b.look('#ffc27a', { glow: 0.5, gloss: 1 }).turned(0.01, 0, 0.02, [[0.115, -0.47], [0.142, -0.46], [0.137, -0.41], [0.137, -0.37], [0.142, -0.32], [0.115, -0.31]], 28)
  for (const y of [-0.49, -0.29]) b.look('#ffc06a', { glow: 1.5 }).add(new TorusGeometry(0.139, 0.009, 6, 28), 0.01, y, 0.02, { turn: [Math.PI / 2, 0, 0] })
  return b.done()
}

const build = ({ position, normal, shade, index }) => {
  const g = new BufferGeometry(), n = shade.length, extra = cuff(), more = extra.attributes.position.count, total = n + more
  const put = (name, own) => { const all = new Float32Array(total * 3); all.set(own); all.set(extra.attributes[name].array, n * 3); g.setAttribute(name, new BufferAttribute(all, 3)) }
  const color = new Float32Array(n * 3), look = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { color.fill(0.22 + 0.78 * shade[i] ** 0.8, i * 3, i * 3 + 3); look[i * 3 + 1] = 0.55 }
  put('position', position); put('normal', normal); put('color', color); put('look', look)
  const all = new Uint32Array(index.length + more)
  all.set(index)
  for (let i = 0; i < more; i++) all[index.length + i] = n + i
  g.setIndex(new BufferAttribute(all, 1))
  g.computeBoundingSphere()
  return g
}

/** The same hand on the other side. */
export function mirrored(g) {
  const m = g.clone(), p = m.attributes.position.array, n = m.attributes.normal.array, i = m.index.array
  for (let k = 0; k < p.length; k += 3) { p[k] = -p[k]; n[k] = -n[k] }
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]
  return m
}

const here = async () => { const { default: carve } = await import('./hand'); return NAMES.map((n) => [n, carve(n)]) }
const beside = () => new Promise((done, fail) => {
  const worker = new Worker(new URL('./hand.worker.js', import.meta.url), { type: 'module' }), got = []
  worker.onerror = () => { worker.terminate(); fail() }
  worker.onmessage = ({ data }) => { got.push([data.name, data.hand]); if (got.length === NAMES.length) { worker.terminate(); done(got) } }
  NAMES.forEach((n) => worker.postMessage(n))
})

let made = null
export default function hands() {
  made ??= (async () => beside())().catch(here)
  return made.then((list) => Object.fromEntries(list.map(([n, h]) => [n, build(h)])))
}
