// Logistic regression: a weighted sum of the columns becomes a probability, and the true classes are made as likely as possible.
// Three ways: gradient descent, small batches with momentum, and Newton's method. More than two classes: one model for each class
// against all others, as the page says.
import { dot, solveSpd } from '../../core/linalg.js';
import { batches, standardise } from '../../core/data.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { columnsOf, fieldOf, fitTo, flowOf, rk4, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const sigmoid = (z) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));          // neither side overflows
const softplus = (z) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));             // log(1 + e^z)

/**
 * J = (1/n) Σ [log(1 + e^z) − t·z] + λ/2 |w|², z = w·x + b, t is 1 for the class `one` and 0 for all others. Fills grad, and hess if given.
 * theta holds w and then b; b is not held back by λ.
 */
function lossAt(X, y, n, d, one, lambda, theta, grad, { hess = null, rows = null } = {}) {
  const m = rows ? rows.length : n, c = d + 1, b = theta[d];
  let sum = 0;
  grad.fill(0); hess?.fill(0);
  for (let i = 0; i < m; i++) {
    const row = rows ? rows[i] : i, q = row * d;
    let z = b;
    for (let j = 0; j < d; j++) z += theta[j] * X[q + j];
    const t = y[row] === one ? 1 : 0, p = sigmoid(z), e = p - t;
    sum += softplus(z) - t * z;
    for (let j = 0; j < d; j++) grad[j] += e * X[q + j];
    grad[d] += e;
    if (hess) {
      const s = p * (1 - p);
      for (let j = 0; j < d; j++) { const v = s * X[q + j], r = j * c; for (let k = 0; k <= j; k++) hess[r + k] += v * X[q + k]; hess[d * c + j] += v; }
      hess[c * c - 1] += s;
    }
  }
  let size = 0;
  for (let j = 0; j < c; j++) grad[j] /= m;
  for (let j = 0; j < d; j++) { grad[j] += lambda * theta[j]; size += theta[j] * theta[j]; }
  if (hess) for (let j = 0; j < c; j++) for (let k = 0; k <= j; k++) { const v = hess[j * c + k] / m + (j === k && j < d ? lambda : 0); hess[j * c + k] = v; hess[k * c + j] = v; }
  return sum / m + (lambda / 2) * size;
}

const plain = (T, S, d, parts) => ({ T: Float64Array.from(T), d, parts, mean: S.mean, scale: S.scale });
/** n × parts probabilities, each from its own two-class model. */
function raw({ T, d, parts, mean, scale }, X, n) {
  const P = new Float64Array(n * parts), c = d + 1;
  for (let i = 0; i < n; i++) for (let g = 0; g < parts; g++) { let z = T[g * c + d]; for (let j = 0; j < d; j++) z += (T[g * c + j] * (X[i * d + j] - mean[j])) / scale[j]; P[i * parts + g] = sigmoid(z); }
  return P;
}
/** With two classes p and 1 − p. With more, the separate probabilities are divided by their sum. */
function proba(state, X, n) {
  const { parts } = state, P = raw(state, X, n);
  if (parts === 1) { const out = new Float64Array(n * 2); for (let i = 0; i < n; i++) { out[i * 2 + 1] = P[i]; out[i * 2] = 1 - P[i]; } return out; }
  for (let i = 0; i < n; i++) { let s = 0; for (let g = 0; g < parts; g++) s += P[i * parts + g]; for (let g = 0; g < parts; g++) P[i * parts + g] = s > 0 ? P[i * parts + g] / s : 1 / parts; }
  return P;
}
function predict(state, X, n) {
  const k = Math.max(2, state.parts), P = proba(state, X, n), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let best = 0; for (let c = 1; c < k; c++) if (P[i * k + c] > P[i * k + best]) best = c; out[i] = best; }
  return out;
}

function painter({ X, y, n, d, columns, names, classes, show, S, parts, lambda, Z, ones, scaled }) {
  const rows = someRows(n, 1200), flat = d === 1, all = columnsOf(X, n, d, show), x = Float64Array.from(rows, (r) => all.x[r]), c = Float64Array.from(rows, (r) => y[r]);
  const up = flat ? Float64Array.from(rows, (r) => (parts === 1 ? y[r] : y[r] / (classes - 1))) : Float64Array.from(rows, (r) => all.y[r]), box = flat ? { ...fitTo({ x, y: up }), y0: -0.12, y1: 1.12 } : fitTo({ x, y: up });
  // the loss of the first model over two of its parameters, the others as they are now
  const few = someRows(n, 400), m = few.length, F = new Float64Array(m * d), t = new Float64Array(m), none = new Float64Array(d + 1);
  for (let i = 0; i < m; i++) { t[i] = y[few[i]]; for (let j = 0; j < d; j++) F[i * d + j] = Z[few[i] * d + j]; }
  const a = flat ? 0 : show[0], b = flat ? 1 : show[1] === show[0] ? d : show[1], name = (j) => (j === d ? 'b' : `weight of ${columns[j]}${scaled ? ', scaled' : ''}`);
  let ranges = null, smooth = null;
  const path = [];
  return {
    plane(state, whole) {
      const view = whole ? { points: { x, y: up, c }, axes: { x: columns[show[0]], y: flat ? 'probability' : columns[show[1]] } } : {};
      if (flat) {
        const at = Float64Array.from({ length: 61 }, (_, i) => box.x0 + (i / 60) * (box.x1 - box.x0)), P = proba(state, at, 61), k = Math.max(2, parts);
        view.lines = (parts === 1 ? [1] : Array.from({ length: k }, (_, g) => g)).map((g) => ({ points: Array.from(at, (v, i) => [v, P[i * k + g]]), tone: parts === 1 ? 'main' : TONES[g % 8], label: names[g] }));
      } else view.field = fieldOf((G, q) => predict(state, G, q), box, 64, 48, { d, show, base: S.mean, classes: true, proba: (G, q) => proba(state, G, q), k: Math.max(2, parts) });
      return view;
    },
    bars(T) { const list = Array.from({ length: d }, (_, j) => j).sort((u, v) => Math.abs(T[v]) - Math.abs(T[u]) || u - v).slice(0, 16); return { title: `Weights for ${names[ones[0]]}${scaled ? ', columns scaled' : ''}`, items: list.map((j) => ({ label: columns[j], value: T[j], tone: T[j] < 0 ? 'b' : 'a' })) }; },
    /** The bowl, the path, and the gradient flow, worked out with Runge and Kutta's method. `end` is where the path will lead. */
    bowl(T, whole, goal) {
      if (whole) {
        const c2 = d + 1, f = (z, _, out) => { lossAt(F, t, m, d, ones[0], lambda, z, out); for (let i = 0; i < c2; i++) out[i] = -out[i]; };
        smooth = rk4(f, T.subarray(0, c2), 60, 240).map((z) => [z[a], z[b]]);
        const r = fitTo([smooth, [[goal[a], goal[b]], [-0.3 * goal[a], -0.3 * goal[b]]]], { air: 0.2 });
        ranges = { x: [r.x0, r.x1], y: [r.y0, r.y1] };
        const at = Float64Array.from(goal), slope = (u, v) => { at[a] = u; at[b] = v; lossAt(F, t, m, d, ones[0], lambda, at, none); return [-none[a], -none[b]]; }, axes = { x: name(a), y: name(b) };
        this.still = { surface: { ...surfaceOf((u, v) => { at[a] = u; at[b] = v; return lossAt(F, t, m, d, ones[0], lambda, at, none); }, ranges, 33, 33), axes, others: [{ label: 'gradient flow', path: smooth }] }, flow: { ...ranges, axes, arrows: flowOf(slope, ranges, 17, 13) } };
      }
      const inside = (v, [l, h]) => Math.min(h, Math.max(l, v));
      path.push([inside(T[a], ranges.x), inside(T[b], ranges.y)]);
      const here = { at: path[path.length - 1] };
      return {
        surface: { ...(whole ? this.still.surface : {}), ...here, path: path.slice() },
        flow: { ...(whole ? this.still.flow : {}), ...here, paths: [{ points: smooth, tone: 'quiet', label: 'gradient flow', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] },
      };
    },
  };
}

function* train({ X, y, n, d, classes, names, columns, params, way, rng, show, look }) {
  const S = standardise(X, n, d, params.scale), Z = S.X, parts = classes === 2 ? 1 : classes, ones = parts === 1 ? [1] : Array.from({ length: parts }, (_, g) => g), c = d + 1, lambda = params.lambda;
  const T = new Float64Array(parts * c), G = new Float64Array(parts * c), heavy = n * d * parts > 20000, rounds = way === 'newton' ? Math.min(params.rounds, 60) : params.rounds;
  const part = (A, g) => A.subarray(g * c, g * c + c), total = (grad = G) => { let s = 0; for (let g = 0; g < parts; g++) s += lossAt(Z, y, n, d, ones[g], lambda, part(T, g), part(grad, g)); return s / parts; };
  let loss = total(), slope = Math.sqrt(dot(G, G)), paint = null;
  const state = () => plain(T, S, d, parts), goal = look ? newtonEnd(Z, y, n, d, ones[0], lambda) : null;
  const draw = (whole = false) => { const s = state(); return { plane: paint.plane(s, whole), bars: paint.bars(T), ...paint.bowl(T, whole, goal) }; };
  if (look) paint = painter({ X, y, n, d, columns, names, classes, show, S, parts, lambda, Z, ones, scaled: params.scale });
  const first = loss, row = look ? Math.min(n - 1, 16) : 0, told = names[ones[0]];
  const chance = () => { let z = T[d]; for (let j = 0; j < d; j++) z += T[j] * Z[row * d + j]; return sigmoid(z); };
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `All weights are 0, so every row gets the probability 0.5. The loss is ${say(loss)}.`, eq: 'model', put: { z_i: 0, p_i: 0.5 }, values: { loss, slope }, views: draw(true) }
    : { phase: 'start', step: 0, of: rounds, values: { loss, slope } }) return state();

  const keep = look ? thin(rounds, 110) : () => true, fast = way === 'batch' ? makeOptimiser('momentum', { rate: params.rate, momentum: params.beta }, parts * c) : null, H = way === 'newton' ? new Float64Array(c * c) : null;
  const many = way === 'batch' ? Math.ceil(n / Math.min(n, params.size)) : 1, all = rounds * many, mine = new Float64Array(parts * c), old = new Float64Array(parts * c), lowest = Float64Array.from(T);
  const price = () => { let s = 0; for (let g = 0; g < parts; g++) for (let j = 0; j < d; j++) s += T[g * c + j] ** 2; return ((lambda / 2) * s) / parts; };      // the part of the loss that the weights pay
  let best = loss, bestAt = 0, calm = 0, least = Infinity, now = params.rate;
  for (let round = 1, t = 0; round <= rounds; round++) {
    const near = look && round <= 3, was = look ? chance() : 0;
    if (near) {
      if (yield { phase: 'guess', step: round - 1, of: rounds, say: `Row ${row + 1} gets ${say(was)} for ${told}. In truth it ${y[row] === ones[0] ? 'is' : 'is not'} ${told}, so its error is ${say(was - (y[row] === ones[0] ? 1 : 0))}.`, eq: 'slope', put: { 'p_i': say(was), 't_i': y[row] === ones[0] ? 1 : 0 }, values: { loss, slope }, views: { plane: { lit: n <= 1200 ? [row] : null } } }) break;
    }
    old.set(T);
    let length = 1;
    if (way === 'newton') {
      length = 0;
      for (let g = 0; g < parts; g++) {
        const theta = part(T, g), grad = part(G, g), from = lossAt(Z, y, n, d, ones[g], lambda, theta, grad, { hess: H }), dir = solveSpd(H, grad, c), start = Float64Array.from(theta);
        let step = 1;
        for (let tries = 0; tries < 30; tries++, step /= 2) { for (let j = 0; j < c; j++) theta[j] = start[j] - step * dir[j]; if (lossAt(Z, y, n, d, ones[g], lambda, theta, grad) <= from + 1e-14) break; }
        if (!(lossAt(Z, y, n, d, ones[g], lambda, theta, grad) <= from + 1e-14)) { theta.set(start); step = 0; }
        length = Math.max(length, step);
        if (!look && n * d > 500000 && g < parts - 1 && (yield { phase: 'step', step: round - 1, of: rounds, values: { loss, slope } })) return state();
      }
    } else if (fast) {
      for (const rows of batches(n, params.size, rng)) {
        for (let g = 0; g < parts; g++) lossAt(Z, y, n, d, ones[g], lambda, part(T, g), part(mine, g), { rows });
        now = schedules.cosine(t++, all, params.rate);
        fast(T, mine, now);
      }
    } else for (let i = 0; i < T.length; i++) T[i] -= params.rate * G[i];
    const before = loss;
    loss = total(); slope = Math.sqrt(dot(G, G));
    const lost = !(loss < 1e3 * (first + 1));
    if (!lost && loss <= best) { best = loss; bestAt = round; lowest.set(T); }
    calm = Math.abs(before - loss) <= 1e-15 * (1 + loss) && slope >= least ? calm + 1 : 0; // the loss is flat long before the weights stand still
    least = Math.min(least, slope);
    const over = lost || slope <= 1e-10 || round === rounds || length === 0 || (way !== 'batch' && calm >= 3), back = over && way !== 'newton' && (lost || loss > best + 1e-13 * (1 + best)), worse = back && loss > best * 1.001 + 1e-12;
    if (back) { T.set(lowest); loss = total(); slope = Math.sqrt(dot(G, G)); }        // the last frame shows the weights that come back
    if (look ? near || over || keep(round) : over || heavy || round % 50 === 0) {
      const frame = { phase: over ? 'done' : 'step', step: round, of: rounds, values: { loss, slope } };
      if (look) {
        const seen = chance();
        Object.assign(frame, { views: draw() }, over
          ? { eq: 'objective', put: { J: say(loss) }, say: lost || (worse && !fast) ? `The steps are too long: the loss grows instead of falling. The best weights are kept, those ${bestAt ? `of round ${bestAt}` : 'of the start'}.` : worse ? `The steps shake to the end. The weights of round ${bestAt} are kept, the loss there is ${say(loss)}.` : `After ${round === 1 ? '1 round' : `${round} rounds`} the loss is ${say(loss)}, of which the price on weights is ${say(price())}. Guessing 0.5 for all would give ${say(first)}.` }
          : way === 'newton' ? { eq: 'newton', say: `Round ${round}: ${length < 1 ? `the whole step was too long, 1/${Math.round(1 / length)} of it is taken. R` : 'r'}ow ${row + 1} ${sayPair(was, seen)} for ${told}. The loss is ${say(loss)}, the slope ${say(slope)}.` }
            : { eq: way === 'batch' ? 'momentum' : 'step', put: { [fast ? '\\eta_t' : 'eta']: say(now) }, say: way === 'batch' ? `Round ${round}: ${many} batches push the weights. Row ${row + 1} now gets ${say(seen)} for ${told}, the loss is ${say(loss)}.` : `Round ${round}: row ${row + 1} ${sayPair(was, seen)} for ${told}. The loss is ${say(loss)}.` });
      }
      if (yield frame) break;
    }
    if (over) break;
  }
  if (way !== 'newton' && loss > best + 1e-13 * (1 + best)) T.set(lowest);         // not for a difference that is only rounding
  return state();
}
// where the first model will end, to choose the part of the bowl that is drawn
function newtonEnd(Z, y, n, d, one, lambda) {
  const c = d + 1, rows = someRows(n, 2000), T = new Float64Array(c), g = new Float64Array(c), H = new Float64Array(c * c);
  let now = lossAt(Z, y, n, d, one, lambda, T, g, { rows, hess: H });
  for (let r = 0; r < 12; r++) {
    const dir = solveSpd(H, g, c), start = Float64Array.from(T);
    let step = 1, next = Infinity;
    for (; step > 1e-6; step /= 2) { for (let j = 0; j < c; j++) T[j] = start[j] - step * dir[j]; next = lossAt(Z, y, n, d, one, lambda, T, g, { rows, hess: H }); if (next <= now) break; }
    if (!(next <= now) || T.some((v) => Math.abs(v) > 40)) { if (!(next <= now)) T.set(start); break; }
    if (now - next < 1e-9) break;
    now = next;
  }
  for (let j = 0; j < c; j++) if (Math.abs(T[j]) < 0.5) T[j] = T[j] < 0 ? -0.5 : 0.5;
  return T;
}

export default {
  slug: 'logistic-regression',
  task: 'classification',
  needs: { y: 'class', rows: [4, 200000], features: [1, 500] },
  params: [
    { id: 'lambda', label: 'Hold weights small', sign: '\\lambda', kind: 'number', min: 0.000001, max: 1, step: 0.000001, def: 0.001, log: true, say: 'A price on large weights. Without it they grow without end when the classes can be separated.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 10, step: 0.001, def: 0.5, log: true, ways: ['descent', 'batch'], say: 'How far each step goes downhill.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 2000, step: 5, def: 200, say: 'How many times all rows are seen. Newton stops by itself, usually after about ten.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 512, step: 1, def: 32, ways: ['batch'], say: 'How many rows decide one step.' },
    { id: 'beta', label: 'Momentum', sign: '\\beta', kind: 'number', min: 0, max: 0.99, step: 0.01, def: 0.9, ways: ['batch'], say: 'How much of the last step is kept in the next one.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 before the training.' },
  ],
  ways: [
    { id: 'descent', label: 'Gradient descent', say: 'All rows decide each step downhill.' },
    { id: 'batch', label: 'Batches with momentum', say: 'A few rows decide each step, and every step keeps some of the last one.' },
    { id: 'newton', label: 'Newton', say: 'The curvature of the loss says how far to go in every direction.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look, classes = 2 }) {
    const parts = classes > 2 ? classes : 1, c = d + 2, pass = n * parts * (3 * c + 45), seen = look ? 130 * (64 * 48 * parts * (c + 25) * 2.5) + 1400 * 400 * (c + 45) * 3 + 12 * 2000 * c * (c + 20) * 2 + 2e7 : 0;
    const steps = Math.min(params.rounds, 20);             // newton ends by itself, the longest way found took 16 steps
    const walk = way === 'newton' ? steps * parts * (n * (1.6 * c * c + 30 * c) + 4 * c * c * c) + steps * 3 * pass : params.rounds * pass * (way === 'batch' ? 2.6 : 1) + (way === 'batch' ? params.rounds * (n / params.size) * (parts * c * 12 + 400) + params.rounds * n * 12 : 0);
    return { ops: walk + n * d * 15 + seen + 1e5, bytes: 8 * n * d + 8 * n + 8 * c * c * 4 + 200 * parts * c + 2e6 + (look ? 2.5e7 : 0) };
  },
  grads: ({ X, y, n, d, rng }) => [0.1, 0].map((lambda) => ({ name: `log loss, lambda ${lambda}`, start: Float64Array.from({ length: d + 1 }, () => rng.normal()), f: (theta, grad) => lossAt(X, y, n, d, 1, lambda, theta, grad) })),
  train,
  predict,
  proba,
  save: ({ T, d, parts, mean, scale }) => ({ weights: Array.from({ length: parts }, (_, g) => Array.from(T.subarray(g * (d + 1), g * (d + 1) + d))), b: Array.from({ length: parts }, (_, g) => T[g * (d + 1) + d]), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ weights, b, mean, scale }) => ({ T: Float64Array.from(weights.flatMap((w, g) => [...w, b[g]])), d: mean.length, parts: weights.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
