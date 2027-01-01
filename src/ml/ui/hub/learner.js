// The small network behind the first picture of /ml, in a web worker of its own: two
// numbers in, two layers of 14 units, one answer out. It is really trained, with Adam on
// the log loss, all points at every step; the page only draws what it says.
//
//   in    { box: { x0, x1, y0, y1, w, h }, shape, seed, fast }   begins anew. fast: the finished picture at once
//         { add: [[x, y, c], …] }                more points, and it goes on learning
//         { on }                                 false: rest (nobody is looking)
//   out   { points: [[x, y, c], …] }             after a beginning or new points
//         { field: Float32Array w × h, step, right, of, loss, rest }   what comes out in every cell before it is turned into a
//                                                                chance: 0 on the border, above 0 for class 1. Row 0 is the lowest
import { makeRng } from '../../core/rng.js'

const H = 14, SIZE = 3 * H + (H + 1) * H + H + 1 // weights: in → H, H → H, H → 1
const ROUNDS = 1500, MORE = 700, RATE = 0.012, BEAT = 45 // steps of a run, steps after new points, ms between two pictures

const SHAPES = {
  moons: (i, n, r) => { const c = i % 2, t = Math.PI * r.next(); return [(c ? 1 - Math.cos(t) : Math.cos(t)) * 0.62 - 0.31 + r.normal() * 0.07, (c ? 0.5 - Math.sin(t) : Math.sin(t)) * 0.74 - 0.18 + r.normal() * 0.07, c] },
  rings: (i, n, r) => { const c = i % 2, t = 2 * Math.PI * r.next(), a = (c ? 0.28 : 0.78) + r.normal() * 0.06; return [a * Math.cos(t) * 1.15, a * Math.sin(t), c] },
  corners: (i, n, r) => { const k = i % 4, sx = k < 2 ? -1 : 1, sy = k % 2 ? -1 : 1; return [sx * 0.5 + r.normal() * 0.15, sy * 0.44 + r.normal() * 0.15, k === 0 || k === 3 ? 1 : 0] },
  spirals: (i, n, r) => { const c = i % 2, t = 0.25 + 1.15 * Math.sqrt(r.next()), a = t * 0.62, w = t * 4.4 + c * Math.PI; return [a * Math.cos(w) * 1.15 + r.normal() * 0.02, a * Math.sin(w) + r.normal() * 0.02, c] },
}

let box, points = [], w, m, v, step = 0, until = 0, on = true, timer = 0, rate = RATE
const a1 = new Float64Array(H), a2 = new Float64Array(H)

const out = (x, y) => {
  for (let j = 0; j < H; j++) a1[j] = Math.tanh(w[3 * j] * x + w[3 * j + 1] * y + w[3 * j + 2])
  let at = 3 * H, s = 0
  for (let j = 0; j < H; j++) { let z = w[at + H]; for (let k = 0; k < H; k++) z += w[at + k] * a1[k]; a2[j] = Math.tanh(z); at += H + 1 }
  for (let j = 0; j < H; j++) s += w[at + j] * a2[j]
  return s + w[at + H]
}
const chance = (z) => 1 / (1 + Math.exp(-z))
function learn() {
  const g = new Float64Array(SIZE), n = points.length, d2 = new Float64Array(H), top = 3 * H + (H + 1) * H
  let loss = 0, right = 0
  for (const [x, y, c] of points) {
    const p = chance(out(x, y)), e = (p - c) / n
    loss -= Math.log(Math.max(1e-9, c ? p : 1 - p)) / n
    if (p > 0.5 === !!c) right++
    for (let j = 0; j < H; j++) { g[top + j] += e * a2[j]; d2[j] = e * w[top + j] * (1 - a2[j] * a2[j]) }
    g[top + H] += e
    for (let k = 0; k < H; k++) {
      let back = 0
      for (let j = 0; j < H; j++) { const at = 3 * H + j * (H + 1); g[at + k] += d2[j] * a1[k]; back += d2[j] * w[at + k] }
      back *= 1 - a1[k] * a1[k]
      g[3 * k] += back * x; g[3 * k + 1] += back * y; g[3 * k + 2] += back
    }
    for (let j = 0; j < H; j++) g[3 * H + j * (H + 1) + H] += d2[j]
  }
  step++
  const fix1 = 1 - 0.9 ** step, fix2 = 1 - 0.999 ** step
  for (let i = 0; i < SIZE; i++) { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]; w[i] -= (rate * (m[i] / fix1)) / (Math.sqrt(v[i] / fix2) + 1e-8) + 2e-6 * w[i] }
  return [loss, right]
}
function show(loss, right) {
  const field = new Float32Array(box.w * box.h)
  for (let r = 0, i = 0; r < box.h; r++) for (let c = 0; c < box.w; c++, i++) field[i] = out(box.x0 + ((c + 0.5) / box.w) * (box.x1 - box.x0), box.y0 + ((r + 0.5) / box.h) * (box.y1 - box.y0))
  postMessage({ field, step, loss, right, of: points.length, rest: step >= until }, [field.buffer])
}
function beat() {
  timer = 0
  if (!on || !w) return
  const begin = performance.now(), many = step < 110 ? 1 : step < 300 ? 2 : 5 // the quick beginning is shown slowly
  let said = [0, 0]
  for (let i = 0; i < many && step < until; i++) said = learn()
  show(...said)
  if (step < until) timer = setTimeout(beat, Math.max(4, BEAT - (performance.now() - begin)))
}
const wake = () => { if (!timer) timer = setTimeout(beat, 0) }

onmessage = ({ data }) => {
  if (data.shape) {
    const r = makeRng(data.seed ?? 1), n = 190
    box = data.box; points = Array.from({ length: n }, (_, i) => { const [x, y, c] = SHAPES[data.shape](i, n, r); return [x * (box.spread ?? 1), y, c] })
    w = new Float64Array(SIZE); m = new Float64Array(SIZE); v = new Float64Array(SIZE)
    for (let i = 0; i < SIZE; i++) w[i] = r.normal() * (i < 3 * H ? 1.1 : 0.42)
    step = 0; until = ROUNDS; rate = RATE
    postMessage({ points })
    if (data.fast) { let said; while (step < until) said = learn(); show(...said) } else wake()
  }
  if (data.add) {
    points = points.concat(data.add); until = step + MORE
    postMessage({ points })
    if (data.fast) { let said; while (step < until) said = learn(); show(...said) } else wake()
  }
  if ('on' in data) { on = data.on; if (on && step < until) wake() }
}
