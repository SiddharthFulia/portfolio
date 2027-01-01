// Gaussian naive Bayes: one bell curve for each column and each class. A new row goes to the class under whose curves it fits best,
// weighted by how frequent the class is. Nothing is searched for: counts, means and spreads are the whole training.
import { spread, standardise } from '../../core/data.js';
import { columnsOf, fieldOf, fitTo, flowOf, readable, say, sayPair, someRows, thin } from '../../core/fit.js';

const LOG_TAU = Math.log(2 * Math.PI), TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
/** A value of a column with as many digits as the spread of the column makes sensible. */
const fine = (v, spread, more = 0) => { const d = Math.ceil(1 - Math.log10(spread || Math.abs(v) || 1)) + more; return d > 5 || Math.abs(v) >= 1e9 ? say(v, 2) : readable(Number(v.toFixed(Math.max(0, d)))); };
/** The number of a row as it stands in the whole set, for a reader. */
const numberOf = (data, r) => readable((data?.rows?.[r] ?? r) + 1);
const many = (v, one, more = `${one}s`) => `${readable(v)} ${v === 1 ? one : more}`;
const toneOf = (c) => TONES[c % 8], short = (t, most = 26) => (t.length > most ? `${t.slice(0, most - 1)}…` : t);

/* ── What is known after some rows: for each class the number of rows, and for each of its columns the mean and the sum of squared distances from it ── */
const empty = (k, d) => ({ k, d, count: new Float64Array(k), mean: new Float64Array(k * d), sum: new Float64Array(k * d) });
/** One more row. The mean moves by 1/m of the way to it (Welford). */
function addRow(t, X, at, c) {
  const { d, mean, sum } = t, m = ++t.count[c];
  for (let j = 0, q = c * d; j < d; j++, q++) { const gap = X[at + j] - mean[q]; mean[q] += gap / m; sum[q] += gap * (X[at + j] - mean[q]); }
}
/** Rows from … to in two passes: means first, then the squared distances from them. */
function twoPasses(t, X, y, from, to) {
  const { k, d, count, mean, sum } = t;
  for (let i = from, p = from * d; i < to; i++) { const q = y[i] * d; count[y[i]]++; for (let j = 0; j < d; j++, p++) mean[q + j] += X[p]; }
  for (let c = 0; c < k; c++) if (count[c]) for (let j = 0; j < d; j++) mean[c * d + j] /= count[c];
  for (let i = from, p = from * d; i < to; i++) { const q = y[i] * d; for (let j = 0; j < d; j++, p++) { const gap = X[p] - mean[q + j]; sum[q + j] += gap * gap; } }
}
/** Two parts become one, with no loss: a ← a and b. */
function merge(a, b) {
  const { k, d } = a;
  for (let c = 0; c < k; c++) {
    const m = a.count[c], n = b.count[c], all = m + n;
    if (!n) continue;
    for (let j = 0, q = c * d; j < d; j++, q++) { const gap = b.mean[q] - a.mean[q]; a.mean[q] += (gap * n) / all; a.sum[q] += b.sum[q] + (gap * gap * m * n) / all; }
    a.count[c] = all;
  }
}
/** Mean and spread of every column over all classes together. */
function together(t) {
  const { k, d, count, mean, sum } = t, all = new Float64Array(d), vari = new Float64Array(d);
  let n = 0;
  for (let c = 0; c < k; c++) n += count[c];
  for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) all[j] += (count[c] / n) * mean[c * d + j];
  for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) vari[j] += (sum[c * d + j] + count[c] * (mean[c * d + j] - all[j]) ** 2) / n;
  return { n, mean: all, vari };
}

/* ── The model: share of each class, mean and spread of each curve ── */
/** What is needed to answer fast: log P(c) − ½ Σ log(2πσ²) for each class, and 1/σ² for each curve. */
function ready({ k, d, prior, mean, vari, eps }) {
  const base = new Float64Array(k), inv = Float64Array.from(vari, (v) => 1 / v);
  for (let c = 0; c < k; c++) { let s = Math.log(prior[c]); for (let j = 0; j < d; j++) s -= 0.5 * (LOG_TAU + Math.log(vari[c * d + j])); base[c] = s; }
  return { k, d, prior, mean, vari, eps, base, inv };
}
function settle(t, { smooth, prior: how, shared }) {
  const { k, d, count, mean, sum } = t, all = together(t), there = count.reduce((a, c) => a + (c > 0), 0), top = all.vari.reduce((a, v) => Math.max(a, v), 0);
  const eps = smooth * (top > 0 ? top : 1), vari = new Float64Array(k * d);      // without any spread at all the safety is an absolute one
  const prior = Float64Array.from(count, (m) => (m > 0 ? (how === 'equal' ? 1 / there : m / all.n) : 0));
  for (let j = 0; j < d; j++) {
    let one = 0;
    if (shared) for (let c = 0; c < k; c++) one += sum[c * d + j] / all.n;
    for (let c = 0; c < k; c++) vari[c * d + j] = (shared ? one : count[c] ? sum[c * d + j] / count[c] : all.vari[j]) + eps;
  }
  return ready({ k, d, prior, mean: mean.slice(), vari, eps });
}
/** −1/n Σ log P(row, its class): what the counting makes as small as it can be. From the sums alone, without the rows. */
function lossOf(t, { prior, mean, vari }) {
  const { k, d, count } = t;
  let s = 0, n = 0;
  for (let c = 0; c < k; c++) {
    if (!count[c]) continue;
    let a = -Math.log(prior[c]);
    for (let j = 0, q = c * d; j < d; j++, q++) a += 0.5 * (LOG_TAU + Math.log(vari[q]) + (t.sum[q] / count[c] + (t.mean[q] - mean[q]) ** 2) / vari[q]);
    s += count[c] * a; n += count[c];
  }
  return s / n;
}
/** log P(c) + Σ log p(x_j | c) for each row and class, n × k. Classes without rows get −Infinity. */
function logJoint({ k, d, base, mean, inv }, X, n) {
  const out = new Float64Array(n * k);
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) {
    let s = 0;
    for (let j = 0, p = i * d, q = c * d; j < d; j++, p++, q++) { const gap = X[p] - mean[q]; s += gap * gap * inv[q]; }
    out[i * k + c] = base[c] - 0.5 * s;
  }
  return out;
}
const greatest = (L, at, k) => { let b = 0; for (let c = 1; c < k; c++) if (L[at + c] > L[at + b]) b = c; return b; };
/** Logarithms to shares that add up to 1, k at a time, in place. The greatest is taken off first, so nothing becomes 0/0. */
function shares(L, n, k) {
  for (let p = 0; p < n * k; p += k) {
    const top = L[p + greatest(L, p, k)];
    let s = 0;
    for (let c = 0; c < k; c++) { L[p + c] = Math.exp(L[p + c] - top); s += L[p + c]; }
    for (let c = 0; c < k; c++) L[p + c] /= s;
  }
  return L;
}
const predict = (state, X, n) => { const L = logJoint(state, X, n), { k } = state; return Float64Array.from({ length: n }, (_, i) => greatest(L, i * k, k)); };
const proba = (state, X, n) => shares(logJoint(state, X, n), n, state.k);

/* ── The pictures ── */
/** The curves of column j, each as high as its class is frequent. */
function curvesOf({ k, d, prior, mean, vari }, j, low, high, names, column) {
  const { x0, x1 } = fitTo([[low, 0], [high, 1]], { air: 0.12 }), x = Float64Array.from({ length: 90 }, (_, i) => x0 + ((x1 - x0) * i) / 89);
  const lines = Array.from({ length: Math.min(k, 8) }, (_, q) => ({ label: short(names[q]), tone: toneOf(q), y: Float64Array.from(x, (v) => { const g = v - mean[q * d + j], w = vari[q * d + j]; return prior[q] * Math.exp(-0.5 * (LOG_TAU + Math.log(w) + (g * g) / w)); }) }));
  return { x, title: `Curves of ${column}`, axes: { x: column, y: 'density × share' }, lines };
}
const piles = ({ k, count }, names) => ({ title: 'Rows of each class so far', items: Array.from({ length: Math.min(k, 40) }, (_, q) => ({ label: names[q], value: count[q], tone: toneOf(q) })) });
function painter({ X, y, n, d, columns, names, target, classes: k, show }, whole) {
  const [a, b] = show, rows = someRows(n, 1200), flat = d === 1, c = Uint8Array.from(rows, (r) => y[r]);
  const x = Float64Array.from(rows, (r) => X[r * d + a]), up = Float64Array.from(rows, (r, i) => (flat ? y[r] + ((i * 0.618) % 1) * 0.5 - 0.25 : X[r * d + b]));
  const box = fitTo({ x, y: up }), wide = whole.vari.map(Math.sqrt), few = Math.min(k, 8), test = someRows(n, 2000);
  const part = new Float64Array(test.length * d);
  test.forEach((r, i) => part.set(X.subarray(r * d, r * d + d), i * d));
  return {
    rows, wide, box: [box.x0, box.x1, box.y0, box.y1],
    points: { x, y: up, c }, axes: { x: columns[a], y: flat ? target : columns[b] },
    rings: (s, of = () => true) => Array.from({ length: few }, (_, q) => q).filter((q) => s.prior[q] > 0 && of(q)).map((q) => ({ x: s.mean[q * d + a], y: flat ? q : s.mean[q * d + b], rx: 2 * Math.sqrt(s.vari[q * d + a]), ry: flat ? 0.3 : 2 * Math.sqrt(s.vari[q * d + b]), angle: 0, tone: toneOf(q) })),
    field: (s) => fieldOf((Z, m) => predict(s, Z, m), box, 64, 48, { d, show, base: whole.mean, classes: true, proba: (Z, m) => proba(s, Z, m), k }),
    /** Where two of these curves cross, this column alone is undecided. */
    curves(s, j, at, last) {
      let low = Infinity, high = -Infinity;
      for (const r of rows) { const v = X[r * d + j]; if (v < low) low = v; if (v > high) high = v; }
      const { lines, ...rest } = curvesOf(s, j, low, high, names, columns[j]);
      return { ...(j === last ? {} : rest), lines, at };
    },
    bars: (v, title) => ({ title, items: Array.from({ length: Math.min(k, 40) }, (_, q) => ({ label: names[q], value: v[q], tone: toneOf(q) })), limit: 1 }),
    right(s) { const p = predict(s, part, test.length); let m = 0; for (let i = 0; i < test.length; i++) if (p[i] === y[test[i]]) m++; return m / test.length; },
  };
}

/* ── All rows at once ── */
function* atOnce(input) {
  const { X, y, n, d, classes: k, names, columns, params, look, show } = input, t = empty(k, d);
  twoPasses(t, X, y, 0, n);
  const whole = together(t), goal = settle(t, params), { count } = t, there = Array.from(count.keys()).filter((c) => count[c] > 0);
  // Before anything is counted all classes are equally frequent and share the curves of all rows together.
  const now = { k, d, prior: Float64Array.from(count, (m) => (m ? 1 / there.length : 0)), mean: new Float64Array(k * d), vari: new Float64Array(k * d), eps: goal.eps };
  for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) { now.mean[c * d + j] = whole.mean[j]; now.vari[c * d + j] = whole.vari[j] + goal.eps; }
  if (!look) {
    if (yield { phase: 'start', step: 0, of: 2, values: { loss: lossOf(t, now) } }) return goal;
    yield { phase: 'done', step: 2, of: 2, values: { loss: lossOf(t, goal) } };
    return goal;
  }
  const paint = painter(input, whole), asked = Math.min(d, 12), of = there.length * (1 + 2 * d) + 3 + asked, keep = thin(of - asked - 3, 200);
  let step = 0, last = show[0];
  const values = () => ({ loss: lossOf(t, now), accuracy: paint.right(ready(now)) });
  if (yield { phase: 'start', step, of, say: `${many(n, 'row')} in ${many(there.length, 'class', 'classes')}. Nothing is counted yet, so ${there.length > 1 ? 'all classes share the same curve' : 'the curves are those of all rows'} for each column.`, eq: 'objective', put: { J: say(lossOf(t, now)), n }, values: values(),
    views: { plane: { points: paint.points, axes: paint.axes, box: paint.box, rings: [{ ...paint.rings(now)[0], tone: 'quiet' }] }, series: paint.curves(now, last), bars: paint.bars(now.prior, 'Share of each class') } }) return goal;
  for (const c of there) {
    now.prior[c] = goal.prior[c]; step++;
    const frame = { phase: 'count', step, of, say: params.prior === 'equal' ? `${short(names[c])} has ${readable(count[c])} of ${readable(n)} rows. By your setting every class counts the same, ${say(goal.prior[c])}.` : `${short(names[c])} has ${readable(count[c])} of ${readable(n)} rows, so its share is ${say(goal.prior[c])}.`, eq: 'prior', put: { n_c: count[c], n, ...(params.prior === 'equal' ? {} : { '\\pi_c': say(goal.prior[c]) }) }, values: {}, views: { bars: paint.bars(now.prior, 'Share of each class'), series: paint.curves(now, last) } };
    if (c === there.at(-1)) frame.values = values();
    if (keep(step) && (yield frame)) return goal;
  }
  for (const [phase, from, to] of [['mean', t.mean, now.mean], ['spread', null, now.vari]]) {
    for (let j = 0; j < d; j++) for (const c of there) {
      const q = c * d + j, old = to[q];
      to[q] = from ? from[q] : t.sum[q] / count[c] + goal.eps;
      step++;
      if (!keep(step)) continue;
      const line = from ? `${short(names[c])}: the mean of ${short(columns[j])} is ${fine(to[q], paint.wide[j], 1)}. Over all classes it is ${fine(old, paint.wide[j], 1)}.` : `${short(names[c])}: ${short(columns[j])} lies ${fine(Math.sqrt(t.sum[q] / count[c]), paint.wide[j], 1)} from its mean, as a typical distance.`;
      const views = { series: paint.curves(now, j, null, last) };
      if (d <= 2 || show.includes(j)) views.plane = { rings: paint.rings(now) };
      last = j;
      if (yield { phase, step, of, say: line, eq: phase, put: from ? { n_c: count[c], '\\mu_{cj}': fine(to[q], paint.wide[j], 1) } : { n_c: count[c], '\\sigma_{cj}^2': say(t.sum[q] / count[c]) }, values: values(), views }) return goal;
    }
  }
  return yield* finish(input, t, goal, { paint, step, of, last, asked });
}

/* ── One row after the other ── */
function* rowByRow(input) {
  const number = (r) => numberOf(input.data, r);
  const { X, y, n, d, classes: k, names, columns, params, rng, look, show } = input, t = empty(k, d);
  if (!look) {
    if (yield { phase: 'start', step: 0, of: n, values: {} }) { addRow(t, X, 0, y[0]); return settle(t, params); }
    const size = Math.max(64, Math.floor(1e7 / d));
    for (let i = 0; i < n; i++) {
      addRow(t, X, i * d, y[i]);
      if ((i + 1) % size === 0 && i + 1 < n && (yield { phase: 'row', step: i + 1, of: n, values: { loss: lossOf(t, settle(t, params)) } })) return settle(t, params);
    }
    const state = settle(t, params);
    yield { phase: 'done', step: n, of: n, values: { loss: lossOf(t, state) } };
    return state;
  }
  const full = empty(k, d);                                  // all rows, only to measure the loss and for the place where the pictures end
  twoPasses(full, X, y, 0, n);
  const whole = together(full), paint = painter(input, whole), order = rng.order(n), asked = Math.min(d, 12), of = n + 3 + asked, keep = thin(n, 190), i = show[0], wide = paint.wide[i];
  const size = new Float32Array(paint.rows.length).fill(0.4), place = new Map(Array.from(paint.rows, (r, p) => [r, p]));
  const star = full.count.indexOf(Math.max(...full.count)), world = walk(full, star, i, names, columns), blank = { k, d, prior: new Float64Array(k).fill(1 / k), mean: Float64Array.from({ length: k * d }, (_, q) => whole.mean[q % d]), vari: Float64Array.from({ length: k * d }, (_, q) => whole.vari[q % d] + 1e-9) };
  const enough = () => full.count.every((m, c) => t.count[c] >= Math.min(m, 5)), shown = (s) => ({ ...s, prior: Float64Array.from(s.prior, (p, c) => (t.count[c] > 1 ? p : 0)) });
  const none = { ...blank, prior: new Float64Array(k) };
  if (yield { phase: 'start', step: 0, of, say: `${readable(n)} rows wait in random order. No class has a mean or a spread yet, and no row is kept after it was used.`, eq: 'running', put: { m: 0 }, values: {},
    views: { plane: { points: { ...paint.points, size: size.slice() }, axes: paint.axes, box: paint.box, rings: [] }, series: paint.curves(none, i), bars: paint.bars(none.prior, 'Share of each class so far'), flow: world.view(true) } }) { addRow(t, X, order[0] * d, y[order[0]]); return settle(t, params); }
  let state = null, one = 1, last = i;
  for (let m = 1; m <= n; m++) {
    const r = order[m - 1], c = y[r], q = c * d + i, before = t.mean[q];
    addRow(t, X, r * d, c);
    if (place.has(r)) size[place.get(r)] = 1;
    if (c === star) world.add(t.mean[q], t.sum[q] / t.count[c]);
    if (!keep(m)) continue;
    state = settle(t, params);
    const values = enough() ? { loss: lossOf(full, state), accuracy: paint.right(state) } : {}, x = X[r * d + i], seen = shown(state);
    const line = t.count[c] === 1 ? `Row ${number(r)} is the first of ${short(names[c])}: its ${short(columns[i])}, ${fine(x, wide)}, is the mean for now.` : `Row ${number(r)}, ${short(names[c])}: ${short(columns[i])} is ${fine(x, wide)}. The mean ${sayPair(before, t.mean[q], { verb: 'moves', show: (v, k) => fine(v, wide, k - 2) })}.`;
    const frame = { phase: 'row', step: m, of, say: line, eq: 'running', put: { m: t.count[c], x_m: fine(x, wide), '\\mu^{(m)}': fine(t.mean[q], wide, 1) }, values,
      views: { plane: { points: { size: size.slice() }, rings: paint.rings(seen), lit: place.has(r) ? [place.get(r)] : null }, series: paint.curves(seen, i, x, last), bars: paint.bars(state.prior, `Share of each class after ${many(m, 'row')}`), flow: world.view() } };
    one = m; last = i;
    if (yield frame) return state;
  }
  state = settle(t, params);
  return yield* finish(input, t, state, { paint, step: one, of, last, asked, clear: true });
}
/** The running mean and spread of one curve as a walk, with the differential equation it follows on average. */
function walk(full, c, j, names, columns) {
  const q = c * full.d + j, goal = full.mean[q], wide = full.sum[q] / full.count[c], rest = Math.log(Math.max(2, full.count[c])), path = [], curve = [];
  const box = { x: [goal - 2.6 * Math.sqrt(wide || 1), goal + 2.6 * Math.sqrt(wide || 1)], y: [0, 2.4 * (wide || 1)] }, inside = (v, [l, h]) => Math.min(h, Math.max(l, v));
  const axes = { x: `mean of ${columns[j]}, ${short(names[c])}`, y: 'squared spread' };
  return {
    add(m, v) {
      if (!path.length) for (let i = 0; i <= 60; i++) { const s = (rest * i) / 60, gap = (m - goal) * Math.exp(-s); curve.push([inside(goal + gap, box.x), inside(wide - gap * gap + ((m - goal) ** 2 - wide) * Math.exp(-s), box.y)]); }
      path.push([inside(m, box.x), inside(v, box.y)]);
    },
    view: (first) => ({ ...(first ? { title: 'Running mean and spread', ...box, axes, arrows: flowOf((u, v) => [goal - u, wide + (goal - u) ** 2 - v], box) } : {}), at: path.at(-1) ?? [goal, 0],
      paths: path.length ? [{ points: curve, tone: 'quiet', label: 'on average', dash: true }, { points: thin(path, 150), tone: toneOf(c), label: 'these rows' }] : [] }),
  };
}

/* ── The same end for both ways: make it safe, draw the border, ask it one row ── */
function* finish({ X, y, n, d, classes: k, names, columns, params, show, data }, t, goal, { paint, step, of, last, asked, clear }) {
  const values = { loss: lossOf(t, goal), accuracy: paint.right(goal) }, rings = paint.rings(goal);
  if (yield { phase: 'smooth', step: ++step, of, say: `${params.shared ? 'All classes get the same spread, the mean of theirs. ' : ''}${say(goal.eps, 2)} is added to each squared spread, so none of them is 0.`, eq: 'safety', put: { '\\varepsilon': say(goal.eps, 2) }, values, views: { plane: { rings, lit: null, ...(clear ? { points: { size: null } } : {}) }, series: paint.curves(goal, show[0], null, last), ...(clear ? { bars: paint.bars(goal.prior, 'Share of each class') } : {}) } }) return goal;
  last = show[0];
  if (yield { phase: 'border', step: ++step, of, say: `Every place goes to the class with the greatest product. Of the training rows ${say(100 * values.accuracy)} % lie on their own side.`, eq: 'rule', values, views: { plane: { field: paint.field(goal), rings } } }) return goal;
  // The row it is least sure about, one column after the other. With many columns: the ones that say most first, then all others together.
  const P = new Float64Array(paint.rows.length * k);
  let ask = 0, least = Infinity;
  paint.rows.forEach((r, i) => { const p = proba(goal, X.subarray(r * d, r * d + d), 1); P.set(p, i * k); const top = Math.max(...p); if (top < least) { least = top; ask = i; } });
  const r = paint.rows[ask], row = numberOf(data, r), x = X.subarray(r * d, r * d + d), L = Float64Array.from(goal.prior, Math.log), gain = (c, j) => { const q = c * d + j, gap = x[j] - goal.mean[q]; return -0.5 * (LOG_TAU + Math.log(goal.vari[q]) + gap * gap * goal.inv[q]); };
  const says = (j) => { let low = Infinity, high = -Infinity; for (let c = 0; c < k; c++) if (goal.prior[c] > 0) { const g = gain(c, j); low = Math.min(low, g); high = Math.max(high, g); } return high - low; };
  const list = Array.from({ length: d }, (_, j) => j);
  if (d > asked) { const w = list.map(says); list.sort((a, b) => w[b] - w[a] || a - b); }
  for (let i = 0; i < asked; i++) {
    const rest = d > asked && i === asked - 1, those = rest ? list.slice(i) : [list[i]], j = list[i];
    for (const q of those) for (let c = 0; c < k; c++) if (goal.prior[c] > 0) L[c] += gain(c, q);
    const p = shares(L.slice(), 1, k), best = greatest(p, 0, k);
    const line = rest ? `${those.length === 1 ? 'The last column' : `The other ${readable(those.length)} columns together`}: now ${short(names[best])} has ${say(p[best])}.` : `Row ${row}: ${short(columns[j])} is ${fine(x[j], paint.wide[j])}. Multiplied in, ${short(names[best])} is ahead with ${say(p[best])}.`;
    if (yield { phase: 'ask', step: ++step, of, say: line, eq: 'bayes', put: { ...(rest ? {} : { x_j: fine(x[j], paint.wide[j]) }), ...(i === asked - 1 ? { 'P(c \\mid x)': say(p[best]) } : {}) }, values, views: { plane: { lit: [ask] }, series: paint.curves(goal, j, x[j], last), bars: paint.bars(p, `Row ${row}: chance of each class`) } }) return goal;
    last = j;
  }
  const sure = greatest(goal.prior.map((_, c) => P[ask * k + c]), 0, k);
  yield { phase: 'done', step: of, of, say: `Row ${row} was the hardest: ${short(names[sure])} with ${say(least)}, in truth ${short(names[y[r]])}. ${say(100 * values.accuracy)} % of the training rows are right.`, eq: 'objective', put: { J: say(values.loss) }, values, views: { plane: { lit: null } } };
  return goal;
}

/* ── The same numbers out of pieces of a large file ── */
const stream = {
  passes: [1, 1], exact: true,
  begin: ({ d, classes, params, way, look, names, columns, show, stats }) => ({ ...empty(classes, d), params, phase: way === 'rows' ? 'row' : 'mean', eye: look ? { names, columns, show, stats } : null }),
  first: (t, { look, rows }) => (look ? { phase: 'start', values: {}, say: `${readable(rows)} rows come in pieces. Of each class only the number of rows, the means and the spreads are kept.`, eq: 'merge', put: { n_a: 0 }, views: { bars: piles(t, t.eye.names) } } : { phase: 'start', values: {} }),
  piece(t, { X, y, n }, { look }) {
    const part = empty(t.k, t.d);
    twoPasses(part, X, y, 0, n);
    merge(t, part);
    const seen = t.count.reduce((a, b) => a + b, 0), state = settle(t, t.params), frame = { phase: t.phase, values: { loss: lossOf(t, state) } };
    if (!look) return frame;
    const { names, columns, show, stats } = t.eye, j = show[0], views = { bars: piles(t, names) };
    if (stats) views.series = curvesOf(state, j, stats.min[j], stats.max[j], names, columns[j]);
    return { ...frame, views, say: `${many(n, 'row')} ${n === 1 ? 'is' : 'are'} merged into the means and spreads. Now they stand for ${readable(seen)} rows.`, eq: 'merge', put: { n_a: seen - n, n_b: n } };
  },
  end: (t) => settle(t, t.params),
  keep: ({ k, d, count, mean, sum, params }) => ({ k, d, count: Array.from(count), mean: Array.from(mean), sum: Array.from(sum), params }),
  back: ({ count, mean, sum }, c) => ({ ...stream.begin(c), count: Float64Array.from(count), mean: Float64Array.from(mean), sum: Float64Array.from(sum) }),
};

export default {
  slug: 'gaussian-naive-bayes',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'smooth', label: 'Safety for the spread', sign: '\\varepsilon_0', kind: 'number', min: 1e-12, max: 10, step: 1e-12, def: 1e-9, log: true, say: 'This part of the greatest spread of a column is added to all of them. Large values make the curves wide and alike.' },
    { id: 'prior', label: 'Share of each class', sign: 'P(c)', kind: 'choice', choices: [['counted', 'As counted'], ['equal', 'All the same']], def: 'counted', say: 'All the same: when the classes will be equally frequent later, but are not in these data.' },
    { id: 'shared', label: 'One spread for all classes', kind: 'switch', def: false, say: 'The borders become straight, as in logistic regression.' },
  ],
  ways: [
    { id: 'all', label: 'All rows at once', say: 'Two passes: first the means, then the distances from them.' },
    { id: 'rows', label: 'Row by row', say: 'Running means. Each row moves them a little and is then forgotten.' },
  ],
  where: ['browser', 'server'],
  cost: ({ n, d, classes = 2, way, look }) => ({ ops: n * d * (way === 'rows' ? 14 : 8) + 40 * classes * d + (look ? 260 * (Math.min(n, 2000) * classes * (d * 4 + 12) + 90 * 30 * Math.min(classes, 8) + classes * d * 40) + 3072 * classes * (d * 8 + 30) + 1e6 : 0), bytes: 8 * classes * d * 12 + (look ? 6e6 + 2000 * d * 8 + 3072 * (d + classes * 2) * 8 : 1e6) }),
  /** Mean and squared spread of every curve, in columns brought to one scale. The shares have no gradient here: they are solved with a multiplier. */
  grads: ({ X: raw, y, n, d, classes: k, rng }) => {
    const { X } = standardise(raw, n, d), size = k * d;
    return [{
      name: 'minus the mean log likelihood', start: Float64Array.from({ length: 2 * size }, (_, q) => (q < size ? rng.normal() : 0.6 + Math.abs(rng.normal()))),
      f(theta, grad) {
        let loss = 0;
        grad.fill(0);
        for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) {
          const q = y[i] * d + j, gap = X[i * d + j] - theta[q], v = theta[size + q];
          loss += 0.5 * (LOG_TAU + Math.log(v) + (gap * gap) / v) / n;
          grad[q] -= gap / v / n;
          grad[size + q] += 0.5 * (1 / v - (gap * gap) / (v * v)) / n;
        }
        return loss;
      },
    }];
  },
  * train(input) { return yield* (input.way === 'rows' ? rowByRow(input) : atOnce(input)); },
  predict,
  proba,
  save: ({ k, d, prior, mean, vari, eps }) => ({ k, d, prior: Array.from(prior), mean: Array.from(mean), vari: Array.from(vari), eps }),
  load: ({ k, d, prior, mean, vari, eps }) => ready({ k, d, prior: Float64Array.from(prior), mean: Float64Array.from(mean), vari: Float64Array.from(vari), eps }),
  stream,
};
