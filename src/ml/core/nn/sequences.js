// Words, steps in time and attention.
import { mulAdd, mulAddT } from './kernels.js'
import { softmaxRows } from './activations.js'
import { fit, fitInts, show } from './tape.js'

export const sequences = {
  // Rows of a table: W is words × d, ids are whole numbers, the result is [...shape, d].
  embed(W, ids, shape = [ids.length]) {
    const d = W.shape[1]
    const from = ids.data || ids
    const rank = shape.length
    const t = this.take(embedBack, W.need, W, null, null, rank + 1, shape[0], rank > 1 ? shape[1] : d, rank > 2 ? shape[2] : d, d)
    const m = t.size / d
    t.ints = fitInts(t.ints, m)
    t.k = d; t.l = m
    for (let i = 0, a = 0; i < m; i++) {
      const id = from[i]
      if (!(id >= 0 && id < W.shape[0])) throw new Error(`embed: there is no row ${id}, the table has ${W.shape[0]}`)
      t.ints[i] = id
      for (let j = 0, b = id * d; j < d; j++) t.data[a++] = W.data[b++]
    }
    return t
  },

  // ---- LSTM. z = x · W + h · U + b holds four pieces in a row: input, forget, new, output ----

  // c′ = forget ∘ c + input ∘ tanh(new)
  lstmCell(z, c) {
    const H = c.last
    const t = this.like(lstmCellBack, z.need || c.need, z, c, null, c)
    const m = c.size / H
    t.k = H; t.l = m
    t.aux = fit(t.aux, 3 * c.size, this.type)
    const x = z.data, old = c.data, o = t.data, g = t.aux
    for (let r = 0, i = 0, q = 0; r < m; r++, q += 4 * H) {
      for (let j = 0; j < H; j++, i++) {
        const admit = 1 / (1 + Math.exp(-x[q + j]))
        const keep = 1 / (1 + Math.exp(-x[q + H + j]))
        const fresh = Math.tanh(x[q + 2 * H + j])
        g[3 * i] = admit; g[3 * i + 1] = keep; g[3 * i + 2] = fresh
        o[i] = keep * old[i] + admit * fresh
      }
    }
    return t
  },

  // h′ = output ∘ tanh(c′)
  lstmOut(z, c) {
    const H = c.last
    const t = this.like(lstmOutBack, z.need || c.need, z, c, null, c)
    const m = c.size / H
    t.k = H; t.l = m
    t.aux = fit(t.aux, 2 * c.size, this.type)
    const x = z.data, d = c.data, o = t.data, g = t.aux
    for (let r = 0, i = 0, q = 3 * H; r < m; r++, q += 4 * H) {
      for (let j = 0; j < H; j++, i++) {
        const gate = 1 / (1 + Math.exp(-x[q + j]))
        const v = Math.tanh(d[i])
        g[2 * i] = gate; g[2 * i + 1] = v
        o[i] = gate * v
      }
    }
    return t
  },

  // ---- GRU. gx = x · W + b and gh = h · U + bh hold three pieces: reset, update, new ----

  // new = tanh(gx + reset ∘ gh), h′ = (1 − update) ∘ new + update ∘ h
  gruCell(gx, gh, h) {
    const H = h.last
    const t = this.like(gruBack, gx.need || gh.need || h.need, gx, gh, h, h)
    const m = h.size / H
    t.k = H; t.l = m
    t.aux = fit(t.aux, 3 * h.size, this.type)
    const x = gx.data, y = gh.data, old = h.data, o = t.data, g = t.aux
    for (let r = 0, i = 0, q = 0; r < m; r++, q += 3 * H) {
      for (let j = 0; j < H; j++, i++) {
        const reset = 1 / (1 + Math.exp(-x[q + j] - y[q + j]))
        const keep = 1 / (1 + Math.exp(-x[q + H + j] - y[q + H + j]))
        const fresh = Math.tanh(x[q + 2 * H + j] + reset * y[q + 2 * H + j])
        g[3 * i] = reset; g[3 * i + 1] = keep; g[3 * i + 2] = fresh
        o[i] = (1 - keep) * fresh + keep * old[i]
      }
    }
    return t
  },

  // ---- attention ----

  // softmax(Q Kᵀ / √d + mask) V, for `heads` heads that each see an equal share of the columns.
  // q: n × Tq × D, k and v: n × Tk × D. causal: place i sees only the places up to i.
  // mask: Uint8Array with 1 where looking is allowed, Tq × Tk or n × Tq × Tk. seen: n × Tk, 0 for padding.
  // The weights are afterwards in t.aux, n × heads × Tq × Tk.
  attend(q, k, v, { heads = 1, causal = false, mask = null, seen = null } = {}) {
    if (q.shape.length !== 3) throw new Error(`attend takes n × places × width, this is ${show(q)}`)
    const [n, tq, D] = q.shape
    const tk = k.shape[1]
    const d = D / heads
    if (d !== Math.floor(d)) throw new Error(`${D} columns can not be shared out to ${heads} heads`)
    if (k.shape[0] !== n || v.size !== k.size || k.shape[2] !== D) throw new Error(`attend: ${show(q)}, ${show(k)} and ${show(v)} do not fit`)
    const t = this.like(attendBack, q.need || k.need || v.need, q, k, v)
    t.k = heads
    t.more = this
    const cells = tq * tk
    t.aux = fit(t.aux, n * heads * cells, this.type)
    const A = t.aux, f = 1 / Math.sqrt(d)
    for (let i = 0; i < n * heads * cells; i++) A[i] = 0
    t.data.fill(0)
    for (let b = 0, at = 0; b < n; b++) {
      for (let h = 0; h < heads; h++, at += cells) {
        const qo = b * tq * D + h * d, ko = b * tk * D + h * d
        mulAddT(tq, tk, d, q.data, qo, D, k.data, ko, D, A, at, tk)
        for (let i = 0; i < cells; i++) A[at + i] *= f
        if (causal) for (let i = 0; i < tq; i++) for (let j = i + 1; j < tk; j++) A[at + i * tk + j] = -Infinity
        if (mask !== null) { const from = mask.length > cells ? b * cells : 0; for (let i = 0; i < cells; i++) if (!mask[from + i]) A[at + i] = -Infinity }
        if (seen !== null) for (let j = 0; j < tk; j++) if (!seen[b * tk + j]) for (let i = 0; i < tq; i++) A[at + i * tk + j] = -Infinity
        softmaxRows(A, at, tq, tk, tk)
        mulAdd(tq, d, tk, A, at, tk, 1, v.data, ko, D, t.data, qo, D)
      }
    }
    return t
  },

  // Sines and cosines that tell the places apart: places × d, without a gradient.
  positions(places, d) {
    const t = this.take(null, false, null, null, null, 2, places, d)
    if (!this.waves || this.waves.length !== places * d || this.waves.d !== d) {
      const w = new this.type(places * d)
      w.d = d
      for (let i = 0; i < places; i++) {
        for (let j = 0; j < d; j++) {
          const angle = i / Math.pow(10000, (j - (j % 2)) / d)
          w[i * d + j] = j % 2 === 0 ? Math.sin(angle) : Math.cos(angle)
        }
      }
      this.waves = w
    }
    t.data = this.waves
    return t
  },
}

function embedBack(t) {
  const g = t.grad, W = t.a.grad, d = t.k
  for (let i = 0, a = 0; i < t.l; i++) for (let j = 0, b = t.ints[i] * d; j < d; j++) W[b++] += g[a++]
}

function lstmCellBack(t) {
  const { a: z, b: c, grad: d, aux: g, k: H } = t
  for (let r = 0, i = 0, q = 0; r < t.l; r++, q += 4 * H) {
    for (let j = 0; j < H; j++, i++) {
      const admit = g[3 * i], keep = g[3 * i + 1], fresh = g[3 * i + 2]
      if (z.need) {
        z.grad[q + j] += d[i] * fresh * admit * (1 - admit)
        z.grad[q + H + j] += d[i] * c.data[i] * keep * (1 - keep)
        z.grad[q + 2 * H + j] += d[i] * admit * (1 - fresh * fresh)
      }
      if (c.need) c.grad[i] += d[i] * keep
    }
  }
}

function lstmOutBack(t) {
  const { a: z, b: c, grad: d, aux: g, k: H } = t
  for (let r = 0, i = 0, q = 3 * H; r < t.l; r++, q += 4 * H) {
    for (let j = 0; j < H; j++, i++) {
      const gate = g[2 * i], v = g[2 * i + 1]
      if (z.need) z.grad[q + j] += d[i] * v * gate * (1 - gate)
      if (c.need) c.grad[i] += d[i] * gate * (1 - v * v)
    }
  }
}

function gruBack(t) {
  const { a: gx, b: gh, c: h, grad: d, aux: g, k: H } = t
  for (let r = 0, i = 0, q = 0; r < t.l; r++, q += 3 * H) {
    for (let j = 0; j < H; j++, i++) {
      const reset = g[3 * i], keep = g[3 * i + 1], fresh = g[3 * i + 2]
      const inside = d[i] * (1 - keep) * (1 - fresh * fresh)
      const turn = d[i] * (h.data[i] - fresh) * keep * (1 - keep)
      const open = inside * gh.data[q + 2 * H + j] * reset * (1 - reset)
      if (gx.need) { gx.grad[q + j] += open; gx.grad[q + H + j] += turn; gx.grad[q + 2 * H + j] += inside }
      if (gh.need) { gh.grad[q + j] += open; gh.grad[q + H + j] += turn; gh.grad[q + 2 * H + j] += inside * reset }
      if (h.need) h.grad[i] += d[i] * keep
    }
  }
}

function attendBack(t) {
  const { a: q, b: k, c: v, grad: g, aux: A, k: heads } = t
  const [n, tq, D] = q.shape
  const tk = k.shape[1]
  const d = D / heads
  const cells = tq * tk
  const f = 1 / Math.sqrt(d)
  const S = t.more.scratch(1, cells)
  for (let b = 0, at = 0; b < n; b++) {
    for (let h = 0; h < heads; h++, at += cells) {
      const qo = b * tq * D + h * d, ko = b * tk * D + h * d
      if (v.need) mulAdd(tk, d, tq, A, at, 1, tk, g, qo, D, v.grad, ko, D)
      if (!q.need && !k.need) continue
      for (let i = 0; i < cells; i++) S[i] = 0
      mulAddT(tq, tk, d, g, qo, D, v.data, ko, D, S, 0, tk)
      for (let i = 0; i < tq; i++) {
        let s = 0
        for (let j = 0; j < tk; j++) s += S[i * tk + j] * A[at + i * tk + j]
        for (let j = 0; j < tk; j++) S[i * tk + j] = f * A[at + i * tk + j] * (S[i * tk + j] - s)
      }
      if (q.need) mulAdd(tq, d, tk, S, 0, tk, 1, k.data, ko, D, q.grad, qo, D)
      if (k.need) mulAdd(tk, d, tq, S, 0, 1, tk, q.data, qo, D, k.grad, ko, D)
    }
  }
}
