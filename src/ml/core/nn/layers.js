// Layers. Each call makes the parameters once and gives back a function that can be used in every step:
//   const hidden = net.dense(64, 32, { start: 'he' });   …   const h = net.relu(hidden(x))
// The parameter tensors hang on the function (hidden.W, hidden.b), for pictures and for tests.
import { startWeights } from './init.js'

export const layers = {
  // y = x · W + b, with W of nIn × nOut and a row for every example
  dense(nIn, nOut, { bias = true, start = 'xavier', gain = 1, name = `dense${this.parts.length}` } = {}) {
    const W = this.param(`${name}.W`, [nIn, nOut], startWeights(start, nIn, nOut, gain))
    const b = bias ? this.param(`${name}.b`, [nOut]) : null
    return Object.assign((x) => this.affine(x, W, b), { W, b, nIn, nOut })
  },

  // Dense layers with an activation between them: sizes = [inputs, hidden …, outputs]. The last layer has none.
  // After a call: f.sums = the values before the activation, f.acts = [x, after layer 1, …, the output].
  mlp(sizes, { act = 'relu', start = act === 'relu' || act === 'leakyRelu' || act === 'gelu' || act === 'silu' ? 'he' : 'xavier', drop = 0, name = 'mlp' } = {}) {
    const list = []
    for (let i = 0; i + 1 < sizes.length; i++) {
      const end = i + 2 === sizes.length
      list.push(this.dense(sizes[i], sizes[i + 1], { start: end ? 'xavier' : start, name: `${name}.${i + 1}` }))
    }
    const f = (x) => {
      f.sums.length = 0
      f.acts.length = 0
      f.acts.push(x)
      for (let i = 0; i < list.length; i++) {
        const z = list[i](x)
        f.sums.push(z)
        x = z
        if (i + 1 < list.length) { x = this.activate(act, z); if (drop > 0) x = this.dropout(x, drop) }
        f.acts.push(x)
      }
      return x
    }
    return Object.assign(f, { layers: list, sums: [], acts: [], sizes })
  },

  // size: the window, a number or [height, width]. Pictures n × nIn × h × w become n × nOut × h′ × w′.
  conv(nIn, nOut, size = 3, { stride = 1, pad = 0, bias = true, start = 'he', gain = 1, name = `conv${this.parts.length}` } = {}) {
    const [kh, kw] = typeof size === 'number' ? [size, size] : size
    const W = this.param(`${name}.W`, [nOut, nIn, kh, kw], startWeights(start, nIn * kh * kw, nOut * kh * kw, gain))
    const b = bias ? this.param(`${name}.b`, [nOut]) : null
    const how = { stride, pad }
    return Object.assign((x) => this.conv2d(x, W, b, how), { W, b })
  },

  // A table with one row of d numbers for each of `words` words: f(ids, shape)
  embedding(words, d, { start = (data, rng) => { for (let i = 0; i < data.length; i++) data[i] = rng.normal() }, name = `embedding${this.parts.length}` } = {}) {
    const W = this.param(`${name}.W`, [words, d], startWeights(start, words, d))
    return Object.assign((ids, shape) => this.embed(W, ids, shape), { W })
  },

  batchNorm(channels, { momentum = 0.1, eps = 1e-5, name = `batchNorm${this.parts.length}` } = {}) {
    const scale = this.param(`${name}.scale`, [channels], ones)
    const shift = this.param(`${name}.shift`, [channels])
    const stats = { mean: this.keep(`${name}.mean`, channels, 0), variance: this.keep(`${name}.variance`, channels, 1) }
    const how = { momentum, eps }
    return Object.assign((x) => this.normBatch(x, scale, shift, stats, how), { scale, shift, stats })
  },

  layerNorm(d, { eps = 1e-5, name = `layerNorm${this.parts.length}` } = {}) {
    const scale = this.param(`${name}.scale`, [d], ones)
    const shift = this.param(`${name}.shift`, [d])
    const how = { eps }
    return Object.assign((x) => this.normLayer(x, scale, shift, how), { scale, shift })
  },

  // ---- recurrent layers ----
  // f(xs) with xs of steps × n × d gives { all: steps × n × H, h (and c): the last state }.
  // f.step(x, state) does one step, f.begin(n) gives the state of zeros.

  rnn(d, H, { name = `rnn${this.parts.length}` } = {}) {
    const { W, U, b } = recurrent(this, d, H, 1, name)
    const step = (x, { h }) => ({ h: this.tanh(this.affine(x, W, b, h, U)) })
    return unroll(this, step, (n) => ({ h: zeros(this, n, H) }), { W, U, b })
  },

  gru(d, H, { name = `gru${this.parts.length}` } = {}) {
    const { W, U, b } = recurrent(this, d, H, 3, name)
    const bh = this.param(`${name}.bh`, [3 * H])
    const step = (x, { h }) => ({ h: this.gruCell(this.affine(x, W, b), this.affine(h, U, bh), h) })
    return unroll(this, step, (n) => ({ h: zeros(this, n, H) }), { W, U, b, bh })
  },

  // remember: the first bias of the forget gate. 1 lets the cell keep its content from the start.
  lstm(d, H, { remember = 1, name = `lstm${this.parts.length}` } = {}) {
    const { W, U, b } = recurrent(this, d, H, 4, name)
    b.data.fill(remember, H, 2 * H)
    const step = (x, { h, c }) => {
      const z = this.affine(x, W, b, h, U)
      const next = this.lstmCell(z, c)
      return { h: this.lstmOut(z, next), c: next }
    }
    return unroll(this, step, (n) => ({ h: zeros(this, n, H), c: zeros(this, n, H) }), { W, U, b })
  },

  // ---- attention ----

  // Several heads over n × places × d. f(x, { from, causal, mask, seen }): from = another tensor to look at.
  // After a call f.last.aux holds the weights, n × heads × places × places looked at.
  attention(d, heads = 1, { bias = true, start = 'xavier', name = `attention${this.parts.length}` } = {}) {
    if (d % heads !== 0) throw new Error(`${d} columns can not be shared out to ${heads} heads`)
    const make = (part) => this.dense(d, d, { bias, start, name: `${name}.${part}` })
    const Q = make('Q'), K = make('K'), V = make('V'), O = make('O')
    const f = (x, { from = x, causal = false, mask = null, seen = null } = {}) => {
      f.last = this.attend(Q(x), K(from), V(from), { heads, causal, mask, seen })
      return O(f.last)
    }
    return Object.assign(f, { Q, K, V, O, heads, last: null })
  },

  // One block of a transformer: attention and a small dense net, each with a residual sum and a layer norm.
  // before = true: the norm stands before each part (as in GPT-2), false: after the sum (as in the first paper).
  transformerBlock(d, heads, { hidden = 4 * d, act = 'gelu', drop = 0, before = true, name = `block${this.parts.length}` } = {}) {
    const look = this.attention(d, heads, { name: `${name}.attention` })
    const think = this.mlp([d, hidden, d], { act, start: 'xavier', name: `${name}.mlp` })
    const norm1 = this.layerNorm(d, { name: `${name}.norm1` })
    const norm2 = this.layerNorm(d, { name: `${name}.norm2` })
    const f = (x, how) => {
      if (before) {
        x = this.add(x, this.dropout(look(norm1(x), how), drop))
        return this.add(x, this.dropout(think(norm2(x)), drop))
      }
      x = norm1(this.add(x, this.dropout(look(x, how), drop)))
      return norm2(this.add(x, this.dropout(think(x), drop)))
    }
    return Object.assign(f, { attention: look, mlp: think, norm1, norm2 })
  },
}

function ones(data) { data.fill(1) }

function zeros(net, n, H) {
  const t = net.take(null, false, null, null, null, 2, n, H)
  t.data.fill(0)
  return t
}

function recurrent(net, d, H, pieces, name) {
  const edge = 1 / Math.sqrt(H)
  const fill = (data, rng) => { for (let i = 0; i < data.length; i++) data[i] = edge * (2 * rng.next() - 1) }
  const W = net.param(`${name}.W`, [d, pieces * H], fill)
  const U = net.param(`${name}.U`, [H, pieces * H], fill)
  return { W, U, b: net.param(`${name}.b`, [pieces * H]) }
}

function unroll(net, step, begin, parts) {
  const f = (xs, state = null) => {
    if (xs.shape.length !== 3) throw new Error('a recurrent layer takes steps × n × d')
    const list = []
    let s = state === null ? begin(xs.shape[1]) : state
    for (let i = 0; i < xs.shape[0]; i++) { s = step(net.at(xs, i), s); list.push(s.h) }
    return { all: net.stack(list), ...s }
  }
  return Object.assign(f, parts, { step, begin })
}
