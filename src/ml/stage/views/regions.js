// The borders between classes, from the class of each cell and, where it says something, the share of the class that won.
// One layer for each class; a cell belongs to the class whose layer is greatest there. So the lines of three classes meet in one point,
// and between two frames the layers are mixed and the borders glide.

const logit = (p) => Math.log(Math.max(p, 1e-7) / Math.max(1 - p, 1e-7))
const SIGMA = 1.5, SURE = 13 // so sure that the digits of a share end

/** For each place the weights of a straight fit within a bell. In the middle that is a mean; at the frame it goes on straight instead of bending. */
function bell(n) {
  const R = Math.ceil(SIGMA * 3)
  return Array.from({ length: n }, (_, at) => {
    const lo = Math.max(0, at - R), hi = Math.min(n - 1, at + R), line = new Float32Array(hi - lo + 1)
    let s0 = 0, s1 = 0, s2 = 0
    for (let j = lo; j <= hi; j++) { const d = j - at, e = Math.exp((-d * d) / (2 * SIGMA * SIGMA)); line[j - lo] = e; s0 += e; s1 += e * d; s2 += e * d * d }
    const det = s0 * s2 - s1 * s1
    for (let j = lo; j <= hi; j++) line[j - lo] *= det > 1e-9 ? (s2 - s1 * (j - at)) / det : 1 / s0
    return { lo, line }
  })
}
/** How much of the cells around each one belongs to a class. */
function byMasks(c, w, h, count) {
  const X = bell(w), Y = bell(h), mid = new Float32Array(w * h)
  return Array.from({ length: count }, (_, id) => {
    const out = new Float32Array(w * h)
    for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) { const { lo, line } = X[q]; let s = 0; for (let j = 0; j < line.length; j++) if (c[r * w + lo + j] === id) s += line[j]; mid[i] = s }
    for (let r = 0; r < h; r++) { const { lo, line } = Y[r]; for (let j = 0; j < line.length; j++) { const t = line[j], o = (lo + j) * w; for (let q = 0; q < w; q++) out[r * w + q] += t * mid[o + q] } }
    return out
  })
}
/** Each pair of neighbours with different classes, with the cells behind them: fn(here, there, behind here, behind there). */
function pairs(c, w, h, fn) {
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) {
    const i = r * w + q
    if (q + 1 < w && c[i] !== c[i + 1]) fn(i, i + 1, q > 0 && c[i - 1] === c[i] ? i - 1 : -1, q + 2 < w && c[i + 2] === c[i + 1] ? i + 2 : -1)
    if (r + 1 < h && c[i] !== c[i + w]) fn(i, i + w, r > 0 && c[i - w] === c[i] ? i - w : -1, r + 2 < h && c[i + 2 * w] === c[i + w] ? i + 2 * w : -1)
  }
}
/**
 * From the shares. At a border two classes have the same share, and the lead of one over the other, log p - log q, runs straight where their scores do, whatever other
 * classes take, also such as win nowhere in the picture. Here only the share of the winner is known: that of the other one is continued over the border from its own side.
 * Only where the share runs on over the borders. In a tree it jumps there, and a hard rule says 1 everywhere: then null.
 */
function byShare(c, p, w, h, count) {
  const n = w * h, v = new Float32Array(n), lead = new Float32Array(n), times = new Uint8Array(n)
  for (let i = 0; i < n; i++) { v[i] = logit(p[i]); if (v[i] !== v[i]) return null } // eslint-disable-line no-self-compare
  let jump = 0, near = 0, met = 0
  // The share of the class of cell i one step over its border, on the cell `there`; `back` is the cell behind i. It is never more than what the winner there leaves, and all of that where nothing can be continued.
  const over = (i, back, there) => {
    const left = Math.max(1 - p[there], 1e-7)
    return Math.log(back < 0 ? Math.min(left, p[i]) : v[back] > SURE ? left : Math.min(left, 1 / (1 + Math.exp(v[back] - 2 * v[i]))))
  }
  pairs(c, w, h, (a, b, a2, b2) => {
    const both = a2 >= 0 && b2 >= 0, much = both ? 4 : 1
    if (both) { jump += Math.max(0, v[a] + v[b]); near += (Math.abs(v[a2] - v[a]) + Math.abs(v[b2] - v[b])) / 2; met++ }
    lead[a] += much * (Math.log(Math.max(p[a], 1e-7)) - over(b, b2, a)); lead[b] += much * (Math.log(Math.max(p[b], 1e-7)) - over(a, a2, b))
    times[a] += much; times[b] += much
  })
  if (!met || near < 0.5 * jump || !(near > 0)) return null
  const step = near / met // a cell that touches no border leads by a step or more
  for (let i = 0; i < n; i++) v[i] = Math.min(1, (times[i] ? Math.max(step * 0.02, lead[i] / times[i]) : Math.max(step, v[i])) / (8 * step))
  return Array.from({ length: count }, (_, id) => Float32Array.from(v, (q, i) => (c[i] === id ? q : 0)))
}
// Two classes and a share that jumps: the border is where both have a half.
function byHalf(c, p) { const one = Float32Array.from(c, (k, i) => (k === 1 ? p[i] : 1 - p[i])); return [one.map((q) => 1 - q), one] }

/** The layers for the classes `c` (0 … count - 1) of w x h cells. */
export function regions(c, p, w, h, count) { return (p && byShare(c, p, w, h, count)) || (p && count === 2 ? byHalf(c, p) : byMasks(c, w, h, count)) }

const PX = new Float64Array(4), PY = new Float64Array(4), ON = new Uint8Array(4)
/** Puts the borders into the open path. layers: [{ from, to }], k: the part of the way from one to the other, `win`: room for w x h numbers. */
export function trace(g, layers, k, w, h, ox, oy, dx, dy, win) {
  const at = (L, i) => L.from[i] + (L.to[i] - L.from[i]) * k
  for (let i = 0; i < w * h; i++) { let best = -Infinity; for (let c = 0; c < layers.length; c++) { const q = at(layers[c], i); if (q > best) { best = q; win[i] = c } } }
  for (let r = 0; r + 1 < h; r++) for (let q = 0; q + 1 < w; q++) {
    const i = r * w + q, a = win[i], b = win[i + 1], c = win[i + w + 1], d = win[i + w]
    if (a === b && b === c && c === d) continue
    let n = 0, mx = 0, my = 0
    for (let e = 0; e < 4; e++) { // the four sides: below, right, above, left
      const u = e === 0 ? i : e === 1 ? i + 1 : e === 2 ? i + w : i, v = e === 0 ? i + 1 : e === 1 ? i + w + 1 : e === 2 ? i + w + 1 : i + w
      if (win[u] === win[v]) continue
      const A = layers[win[u]], B = layers[win[v]], s = at(A, u) - at(B, u), t = at(A, v) - at(B, v), f = s - t > 1e-12 ? s / (s - t) : 0.5
      PX[n] = e === 1 ? 1 : e === 3 ? 0 : f; PY[n] = e === 0 ? 0 : e === 2 ? 1 : f; ON[n] = e
      mx += PX[n]; my += PY[n]; n++
    }
    mx /= n; my /= n
    const x = ox + q * dx, y = oy + r * dy
    for (let j = 0; j < n; j++) {
      const fx = n === 2 ? PX[1 - j] : mx, fy = n === 2 ? PY[1 - j] : my, e = ON[j], rim = (e === 0 && r === 0) || (e === 2 && r + 2 === h) || (e === 3 && q === 0) || (e === 1 && q + 2 === w)
      if (n > 2 || j === 0) { g.moveTo(x + fx * dx, y + fy * dy); g.lineTo(x + PX[j] * dx, y + PY[j] * dy) } else if (rim) g.moveTo(x + PX[j] * dx, y + PY[j] * dy)
      if (!rim) continue
      // The middle of the last cell is half a cell from the frame: the line goes on as it came.
      const ux = PX[j] - fx, uy = PY[j] - fy, far = Math.abs(e === 0 || e === 2 ? uy : ux), go = 0.55 / Math.max(far, 0.2)
      g.lineTo(x + (PX[j] + ux * go) * dx, y + (PY[j] + uy * go) * dy)
    }
  }
}
