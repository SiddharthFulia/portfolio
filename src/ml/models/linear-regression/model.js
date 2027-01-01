// Linear regression: y is guessed as b + w·x, and the squares of the errors are made as small as possible.
// Three ways to the same answer: QR in one pass, gradient descent, and descent on small batches.
import { axpy, dot, eigSym, gather, gram, matVec } from '../../core/linalg.js';
import { apply, batches, standardise } from '../../core/data.js';
import { schedules } from '../../core/optim.js';
import { columnsOf, fitTo, flowOf, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

/** J = 1/(2n) Σ (b + w·x − y)² and its gradient. theta holds w and then b. rows: only these rows (a batch). */
function lossAt(X, y, n, d, theta, grad, rows = null) {
  const m = rows ? rows.length : n, b = theta[d];
  let sum = 0;
  grad.fill(0);
  for (let i = 0; i < m; i++) {
    const row = rows ? rows[i] : i, p = row * d;
    let e = b - y[row];                                  // the error of this row
    for (let j = 0; j < d; j++) e += theta[j] * X[p + j];
    sum += e * e;
    for (let j = 0; j < d; j++) grad[j] += e * X[p + j];
    grad[d] += e;
  }
  for (let j = 0; j <= d; j++) grad[j] /= m;
  return sum / (2 * m);
}

// from weights for scaled columns back to weights for the columns as they came
const plain = (theta, { mean, scale }, d) => {
  const w = new Float64Array(d);
  let b = theta[d];
  for (let j = 0; j < d; j++) { w[j] = theta[j] / scale[j]; b -= w[j] * mean[j]; }
  return { w, b, d };
};
const predict = ({ w, b, d }, X, n) => { const out = matVec(X, w, n, d); for (let i = 0; i < n; i++) out[i] += b; return out; };

// the pictures of a state: the line over the shown column (all others at their mean), the errors, the greatest weights
function painter({ X, y, n, d, columns, target, show, scaled = true }) {
  const i = show[0], rows = someRows(n, 1200), x = Float64Array.from(rows, (r) => X[r * d + i]), real = Float64Array.from(rows, (r) => y[r]);
  const { mean } = standardise(X, n, d), box = fitTo({ x, y: real }, { air: 0.04 }), few = rows.length <= 80 && d === 1;
  const first = { points: { x, y: real }, axes: { x: columns[i], y: target } };
  return {
    plane(state, whole = false) {
      let rest = state.b;
      for (let j = 0; j < d; j++) if (j !== i) rest += state.w[j] * mean[j];
      const at = (v) => rest + state.w[i] * v;
      const view = { lines: [{ points: [[box.x0, at(box.x0)], [box.x1, at(box.x1)]], tone: 'main', label: d > 1 ? 'the model, other columns at their mean' : 'the model' }] };
      if (few) view.links = Array.from(x, (v, k) => [v, real[k], v, at(v), 'bad']);
      return whole ? { ...first, ...view } : view;
    },
    bars(theta) {
      const list = Array.from({ length: d }, (_, j) => j).sort((a, b) => Math.abs(theta[b]) - Math.abs(theta[a]) || a - b).slice(0, 16);
      return { title: scaled ? 'Weight of each column, scaled' : 'Weight of each column', items: list.map((j) => ({ label: columns[j], value: theta[j], tone: theta[j] < 0 ? 'b' : 'a' })) };
    },
  };
}

/* ── QR: one pass over the rows, no rate, no rounds ── */
function* exact({ X, y, n, d, columns, target, show, look }) {
  const { mean, scale } = standardise(X, n, d), c = d + 1, q = gather(c);
  // the columns are centred and scaled first: the same answer, with less rounding when columns are of very different size
  const size = Math.max(256, Math.min(8192, Math.floor(400000 / c))), parts = Math.ceil(n / size), of = parts + c + 2;
  const paint = look ? painter({ X, y, n, d, columns, target, show }) : null, keep = thin(of, 180);
  let middle = 0;
  for (let i = 0; i < n; i++) middle += y[i] / n;
  const begin = new Float64Array(c);
  begin[d] = middle;
  let loss = 0;
  for (let i = 0; i < n; i++) loss += (y[i] - middle) ** 2 / (2 * n);
  const names = ['one', ...columns], tri = () => { const T = q.triangle(), k = c + 1, show = Math.min(k, 13), v = new Float64Array(show * show); for (let a = 0; a < show; a++) for (let b = a; b < show; b++) v[a * show + b] = T[a * k + b] / Math.sqrt(n); return { title: 'The triangle R, last column Qᵀy', rows: show, cols: show, values: v, tone: 'two-sided', colNames: [...names, target].slice(0, show), numbers: show <= 7 }; };
  if (yield look
    ? { phase: 'start', step: 0, of, say: `With no weights the best guess is the mean of ${target}, ${say(middle)}.`, eq: 'model', put: { b: say(middle) }, values: { loss }, views: { plane: paint.plane(plain(begin, { mean, scale }, d), true), bars: paint.bars(begin), matrix: tri() } }
    : { phase: 'start', step: 0, of, values: { loss } }) return plain(begin, { mean, scale }, d);
  const A = new Float64Array(size * c), t = new Float64Array(size);
  for (let p = 0; p < parts; p++) {
    const from = p * size, rows = Math.min(size, n - from);
    for (let i = 0; i < rows; i++) {
      A[i * c] = 1;
      for (let j = 0; j < d; j++) A[i * c + j + 1] = (X[(from + i) * d + j] - mean[j]) / scale[j];
      t[i] = y[from + i];
    }
    q.add(A, t, rows);
    const step = p + 1;
    if (look && !keep(step)) continue;
    const frame = { phase: 'turn', step, of, values: { loss } };
    if (look) Object.assign(frame, { say: parts === 1 ? `All ${n} rows are turned into a triangle of ${c} rows. The squared error of every line stays the same.` : `Rows ${from + 1} to ${from + rows} are turned into the triangle. It keeps its size.`, eq: 'qr', put: { n: from + rows }, views: { matrix: tri() } });
    if (yield frame) { const { x } = q.solve(); return plain(Float64Array.from([...x.subarray(1), x[0]]), { mean, scale }, d); }
  }
  const { x, rank, rss } = q.solve(), theta = new Float64Array(c);
  const final = Float64Array.from([...x.subarray(1), x[0]]);
  if (look) {
    // from the last row of the triangle upwards every row has one unknown left
    if (rank === c) {
      theta[d] = middle;
      const Z = apply(X, n, d, { mean, scale }), none = new Float64Array(c);
      for (let k = d; k >= 1; k--) {
        theta[k - 1] = final[k - 1];
        const step = parts + 1 + d - k;
        if (k > 1 && !keep(step)) continue;
        yield { phase: 'back', step, of, say: `Row ${k + 1} of the triangle has one unknown left: the weight of ${columns[k - 1]}. It is ${say(final[k - 1])} for the scaled column, ${say(final[k - 1] / scale[k - 1])} as it came.`, eq: 'back', put: { k: k + 1, '\\theta_k': say(final[k - 1]) }, values: { loss: lossAt(Z, y, n, d, theta, none) }, views: { plane: paint.plane(plain(theta, { mean, scale }, d)), bars: paint.bars(theta), matrix: { lit: k < 13 ? [[k, k]] : null } } };
      }
    }
    yield { phase: 'done', step: of, of, say: rank < c ? `${n < c ? `${n} rows can't settle ${c} unknowns` : 'A column can be made from the others'}, so many answers are equally good. The one with the shortest weights is taken. Half the mean square error is ${say(rss / (2 * n))}.` : `All weights are known. Half the mean square error fell from ${say(loss)} to ${say(rss / (2 * n))}.`, eq: 'objective', put: { J: say(rss / (2 * n)) }, values: { loss: rss / (2 * n) }, views: { plane: paint.plane(plain(final, { mean, scale }, d)), bars: paint.bars(final), matrix: { lit: null } } };
  } else yield { phase: 'done', step: of, of, values: { loss: rss / (2 * n) } };
  return plain(final, { mean, scale }, d);
}

/* ── Downhill, with all rows or with batches ── */
function* descend({ X, y, n, d, columns, target, params, way, rng, show, look }) {
  const { rate, rounds, size, fall, scale: on } = params, small = way === 'batch';
  const S = standardise(X, n, d, on), Z = S.X, theta = new Float64Array(d + 1), grad = new Float64Array(d + 1), old = new Float64Array(d + 1), lowest = new Float64Array(d + 1);
  const many = small ? Math.ceil(n / Math.min(n, size)) : 1, all = rounds * many, heavy = n * d > 20000;
  const paint = look ? painter({ X, y, n, d, columns, target, show, scaled: on }) : null, keep = look ? thin(rounds, 110) : () => true, weight = on ? 'scaled weight' : 'weight';
  let loss = lossAt(Z, y, n, d, theta, grad), length = Math.sqrt(dot(grad, grad)), first = loss, best = loss, bestAt = 0, now = rate;
  const world = look ? landscape(Z, y, n, d, theta, { columns, show, rate, rounds: all, on }) : null;
  const views = (whole) => {
    world.add(theta);
    return { plane: paint.plane(plain(theta, S, d), whole), bars: paint.bars(theta), surface: world.surface(whole), flow: world.flow(whole) };
  };
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `All weights start at 0. Half the mean square error is ${say(loss)}.`, eq: 'objective', put: { J: say(loss), n }, values: { loss, slope: length }, views: views(true) }
    : { phase: 'start', step: 0, of: rounds, values: { loss, slope: length } }) return plain(theta, S, d);
  for (let round = 1, t = 0; round <= rounds; round++) {
    const near = look && round <= 3;
    if (near) {
      const j = Math.min(show[0], d - 1);
      yield { phase: 'slope', step: round - 1, of: rounds, say: `When the ${weight} of ${columns[j]} grows, the error changes by ${say(grad[j])} per unit. For b it is ${say(grad[d])}.`, eq: 'slope', put: { '\\partial J / \\partial w_j': say(grad[j]), '\\partial J / \\partial b': say(grad[d]) }, values: { loss, slope: length } };
    }
    old.set(theta);
    if (small) {
      for (const rows of batches(n, size, rng)) {
        lossAt(Z, y, n, d, theta, grad, rows);
        now = fall ? schedules.cosine(t, all, rate) : rate;
        axpy(-now, grad, theta);
        t++;
      }
    } else axpy(-rate, grad, theta);
    loss = lossAt(Z, y, n, d, theta, grad);
    length = Math.sqrt(dot(grad, grad));
    const lost = !(loss < 1e6 * (first + 1e-300));
    if (!lost && loss <= best) { best = loss; bestAt = round; lowest.set(theta); }
    const over = lost || length <= 1e-12 * (1 + Math.sqrt(2 * first)) || round === rounds, back = over && (lost || loss > best * (1 + 1e-12) + 1e-20 * first), worse = back && loss > best * 1.001 + 1e-12 * first;
    if (back) { theta.set(lowest); loss = lossAt(Z, y, n, d, theta, grad); length = Math.sqrt(dot(grad, grad)); } else if (over) lowest.set(theta);        // the last frame shows the weights that come back
    if (!look) { if (heavy || over || round % 50 === 0) { if (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: { loss, slope: length } }) break; } if (over) break; continue; }
    if (near || keep(round) || over) {
      const j = Math.min(show[0], d - 1);
      const frame = { phase: over ? 'done' : 'step', step: round, of: rounds, values: { loss, slope: length }, views: views(false) };
      if (lost || (worse && !small)) Object.assign(frame, { say: `The steps are too long: the error grows instead of falling. The best weights are kept, those ${bestAt ? `of round ${bestAt}` : 'of the start'}.`, eq: 'step', put: { eta: rate } });
      else if (worse) Object.assign(frame, { say: `The steps shake to the end. The weights of round ${bestAt} are kept, half the mean square error there is ${say(loss)}.`, eq: 'objective', put: { J: say(loss) } });
      else if (over) Object.assign(frame, { say: `After ${round === 1 ? '1 round' : `${round} rounds`} half the mean square error is ${say(loss)}, and the slope is ${say(length)}.`, eq: 'objective', put: { J: say(loss) } });
      else Object.assign(frame, { say: small ? `Round ${round}: ${many} steps, each on ${Math.min(n, size)} rows. The error is now ${say(loss)}.` : `Round ${round}: the ${weight} of ${columns[j]} ${sayPair(old[j], theta[j])}. The error is now ${say(loss)}.`, eq: small ? 'batch' : 'step', put: { [small ? '\\eta_t' : 'eta']: say(now), 'w_j': say(theta[j]) } });
      if (yield frame) break;
    }
    if (over) break;
  }
  return plain(lowest, S, d);
}

/**
 * The loss over two parameters with the others at their best, the path of the steps, and the gradient flow. The loss is a parabola,
 * so the flow is known exactly: θ(t) = θ* + V·exp(−Λt)·Vᵀ(θ₀ − θ*), with the eigenvalues Λ of H = XᵀX/n.
 */
function landscape(Z, y, n, d, start, { columns, show, rate, rounds, on }) {
  const c = d + 1, rows = someRows(n, 4000), m = rows.length, A = new Float64Array(m * c), t = new Float64Array(m);
  for (let i = 0; i < m; i++) { for (let j = 0; j < d; j++) A[i * c + j] = Z[rows[i] * d + j]; A[i * c + d] = 1; t[i] = y[rows[i]]; }
  const H = gram(A, m, c), q = gather(c);
  for (let k = 0; k < H.length; k++) H[k] /= m;
  q.add(A, t, m);
  const { x: goal, rss } = q.solve(), low = rss / (2 * m), { values, vectors } = eigSym(H, c);
  const a = d > 1 ? show[0] : 0, b = d > 1 && show[1] !== show[0] ? show[1] : d;
  const parts = Float64Array.from(values, (_, k) => { let s = 0; for (let j = 0; j < c; j++) s += vectors[k * c + j] * (start[j] - goal[j]); return s; });
  const flowAt = (time) => { const z = Float64Array.from(goal); for (let k = 0; k < c; k++) axpy(parts[k] * Math.exp(-Math.max(0, values[k]) * time), vectors.subarray(k * c, k * c + c), z); return z; };
  const T = rate * rounds, curve = [];
  for (let k = 0; k <= 80; k++) { const z = flowAt(T * (k / 80) ** 3); curve.push([z[a], z[b]]); }
  const box = fitTo([curve, [[2 * goal[a] - start[a], 2 * goal[b] - start[b]]]], { air: 0.15 });
  const x = [box.x0, box.x1], yy = [box.y0, box.y1], name = (j) => (j === d ? 'b' : `weight of ${columns[j]}${on ? ', scaled' : ''}`), axes = { x: name(a), y: name(b) };
  const haa = H[a * c + a], hab = H[a * c + b], hbb = H[b * c + b];
  const height = (u, v) => { const p = u - goal[a], r = v - goal[b]; return low + 0.5 * (haa * p * p + 2 * hab * p * r + hbb * r * r); };
  const inside = (v, [l, h]) => Math.min(h, Math.max(l, v)), path = [], cut = (title) => (c > 2 ? { title: `${title}, all others at their best` } : {});
  return {
    add(theta) { path.push([inside(theta[a], x), inside(theta[b], yy)]); },
    surface: (whole) => ({ ...(whole ? { ...surfaceOf(height, { x, y: yy }), ...cut('The error over two weights'), axes, others: [{ label: 'gradient flow', path: curve }] } : {}), at: path[path.length - 1], path: path.slice() }),
    flow: (whole) => ({ ...(whole ? { ...cut('Where two weights are pulled to'), x, y: yy, axes, arrows: flowOf((u, v) => { const p = u - goal[a], r = v - goal[b]; return [-(haa * p + hab * r), -(hab * p + hbb * r)]; }, { x, y: yy }) } : {}), at: path[path.length - 1], paths: [{ points: curve, tone: 'quiet', label: 'gradient flow', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] }),
  };
}

/* ── In pieces: rows that never lie in memory together ──
   exact    the triangle of QR takes one piece after the other and keeps its size: the same weights as with all rows at once
   descent  the slope needs only the sums H = ZᵀZ and g = Zᵀy. They are added up in one pass, then every round is taken on them, the same rounds as on all rows
   batch    small batches out of each piece, as in `descend` */
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
const stream = {
  passes: ({ way }) => (way === 'batch' ? [1, 20, 3] : [1, 1]),
  exact: ({ way }) => way !== 'batch',
  rows: ({ d }) => [1, Math.max(256, Math.min(8192, Math.floor(1e8 / ((d + 1) * (d + 1)))))],
  begin({ d, columns, target, params, way, stats, look, show, sample }) {
    const c = d + 1, on = way === 'exact' || params.scale, S = { mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) };
    const s = { way, d, params, S, columns, target, n: 0, squares: 0, middle: 0, loss: null, theta: new Float64Array(c), t: 0 };
    if (way === 'exact') s.q = gather(c);
    if (way === 'descent') { s.H = new Float64Array(c * c); s.g = new Float64Array(c); }
    if (look && sample?.n) s.paint = painter({ X: sample.X, y: sample.y, n: sample.n, d, columns, target, show });
    return s;
  },
  first: (s, { rows }) => ({ phase: 'start', values: {}, say: `${many(rows)} rows come piece by piece. Nothing is known about the weights yet.`, ...(s.paint ? { views: { plane: s.paint.plane(plain(s.theta, s.S, s.d), true), bars: s.paint.bars(s.theta) } } : {}) }),
  piece(s, { X, y, n }, { look, rng, step, steps, pass }) {
    const { d, S: { mean, scale }, params } = s, c = d + 1, Z = new Float64Array(n * c);
    for (let i = 0; i < n; i++) { for (let j = 0; j < d; j++) Z[i * c + j] = (X[i * d + j] - mean[j]) / scale[j]; Z[i * c + d] = 1; }
    if (s.way !== 'batch') {
      for (let i = 0; i < n; i++) { const e = y[i] - s.middle; s.middle += e / (s.n + i + 1); s.squares += e * (y[i] - s.middle); }      // y around its mean, for the loss
      s.n += n;
      if (s.way === 'exact') s.q.add(Z, y.subarray(0, n), n);
      else for (let i = 0; i < n; i++) for (let a = 0, p = i * c; a < c; a++) { const v = Z[p + a]; s.g[a] += v * y[i]; for (let b = a; b < c; b++) s.H[a * c + b] += v * Z[p + b]; }
      const now = s.way === 'exact' ? s.q.solve() : null, loss = now ? now.rss / (2 * s.n) : s.squares / (2 * s.n);
      const out = { phase: now ? 'turn' : 'slope', values: { loss } };
      if (look) {
        Object.assign(out, now ? { say: `After ${many(s.n)} rows half the mean square error is ${say(loss)}. The triangle has kept its size.`, eq: 'qr', put: { n: s.n } } : { say: `The sums for the slope hold ${many(s.n)} rows now. The rounds follow when all are in.` });
        if (now && s.paint) out.views = { plane: s.paint.plane(plain(now.x, s.S, d)), bars: s.paint.bars(now.x) };
      }
      return out;
    }
    if (!n) return { phase: 'step', values: { loss: s.loss ?? 0 }, ...(look ? { say: `The last piece held no new rows. ${many(s.n)} rows are learned.` } : {}) };
    const grad = new Float64Array(c), order = rng.order(n), size = Math.min(n, params.size), all = Math.ceil(n / size);
    let sum = 0, now = params.rate;
    for (let k = 0; k < all; k++) {
      const rows = order.subarray(k * size, Math.min(n, (k + 1) * size));
      sum += slopeOf(Z, y, c, s.theta, grad, rows) * rows.length;      // the error of rows the weights have not been changed by yet, in this pass
      if (params.fall) now = schedules.cosine(step + k / all, steps, params.rate);
      axpy(-now, grad, s.theta);
    }
    s.n += n; s.t += all; s.loss = sum / n;
    const out = { phase: 'step', values: { loss: s.loss } };
    if (look) {
      Object.assign(out, { say: `Pass ${pass + 1}: ${many(s.t)} steps so far, each on ${size} rows. Half the mean square error of the newest rows is ${say(s.loss)}.`, eq: 'batch', put: { '\\eta_t': say(now) } });
      if (s.paint) out.views = { plane: s.paint.plane(plain(s.theta, s.S, d)), bars: s.paint.bars(s.theta) };
    }
    return out;
  },
  end(s) {
    const c = s.d + 1;
    if (s.way === 'exact') return plain(s.q.solve().x, s.S, s.d);
    if (s.way === 'descent') {
      const { H, g, theta } = s, { rate, rounds } = s.params, next = new Float64Array(c), lowest = Float64Array.from(theta);
      let best = Infinity;
      for (let a = 0; a < c; a++) for (let b = a; b < c; b++) H[b * c + a] = H[a * c + b];
      for (let r = 0; r <= rounds; r++) {
        matVec(H, theta, c, c, next);
        const loss = (dot(theta, next) - 2 * dot(theta, g)) / (2 * s.n);       // J without the part that no weight changes
        if (loss <= best) { best = loss; lowest.set(theta); } else if (!(loss - best < 1e6 * (s.squares / s.n + 1e-300))) break;      // the steps are too long
        if (r < rounds) for (let j = 0; j < c; j++) theta[j] -= (rate * (next[j] - g[j])) / s.n;
      }
      return plain(lowest, s.S, s.d);                                  // the best weights, as with all rows at once
    }
    return plain(s.theta, s.S, s.d);
  },
  keep: ({ q, paint, params, columns, target, S, ...s }) => ({ ...s, ...(q ? { triangle: q.triangle(), rows: q.rows } : {}) }),
  back(json, context) { const s = { ...stream.begin(context), ...json }; if (json.triangle) { s.q = gather(s.d + 1, json); delete s.triangle; delete s.rows; } return s; },
};
// J and its slope for rows that carry their 1 for b in the last column
function slopeOf(Z, y, c, theta, grad, rows) {
  let sum = 0;
  grad.fill(0);
  for (const r of rows) { const p = r * c; let e = -y[r]; for (let j = 0; j < c; j++) e += theta[j] * Z[p + j]; sum += e * e; for (let j = 0; j < c; j++) grad[j] += e * Z[p + j]; }
  for (let j = 0; j < c; j++) grad[j] /= rows.length;
  return sum / (2 * rows.length);
}

export default {
  slug: 'linear-regression',
  task: 'regression',
  needs: { y: 'number', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 2.5, step: 0.001, def: 0.1, log: true, ways: ['descent', 'batch'], say: 'How far each step goes downhill.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 2000, step: 5, def: 200, ways: ['descent', 'batch'], say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 512, step: 1, def: 16, ways: ['batch'], say: 'Few rows make quick steps that shake, many rows make calm ones.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, ways: ['batch'], say: 'The steps become shorter along a cosine, so the shaking ends.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, ways: ['descent', 'batch'], say: 'Every column gets mean 0 and deviation 1 before the descent.' },
  ],
  ways: [
    { id: 'exact', label: 'Exact, by QR', say: 'One pass over the rows gives the best weights at once.' },
    { id: 'descent', label: 'Gradient descent', say: 'All rows decide each step downhill.' },
    { id: 'batch', label: 'Small batches', say: 'A few rows decide each step, so there are many more steps.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const c = d + 2, pictures = look ? 3e6 + 1200 * 400 + 60 * c * c * c + 4000 * c * c * 3 : 0, seen = look ? 6e6 + 4000 * c * 8 + 8 * c * c * 8 : 0;
    if (way === 'exact') return { ops: 9 * n * c * c + 60 * c * c * c + pictures, bytes: 8 * (n * d + 500000 + 12 * c * c) + 2e6 + seen };
    return { ops: params.rounds * (way === 'batch' ? 7 * n * c + 6 * (n / params.size) * c + 12 * n : 3.5 * n * c + 4 * n) + 12 * n * d + pictures + 1e5, bytes: 8 * (n * d + 16 * c) + 4 * n * (way === 'batch' ? 2 : 0) + 2e6 + seen };
  },
  grads: ({ X, y, n, d, rng }) => [{ name: 'half the mean square error', start: Float64Array.from({ length: d + 1 }, () => rng.normal()), f: (theta, grad) => lossAt(X, y, n, d, theta, grad) }],
  * train(input) { return yield* (input.way === 'exact' ? exact(input) : descend(input)); },
  predict,
  save: ({ w, b }) => ({ w: Array.from(w), b }),
  load: ({ w, b }) => ({ w: Float64Array.from(w), b, d: w.length }),
  stream,
};
