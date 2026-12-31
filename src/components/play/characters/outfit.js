// The body of a look, ready for a scene: the runners' figure with other colours,
// with a hat and a bag of another kind or none.
//
//   const o = wear(look, cheap)      o.ready: a promise of { geometry, bind, strings, loose, round }
//   o.release()               when nobody shows it any more
//
// Everything stays one mesh, so a dressed figure costs one draw call. Looks with
// the same person, hat and bag share all but their colours.
import { BufferAttribute, BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import body from '../../arcade/runner/bodies'
import { rgb } from '../../arcade/runner/build'
import { FOLK } from '../../arcade/runner/folk'
import { BONES, joints } from '../../arcade/runner/joints'
import { PEOPLE, colourOf } from '../shared/look.js'
import partsOf, { PART, WEARS } from './parts'

const SIZE = { position: 3, normal: 3, color: 3, surf: 3, rest: 4, skinIndex: 4, skinWeight: 4 }
const KEPT = 14 // bodies nobody shows at the moment

// ── sewing beside the page ──────────────────────────────────────────
let worker = null, broken = false, count = 0
const waiting = new Map()
const here = async (job) => { const { default: sew } = await import('./wardrobe'); return sew(job) }
const fail = () => {
  broken = true
  worker?.terminate()
  worker = null
  for (const { job, done } of waiting.values()) here(job).then(done)
  waiting.clear()
}
const ask = (job) => new Promise((done) => {
  if (!worker && !broken) {
    try {
      worker = new Worker(new URL('./sewing.worker.js', import.meta.url), { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data }) => {
        waiting.get(data.n)?.done(data.piece)
        waiting.delete(data.n)
        if (!waiting.size) { worker.terminate(); worker = null }
      }
    } catch { broken = true }
  }
  if (broken) { here(job).then(done); return }
  const n = ++count
  waiting.set(n, { job, done })
  worker.postMessage({ ...job, n })
})
const pieces = new Map()
export const piece = (job) => {
  const key = `${job.who} ${job.kind} ${job.id ?? ''}`
  if (!pieces.has(key)) pieces.set(key, ask(job))
  return pieces.get(key)
}

// ── from pieces to one body ─────────────────────────────────────────
const COVERS = new Set(['beanie', 'cap', 'topper', 'wizard'])
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// How far the hair reaches where a crown would sit, and how high; on a head of normal size.
function fitOf(who, J, list) {
  let ring = 0, tall = 0
  for (const { P, part, wears } of list) for (let i = 0; i < part.length; i++) {
    if (part[i] !== PART.hair || wears[i]) continue
    const x = (P[i * 3] - J.skull[0]) / J.big, y = (P[i * 3 + 1] - J.skull[1]) / J.big, z = (P[i * 3 + 2] - J.skull[2]) / J.big
    const r = Math.hypot(x, z)
    if (r < 0.1) tall = Math.max(tall, y)
    if (y > 0.11 && y < 0.15) ring = Math.max(ring, r)
  }
  // A knot on top is no reason to put the hat above it.
  return { ring: Math.min(0.26, Math.max(0.15, ring)), tall: Math.min(who === 'noor' ? 0.3 : 0.21, Math.max(0.19, tall)) }
}

// Under a hat the hair lies flat, with what is stuck in it.
function press(P, part, J) {
  for (let i = 0; i < part.length; i++) {
    if (part[i] !== PART.hair && part[i] !== PART.stay && part[i] !== PART.shoes) continue
    const a = i * 3, x = (P[a] - J.skull[0]) / J.big, y = (P[a + 1] - J.skull[1]) / J.big, z = (P[a + 2] - J.skull[2]) / J.big
    const k = smooth(-0.02, 0.03, y - 0.04 + z * 0.22)
    if (!k) continue
    const l = Math.hypot(x / 0.186, (y - 0.02) / 0.182, (z - 0.004) / 0.19)
    if (l <= 1) continue
    const to = 1 + (1 / l - 1) * k
    P[a] = J.skull[0] + x * to * J.big
    P[a + 1] = J.skull[1] + (0.02 + (y - 0.02) * to) * J.big
    P[a + 2] = J.skull[2] + (0.004 + (z - 0.004) * to) * J.big
  }
}

const own = new Map() // partsOf() of each person, once
const partsFor = (who, geometry) => { if (!own.has(who)) own.set(who, partsOf(who, geometry)); return own.get(who) }

// A sewn piece: white is what takes the colour of the shoes, hair is hair.
function pieceParts(p, kind, who) {
  const n = p.position.length / 3, part = new Uint8Array(n), shade = new Float32Array(n * 3).fill(1), hair = rgb(PEOPLE[who].hair)
  for (let i = 0; i < n; i++) {
    const [r, g, b] = [p.color[i * 3], p.color[i * 3 + 1], p.color[i * 3 + 2]]
    if (kind === 'hair') { part[i] = PART.hair; shade[i * 3] = r / hair[0]; shade[i * 3 + 1] = g / hair[1]; shade[i * 3 + 2] = b / hair[2] }
    else if (Math.abs(r - b) < 1e-3 && Math.abs(r - (g + (1 - g) * 0.06)) < 1e-3) { part[i] = PART.shoes; shade[i * 3] = r; shade[i * 3 + 1] = g; shade[i * 3 + 2] = b }
  }
  return { part, shade }
}

const Z = new Vector3(0, 0, 1), one = new Vector3(1, 1, 1)
const matrix = ([x, y, z, turn, size]) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(Z, turn), size ? new Vector3(...size) : one)

async function make(who, hat, bag) {
  const base = await body(who), J = joints(FOLK[who].body), G = base.geometry
  const { part, wears, shade } = partsFor(who, G), person = PEOPLE[who]
  const offHat = person.hat && hat !== 'own', offBag = person.bag && bag !== 'own'
  const first = { get: (name) => G.attributes[name].array, P: G.attributes.position.array.slice(), index: G.index.array, part, wears, shade, off: (w) => (w === WEARS.hat && offHat) || (w === WEARS.bag && offBag) }
  const list = [first]
  const add = (p, kind) => list.push({ get: (name) => p[name], P: p.position, index: p.index, wears: new Uint8Array(p.position.length / 3), off: () => false, bind: p.bind, strings: p.strings, kind, ...pieceParts(p, kind, who) })
  if (offHat) add(await piece({ who, kind: 'hair' }), 'hair')
  const [onHead, onBack] = await Promise.all([
    hat === 'own' || hat === 'none' ? null : piece({ who, kind: 'hat', id: hat, fit: fitOf(who, J, list) }),
    bag === 'own' || bag === 'none' ? null : piece({ who, kind: 'bag', id: bag }),
  ])
  if (COVERS.has(hat)) for (const l of list) press(l.P = l.P.slice(), l.part, J)
  if (onHead) add(onHead, 'hat')
  if (onBack) add(onBack, 'bag')

  // Only the corners that are used, one list after the other.
  const bind = [...base.bind], strings = [], keep = [], index = []
  list.forEach((l) => {
    const to = new Int32Array(l.part.length).fill(-1), used = new Set()
    for (let t = 0; t < l.index.length; t += 3) {
      if (l.off(l.wears[l.index[t]])) continue
      for (let k = 0; k < 3; k++) {
        const i = l.index[t + k]
        if (to[i] < 0) { to[i] = keep.length; keep.push([l, i]); for (let q = 0; q < 4; q++) if (l.get('skinWeight')[i * 4 + q] > 0) used.add(l.get('skinIndex')[i * 4 + q]) }
        index.push(to[i])
      }
    }
    // The bones of what hangs on a new piece come after all the others.
    l.shift = bind.length - BONES.length
    if (l !== first) {
      for (const m of l.bind.slice(BONES.length)) bind.push(matrix(m))
      for (const s of l.strings) strings.push({ ...s, first: s.first + l.shift })
    } else for (const s of base.strings) if (s.points.some((_, k) => used.has(s.first + k))) strings.push(s)
  })
  const n = keep.length, data = {}
  for (const name of ['normal', 'color', 'surf', 'rest', 'skinIndex', 'skinWeight']) {
    const size = SIZE[name], out = new (name === 'skinIndex' ? Uint8Array : Float32Array)(n * size)
    keep.forEach(([l, i], to) => { const from = l.get(name); for (let k = 0; k < size; k++) out[to * size + k] = from[i * size + k] })
    if (name === 'skinIndex') keep.forEach(([l], to) => { if (l !== first) for (let k = 0; k < 4; k++) if (out[to * 4 + k] >= BONES.length) out[to * 4 + k] += l.shift })
    data[name] = out
  }
  const position = new Float32Array(n * 3), parts = new Uint8Array(n), shades = new Float32Array(n * 3)
  keep.forEach(([l, i], to) => {
    parts[to] = l.part[i]
    for (let k = 0; k < 3; k++) { position[to * 3 + k] = l.P[i * 3 + k]; shades[to * 3 + k] = l.shade[i * 3 + k] }
  })
  const attributes = { position: new BufferAttribute(position, 3) }
  for (const name of ['normal', 'surf', 'rest', 'skinIndex', 'skinWeight']) attributes[name] = new BufferAttribute(data[name], SIZE[name])
  return {
    attributes, index: new BufferAttribute(new Uint16Array(index), 1), color: data.color, part: parts, shade: shades,
    bind, strings, loose: base.loose ?? [], round: base.round,
  }
}

/**
 * The same corners with fewer triangles between them, for figures that are far
 * away or many: corners that lie close together, look the same way and belong to
 * the same part become one. Faces keep more. Only the list of triangles is new.
 */
const FACE = new Set(['head', 'jaw', 'lipL', 'lipR', 'lidL', 'lidR', 'lowL', 'lowR', 'browL', 'browR', 'eyeL', 'eyeR'].map((name) => BONES.indexOf(name)))
function thin({ attributes, index, part }) {
  const P = attributes.position.array, N = attributes.normal.array, B = attributes.skinIndex.array, first = new Map(), to = new Uint16Array(part.length), out = []
  for (let i = 0; i < part.length; i++) {
    const cell = FACE.has(B[i * 4]) && part[i] !== PART.hair ? 0.011 : 0.032, at = (k) => Math.round(P[i * 3 + k] / cell)
    const key = `${at(0)} ${at(1)} ${at(2)} ${part[i]} ${B[i * 4]} ${Math.round(N[i * 3] * 0.7)}${Math.round(N[i * 3 + 1] * 0.7)}${Math.round(N[i * 3 + 2] * 0.7)}`
    if (!first.has(key)) first.set(key, i)
    to[i] = first.get(key)
  }
  const I = index.array
  for (let t = 0; t < I.length; t += 3) { const a = to[I[t]], b = to[I[t + 1]], c = to[I[t + 2]]; if (a !== b && b !== c && c !== a) out.push(a, b, c) }
  return new BufferAttribute(new Uint16Array(out), 1)
}

const made = new Map()
const bodyFor = ({ who, hat, bag }) => {
  const key = `${who} ${hat} ${bag}`
  let one = made.get(key)
  made.delete(key)
  made.set(key, one ??= make(who, hat, bag))
  if (made.size > KEPT) made.delete(made.keys().next().value)
  return one
}

/** The colours of a look on a body. */
function paint(look, { color, part, shade }) {
  const out = color.slice(), tones = []
  const plain = (name) => rgb(colourOf(look, name))
  if (look.skin) tones[PART.skin] = plain('skin')
  if (look.hair) { tones[PART.hair] = plain('hair'); tones[PART.brow] = plain('hair').map((v) => v * 0.8 + 0.004) }
  for (const name of ['top', 'legs']) if (look[name]) tones[PART[name]] = plain(name)
  tones[PART.shoes] = plain('shoes')
  // Lips keep half of their own colour, so that they stay lips on every skin.
  const lips = look.skin && plain('skin'), before = rgb(PEOPLE[look.who].skin)
  for (let i = 0; i < part.length; i++) {
    const p = part[i], a = i * 3
    if (p === PART.lips && lips) for (let k = 0; k < 3; k++) out[a + k] = Math.min(1, color[a + k] * Math.sqrt(lips[k] / before[k]))
    else if (tones[p]) for (let k = 0; k < 3; k++) out[a + k] = Math.min(1, tones[p][k] * shade[a + k])
  }
  return new BufferAttribute(out, 3)
}

// ── who shows what ──────────────────────────────────────────────────
const shown = new Map() // look as text → { uses, ready, geometry }
const resting = []

export function wear(look, cheap = false) {
  const key = JSON.stringify([look.who, look.skin, look.hair, look.top, look.legs, look.shoes, look.hat, look.bag, cheap])
  let entry = shown.get(key)
  if (!entry) {
    entry = { uses: 0, geometry: null }
    entry.ready = bodyFor(look).then((b) => {
      const geometry = entry.geometry = new BufferGeometry()
      for (const name in b.attributes) geometry.setAttribute(name, b.attributes[name])
      geometry.setAttribute('color', paint(look, b))
      geometry.setIndex(cheap ? (b.few ??= thin(b)) : b.index)
      return { geometry, bind: b.bind, strings: b.strings, loose: b.loose, round: b.round }
    })
    shown.set(key, entry)
  }
  entry.uses++
  const at = resting.indexOf(key)
  if (at >= 0) resting.splice(at, 1)
  let held = true
  return {
    ready: entry.ready,
    release() {
      if (!held) return
      held = false
      if (--entry.uses) return
      resting.push(key)
      while (resting.length > KEPT) {
        const old = resting.shift(), gone = shown.get(old)
        shown.delete(old)
        gone.ready.then(() => gone.geometry.dispose(), () => {})
      }
    },
  }
}
