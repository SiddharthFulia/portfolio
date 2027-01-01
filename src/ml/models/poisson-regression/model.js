// Poisson regression: for counts. The logarithm of the mean is a weighted sum of the columns, so the mean is never below 0 and each column multiplies it.
// Three ways to the same answer: Newton steps (least squares with weights, again and again), gradient descent, and descent on small batches.
import { axpy, dot, solveSpd } from '../../core/linalg.js';
import { batches, spread, standardise } from '../../core/data.js';
import { schedules } from '../../core/optim.js';
import { fitTo, flowOf, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
const meanOf = (eta) => Math.exp(Math.min(700, eta));
/** Half the deviance of one row: y·log(y/μ) − (y − μ). eta is log μ. */
const miss = (y, eta, mu) => (y > 0 ? y * (Math.log(y) - eta) - y : 0) + mu;

/** J = 1/n Σ [y·log(y/μ) − y + μ] + α/2·|w|² with μ = exp(b + w·x), and its gradient. theta holds w and then b. rows: only these rows (a batch), then only the gradient. */
function lossAt(X, y, n, d, alpha, theta, grad, rows = null) {
  const m = rows ? rows.length : n, b = theta[d];
  let sum = 0, size = 0;
  grad.fill(0);
  for (let i = 0; i < m; i++) {
    const row = rows ? rows[i] : i, p = row * d;
    let eta = b;
    for (let j = 0; j < d; j++) eta += theta[j] * X[p + j];
    const mu = Math.exp(eta), e = mu - y[row];
    if (!rows) sum += miss(y[row], eta, mu);
    for (let j = 0; j < d; j++) grad[j] += e * X[p + j];
    grad[d] += e;
  }
  for (let j = 0; j <= d; j++) grad[j] /= m;
  if (alpha) for (let j = 0; j < d; j++) { grad[j] += alpha * theta[j]; size += theta[j] * theta[j]; }
  return sum / m + (alpha / 2) * size;
}
/** Adds the rows from … to to the gradient and to the table of second derivatives Σ μ x xᵀ (upper half). Returns the sum of the loss. */
function bendAt(X, y, d, theta, grad, H, from, to) {
  const c = d + 1, b = theta[d];
  let sum = 0;
  for (let i = from; i < to; i++) {
    const p = i * d;
    let eta = b;
    for (let j = 0; j < d; j++) eta += theta[j] * X[p + j];
    const mu = Math.exp(eta), e = mu - y[i];
    sum += miss(y[i], eta, mu);
    for (let j = 0; j < d; j++) { const v = mu * X[p + j], at = j * c; grad[j] += e * X[p + j]; for (let k = j; k < d; k++) H[at + k] += v * X[p + k]; H[at + d] += v; }
    grad[d] += e; H[c * c - 1] += mu;
  }
  return sum;
}
/** From sums over n rows to means with the penalty, and the Newton step H⁻¹g. Changes both. */
function stepOf(H, grad, theta, n, d, alpha) {
  const c = d + 1;
  let trace = 0;
  for (let j = 0; j < c; j++) { grad[j] /= n; for (let k = j; k < c; k++) H[k * c + j] = H[j * c + k] /= n; if (j < d) { grad[j] += alpha * theta[j]; H[j * c + j] += alpha; } trace += H[j * c + j] / c; }
  for (const air of [1e-13, 1e-9, 1e-5]) { const A = H.slice(); for (let j = 0; j < c; j++) A[j * c + j] += air * trace + 1e-300; const step = solveSpd(A, grad, c); if (step && step.every(Number.isFinite)) return step; }
  return grad.map((g) => g / (trace || 1));                // no table to solve: along the slope, in units of the mean bend
}

// from weights for scaled columns back to weights for the columns as they came
const plain = (theta, { mean, scale }, d) => {
  const w = new Float64Array(d);
  let b = theta[d];
  for (let j = 0; j < d; j++) { w[j] = theta[j] / scale[j]; b -= w[j] * mean[j]; }
  return { w, b, d };
};
function predict({ w, b, d }, X, n) {
  const out = new Float64Array(n);
  for (let i = 0, p = 0; i < n; i++) { let eta = b; for (let j = 0; j < d; j++, p++) eta += w[j] * X[p]; out[i] = meanOf(eta); }
  return out;
}

/** The smallest k with P(count ≤ k) ≥ share for a Poisson count with this mean. */
function quantile(mu, share) {
  if (mu > 400) return Math.max(0, mu + Math.sqrt(mu) * (share > 0.5 ? 1.6449 : -1.6449));       // close to a bell for great means
  let k = 0, p = Math.exp(-mu), sum = p;
  while (sum < share && k < 2000) { k++; p *= mu / k; sum += p; }
  return k;
}

/* ── Pictures ── */
// a title begins with a capital; names like y, x1 or pH stay as they are
const titled = (name) => name.replace(/^\p{Ll}(?=\p{Ll})/u, (c) => c.toUpperCase());
function painter({ X, y, n, d, columns, target, show, S }) {
  const i = show[0], rows = someRows(n, 1200), x = Float64Array.from(rows, (r) => X[r * d + i]), real = Float64Array.from(rows, (r) => y[r]), { mean, scale } = spread(X, n, d);
  let top = 0;
  for (const v of real) top = Math.max(top, v);
  const box = fitTo({ x, y: real }, { air: 0.04 }), high = Math.max(1, top) * 1.35, size = 61, xs = Array.from({ length: size }, (_, k) => box.x0 + ((box.x1 - box.x0) * k) / (size - 1));
  const most = Math.min(200, Math.ceil(top) + 2), few = someRows(n, 300), facts = new Float64Array(most + 1), seen = new Float64Array(most + 1), counts = Float64Array.from({ length: most + 1 }, (_, k) => k);
  for (let k = 1; k <= most; k++) facts[k] = facts[k - 1] + Math.log(k);
  for (let r = 0; r < n; r++) { const k = Math.round(y[r]); if (k <= most) seen[k] += 1 / n; }
  const etaAt = (state, r) => { let s = state.b; for (let j = 0; j < d; j++) s += state.w[j] * X[r * d + j]; return s; };
  const line = (state) => { let rest = state.b; for (let j = 0; j < d; j++) if (j !== i) rest += state.w[j] * mean[j]; return (v) => rest + state.w[i] * v; };
  return {
    plane(state, whole = false) {
      const at = line(state), mus = xs.map((v) => meanOf(at(v))), cut = (list) => { const out = []; for (let k = 0; k < size; k++) out.push([xs[k], Math.min(high, list[k])]); return out; };
      const lines = [{ points: cut(mus.map((m) => quantile(m, 0.05))), tone: 'quiet', dash: true, label: 'nine of ten counts' }, { points: cut(mus.map((m) => quantile(m, 0.95))), tone: 'quiet', dash: true }, { points: cut(mus), tone: 'main', label: d > 1 ? 'the mean, other columns at their mean' : 'the mean' }];
      return { ...(whole ? { points: { x, y: real }, axes: { x: columns[i], y: target }, title: `${titled(target)} against ${columns[i]}` } : {}), lines };
    },
    /** The plane of the logarithm: what the next straight line is laid through, and how much each row counts there. */
    work(state, next = null, whole = false) {
      const z = new Float64Array(rows.length), w = new Float64Array(rows.length), now = line(state), then = next && line(next);
      let heavy = 0, low = Infinity, up = -Infinity;
      for (const v of [box.x0, box.x1]) { low = Math.min(low, now(v)); up = Math.max(up, now(v)); }
      rows.forEach((r, k) => { const eta = etaAt(state, r), mu = meanOf(eta); w[k] = mu; heavy = Math.max(heavy, mu); z[k] = Math.min(up + 3, Math.max(low - 3, eta + (y[r] - mu) / mu)); });
      const two = (f) => [[box.x0, Math.min(up + 3, Math.max(low - 3, f(box.x0)))], [box.x1, Math.min(up + 3, Math.max(low - 3, f(box.x1)))]];
      return { ...(whole ? { axes: { x: columns[i], y: 'logarithm of the mean' }, title: 'Least squares on the logarithm' } : {}), points: { x, y: z, size: w.map((v) => 2 + 6 * Math.sqrt(v / (heavy || 1))) }, lines: [{ points: two(now), tone: 'quiet', dash: true, label: 'the line so far' }, ...(then ? [{ points: two(then), tone: 'main', label: 'the new line' }] : [])] };
    },
    /** The share of rows with each count, and the share the model expects. */
    counts(state) {
      const hope = new Float64Array(most + 1);
      for (const r of few) { const eta = etaAt(state, r), mu = meanOf(eta); for (let k = 0; k <= most; k++) hope[k] += Math.exp(k * eta - mu - facts[k]) / few.length; }
      return { title: 'How often each count is there', x: counts, axes: { x: target, y: 'share of the rows' }, lines: [{ label: 'seen', y: seen, tone: 'a' }, { label: 'expected by the model', y: hope, tone: 'main' }] };
    },
    bars(state) {
      const list = Array.from({ length: d }, (_, j) => j).sort((a, b) => Math.abs(state.w[b] * scale[b]) - Math.abs(state.w[a] * scale[a]) || a - b).slice(0, 16);
      return { title: 'Factor of the mean for one deviation more', line: { value: 1, label: 'no effect' }, items: list.map((j) => ({ label: columns[j], value: Math.min(1e6, Math.exp(Math.min(20, state.w[j] * scale[j]))), tone: state.w[j] < 0 ? 'b' : 'a' })) };
    },
    all(theta, whole = false) { const s = plain(theta, S, d); return { plane: this.plane(s, whole), series: this.counts(s), bars: this.bars(s) }; },
  };
}

/** The loss over two of the numbers with the others at their best, the path of the steps, and the curve that follows the slope without steps. */
function landscape({ Z, y, n, d, alpha, start, show, columns, scaled }) {
  const c = d + 1, rows = someRows(n, 1500), m = rows.length, A = new Float64Array(m * d), t = Float64Array.from(rows, (r) => y[r]), a = d > 1 ? show[0] : 0, b = d > 1 && show[1] !== show[0] ? show[1] : d;
  for (let q = 0; q < m; q++) for (let j = 0; j < d; j++) A[q * d + j] = Z[rows[q] * d + j];
  const goal = start.slice(), grad = new Float64Array(c);
  for (const _ of climb({ Z: A, y: t, n: m, d, alpha, theta: goal, rounds: 30 })) { /* only its end counts */ }
  const u = new Float64Array(m), v = new Float64Array(m).fill(1), rest = new Float64Array(m);
  let fix = 0;
  for (let j = 0; j < d; j++) if (j !== a && j !== b) fix += goal[j] * goal[j];
  for (let q = 0; q < m; q++) { const p = q * d; u[q] = A[p + a]; if (b !== d) v[q] = A[p + b]; let s = b === d ? 0 : goal[d]; for (let j = 0; j < d; j++) if (j !== a && j !== b) s += goal[j] * A[p + j]; rest[q] = s; }
  const both = (f, g, out) => {                            // the loss, and the slope in both directions when `out` is given
    let s = 0, p = 0, r = 0;
    for (let q = 0; q < m; q++) { const eta = rest[q] + f * u[q] + g * v[q], mu = meanOf(eta); s += miss(t[q], eta, mu); if (out) { const e = mu - t[q]; p += e * u[q]; r += e * v[q]; } }
    if (out) { out[0] = p / m + alpha * f; out[1] = r / m + (b === d ? 0 : alpha * g); }
    return s / m + (alpha / 2) * (fix + f * f + (b === d ? 0 : g * g));
  };
  const out = [0, 0], from = [start[a], start[b]], low = both(goal[a], goal[b]), high = both(from[0], from[1]), curve = [from.slice()];
  let level = 0;
  for (const v2 of t) level += v2 / m;
  const at = from.slice(), dt = 0.05 / Math.max(level, 1e-9);
  for (let k = 0; k < 500; k++) { both(at[0], at[1], out); const long = Math.hypot(out[0], out[1]) * dt, cut = Math.min(1, 0.05 / (long || 1)); at[0] -= cut * dt * out[0]; at[1] -= cut * dt * out[1]; if (k < 20 ? k % 2 : k % 12 === 11) curve.push(at.slice()); }
  const far = Math.max(0.5, Math.abs(goal[a] - from[0]), Math.abs(goal[b] - from[1])), box = fitTo([curve, [[goal[a] - far, goal[b] - far], [goal[a] + far, goal[b] + far]]], { air: 0.05 });
  const x = [box.x0, box.x1], yy = [box.y0, box.y1], name = (j) => (j === d ? 'b, logarithm' : `weight of ${columns[j]}${scaled ? ', scaled' : ''}`), axes = { x: name(a), y: name(b) }, roof = low + 5 * Math.max(high - low, 0.1 * Math.abs(low), 1e-3);
  const inside = (s, [l, h]) => Math.min(h, Math.max(l, s)), path = [];
  return {
    add(theta) { path.push([inside(theta[a], x), inside(theta[b], yy)]); },
    surface: (whole) => ({ ...(whole ? { ...surfaceOf((f, g) => Math.min(roof, both(f, g)), { x, y: yy }), axes, title: 'Half the mean deviance', others: [{ label: 'without steps', path: curve }] } : {}), at: path[path.length - 1], path: path.slice() }),
    flow: (whole) => ({ ...(whole ? { x, y: yy, axes, title: 'The slope everywhere', arrows: flowOf((f, g) => { both(f, g, out); const s = Math.hypot(out[0], out[1]), l = Math.min(1, (2 * level) / (s || 1)); return [-l * out[0], -l * out[1]]; }, { x, y: yy }) } : {}), at: path[path.length - 1], paths: [{ points: curve, tone: 'quiet', label: 'without steps', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] }),
  };
}

/* ── Newton: theta is changed in place. Yields { rest } inside long sums, { from, step, part, loss, slope, before } for each round ── */
function* climb({ Z, y, n, d, alpha, theta, rounds }) {
  const c = d + 1, H = new Float64Array(c * c), grad = new Float64Array(c), none = new Float64Array(c), slice = Math.max(64, Math.floor(8e7 / (c * c + 40 * c)));
  for (let round = 1; round <= rounds; round++) {
    let sum = 0, size = 0;
    H.fill(0); grad.fill(0);
    for (let i = 0; i < n; i += slice) { sum += bendAt(Z, y, d, theta, grad, H, i, Math.min(n, i + slice)); if (i + slice < n && (yield { rest: true })) return; }
    for (let j = 0; j < d; j++) size += theta[j] * theta[j];
    const before = sum / n + (alpha / 2) * size, step = stepOf(H, grad, theta, n, d, alpha), fall = dot(step, grad), slope = Math.sqrt(dot(grad, grad)), from = theta.slice();
    if (!(fall > 1e-16 * (1 + before))) { if (fall > 0) axpy(-1, step, theta); return; }      // the loss can't show any smaller step
    let part = 1, now = Infinity;
    for (let k = 0; k < 40; k++, part /= 2) { theta.set(from); axpy(-part, step, theta); now = lossAt(Z, y, n, d, alpha, theta, none); if (now <= before - 1e-4 * part * fall || (now <= before && fall < 1e-10 * (1 + before))) break; now = Infinity; }
    if (now === Infinity) { theta.set(from); return; }
    if (yield { from, step, part, loss: now, slope, before, next: Math.sqrt(dot(none, none)) }) return;
  }
}

/* ── Training ── */
function* train({ X, y, n, d, columns, target, params, way, rng, look, show }) {
  let level = 0;
  for (let i = 0; i < n; i++) {
    if (y[i] < 0) throw Object.assign(new Error(`Row ${i + 1} has the answer ${say(y[i])}. This model counts, it takes only numbers from 0 upwards.`), { code: 'input' });
    level += y[i] / n;
  }
  const { alpha, scale: on } = params, S = standardise(X, n, d, on), Z = S.X, theta = new Float64Array(d + 1), grad = new Float64Array(d + 1), newton = way === 'newton', rounds = newton ? 50 : params.rounds;
  theta[d] = level > 0 ? Math.log(level) : -30;            // the same mean for every row
  let loss = lossAt(Z, y, n, d, alpha, theta, grad), slope = Math.sqrt(dot(grad, grad));
  const paint = look ? painter({ X, y, n, d, columns, target, show, S }) : null, world = look ? landscape({ Z, y, n, d, alpha, start: theta, show, columns, scaled: on }) : null;
  const named = alpha > 0 ? 'the loss' : 'half the mean deviance', Named = named[0].toUpperCase() + named.slice(1);       // with a penalty J is more than the deviance
  const views = (whole = false, step = true) => { if (step) world.add(theta); return { ...paint.all(theta, whole), surface: world.surface(whole), flow: world.flow(whole) }; };
  const first = (of) => (look
    ? { phase: 'start', step: 0, of, say: `The mean of ${target} is ${say(level)}, and every row gets it to begin with. ${Named} is ${say(loss)}.`, eq: 'objective', put: { J: say(loss), n }, values: { loss, slope }, views: { ...views(true), ...(newton ? { 'plane:work': paint.work(plain(theta, S, d), null, true) } : {}) } }
    : { phase: 'start', step: 0, of, values: { loss, slope } });
  if (level === 0) { yield first(1); yield look ? { phase: 'done', step: 1, of: 1, say: `All answers are 0, so the mean is 0 for every row.`, eq: 'model', values: { loss, slope } } : { phase: 'done', step: 1, of: 1, values: { loss, slope } }; return plain(theta, S, d); }

  if (newton) {
    let of = rounds, round = 0;
    if (look && n * d <= 2e5) { const t = theta.slice(); of = 1; for (const e of climb({ Z, y, n, d, alpha, theta: t, rounds })) if (!e.rest) of++; }      // a short table is solved once before, so that the rounds can be counted
    if (yield first(of)) return plain(theta, S, d);
    const walk = climb({ Z, y, n, d, alpha, theta, rounds }), moves = of < 12 ? 5 : of < 40 ? 2 : 1;
    let hint = false;
    for (;;) {
      const { done, value: e } = walk.next(hint);
      if (done) break;
      if (e.rest || !look) { if (!e.rest) { round++; loss = e.loss; slope = e.next; } hint = yield { phase: 'step', step: Math.min(of, round), of, values: { loss, slope } }; continue; }
      const old = plain(e.from, S, d), goal = theta.slice(), full = e.from.slice(), i = show[0], eta = dot(e.from, Float64Array.of(...Z.subarray(0, d), 1)), mu = Math.exp(eta);
      axpy(-1, e.step, full);
      hint = yield { phase: 'work', step: round, of, say: `Round ${round + 1}: row 1 has the answer ${say(y[0])} and the mean ${say(mu)}, so its point goes to ${say(eta + (y[0] - mu) / mu)}. Rows with a great mean get more weight.`, eq: 'work', put: { 'y_i': say(y[0]), '\\mu_i': say(mu), 'z_i': say(eta + (y[0] - mu) / mu) }, values: { loss, slope }, views: { 'plane:work': paint.work(old) } };
      if (!hint) hint = yield { phase: 'solve', step: round, of, say: `The weighted least squares line is found. The ${on ? 'scaled weight' : 'weight'} of ${columns[i]} ${sayPair(e.from[i], full[i])}.`, eq: 'solve', put: { w: say(full[i]) }, values: { loss, slope }, views: { 'plane:work': paint.work(old, plain(full, S, d)) } };
      for (let q = 1; q <= moves && !hint; q++) {
        theta.set(e.from); axpy((-e.part * q) / moves, e.step, theta);
        const last = q === moves;
        if (last) theta.set(goal);
        const before = loss;
        if (last) { round++; loss = e.loss; slope = e.next; }
        const now = last ? loss : lossAt(Z, y, n, d, alpha, theta, grad), v = { loss: now, slope: last ? slope : Math.sqrt(dot(grad, grad)) };
        hint = yield { phase: 'step', step: round, of, say: last ? `Round ${round}${e.part < 1 ? `, cut to ${say(e.part)} of its length` : ''}: ${named} ${sayPair(before, loss)}.` : `The curve is on its way, ${say((100 * q) / moves)} % are done. ${Named} is ${say(now)} here.`, eq: 'newton', put: { w: say(theta[i]) }, values: v, views: views(false, last) };
      }
      theta.set(goal);
    }
    yield look
      ? { phase: 'done', step: of, of, say: `After ${round} ${round === 1 ? 'round' : 'rounds'} the slope is ${slope < 1e-8 ? '0, up to rounding' : say(slope)}. One more ${unitOf(columns[show[0]], on)} multiplies the mean by ${say(Math.exp(on ? theta[show[0]] : plain(theta, S, d).w[show[0]]))}.`, eq: 'factor', put: { 'w_j': say(on ? theta[show[0]] : plain(theta, S, d).w[show[0]]), 'e^{w_j}': say(Math.exp(on ? theta[show[0]] : plain(theta, S, d).w[show[0]])) }, values: { loss, slope }, views: views(false, false) }
      : { phase: 'done', step: of, of, values: { loss, slope } };
    return plain(theta, S, d);
  }

  /* downhill, with all rows or with batches. The rate is divided by the mean count, so it means the same for small and great counts */
  const { rate, size, fall } = params, small = way === 'batch', parts = small ? Math.ceil(n / Math.min(n, size)) : 1, all = rounds * parts, heavy = n * d > 20000, old = theta.slice(), begin = loss, pace = rate / level / (small ? short(d, Math.min(n, size)) : 1);
  const keep = look ? thin(rounds, 110) : () => true;
  let best = loss, kept = theta.slice();
  if (yield first(rounds)) return plain(theta, S, d);
  for (let round = 1, t = 0; round <= rounds; round++) {
    const near = look && round <= 3, j = show[0], before = loss, tidy = (v) => say(Math.abs(v) < 1e-12 * level ? 0 : v);      // rounding is no slope
    if (near) yield { phase: 'slope', step: round - 1, of: rounds, say: `Along ${columns[j]} the loss changes by ${tidy(grad[j])} per unit of the ${on ? 'scaled weight' : 'weight'}, along b by ${tidy(grad[d])}.`, eq: 'slope', put: { '\\partial J / \\partial w_j': tidy(grad[j]), '\\partial J / \\partial b': tidy(grad[d]) }, values: { loss, slope } };
    old.set(theta);
    if (small) for (const rows of batches(n, size, rng)) { lossAt(Z, y, n, d, alpha, theta, grad, rows); axpy(-(fall ? schedules.cosine(t, all, pace) : pace), grad, theta); t++; }
    else axpy(-pace, grad, theta);
    loss = lossAt(Z, y, n, d, alpha, theta, grad); slope = Math.sqrt(dot(grad, grad));
    const lost = !(loss < 1e6 * (begin + level)) || !(slope < 1e150);
    if (!lost && loss <= best + 1e-13 * (level + best)) { best = Math.min(best, loss); kept = theta.slice(); }      // near the end the loss can't tell two rounds apart: the later one counts
    const over = lost || slope <= 1e-12 * level || round === rounds, shaky = over && best < loss * (1 - 1e-6);
    if (shaky && !lost) { theta.set(kept); loss = lossAt(Z, y, n, d, alpha, theta, grad); slope = Math.sqrt(dot(grad, grad)); }      // the last frame shows what comes back
    if (!look) { if (heavy || over || round % 50 === 0) { if (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: lost ? { loss: best } : { loss, slope } }) break; } if (over) break; continue; }
    if (lost) { theta.set(kept); yield { phase: 'done', step: round, of: rounds, say: 'The steps are too long: the means grow beyond all bounds. The best weights so far are kept.', eq: 'step', put: { eta: rate, w: say(theta[j]) }, values: { loss: best }, views: views() }; break; }
    if (near || keep(round) || over) {
      const frame = { phase: over ? 'done' : 'step', step: round, of: rounds, values: { loss, slope }, views: views() };
      if (over) Object.assign(frame, { say: shaky ? `After ${round} rounds the steps still jump to and fro. The best weights on the way are kept, with them ${named} is ${say(best)}.` : `After ${round === 1 ? '1 round' : `${round} rounds`} ${named} is ${say(loss)}, and the slope is ${slope < 1e-8 ? '0, up to rounding' : say(slope)}.`, eq: 'objective', put: { J: say(best), n } });
      else Object.assign(frame, { say: small ? `Round ${round}: ${many(parts)} ${parts === 1 ? 'step' : 'steps'}, each on ${Math.min(n, size) === 1 ? '1 row' : `${Math.min(n, size)} rows`}. ${Named} ${sayPair(before, loss)}.` : `Round ${round}: the ${on ? 'scaled weight' : 'weight'} of ${columns[j]} ${sayPair(old[j], theta[j])}. ${Named} is ${say(loss)}.`, eq: small ? 'batch' : 'step', put: { eta: rate, w: say(theta[j]) } });
      if (yield frame) break;
    }
    if (over) break;
  }
  return plain(kept, S, d);
}
// a batch with fewer rows than the model has numbers bends much more along its own rows, so the step is shortened by that ratio
const short = (d, m) => Math.max(1, (d + 1) / m);
const unitOf = (name, scaled) => (scaled ? `deviation of ${name}` : `unit of ${name}`);

/* ── In pieces: rows that never lie in memory together ──
   newton   one pass adds up slope and bend, then comes one step. The first pass begins from means between each answer and the mean of all. A step that made the loss worse is halved
   descent  1,024 rows decide each step: no sums are enough for the slope of this loss, so all rows can't decide one step without a whole pass
   batch    small batches out of each piece */
const stream = {
  passes: ({ way }) => (way === 'newton' ? [2, 20, 7] : way === 'descent' ? [1, 20, 10] : [1, 20, 3]),
  exact: false,
  rows: ({ d, way }) => [1, way === 'newton' ? Math.max(64, Math.min(16384, Math.floor(8e7 / (d * d + 40 * d + 40)))) : 8192],
  begin({ d, columns, target, params, way, stats, look, show, sample }) {
    const c = d + 1, on = params.scale, S = { mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) };
    const s = { d, way, params, S, level: Math.max(stats.target.mean, 1e-12), theta: new Float64Array(c), n: 0, t: 0 };
    s.theta[d] = Math.log(s.level);
    if (way === 'newton') Object.assign(s, { grad: new Float64Array(c), H: new Float64Array(c * c), old: s.theta.slice(), sum: 0, seen: 0, low: 1e300, begun: false, sure: true });
    if (look && sample?.n) {
      let level = 0;
      for (let i = 0; i < sample.n; i++) level += sample.y[i] / sample.n;
      s.paint = painter({ X: sample.X, y: sample.y, n: sample.n, d, columns, target, show, S });
      if (level > 0) s.world = landscape({ Z: shrink(sample.X, sample.n, s), y: sample.y, n: sample.n, d, alpha: params.alpha, start: s.theta, show, columns, scaled: on });
    }
    return s;
  },
  first(s, { rows }) { return { phase: 'start', values: {}, say: `${many(rows)} rows come piece by piece. Every row begins with the same mean, ${say(s.level)}.`, ...(s.paint ? { views: pictures(s, true) } : {}) }; },
  piece(s, { X, y, n }, { look, rng, pass, step, steps, last }) {
    const { d, params, way, level } = s, c = d + 1, { alpha } = params, Z = shrink(X, n, s), grad = new Float64Array(c);
    for (let i = 0; i < n; i++) if (y[i] < 0) throw Object.assign(new Error('A row has an answer below 0. This model counts, it takes only numbers from 0 upwards.'), { code: 'input' });
    const loss = n ? lossAt(Z, y, n, d, alpha, s.theta, grad) : null;                  // before anything is learned from these rows
    const out = { phase: 'step', ...(n ? { values: { loss } } : {}) };
    let did = '';
    s.n += n;
    if (way === 'newton') {
      if (!s.begun) {
        for (let i = 0; i < n; i++) {
          const mu = (y[i] + level) / 2, z = Math.log(mu) + (y[i] - mu) / mu, p = i * d;
          for (let j = 0; j < c; j++) { const v = mu * (j < d ? Z[p + j] : 1); s.grad[j] += v * z; for (let k = j; k < c; k++) s.H[j * c + k] += v * (k < d ? Z[p + k] : 1); }
        }
      } else s.sum += n ? bendAt(Z, y, d, s.theta, s.grad, s.H, 0, n) : 0;
      s.seen += n;
      if (last) {
        did = jump(s);
        if (step === steps - 1 && settle(s)) did = 'best';
      }
    } else if (n) {
      const order = rng.order(n), size = Math.min(n, way === 'batch' ? params.size : 1024), all = Math.ceil(n / size), pace = params.rate / level / short(d, size);
      for (let k = 0; k < all; k++) { lossAt(Z, y, n, d, alpha, s.theta, grad, order.subarray(k * size, Math.min(n, (k + 1) * size))); axpy(-(way === 'batch' && params.fall ? schedules.cosine(step + k / all, steps, pace) : pace), grad, s.theta); }
      s.t += all;
    }
    if (!n && look) out.say = did ? `Pass ${pass + 1}: ${DID[did]}` : 'All rows of this part are held back for the test, so there is nothing new to learn from.';
    if (!look || !n) return out;
    Object.assign(out, way === 'newton' ? { say: `Pass ${pass + 1}: ${DID[did] ?? 'slope and bend of these rows are added up.'} Half the mean deviance is ${say(loss)} here.`, eq: 'newton', put: { J: say(loss) } }
      : { say: `Pass ${pass + 1}: ${many(s.t)} steps so far. Half the mean deviance of the newest rows was ${say(loss)}.`, eq: way === 'batch' ? 'batch' : 'step', put: { eta: params.rate } });
    if (s.paint) out.views = pictures(s);
    return out;
  },
  end(s) {
    if (s.way === 'newton') { if (!s.begun && s.seen) jump(s); settle(s); }                            // stopped in the first pass: the step that the rows so far ask for
    return plain(s.theta, s.S, s.d);
  },
  keep: ({ paint, world, S, params, ...s }) => s,
  back: (kept, context) => ({ ...stream.begin(context), begun: kept.n > kept.seen, ...kept }),        // begun: a pause from before this field existed
};
const DID = {
  first: 'all rows are in, and the weights take their first step.', step: 'all rows are in, and the weights take one Newton step.', back: 'the loss grew, so half of the last step is taken back.',
  best: 'the loss grew, so the best weights so far are back.',
};
const lossSoFar = (s) => { let size = 0; for (let j = 0; j < s.d; j++) size += s.theta[j] * s.theta[j]; return s.sum / s.seen + (s.params.alpha / 2) * size; };
/** All rows of a pass are added up. → what the weights do: 'first', 'step', or 'back'. */
function jump(s) {
  const { d, params: { alpha } } = s, c = d + 1;
  let did = 'first';
  if (!s.begun) { s.theta = stepOf(s.H, s.grad, new Float64Array(c), s.seen, d, alpha); s.begun = true; } else {
    const now = lossSoFar(s);
    if (!(now <= s.low * (1 + 1e-9) + 1e-12)) { did = 'back'; s.sure = false; for (let j = 0; j < c; j++) s.theta[j] = (s.theta[j] + s.old[j]) / 2; } else {
      did = 'step'; s.low = now; s.old = s.theta.slice();
      s.sure = true;                                                       // a whole step makes the loss grow once in 18,000 times on random tables, so the last one is kept without a pass that checks it
      axpy(-1, stepOf(s.H, s.grad, s.theta, s.seen, d, alpha), s.theta);
    }
  }
  s.H.fill(0); s.grad.fill(0); s.sum = 0; s.seen = 0;
  return did;
}
/** No more passes come: half a step that no pass has checked is kept only if the rows seen since then say that the loss fell. → true when the best weights are back. */
function settle(s) {
  if (s.sure || (s.seen && lossSoFar(s) <= s.low)) return false;
  s.theta = s.old.slice(); s.sure = true;
  return true;
}
const shrink = (X, n, { d, S: { mean, scale } }) => { const Z = new Float64Array(n * d); for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) Z[p] = (X[p] - mean[j]) / scale[j]; return Z; };
function pictures(s, whole = false) {
  s.world?.add(s.theta);
  const state = plain(s.theta, s.S, s.d);
  return { ...s.paint.all(s.theta, whole), ...(s.world ? { surface: s.world.surface(whole), flow: s.world.flow(whole) } : {}), ...(s.way === 'newton' ? { 'plane:work': s.paint.work(state, null, whole) } : {}) };
}

export default {
  slug: 'poisson-regression',
  task: 'regression',
  needs: { y: 'number', low: 0, rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'alpha', label: 'Penalty on the weights', sign: '\\alpha', kind: 'number', min: 0, max: 1, step: 0.001, def: 0, say: 'Pulls the weights towards 0. Helps with few rows or columns that go together.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 2, step: 0.01, def: 0.3, log: true, ways: ['descent', 'batch'], say: 'How far each step goes downhill, divided by the mean count.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 2000, step: 5, def: 200, ways: ['descent', 'batch'], say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 512, step: 1, def: 16, ways: ['batch'], say: 'Few rows make quick steps that shake, many rows make calm ones.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, ways: ['batch'], say: 'The steps become shorter along a cosine, so the shaking ends.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1. Then the penalty and the rate are fair to all.' },
  ],
  ways: [
    { id: 'newton', label: 'Newton', say: 'Each round is a least squares problem with weights. A handful of rounds is enough.' },
    { id: 'descent', label: 'Gradient descent', say: 'All rows decide each step downhill.' },
    { id: 'batch', label: 'Small batches', say: 'A few rows decide each step, so there are many more steps.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const c = d + 1, pictures = look ? 5e7 + 1500 * 2400 * 30 + 110 * (300 * 200 * 14 + 1200 * 4 * c) + 60 * 1500 * c * c : 0, seen = look ? 6e6 + 1500 * c * 8 + 8 * c * c * 4 : 0;
    const ops = way === 'newton' ? 14 * (n * (0.7 * c * c + 14 * c + 90) + 1.5 * c * c * c) * (look && n * d <= 2e5 ? 2 : 1) : params.rounds * n * (way === 'batch' ? 16 * c + 120 : 4 * c + 50) + (way === 'batch' ? params.rounds * (n / params.size) * (8 * c + 300) : 0);
    return { ops: ops + 12 * n * d + pictures + 1e5, bytes: 8 * (n * d + 16 * c + 5 * c * c) + 4 * n * (way === 'batch' ? 2 : 0) + 2e6 + seen };
  },
  grads: ({ X, y, n, d, rng, params }) => [{ name: 'half the mean deviance', start: Float64Array.from({ length: d + 1 }, () => 0.3 * rng.normal()), f: (theta, grad) => lossAt(X, y, n, d, params.alpha + 0.01, theta, grad) }],
  train,
  predict,
  score(state, { X, y, n, d }) {
    const p = predict(state, X, n);
    let mean = 0, off = 0, flat = 0, pearson = 0;
    for (let i = 0; i < n; i++) mean += y[i] / n;
    for (let i = 0; i < n; i++) { const mu = Math.max(p[i], 1e-300); off += miss(y[i], Math.log(mu), mu); flat += mean > 0 ? miss(y[i], Math.log(mean), mean) : 0; pearson += (y[i] - mu) ** 2 / Math.max(mu, 1e-9); }
    return { ...(n ? { deviance: (2 * off) / n, dispersion: pearson / n } : {}), ...(flat > 1e-12 * n ? { d2: 1 - off / flat } : {}) };
  },
  scoreNames: { d2: { label: 'D², share of the deviance explained', better: 'up', form: 'number' }, deviance: { label: 'Mean deviance', better: 'down', form: 'number' }, dispersion: { label: 'Spread, 1 is a Poisson count', better: 'down', form: 'number' } },
  save: ({ w, b }) => ({ w: Array.from(w), b }),
  load: ({ w, b }) => ({ w: Float64Array.from(w), b, d: w.length }),
  stream,
};
