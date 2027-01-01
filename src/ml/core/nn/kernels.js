// The inner loops: matrix products, the sliding window of a convolution, the normal distribution.
// Nothing in here makes an object or an array while it computes.

const BLOCK = 64; // rows of B that are worked through together, so that they stay in the fast memory

// C += op(A) · B, with C of m × n and B of k × n.
// A is read at ao + i·ars + p·acs: (ars = width, acs = 1) is A itself, (ars = 1, acs = width) is A turned over.
export function mulAdd(m, n, k, A, ao, ars, acs, B, bo, ldb, C, co, ldc) {
  if (n < 4) { mulAddNarrow(m, n, k, A, ao, ars, acs, B, bo, ldb, C, co, ldc); return }
  for (let p0 = 0; p0 < k; p0 += BLOCK) {
    const p1 = Math.min(k, p0 + BLOCK)
    let i = 0
    for (; i + 1 < m; i += 2) {
      const c = co + i * ldc
      const e = c + ldc
      let p = p0
      for (; p + 3 < p1; p += 4) {
        const a = ao + i * ars + p * acs
        const q = a + ars
        const a0 = A[a], a1 = A[a + acs], a2 = A[a + 2 * acs], a3 = A[a + 3 * acs]
        const q0 = A[q], q1 = A[q + acs], q2 = A[q + 2 * acs], q3 = A[q + 3 * acs]
        const b0 = bo + p * ldb
        const b1 = b0 + ldb
        const b2 = b1 + ldb
        const b3 = b2 + ldb
        for (let j = 0; j < n; j++) {
          const x = B[b0 + j], y = B[b1 + j], z = B[b2 + j], w = B[b3 + j]
          C[c + j] += a0 * x + a1 * y + a2 * z + a3 * w
          C[e + j] += q0 * x + q1 * y + q2 * z + q3 * w
        }
      }
      for (; p < p1; p++) {
        const a = ao + i * ars + p * acs
        const a0 = A[a]
        const q0 = A[a + ars]
        const b0 = bo + p * ldb
        for (let j = 0; j < n; j++) {
          const x = B[b0 + j]
          C[c + j] += a0 * x
          C[e + j] += q0 * x
        }
      }
    }
    if (i < m) {
      const c = co + i * ldc
      let p = p0
      for (; p + 3 < p1; p += 4) {
        const a = ao + i * ars + p * acs
        const a0 = A[a], a1 = A[a + acs], a2 = A[a + 2 * acs], a3 = A[a + 3 * acs]
        const b0 = bo + p * ldb
        const b1 = b0 + ldb
        const b2 = b1 + ldb
        const b3 = b2 + ldb
        for (let j = 0; j < n; j++) C[c + j] += a0 * B[b0 + j] + a1 * B[b1 + j] + a2 * B[b2 + j] + a3 * B[b3 + j]
      }
      for (; p < p1; p++) {
        const a0 = A[ao + i * ars + p * acs]
        const b0 = bo + p * ldb
        for (let j = 0; j < n; j++) C[c + j] += a0 * B[b0 + j]
      }
    }
  }
}

// The same for a B of one to three columns, where the loop over the columns is too short to be the inner one.
function mulAddNarrow(m, n, k, A, ao, ars, acs, B, bo, ldb, C, co, ldc) {
  if (ars < acs) {
    for (let p = 0; p < k; p++) {
      const a = ao + p * acs
      for (let j = 0; j < n; j++) {
        const b = B[bo + p * ldb + j]
        if (b === 0) continue
        for (let i = 0; i < m; i++) C[co + i * ldc + j] += A[a + i * ars] * b
      }
    }
    return
  }
  for (let i = 0; i < m; i++) {
    const a = ao + i * ars
    for (let j = 0; j < n; j++) {
      let s = 0
      for (let p = 0, b = bo + j; p < k; p++, b += ldb) s += A[a + p * acs] * B[b]
      C[co + i * ldc + j] += s
    }
  }
}

// C += A · Bᵀ, with A of m × k (row distance lda), B of n × k and C of m × n.
export function mulAddT(m, n, k, A, ao, lda, B, bo, ldb, C, co, ldc) {
  if (k < 4) {
    for (let i = 0; i < m; i++) {
      const c = co + i * ldc
      for (let p = 0; p < k; p++) {
        const a = A[ao + i * lda + p]
        if (a === 0) continue
        for (let j = 0, b = bo + p; j < n; j++, b += ldb) C[c + j] += a * B[b]
      }
    }
    return
  }
  let i = 0
  for (; i + 1 < m; i += 2) {
    const a = ao + i * lda
    const q = a + lda
    const c = co + i * ldc
    const e = c + ldc
    let j = 0
    for (; j + 3 < n; j += 4) {
      const b0 = bo + j * ldb
      const b1 = b0 + ldb
      const b2 = b1 + ldb
      const b3 = b2 + ldb
      let s0 = 0, s1 = 0, s2 = 0, s3 = 0, t0 = 0, t1 = 0, t2 = 0, t3 = 0
      for (let p = 0; p < k; p++) {
        const x = A[a + p], y = A[q + p]
        const u = B[b0 + p], v = B[b1 + p], w = B[b2 + p], z = B[b3 + p]
        s0 += x * u; s1 += x * v; s2 += x * w; s3 += x * z
        t0 += y * u; t1 += y * v; t2 += y * w; t3 += y * z
      }
      C[c + j] += s0; C[c + j + 1] += s1; C[c + j + 2] += s2; C[c + j + 3] += s3
      C[e + j] += t0; C[e + j + 1] += t1; C[e + j + 2] += t2; C[e + j + 3] += t3
    }
    for (; j < n; j++) {
      const b0 = bo + j * ldb
      let s = 0, t = 0
      for (let p = 0; p < k; p++) { s += A[a + p] * B[b0 + p]; t += A[q + p] * B[b0 + p] }
      C[c + j] += s
      C[e + j] += t
    }
  }
  if (i < m) {
    const a = ao + i * lda
    const c = co + i * ldc
    for (let j = 0; j < n; j++) {
      const b0 = bo + j * ldb
      let s = 0
      for (let p = 0; p < k; p++) s += A[a + p] * B[b0 + p]
      C[c + j] += s
    }
  }
}

// One picture (c × h × w) as a matrix: a column for every place of the window, a row for every weight of it.
// back = true goes the other way and adds the matrix to the picture.
export function windows(pic, po, c, h, w, kh, kw, stride, pad, oh, ow, col, back) {
  let row = 0
  for (let ch = 0; ch < c; ch++) {
    const base = po + ch * h * w
    for (let ky = 0; ky < kh; ky++) {
      for (let kx = 0; kx < kw; kx++, row++) {
        const lo = Math.min(ow, Math.max(0, Math.ceil((pad - kx) / stride)))
        const hi = Math.max(lo, Math.min(ow, Math.floor((w - 1 + pad - kx) / stride) + 1))
        let at = row * oh * ow
        for (let oy = 0; oy < oh; oy++, at += ow) {
          const y = oy * stride + ky - pad
          const inside = y >= 0 && y < h
          const from = base + y * w + kx - pad
          if (back) {
            if (inside) for (let ox = lo; ox < hi; ox++) pic[from + ox * stride] += col[at + ox]
          } else if (!inside) {
            for (let ox = 0; ox < ow; ox++) col[at + ox] = 0
          } else {
            for (let ox = 0; ox < lo; ox++) col[at + ox] = 0
            for (let ox = lo; ox < hi; ox++) col[at + ox] = pic[from + ox * stride]
            for (let ox = hi; ox < ow; ox++) col[at + ox] = 0
          }
        }
      }
    }
  }
}

// The standard normal distribution from a table with cubic pieces: wrong by less than 1e-12, and quicker than exp.
const STEPS = 256
const EDGE = 9
let cdf = null
let pdf = null

function makeBell() {
  const n = 2 * EDGE * STEPS + 2
  cdf = new Float64Array(n)
  pdf = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const x = i / STEPS - EDGE
    const f = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)
    let term = Math.abs(x)
    let sum = term
    for (let j = 3; j < 400 && term > sum * 1e-17; j += 2) { term *= x * x / j; sum += term }
    pdf[i] = f
    cdf[i] = x < 0 ? 0.5 - f * sum : 0.5 + f * sum
  }
}

export function normalCdf(x) {
  if (cdf === null) makeBell()
  if (!(x > -EDGE)) return x !== x ? x : 0
  if (x >= EDGE) return 1
  const u = (x + EDGE) * STEPS
  const i = u | 0
  const t = u - i
  const s = 1 - t
  return s * s * (1 + 2 * t) * cdf[i] + t * t * (3 - 2 * t) * cdf[i + 1] + t * s * (s * pdf[i] - t * pdf[i + 1]) / STEPS
}

export function normalPdf(x) {
  return Math.exp(-x * x / 2) * 0.3989422804014327
}
