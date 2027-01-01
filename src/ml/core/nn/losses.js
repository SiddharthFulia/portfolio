// Losses. Each is one number: the mean over the rows, unless it says something else.
import { fitInts, fit, show } from './tape.js'

const numbers = (x) => x.data || x

export const losses = {
  // mean of (a − b)² over all numbers. b: a tensor or plain numbers
  mse(a, b) {
    const t = this.take(mseBack, a.need || b.need === true, a, b.data ? b : null, null, 0)
    const x = a.data, y = numbers(b)
    if (y.length < a.size) throw new Error(`mse: ${y.length} targets for ${show(a)}`)
    t.more = y
    let s = 0
    for (let i = 0; i < a.size; i++) { const e = x[i] - y[i]; s += e * e }
    t.data[0] = s / a.size
    return t
  },

  // half a square near zero, a straight line beyond `edge`: one wild target does not pull the whole net
  huber(a, b, edge = 1) {
    const t = this.take(huberBack, a.need, a, null, null, 0)
    const x = a.data, y = numbers(b)
    t.more = y
    t.r = edge
    let s = 0
    for (let i = 0; i < a.size; i++) { const e = Math.abs(x[i] - y[i]); s += e <= edge ? 0.5 * e * e : edge * (e - 0.5 * edge) }
    t.data[0] = s / a.size
    return t
  },

  // −log of the share that softmax gives to the right class. z: the raw outputs (logits), last axis = classes.
  // labels: class numbers, one for each row; a negative one is left out. weights: one factor for each row.
  // The mean is over the rows that count. t.aux holds the shares afterwards.
  crossEntropy(z, labels, { weights = null } = {}) {
    const k = z.last
    const m = z.size / k
    const t = this.take(crossEntropyBack, z.need, z, null, null, 0)
    const y = numbers(labels)
    const x = z.data
    if (y.length < m) throw new Error(`crossEntropy: ${y.length} labels for ${m} rows`)
    t.k = k
    t.l = m
    t.aux = fit(t.aux, z.size, this.type)
    t.ints = fitInts(t.ints, m)
    t.more = weights === null ? null : numbers(weights)
    const p = t.aux
    let sum = 0, count = 0
    for (let i = 0, r = 0; i < m; i++, r += k) {
      const c = y[i]
      t.ints[i] = c
      if (c >= k) throw new Error(`crossEntropy: class ${c}, but there are only ${k} outputs`)
      let top = -Infinity
      for (let j = 0; j < k; j++) if (x[r + j] > top) top = x[r + j]
      let all = 0
      for (let j = 0; j < k; j++) { const e = Math.exp(x[r + j] - top); p[r + j] = e; all += e }
      for (let j = 0; j < k; j++) p[r + j] /= all
      if (c < 0) continue
      count++
      const miss = top + Math.log(all) - x[r + c]
      sum += t.more === null ? miss : miss * t.more[i]
    }
    t.r = count > 0 ? 1 / count : 0
    t.data[0] = sum * t.r
    return t
  },

  // Binary cross entropy. z: the raw outputs (logits), targets: 0 … 1. Mean over all numbers.
  bce(z, targets) {
    const t = this.take(bceBack, z.need, z, null, null, 0)
    const x = z.data, y = numbers(targets)
    if (y.length < z.size) throw new Error(`bce: ${y.length} targets for ${show(z)}`)
    t.more = y
    let s = 0
    for (let i = 0; i < z.size; i++) s += (x[i] > 0 ? x[i] : 0) - x[i] * y[i] + Math.log1p(Math.exp(-Math.abs(x[i])))
    t.data[0] = s / z.size
    return t
  },

  // Distance of N(mean, e^logVar) from N(0, 1), the second part of a variational autoencoder.
  // The sum over the columns, the mean over the rows.
  kl(mean, logVar) {
    const t = this.take(klBack, mean.need || logVar.need, mean, logVar, null, 0)
    const u = mean.data, v = logVar.data
    t.r = 1 / mean.shape[0]
    let s = 0
    for (let i = 0; i < mean.size; i++) s += u[i] * u[i] + Math.exp(v[i]) - v[i] - 1
    t.data[0] = 0.5 * s * t.r
    return t
  },
}

function mseBack(t) {
  const x = t.a.data, y = t.more, n = t.a.size, f = 2 * t.grad[0] / n
  if (t.a.need) { const d = t.a.grad; for (let i = 0; i < n; i++) d[i] += f * (x[i] - y[i]) }
  if (t.b !== null && t.b.need) { const d = t.b.grad; for (let i = 0; i < n; i++) d[i] -= f * (x[i] - y[i]) }
}

function huberBack(t) {
  const x = t.a.data, y = t.more, n = t.a.size, d = t.a.grad, f = t.grad[0] / n, r = t.r
  for (let i = 0; i < n; i++) { const e = x[i] - y[i]; d[i] += f * (e > r ? r : e < -r ? -r : e) }
}

function crossEntropyBack(t) {
  const d = t.a.grad, p = t.aux, k = t.k
  for (let i = 0, r = 0; i < t.l; i++, r += k) {
    const c = t.ints[i]
    if (c < 0) continue
    const f = t.more === null ? t.grad[0] * t.r : t.grad[0] * t.r * t.more[i]
    for (let j = 0; j < k; j++) d[r + j] += f * p[r + j]
    d[r + c] -= f
  }
}

function bceBack(t) {
  const x = t.a.data, y = t.more, n = t.a.size, d = t.a.grad, f = t.grad[0] / n
  for (let i = 0; i < n; i++) d[i] += f * (1 / (1 + Math.exp(-x[i])) - y[i])
}

function klBack(t) {
  const u = t.a.data, v = t.b.data, f = t.grad[0] * t.r
  if (t.a.need) { const d = t.a.grad; for (let i = 0; i < t.a.size; i++) d[i] += f * u[i] }
  if (t.b.need) { const d = t.b.grad; for (let i = 0; i < t.b.size; i++) d[i] += 0.5 * f * (Math.exp(v[i]) - 1) }
}
