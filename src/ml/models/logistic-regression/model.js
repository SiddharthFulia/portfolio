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

// ── a file of any size, in pieces ──
// Newton needs only sums over the rows. Each pass adds up the slope and the curvature, and its last piece takes the step. The next pass tells
// whether the loss fell; if it did not, half of the step is taken back. The other two ways take a step with every batch.
const TABLES = 250000;                                                                                  // most numbers in the curvature tables: a pause has to stay small
const count = (n) => n.toLocaleString('en'), rowsOf = (n) => `${count(n)} ${n === 1 ? 'row' : 'rows'}`;
const partOf = (s, A, g) => A.subarray(g * (s.d + 1), (g + 1) * (s.d + 1));
const priceOf = (s, g) => { let sum = 0; for (let j = 0; j < s.d; j++) sum += partOf(s, s.T, g)[j] ** 2; return (s.lambda / 2) * sum; };

/** Newton: loss, slope and curvature of these rows, added to those of the pass. */
function addUp(s, Z, y, n) {
  const c = s.d + 1, grad = new Float64Array(c), hess = new Float64Array(c * c);
  for (let g = 0; g < s.parts; g++) {
    s.J[g] += n * lossAt(Z, y, n, s.d, s.ones[g], 0, partOf(s, s.T, g), grad, { hess });
    for (let j = 0, q = g * c; j < c; j++) s.G[q + j] += n * grad[j];
    for (let j = 0, q = g * c * c; j < c * c; j++) s.H[q + j] += n * hess[j];
  }
  s.n += n;
}
/** What the rows of this pass say so far about the weights as they are: { loss, slope }. */
function soFar(s) {
  let loss = 0, slope = 0;
  for (let g = 0; g < s.parts; g++) {
    const T = partOf(s, s.T, g), G = partOf(s, s.G, g);
    loss += s.J[g] / s.n + priceOf(s, g);
    for (let j = 0; j <= s.d; j++) slope += (G[j] / s.n + (j < s.d ? s.lambda * T[j] : 0)) ** 2;
  }
  return { loss: loss / s.parts, slope: Math.sqrt(slope) };
}
/** The end of a pass: one step of Newton for each class. → how many of them had to take half of their last step back. */
function jump(s) {
  const c = s.d + 1;
  let back = 0;
  for (let g = 0; g < s.parts; g++) {
    const T = partOf(s, s.T, g), good = partOf(s, s.good, g), grad = partOf(s, s.G, g), hess = s.H.subarray(g * c * c, (g + 1) * c * c), loss = s.J[g] / s.n + priceOf(s, g);
    const first = s.low[g] === Infinity;
    s.sure[g] = 0;
    if (!(loss <= s.low[g] + 1e-12 * (1 + loss))) { back++; for (let j = 0; j < c; j++) T[j] = (T[j] + good[j]) / 2; continue; }
    s.low[g] = loss; good.set(T);
    for (let j = 0; j < c * c; j++) hess[j] /= s.n;
    for (let j = 0; j < c; j++) grad[j] /= s.n;
    for (let j = 0; j < s.d; j++) { grad[j] += s.lambda * T[j]; hess[j * c + j] += s.lambda; }
    const dir = solveSpd(hess, grad, c);
    if (!dir.every(Number.isFinite)) continue;
    for (let j = 0; j < c; j++) T[j] -= dir[j];
    // These steps need no pass that checks them: a short one, and the first. It starts at weights of 0, where p(1 − p) is 1/4, the greatest there is. So nowhere
    // is the loss bent more than the step assumes, and it can't grow.
    s.sure[g] = first || dot(grad, dir) / 2 <= 0.05 * loss ? 1 : 0;
  }
  s.G.fill(0); s.H.fill(0); s.J.fill(0); s.n = 0;
  return back;
}
/** What is kept when no more passes come: a last step only if it is sure, or if the rows seen since then say that the loss fell. → how many classes go back to their best weights. */
function settle(s) {
  let old = 0;
  for (let g = 0; g < s.parts; g++) if (!s.sure[g] && !(s.n && s.J[g] / s.n + priceOf(s, g) <= s.low[g])) { partOf(s, s.T, g).set(partOf(s, s.good, g)); old++; }
  return old;
}
/**
 * Steps with every batch of these rows. → { loss, slope, rate, lost }; lost: the steps were too long, and the best weights are back. One piece can be much harder
 * than another, when a class stands in one part of the file for example. So the loss on the way is compared with the one that the old weights have on the same rows.
 */
function walk(s, Z, y, n, at, steps, rng) {
  const { T, v, d, parts } = s, m = T.length, G = new Float64Array(m), sum = new Float64Array(m), order = rng.order(n), first = s.slow * schedules.cosine(at, steps, s.rate);
  const few = order.subarray(0, Math.min(n, 2000)), worth = (A) => { let sum = 0; for (let g = 0; g < parts; g++) sum += lossAt(Z, y, n, d, s.ones[g], s.lambda, partOf(s, A, g), partOf(s, G, g), { rows: few }) / parts; return sum; };
  const here = worth(T), best = worth(s.good), least = Math.min(here, best);
  if (here < best) s.good.set(T);
  let total = 0, batch = 0, lost = false;
  for (let from = 0; from < n && !lost; from += s.size) {
    const rows = order.subarray(from, Math.min(n, from + s.size)), rate = s.slow * schedules.cosine(Math.min(steps, at + from / n), steps, s.rate);
    let loss = 0;
    for (let g = 0; g < parts; g++) loss += lossAt(Z, y, n, d, s.ones[g], s.lambda, partOf(s, T, g), partOf(s, G, g), { rows }) / parts;
    if (!(loss < 1e3)) { lost = true; break; }
    total += loss * rows.length; batch++; s.t++;
    for (let i = 0; i < m; i++) { sum[i] += G[i]; v[i] = s.beta * v[i] + G[i]; T[i] -= rate * v[i]; }
  }
  const loss = total / n;
  lost ||= loss > 2 * least + 0.1 || !T.every(Number.isFinite);
  if (lost) { T.set(s.good); v.fill(0); s.slow /= 2; return { loss: least, slope: s.slope, rate: first, lost }; }
  return { loss, slope: Math.sqrt(dot(sum, sum)) / batch, rate: first, lost };
}
function pictures(s, rows) {
  const { d, parts, lambda, names, columns, show, classes, ones } = s;
  if (rows) {
    const Z = new Float64Array(rows.n * d);
    for (let i = 0, q = 0; i < rows.n; i++) for (let j = 0; j < d; j++, q++) Z[q] = (rows.X[q] - s.mean[j]) / s.scale[j];
    s.paint = painter({ ...rows, d, columns, names, classes, show, S: s, parts, lambda, Z, ones, scaled: s.scaled });
    s.goal = newtonEnd(Z, rows.y, Math.min(rows.n, Math.max(200, Math.floor(3e7 / (d + 1) ** 2))), d, ones[0], lambda);       // it only chooses the part of the bowl that is drawn
  }
  return { plane: s.paint.plane(plain(s.T, s, d, parts), Boolean(rows)), bars: s.paint.bars(s.T), ...s.paint.bowl(s.T, Boolean(rows), s.goal) };
}

const stream = {
  passes: ({ way }) => (way === 'newton' ? [2, 20, 8] : [1, 20, 3]),
  exact: false,                                                                                         // Newton's weights are those of all rows at once, but only when the passes are enough to arrive
  rows: ({ d, classes, way }) => [1, Math.max(256, Math.min(65536, Math.floor(1.2e8 / ((classes > 2 ? classes : 1) * (way === 'newton' ? (d + 1) * (d + 20) + 60 : 5 * d + 60)))))],
  begin({ d, classes, params, way, stats, names, columns, show }) {
    const parts = classes > 2 ? classes : 1, c = d + 1, m = parts * c, on = params.scale, sums = way === 'newton' && parts * c * c <= TABLES;
    return {
      way, sums, d, classes, parts, names, columns, show, scaled: on, ones: parts === 1 ? [1] : Array.from({ length: parts }, (_, g) => g), lambda: params.lambda,
      mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale, (v) => (v > 0 ? v : 1)) : new Float64Array(d).fill(1),
      T: new Float64Array(m), good: new Float64Array(m), loss: Math.LN2, slope: 0,
      ...(sums ? { n: 0, J: new Float64Array(parts), G: new Float64Array(m), H: new Float64Array(parts * c * c), low: new Float64Array(parts).fill(Infinity), sure: new Uint8Array(parts) }
        : { t: 0, v: new Float64Array(m), slow: 1, rate: params.rate, size: params.size, beta: way === 'descent' ? 0 : params.beta }),
    };
  },
  first: (s, { rows, sample }) => ({
    phase: 'start', values: { loss: s.loss }, eq: 'model', put: { z_i: 0, p_i: 0.5 }, ...(sample?.n ? { views: pictures(s, sample) } : {}),
    say: `About ${count(rows)} rows come in pieces. All weights are 0, so every row gets the probability 0.5.${s.way === 'newton' && !s.sums ? ' The curvature of so many columns is too large to keep, so small batches decide the steps.' : ''}`,
  }),
  piece(s, { X, y, n }, { pass, passes, step, steps, last, look, rng }) {
    const { d, sums } = s, phase = sums && !last ? 'guess' : 'step', Z = new Float64Array(n * d);
    for (let i = 0, q = 0; i < n; i++) for (let j = 0; j < d; j++, q++) Z[q] = (X[q] - s.mean[j]) / s.scale[j];
    let right = 0, text = 'All rows of this part are held back for the test, so there is nothing new to learn from.', more = { eq: sums ? 'slope' : 'step' };
    if (look && n) { const told = predict(plain(s.T, s, d, s.parts), X, n); for (let i = 0; i < n; i++) if (told[i] === y[i]) right++; }
    if (sums) {
      if (n) { addUp(s, Z, y, n); text = `Pass ${pass + 1} of ${passes}: ${rowsOf(s.n)} ${s.n === 1 ? 'has added its error and its' : 'have added their errors and their'} curvature. The weights wait for the end of the pass.`; }
      if (s.n) Object.assign(s, soFar(s));
      if (last && s.n) {
        const rows = s.n, back = jump(s), old = step === steps - 1 ? settle(s) : 0;
        if (old) s.loss = s.low.reduce((a, v) => a + v, 0) / s.parts;                                    // that of the weights that are kept
        more = { eq: 'newton' };
        text = `All ${count(rows)} rows are added up. The loss is ${say(s.loss)}, the slope ${say(s.slope)}. ${old === s.parts ? 'No pass is left to check another long step, so the best weights so far are kept.'
          : old ? `No pass is left to check long steps, so ${old} of ${s.parts} classes ${old === 1 ? 'keeps its' : 'keep their'} best weights.` : back === s.parts ? 'The loss grew, so half of the last step is taken back.'
            : back ? `The loss grew in ${back === 1 ? '1 class: half of its' : `${back} classes: half of their`} step is taken back. The others take a new one.` : 'Now all weights take one step at once.'}`;
      }
    } else if (n) {
      const now = walk(s, Z, y, n, step, steps, rng);
      s.loss = now.loss; s.slope = now.slope;
      more = s.beta ? { eq: 'momentum', put: { '\\eta_t': say(now.rate) } } : { eq: 'step', put: { eta: say(now.rate) } };
      text = now.lost ? 'The steps were too long, and the loss grew. The best weights so far are back, and the steps are half as long from here on.'
        : `${count(n)} more ${n === 1 ? 'row' : 'rows'}, ${count(s.t)} ${s.t === 1 ? 'step' : 'steps'} so far. Before ${n === 1 ? 'it was' : 'they were'} learned, ${n === 1 ? `it got ${right ? 'its true' : 'the wrong'} class` : `${say((100 * right) / n)} % of them got their true class`}.`;
    }
    const values = { loss: s.loss, slope: s.slope };
    if (!look) return { phase, values };
    let rows = null;
    if (!s.paint && n) { const few = someRows(n, 2000); rows = { X: new Float64Array(few.length * d), y: Float64Array.from(few, (i) => y[i]), n: few.length }; few.forEach((i, k) => rows.X.set(X.subarray(i * d, i * d + d), k * d)); }
    return { phase, values, say: text, ...more, ...(s.paint || rows ? { views: pictures(s, rows) } : {}) };
  },
  end(s) {
    if (s.sums && s.n && s.low[0] === Infinity) jump(s);                                                // stopped in the first pass: the step that the rows so far ask for
    if (s.sums) settle(s);
    return plain(s.T, s, s.d, s.parts);
  },
  keep: ({ paint, goal, ...rest }) => rest,
  back: (kept) => kept,
};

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
  stream,
  predict,
  proba,
  save: ({ T, d, parts, mean, scale }) => ({ weights: Array.from({ length: parts }, (_, g) => Array.from(T.subarray(g * (d + 1), g * (d + 1) + d))), b: Array.from({ length: parts }, (_, g) => T[g * (d + 1) + d]), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ weights, b, mean, scale }) => ({ T: Float64Array.from(weights.flatMap((w, g) => [...w, b[g]])), d: mean.length, parts: weights.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
