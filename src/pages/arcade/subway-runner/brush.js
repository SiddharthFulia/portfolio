// Collects simple solids into one mesh, so that a whole street is one draw call.
//
//   const b = brush()
//   b.look('#8a3b2e', { on: BRICK, glow: 0, gloss: 0, sway: 0 })   what follows looks like this
//   b.box(x, y, z, w, h, d)      x and z are the middle, y is the foot
//   b.soft(x, y, z, w, h, d, r)  the same with rounded edges
//   b.tone = (x, y, z) => 0.8    darker or lighter from place to place
//   b.at(matrix, () => { … })    everything inside is moved and turned
//   b.geometry()                 geometry(true): sorted along z, for within() below
import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three'

const tint = new Color(), v = new Vector3(), n = new Vector3()

// Only what lies between two distances along the way is drawn.
const SLICE = 4
export function within(geometry, from, to) {
  const { slices } = geometry, last = slices.length - 1, a = Math.max(0, Math.min(last, Math.floor(from / SLICE))), b = Math.max(a, Math.min(last, Math.ceil(to / SLICE)))
  geometry.setDrawRange(slices[a], slices[b] - slices[a])
}
// The triangles in the order of their far ends; answers where each slice begins.
function sortAlong(idx, pos) {
  const key = new Uint16Array(idx.length / 3)
  let most = 0
  for (let i = 0; i < key.length; i++) {
    key[i] = Math.max(0, Math.floor(-Math.min(pos[idx[i * 3] * 3 + 2], pos[idx[i * 3 + 1] * 3 + 2], pos[idx[i * 3 + 2] * 3 + 2]) / SLICE))
    most = Math.max(most, key[i])
  }
  const slices = new Uint32Array(most + 2), was = idx.slice()
  for (const k of key) slices[k + 1] += 3
  for (let i = 1; i < slices.length; i++) slices[i] += slices[i - 1]
  const next = slices.slice()
  key.forEach((k, i) => { for (let c = 0; c < 3; c++) idx[next[k]++] = was[i * 3 + c] })
  return slices
}

export default function brush() {
  const pos = [], nor = [], col = [], uv = [], look = [], idx = [], tiny = []
  const way = [new Matrix4()]
  let r = 1, g = 1, bl = 1, on = 0, glow = 0, gloss = 0, sway = 0, per = 0.5, many = 0
  let m = way[0], list = idx

  // u and v are metres on the surface; `per` tells how often the grain repeats in one.
  const put = (x, y, z, nx, ny, nz, u, w) => {
    const k = b.tone ? b.tone(x, y, z, ny) : 1
    v.set(x, y, z).applyMatrix4(m)
    n.set(nx, ny, nz).transformDirection(m)
    pos.push(v.x, v.y, v.z)
    nor.push(n.x, n.y, n.z)
    col.push(r * k, g * k, bl * k)
    uv.push(u * per, w * per)
    look.push(on, glow, gloss, sway)
    return many++
  }
  const quad = (a, c, d, e) => { list.push(a, c, d, a, d, e) }

  const b = {
    tone: null,
    get count() { return many },
    look(color, { on: grain = 0, glow: light = 0, gloss: shine = 0, sway: move = 0, per: often = 0.5 } = {}) {
      tint.set(color)
      r = tint.r; g = tint.g; bl = tint.b
      on = grain; glow = light; gloss = shine; sway = move; per = often
      return b
    },
    at(matrix, draw) {
      way.push(m = m.clone().multiply(matrix))
      draw()
      way.pop()
      m = way[way.length - 1]
    },
    // Four corners against the clock, seen from the front.
    face(p, q, s, t) {
      const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = s[0] - p[0], by = s[1] - p[1], bz = s[2] - p[2]
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
      const l = Math.hypot(nx, ny, nz) || 1
      nx /= l; ny /= l; nz /= l
      const flat = Math.abs(ny) > 0.7
      const at = (c) => put(c[0], c[1], c[2], nx, ny, nz, flat || Math.abs(nz) > 0.7 ? c[0] : c[2], flat ? c[2] : c[1])
      quad(at(p), at(q), at(s), at(t))
      return b
    },
    // `skip` names the sides nobody sees: l r (x), d u (y), b f (z, f looks at the runner)
    box(x, y, z, w, h, d, skip = 'd') {
      const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2
      if (!skip.includes('f')) b.face([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1])
      if (!skip.includes('b')) b.face([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0])
      if (!skip.includes('r')) b.face([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1])
      if (!skip.includes('l')) b.face([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0])
      if (!skip.includes('u')) b.face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
      if (!skip.includes('d')) b.face([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1])
      return b
    },
    // Edges cut off, and lit as if they were round.
    soft(x, y, z, w, h, d, e = 0.04) {
      const X = w / 2, Y = h / 2, Z = d / 2, cy = y + Y
      e = Math.min(e, X * 0.9, Y * 0.9, Z * 0.9)
      const id = {}
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const key = `${sx}${sy}${sz}`
        id[`x${key}`] = put(x + sx * X, cy + sy * (Y - e), z + sz * (Z - e), sx, 0, 0, z + sz * Z, cy + sy * Y)
        id[`y${key}`] = put(x + sx * (X - e), cy + sy * Y, z + sz * (Z - e), 0, sy, 0, x + sx * X, z + sz * Z)
        id[`z${key}`] = put(x + sx * (X - e), cy + sy * (Y - e), z + sz * Z, 0, 0, sz, x + sx * X, cy + sy * Y)
      }
      const flip = (even, p, q, s, t) => (even ? quad(p, q, s, t) : quad(t, s, q, p))
      for (const a of [-1, 1]) {
        flip(a > 0, id[`x${a}-11`], id[`x${a}-1-1`], id[`x${a}1-1`], id[`x${a}11`])
        flip(a > 0, id[`y-1${a}1`], id[`y1${a}1`], id[`y1${a}-1`], id[`y-1${a}-1`])
        flip(a > 0, id[`z-1-1${a}`], id[`z1-1${a}`], id[`z11${a}`], id[`z-11${a}`])
        for (const c of [-1, 1]) {
          flip(a * c > 0, id[`x${a}${c}1`], id[`x${a}${c}-1`], id[`y${a}${c}-1`], id[`y${a}${c}1`])
          flip(a * c > 0, id[`z${a}-1${c}`], id[`x${a}-1${c}`], id[`x${a}1${c}`], id[`z${a}1${c}`])
          flip(a * c > 0, id[`y-1${a}${c}`], id[`z-1${a}${c}`], id[`z1${a}${c}`], id[`y1${a}${c}`])
          for (const f of [-1, 1]) {
            const k = `${a}${c}${f}`
            if (a * c * f > 0) list.push(id[`x${k}`], id[`y${k}`], id[`z${k}`]); else list.push(id[`z${k}`], id[`y${k}`], id[`x${k}`])
          }
        }
      }
      return b
    },
    // A turned solid around the y axis: [[radius, height], …] from the foot up.
    turned(x, y, z, line, sides = 10, from = 0, to = Math.PI * 2) {
      const rows = line.map(([rad, h], i) => {
        const [r0, h0] = line[Math.max(0, i - 1)], [r1, h1] = line[Math.min(line.length - 1, i + 1)]
        const l = Math.hypot(h1 - h0, r0 - r1) || 1, out = (h1 - h0) / l, up = (r0 - r1) / l
        return Array.from({ length: sides + 1 }, (_, k) => {
          const a = from + ((to - from) * k) / sides, c = Math.cos(a), s = Math.sin(a)
          return put(x + c * rad, y + h, z - s * rad, c * out, up, -s * out, a * Math.max(0.2, rad), y + h)
        })
      })
      for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) quad(rows[i - 1][k], rows[i - 1][k + 1], rows[i][k + 1], rows[i][k])
      return b
    },
    post(x, y, z, rad, h, sides = 8) { return b.turned(x, y, z, [[rad, 0], [rad, h]], sides) },
    ball(x, y, z, rad, sides = 10, flat = 1) {
      const rows = Math.max(4, Math.round(sides * 0.6))
      return b.turned(x, y, z, Array.from({ length: rows + 1 }, (_, i) => { const a = (i / rows - 0.5) * Math.PI; return [Math.cos(a) * rad, Math.sin(a) * rad * flat] }), sides)
    },
    /** Eight faces lit as a ball, for things too small to look at. */
    bead(x, y, z, rad, tall = rad) {
      const at = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [0, 1, 0], [0, -1, 0]].map(([p, q, s]) => put(x + p * rad, y + q * tall, z + s * rad, p, q, s, p, q))
      for (let i = 0; i < 4; i++) list.push(at[i], at[(i + 1) % 4], at[4], at[(i + 1) % 4], at[i], at[5])
      return b
    },
    // A tube along points [x, y, z].
    pipe(points, rad, sides = 6) {
      const rows = points.map((p, i) => {
        const a = points[Math.max(0, i - 1)], c = points[Math.min(points.length - 1, i + 1)]
        const t = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize()
        const u = new Vector3(0, 1, 0)
        if (Math.abs(t.y) > 0.92) u.set(1, 0, 0)
        const s = new Vector3().crossVectors(t, u).normalize(), o = new Vector3().crossVectors(s, t)
        const thick = typeof rad === 'function' ? rad(i / (points.length - 1)) : rad
        return Array.from({ length: sides + 1 }, (_, k) => {
          const w = (k / sides) * Math.PI * 2, c1 = Math.cos(w), s1 = Math.sin(w)
          const nx = s.x * c1 + o.x * s1, ny = s.y * c1 + o.y * s1, nz = s.z * c1 + o.z * s1
          return put(p[0] + nx * thick, p[1] + ny * thick, p[2] + nz * thick, nx, ny, nz, w * thick, i)
        })
      })
      for (let i = 1; i < rows.length; i++) for (let k = 0; k < sides; k++) quad(rows[i - 1][k + 1], rows[i - 1][k], rows[i][k], rows[i][k + 1])
      return b
    },
    // A shape cut from a plate: outline [x, y] against the clock, from z - d / 2 to z + d / 2.
    // `fan` is the point every edge can be joined to.
    plate(line, z, d, { sides = true, back = false } = {}) {
      const z1 = z + d / 2, z0 = z - d / 2
      const front = line.map(([x, y]) => put(x, y, z1, 0, 0, 1, x, y))
      for (let i = 2; i < front.length; i++) list.push(front[0], front[i - 1], front[i])
      if (back) { const f = line.map(([x, y]) => put(x, y, z0, 0, 0, -1, x, y)); for (let i = 2; i < f.length; i++) list.push(f[0], f[i], f[i - 1]) }
      if (sides) line.forEach((p, i) => { const q = line[(i + 1) % line.length]; b.face([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]) })
      return b
    },
    // A band between two lines of points of the same length (an arch, a vault, a hill).
    band(one, two, flip = false) {
      for (let i = 1; i < one.length; i++) {
        if (flip) b.face(two[i - 1], two[i], one[i], one[i - 1]); else b.face(one[i - 1], one[i], two[i], two[i - 1])
      }
      return b
    },
    // Rows of points as one soft surface.
    sheet(rows, flip = false) {
      const at = (i, k) => rows[Math.max(0, Math.min(rows.length - 1, i))][Math.max(0, Math.min(rows[0].length - 1, k))]
      const id = rows.map((row, i) => row.map((p, k) => {
        const a = at(i + 1, k), c = at(i - 1, k), d = at(i, k + 1), e = at(i, k - 1)
        const ax = d[0] - e[0], ay = d[1] - e[1], az = d[2] - e[2], bx = a[0] - c[0], by = a[1] - c[1], bz = a[2] - c[2]
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
        const l = (Math.hypot(nx, ny, nz) || 1) * (flip ? -1 : 1)
        return put(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[0], Math.abs(ny / l) > 0.6 ? p[2] : p[1])
      }))
      for (let i = 1; i < rows.length; i++) for (let k = 1; k < rows[0].length; k++) {
        if (flip) quad(id[i][k - 1], id[i][k], id[i - 1][k], id[i - 1][k - 1]); else quad(id[i - 1][k - 1], id[i - 1][k], id[i][k], id[i][k - 1])
      }
      return b
    },
    /** What is drawn inside is too small to be seen from far. */
    fine(draw) { list = tiny; draw(); list = idx },
    geometry(along) {
      const out = new BufferGeometry()
      if (along) out.slices = sortAlong(idx, pos)
      out.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
      out.setAttribute('normal', new BufferAttribute(new Int8Array(nor.map((x) => Math.round(x * 127))), 3, true))
      out.setAttribute('color', new BufferAttribute(new Uint16Array(col.map((x) => Math.min(65535, Math.max(0, Math.round(x * 65535))))), 3, true))
      out.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
      out.setAttribute('look', new BufferAttribute(new Float32Array(look), 4))
      out.setIndex(new BufferAttribute(many > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1))
      out.computeBoundingSphere()
      if (tiny.length) {
        const fine = out.fine = new BufferGeometry()
        for (const name in out.attributes) fine.setAttribute(name, out.attributes[name])
        fine.slices = sortAlong(tiny, pos)
        fine.setIndex(new BufferAttribute(new Uint32Array(tiny), 1))
      }
      return out
    },
  }
  return b
}
