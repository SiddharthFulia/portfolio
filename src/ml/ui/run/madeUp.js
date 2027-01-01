// Frames to build the pages with, before the engine is there: a small network that
// really learns to tell two moons apart. Goes as soon as src/ml/core can run.
const W = 56, H = 40, R = 2.1
function rngOf(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

export function moons(n = 240, seed = 3, noise = 0.13) {
  const r = rngOf(seed), g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()), X = new Float64Array(2 * n), y = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const c = i % 2, a = Math.PI * r()
    X[2 * i] = (c ? 0.5 - Math.cos(a) + 0.5 : Math.cos(a)) * 1.05 - 0.5 + noise * g()
    X[2 * i + 1] = (c ? 0.35 - Math.sin(a) : Math.sin(a) - 0.15) * 1.3 + noise * g()
    y[i] = c
  }
  return { X, y, n, d: 2, classes: ['Left', 'Right'], names: ['across', 'up'] }
}

export function madeUpRun({ data = moons(), params = {}, seed = 1 }, { onFrames, onDone }) {
  const { X, y, n } = data, h = params.units ?? 10, rate = params.rate ?? 0.05, rounds = 90
  const r = rngOf(seed + 11), rnd = () => (r() * 2 - 1)
  const w = Float64Array.from({ length: 4 * h + 1 }, (_, i) => rnd() * (i < 2 * h ? 1.6 : 0.8)), m = new Float64Array(w.length), v = new Float64Array(w.length)
  const at = (a, b) => { let s = w[4 * h]; for (let k = 0; k < h; k++) s += w[3 * h + k] * Math.tanh(w[2 * k] * a + w[2 * k + 1] * b + w[2 * h + k]); return 1 / (1 + Math.exp(-s)) }
  const cut = Math.floor(n * 0.75)
  const field = () => { const p = new Float32Array(W * H), c = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = at(-R + (2 * R * i) / (W - 1), -1.5 + (3 * j) / (H - 1)); p[j * W + i] = Math.abs(q - 0.5) * 2; c[j * W + i] = q > 0.5 ? 1 : 0 } return { w: W, h: H, x0: -R, x1: R, y0: -1.5, y1: 1.5, c, p } }
  const score = (a, b) => { let l = 0, ok = 0; for (let i = a; i < b; i++) { const q = at(X[2 * i], X[2 * i + 1]); l -= y[i] ? Math.log(q + 1e-9) : Math.log(1 - q + 1e-9); ok += (q > 0.5 ? 1 : 0) === y[i] } return [l / (b - a), ok / (b - a)] }
  const points = { x: Float32Array.from({ length: n }, (_, i) => X[2 * i]), y: Float32Array.from({ length: n }, (_, i) => X[2 * i + 1]), c: Uint8Array.from(y) }
  let step = 0, gone = false, timer = 0
  const frame = (phase, say) => { const [loss, accuracy] = score(0, cut), [held, seen] = score(cut, n); return { phase, step, of: rounds, say: say(loss, accuracy), eq: 'update', put: { L: loss }, values: { loss, held, accuracy, seen }, views: { plane: { ...(step ? {} : { points, axes: { x: 'across', y: 'up' } }), field: field() } } } }
  const PHASES = ['forward', 'loss', 'backward', 'update']
  const work = () => {
    if (gone) return
    const out = [], t0 = performance.now()
    while (step <= rounds && performance.now() - t0 < 14) {
      if (step) for (let pass = 0; pass < 6; pass++) {
        const g = new Float64Array(w.length)
        for (let i = 0; i < cut; i++) {
          const a = X[2 * i], b = X[2 * i + 1], e = (at(a, b) - y[i]) / cut
          for (let k = 0; k < h; k++) { const z = Math.tanh(w[2 * k] * a + w[2 * k + 1] * b + w[2 * h + k]), back = e * w[3 * h + k] * (1 - z * z); g[3 * h + k] += e * z; g[2 * k] += back * a; g[2 * k + 1] += back * b; g[2 * h + k] += back }
          g[4 * h] += e
        }
        const s = (step - 1) * 6 + pass + 1
        for (let k = 0; k < w.length; k++) { m[k] = 0.9 * m[k] + 0.1 * g[k]; v[k] = 0.999 * v[k] + 0.001 * g[k] ** 2; w[k] -= (rate * m[k]) / (1 - 0.9 ** s) / (Math.sqrt(v[k] / (1 - 0.999 ** s)) + 1e-8) }
      }
      out.push(frame(PHASES[step % 4], (l, a) => `Round ${step}: the loss is ${l.toFixed(3)}, and ${Math.round(a * 100)} of 100 points are on the right side.`))
      step++
    }
    if (out.length) onFrames(out)
    if (step <= rounds) timer = setTimeout(work, 0)
    else { const [loss, accuracy] = score(cut, n); {
      const ids = (a, b) => Int32Array.from({ length: b - a }, (_, i) => i + a), many = (a, b) => { const p = Float64Array.from({ length: b - a }, (_, i) => at(X[2 * (i + a)], X[2 * (i + a) + 1])); return { rows: b - a, predictions: p.map((v) => +(v > 0.5)), proba: Float64Array.from({ length: 2 * (b - a) }, (_, i) => (i & 1 ? p[i >> 1] : 1 - p[i >> 1])) } }
      const [trainLoss, trainAccuracy] = score(0, cut)
      onDone({ slug: null, params, seed, stopped: null, ms: 300, steps: rounds, n: { train: cut, test: n - cut }, d: 2, classes: 2, rows: { train: ids(0, cut), test: ids(cut, n) }, scores: { train: { accuracy: trainAccuracy, logLoss: trainLoss }, test: { accuracy, logLoss: loss } }, held: many(cut, n), seen: many(0, cut) })
    } }
  }
  timer = setTimeout(work, 0)
  return {
    stop() { gone = true; clearTimeout(timer) }, end() { gone = true; clearTimeout(timer) },
    save: async () => ({ w: [...w], h }),
    predict: async (rows, many, { proba } = {}) => { const q = Float64Array.from({ length: many }, (_, i) => at(rows[2 * i], rows[2 * i + 1])); return { values: q.map((v) => +(v > 0.5)), proba: proba ? Float64Array.from({ length: 2 * many }, (_, i) => (i & 1 ? q[i >> 1] : 1 - q[i >> 1])) : null } },
  }
}
