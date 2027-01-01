// Functions of one number, used on every number of a tensor, and softmax.
// Each has its own loop: one loop that calls a function for every number would be several times slower.
import { normalCdf, normalPdf } from './kernels.js'

export const activations = {
  relu(a) {
    const t = this.like(reluBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) { const v = x[i]; o[i] = v > 0 ? v : v !== v ? v : 0 }
    return t
  },

  leakyRelu(a, slope = 0.01) {
    const t = this.like(leakyBack, a.need, a), x = a.data, o = t.data
    t.r = slope
    for (let i = 0; i < t.size; i++) { const v = x[i]; o[i] = v > 0 ? v : v * slope }
    return t
  },

  // x · Φ(x), with Φ the normal distribution
  gelu(a) {
    const t = this.like(geluBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = x[i] * normalCdf(x[i])
    return t
  },

  // x · sigmoid(x), also called swish
  silu(a) {
    const t = this.like(siluBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = x[i] / (1 + Math.exp(-x[i]))
    return t
  },

  tanh(a) {
    const t = this.like(tanhBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = Math.tanh(x[i])
    return t
  },

  sigmoid(a) {
    const t = this.like(sigmoidBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = 1 / (1 + Math.exp(-x[i]))
    return t
  },

  // log(1 + eˣ), a smooth relu that is never zero
  softplus(a) {
    const t = this.like(softplusBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) { const v = x[i]; o[i] = (v > 0 ? v : 0) + Math.log1p(Math.exp(-Math.abs(v))) }
    return t
  },

  exp(a) {
    const t = this.like(expBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = Math.exp(x[i])
    return t
  },

  log(a) {
    const t = this.like(logBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = Math.log(x[i])
    return t
  },

  sqrt(a) {
    const t = this.like(sqrtBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = Math.sqrt(x[i])
    return t
  },

  square(a) {
    const t = this.like(squareBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = x[i] * x[i]
    return t
  },

  sin(a) {
    const t = this.like(sinBack, a.need, a), x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = Math.sin(x[i])
    return t
  },

  // kept between low and high; no gradient where it is cut
  clamp(a, low, high) {
    const t = this.like(clampBack, a.need, a), x = a.data, o = t.data
    t.p = low
    t.q = high
    for (let i = 0; i < t.size; i++) { const v = x[i]; o[i] = v < low ? low : v > high ? high : v }
    return t
  },

  // the smaller of two tensors of one shape, number by number
  min(a, b) {
    const t = this.like(minBack, a.need || b.need, a, b), x = a.data, y = b.data, o = t.data
    if (a.size !== b.size) throw new Error('min: the shapes differ')
    for (let i = 0; i < t.size; i++) o[i] = x[i] <= y[i] ? x[i] : y[i]
    return t
  },

  // shares along the last axis that add up to 1
  softmax(a) {
    const t = this.like(softmaxBack, a.need, a)
    t.k = a.last
    t.data.set(a.data)
    softmaxRows(t.data, 0, t.size / t.k, t.k, t.k)
    return t
  },

  logSoftmax(a) {
    const t = this.like(logSoftmaxBack, a.need, a), x = a.data, o = t.data, k = a.last
    t.k = k
    for (let r = 0; r < t.size; r += k) {
      let top = -Infinity
      for (let j = 0; j < k; j++) if (x[r + j] > top) top = x[r + j]
      let sum = 0
      for (let j = 0; j < k; j++) sum += Math.exp(x[r + j] - top)
      const s = top + Math.log(sum)
      for (let j = 0; j < k; j++) o[r + j] = x[r + j] - s
    }
    return t
  },

  // one number from each row: a[i, which[i]]. The chosen action, the right next letter.
  pick(a, which) {
    const k = a.last
    const m = a.size / k
    const t = this.take(pickBack, a.need, a, null, null, 1, m)
    t.k = k
    t.ints = t.ints !== null && t.ints.length >= m ? t.ints : new Int32Array(m)
    const from = which.data || which
    for (let i = 0; i < m; i++) { t.ints[i] = from[i]; t.data[i] = a.data[i * k + t.ints[i]] }
    return t
  },

  // an activation by its name, for a setting that the visitor chooses
  activate(name, a) {
    if (name === 'none') return a
    if (!NAMES.includes(name)) throw new Error(`there is no activation "${name}"`)
    return this[name](a)
  },
}

const NAMES = ['relu', 'leakyRelu', 'gelu', 'silu', 'tanh', 'sigmoid', 'softplus', 'sin']

// Turns rows of k numbers, `step` apart, into shares, in place. A row of only −∞ becomes zeros.
export function softmaxRows(x, at, rows, k, step) {
  for (let r = 0, q = at; r < rows; r++, q += step) {
    let top = -Infinity
    for (let j = 0; j < k; j++) if (x[q + j] > top) top = x[q + j]
    if (top === -Infinity) { for (let j = 0; j < k; j++) x[q + j] = 0; continue }
    let sum = 0
    for (let j = 0; j < k; j++) { const e = Math.exp(x[q + j] - top); x[q + j] = e; sum += e }
    const f = 1 / sum
    for (let j = 0; j < k; j++) x[q + j] *= f
  }
}

function reluBack(t) { const g = t.grad, o = t.data, d = t.a.grad; for (let i = 0; i < t.size; i++) if (o[i] > 0) d[i] += g[i] }
function leakyBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad, r = t.r; for (let i = 0; i < t.size; i++) d[i] += x[i] > 0 ? g[i] : g[i] * r }
function geluBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] * (normalCdf(x[i]) + x[i] * normalPdf(x[i])) }
function siluBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) { const s = 1 / (1 + Math.exp(-x[i])); d[i] += g[i] * s * (1 + x[i] * (1 - s)) } }
function tanhBack(t) { const g = t.grad, o = t.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] * (1 - o[i] * o[i]) }
function sigmoidBack(t) { const g = t.grad, o = t.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] * o[i] * (1 - o[i]) }
function softplusBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] / (1 + Math.exp(-x[i])) }
function expBack(t) { const g = t.grad, o = t.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] * o[i] }
function logBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] / x[i] }
function sqrtBack(t) { const g = t.grad, o = t.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += 0.5 * g[i] / o[i] }
function squareBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += 2 * g[i] * x[i] }
function sinBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) d[i] += g[i] * Math.cos(x[i]) }
function clampBack(t) { const g = t.grad, x = t.a.data, d = t.a.grad; for (let i = 0; i < t.size; i++) if (x[i] >= t.p && x[i] <= t.q) d[i] += g[i] }

function minBack(t) {
  const g = t.grad, x = t.a.data, y = t.b.data
  for (let i = 0; i < t.size; i++) {
    if (x[i] <= y[i]) { if (t.a.need) t.a.grad[i] += g[i] } else if (t.b.need) t.b.grad[i] += g[i]
  }
}

function softmaxBack(t) {
  const g = t.grad, o = t.data, d = t.a.grad, k = t.k
  for (let r = 0; r < t.size; r += k) {
    let s = 0
    for (let j = r; j < r + k; j++) s += g[j] * o[j]
    for (let j = r; j < r + k; j++) d[j] += o[j] * (g[j] - s)
  }
}

function logSoftmaxBack(t) {
  const g = t.grad, o = t.data, d = t.a.grad, k = t.k
  for (let r = 0; r < t.size; r += k) {
    let s = 0
    for (let j = r; j < r + k; j++) s += g[j]
    for (let j = r; j < r + k; j++) d[j] += g[j] - Math.exp(o[j]) * s
  }
}

function pickBack(t) {
  const g = t.grad, d = t.a.grad
  for (let i = 0; i < t.size; i++) d[i * t.k + t.ints[i]] += g[i]
}
