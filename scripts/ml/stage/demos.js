// Runs made by hand for the development page of the stage: one for every view. Small, but the numbers are real.
import { makeRng } from '../../../src/ml/core/rng.js'
import { fieldOf, fitTo, flowOf, rk4, say, surfaceOf } from '../../../src/ml/core/fit.js'

const f2 = (v) => say(v)
function blobs(n, k, rng, spread = 0.55) {
  const X = new Float64Array(n * 2), y = new Uint8Array(n), mid = Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2 + 0.5; return [Math.cos(a) * (1.7 + 0.5 * (i % 2)), Math.sin(a) * 1.5] })
  for (let i = 0; i < n; i++) { const c = i % k; y[i] = c; X[i * 2] = mid[c][0] + rng.normal() * spread; X[i * 2 + 1] = mid[c][1] + rng.normal() * spread }
  return { X, y, points: { x: Float64Array.from({ length: n }, (_, i) => X[i * 2]), y: Float64Array.from({ length: n }, (_, i) => X[i * 2 + 1]) } }
}

export function kmeans({ n = 300, k = 4, seed = 3 } = {}) {
  const rng = makeRng(seed), { X, points } = blobs(n, k, rng), frames = [], box = fitTo(points), TONES = 'abcdefgh'
  const mid = Array.from({ length: k }, () => { const i = rng.int(n); return [X[i * 2] * 0.5, X[i * 2 + 1] * 0.5] }), own = new Uint8Array(n)
  const nearest = (a, b) => { let m = 0, d = Infinity; mid.forEach((c, j) => { const q = (a - c[0]) ** 2 + (b - c[1]) ** 2; if (q < d) { d = q; m = j } }); return [m, d] }
  const field = () => fieldOf((G, m) => Float64Array.from({ length: m }, (_, i) => nearest(G[i * 2], G[i * 2 + 1])[0]), box, 64, 48, { classes: true })
  const marks = () => mid.map((c, j) => ({ x: c[0], y: c[1], label: `Centre ${j + 1}`, tone: TONES[j] }))
  const sizes = () => mid.map((_, j) => ({ label: `Cluster ${j + 1}`, value: own.reduce((s, c) => s + (c === j), 0), tone: TONES[j] }))
  const loss = () => { let s = 0; for (let i = 0; i < n; i++) { const c = mid[own[i]]; s += (X[i * 2] - c[0]) ** 2 + (X[i * 2 + 1] - c[1]) ** 2 } return s }
  for (let i = 0; i < n; i++) own[i] = nearest(X[i * 2], X[i * 2 + 1])[0]
  frames.push({ phase: 'start', step: 0, of: 24, say: `${k} centres are put down at random places.`, eq: 'objective', put: { J: loss() }, values: { loss: loss(), moved: 0 }, views: { plane: { points: { ...points, c: own.slice() }, field: field(), marks: marks(), axes: { x: 'Bill length, standardised', y: 'Flipper length' } }, 'bars:sizes': { title: 'Points in each cluster', items: sizes() } } })
  for (let step = 1; step <= 12; step++) {
    let swapped = 0
    for (let i = 0; i < n; i++) { const c = nearest(X[i * 2], X[i * 2 + 1])[0]; if (c !== own[i]) { own[i] = c; swapped++ } }
    const i = rng.int(n), [c, d] = nearest(X[i * 2], X[i * 2 + 1])
    frames.push({ phase: 'assign', step: step * 2 - 1, of: 24, say: `Point ${i + 1} is nearest to centre ${c + 1}, at a distance of ${f2(Math.sqrt(d))}. ${swapped} points change their cluster.`, eq: 'distance', put: { x: `[${f2(X[i * 2])}, ${f2(X[i * 2 + 1])}]`, mu_j: `[${f2(mid[c][0])}, ${f2(mid[c][1])}]`, d: Math.sqrt(d) }, values: { loss: loss(), moved: 0 }, views: { plane: { points: { c: own.slice() }, field: field(), lit: [i], links: [[X[i * 2], X[i * 2 + 1], mid[c][0], mid[c][1], 'main']] }, 'bars:sizes': { items: sizes() } } })
    let moved = 0
    for (let j = 0; j < k; j++) { let a = 0, b = 0, m = 0; for (let q = 0; q < n; q++) if (own[q] === j) { a += X[q * 2]; b += X[q * 2 + 1]; m++ } if (m) { const t = [mid[j][0] + (a / m - mid[j][0]) * 0.6, mid[j][1] + (b / m - mid[j][1]) * 0.6]; moved += Math.hypot(t[0] - mid[j][0], t[1] - mid[j][1]); mid[j] = t } }
    frames.push({ phase: 'update', step: step * 2, of: 24, say: `Each centre moves to the middle of its points, together by ${f2(moved)}.`, eq: 'centre', put: { mu_j: `[${f2(mid[0][0])}, ${f2(mid[0][1])}]`, n_j: sizes()[0].value }, values: { loss: loss(), moved }, views: { plane: { marks: marks(), field: field(), links: null, lit: null } } })
  }
  return { frames, views: ['plane', 'values', 'bars:sizes'], names: { class: 'Cluster', values: { moved: 'Centres moved' } },
    phases: [{ id: 'start', title: 'Start' }, { id: 'assign', title: 'Assign', say: 'Every point goes to its nearest centre' }, { id: 'update', title: 'Move' }],
    math: [{ id: 'objective', title: 'What is made small', tex: 'J = \\sum_{i=1}^{n} \\lVert x_i - \\mu_{c_i} \\rVert^2', signs: [['J', 'sum of all squared distances']] }, { id: 'distance', title: 'How far a point is from a centre', tex: 'd = \\lVert x - \\mu_j \\rVert = \\sqrt{\\sum_{f} (x_f - \\mu_{jf})^2}', signs: [['x', 'the point'], ['\\mu_j', 'centre j'], ['d', 'distance']] }, { id: 'centre', title: 'Where the centre goes', tex: '\\mu_j = \\frac{1}{n_j} \\sum_{i:\\, c_i = j} x_i', signs: [['\\mu_j', 'centre j'], ['n_j', 'points of cluster j']] }] }
}

// Two moons and a small network with one hidden layer, trained with Adam: field, curves with held-out rows, the network itself.
export function network({ n = 400, hidden = 8, rounds = 90, seed = 5 } = {}) {
  const rng = makeRng(seed), x = new Float64Array(n), y = new Float64Array(n), c = new Uint8Array(n), h = hidden, N = 4 * h + 1
  for (let i = 0; i < n; i++) { const k = i % 2, a = Math.PI * rng.next(); c[i] = k; x[i] = (k ? 1 - Math.cos(a) : Math.cos(a)) - 0.5 + 0.17 * rng.normal(); y[i] = (k ? 0.5 - Math.sin(a) : Math.sin(a)) - 0.25 + 0.17 * rng.normal() }
  const w = Float64Array.from({ length: N }, () => rng.normal() * 0.9), m = new Float64Array(N), v = new Float64Array(N), z = new Float64Array(h)
  const f = (a, b) => { let s = w[4 * h]; for (let k = 0; k < h; k++) { z[k] = Math.tanh(w[2 * k] * a + w[2 * k + 1] * b + w[2 * h + k]); s += w[3 * h + k] * z[k] } return 1 / (1 + Math.exp(-s)) }
  const box = fitTo({ x, y }), cut = Math.floor(n * 0.75), frames = []
  const score = (a, b) => { let l = 0, good = 0; for (let i = a; i < b; i++) { const p = f(x[i], y[i]); l -= c[i] ? Math.log(p + 1e-9) : Math.log(1 - p + 1e-9); good += (p > 0.5 ? 1 : 0) === c[i] } return [l / (b - a), good / (b - a)] }
  const field = () => { const p = new Float32Array(72 * 54), q = fieldOf((G, g) => Float64Array.from({ length: g }, (_, i) => { const s = f(G[i * 2], G[i * 2 + 1]); p[i] = Math.max(s, 1 - s); return s > 0.5 ? 1 : 0 }), box, 72, 54, { classes: true }); q.p = p; return q }
  const net = (pass, i) => { f(x[i], y[i]); const act = Array.from(z), out = f(x[i], y[i]); return { layers: [{ label: 'Input', size: 2, act: [x[i], y[i]] }, { label: 'Hidden, tanh', size: h, act }, { label: 'Output', size: 1, act: [out] }], weights: [{ from: 0, to: 1, rows: 2, cols: h, values: Float32Array.from({ length: 2 * h }, (_, q) => w[2 * (q % h) + Math.floor(q / h)]) }, { from: 1, to: 2, rows: h, cols: 1, values: Float32Array.from(w.subarray(3 * h, 4 * h)) }], pass } }
  const weights = () => Array.from({ length: h }, (_, k) => ({ label: `Unit ${k + 1}`, value: w[3 * h + k] }))
  for (let step = 0; step <= rounds; step++) {
    const g = new Float64Array(N)
    for (let i = 0; i < cut; i++) { const e = (f(x[i], y[i]) - c[i]) / cut; for (let k = 0; k < h; k++) { const b = e * w[3 * h + k] * (1 - z[k] ** 2); g[3 * h + k] += e * z[k]; g[2 * k] += b * x[i]; g[2 * k + 1] += b * y[i]; g[2 * h + k] += b } g[4 * h] += e }
    const [loss, accuracy] = score(0, cut), [held, seen] = score(cut, n), i = step % cut, values = { loss, held, accuracy, accuracyHeld: seen, slope: Math.hypot(...g) }
    const at = { step, of: rounds, values }
    frames.push({ ...at, phase: 'forward', say: `Round ${step}: point ${i + 1} gets ${f2(f(x[i], y[i]))} for class B. The loss over all points is ${f2(loss)}.`, eq: 'forward', put: { '\\hat y': f(x[i], y[i]), x: `[${f2(x[i])}, ${f2(y[i])}]` }, views: { plane: { ...(step ? {} : { points: { x, y, c }, axes: { x: 'Across', y: 'Up' } }), field: field(), lit: [i] }, net: net('forward', i), 'bars:out': { title: 'Weights of the output', items: weights() } } })
    if (step === rounds) break
    frames.push({ ...at, phase: 'backward', say: `The error goes back through the layers. The slope is ${f2(values.slope)} long.`, eq: 'loss', put: { L: loss }, views: { net: { pass: 'backward' }, plane: { lit: null } } })
    for (let pass = 1; pass <= 2; pass++) for (let k = 0; k < N; k++) { const t = step * 2 + pass; m[k] = 0.9 * m[k] + 0.1 * g[k]; v[k] = 0.999 * v[k] + 0.001 * g[k] ** 2; w[k] -= (0.11 * m[k]) / (1 - 0.9 ** t) / (Math.sqrt(v[k] / (1 - 0.999 ** t)) + 1e-8) }
  }
  return { frames, views: ['plane', 'values', 'net', 'bars:out'], names: { classes: ['Class A', 'Class B'], values: { slope: 'Length of the slope' } },
    phases: [{ id: 'forward', title: 'Forward' }, { id: 'backward', title: 'Backward' }],
    math: [{ id: 'forward', title: 'From the input to the answer', tex: '\\hat y = \\sigma\\bigl(w^\\top \\tanh(W x + b) + c\\bigr)', signs: [['\\hat y', 'the answer'], ['x', 'one row']] }, { id: 'loss', title: 'How wrong it is', tex: 'L = -\\frac{1}{n}\\sum_{i=1}^{n}\\bigl[y_i \\log \\hat y_i + (1-y_i)\\log(1-\\hat y_i)\\bigr]', signs: [['L', 'loss']] }] }
}

// A line through points by gradient descent: the line turns, and the ball rolls on the loss.
export function line({ n = 90, rounds = 44, seed = 2 } = {}) {
  const rng = makeRng(seed), x = Float64Array.from({ length: n }, () => rng.normal()), y = x.map((v) => 0.9 * v + 0.35 + 0.42 * rng.normal()), box = fitTo({ x, y }), frames = []
  const L = (a, b) => { let s = 0; for (let i = 0; i < n; i++) s += (a * x[i] + b - y[i]) ** 2; return s / n }
  const slope = (a, b) => { let p = 0, q = 0; for (let i = 0; i < n; i++) { const e = a * x[i] + b - y[i]; p += (2 * e * x[i]) / n; q += (2 * e) / n } return [p, q] }
  let a = -1.6, b = -1.7, va = 0, vb = 0, a2 = a, b2 = b
  const ends = () => [[box.x0, a * box.x0 + b], [box.x1, a * box.x1 + b]], path = [[a, b]], other = [[a, b]], S = surfaceOf(L, { x: [-2.4, 3.2], y: [-2.6, 2.6] }, 49, 41), F = { x: [-2.4, 3.2], y: [-2.6, 2.6] }
  const truth = rk4((z, t, out) => { const [p, q] = slope(z[0], z[1]); out[0] = -p; out[1] = -q }, [a, b], 3, 60).map((z) => [z[0], z[1]])
  for (let step = 0; step <= rounds; step++) {
    const [p, q] = slope(a, b), worst = Array.from({ length: n }, (_, i) => [x[i], y[i], x[i], a * x[i] + b, 'quiet'])
    frames.push({ phase: step ? 'update' : 'start', step, of: rounds, say: step ? `The line goes down the slope: weight ${f2(a)}, height ${f2(b)}. The loss is ${f2(L(a, b))}.` : 'The line begins in a wrong place.', eq: 'update', put: { w: a, '\\eta': 0.06, '\\partial L/\\partial w': p }, values: { loss: L(a, b), slope: Math.hypot(p, q) },
      views: { plane: { ...(step ? {} : { points: { x, y }, axes: { x: 'Flipper length', y: 'Body mass' } }), lines: [{ points: ends(), tone: 'main', label: 'Model' }, { points: [[box.x0, 0.9 * box.x0 + 0.35], [box.x1, 0.9 * box.x1 + 0.35]], tone: 'cool', dash: true, label: 'Truth' }], links: worst, rings: undefined }, surface: { ...(step ? {} : { ...S, axes: { x: 'Weight w', y: 'Height b' } }), at: [a, b], path: path.slice(), others: [{ label: 'Momentum', path: other.slice(), tone: 'b' }] }, flow: { ...(step ? {} : { ...F, arrows: flowOf((u, v) => slope(u, v).map((s) => -s), F, 17, 13), axes: { x: 'Weight w', y: 'Height b' } }), paths: [{ points: truth, tone: 'a', label: 'Exact flow', dash: true }, { points: path.slice(), tone: 'main', label: 'Gradient descent' }], at: [a, b] } } })
    a -= 0.06 * p; b -= 0.06 * q; path.push([a, b])
    const [r, s] = slope(a2, b2); va = 0.85 * va - 0.05 * r; vb = 0.85 * vb - 0.05 * s; a2 += va; b2 += vb; other.push([a2, b2])
  }
  return { frames, views: ['plane', 'surface', 'flow', 'values'], names: {}, phases: [{ id: 'start', title: 'Start' }, { id: 'update', title: 'Update' }], math: [{ id: 'update', title: 'One step down the slope', tex: 'w \\leftarrow w - \\eta\\, \\frac{\\partial L}{\\partial w}', signs: [['w', 'weight'], ['\\eta', 'learning rate'], ['\\frac{\\partial L}{\\partial w}', 'slope']] }] }
}

export function tree({ seed = 4 } = {}) {
  const frames = [], nodes = [{ id: 0, parent: null, label: 'All', n: 344, share: [152, 68, 124], split: 'flipper < 206.5' }], rng = makeRng(seed), names = ['flipper', 'bill length', 'bill depth', 'body mass']
  const loss = () => 0.64 * 0.72 ** (nodes.length / 2)
  frames.push({ phase: 'split', step: 0, of: 11, say: 'All 344 penguins stand in one node.', eq: 'gini', put: { G: 0.64 }, values: { loss: loss() }, views: { tree: { nodes: nodes.map((q) => ({ ...q })), lit: [0] } } })
  const open = [0]
  for (let step = 1; step <= 11; step++) {
    const id = open.shift(), p = nodes[id], cut = 0.3 + 0.4 * rng.next(), left = p.share.map((s, i) => Math.round(s * (i === step % 3 ? 0.92 : cut * 0.3))), right = p.share.map((s, i) => s - left[i])
    for (const s of [left, right]) { const q = { id: nodes.length, parent: id, label: s.indexOf(Math.max(...s)) === 0 ? 'Adelie' : s.indexOf(Math.max(...s)) === 1 ? 'Chinstrap' : 'Gentoo', n: s.reduce((a, b) => a + b, 0), share: s }; nodes.push(q); open.push(q.id) }
    p.split ??= `${names[step % 4]} < ${(rng.next() * 50).toFixed(1)}`
    frames.push({ phase: step % 2 ? 'split' : 'check', step, of: 11, say: `Node ${id + 1} is split by ${p.split}: ${left.reduce((a, b) => a + b, 0)} go left, ${right.reduce((a, b) => a + b, 0)} go right.`, eq: 'gini', put: { G: 0.64 * 0.8 ** step }, values: { loss: loss(), leaves: open.length }, views: { tree: { nodes: nodes.map((q) => ({ ...q, share: q.share.map((v) => v / q.n) })), lit: [id], path: step > 6 ? [0, nodes[id].parent ?? 0, id] : null } } })
  }
  return { frames, views: ['tree', 'values'], names: { classes: ['Adelie', 'Chinstrap', 'Gentoo'] }, phases: [{ id: 'split', title: 'Find the best question' }, { id: 'check', title: 'Stop or go on' }], math: [{ id: 'gini', title: 'How mixed a node is', tex: 'G = 1 - \\sum_{k} p_k^2', signs: [['G', 'Gini impurity']] }] }
}

export function matrices() {
  const words = ['The', 'bank', 'of', 'the', 'river', 'was', 'green'], k = words.length, frames = []
  for (let step = 0; step <= 30; step++) {
    const t = step / 30, A = new Float32Array(k * k), C = new Float32Array(9), R = new Float32Array(144)
    for (let r = 0; r < k; r++) { let s = 0; for (let c = 0; c < k; c++) { const q = Math.exp(t * 3.4 * Math.cos((r * 2.3 + c * 1.7) % 6.28) - 0.35 * Math.abs(r - c) * t); A[r * k + c] = q; s += q } for (let c = 0; c < k; c++) A[r * k + c] /= s }
    for (let i = 0; i < 9; i++) C[i] = i % 4 === 0 ? Math.round(12 + 38 * t) : Math.round(18 * (1 - t))
    for (let i = 0; i < 144; i++) R[i] = Math.sin(i * 0.9 + t * 3) * (1 - Math.abs(Math.floor(i / 12) - (i % 12)) / 12)
    const links = []; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (A[i * k + j] > 0.16) links.push([0, i, 1, j, A[i * k + j]])
    frames.push({ phase: step % 2 ? 'score' : 'mix', step, of: 30, say: `“${words[step % k]}” looks at “${words[(step * 3 + 1) % k]}” the most, with ${Math.round(Math.max(...A.slice((step % k) * k, (step % k) * k + k)) * 100)} percent.`, eq: 'attention', put: { 'd_k': 16 }, values: { loss: 2.1 * Math.exp(-2 * t) + 0.3 },
      views: { matrix: { title: 'Who looks at whom', rows: k, cols: k, values: A, rowNames: words, colNames: words, tone: 'one-sided', numbers: true, lit: [[step % k, (step * 3 + 1) % k]] }, 'matrix:confusion': { title: 'Said and true', rows: 3, cols: 3, values: C, rowNames: ['Adelie', 'Chinstrap', 'Gentoo'], colNames: ['Adelie', 'Chinstrap', 'Gentoo'], tone: 'one-sided', numbers: true }, 'matrix:corr': { title: 'Correlation', rows: 12, cols: 12, values: R, tone: 'two-sided' }, tokens: { rows: [{ label: 'Query', items: words.map((text, i) => ({ text, tone: i === step % k ? 'main' : undefined })) }, { label: 'Key', items: words.map((text, j) => ({ text, value: A[(step % k) * k + j] })) }], links } } })
  }
  return { frames, views: ['matrix', 'tokens', 'matrix:confusion', 'matrix:corr', 'values'], names: {}, phases: [{ id: 'score', title: 'Score' }, { id: 'mix', title: 'Mix' }], math: [{ id: 'attention', title: 'Attention', tex: '\\operatorname{Attention}(Q, K, V) = \\operatorname{softmax}\\!\\left(\\frac{Q K^\\top}{\\sqrt{d_k}}\\right) V', signs: [['d_k', 'width of a key']] }] }
}

export function pictures() {
  const frames = [], w = 16, h = 16, count = 12
  for (let step = 0; step <= 24; step++) {
    const noise = 1 - step / 24, v = new Uint8Array(w * h * count), rng = makeRng(9)
    for (let c = 0; c < count; c++) for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) { const d = Math.hypot(q - 7.5, (r - 7.5) * (0.6 + (c % 4) * 0.2)), ring = Math.exp(-((d - 2.4 - (c % 5)) ** 2) / 1.6), bar = c % 3 === 0 && Math.abs(q - 7.5) < 1.4 ? 0.9 : 0; v[(c * h + r) * w + q] = 255 * Math.min(1, Math.max(0, Math.max(ring, bar) * (1 - noise) + noise * rng.next())) }
    frames.push({ phase: 'clean', step, of: 24, say: `Step ${24 - step}: ${Math.round(noise * 100)} percent of each picture is still noise.`, eq: 'step', put: { t: 24 - step }, values: { loss: 0.1 + noise }, views: { pictures: { w, h, count, values: v, captions: Array.from({ length: count }, (_, i) => String(i % 10)), lit: [step % count] } } })
  }
  return { frames, views: ['pictures', 'values'], names: {}, phases: [], math: [{ id: 'step', title: 'One step back', tex: 'x_{t-1} = \\frac{1}{\\sqrt{\\alpha_t}}\\Bigl(x_t - \\frac{1-\\alpha_t}{\\sqrt{1-\\bar\\alpha_t}}\\,\\varepsilon_\\theta(x_t, t)\\Bigr) + \\sigma_t z', signs: [['t', 'the step']] }] }
}

export function grid() {
  const w = 10, h = 7, kinds = Array.from({ length: w * h }, (_, i) => (i === 50 ? 'start' : i === 27 ? 'goal' : [13, 23, 33, 43, 36, 37, 38, 46].includes(i) ? 'wall' : [61, 62, 63, 64, 65].includes(i) ? 'cliff' : i === 8 ? 'hole' : i === 29 ? 'ice' : 'free')), V = new Float32Array(w * h), frames = [], A = new Array(w * h).fill(null)
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || kinds[y * w + x] === 'wall' ? null : y * w + x), D = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }
  let x = 0, y = 5; const trail = [[x, y]]
  for (let step = 0; step <= 40; step++) {
    if (step) for (let pass = 0; pass < 1; pass++) { const next = V.slice(); for (let i = 0; i < w * h; i++) { if (kinds[i] !== 'free' && kinds[i] !== 'start' && kinds[i] !== 'ice') continue; let best = -Infinity; for (const d in D) { const j = at(i % w + D[d][0], Math.floor(i / w) + D[d][1]); const v = (j === null ? V[i] : kinds[j] === 'goal' ? 10 : kinds[j] === 'cliff' ? -10 : 0.92 * V[j]) - 0.3; if (v > best) { best = v; if (step > 2) A[i] = d } } next[i] = best } V.set(next) }
    if (step > 12 && A[y * w + x]) { const [dx, dy] = D[A[y * w + x]]; if (at(x + dx, y + dy) !== null && kinds[y * w + x] !== 'goal') { x += dx; y += dy; trail.push([x, y]) } }
    frames.push({ phase: step > 12 ? 'walk' : 'sweep', step, of: 40, say: `The start is worth ${f2(V[50])} now. The walker stands at column ${x + 1}, row ${y + 1}.`, eq: 'bellman', put: { 'V(s)': V[50], '\\gamma': 0.92 }, values: { reward: V[50] }, views: { cells: { w, h, kinds, values: V.slice(), arrows: A.slice(), agent: [x, y], trail: trail.slice() } } })
  }
  return { frames, views: ['cells', 'values'], names: {}, phases: [{ id: 'sweep', title: 'Sweep' }, { id: 'walk', title: 'Walk' }], math: [{ id: 'bellman', title: 'Worth of a place', tex: 'V(s) = \\max_a \\bigl[ r + \\gamma\\, V(s\') \\bigr]', signs: [['V(s)', 'worth of the place'], ['\\gamma', 'discount']] }] }
}

export function series() {
  const rng = makeRng(8), n = 120, x = Float64Array.from({ length: n }, (_, i) => i), y = x.map((t) => 0.03 * t + 1.2 * Math.sin(t / 9) + 0.25 * rng.normal()), frames = [], fit = new Float64Array(n).fill(NaN), low = new Float64Array(n), high = new Float64Array(n)
  let s = y[0], e = 0.4
  for (let t = 0; t < n; t++) { low[t] = high[t] = NaN }
  for (let step = 0; step < 60; step++) {
    for (const t of [step * 2, step * 2 + 1]) { s = 0.55 * y[t] + 0.45 * s; fit[t] = s; e = 0.9 * e + 0.1 * Math.abs(y[t] - s); low[t] = s - 2 * e; high[t] = s + 2 * e }
    frames.push({ phase: 'smooth', step, of: 59, say: `Day ${step * 2 + 2}: the level goes to ${f2(s)}.`, eq: 'level', put: { 's_t': s, 'y_t': y[step * 2 + 1], '\\alpha': 0.55 }, values: { loss: e }, views: { series: { ...(step ? {} : { axes: { x: 'Day', y: 'Passengers, thousand' } }), x, lines: [{ label: 'Measured', y, tone: 'quiet' }, { label: 'Level', y: fit.slice(), tone: 'main' }], band: { low: low.slice(), high: high.slice(), tone: 'main' }, at: step * 2 + 1 } } })
  }
  return { frames, views: ['series', 'values'], names: {}, phases: [], math: [{ id: 'level', title: 'The level follows', tex: 's_t = \\alpha\\, y_t + (1 - \\alpha)\\, s_{t-1}', signs: [['s_t', 'level'], ['y_t', 'value of the day'], ['\\alpha', 'how quickly it follows']] }] }
}

export function graph() {
  const rng = makeRng(12), n = 34, P = Array.from({ length: n }, () => [rng.normal(), rng.normal()]), E = [], frames = []
  for (let i = 0; i < n; i++) { const g = i % 3; for (let j = 0; j < i; j++) if (j % 3 === g ? rng.next() < 0.32 : rng.next() < 0.025) E.push([i, j, 0.3 + 0.7 * rng.next()]) }
  for (let step = 0; step <= 50; step++) {
    if (step) for (let pass = 0; pass < 4; pass++) { const D = P.map(() => [0, 0]); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const a = P[i][0] - P[j][0], b = P[i][1] - P[j][1], q = a * a + b * b + 0.02; for (const [k, s] of [[i, 1], [j, -1]]) { D[k][0] += (s * a * 0.06) / q; D[k][1] += (s * b * 0.06) / q } } for (const [i, j, w] of E) { const a = P[i][0] - P[j][0], b = P[i][1] - P[j][1]; D[i][0] -= 0.1 * w * a; D[i][1] -= 0.1 * w * b; D[j][0] += 0.1 * w * a; D[j][1] += 0.1 * w * b } P.forEach((p, i) => { p[0] += 0.35 * D[i][0]; p[1] += 0.35 * D[i][1] }) }
    frames.push({ phase: 'pull', step, of: 50, say: `Friends pull each other closer, strangers push apart. Node ${(step % n) + 1} moves.`, eq: 'force', put: { F: 0.06 }, values: { loss: E.reduce((s, [i, j]) => s + Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]), 0) / E.length }, views: { graph: { nodes: P.map((p, i) => ({ id: i, x: p[0], y: p[1], label: i < 6 ? ['Ada', 'Ben', 'Cleo', 'Dev', 'Eve', 'Finn'][i] : `N${i + 1}`, tone: 'abc'[i % 3], value: 1 + (i % 5) })), edges: E, lit: [step % n] } } })
  }
  return { frames, views: ['graph', 'values'], names: {}, phases: [], math: [] }
}

// A small calculation from left to right, with the slopes that come back: names of two lines.
export function calculation() {
  const N = [['x1', 0, 3, 'x₁', 0.8], ['x2', 0, 1, 'x₂', -0.4], ['w1', 0, 4, 'w₁', 0.5], ['w2', 0, 0, 'w₂', -1.1], ['b', 1, 0, 'b', 0.2], ['p1', 1, 3.5, 'w₁x₁', 0.4], ['p2', 1, 1, 'w₂x₂', 0.44], ['s', 2, 2.2, 'sum', 1.04], ['h', 3, 2.2, 'tanh', 0.778], ['v', 3, 4, 'v', 1.5], ['o', 4, 2.9, 'v·h', 1.167], ['y', 4, 0.8, 'y', 1], ['e', 5, 2, 'error', 0.167], ['l', 6, 2, 'loss', 0.0279]]
  const E = [['x1', 'p1', 0.5], ['w1', 'p1', 0.8], ['x2', 'p2', -1.1], ['w2', 'p2', -0.4], ['p1', 's', 1], ['p2', 's', 1], ['b', 's', 1], ['s', 'h', 0.395], ['h', 'o', 1.5], ['v', 'o', 0.778], ['o', 'e', 1], ['y', 'e', -1], ['e', 'l', 0.334]]
  const back = { l: 1, e: 0.334, o: 0.334, y: -0.334, v: 0.26, h: 0.501, s: 0.198, b: 0.198, p1: 0.198, p2: 0.198, w1: 0.158, x1: 0.099, w2: -0.079, x2: -0.218 }, order = ['x1', 'w1', 'x2', 'w2', 'p1', 'p2', 'b', 's', 'h', 'v', 'o', 'y', 'e', 'l'], frames = []
  for (let step = 0; step < order.length * 2; step++) {
    const there = step < order.length, id = there ? order[step] : order[order.length * 2 - 1 - step], done = (q) => (there ? order.indexOf(q) <= step : true), slope = (q) => !there && order.indexOf(q) >= order.length * 2 - 1 - step, n = N.find((q) => q[0] === id)
    frames.push({ phase: there ? 'forward' : 'backward', step, of: order.length * 2 - 1, say: there ? `${n[3]} is ${f2(n[4])}.` : `The loss changes by ${f2(back[id])} for each unit of ${n[3]}.`, eq: 'chain', put: there ? { a: n[4] } : { '\\partial L/\\partial a': back[id] }, values: { loss: 0.0279 }, views: { graph: { directed: true, nodes: N.map(([k, x, y, label, v]) => ({ id: k, x, y, label: `${label}${done(k) ? ` = ${f2(v)}` : ''}${slope(k) ? `\n∂ ${f2(back[k])}` : ''}`, tone: /^[xyb]|w|v/.test(k) && k !== 'y' ? 'a' : k === 'l' || k === 'e' ? 'b' : 'c', value: v })), edges: E, lit: [id] } } })
  }
  return { frames, views: ['graph'], names: {}, phases: [{ id: 'forward', title: 'Forward' }, { id: 'backward', title: 'Backward' }], math: [{ id: 'chain', title: 'The chain rule', tex: '\\frac{\\partial L}{\\partial a} = \\sum_{b} \\frac{\\partial L}{\\partial b}\\,\\frac{\\partial b}{\\partial a}', signs: [['a', 'one value']] }] }
}

export const DEMOS = { kmeans, network, line, tree, matrices, pictures, grid, series, graph, calculation }
