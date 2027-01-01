// Tests of src/ml/core/nn: node scripts/ml/test-nn.mjs [part of a name]
// 1. every operation and layer against PyTorch, values and gradients, with 64 and with 32 bits (ref/nn.json, made by ref/nn.py)
// 2. every gradient against finite differences
// 3. memory that is used again, the same seed, saving, and sentences for wrong shapes
import { readFileSync } from 'node:fs'
import { makeNet, checkGradients, clipNorm, clipValue, normalCdf } from '../../src/ml/core/nn/index.js'
import { makeRng } from '../../src/ml/core/rng.js'
import { makeOptimiser } from '../../src/ml/core/optim.js'

const ref = JSON.parse(readFileSync(new URL('./ref/nn.json', import.meta.url), 'utf8'))
const only = process.argv[2] ?? ''
const begin = performance.now()

// the same numbers as class Draw in ref/nn.py
function draw(seed) {
  let s = seed
  const even = () => { s = (s * 48271) % 2147483647; return s / 2147483647 }
  return { even, next: even, plain: (size, scale = 1, shift = 0) => Float64Array.from({ length: size }, () => (2 * even() - 1) * scale + shift) }
}

const LABELS = [2, 0, 1, 2, 1]
const count = (shape) => shape.reduce((a, b) => a * b, 1)

// A case gets the net n, v(shape, scale, shift) for a new parameter tensor and the source of numbers d. It gives a function
// that builds the output. Layers may be made too: all parameters are filled afterwards, in the order in which they were made.
const unary = (name, scale, shift, ...more) => (n, v) => { const a = v([4, 5], scale, shift); return () => n[name](a, ...more) }
const binary = (name, s, q, ...range) => (n, v) => { const a = v(s), b = v(q, ...range); return () => n[name](a, b) }
const shaped = (shape, f) => (n, v) => { const a = v(shape); return () => f(n, a) }
const looking = (heads, how, other = null) => (n, v) => {
  const f = n.attention(6, heads), x = v([2, 4, 6]), from = other ? v(other) : x
  return () => f(x, { from, ...how })
}
const SEQ = (kind) => (n, v, d) => { const f = n[kind](4, 5); return () => f(n.input(xs(d), [6, 3, 4])).all }
const xs = (d) => (d.xs ??= d.plain(72))
const pool = (name, shape, ...how) => shaped(shape, (n, a) => n[name](a, ...how))
const conv = (shape, W, b, how) => (n, v) => { const x = v(shape), w = v(W), c = b ? v([b]) : null; return () => n.conv2d(x, w, c, how) }

const cases = {
  add: binary('add', [3, 4], [3, 4]), add_row: binary('add', [3, 4], [4]), add_column: binary('add', [3, 4], [3, 1]),
  add_channel: binary('add', [2, 3, 2, 2], [3, 1, 1]), add_one: binary('add', [3, 4], [1]), add_table: binary('add', [2, 3, 4], [3, 4]),
  sub: binary('sub', [3, 4], [3, 4]), sub_column: binary('sub', [3, 4], [3, 1]),
  mul: binary('mul', [3, 4], [3, 4]), mul_row: binary('mul', [3, 4], [4]), mul_channel: binary('mul', [2, 3, 2, 2], [3, 1, 1]), mul_one: binary('mul', [3, 4], [1]),
  mul_self: shaped([3, 4], (n, a) => n.mul(a, a)),
  div: binary('div', [3, 4], [3, 4], 0.5, 2), div_column: binary('div', [3, 4], [3, 1], 0.5, 2),
  scale: shaped([3, 4], (n, a) => n.scale(a, 2.5, -1)),
  reshape: shaped([3, 4], (n, a) => n.tanh(n.reshape(a, [2, 6]))),
  at: shaped([3, 2, 4], (n, a) => n.at(a, 1)), part: shaped([5, 4], (n, a) => n.part(a, 1, 4)),
  slice_1: shaped([3, 6, 2], (n, a) => n.slice(a, 1, 1, 4)), slice_2: shaped([3, 2, 6], (n, a) => n.slice(a, 2, 2, 5)),
  concat_0: (n, v) => { const a = v([2, 3]), b = v([4, 3]); return () => n.concat([a, b], 0) },
  concat_1: (n, v) => { const a = v([3, 2, 2]), b = v([3, 1, 2]), c = v([3, 3, 2]); return () => n.concat([a, b, c], 1) },
  stack: (n, v) => { const a = v([3, 2]), b = v([3, 2]); return () => n.stack([a, b]) },
  swap_01: shaped([3, 4], (n, a) => n.swap(a, 0, 1)), swap_12: shaped([2, 3, 4], (n, a) => n.swap(a, 1, 2)),
  swap_02: shaped([2, 3, 4], (n, a) => n.swap(a, 2, 0)), swap_13: shaped([2, 3, 2, 4], (n, a) => n.swap(a, 1, 3)),
  sum: shaped([3, 4], (n, a) => n.sum(a)), mean: shaped([3, 4], (n, a) => n.mean(a)),
  sum_0: shaped([3, 4, 2], (n, a) => n.sum(a, 0)), sum_1: shaped([3, 4, 2], (n, a) => n.sum(a, 1)), mean_last: shaped([3, 4, 2], (n, a) => n.mean(a, -1)),
  matmul: binary('matmul', [7, 9], [9, 11]), matmul_long: binary('matmul', [3, 70], [70, 5]), matmul_narrow: binary('matmul', [5, 6], [6, 1]),
  matmul_short: binary('matmul', [5, 2], [2, 6]), matmul_many: binary('matmul', [2, 3, 4], [4, 5]), matmul_pairs: binary('matmul', [2, 3, 4], [2, 4, 5]),
  matmul_turned: (n, v) => { const a = v([6, 5]), b = v([7, 5]); return () => n.matmul(a, b, true) },
  matmul_pairs_turned: (n, v) => { const a = v([2, 3, 4]), b = v([2, 5, 4]); return () => n.matmul(a, b, true) },
  affine: (n, v) => { const x = v([5, 6]), f = n.dense(6, 4); return () => f(x) },
  affine_deep: (n, v) => { const x = v([2, 3, 6]), f = n.dense(6, 4); return () => f(x) },
  affine_two: (n, v) => { const x = v([5, 3]), W = v([3, 4]), b = v([4]), h = v([5, 6]), U = v([6, 4]); return () => n.affine(x, W, b, h, U) },

  relu: unary('relu', 2), leaky_relu: unary('leakyRelu', 2, 0, 0.1), gelu: unary('gelu', 4), silu: unary('silu', 4), tanh: unary('tanh', 2), sigmoid: unary('sigmoid', 3),
  softplus: unary('softplus', 5), exp: unary('exp'), log: unary('log', 1, 1.5), sqrt: unary('sqrt', 1, 1.5), square: unary('square'), sin: unary('sin', 3),
  clamp: unary('clamp', 1, 0, -0.4, 0.6), min: binary('min', [4, 5], [4, 5]), softmax: unary('softmax', 3),
  log_softmax: (n, v) => { const a = v([2, 3, 5], 3); return () => n.logSoftmax(a) },
  pick: shaped([5, 3], (n, a) => n.pick(a, LABELS)),
  mse: binary('mse', [4, 5], [4, 5]),
  huber: (n, v, d) => { const a = v([4, 5], 3); return () => n.huber(a, (d.ys ??= d.plain(20)), 0.8) },
  cross_entropy: (n, v) => { const a = v([5, 3], 3); return () => n.crossEntropy(a, LABELS) },
  cross_entropy_gaps: (n, v) => { const a = v([5, 3], 3); return () => n.crossEntropy(a, [2, -1, 1, -1, 1]) },
  cross_entropy_weights: (n, v) => { const a = v([5, 3], 3); return () => n.crossEntropy(a, LABELS, { weights: [1, 2, 0.5, 0, -1] }) },
  bce: (n, v, d) => { const a = v([4, 5], 4); return () => n.bce(a, (d.ys ??= d.plain(20, 0.5, 0.5))) },
  kl: binary('kl', [4, 3], [4, 3]),

  conv: conv([2, 2, 5, 6], [3, 2, 3, 3], 3, { pad: 1 }), conv_stride: conv([2, 2, 7, 6], [3, 2, 3, 2], 0, { stride: 2, pad: 1 }),
  conv_point: conv([2, 3, 3, 3], [4, 3, 1, 1], 4), conv_big: conv([1, 1, 4, 4], [2, 1, 5, 5], 2, { stride: 3, pad: 4 }),
  max_pool: pool('maxPool', [2, 2, 4, 6], 2), max_pool_step: pool('maxPool', [2, 2, 5, 5], 3, 1), max_pool_line: pool('maxPool', [2, 2, 1, 6], [1, 2]),
  avg_pool: pool('avgPool', [2, 2, 4, 6], 2), avg_pool_step: pool('avgPool', [2, 2, 5, 5], 3, 2), upsample: pool('upsample', [2, 2, 2, 3], 2),

  batch_norm: (n, v) => { const x = v([6, 3]), f = n.batchNorm(3); return () => f(x) },
  batch_norm_pictures: (n, v) => { const x = v([3, 3, 2, 4]), f = n.batchNorm(3); return () => f(x) },
  batch_norm_fixed: (n, v) => {
    const x = v([6, 3]), f = n.batchNorm(3)
    f.stats.mean.set([0.1, -0.2, 0.3]); f.stats.variance.set([0.5, 1, 2])
    return () => { n.train = false; const t = f(x); n.train = true; return t }
  },
  layer_norm: (n, v) => { const x = v([2, 3, 5]), f = n.layerNorm(5); return () => f(x) },
  dropout: (n, v, d) => {
    const x = v([4, 5])
    let drawn = null
    return () => { drawn ??= Array.from({ length: 20 }, d.even); let i = 0; return n.dropout(x, 0.3, { next: () => drawn[i++] }) }
  },

  embed: (n, v) => { const f = n.embedding(6, 3); return () => f([1, 4, 1, 0, 2, 4], [2, 3]) },
  rnn: SEQ('rnn'), gru: SEQ('gru'), lstm: SEQ('lstm'),
  attention: looking(1), attention_heads: looking(3), attention_causal: looking(2, { causal: true }),
  attention_mask: looking(2, { mask: Uint8Array.from([1, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1]) }),
  attention_seen: looking(2, { seen: [1, 1, 1, 0, 1, 1, 0, 0] }), attention_across: looking(2, {}, [2, 5, 6]),
  transformer_before: (n, v) => { const f = n.transformerBlock(6, 2, { hidden: 8 }), x = v([2, 4, 6]); return () => f(x, { causal: true }) },
  transformer_after: (n, v) => { const f = n.transformerBlock(6, 2, { hidden: 8, before: false }), x = v([2, 4, 6]); return () => f(x, { causal: true }) },
}

let bad = 0
const wrong = (text) => { bad++; console.log(`  wrong: ${text}`) }
const expect = (ok, text) => { if (!ok) wrong(text) }

function setUp(make, seed, type) {
  const d = draw(seed), n = makeNet({ rng: makeRng(1), type }), ranges = new Map()
  const v = (shape, scale = 1, shift = 0) => { const t = n.param(`p${n.parts.length}`, shape); ranges.set(t, [scale, shift]); return t }
  const f = make(n, v, d)
  for (const { tensor } of n.parts) tensor.data.set(d.plain(tensor.size, ...(ranges.get(tensor) ?? [])))
  return { d, n, f }
}

// the greatest distance, as a share of the greatest number (at least 1)
function distance(a, b) {
  if (a.length !== b.length) return Infinity
  let top = 1, off = 0
  for (const q of b) top = Math.max(top, Math.abs(q))
  for (let i = 0; i < a.length; i++) { const e = Math.abs(a[i] - b[i]) / top; if (!(e <= off)) off = e }
  return off
}

// ---- 1 and 2 ----
const worst = { 64: 0, 32: 0, finite: 0 }
let tested = 0
for (const [name, make] of Object.entries(cases)) {
  if (!name.includes(only)) continue
  const want = ref[name]
  if (!want) { wrong(`${name} has no reference, run ref/nn.py`); continue }
  tested++
  for (const type of [Float64Array, Float32Array]) {
    const bits = type.BYTES_PER_ELEMENT * 8, limit = bits === 64 ? 1e-10 : 3e-6
    const { d, n, f } = setUp(make, want.seed, type)
    let w = null
    const loss = () => {
      const out = f()
      if (out.shape.length === 0) return out
      w ??= d.plain(out.size)
      return n.sum(n.mul(out, n.input(w, out.shape)))
    }
    n.start()
    const out = f()
    const values = Float64Array.from(out.data)
    const extra = Float64Array.from(n.stats.flatMap((s) => [...s.data]))
    n.start()
    n.backward(loss())
    const off = Math.max(distance(values, want.out), distance(n.grad, want.grad), want.extra ? distance(extra, want.extra) : 0)
    worst[bits] = Math.max(worst[bits], off)
    if (!(off < limit)) wrong(`${name}, ${bits} bits: values ${distance(values, want.out).toExponential(1)}, gradients ${distance(n.grad, want.grad).toExponential(1)}${want.extra ? `, kept numbers ${distance(extra, want.extra).toExponential(1)}` : ''}`)
    if (bits === 64) {
      const { worst: far, where } = checkGradients(n, loss, { most: 1e9, step: 1e-5 })
      worst.finite = Math.max(worst.finite, far)
      if (!(far < 1e-7)) wrong(`${name}: ${far.toExponential(1)} away from finite differences at ${where}`)
    }
  }
}
for (const name in ref) if (!cases[name] && !name.startsWith('train_')) wrong(`${name} stands in the reference and is not tested`)
console.log(`${tested} operations and layers. Greatest distance from PyTorch: ${worst[64].toExponential(1)} (64 bits), ${worst[32].toExponential(1)} (32 bits). From finite differences: ${worst.finite.toExponential(1)}.`)

// ---- whole trainings with the optimisers of core ----
const trainings = {
  train_mlp: (n, d) => {
    const f = n.mlp([4, 6, 3], { act: 'tanh' })
    return { loss: () => n.crossEntropy(f(n.input((d.xs ??= d.plain(20)), [5, 4])), LABELS), step: ['adam', { rate: 0.05 }] }
  },
  train_conv: (n, d) => {
    const c = n.conv(1, 4, 3, { pad: 1 }), b = n.batchNorm(4), o = n.dense(16, 3)
    return { loss: () => n.crossEntropy(o(n.flat(n.maxPool(n.relu(b(c(n.input((d.xs ??= d.plain(80)), [5, 1, 4, 4]))))))), LABELS), step: ['momentum', { rate: 0.05, momentum: 0.9 }] }
  },
}
for (const [name, make] of Object.entries(trainings)) {
  if (!name.includes(only)) continue
  const d = draw(ref[name].seed), n = makeNet({ rng: makeRng(1) }), { loss, step } = make(n, d)
  for (const { tensor } of n.parts) tensor.data.set(d.plain(tensor.size))
  const go = makeOptimiser(...step, n.size)
  let first = null
  for (let i = 0; i < 25; i++) { n.start(); const t = loss(); first ??= t.item(); n.backward(t); go(n.theta, n.grad) }
  n.start()
  const off = Math.max(distance([first, loss().item()], ref[name].out), distance(n.theta, ref[name].grad))
  console.log(`${name}: after 25 steps ${off.toExponential(1)} away from PyTorch`)
  expect(off < 1e-9, `${name} ends somewhere else than PyTorch`)
}

// ---- 3 ----
function small(type = Float64Array, seed = 5) {
  const rng = makeRng(seed), n = makeNet({ rng, type })
  const e = n.embedding(12, 8), r = n.lstm(8, 8), b = n.transformerBlock(8, 2, { drop: 0.1 }), m = n.batchNorm(8), o = n.dense(8, 12)
  const out = (ids, T, B) => { const h = n.swap(r(e(ids, [T, B])).all, 0, 1); return o(m(n.reshape(b(n.add(h, n.positions(T, 8)), { causal: true }), [T * B, 8]))) }
  const go = makeOptimiser('adam', { rate: 0.01 }, n.size)
  const ids = (k) => Int32Array.from({ length: k }, () => rng.int(12))
  const step = (T = 6, B = 4) => { n.start(); const x = ids(T * B); const l = n.crossEntropy(out(x, T, B), x); n.backward(l); n.clip(1); go(n.theta, n.grad); return l.item() }
  return { n, step, out, ids }
}
if (!only) {
  for (const type of [Float64Array, Float32Array]) {
    const a = small(type), b = small(type)
    const first = a.step()
    for (let i = 0; i < 60; i++) a.step()
    const now = a.step()
    expect(now < first, 'a net of all parts learns nothing')
    b.step(); for (let i = 0; i < 60; i++) b.step(); b.step()
    expect(distance(a.n.theta, b.n.theta) === 0, 'the same seed gives another net')

    const held = a.n.held, list = a.n.list.map((t) => t.own)
    const before = process.memoryUsage().arrayBuffers
    for (let i = 0; i < 300; i++) a.step()
    expect(a.n.held === held && a.n.list.every((t, i) => t.own === list[i]), 'the tape takes new memory in later steps')
    expect(process.memoryUsage().arrayBuffers - before < 3e6, 'a training loop leaves arrays behind')

    const ids = a.ids(24), values = (net) => { net.n.start({ train: false }); return Float64Array.from(net.out(ids, 6, 4).data) }
    const c = small(type, 99)
    c.n.load(JSON.parse(JSON.stringify(a.n.save())))
    expect(distance(values(a), values(c)) === 0, 'a saved net gives other answers')
    expect(a.n.list.slice(0, a.n.n).every((t) => t.grad === null && !t.need), 'without training there is still a gradient')
    a.step(3, 2); a.step(6, 4)
    a.n.free()
    expect(a.n.held === 0, 'free() keeps memory')
    a.step()
  }

  const g = Float64Array.from([3, -4])
  expect(clipNorm(g, 1) === 5 && Math.abs(g[0] - 0.6) < 1e-15 && Math.abs(g[1] + 0.8) < 1e-15, 'clipNorm')
  clipValue(g, 0.7)
  expect(g[0] < 0.61 && g[1] === -0.7, 'clipValue')
  for (const [x, p] of [[0, 0.5], [1, 0.8413447460685429], [-2.5, 0.006209665325776132], [5, 0.9999997133484281], [-40, 0], [40, 1]]) expect(Math.abs(normalCdf(x) - p) < 1e-12, `the normal distribution at ${x}`)

  const n = makeNet({ rng: makeRng(1) }), f = n.dense(3, 2), x = () => n.input(new Float64Array(8), [2, 4])
  const says = (name, work) => { try { n.start(); work() } catch (e) { if (e.message.length > 15 && !/undefined|null|NaN/.test(e.message)) return; wrong(`${name}: the sentence is “${e.message}”`); return } wrong(`${name} is accepted`) }
  says('a wrong width', () => f(x()))
  says('matrices that do not fit', () => n.matmul(x(), x()))
  says('sums that do not fit', () => n.add(x(), n.input(new Float64Array(3), [3])))
  says('a class too many', () => n.crossEntropy(x(), [0, 4]))
  says('too few numbers', () => n.input(new Float64Array(3), [2, 2]))
  says('a word that is not in the table', () => n.embed(f.W, [7]))
  says('a loss without parameters', () => n.backward(n.sum(x())))
  says('backward from many numbers', () => n.backward(f(n.input(new Float64Array(6), [2, 3]))))
  says('heads that do not share', () => n.attention(6, 4))
  says('an unknown activation', () => n.activate('swoosh', x()))
  n.start()
  expect(n.crossEntropy(n.input([1000, -1000, 0, 0], [2, 2]), [1, 0]).item() > 999, 'cross entropy of great outputs')
  expect(Number.isFinite(n.bce(n.input([1000, -1000], [2]), [0, 1]).item()), 'bce of great outputs')
}

console.log(`${bad ? `${bad} wrong` : 'all right'}, ${((performance.now() - begin) / 1000).toFixed(1)} s`)
process.exit(bad ? 1 : 0)
