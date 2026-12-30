// Bodies from soft shapes, in metres.
//
// A shape is { d(x, y, z), box, bone, k }: the distance to its skin (negative
// inside), its bounds, the bone it hangs on, and how softly it melts into the
// shapes before it. A layer is a list of shapes of one stuff: a jacket, a head
// of hair. Its surface is found on a grid (surface nets), every corner is
// pulled exactly onto the skin and gets the true normal, so few triangles look
// smooth. A corner follows the bones of the shapes that are near.

const { abs, exp, max, min, sqrt } = Math
const hypot = (x, y, z = 0) => sqrt(x * x + y * y + z * z) // Math.hypot is many times slower

// ── shapes ──────────────────────────────────────────────────────────
const around = (x, y, z, r) => [x - r, y - r, z - r, x + r, y + r, z + r]

export const ball = (bone, [cx, cy, cz], r, k = 0.03) => ({
  bone, k, box: around(cx, cy, cz, r), d: (x, y, z) => hypot(x - cx, y - cy, z - cz) - r,
})
/** An egg; `turn` = [about x, about y, about z] in radians. */
export const egg = (bone, [cx, cy, cz], [a, b, c], k = 0.03, turn) => {
  const m = turn && turned(turn), s = min(a, b, c)
  return {
    bone, k, box: around(cx, cy, cz, max(a, b, c)),
    d(x, y, z) {
      let px = x - cx, py = y - cy, pz = z - cz
      if (m) {
        const qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[3] * px + m[4] * py + m[5] * pz
        pz = m[6] * px + m[7] * py + m[8] * pz; px = qx; py = qy
      }
      const q = hypot(px / a, py / b, pz / c)
      if (q < 1e-4) return -s
      return (q * (q - 1)) / hypot(px / (a * a), py / (b * b), pz / (c * c))
    },
  }
}
/** A limb: from a to b, thick ra and rb at its ends. */
export const limb = (bone, a, b, ra, rb = ra, k = 0.03) => {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], l2 = ux * ux + uy * uy + uz * uz || 1e-9
  return {
    bone, k,
    box: [min(a[0] - ra, b[0] - rb), min(a[1] - ra, b[1] - rb), min(a[2] - ra, b[2] - rb), max(a[0] + ra, b[0] + rb), max(a[1] + ra, b[1] + rb), max(a[2] + ra, b[2] + rb)],
    d(x, y, z) {
      const px = x - a[0], py = y - a[1], pz = z - a[2]
      let t = (px * ux + py * uy + pz * uz) / l2
      t = t < 0 ? 0 : t > 1 ? 1 : t
      return hypot(px - ux * t, py - uy * t, pz - uz * t) - ra - (rb - ra) * t
    },
  }
}
/** A box with round edges. */
export const block = (bone, [cx, cy, cz], [a, b, c], r = 0.01, k = 0.01, turn) => {
  const m = turn && turned(turn)
  return {
    bone, k, box: around(cx, cy, cz, hypot(a, b, c)),
    d(x, y, z) {
      let px = x - cx, py = y - cy, pz = z - cz
      if (m) {
        const qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[3] * px + m[4] * py + m[5] * pz
        pz = m[6] * px + m[7] * py + m[8] * pz; px = qx; py = qy
      }
      const qx = abs(px) - a + r, qy = abs(py) - b + r, qz = abs(pz) - c + r
      return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r
    },
  }
}
/** A ring lying flat (its axis is y before the turn), pressed to b in depth. */
export const ring = (bone, [cx, cy, cz], radius, r, k = 0.01, turn, b = 1) => {
  const m = turn && turned(turn)
  return {
    bone, k, box: around(cx, cy, cz, radius * max(1, b) + r),
    d(x, y, z) {
      let px = x - cx, py = y - cy, pz = z - cz
      if (m) {
        const qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[3] * px + m[4] * py + m[5] * pz
        pz = m[6] * px + m[7] * py + m[8] * pz; px = qx; py = qy
      }
      return (hypot(hypot(px, pz / b) - radius, py) - r) * min(1, b)
    },
  }
}
/** A round disc or tin, its axis is y before the turn. */
export const tin = (bone, [cx, cy, cz], radius, half, r = 0.01, k = 0.01, turn) => {
  const m = turn && turned(turn)
  return {
    bone, k, box: around(cx, cy, cz, hypot(radius, half)),
    d(x, y, z) {
      let px = x - cx, py = y - cy, pz = z - cz
      if (m) {
        const qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[3] * px + m[4] * py + m[5] * pz
        pz = m[6] * px + m[7] * py + m[8] * pz; px = qx; py = qy
      }
      const q = hypot(px, pz) - radius + r, h = abs(py) - half + r
      return min(max(q, h), 0) + hypot(max(q, 0), max(h, 0)) - r
    },
  }
}
/** Everything on one side of a plane, for cuts: the side the normal points to. */
export const side = ([nx, ny, nz], at) => {
  const l = hypot(nx, ny, nz), c = (nx * at[0] + ny * at[1] + nz * at[2]) / l
  return { k: 0.01, d: (x, y, z) => c - (nx * x + ny * y + nz * z) / l }
}
/** Many limbs in a row through points [x, y, z, r]. */
export const chain = (bone, points, k = 0.02) => points.slice(1).map((p, i) => limb(bone, points[i], p, points[i][3], p[3], i ? 0.004 : k))

// Rows of the inverse turn: world into the shape's own directions.
function turned([ax, ay, az]) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)]
  // columns of Ry * Rx * Rz
  return [
    cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
    -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
    sy * cx, -sx, cy * cx,
  ]
}

// ── a layer as one distance ─────────────────────────────────────────
export function melt(shapes, cuts = []) {
  const n = shapes.length
  return (x, y, z) => {
    let d = shapes[0].d(x, y, z)
    for (let i = 1; i < n; i++) {
      const s = shapes[i], e = s.d(x, y, z), k = s.k, h = k - abs(d - e)
      d = (d < e ? d : e) - (h > 0 ? (h * h) / (4 * k) : 0)
    }
    for (let i = 0; i < cuts.length; i++) {
      const c = cuts[i], e = -c.d(x, y, z), k = c.k, h = k - abs(d - e)
      d = (d > e ? d : e) + (h > 0 ? (h * h) / (4 * k) : 0)
    }
    return d
  }
}

/** The same layer for points not farther than `far` from (x, y, z), without the shapes that cannot matter there. */
function meltNear(shapes, cuts, x, y, z, far) {
  const d = shapes.map((s) => s.d(x, y, z)), best = min(...d) + far * 2.3
  const some = shapes.filter((s, i) => d[i] < best + s.k)
  const f = melt(some, cuts.filter((c) => !c.box || c.d(x, y, z) < c.k + far * 1.3))
  f.shapes = some
  return f
}

const EPS = 0.0015
const slope = (f, x, y, z, out) => {
  const a = f(x + EPS, y - EPS, z - EPS), b = f(x - EPS, y - EPS, z + EPS), c = f(x - EPS, y + EPS, z - EPS), d = f(x + EPS, y + EPS, z + EPS)
  const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = hypot(gx, gy, gz) || 1
  out[0] = gx / l; out[1] = gy / l; out[2] = gz / l
}

/**
 * The surface of a layer.
 * { shapes, cuts, cell, color: '#…' | (x, y, z, n) => [r, g, b], rough, glow, soft }
 *   cell   size of the grid, metres
 *   soft   how far a bone reaches over the neighbour's part
 * → { pos, nor, idx, bone (4 each), weight (4 each) } as plain arrays
 */
export function skinOf({ shapes, cuts, cell = 0.022, soft = 0.022 }) {
  // an edge sharper than the grid would come out ragged
  const cutters = (cuts ?? []).map((c) => ({ ...c, k: max(c.k, cell * 1.25) }))
  const f = melt(shapes, cutters)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const { box } of shapes) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], box[i]); hi[i] = max(hi[i], box[i + 3]) }
  for (let i = 0; i < 3; i++) lo[i] -= cell * 1.5
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 3), [nx, ny, nz] = n
  const field = new Float32Array(nx * ny * nz).fill(1)
  // Blocks that are far from the skin keep one distance, the others a short list of shapes.
  const B = 4, mid = (B - 1) / 2, bx = Math.ceil(nx / B), by = Math.ceil(ny / B)
  const reach = cell * B * 0.87, few = new Map()
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const x = lo[0] + (i + mid) * cell, y = lo[1] + (j + mid) * cell, z = lo[2] + (k + mid) * cell, c = f(x, y, z)
    const near = abs(c) > reach * 1.45 + 0.012 ? null : meltNear(shapes, cutters, x, y, z, cell * 4)
    if (near) few.set(((k / B) * by + j / B) * bx + i / B, near)
    for (let kk = k; kk < min(k + B, nz); kk++) for (let jj = j; jj < min(j + B, ny); jj++) for (let ii = i; ii < min(i + B, nx); ii++) {
      field[(kk * ny + jj) * nx + ii] = near ? near(lo[0] + ii * cell, lo[1] + jj * cell, lo[2] + kk * cell) : c
    }
  }
  const pos = [], nor = [], idx = [], bone = [], weight = []
  const at = new Int32Array(nx * ny * nz).fill(-1)
  const g = [0, 0, 0], corner = new Float32Array(8)
  const step = [1, nx, nx * ny]
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = (k * ny + j) * nx + i
    let mask = 0
    for (let q = 0; q < 8; q++) {
      const v = field[c + (q & 1) + ((q >> 1) & 1) * nx + (q >> 2) * nx * ny]
      corner[q] = v
      if (v < 0) mask |= 1 << q
    }
    if (mask === 0 || mask === 255) continue
    let sx = 0, sy = 0, sz = 0, m = 0
    for (let a = 0; a < 3; a++) for (let q = 0; q < 8; q++) {
      if (q & (1 << a)) continue
      const v0 = corner[q], v1 = corner[q | (1 << a)]
      if ((v0 < 0) === (v1 < 0)) continue
      const t = v0 / (v0 - v1)
      sx += (q & 1) + (a === 0 ? t : 0); sy += ((q >> 1) & 1) + (a === 1 ? t : 0); sz += (q >> 2) + (a === 2 ? t : 0)
      m++
    }
    const here = few.get((((k / B) | 0) * by + ((j / B) | 0)) * bx + ((i / B) | 0)) ?? f
    let x = lo[0] + (i + sx / m) * cell, y = lo[1] + (j + sy / m) * cell, z = lo[2] + (k + sz / m) * cell
    for (let s = 0; s < 2; s++) {
      slope(here, x, y, z, g)
      const d = max(-cell, min(cell, here(x, y, z)))
      x -= g[0] * d; y -= g[1] * d; z -= g[2] * d
    }
    slope(here, x, y, z, g)
    at[c] = pos.length / 3
    pos.push(x, y, z)
    nor.push(g[0], g[1], g[2])
    pull(here.shapes ?? shapes, x, y, z, soft, bone, weight)
    // the faces round the edges that end in this cell
    for (let a = 0; a < 3; a++) {
      const v0 = corner[0], v1 = corner[1 << a]
      if ((v0 < 0) === (v1 < 0)) continue
      const u = (a + 1) % 3, w = (a + 2) % 3
      const o = [i, j, k]
      if (!o[u] || !o[w]) continue
      const A = at[c], D = at[c - step[u]], C = at[c - step[u] - step[w]], E = at[c - step[w]]
      if (min(A, C, D, E) < 0) continue
      const q = v0 < 0 ? [A, D, C, E] : [A, E, C, D]
      idx.push(...(near(pos, q[0], q[2]) < near(pos, q[1], q[3]) ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[1], q[2], q[3], q[1], q[3], q[0]]))
    }
  }
  // The distance read from the grid: rough, but nearly free.
  const guess = (x, y, z) => {
    const u = max(0, min(nx - 1.001, (x - lo[0]) / cell)), v = max(0, min(ny - 1.001, (y - lo[1]) / cell)), w = max(0, min(nz - 1.001, (z - lo[2]) / cell))
    const i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k, q = (k * ny + j) * nx + i, r = q + nx * ny
    const low = (field[q] * (1 - a) + field[q + 1] * a) * (1 - b) + (field[q + nx] * (1 - a) + field[q + nx + 1] * a) * b
    const high = (field[r] * (1 - a) + field[r + 1] * a) * (1 - b) + (field[r + nx] * (1 - a) + field[r + nx + 1] * a) * b
    return low * (1 - c) + high * c
  }
  return { pos, nor, idx, bone, weight, f, guess }
}
const near = (p, a, b) => { const x = p[a * 3] - p[b * 3], y = p[a * 3 + 1] - p[b * 3 + 1], z = p[a * 3 + 2] - p[b * 3 + 2]; return x * x + y * y + z * z }

// Which bones a corner follows: those whose shapes are close, at most four.
const share = new Map()
export function pull(shapes, x, y, z, soft, bone, weight) {
  share.clear()
  let best = 1e9
  const d = shapes.map((s) => { const v = s.d(x, y, z); if (v < best) best = v; return v })
  shapes.forEach((s, i) => { const w = exp((best - d[i]) / soft); if (w > 0.004) share.set(s.bone, max(share.get(s.bone) ?? 0, w)) })
  const top = [...share].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sum = top.reduce((a, t) => a + t[1], 0)
  for (let i = 0; i < 4; i++) { bone.push(top[i]?.[0] ?? 0); weight.push((top[i]?.[1] ?? 0) / sum) }
}

/** Pulls a point along a direction onto the skin of f, from outside. */
export function onto(f, x, y, z, dx, dy, dz) {
  const l = sqrt(dx * dx + dy * dy + dz * dz)
  dx /= l; dy /= l; dz /= l
  for (let i = 0; i < 24; i++) {
    const d = f(x, y, z)
    if (d < 0.0004) break
    x += dx * d * 0.9; y += dy * d * 0.9; z += dz * d * 0.9
  }
  const g = [0, 0, 0]
  slope(f, x, y, z, g)
  return [x, y, z, ...g]
}

/**
 * Merges corners where the skin is nearly flat, so that round and thin places
 * keep their detail. The corners that stay lie exactly on the skin.
 *   longest   no edge gets longer than this
 *   flatness  cosine of the angle between neighbours that still counts as flat
 *   paint     [r, g, b] per corner, or null: colours are not smeared
 */
export function fewer(part, longest, flatness, paint = null, passes = 8) {
  const { pos, nor, bone, weight } = part, n = pos.length / 3
  let idx = part.idx, tris = null
  const gone = new Uint8Array(n), first = new Int32Array(n + 1), busy = new Uint8Array(n), mark = new Int32Array(n).fill(-1)
  const flat = (a, b) => nor[a * 3] * nor[b * 3] + nor[a * 3 + 1] * nor[b * 3 + 1] + nor[a * 3 + 2] * nor[b * 3 + 2]
  const share = (v, id) => { for (let i = 0; i < 4; i++) if (bone[v * 4 + i] === id) return weight[v * 4 + i]; return 0 }
  const alike = (a, b) => {
    if (abs(share(a, bone[b * 4]) - weight[b * 4]) > 0.3) return false
    return !paint || abs(paint[a * 3] - paint[b * 3]) + abs(paint[a * 3 + 1] - paint[b * 3 + 1]) + abs(paint[a * 3 + 2] - paint[b * 3 + 2]) < 0.05
  }
  const far = longest * longest
  for (let pass = 0; pass < passes; pass++) {
    first.fill(0)
    for (const i of idx) first[i + 1]++
    for (let i = 0; i < n; i++) first[i + 1] += first[i]
    const next = first.slice()
    tris = new Int32Array(idx.length)
    for (let t = 0; t < idx.length; t++) tris[next[idx[t]]++] = (t / 3) | 0
    busy.fill(0)
    let merged = 0
    const ring = []
    for (let b = 0; b < n; b++) {
      if (gone[b] || busy[b] || first[b] === first[b + 1]) continue
      ring.length = 0
      let ok = true
      for (let t = first[b]; ok && t < first[b + 1]; t++) for (let k = 0; k < 3; k++) {
        const v = idx[tris[t] * 3 + k]
        if (v === b || mark[v] === b) continue
        if (busy[v] || flat(v, b) < flatness) { ok = false; break }
        mark[v] = b
        ring.push(v)
      }
      if (!ok || ring.length !== first[b + 1] - first[b]) { for (const v of ring) mark[v] = -1; continue }
      let into = -1, short = far
      for (const a of ring) { const d = near(pos, a, b); if (d < short && alike(a, b) && fits(a, b)) { short = d; into = a } }
      for (const v of ring) mark[v] = -1
      if (into < 0) continue
      for (let t = first[b]; t < first[b + 1]; t++) for (let k = 0; k < 3; k++) if (idx[tris[t] * 3 + k] === b) idx[tris[t] * 3 + k] = into
      gone[b] = 1
      merged++
      for (const v of ring) busy[v] = 1
    }
    idx = idx.filter((_, i) => { const t = i - (i % 3); return idx[t] !== idx[t + 1] && idx[t + 1] !== idx[t + 2] && idx[t] !== idx[t + 2] })
    if (merged < n * 0.004) break
  }
  // b moves onto a: no face may flip or get too long
  function fits(a, b) {
    for (let t = first[b]; t < first[b + 1]; t++) {
      let [p, q, r] = [idx[tris[t] * 3], idx[tris[t] * 3 + 1], idx[tris[t] * 3 + 2]]
      if (p === a || q === a || r === a) continue
      while (p !== b) [p, q, r] = [q, r, p]
      if (near(pos, a, q) > far || near(pos, a, r) > far) return false
      const ux = pos[q * 3] - pos[a * 3], uy = pos[q * 3 + 1] - pos[a * 3 + 1], uz = pos[q * 3 + 2] - pos[a * 3 + 2]
      const vx = pos[r * 3] - pos[a * 3], vy = pos[r * 3 + 1] - pos[a * 3 + 1], vz = pos[r * 3 + 2] - pos[a * 3 + 2]
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = hypot(x, y, z)
      if (l < 0.12 * (ux * ux + uy * uy + uz * uz + vx * vx + vy * vy + vz * vz) || (x * nor[a * 3] + y * nor[a * 3 + 1] + z * nor[a * 3 + 2]) / l < 0.8) return false
    }
    return true
  }
  const to = new Int32Array(n).fill(-1), out = { ...part, pos: [], nor: [], bone: [], weight: [], idx: [] }
  for (const i of idx) {
    if (to[i] < 0) {
      to[i] = out.pos.length / 3
      for (let k = 0; k < 3; k++) { out.pos.push(pos[i * 3 + k]); out.nor.push(nor[i * 3 + k]) }
      for (let k = 0; k < 4; k++) { out.bone.push(bone[i * 4 + k]); out.weight.push(weight[i * 4 + k]) }
    }
    out.idx.push(to[i])
  }
  return out
}
