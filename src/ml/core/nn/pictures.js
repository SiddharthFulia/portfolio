// Convolution and pooling. Pictures are n × channels × height × width, like in PyTorch.
import { mulAdd, mulAddT, windows } from './kernels.js'
import { fitInts, show } from './tape.js'

const pair = (v, i) => (typeof v === 'number' ? v : v[i])

function check(x, what) {
  if (x.shape.length !== 4) throw new Error(`${what} takes pictures as n × channels × height × width, this is ${show(x)}`)
}

export const pictures = {
  // W: out × in × kh × kw, b: out numbers. Every place of the window becomes a column, so the whole is one matrix product.
  conv2d(x, W, b = null, { stride = 1, pad = 0 } = {}) {
    check(x, 'conv2d')
    const [n, c, h, w] = x.shape
    const [out, cin, kh, kw] = W.shape
    if (c !== cin) throw new Error(`this convolution takes ${cin} channels, the pictures have ${c}`)
    const oh = Math.floor((h + 2 * pad - kh) / stride) + 1
    const ow = Math.floor((w + 2 * pad - kw) / stride) + 1
    if (oh < 1 || ow < 1) throw new Error(`a window of ${kh} × ${kw} does not fit into ${h} × ${w}`)
    const t = this.take(convBack, x.need || W.need || (b !== null && b.need), x, W, b, 4, n, out, oh, ow)
    const k = c * kh * kw
    const places = oh * ow
    const col = this.scratch(0, k * places)
    t.p = stride; t.q = pad
    t.more = this
    const o = t.data
    for (let i = 0, at = 0; i < n; i++) {
      for (let f = 0; f < out; f++) { const s = b === null ? 0 : b.data[f]; for (let j = 0; j < places; j++) o[at++] = s }
      windows(x.data, i * c * h * w, c, h, w, kh, kw, stride, pad, oh, ow, col, false)
      mulAdd(out, places, k, W.data, 0, k, 1, col, 0, places, o, i * out * places, places)
    }
    return t
  },

  maxPool(x, size = 2, stride = size) {
    check(x, 'maxPool')
    const [n, c, h, w] = x.shape
    const kh = pair(size, 0), kw = pair(size, 1), sh = pair(stride, 0), sw = pair(stride, 1)
    const oh = Math.floor((h - kh) / sh) + 1, ow = Math.floor((w - kw) / sw) + 1
    if (oh < 1 || ow < 1) throw new Error(`a window of ${kh} × ${kw} does not fit into ${h} × ${w}`)
    const t = this.take(maxPoolBack, x.need, x, null, null, 4, n, c, oh, ow)
    t.ints = fitInts(t.ints, t.size)
    const d = x.data, o = t.data, which = t.ints
    for (let m = 0, at = 0; m < n * c; m++) {
      for (let y = 0; y < oh; y++) {
        for (let q = 0; q < ow; q++, at++) {
          const from = m * h * w + y * sh * w + q * sw
          let best = from
          for (let r = 0; r < kh; r++) for (let s = 0, i = from + r * w; s < kw; s++, i++) if (d[i] > d[best]) best = i
          which[at] = best
          o[at] = d[best]
        }
      }
    }
    return t
  },

  avgPool(x, size = 2, stride = size) {
    check(x, 'avgPool')
    const [n, c, h, w] = x.shape
    const kh = pair(size, 0), kw = pair(size, 1), sh = pair(stride, 0), sw = pair(stride, 1)
    const oh = Math.floor((h - kh) / sh) + 1, ow = Math.floor((w - kw) / sw) + 1
    if (oh < 1 || ow < 1) throw new Error(`a window of ${kh} × ${kw} does not fit into ${h} × ${w}`)
    const t = this.take(avgPoolBack, x.need, x, null, null, 4, n, c, oh, ow)
    t.k = kh; t.l = kw; t.p = sh; t.q = sw
    const d = x.data, o = t.data, f = 1 / (kh * kw)
    for (let m = 0, at = 0; m < n * c; m++) {
      for (let y = 0; y < oh; y++) {
        for (let q = 0; q < ow; q++, at++) {
          const from = m * h * w + y * sh * w + q * sw
          let sum = 0
          for (let r = 0; r < kh; r++) for (let s = 0, i = from + r * w; s < kw; s++, i++) sum += d[i]
          o[at] = sum * f
        }
      }
    }
    return t
  },

  // every pixel becomes times × times pixels: the way back up in a decoder
  upsample(x, times = 2) {
    check(x, 'upsample')
    const [n, c, h, w] = x.shape
    const t = this.take(upsampleBack, x.need, x, null, null, 4, n, c, h * times, w * times)
    t.k = times
    const d = x.data, o = t.data, wide = w * times
    for (let m = 0, at = 0; m < n * c; m++) for (let y = 0; y < h * times; y++) for (let q = 0; q < wide; q++) o[at++] = d[m * h * w + ((y / times) | 0) * w + ((q / times) | 0)]
    return t
  },
}

function convBack(t) {
  const { a: x, b: W, c: b, grad: g, p: stride, q: pad } = t
  const [n, c, h, w] = x.shape
  const [out, , kh, kw] = W.shape
  const oh = t.shape[2], ow = t.shape[3]
  const k = c * kh * kw
  const places = oh * ow
  const col = t.more.scratch(0, k * places)
  for (let i = 0; i < n; i++) {
    const at = i * out * places
    if (W.need) {
      windows(x.data, i * c * h * w, c, h, w, kh, kw, stride, pad, oh, ow, col, false)
      mulAddT(out, k, places, g, at, places, col, 0, places, W.grad, 0, k)
    }
    if (b !== null && b.need) for (let f = 0; f < out; f++) { let s = 0; for (let j = 0, q = at + f * places; j < places; j++) s += g[q++]; b.grad[f] += s }
    if (x.need) {
      for (let j = 0; j < k * places; j++) col[j] = 0
      mulAdd(k, places, out, W.data, 0, 1, k, g, at, places, col, 0, places)
      windows(x.grad, i * c * h * w, c, h, w, kh, kw, stride, pad, oh, ow, col, true)
    }
  }
}

function maxPoolBack(t) {
  const d = t.a.grad, g = t.grad, which = t.ints
  for (let i = 0; i < t.size; i++) d[which[i]] += g[i]
}

function avgPoolBack(t) {
  const d = t.a.grad, g = t.grad
  const [n, c, h, w] = t.a.shape
  const kh = t.k, kw = t.l, f = 1 / (kh * kw)
  for (let m = 0, at = 0; m < n * c; m++) {
    for (let y = 0; y < t.shape[2]; y++) {
      for (let q = 0; q < t.shape[3]; q++, at++) {
        const from = m * h * w + y * t.p * w + q * t.q
        const s = g[at] * f
        for (let r = 0; r < kh; r++) for (let v = 0, i = from + r * w; v < kw; v++, i++) d[i] += s
      }
    }
  }
}

function upsampleBack(t) {
  const d = t.a.grad, g = t.grad, times = t.k
  const [n, c, h, w] = t.a.shape
  for (let m = 0, at = 0; m < n * c; m++) for (let y = 0; y < h * times; y++) for (let q = 0; q < w * times; q++) d[m * h * w + ((y / times) | 0) * w + ((q / times) | 0)] += g[at++]
}
