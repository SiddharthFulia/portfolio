// Puts many simple bodies together into one geometry, with a colour for every
// corner: light above, darker below, so that nothing looks like plastic.
//
//   const f = forge()
//   f.add(geometry, { at, rot, size, color, low, glow, sway })
//   f.block(w, h, d, { bevel, open, …the same })     open: nobody sees it from below
//   const geometry = f.build()
//
// `low` is how dark the foot is (1: as light as the top), `glow` 0..1 shines by
// itself, `sway` 0..1 or (x, y, z) => 0..1 moves with the wind.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three'

// A box whose edges are cut and shaded round.
export function blockGeometry(w, h, d, bevel = 0.04, open = false) {
  if (!bevel) return new BoxGeometry(w, h, d)
  const b = Math.min(bevel, w / 2.2, h / 2.2, d / 2.2), half = [w / 2, h / 2, d / 2]
  const pos = [], nor = [], index = [], id = (c, axis) => c * 3 + axis
  for (let c = 0; c < 8; c++) {
    const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]
    for (let axis = 0; axis < 3; axis++) {
      pos.push(...s.map((v, i) => v * (i === axis ? half[i] : half[i] - b)))
      nor.push(...s.map((v, i) => (i === axis ? v : 0)))
    }
  }
  const face = (a, b2, c, e, out) => {
    // An open block stands in the ground: nothing of its underside is ever seen.
    if (open && out.y < 0) return
    const p = (i) => new Vector3(...pos.slice(i * 3, i * 3 + 3))
    const n = p(b2).sub(p(a)).cross(p(c).sub(p(a)))
    const ok = n.dot(out) > 0
    if (ok) index.push(a, b2, c); else index.push(a, c, b2)
    if (e !== undefined) { if (ok) index.push(a, c, e); else index.push(a, e, c) }
  }
  const bit = [1, 2, 4]
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [bit[(axis + 1) % 3], bit[(axis + 2) % 3]]
    for (const s of [0, bit[axis]]) {
      const out = new Vector3().setComponent(axis, s ? 1 : -1)
      face(id(s, axis), id(s | u, axis), id(s | u | v, axis), id(s | v, axis), out)
    }
    for (const [su, sv] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const c = (su ? u : 0) | (sv ? v : 0), a1 = (axis + 1) % 3, a2 = (axis + 2) % 3
      const out = new Vector3().setComponent(a1, su ? 1 : -1).setComponent(a2, sv ? 1 : -1)
      face(id(c, a1), id(c | bit[axis], a1), id(c | bit[axis], a2), id(c, a2), out)
    }
  }
  for (let c = 0; c < 8; c++) face(id(c, 0), id(c, 1), id(c, 2), undefined, new Vector3(c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1))
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  g.setIndex(index)
  return g
}

const m = new Matrix4(), m3 = new Matrix3(), q = new Quaternion(), e = new Euler(), v = new Vector3()
const at0 = new Vector3(), size0 = new Vector3(), tone = new Color()

export default function forge() {
  const pos = [], nor = [], col = [], fx = [], index = []
  const f = {
    add(geometry, { at = [0, 0, 0], rot = [0, 0, 0], size = 1, color = '#ffffff', low = 0.62, glow = 0, sway = 0, from, to } = {}) {
      const g = geometry, p = g.attributes.position, n = g.attributes.normal, first = pos.length / 3
      m.compose(at0.set(...at), q.setFromEuler(e.set(...rot)), typeof size === 'number' ? size0.setScalar(size) : size0.set(...size))
      m3.getNormalMatrix(m)
      const flip = m.determinant() < 0
      const ys = []
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m)
        pos.push(v.x, v.y, v.z)
        ys.push(v.y)
        fx.push(glow, typeof sway === 'function' ? sway(v.x, v.y, v.z) : sway)
        v.fromBufferAttribute(n, i).applyMatrix3(m3).normalize()
        nor.push(v.x, v.y, v.z)
      }
      const y0 = from ?? Math.min(...ys), y1 = to ?? Math.max(...ys)
      tone.set(color)
      for (const y of ys) {
        const k = low + (1 - low) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1)))
        col.push(tone.r * k, tone.g * k, tone.b * k)
      }
      const put = (a, b, c) => (flip ? index.push(first + a, first + c, first + b) : index.push(first + a, first + b, first + c))
      if (g.index) for (let i = 0; i < g.index.count; i += 3) put(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2))
      else for (let i = 0; i < p.count; i += 3) put(i, i + 1, i + 2)
      geometry.dispose()
      return f
    },
    block: (w, h, d, { bevel, open, ...rest } = {}) => f.add(blockGeometry(w, h, d, bevel, open), rest),
    get triangles() { return index.length / 3 },
    build() {
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
      g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
      g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
      g.setAttribute('fx', new BufferAttribute(new Float32Array(fx), 2))
      g.setIndex(index)
      return g
    },
  }
  return f
}

// Numbers that look thrown, always the same for the same seed.
export const dice = (seed) => {
  let a = (seed * 2654435761) >>> 0
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  next.in = (from, to) => from + next() * (to - from)
  next.of = (list) => list[(next() * list.length) | 0]
  return next
}
