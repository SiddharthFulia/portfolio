// Batch norm, layer norm and dropout.
import { fit, show } from './tape.js'

export const norms = {
  // Every channel gets the mean 0 and the spread 1 over the batch, then its own scale and shift.
  // x: n × c, or n × c × h × w. stats: { mean, variance }, the running values that are used when nothing is trained.
  normBatch(x, scale, shift, stats, { momentum = 0.1, eps = 1e-5 } = {}) {
    const n = x.shape[0], c = x.shape[1]
    const rest = x.size / (n * c)
    if (scale.size !== c) throw new Error(`this batch norm takes ${scale.size} channels, the tensor is ${show(x)}`)
    const t = this.like(this.train ? batchBack : batchFixedBack, x.need || scale.need, x, scale, shift)
    t.k = c; t.l = rest; t.r = eps
    t.aux = fit(t.aux, 2 * c, this.type)
    const d = x.data, o = t.data, count = n * rest
    if (this.train && count < 2) throw new Error('batch norm needs at least two numbers for each channel while it trains')
    for (let j = 0; j < c; j++) {
      let u, v
      if (this.train) {
        let s = 0
        for (let i = 0; i < n; i++) for (let q = 0, a = (i * c + j) * rest; q < rest; q++) s += d[a++]
        u = s / count
        s = 0
        for (let i = 0; i < n; i++) for (let q = 0, a = (i * c + j) * rest; q < rest; q++) { const e = d[a++] - u; s += e * e }
        v = s / count
        stats.mean[j] += momentum * (u - stats.mean[j])
        stats.variance[j] += momentum * (s / (count - 1) - stats.variance[j])
      } else { u = stats.mean[j]; v = stats.variance[j] }
      const f = 1 / Math.sqrt(v + eps)
      t.aux[j] = u
      t.aux[c + j] = f
      const g = scale.data[j], b = shift.data[j]
      for (let i = 0; i < n; i++) for (let q = 0, a = (i * c + j) * rest; q < rest; q++, a++) o[a] = (d[a] - u) * f * g + b
    }
    return t
  },

  // Every row (the last axis) gets the mean 0 and the spread 1, then each column its own scale and shift.
  normLayer(x, scale, shift, { eps = 1e-5 } = {}) {
    const c = x.last
    if (scale.size !== c) throw new Error(`this layer norm takes rows of ${scale.size}, the tensor is ${show(x)}`)
    const t = this.like(layerBack, x.need || scale.need, x, scale, shift)
    const m = x.size / c
    t.k = c; t.l = m
    t.aux = fit(t.aux, 2 * m, this.type)
    const d = x.data, o = t.data, g = scale.data, b = shift.data
    for (let i = 0, a = 0; i < m; i++, a += c) {
      let s = 0
      for (let j = 0; j < c; j++) s += d[a + j]
      const u = s / c
      s = 0
      for (let j = 0; j < c; j++) { const e = d[a + j] - u; s += e * e }
      const f = 1 / Math.sqrt(s / c + eps)
      t.aux[i] = u
      t.aux[m + i] = f
      for (let j = 0; j < c; j++) o[a + j] = (d[a + j] - u) * f * g[j] + b[j]
    }
    return t
  },

  // While training each number is zero with the chance p and the others grow by 1 / (1 − p). Otherwise nothing happens.
  dropout(x, p, rng = this.rng) {
    if (!this.train || p <= 0) return x
    const t = this.like(dropBack, x.need, x)
    t.aux = fit(t.aux, x.size, this.type)
    const mask = t.aux, f = p < 1 ? 1 / (1 - p) : 0
    for (let i = 0; i < x.size; i++) { mask[i] = rng.next() < p ? 0 : f; t.data[i] = x.data[i] * mask[i] }
    return t
  },
}

function batchBack(t) {
  const { a: x, b: scale, c: shift, grad: g, k: c, l: rest } = t
  const n = x.shape[0], d = x.data, count = n * rest
  for (let j = 0; j < c; j++) {
    const u = t.aux[j], f = t.aux[c + j], s = scale.data[j]
    let sum = 0, along = 0
    for (let i = 0; i < n; i++) for (let q = 0, a = (i * c + j) * rest; q < rest; q++, a++) { sum += g[a]; along += g[a] * (d[a] - u) * f }
    if (scale.need) scale.grad[j] += along
    if (shift.need) shift.grad[j] += sum
    if (!x.need) continue
    const mean = sum / count, pull = along / count
    for (let i = 0; i < n; i++) for (let q = 0, a = (i * c + j) * rest; q < rest; q++, a++) x.grad[a] += s * f * (g[a] - mean - (d[a] - u) * f * pull)
  }
}

function batchFixedBack(t) {
  const { a: x, b: scale, c: shift, grad: g, k: c, l: rest } = t
  for (let a = 0; a < t.size; a++) {
    const j = ((a / rest) | 0) % c
    if (scale.need) scale.grad[j] += g[a] * (x.data[a] - t.aux[j]) * t.aux[c + j]
    if (shift.need) shift.grad[j] += g[a]
    if (x.need) x.grad[a] += g[a] * t.aux[c + j] * scale.data[j]
  }
}

function layerBack(t) {
  const { a: x, b: scale, c: shift, grad: g, k: c, l: m } = t
  const d = x.data, s = scale.data
  for (let i = 0, a = 0; i < m; i++, a += c) {
    const u = t.aux[i], f = t.aux[m + i]
    let sum = 0, along = 0
    for (let j = 0; j < c; j++) {
      const e = (d[a + j] - u) * f
      if (scale.need) scale.grad[j] += g[a + j] * e
      if (shift.need) shift.grad[j] += g[a + j]
      sum += g[a + j] * s[j]
      along += g[a + j] * s[j] * e
    }
    if (!x.need) continue
    sum /= c
    along /= c
    for (let j = 0; j < c; j++) x.grad[a + j] += f * (g[a + j] * s[j] - sum - (d[a + j] - u) * f * along)
  }
}

function dropBack(t) {
  const g = t.grad, d = t.a.grad, mask = t.aux
  for (let i = 0; i < t.size; i++) d[i] += g[i] * mask[i]
}
