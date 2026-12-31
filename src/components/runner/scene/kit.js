// Shapes with a colour, a glow and a gloss in every corner, so that many of them
// are one mesh with one material (air.solid).
//
//   const b = kit()
//   b.look('#3a3148', { glow: 0, gloss: 0.4, sway: 0 })    what follows looks like this
//   b.add(geometry, x, y, z, { turn: [x, y, z], size: 1 | [x, y, z], flat: true })
//   b.box(x, y, z, w, h, d, r)   b.post(x, y, z, r0, r1, h)   b.ball(x, y, z, r)   b.turned(x, y, z, [[r, y], …])
//   b.done()                      one geometry
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, IcosahedronGeometry, LatheGeometry, Matrix4, Quaternion, SphereGeometry, Vector2, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const tint = new Color(), m = new Matrix4(), q = new Quaternion(), e = new Euler(), at = new Vector3(), size = new Vector3()

/** The same chance every time. */
export const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

export default function kit() {
  const parts = []
  let color = [1, 1, 1], look = [0, 0, 0], shade = null
  const b = {
    look(hex, { glow = 0, gloss = 0, sway = 0, fade = null } = {}) {
      tint.set(hex)
      color = [tint.r, tint.g, tint.b]
      look = [glow, gloss, sway]
      shade = fade // (x, y, z, ny) => 0..1.. how light a corner is
      return b
    },
    add(geometry, x = 0, y = 0, z = 0, { turn = [0, 0, 0], size: s = 1, flat = false } = {}) {
      size.set(...(Array.isArray(s) ? s : [s, s, s]))
      m.compose(at.set(x, y, z), q.setFromEuler(e.set(...turn)), size)
      const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
      if (flat) g.computeVertexNormals()
      const { position: p, normal: n } = g.attributes, count = p.count, c = new Float32Array(count * 3), l = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) {
        const k = shade ? shade(p.array[i * 3], p.array[i * 3 + 1], p.array[i * 3 + 2], n.array[i * 3 + 1]) : 1
        for (let j = 0; j < 3; j++) { c[i * 3 + j] = color[j] * k; l[i * 3 + j] = look[j] }
      }
      g.applyMatrix4(m)
      parts.push([g.attributes.position.array, g.attributes.normal.array, c, l])
      return b
    },
    box: (x, y, z, w, h, d, r = 0.04, more) => b.add(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * 0.49, h * 0.49, d * 0.49)) : new BoxGeometry(w, h, d), x, y + h / 2, z, more),
    post: (x, y, z, r0, r1, h, sides = 10, more) => b.add(new CylinderGeometry(r1, r0, h, sides, 1), x, y + h / 2, z, more),
    ball: (x, y, z, r, sides = 14, more) => b.add(new SphereGeometry(r, sides, Math.ceil(sides * 0.7)), x, y, z, more),
    lump: (x, y, z, r, more) => b.add(new IcosahedronGeometry(r, 1), x, y, z, more),
    turned: (x, y, z, line, sides = 16, more) => b.add(new LatheGeometry(line.map(([r, h]) => new Vector2(r, h)), sides), x, y, z, more),
    /** Thin faces seen from both sides; each a triangle, and the same again at the other side of z = 0. */
    sheet(x, y, z, turn, size, faces) {
      const list = []
      for (const [p, q, s] of faces) for (const k of [1, -1]) { const f = [p, q, s].map(([a, c, d]) => [a, c, d * k]); list.push(...f.flat(), ...[f[2], f[1], f[0]].flat()) }
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(list), 3))
      g.computeVertexNormals()
      return b.add(g, x, y, z, { turn: [0, turn, 0], size })
    },
    done() {
      const g = new BufferGeometry(), many = parts.reduce((s, p) => s + p[0].length, 0)
      ;['position', 'normal', 'color', 'look'].forEach((name, k) => {
        const all = new Float32Array(many)
        let o = 0
        for (const p of parts) { all.set(p[k], o); o += p[k].length }
        g.setAttribute(name, new BufferAttribute(all, 3))
      })
      g.computeBoundingSphere()
      return g
    },
  }
  return b
}

// Which corners of a ball are the same one: the same for every rock.
const balls = new Map()
function ball(detail) {
  if (!balls.has(detail)) {
    const { array } = new IcosahedronGeometry(1, detail).attributes.position, ids = new Uint16Array(array.length / 3), known = new Map()
    for (let i = 0; i < ids.length; i++) {
      const key = Math.round(array[i * 3] * 500 + 500) * 1e6 + Math.round(array[i * 3 + 1] * 500 + 500) * 1e3 + Math.round(array[i * 3 + 2] * 500 + 500)
      if (!known.has(key)) known.set(key, known.size)
      ids[i] = known.get(key)
    }
    balls.set(detail, { array, ids, many: known.size })
  }
  return balls.get(detail)
}

/** A piece of stone, earth or leaves: a ball whose corners are pushed in and out. */
export function rock(seed, rough = 0.32, detail = 1) {
  const { array, ids, many } = ball(detail), next = dice(seed * 7 + 1), far = Float32Array.from({ length: many }, () => 1 - rough / 2 + next() * rough)
  const p = new Float32Array(array.length), n = new Float32Array(array.length), sum = new Float32Array(many * 3)
  ids.forEach((id, i) => { for (let k = 0; k < 3; k++) p[i * 3 + k] = array[i * 3 + k] * far[id] })
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2]
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx
    for (let k = 0; k < 3; k++) { const o = ids[i / 3 + k] * 3; sum[o] += x; sum[o + 1] += y; sum[o + 2] += z }
  }
  ids.forEach((id, i) => {
    const x = sum[id * 3], y = sum[id * 3 + 1], z = sum[id * 3 + 2], long = Math.hypot(x, y, z) || 1
    n[i * 3] = x / long; n[i * 3 + 1] = y / long; n[i * 3 + 2] = z / long
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(p, 3))
  g.setAttribute('normal', new BufferAttribute(n, 3))
  return g
}
