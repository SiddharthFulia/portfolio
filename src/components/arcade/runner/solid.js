// Bodies from soft shapes, in metres.
//
// A shape is { d(x, y, z), box, bone, k }: the distance to its skin (negative
// inside), its bounds, the bone it hangs on, and how softly it melts into the
// shapes before it. A layer is a list of shapes of one stuff: a jacket, a head
// of hair. Its surface is found on a grid (surface nets), every corner is
// pulled exactly onto the skin and gets the true normal, so few triangles look
// smooth. A corner follows the bones of the shapes that are near.

const { abs, exp, hypot, max, min, sqrt } = Math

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
  const f = melt(shapes, cuts?.map((c) => ({ ...c, k: max(c.k, cell * 1.25) })))
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const { box } of shapes) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], box[i]); hi[i] = max(hi[i], box[i + 3]) }
  for (let i = 0; i < 3; i++) lo[i] -= cell * 1.5
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 3), [nx, ny, nz] = n
  const field = new Float32Array(nx * ny * nz).fill(1)
  // Blocks that are far from the skin keep only their sign.
  const B = 5, reach = cell * B * 0.87
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + 2) * cell, lo[1] + (j + 2) * cell, lo[2] + (k + 2) * cell)
    const far = abs(c) > reach * 1.35 + 0.01
    for (let kk = k; kk < min(k + B, nz); kk++) for (let jj = j; jj < min(j + B, ny); jj++) for (let ii = i; ii < min(i + B, nx); ii++) {
      field[(kk * ny + jj) * nx + ii] = far ? c : f(lo[0] + ii * cell, lo[1] + jj * cell, lo[2] + kk * cell)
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
    let x = lo[0] + (i + sx / m) * cell, y = lo[1] + (j + sy / m) * cell, z = lo[2] + (k + sz / m) * cell
    for (let s = 0; s < 2; s++) {
      slope(f, x, y, z, g)
      const d = max(-cell, min(cell, f(x, y, z)))
      x -= g[0] * d; y -= g[1] * d; z -= g[2] * d
    }
    slope(f, x, y, z, g)
    at[c] = pos.length / 3
    pos.push(x, y, z)
    nor.push(g[0], g[1], g[2])
    pull(shapes, x, y, z, soft, bone, weight)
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
  return { pos, nor, idx, bone, weight, f }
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
