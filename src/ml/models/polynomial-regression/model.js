// Polynomial regression: every column is joined by its powers (or by Chebyshev's or Legendre's polynomials), and a weighted sum of them
// is fitted to y with the smallest squares. Three ways: a triangle by QR, the normal equations, and gradient descent.
import { axpy, cholesky, backward, dot, eigSym, forward, gather, gram, lstsq, solveSpd, svd } from '../../core/linalg.js';
import { fitTo, flowOf, say, someRows, surfaceOf, thin } from '../../core/fit.js';

const MOST = 501;                                        // so many terms at most: with 500 columns the degree is 1
const room = (d, n) => (d === 1 ? MOST : Math.min(MOST, Math.max(d + 1, Math.floor(n / 3))));     // and three rows for each term when there are several columns
const BASES = [['raw', 'Powers, column as it is'], ['powers', 'Powers, column from −1 to 1'], ['chebyshev', 'Chebyshev'], ['legendre', 'Legendre']];
const NAMES = Object.fromEntries(BASES);

/* ── The terms: all products of one-column polynomials whose degrees sum to at most q ── */
// how many: (d + q)! / (d! q!)
const countOf = (d, q) => { let c = 1; for (let k = 1; k <= q; k++) c = (c * (d + k)) / k; return Math.round(c); };
const greatestDegree = (d, want, most) => { let q = Math.min(want, 1); while (q < want && countOf(d, q + 1) <= most) q++; return q; };

/** The list of terms in the order of scikit-learn: 1, a, b, a², ab, b² … Term t = term parent[t] × polynomial of degree pow[t] of column col[t]. */
function termsOf(d, q) {
  const m = countOf(d, q), parent = new Int32Array(m), col = new Int32Array(m), pow = new Uint8Array(m), degree = new Uint8Array(m), at = new Map([['', 0]]), lists = [[]];
  let t = 1;
  const grow = (list, from, left) => {
    if (!left) {
      const c = list[list.length - 1];
      let k = 0;
      while (k < list.length && list[list.length - 1 - k] === c) k++;
      parent[t] = at.get(list.slice(0, list.length - k).join()); col[t] = c; pow[t] = k; degree[t] = list.length;
      at.set(list.join(), t); lists.push(list.slice()); t++;
      return;
    }
    for (let c = from; c < d; c++) { list.push(c); grow(list, c, left - 1); list.pop(); }
  };
  for (let g = 1; g <= q; g++) grow([], 0, g);
  return { m, parent, col, pow, degree, lists };
}

/** What the columns are turned into: { basis, d, q, mid, half } with the range of each column, and the terms. */
function shapeOf({ basis, d, degree, n, low, high }) {
  const mid = new Float64Array(d), half = new Float64Array(d).fill(1);
  let size = 1;
  for (let j = 0; j < d; j++) {
    size = Math.max(size, Math.abs(low[j]), Math.abs(high[j]));
    if (basis === 'raw') continue;
    mid[j] = low[j] / 2 + high[j] / 2;
    const h = high[j] / 2 - low[j] / 2;
    half[j] = h > 1e-12 * Math.max(1, Math.abs(mid[j])) ? h : 1;
  }
  let q = greatestDegree(d, degree, room(d, n));
  const fits = q;
  if (basis === 'raw') while (q > 1 && q * Math.log10(size) > 140) q--;            // beyond this the squares are greater than any number here
  return ready({ basis, d, q, mid, half, cut: q < degree ? (q < fits ? 'size' : 'count') : null });
}
const ready = (s) => ({ ...s, terms: termsOf(s.d, s.q), far: 10 ** (200 / s.q) });  // a value farther out than `far` is taken as `far`

const rangeOf = (X, n, d) => {
  const low = new Float64Array(d).fill(Infinity), high = new Float64Array(d).fill(-Infinity);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) { if (X[p] < low[j]) low[j] = X[p]; if (X[p] > high[j]) high[j] = X[p]; }
  return { low, high };
};

/** The values of all terms for rows from … from + n: an n × m matrix, written into `out`. */
function expand(s, X, n, from = 0, out = new Float64Array(n * s.terms.m)) {
  const { basis, d, q, mid, half, far, terms: { m, parent, col, pow } } = s, w = q + 1, T = new Float64Array(d * w);
  for (let i = 0; i < n; i++) {
    const p = (from + i) * d, o = i * m;
    for (let j = 0; j < d; j++) {
      const a = j * w;
      let u = (X[p + j] - mid[j]) / half[j];
      if (u > far) u = far; else if (u < -far) u = -far;
      T[a] = 1; T[a + 1] = u;
      if (basis === 'chebyshev') for (let k = 2; k <= q; k++) T[a + k] = 2 * u * T[a + k - 1] - T[a + k - 2];
      else if (basis === 'legendre') for (let k = 2; k <= q; k++) T[a + k] = ((2 * k - 1) * u * T[a + k - 1] - (k - 1) * T[a + k - 2]) / k;
      else for (let k = 2; k <= q; k++) T[a + k] = u * T[a + k - 1];
    }
    out[o] = 1;
    for (let t = 1; t < m; t++) out[o + t] = out[o + parent[t]] * T[col[t] * w + pow[t]];
  }
  return out;
}

/** J = 1/n Σ (Φw − y)² + λ Σ w², the first weight (the constant) left out of the second sum, and its gradient. */
function lossAt(P, y, n, m, ridge, w, grad) {
  let sum = 0, size = 0;
  grad?.fill(0);
  for (let i = 0; i < n; i++) {
    const o = i * m;
    let e = -y[i];
    for (let t = 0; t < m; t++) e += P[o + t] * w[t];
    sum += e * e;
    if (grad) { const f = (2 * e) / n; for (let t = 0; t < m; t++) grad[t] += f * P[o + t]; }
  }
  for (let t = 1; t < m; t++) { size += w[t] * w[t]; if (grad) grad[t] += 2 * ridge * w[t]; }
  return sum / n + ridge * size;
}

function predict(state, X, n) {
  const { w, terms: { m } } = state, out = new Float64Array(n), size = Math.max(1, Math.floor(200000 / m)), P = new Float64Array(Math.min(n, size) * m);
  for (let from = 0; from < n; from += size) {
    const rows = Math.min(size, n - from);
    expand(state, X, rows, from, P);
    for (let i = 0; i < rows; i++) { let s = 0; for (let t = 0, o = i * m; t < m; t++) s += P[o + t] * w[t]; out[from + i] = s; }
  }
  return out;
}

/* ── Words and pictures ── */
const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', LOW = '₀₁₂₃₄₅₆₇₈₉';
const digits = (k, set) => [...String(k)].map((c) => set[c]).join('');
const cutTo = (name, most) => (name.length > most ? `${name.slice(0, most - 1).trimEnd()}…` : name), short = (name) => cutTo(name, 24);
function nameOf({ basis, terms: { lists } }, t, columns) {
  const list = lists[t], parts = [];
  if (!list.length) return '1';
  for (let i = 0; i < list.length;) {
    let k = 1;
    while (list[i + k] === list[i]) k++;
    const c = short(columns[list[i]]);
    parts.push(basis === 'chebyshev' ? `T${digits(k, LOW)}(${c})` : basis === 'legendre' ? `P${digits(k, LOW)}(${c})` : k === 1 ? c : /\s/.test(c) ? `(${c})${digits(k, UP)}` : `${c}${digits(k, UP)}`);
    i += k;
  }
  return parts.join(' · ');
}

// the triangle of a table with these columns, rows in blocks; with ridge also the rows √(nλ)·eₜ, whose squares are the penalty
function triangleOf(s, X, y, n, rows, ridge) {
  const { m } = s.terms, q = gather(m), size = Math.max(1, Math.min(4096, Math.floor(400000 / m))), P = new Float64Array(size * m), t = new Float64Array(size), { d } = s;
  const all = rows ? rows.length : n, part = rows ? new Float64Array(size * d) : null;
  for (let at = 0; at < all; at += size) {
    const now = Math.min(size, all - at);
    if (rows) { for (let i = 0; i < now; i++) { const r = rows[at + i]; for (let j = 0; j < d; j++) part[i * d + j] = X[r * d + j]; t[i] = y[r]; } expand(s, part, now, 0, P); } else { expand(s, X, now, at, P); for (let i = 0; i < now; i++) t[i] = y[at + i]; }
    q.add(P, t, now);
  }
  penalise(q, m, ridge * all);
  return q;
}
function penalise(q, m, weight) {
  if (!(weight > 0)) return;
  const E = new Float64Array((m - 1) * m), r = Math.sqrt(weight);
  for (let t = 1; t < m; t++) E[(t - 1) * m + t] = r;
  q.add(E, new Float64Array(m - 1), m - 1);
}
const tolFor = (n, m) => 2.220446049250313e-16 * Math.max(n, m);       // the same limit as numpy's lstsq

// the answer with the first k terms only, out of the same triangle
function leading(T, m, k, tol) {
  const c = m + 1, R = new Float64Array(k * k), q = new Float64Array(k);
  for (let i = 0; i < k; i++) { for (let j = i; j < k; j++) R[i * k + j] = T[i * c + j]; q[i] = T[i * c + m]; }
  const w = new Float64Array(m);
  w.set(lstsq(R, q, k, k, { tol }).x);
  return w;
}

/** s₁ / sₘ of the table, from its triangle. Above 120 terms from the squared table, which is quicker and right up to about 10⁸. */
function conditionOf(T, m) {
  const R = squareOf(T, m);
  if (m > 120) { const { values } = eigSym(gram(R, m, m), m); return Math.sqrt(values[0] / Math.max(values[m - 1], values[0] * 1e-16)); }
  const { s } = svd(R, m, m);
  return s[m - 1] > 0 ? Math.min(1e99, s[0] / s[m - 1]) : 1e99;
}

/**
 * For every degree at once: the mean squared error on the rows, and on each row when it alone is left out. With the triangle R a row φ of the table becomes
 * q = φR⁻¹. Its first entries give the fit of a lower degree and the leverage h = Σq², and a row that is left out has the error e / (1 − h). No second fit.
 */
function profileOf({ X, y, n, d, low, high }, shape, ridge) {
  const top = d === 1 ? 30 : Math.max(shape.q, greatestDegree(d, 30, Math.min(150, room(d, n)))), s = shapeOf({ basis: ridge > 0 ? shape.basis : 'chebyshev', d, degree: top, n, low, high });
  const { m, degree } = s.terms, rows = someRows(n, Math.min(5000, Math.max(200, Math.floor(3e8 / (m * m))))), N = rows.length, c = m + 1, T = triangleOf(s, X, y, n, rows, ridge).triangle();
  const Q = s.q, seen = new Float64Array(Q + 1), left = new Float64Array(Q + 1), alone = new Uint8Array(Q + 1), worst = new Float64Array(Q + 1), miss = new Float64Array(Q + 1), who = new Int32Array(Q + 1);
  const part = new Float64Array(d), phi = new Float64Array(m), q = new Float64Array(m), free = new Uint8Array(m);
  for (let t = 0; t < m; t++) { let len = 0; for (let i = 0; i <= t; i++) len += T[i * c + t] ** 2; free[t] = Math.abs(T[t * c + t]) > 1e-10 * Math.sqrt(len) ? 1 : 0; }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < d; j++) part[j] = X[rows[i] * d + j];
    expand(s, part, 1, 0, phi);
    let fit = 0, h = 0;
    for (let t = 0; t < m; t++) {
      if (free[t]) { let v = phi[t]; for (let l = 0; l < t; l++) v -= q[l] * T[l * c + t]; q[t] = v / T[t * c + t]; } else q[t] = 0;
      fit += q[t] * T[t * c + m]; h += q[t] * q[t];
      if (t + 1 < m && degree[t + 1] === degree[t]) continue;
      const g = degree[t], e = y[rows[i]] - fit, out = e / (1 - h);
      seen[g] += (e * e) / N;
      if (h > 1 - 1e-9) alone[g] = 1;                     // the curve goes through this row whatever its value is: nothing to measure
      else { left[g] += (out * out) / N; if (Math.abs(out) > worst[g]) { worst[g] = Math.abs(out); miss[g] = out; who[g] = rows[i]; } }
    }
  }
  let end = Q + 1;
  for (let g = 0; g <= Q; g++) if (alone[g]) { end = g; break; }
  let best = 0;
  for (let g = 1; g < end; g++) if (left[g] < left[best] * (1 - 1e-9)) best = g;
  const limit = 4 * (left[0] || 1e-12);
  let shown = 0;
  while (shown < end && left[shown] <= limit) shown++;
  return { seen, left, best, who, worst, miss, end, rows: N, view: (at) => ({
    title: `Mean squared error for every degree${N < n ? `, on ${N} of the rows` : ''}`, x: Array.from({ length: Q + 1 }, (_, g) => g), at: Math.min(at, Q),
    lines: [{ label: 'on the rows of the fit', y: Array.from(seen), tone: 'a' }, { label: 'on a row that was left out', y: Array.from(left.subarray(0, shown)), tone: 'b' }],
  }) };
}

function painter({ X, y, n, d, columns, target, show }, shape, low, high) {
  const i = show[0], { m } = shape.terms, rows = someRows(n, 1200), x = Float64Array.from(rows, (r) => X[r * d + i]), real = Float64Array.from(rows, (r) => y[r]);
  const box = fitTo({ x, y: real }, { air: 0.03 }), tall = box.y1 - box.y0, base = new Float64Array(d), few = rows.length <= 130 && d === 1, labels = Array.from({ length: m }, (_, t) => nameOf(shape, t, columns));
  for (let r = 0; r < n; r++) for (let j = 0; j < d; j++) base[j] += X[r * d + j] / n;
  const K = 161, G = new Float64Array(K * d);
  for (let k = 0; k < K; k++) { G.set(base, k * d); G[k * d + i] = box.x0 + (k / (K - 1)) * (box.x1 - box.x0); }
  const inside = (v) => Math.min(box.y1 + 3 * tall, Math.max(box.y0 - 3 * tall, v));
  const shown = (r) => { for (let k = 0; k < rows.length; k++) if (rows[k] >= r) return k; return rows.length - 1; };
  return {
    labels, box, shown,
    plane(w, whole = false) {
      const state = { ...shape, w }, v = predict(state, G, K), view = { lines: [{ points: Array.from(v, (a, k) => [G[k * d + i], inside(a)]), tone: 'main', label: d > 1 ? 'the model, other columns at their mean' : 'the model' }] };
      if (few) { const at = predict(state, X, n); view.links = Array.from(at, (a, r) => [x[r], real[r], x[r], inside(a), 'bad']); }
      return whole ? { points: { x, y: real }, axes: { x: columns[i], y: target }, ...view } : view;
    },
    weights(w) {
      const list = Array.from({ length: m }, (_, t) => t);
      if (m > 16) { list.sort((a, b) => Math.abs(w[b]) - Math.abs(w[a]) || a - b); list.length = 16; list.sort((a, b) => a - b); }
      return { title: m > 16 ? 'The 16 greatest weights' : 'Weight of each term', items: list.map((t) => ({ label: labels[t], value: w[t], tone: w[t] < 0 ? 'b' : 'a' })) };
    },
    /** The polynomials themselves over the shown column. */
    terms() {
      const one = ready({ basis: shape.basis, d: 1, q: shape.q, mid: shape.mid.slice(i, i + 1), half: shape.half.slice(i, i + 1) }), N = 121, xs = Float64Array.from({ length: N }, (_, k) => low[i] + (k / (N - 1)) * ((high[i] - low[i]) || 1)), P = expand(one, xs, N), w = shape.q + 1;
      const most = Array.from({ length: w }, (_, t) => { let a = 0; for (let k = 0; k < N; k++) a = Math.max(a, Math.abs(P[k * w + t])); return a || 1; });
      return { title: shape.basis === 'raw' ? 'The terms, each divided by its greatest value' : 'The terms', x: Array.from(xs), lines: Array.from({ length: Math.min(8, shape.q) }, (_, k) => ({ label: nameOf(one, k + 1, [columns[i]]), y: Array.from({ length: N }, (_, r) => P[r * w + k + 1] / (shape.basis === 'raw' ? most[k + 1] : 1)), tone: 'abcdefgh'[k] })) };
    },
  };
}
// how much the columns of the table point the same way, from the squared table: Gₐᵦ / √(Gₐₐ Gᵦᵦ)
function alike(G, m, labels) {
  const k = Math.min(m, 13), v = new Float64Array(k * k);
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const size = Math.sqrt(G[a * m + a]) * Math.sqrt(G[b * m + b]); v[a * k + b] = size > 0 ? Math.min(1, Math.max(-1, G[a * m + b] / size)) : 0; }
  return { title: 'How alike the terms are, 1 is the same direction', rows: k, cols: k, values: v, tone: 'two-sided', rowNames: labels.slice(0, k), colNames: labels.slice(0, k), numbers: k <= 7 };
}
// the two terms that point most nearly the same way, the constant one left out where there are others
function closest({ rows: k, values }) {
  let a = 0, b = 1, most = 0;
  for (let i = k > 2 ? 1 : 0; i < k; i++) for (let j = i + 1; j < k; j++) if (Math.abs(values[i * k + j]) > Math.abs(most)) { most = values[i * k + j]; a = i; b = j; }
  return [a, b, most];
}
// the m × m part of a triangle that has y in its last column
const squareOf = (T, m) => { const R = new Float64Array(m * m); for (let i = 0; i < m; i++) for (let j = i; j < m; j++) R[i * m + j] = T[i * (m + 1) + j]; return R; };
function conditions({ X, y, n, d, low, high }, shape, own) {
  const rows = someRows(n, Math.min(5000, Math.max(200, Math.floor(1e8 / shape.terms.m ** 2)))), items = [];
  for (const [id, label] of BASES) {
    if (id !== shape.basis && shape.terms.m > 120) continue;
    const s = id === shape.basis ? shape : shapeOf({ basis: id, d, degree: shape.q, n, low, high });
    if (s.q !== shape.q) continue;
    const k = id === shape.basis ? own : conditionOf(triangleOf(s, X, y, n, rows, 0).triangle(), s.terms.m);
    items.push({ label, value: Math.log10(k), tone: id === shape.basis ? 'main' : 'quiet' });
  }
  return { title: 'Condition number of each kind of terms, in powers of 10', items, limit: 16 };
}

const cutWords = (shape, asked, d, n) => (shape.cut === 'size' ? `The values are too great for powers up to ${asked}. The degree is ${shape.q}.` : `Degree ${asked} of ${d} columns has ${countOf(d, asked) > 1e9 ? 'billions of' : countOf(d, asked).toLocaleString('en-US')} terms, ${countOf(d, asked) > MOST ? `${MOST} are the most here` : `too many for ${n} rows`}. The degree is ${shape.q}.`);

function* train(input) {
  const { X, y, n, d, columns, params, way, show, look } = input, ridge = params.hold ? params.ridge : 0, { low, high } = rangeOf(X, n, d);
  const shape = shapeOf({ basis: params.basis, d, degree: params.degree, n, low, high }), { m, degree: degreeOf } = shape.terms, tol = tolFor(n, m), pack = (w) => ({ ...shape, w: Float64Array.from(w) });
  const walk = way === 'descent', Q = shape.q, size = look && !walk ? Math.ceil(n / Math.min(way === 'qr' ? 8 : 16, n)) : Math.max(1, Math.min(4096, n, Math.floor(400000 / m)));
  const parts = Math.ceil(n / size), back = look && way === 'normal' && m <= 40 ? m - 1 : 0, of = walk ? params.rounds + 3 : 1 + parts + (way === 'qr' ? Q : back + 1) + 2;
  let middle = 0, first = 0, over = false, step = 0;
  for (let i = 0; i < n; i++) middle += y[i] / n;
  for (let i = 0; i < n; i++) first += (walk ? y[i] * y[i] : (y[i] - middle) ** 2) / n;
  const begin = new Float64Array(m), word = ridge > 0 ? 'loss' : 'mean squared error', plainly = ridge > 0 ? 'loss' : 'error';         // with the ridge part J is more than the error
  if (!walk) begin[0] = middle;

  // rows come in parts. QR keeps a triangle of them, the other two ways the sums G = ΦᵀΦ/n and g = Φᵀy/n
  const q = way === 'qr' ? gather(m) : null, G = q ? null : new Float64Array(m * m), g = q ? null : new Float64Array(m), P = new Float64Array(size * m), t = new Float64Array(size);
  let squares = 0;
  const add = (at) => {
    const now = Math.min(size, n - at);
    expand(shape, X, now, at, P);
    for (let i = 0; i < now; i++) { t[i] = y[at + i]; squares += (t[i] * t[i]) / n; }
    if (q) q.add(P, t, now);
    else {
      const part = gram(P, now, m);
      for (let k = 0; k < part.length; k++) G[k] += part[k] / n;
      for (let i = 0; i < now; i++) for (let a = 0, o = i * m; a < m; a++) g[a] += (P[o + a] * t[i]) / n;
    }
    return at + now;
  };
  if (!look) {
    over = yield { phase: 'start', step, of, values: { loss: first } };
    for (let at = 0; at < n && !over; at += size) { add(at); if (!walk) step++; over = yield { phase: walk ? 'start' : 'rows', step, of, values: { loss: first } }; }
    if (over) return pack(begin);
  } else if (walk) for (let at = 0; at < n; at += size) add(at);
  const close = () => { if (q) penalise(q, m, ridge * n); else for (let a = 1; a < m; a++) G[a * m + a] += ridge; };
  if (!look || walk) close();

  let paint, profile, scene;
  if (look) {
    /* start: no term but the constant one */
    const world = { ...input, low, high }, rows = someRows(n, Math.min(5000, Math.max(200, Math.floor(1e8 / (m * m))))), table = triangleOf(shape, X, y, n, rows, 0).triangle(), kappa = conditionOf(table, m);
    paint = painter(input, shape, low, high); profile = profileOf(world, shape, ridge);
    const views = { plane: paint.plane(begin, true), series: profile.view(Q), 'bars:weights': paint.weights(begin), 'bars:condition': conditions(world, shape, kappa), 'series:terms': paint.terms(), matrix: alike(walk ? G : new Float64Array(m * m), m, paint.labels) };
    if (walk) { scene = landscape(G, g, squares, m, begin, { labels: paint.labels, params }); scene.add(begin); Object.assign(views, { surface: scene.surface(true), flow: scene.flow(true) }); }
    over = yield { phase: 'start', step, of, eq: 'objective', put: { J: say(first), n }, values: { loss: first }, views, say: walk ? `All weights start at 0. The ${word} is ${say(first)}.` : `Degree 0 is a flat line at the mean of ${short(input.target)}, ${say(middle)}. Its mean squared error is ${say(first)}.` };
    if (!over) over = yield { phase: 'terms', step: ++step, of, eq: 'condition', put: { '\\kappa': say(kappa), m }, values: { loss: first }, say: shape.cut ? cutWords(shape, params.degree, d, n) : `${d === 1 ? `The column ${short(columns[0])} becomes` : `The ${d} columns become`} ${m} terms. Their condition number is ${say(kappa)}.` };
    if (walk && !over) over = yield { phase: 'rows', step, of, eq: 'normal', put: { n, m }, values: { loss: first }, say: `All ${n} rows are added up in a table of ${m} × ${m} sums. Every slope on the way is read off from it, so a round costs the same for any number of rows.` };
    if (!walk) for (let at = 0; at < n && !over;) {
      const from = at;
      at = add(at);
      const view = alike(q ? gram(squareOf(q.triangle(), m), m, m) : G, m, paint.labels), [a, b, same] = closest(view);
      over = yield {
        phase: 'rows', step: ++step, of, eq: q ? 'qr' : 'normal', put: { n: at, m }, values: { loss: first }, views: { matrix: view },
        say: `${from + 1 === at ? `Row ${at} is` : `Rows ${from + 1} to ${at} are`} ${q ? 'in the triangle' : 'in the sums'}. Most alike so far: ${cutTo(paint.labels[a], 46)} and ${cutTo(paint.labels[b], 46)}, ${say(same, 3)}.`,
      };
    }
    if (!walk) close();
    if (over) return pack(begin);
  }

  let w = begin, least = 0;                              // least: the smallest error there is at this degree
  if (way === 'qr') {
    /* one triangle for all rows, and in it the answers of all lower degrees */
    const answer = q.solve({ tol }), T = look ? q.triangle() : null;
    if (!look) { yield { phase: 'done', step: of, of, values: { loss: answer.rss / n } }; return pack(answer.x); }
    for (let k = 1; k <= Q && !over; k++) {
      let terms = m;
      while (terms > 1 && degreeOf[terms - 1] > k) terms--;
      w = k === Q ? answer.x : leading(T, m, terms, tol);
      const loss = errorOf(pack(w), X, y, n) + ridge * sizeOf(w);
      over = yield {
        phase: 'grow', step: ++step, of, eq: 'triangle', put: { k, w: say(w[terms - 1]) }, values: { loss },
        say: `Degree ${k} has ${terms} terms. The ${word} is ${say(loss)}${k < profile.end ? `, and ${say(profile.left[k])} on rows that were left out.` : '. There are too few rows to leave one out.'}`,
        views: { plane: paint.plane(w), series: { at: k }, 'bars:weights': paint.weights(w) },
      };
    }
    if (over) w = answer.x;
  } else if (way === 'normal') {
    const L = cholesky(G, m);
    w = L ? backward(L, forward(L, g, m), m) : solveSpd(G, g, m);
    if (!look) { yield { phase: 'done', step: of, of, values: { loss: Math.max(0, squares + dot(w, matG(G, w, m)) - 2 * dot(w, g)) } }; return pack(w); }
    for (let k = m - 1; L && k >= 1 && back && !over; k--) {
      const part = w.slice().fill(0, 0, k);
      over = yield { phase: 'solve', step: ++step, of, eq: 'back', put: { k: k + 1, w_k: say(w[k]) }, values: { loss: first }, views: { 'bars:weights': paint.weights(part), matrix: { lit: k < 13 ? [[k, k]] : null } }, say: `${k === m - 1 ? 'The last row has one unknown' : `Row ${k + 1} has one unknown left`}: the weight of ${paint.labels[k]} is ${say(w[k])}.` };
    }
    const loss = errorOf(pack(w), X, y, n) + ridge * sizeOf(w), exact = triangleOf(shape, X, y, n, null, ridge).solve({ tol }).x, a = predict(pack(w), X, n), b = predict(pack(exact), X, n);
    let gap = 0;
    for (let i = 0; i < n; i++) gap = Math.max(gap, Math.abs(a[i] - b[i]));
    least = errorOf(pack(exact), X, y, n) + ridge * sizeOf(exact); step = parts + back + 1;
    if (!over) over = yield { phase: 'solve', step: ++step, of, eq: 'objective', put: { J: say(loss) }, values: { loss }, say: L ? `All weights are known. The curve is at most ${say(gap, 2)} away from the one QR finds.` : `Rounding has spoiled the table. What is left of it gives a curve that is up to ${say(gap, 2)} away from the one QR finds.`, views: { plane: paint.plane(w), 'bars:weights': paint.weights(w), matrix: { lit: null } } };
  } else {
    const top = 2 * greatestEigen(G, m), keep = look ? thin(params.rounds, 110) : () => true;
    let loss = first, kept = begin;
    for (const now of downhill(G, g, squares, begin, { first, top, ...params })) {
      const { round, slopes: r, slope, lost, end } = now;
      if (now.before) {
        if (look && round <= 3) over = yield { phase: 'slope', step, of, eq: 'slope', put: { '\\partial J / \\partial w_t': say(r[1]) }, values: { loss }, say: `The ${plainly} changes by ${say(r[1])} per unit of the weight of ${paint.labels[1]}${m > 2 ? `, and by ${say(r[m - 1])} for ${paint.labels[m - 1]}` : ''}.` };
        if (over) break;
        continue;
      }
      ({ loss, kept } = now); step = round + 1;
      const values = { loss, slope: lost ? 0 : slope };
      if (look && !lost) scene.add(now.w);
      if (!look) { if (end || round % 64 === 0) over = yield { phase: 'step', step, of, values }; } else if (round <= 3 || keep(round) || end) {
        over = yield {
          phase: 'step', step, of, eq: 'step', put: { '\\rho': params.rate, L: say(top) }, values,
          say: lost ? `The steps are too long: the ${plainly} grows instead of falling. The best weights so far are kept.` : `Round ${round}: the ${plainly} is ${say(loss)}. The smallest possible one is ${say(scene.low)}.`,
          views: lost ? { plane: paint.plane(kept), 'bars:weights': paint.weights(kept) } : { plane: paint.plane(now.w), 'bars:weights': paint.weights(now.w), surface: scene.surface(false), flow: scene.flow(false) },
        };
      }
      if (over) break;
    }
    w = kept; least = scene?.low ?? 0;
    if (!look) { yield { phase: 'done', step: step + 1, of, values: { loss } }; return pack(w); }
  }

  /* the error on rows that were not seen, and the end */
  const state = pack(w), loss = errorOf(state, X, y, n) + ridge * sizeOf(w), g1 = Math.min(Q, profile.end - 1), row = profile.who[g1], { best } = profile, behind = way !== 'qr' && loss > 1.01 * least + 1e-12 * (first + squares);
  if (over) return state;
  over = yield {
    phase: 'errors', step: ++step, of, eq: 'left', put: { i: row + 1, 'e_{(i)}': say(profile.miss[g1]) }, values: { loss }, views: { series: profile.view(Q), plane: { ...paint.plane(w), lit: [paint.shown(row)] } },
    say: profile.end <= Q ? `With ${n} rows and ${m} terms the curve can go through points. No row can be left out to test it.` : `Without the row at ${short(columns[show[0]])} = ${say(X[row * d + show[0]])} the best curve of degree ${Q} misses it by ${say(profile.worst[Q])}, the most of all rows.`,
  };
  if (over) return state;
  yield {
    phase: 'done', step: ++step, of, eq: 'objective', put: { J: say(loss) }, values: { loss }, views: { plane: { ...paint.plane(w), lit: null }, 'bars:weights': paint.weights(w) },
    say: behind ? `The ${plainly} is ${say(loss)}, and the best curve of degree ${Q} has ${say(least)}. Take ${walk ? 'more rounds' : 'QR'}, or terms with a smaller condition number.`
      : profile.end <= Q ? `The ${plainly} on the rows of the fit is ${say(loss)}. Take a lower degree or more rows.` : `Each row left out once, the error is ${say(profile.left[Q])} at degree ${Q}. ${best === Q ? 'No other degree does better.' : `Degree ${best} is the best with ${say(profile.left[best])}.`}`,
  };
  return state;
}
/**
 * Gradient descent on J(w) = ȳ² − 2g·w + w·Gw, whose slope is 2(Gw − g), with the ridge part inside G. Two entries for every round: { before: true, slopes } when
 * the slopes are known, and { round, w, loss, slope, lost, kept, end } after the step. kept: the best weights so far.
 */
function* downhill(G, g, squares, begin, { rate, rounds, first, top }) {
  const m = g.length, slopes = new Float64Array(m), kept = Float64Array.from(begin), w = Float64Array.from(begin);
  let loss = first, best = first;
  for (let round = 1; round <= rounds; round++) {
    matG(G, w, m, slopes);
    for (let k = 0; k < m; k++) slopes[k] = 2 * (slopes[k] - g[k]);
    const slope = Math.sqrt(dot(slopes, slopes));
    yield { before: true, round, slopes };
    axpy(-rate / top, slopes, w);
    matG(G, w, m, slopes);
    let j = squares;
    for (let k = 0; k < m; k++) j += w[k] * (slopes[k] - 2 * g[k]);
    const lost = !(j < 1e6 * (first + 1e-300)), end = lost || slope <= 1e-13 * Math.sqrt(top * (squares + 1e-300)) || round === rounds;
    if (lost) loss = best;
    else { loss = Math.max(0, j); if (j <= best) { best = loss; kept.set(w); } }
    yield { round, w, loss, slope, lost, kept, end };
    if (end) return;
  }
}
const sizeOf = (w) => { let s = 0; for (let t = 1; t < w.length; t++) s += w[t] * w[t]; return s; };
const matG = (G, w, m, out = new Float64Array(m)) => { for (let a = 0, p = 0; a < m; a++) { let s = 0; for (let b = 0; b < m; b++, p++) s += G[p] * w[b]; out[a] = s; } return out; };
function errorOf(state, X, y, n) { const p = predict(state, X, n); let s = 0; for (let i = 0; i < n; i++) s += ((p[i] - y[i]) ** 2) / n; return s; }
/** The greatest eigenvalue: exact for small tables, a bound that is never below it for large ones. */
function greatestEigen(G, m) {
  if (m <= 200) return eigSym(G, m).values[0];
  const v = new Float64Array(m).fill(1 / Math.sqrt(m)), u = new Float64Array(m);
  let size = 0;
  for (let k = 0; k < 200; k++) { matG(G, v, m, u); size = Math.sqrt(dot(u, u)); if (!(size > 0)) break; for (let t = 0; t < m; t++) v[t] = u[t] / size; }
  return size * 1.01 || 1;
}

/**
 * The error over two weights with the others at their best, the path of the steps, and the flow dw/dt = −∇J, which is known exactly:
 * w(t) = w* + V·exp(−Λt)·Vᵀ(w₀ − w*), with the eigenvalues Λ of the second derivatives H = 2(ΦᵀΦ/n + λI).
 */
function landscape(G, g, squares, m, start, { labels, params }) {
  const H = Float64Array.from(G, (v) => 2 * v), { values, vectors } = eigSym(H, m), goal = new Float64Array(m), a = 1, b = m > 2 ? 2 : 0;
  for (let k = 0; k < m; k++) if (values[k] > 1e-13 * values[0]) { const v = vectors.subarray(k * m, k * m + m); axpy((2 * dot(v, g)) / values[k], v, goal); }
  const low = Math.max(0, squares + dot(goal, matG(G, goal, m)) - 2 * dot(goal, g));
  const parts = Float64Array.from(values, (_, k) => { let s = 0; for (let j = 0; j < m; j++) s += vectors[k * m + j] * (start[j] - goal[j]); return s; });
  const T = (params.rate / values[0]) * params.rounds, curve = [];
  for (let s = 0; s <= 120; s++) { const t = T * (s / 120) ** 4, z = Float64Array.from(goal); for (let k = 0; k < m; k++) axpy(parts[k] * Math.exp(-Math.max(0, values[k]) * t), vectors.subarray(k * m, k * m + m), z); curve.push([z[a], z[b]]); }
  const box = fitTo([curve, [[goal[a], goal[b]], [1.3 * goal[a] - 0.3 * start[a], 1.3 * goal[b] - 0.3 * start[b]]]], { air: 0.2 }), x = [box.x0, box.x1], yy = [box.y0, box.y1], axes = { x: `weight of ${labels[a]}`, y: `weight of ${labels[b]}` };
  const aa = H[a * m + a], ab = H[a * m + b], bb = H[b * m + b], path = [], inside = (v, [l, h]) => Math.min(h, Math.max(l, v));
  const height = (u, v) => { const p = u - goal[a], r = v - goal[b]; return low + 0.5 * (aa * p * p + 2 * ab * p * r + bb * r * r); };
  return {
    low, add(w) { path.push([inside(w[a], x), inside(w[b], yy)]); },
    surface: (whole) => ({ ...(whole ? { title: 'The error over two weights', ...surfaceOf(height, { x, y: yy }), axes, others: [{ label: 'gradient flow', path: curve }] } : {}), at: path[path.length - 1], path: some(path) }),
    flow: (whole) => ({ ...(whole ? { title: 'The flow downhill', x, y: yy, axes, arrows: flowOf((u, v) => { const p = u - goal[a], r = v - goal[b]; return [-(aa * p + ab * r), -(ab * p + bb * r)]; }, { x, y: yy }) } : {}), at: path[path.length - 1], paths: [{ points: curve, tone: 'quiet', label: 'gradient flow', dash: true }, { points: some(path), tone: 'main', label: 'the steps' }] }),
  };
}
// a long path with at most 200 corners
const some = (path) => (path.length <= 200 ? path.slice() : thin(path, 200));

/* ── The same answer out of pieces of a large file ── */
// Between two pieces there is only the triangle, or the sums G, g and ȳ². Nothing else of the rows is kept.
const stream = {
  passes: [1, 1], exact: true,
  rows: ({ d, params }) => { const m = countOf(d, greatestDegree(d, params.degree, MOST)) + 1; return [1, Math.max(64, Math.min(65536, Math.floor(6e7 / (m * m + 60))))]; },
  begin({ d, params, way, stats, rows, columns, target, show }) {
    const shape = shapeOf({ basis: params.basis, d, degree: params.degree, n: rows, low: stats.min, high: stats.max }), { m } = shape.terms, q = way === 'qr';
    return { shape, way, params, ridge: params.hold ? params.ridge : 0, n: 0, squares: 0, sum: 0, loss: (stats.target?.scale ?? 1) ** 2, w: null, T: q ? new Float64Array((m + 1) ** 2) : null, G: q ? null : new Float64Array(m * m), g: q ? null : new Float64Array(m), look: { columns, target, show, low: stats.min, high: stats.max } };
  },
  first: ({ shape, way, loss }, { rows }) => ({ phase: 'start', values: { loss }, eq: 'objective', put: { J: say(loss), n: rows }, say: `About ${rows} rows come in pieces. Of all of them only ${way === 'qr' ? 'a triangle' : 'a table of sums'} with ${shape.terms.m} columns is kept.` }),
  piece(s, { X, y, n }, { look, last }) {
    const { shape, look: L } = s, { m } = shape.terms, size = Math.max(1, Math.min(4096, n || 1, Math.floor(400000 / m))), P = new Float64Array(size * m), t = new Float64Array(size), q = s.T ? gather(m, s.n ? { rows: s.n, triangle: s.T } : null) : null;
    let fresh = 0;
    for (let at = 0; at < n; at += size) {
      const now = Math.min(size, n - at);
      expand(shape, X, now, at, P);
      for (let i = 0; i < now; i++) {
        t[i] = y[at + i]; s.squares += t[i] * t[i]; s.sum += t[i];
        if (s.w) { let e = -t[i]; for (let k = 0, o = i * m; k < m; k++) e += P[o + k] * s.w[k]; fresh += (e * e) / n; }
      }
      if (q) q.add(P, t, now);
      else {
        const part = gram(P, now, m);
        for (let k = 0; k < part.length; k++) s.G[k] += part[k];
        for (let i = 0; i < now; i++) for (let a = 0, o = i * m; a < m; a++) s.g[a] += P[o + a] * t[i];
      }
    }
    if (q) s.T = q.triangle();
    const before = s.w ? fresh : null;
    s.n += n;
    if (s.n && (last || m <= 60)) s.w = answerOf(s, !last);
    if (before !== null && n) s.loss = before; else if (s.w && n) s.loss = Math.max(0, lossFrom(s));       // the error on new rows, before they are taken in
    const frame = { phase: 'rows', values: { loss: s.loss } };
    if (!n && look) frame.say = 'All rows of this part are held back for the test, so there is nothing new to learn from.';
    if (!look || !n) return frame;
    const few = Math.min(n, 800);
    s.paint ??= painter({ X: X.slice(0, few * shape.d), y: y.slice(0, few), n: few, d: shape.d, columns: L.columns, target: L.target, show: L.show }, shape, L.low, L.high);
    return {
      ...frame, eq: q ? 'qr' : 'normal', put: { n: s.n, m }, views: s.w ? { plane: s.paint.plane(s.w, true), 'bars:weights': s.paint.weights(s.w) } : {},
      say: before === null ? `${n} rows went into the table of ${q ? m + 1 : m} × ${q ? m + 1 : m} numbers. Its size stays the same.` : `${n} new rows. On them the curve of all rows before has the mean squared error ${say(before)}.`,
    };
  },
  end: (s) => ({ ...s.shape, w: answerOf(s, false) }),
  keep: ({ shape, paint, look, ...rest }) => rest,
  back(kept, context) { const s = stream.begin(context); return { ...s, ...kept }; },
};
// the weights from what was kept of the rows. quick: on the way, where descent need not go to its end
function answerOf({ shape, way, params, ridge, n, squares, T, G, g }, quick) {
  const { m } = shape.terms;
  if (T) { const q = gather(m, { rows: n, triangle: T }); penalise(q, m, ridge * n); return q.solve({ tol: tolFor(n, m) }).x; }
  const A = Float64Array.from(G, (v) => v / n), b = Float64Array.from(g, (v) => v / n);
  for (let k = 1; k < m; k++) A[k * m + k] += ridge;
  if (way === 'normal') return solveSpd(A, b, m);
  let w = null;
  for (const r of downhill(A, b, squares / n, new Float64Array(m), { rate: params.rate, rounds: quick ? Math.min(params.rounds, 300) : params.rounds, first: squares / n, top: 2 * greatestEigen(A, m) })) if (r.kept) w = r.kept;
  return w;
}
function lossFrom({ shape, ridge, n, squares, T, G, g, w }) {
  const { m } = shape.terms, c = m + 1;
  if (!T) return (squares + dot(w, matG(G, w, m)) - 2 * dot(w, g)) / n + ridge * sizeOf(w);
  let s = T[m * c + m] ** 2;                             // |y − Φw|² = |Qᵀy − Rw|² + the last corner squared
  for (let i = 0; i < m; i++) { let e = T[i * c + m]; for (let j = i; j < m; j++) e -= T[i * c + j] * w[j]; s += e * e; }
  return s / n + ridge * sizeOf(w);
}

export default {
  slug: 'polynomial-regression',
  task: 'regression',
  needs: { y: 'number', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'degree', label: 'Degree', sign: 'q', kind: 'whole', min: 1, max: 30, step: 1, def: 3, say: '1 is a straight line. Each degree more lets the curve turn once more.' },
    { id: 'basis', label: 'Terms', kind: 'choice', choices: BASES, def: 'chebyshev', say: 'All four can draw the same curves. They differ in how many digits survive.' },
    { id: 'hold', label: 'Keep the weights small', kind: 'switch', def: false, say: 'Adds the ridge part: great weights cost something.' },
    { id: 'ridge', label: 'Ridge strength', sign: '\\lambda', kind: 'number', min: 1e-8, max: 10, step: 1e-8, log: true, def: 0.001, say: 'How much great weights cost. It counts only when the switch above is on.' },
    { id: 'rate', label: 'Step length', sign: '\\rho', kind: 'number', min: 0.05, max: 2.2, step: 0.05, def: 1, ways: ['descent'], say: 'In units of 1 divided by the greatest curvature. Above 2 the steps grow without end.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 10, max: 20000, step: 10, def: 300, log: true, ways: ['descent'], say: 'How many steps are made.' },
  ],
  ways: [
    { id: 'qr', label: 'Exact, by QR', say: 'The table of terms is turned into a triangle and solved.' },
    { id: 'normal', label: 'Normal equations', say: 'The table is squared first. That is quicker and loses digits.' },
    { id: 'descent', label: 'Gradient descent', say: 'All weights walk downhill together.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const q = greatestDegree(d, params.degree, room(d, n)), m = countOf(d, q) + 1, pictures = look ? 1.6e8 + (way === 'qr' ? 0 : 1.5 * n * m * m) + 6 * Math.min(n, 5000) * m * m + 200 * m * m * m * (m < 125 ? 1 : 0.2) + 300 * (n * (m + d * q) * 0.2 + 161 * (m + d * q) * 4) : 0;
    const table = n * (12 * d * q + 8 * m + 20), walk = params.rounds * (2 * m * m + 10 * m) + 12 * m * m * m + 100 * m * m;
    return {
      ops: table + pictures + 1e5 + (way === 'qr' ? 2.2 * n * m * m + 16 * m * m * m : n * m * m + 12 * m * m * m + (way === 'descent' ? walk : 0)),
      bytes: 2e6 + 8 * (900000 + 40 * m * m + 10 * n) + (look ? 1e7 + 80 * n + 3000 * 8 * m : 0),
    };
  },
  grads: ({ X, y, n, d, rng }) => {
    const shape = shapeOf({ basis: 'chebyshev', d, degree: 4, n, ...rangeOf(X, n, d) }), { m } = shape.terms, P = expand(shape, X, n);
    return [{ name: 'mean squared error with the ridge part', start: Float64Array.from({ length: m }, () => rng.normal()), f: (w, grad) => lossAt(P, y, n, m, 0.1, w, grad) }];
  },
  train,
  predict,
  stream,
  save: ({ basis, q, mid, half, w }) => ({ basis, degree: q, mid: Array.from(mid), half: Array.from(half), w: Array.from(w) }),
  load: ({ basis, degree, mid, half, w }) => ready({ basis, d: mid.length, q: degree, mid: Float64Array.from(mid), half: Float64Array.from(half), w: Float64Array.from(w) }),
};
