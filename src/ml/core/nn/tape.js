// Tensors with gradients. Every operation writes itself on a tape; played backwards, the tape gives all derivatives.
//
// The tape keeps its tensors from step to step: the tenth operation of this step writes into the memory of the tenth
// operation of the last one. So a training loop makes no garbage, and a tensor is only valid until the next start().
import { mulAdd, mulAddT } from './kernels.js'

export class Tensor {
  constructor() {
    this.data = null      // the numbers
    this.grad = null      // d loss / d data, after backward()
    this.shape = []
    this.size = 0
    this.need = false     // does a gradient flow through it?
    this.back = null      // adds this.grad, times the local derivative, to the gradients of its parents
    this.a = this.b = this.c = this.d = this.e = null // parents
    this.k = this.l = this.m = this.p = this.q = this.r = 0 // settings of the operation
    this.own = this.ownGrad = this.aux = this.ints = null // memory that is used again
    this.more = null
    this.name = ''
  }

  get last() { return this.shape[this.shape.length - 1] }

  // a tensor with one number as a plain number
  item() {
    if (this.size !== 1) throw new Error(`item() is for one number, this tensor has the shape ${this.shape.join(' × ')}`)
    return this.data[0]
  }
}

const sizeOf = (shape) => { let n = 1; for (let i = 0; i < shape.length; i++) n *= shape[i]; return n }
export const show = (t) => (t.shape.length ? t.shape.join(' × ') : 'one number')

export class Tape {
  constructor(type = Float64Array) {
    this.type = type
    this.list = []
    this.n = 0
    this.record = true
    this.train = true
    this.scratches = []
  }

  // Rewinds the tape. train: gradients are recorded, dropout drops, batch norm measures. Otherwise only values are made.
  start({ train = true } = {}) {
    this.n = 0
    this.record = train
    this.train = train
    return this
  }

  // A tensor of the tape with its memory; the caller fills data. s0…s3: the shape, rank numbers of it.
  take(back, need, a, b, c, rank, s0, s1, s2, s3) {
    let t = this.list[this.n]
    if (t === undefined) { t = new Tensor(); this.list[this.n] = t }
    this.n++
    t.a = a; t.b = b; t.c = c; t.d = null; t.e = null; t.more = null
    t.need = this.record && need
    t.back = t.need ? back : null
    const shape = t.shape
    if (shape.length !== rank) shape.length = rank
    let size = 1
    if (rank > 0) { shape[0] = s0; size *= s0 }
    if (rank > 1) { shape[1] = s1; size *= s1 }
    if (rank > 2) { shape[2] = s2; size *= s2 }
    if (rank > 3) { shape[3] = s3; size *= s3 }
    t.size = size
    t.own = fit(t.own, size, this.type)
    t.data = t.own.length === size ? t.own : window(t.data, t.own, 0, size)
    if (t.need) {
      t.ownGrad = fit(t.ownGrad, size, this.type)
      t.grad = t.ownGrad.length === size ? t.ownGrad : window(t.grad, t.ownGrad, 0, size)
      t.grad.fill(0)
    } else t.grad = null
    return t
  }

  // The same with the shape of another tensor.
  like(back, need, a, b = null, c = null, of = a) {
    const s = of.shape
    return this.take(back, need, a, b, c, s.length, s[0], s[1], s[2], s[3])
  }

  // A tensor that looks into the memory of another one: no copy, and its gradient is theirs.
  view(a, from, size, rank, s0, s1, s2, s3) {
    let t = this.list[this.n]
    if (t === undefined) { t = new Tensor(); this.list[this.n] = t }
    this.n++
    t.a = a; t.b = null; t.c = null; t.d = null; t.e = null; t.more = null
    t.back = null
    t.need = this.record && a.need
    const shape = t.shape
    shape.length = rank
    if (rank > 0) shape[0] = s0
    if (rank > 1) shape[1] = s1
    if (rank > 2) shape[2] = s2
    if (rank > 3) shape[3] = s3
    t.size = size
    t.data = window(t.data, a.data, from, size)
    t.grad = t.need ? window(t.grad, a.grad, from, size) : null
    return t
  }

  scratch(i, size) {
    this.scratches[i] = fit(this.scratches[i] || null, size, this.type)
    return this.scratches[i]
  }

  // Plays the tape backwards from a loss (one number). Gradients are then in tensor.grad and net.grad.
  backward(loss) {
    if (!this.record) throw new Error('backward() needs start({ train: true })')
    if (loss.size !== 1) throw new Error(`backward() starts at one number, not at ${show(loss)}`)
    if (!loss.need) throw new Error('no parameter has a part in this loss')
    loss.grad[0] = 1
    for (let i = this.n - 1; i >= 0; i--) {
      const t = this.list[i]
      if (t.back !== null) t.back(t)
    }
  }

  // bytes that the tape holds
  get held() {
    let n = 0
    for (const t of this.list) for (const m of [t.own, t.ownGrad, t.aux, t.ints]) if (m) n += m.byteLength
    for (const s of this.scratches) if (s) n += s.byteLength
    return n
  }

  // gives all memory of the tape back
  free() { this.list = []; this.scratches = []; this.n = 0 }

  // ---- numbers from outside ----

  // Numbers as a tensor. An array of the tape's own type is used as it is, anything else is copied.
  input(numbers, shape, { grad = false } = {}) {
    const size = sizeOf(shape)
    if (numbers.length < size) throw new Error(`input: ${numbers.length} numbers do not fill ${shape.join(' × ')}`)
    const t = this.take(null, grad, null, null, null, shape.length, shape[0], shape[1], shape[2], shape[3])
    if (numbers.constructor === this.type && numbers.length === size) t.data = numbers
    else for (let i = 0; i < size; i++) t.data[i] = numbers[i]
    return t
  }

  // Rows from … to of a table with d columns.
  rows(X, d, from, to) {
    const t = this.take(null, false, null, null, null, 2, to - from, d)
    const o = t.data
    for (let i = 0, j = from * d; i < t.size; i++, j++) o[i] = X[j]
    return t
  }

  // A mini-batch: the rows index[from … to) of a table with d columns.
  batch(X, d, index, from, to) {
    const t = this.take(null, false, null, null, null, 2, to - from, d)
    const o = t.data
    for (let r = from, i = 0; r < to; r++) {
      const at = index[r] * d
      for (let j = 0; j < d; j++) o[i++] = X[at + j]
    }
    return t
  }

  // Normal noise, the e of z = mean + spread · e.
  noise(shape, rng) {
    const t = this.take(null, false, null, null, null, shape.length, shape[0], shape[1], shape[2], shape[3])
    for (let i = 0; i < t.size; i++) t.data[i] = rng.normal()
    return t
  }

  // The same numbers, but no gradient goes through.
  stop(a) {
    const s = a.shape
    const t = this.view(a, 0, a.size, s.length, s[0], s[1], s[2], s[3])
    t.need = false
    t.grad = null
    return t
  }

  // ---- sums and products; b is spread over a: the same shape, one number, [n], [m, 1], [c, 1, 1] … ----

  add(a, b) { return this.#sum(a, b, 1) }
  sub(a, b) { return this.#sum(a, b, -1) }

  #sum(a, b, sign) {
    if (sign === 1 && b.size > a.size) { const s = a; a = b; b = s }
    const t = this.like(sumBack, a.need || b.need, a, b)
    spread(t, a, b)
    t.r = sign
    const x = a.data, y = b.data, o = t.data
    const outer = t.k, mid = t.l, inner = t.m
    if (inner === 1) {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++, i++) o[i] = x[i] + sign * y[v]
    } else {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { const s = sign * y[v]; for (let w = 0; w < inner; w++, i++) o[i] = x[i] + s }
    }
    return t
  }

  mul(a, b) {
    if (b.size > a.size) { const s = a; a = b; b = s }
    const t = this.like(mulBack, a.need || b.need, a, b)
    spread(t, a, b)
    const x = a.data, y = b.data, o = t.data
    const outer = t.k, mid = t.l, inner = t.m
    if (inner === 1) {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++, i++) o[i] = x[i] * y[v]
    } else {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { const s = y[v]; for (let w = 0; w < inner; w++, i++) o[i] = x[i] * s }
    }
    return t
  }

  div(a, b) {
    const t = this.like(divBack, a.need || b.need, a, b)
    spread(t, a, b)
    const x = a.data, y = b.data, o = t.data
    const outer = t.k, mid = t.l, inner = t.m
    for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { const s = y[v]; for (let w = 0; w < inner; w++, i++) o[i] = x[i] / s }
    return t
  }

  // a · times + plus, with two plain numbers
  scale(a, times, plus = 0) {
    const t = this.like(scaleBack, a.need, a)
    t.r = times
    const x = a.data, o = t.data
    for (let i = 0; i < t.size; i++) o[i] = x[i] * times + plus
    return t
  }

  // ---- shapes ----

  reshape(a, shape) {
    if (sizeOf(shape) !== a.size) throw new Error(`reshape: ${show(a)} does not fit into ${shape.join(' × ')}`)
    return this.view(a, 0, a.size, shape.length, shape[0], shape[1], shape[2], shape[3])
  }

  // Everything behind the first axis in one row: pictures on their way into a dense layer.
  flat(a) { return this.view(a, 0, a.size, 2, a.shape[0], a.size / a.shape[0]) }

  // a[i], without the first axis and without a copy
  at(a, i) {
    const s = a.shape
    const size = a.size / s[0]
    return this.view(a, i * size, size, s.length - 1, s[1], s[2], s[3])
  }

  // a[from … to) along the first axis, without a copy
  part(a, from, to) {
    const s = a.shape
    const size = a.size / s[0]
    return this.view(a, from * size, (to - from) * size, s.length, to - from, s[1], s[2], s[3])
  }

  // a piece along any axis; −1 is the last one
  slice(a, axis, from, to) {
    const s = a.shape
    if (axis < 0) axis += s.length
    if (axis === 0) return this.part(a, from, to)
    const t = this.take(sliceBack, a.need, a, null, null, s.length, s[0], axis === 1 ? to - from : s[1], axis === 2 ? to - from : s[2], axis === 3 ? to - from : s[3])
    let outer = 1, inner = 1
    for (let i = 0; i < axis; i++) outer *= s[i]
    for (let i = axis + 1; i < s.length; i++) inner *= s[i]
    t.k = outer; t.l = s[axis] * inner; t.m = (to - from) * inner; t.r = from * inner
    const x = a.data, o = t.data
    for (let u = 0, i = 0; u < outer; u++) for (let v = 0, j = u * t.l + t.r; v < t.m; v++) o[i++] = x[j++]
    return t
  }

  // several tensors one behind the other along an axis
  concat(list, axis = 0) {
    const s = list[0].shape
    if (axis < 0) axis += s.length
    let along = 0, need = false
    for (const x of list) { along += x.shape[axis]; need = need || x.need }
    const t = this.take(concatBack, need, null, null, null, s.length, axis === 0 ? along : s[0], axis === 1 ? along : s[1], axis === 2 ? along : s[2], axis === 3 ? along : s[3])
    t.more = list
    let outer = 1
    for (let i = 0; i < axis; i++) outer *= s[i]
    t.k = outer
    const width = t.size / outer
    let shift = 0
    for (const x of list) {
      const w = x.size / outer
      for (let u = 0; u < outer; u++) for (let v = 0, i = u * width + shift, j = u * w; v < w; v++) t.data[i++] = x.data[j++]
      shift += w
    }
    if (shift !== width) throw new Error(`concat: the shapes ${list.map(show).join(', ')} do not fit`)
    return t
  }

  // tensors of one shape under a new first axis: the states of a recurrent net over time
  stack(list) {
    const s = list[0].shape
    let need = false
    for (const x of list) need = need || x.need
    const t = this.take(concatBack, need, null, null, null, s.length + 1, list.length, s[0], s[1], s[2])
    t.more = list
    t.k = 1
    for (let q = 0, i = 0; q < list.length; q++) { const x = list[q].data; for (let j = 0; j < x.length; j++) t.data[i++] = x[j] }
    return t
  }

  // two axes change places
  swap(a, i, j) {
    if (i > j) { const s = i; i = j; j = s }
    const s = a.shape
    const at = (q) => (q === i ? s[j] : q === j ? s[i] : s[q])
    const t = this.take(swapBack, a.need, a, null, null, s.length, at(0), at(1), at(2), at(3))
    let outer = 1, mid = 1, inner = 1
    for (let q = 0; q < i; q++) outer *= s[q]
    for (let q = i + 1; q < j; q++) mid *= s[q]
    for (let q = j + 1; q < s.length; q++) inner *= s[q]
    t.k = outer; t.l = mid; t.m = inner; t.p = s[i]; t.q = s[j]
    turn(a.data, t.data, outer, s[i], mid, s[j], inner)
    return t
  }

  // ---- sums over axes ----

  // all numbers, or along one axis, which then is gone
  sum(a, axis = null) { return this.#total(a, axis, 1) }
  mean(a, axis = null) { return this.#total(a, axis, axis === null ? 1 / a.size : 1 / a.shape[axis < 0 ? axis + a.shape.length : axis]) }

  #total(a, axis, factor) {
    const s = a.shape
    if (axis === null) {
      const t = this.take(totalBack, a.need, a, null, null, 0)
      t.r = factor; t.k = 1; t.l = a.size; t.m = 1
      let sum = 0
      const x = a.data
      for (let i = 0; i < a.size; i++) sum += x[i]
      t.data[0] = sum * factor
      return t
    }
    if (axis < 0) axis += s.length
    const at = (q) => s[q < axis ? q : q + 1]
    const t = this.take(totalBack, a.need, a, null, null, s.length - 1, at(0), at(1), at(2))
    let outer = 1, inner = 1
    for (let q = 0; q < axis; q++) outer *= s[q]
    for (let q = axis + 1; q < s.length; q++) inner *= s[q]
    t.r = factor; t.k = outer; t.l = s[axis]; t.m = inner
    const x = a.data, o = t.data
    o.fill(0)
    for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < t.l; v++) for (let w = 0, j = u * inner; w < inner; w++) o[j++] += x[i++] * factor
    return t
  }

  // ---- matrices ----

  // a · b, or a · bᵀ with turned = true. b is one matrix for all of a, or one for each of a's.
  matmul(a, b, turned = false) {
    const s = a.shape, q = b.shape
    const wide = s.length - 1
    const k = s[wide]
    const inner = turned ? q[q.length - 1] : q[q.length - 2]
    const n = turned ? q[q.length - 2] : q[q.length - 1]
    if (k !== inner) throw new Error(`matmul: ${show(a)} times ${show(b)}${turned ? ' turned' : ''} does not fit`)
    const t = this.take(matmulBack, a.need || b.need, a, b, null, s.length, wide === 0 ? n : s[0], wide === 1 ? n : s[1], wide === 2 ? n : s[2], wide === 3 ? n : s[3])
    const many = q.length > 2 ? b.size / (k * n) : 1
    const m = a.size / k / many
    if (q.length > 2 && many * m * k !== a.size) throw new Error(`matmul: ${show(a)} times ${show(b)} does not fit`)
    t.k = many; t.l = m; t.m = n; t.r = turned ? 1 : 0
    t.data.fill(0)
    for (let g = 0; g < many; g++) {
      if (turned) mulAddT(m, n, k, a.data, g * m * k, k, b.data, g * n * k, k, t.data, g * m * n, n)
      else mulAdd(m, n, k, a.data, g * m * k, k, 1, b.data, g * k * n, n, t.data, g * m * n, n)
    }
    return t
  }

  // x · W + b, and x · W + h · U + b for recurrent cells. x may have more axes, its last one meets W.
  affine(x, W, b = null, h = null, U = null) {
    const s = x.shape
    const wide = s.length - 1
    const k = s[wide]
    const n = W.shape[1]
    if (k !== W.shape[0]) throw new Error(`the layer takes ${W.shape[0]} numbers in a row, this tensor is ${show(x)}`)
    const need = x.need || W.need || (b !== null && b.need) || (h !== null && h.need)
    const t = this.take(affineBack, need, x, W, b, s.length, wide === 0 ? n : s[0], wide === 1 ? n : s[1], wide === 2 ? n : s[2], wide === 3 ? n : s[3])
    t.d = h
    t.e = U
    const m = x.size / k
    t.l = m; t.m = n; t.k = k
    const o = t.data
    if (b === null) o.fill(0)
    else { const y = b.data; for (let i = 0, q = 0; i < m; i++) for (let j = 0; j < n; j++) o[q++] = y[j] }
    mulAdd(m, n, k, x.data, 0, k, 1, W.data, 0, n, o, 0, n)
    if (h !== null) { const p = U.shape[0]; mulAdd(m, n, p, h.data, 0, p, 1, U.data, 0, n, o, 0, n) }
    return t
  }
}

// ---- memory ----

function fit(old, size, Type) {
  if (old !== null && old !== undefined && old.length >= size) return old
  return new Type(size)
}

export function fitInts(old, size) {
  return old !== null && old.length >= size ? old : new Int32Array(size)
}

export { fit }

function window(old, of, from, size) {
  if (old !== null && old.length === size && old.buffer === of.buffer && old.byteOffset === of.byteOffset + from * of.BYTES_PER_ELEMENT) return old
  return of.subarray(from, from + size)
}

// How b lies over a: a is read as outer × mid × inner, and b has one number for every mid.
function spread(t, a, b) {
  const s = a.shape, q = b.shape
  let i = s.length - 1
  let j = q.length - 1
  let inner = 1, mid = 1, outer = 1
  while (i >= 0 && (j < 0 || q[j] === 1)) { inner *= s[i]; i--; j-- }
  while (i >= 0 && j >= 0 && q[j] === s[i]) { mid *= s[i]; i--; j-- }
  while (i >= 0 && (j < 0 || q[j] === 1)) { outer *= s[i]; i--; j-- }
  if (i >= 0 || j >= 0) throw new Error(`${show(b)} can not be spread over ${show(a)}`)
  t.k = outer; t.l = mid; t.m = inner
}

function turn(x, o, outer, di, mid, dj, inner) {
  const wi = mid * dj * inner
  let at = 0
  for (let u = 0; u < outer; u++) {
    for (let j = 0; j < dj; j++) {
      for (let v = 0; v < mid; v++) {
        for (let i = 0; i < di; i++) {
          let from = (u * di + i) * wi + (v * dj + j) * inner
          for (let w = 0; w < inner; w++) o[at++] = x[from++]
        }
      }
    }
  }
}

// ---- the way back of each operation ----

function sumBack(t) {
  const g = t.grad
  const outer = t.k, mid = t.l, inner = t.m, sign = t.r
  if (t.a.need) { const x = t.a.grad; for (let i = 0; i < t.size; i++) x[i] += g[i] }
  if (t.b.need) {
    const y = t.b.grad
    if (inner === 1) { for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++, i++) y[v] += sign * g[i] } else {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { let s = 0; for (let w = 0; w < inner; w++, i++) s += g[i]; y[v] += sign * s }
    }
  }
}

function mulBack(t) {
  const g = t.grad, y = t.b.data, x = t.a.data
  const outer = t.k, mid = t.l, inner = t.m
  if (t.a.need) {
    const d = t.a.grad
    if (inner === 1) { for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++, i++) d[i] += g[i] * y[v] } else {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { const s = y[v]; for (let w = 0; w < inner; w++, i++) d[i] += g[i] * s }
    }
  }
  if (t.b.need) {
    const d = t.b.grad
    if (inner === 1) { for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++, i++) d[v] += g[i] * x[i] } else {
      for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { let s = 0; for (let w = 0; w < inner; w++, i++) s += g[i] * x[i]; d[v] += s }
    }
  }
}

function divBack(t) {
  const g = t.grad, y = t.b.data, o = t.data
  const outer = t.k, mid = t.l, inner = t.m
  if (t.a.need) {
    const d = t.a.grad
    for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { const s = y[v]; for (let w = 0; w < inner; w++, i++) d[i] += g[i] / s }
  }
  if (t.b.need) {
    const d = t.b.grad
    for (let u = 0, i = 0; u < outer; u++) for (let v = 0; v < mid; v++) { let s = 0; for (let w = 0; w < inner; w++, i++) s += g[i] * o[i]; d[v] -= s / y[v] }
  }
}

function scaleBack(t) {
  const g = t.grad, x = t.a.grad, r = t.r
  for (let i = 0; i < t.size; i++) x[i] += g[i] * r
}

function sliceBack(t) {
  const g = t.grad, x = t.a.grad
  for (let u = 0, i = 0; u < t.k; u++) for (let v = 0, j = u * t.l + t.r; v < t.m; v++) x[j++] += g[i++]
}

function concatBack(t) {
  const outer = t.k, width = t.size / outer
  let shift = 0
  for (const x of t.more) {
    const w = x.size / outer
    if (x.need) for (let u = 0; u < outer; u++) for (let v = 0, i = u * width + shift, j = u * w; v < w; v++) x.grad[j++] += t.grad[i++]
    shift += w
  }
}

function swapBack(t) {
  const x = t.a.grad, g = t.grad
  const { k: outer, l: mid, m: inner, p: di, q: dj } = t
  const wi = mid * dj * inner
  let at = 0
  for (let u = 0; u < outer; u++) {
    for (let j = 0; j < dj; j++) {
      for (let v = 0; v < mid; v++) {
        for (let i = 0; i < di; i++) {
          let to = (u * di + i) * wi + (v * dj + j) * inner
          for (let w = 0; w < inner; w++) x[to++] += g[at++]
        }
      }
    }
  }
}

function totalBack(t) {
  const g = t.grad, x = t.a.grad, r = t.r
  for (let u = 0, i = 0; u < t.k; u++) for (let v = 0; v < t.l; v++) for (let w = 0, j = u * t.m; w < t.m; w++) x[i++] += g[j++] * r
}

function matmulBack(t) {
  const { a, b, grad: g, k: many, l: m, m: n } = t
  const k = a.shape[a.shape.length - 1]
  for (let q = 0; q < many; q++) {
    const ao = q * m * k, bo = q * k * n, o = q * m * n
    if (t.r === 1) {
      if (a.need) mulAdd(m, k, n, g, o, n, 1, b.data, bo, k, a.grad, ao, k)
      if (b.need) mulAdd(n, k, m, g, o, 1, n, a.data, ao, k, b.grad, bo, k)
    } else {
      if (a.need) mulAddT(m, k, n, g, o, n, b.data, bo, n, a.grad, ao, k)
      if (b.need) mulAdd(k, n, m, a.data, ao, 1, k, g, o, n, b.grad, bo, n)
    }
  }
}

function affineBack(t) {
  const { a: x, b: W, c: b, d: h, e: U, grad: g, l: m, m: n, k } = t
  if (W.need) mulAdd(k, n, m, x.data, 0, 1, k, g, 0, n, W.grad, 0, n)
  if (x.need) mulAddT(m, k, n, g, 0, n, W.data, 0, n, x.grad, 0, k)
  if (b !== null && b.need) { const y = b.grad; for (let i = 0, q = 0; i < m; i++) for (let j = 0; j < n; j++) y[j] += g[q++] }
  if (h !== null) {
    const p = U.shape[0]
    if (U.need) mulAdd(p, n, m, h.data, 0, 1, p, g, 0, n, U.grad, 0, n)
    if (h.need) mulAddT(m, p, n, g, 0, n, U.data, 0, n, h.grad, 0, p)
  }
}
