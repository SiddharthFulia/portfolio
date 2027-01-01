// The perceptron: rows come one after the other, and only a wrong answer changes the weights. Three ways that walk the same path and differ in
// what they keep of it: the last weights, the mean of all weights on the way, or the best ones so far (the pocket).
import { axpy, dot, solveSpd } from '../../core/linalg.js';
import { standardise } from '../../core/data.js';
import { columnsOf, fieldOf, fitTo, flowOf, say, someRows, surfaceOf, thin } from '../../core/fit.js';

const cutTo = (name, most) => (name.length > most ? `${name.slice(0, most - 1).trimEnd()}…` : name), short = (name) => cutTo(name, 22);

/* ── Scores and answers ── */
// W has a row of d weights and a fixed number for every class. With two classes the rows are each other's opposite: one weighted sum, looked at from both sides.
/** The scores of one row, and the strongest class other than `own` (the first one of equals). */
function scoresOf(W, Z, q, d, k, own, z) {
  let rival = -1;
  for (let c = 0, o = 0; c < k; c++, o += d + 1) { let s = W[o + d]; for (let j = 0; j < d; j++) s += W[o + j] * Z[q + j]; z[c] = s; if (c !== own && (rival < 0 || s > z[rival])) rival = c; }
  return rival;
}
/** How many rows have their true class strictly in front. Stops early when more than `most` are wrong. */
function rightOf(W, Z, y, n, d, k, most = Infinity) {
  const z = new Float64Array(k);
  let wrong = 0;
  for (let i = 0; i < n; i++) { const r = scoresOf(W, Z, i * d, d, k, y[i], z); if (!(z[y[i]] > z[r]) && ++wrong > most) return -1; }
  return n - wrong;
}
/** J = (1/n) Σ max(0, strongest other score − own score): how far the wrong rows are on the wrong side. Its gradient is what the rule adds up. */
function lossAt(W, Z, y, n, d, k, grad) {
  const z = new Float64Array(k);
  let sum = 0;
  grad?.fill(0);
  for (let i = 0; i < n; i++) {
    const q = i * d, t = y[i], r = scoresOf(W, Z, q, d, k, t, z), lead = z[t] - z[r];
    if (lead >= 0) continue;
    sum -= lead / n;
    if (grad) { const a = t * (d + 1), b = r * (d + 1); for (let j = 0; j < d; j++) { const v = Z[q + j] / n; grad[a + j] -= v; grad[b + j] += v; } grad[a + d] -= 1 / n; grad[b + d] += 1 / n; }
  }
  return sum;
}

function predict({ W, d, k, mean, scale }, X, n) {
  const out = new Float64Array(n), w = d + 1;
  for (let i = 0; i < n; i++) {
    let best = 0, top = -Infinity;
    for (let c = 0, o = 0; c < k; c++, o += w) { let s = W[o + d]; for (let j = 0; j < d; j++) s += (W[o + j] * (X[i * d + j] - mean[j])) / scale[j]; if (s > top) { top = s; best = c; } }
    out[i] = best;
  }
  return out;
}
/** The perceptron does not know how sure it is: 1 for its answer, 0 for all others. */
function proba(state, X, n) { const { k } = state, p = predict(state, X, n), P = new Float64Array(n * k); for (let i = 0; i < n; i++) P[i * k + p[i]] = 1; return P; }
/**
 * The answer all over the picture. The border is straight, and it has to look straight: with two classes the distance from it tells the drawing where it
 * runs between two cells, with more classes the cells are small. The colour says nothing about being sure.
 */
function answers(state, box, show, rough = 1) {
  const { W, d, k } = state, fine = k > 2 && k * d <= 60 ? 2 : 1, [i, j] = show, flat = d === 1 || i === j, run = Math.hypot(W[d + 1 + (flat ? 0 : i)], flat ? 0 : W[d + 1 + j]) || 1;
  const near = (X, n) => {
    const P = new Float64Array(2 * n);
    for (let r = 0; r < n; r++) { let z = W[2 * d + 1]; for (let c = 0; c < d; c++) z += (W[d + 1 + c] * (X[r * d + c] - state.mean[c])) / state.scale[c]; const p = Math.min(0.8, 0.5 + Math.abs(z) / run); P[2 * r + (z > 0 ? 1 : 0)] = p; P[2 * r + (z > 0 ? 0 : 1)] = 1 - p; }
    return P;
  };
  return fieldOf((G, q) => predict(state, G, q), { ...box }, 64 * rough * fine, 48 * rough * fine, { d, show, base: state.mean, classes: true, ...(k === 2 ? { proba: near, k: 2 } : {}) });
}
const plain = (W, S, d, k) => ({ W: Float64Array.from(W), d, k, mean: S.mean, scale: S.scale });

/* ── The widest gap, for the bound on the mistakes ── */
/**
 * Every row i and every other class c give one condition: u·φ(i, c) > 0, where φ adds x̃ for the true class and takes it off for c (with two classes ±x̃).
 * The greatest smallest distance γ of a u of length 1 is the distance from 0 to the convex hull of all φ. Wolfe's method finds its nearest point in
 * finitely many steps. Gives { gamma, sure }: 0 and sure means that nothing separates the classes.
 */
function marginOf(Z, y, n, d, k, { most = 600, deep = 120, ops = 1e8 } = {}) {
  const w = d + 1, two = k === 2, size = two ? w : k * w, x = new Float64Array(size), P = [], z = new Float64Array(k);
  const put = (p, a, out) => { const q = p.i * d; if (two) { const s = y[p.i] === 1 ? a : -a; for (let j = 0; j < d; j++) out[j] += s * Z[q + j]; out[d] += s; return; } const s = y[p.i] * w, t = p.c * w; for (let j = 0; j < d; j++) { out[s + j] += a * Z[q + j]; out[t + j] -= a * Z[q + j]; } out[s + d] += a; out[t + d] -= a; };
  const between = (p, q) => { let s = 1; for (let j = 0; j < d; j++) s += Z[p.i * d + j] * Z[q.i * d + j]; const a = y[p.i], b = y[q.i]; return two ? (a === b ? s : -s) : s * ((a === b) - (a === q.c) - (p.c === b) + (p.c === q.c)); };
  const lowest = () => { let best = { i: 0, c: 0 }, v = Infinity; for (let i = 0; i < n; i++) { const t = y[i], q = i * d; if (two) { let s = x[d]; for (let j = 0; j < d; j++) s += x[j] * Z[q + j]; if (t !== 1) s = -s; if (s < v) { v = s; best = { i, c: 1 - t }; } } else { const r = scoresOf(x, Z, q, d, k, t, z); if (z[t] - z[r] < v) { v = z[t] - z[r]; best = { i, c: r }; } } } return { p: best, v }; };
  let share = [1], spent = 0, far = 0, table = [];
  for (let i = 0; i < n; i++) { let s = 1; for (let j = 0; j < d; j++) s += Z[i * d + j] ** 2; far = Math.max(far, two ? s : 2 * s); }
  const first = { i: 0, c: y[0] === 0 ? 1 : 0 };
  P.push(first); put(first, 1, x); table = [[between(first, first)]];
  for (let round = 0; round < most; round++) {
    const xx = dot(x, x);
    if (xx < 1e-18 * far) return { gamma: 0, sure: true, far };
    const { p, v } = lowest();
    spent += n * size;
    if (v >= xx - 1e-9 * far || P.some((q) => q.i === p.i && q.c === p.c)) return { gamma: Math.sqrt(xx), sure: true, far };
    if (P.length >= deep || spent > ops) return v > 0 ? { gamma: v / Math.sqrt(xx), sure: false, far } : { gamma: 0, sure: false, far };
    P.push(p); share.push(0); spent += P.length * d;
    table.push(P.map((q) => between(p, q)));              // only the half below the diagonal
    for (;;) {
      // the nearest point of the plane through all chosen ones
      const m = P.length, G = new Float64Array(m * m);
      for (let a = 0; a < m; a++) for (let b = 0; b <= a; b++) G[a * m + b] = G[b * m + a] = table[a][b] / far + 1;
      const mu = solveSpd(G, new Float64Array(m).fill(1), m), sum = mu.reduce((a, b) => a + b, 0), to = Array.from(mu, (v2) => v2 / sum);
      spent += m * m * (2 + m / 3);
      if (to.every((v2) => v2 > 1e-12)) { share = to; break; }
      let t = 1;
      for (let a = 0; a < m; a++) if (to[a] <= 1e-12 && share[a] > to[a]) t = Math.min(t, share[a] / (share[a] - to[a]));
      share = share.map((s, a) => s + t * (to[a] - s));
      let least = 0;
      for (let a = 1; a < m; a++) if (share[a] < share[least]) least = a;
      const keep = share.map((s, a) => a !== least && s > 1e-12), left = P.filter((_, a) => keep[a]);
      if (!left.length) break;
      table = table.filter((_, a) => keep[a]).map((line) => line.filter((_, b) => keep[b]));
      share = share.filter((_, a) => keep[a]); P.length = 0; P.push(...left);
      const whole = share.reduce((a, b) => a + b, 0); share = share.map((s) => s / whole);
      if (P.length === 1) { share = [1]; break; }
    }
    x.fill(0);
    P.forEach((q, a) => put(q, share[a], x));
  }
  return { gamma: 0, sure: false, far };
}

/* ── Pictures ── */
function painter({ X, y, n, d, k, columns, names, show }, S, Z) {
  const rows = someRows(n, 1200), flat = d === 1, all = columnsOf(X, n, d, show), w = d + 1, two = k === 2, x = Float64Array.from(rows, (r) => all.x[r]), c = Float64Array.from(rows, (r) => y[r]), place = new Map(Array.from(rows, (r, i) => [r, i]));
  const up = flat ? Float64Array.from(rows, (r) => y[r] / (k - 1)) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y: up });
  const classes = Array.from({ length: Math.min(k, 16) }, (_, g) => g), named = (j) => (j === d ? 'fixed number' : short(columns[j]));
  const few = someRows(n, 400), m = few.length, F = new Float64Array(m * d), t = new Float64Array(m), lines = { at: [], now: [], mean: [], pocket: [] }, size = { at: [], y: [] };
  for (let i = 0; i < m; i++) { t[i] = y[few[i]]; for (let j = 0; j < d; j++) F[i * d + j] = Z[few[i] * d + j]; }
  let cols = Array.from({ length: w }, (_, j) => j), still = null, ranges = null, smooth = null;
  const path = [], own = two ? 1 : 0, i = flat ? 0 : show[0], j = flat || show[0] === show[1] ? d : show[1], u = own * w + i, v = own * w + j;
  return {
    lit: (r) => (place.has(r) ? [place.get(r)] : null),
    plane(state, whole) {
      const view = whole ? { ...(d > 2 ? { title: 'Two of the columns, all others at their mean' } : {}), points: { x, y: up, c }, axes: { x: columns[show[0]], y: flat ? 'class' : columns[show[1]] } } : {};
      return { ...view, field: answers(state, box, show) };
    },
    choose(W) { if (w <= 17) return; const s = cols.map((l) => { let a = 0; for (let g = 0; g < k; g++) a += W[g * w + l] ** 2; return l === d ? Infinity : a; }); cols = cols.sort((a, b) => s[b] - s[a] || a - b).slice(0, 17).sort((a, b) => a - b); },
    weights(W) {
      const list = two ? [1] : classes, q = new Float64Array(list.length * cols.length);
      list.forEach((g, a) => cols.forEach((l, b) => { q[a * cols.length + b] = W[g * w + l]; }));
      return { title: two ? `Weights: above 0 speaks for ${short(names[1])}, below for ${short(names[0])}` : d > 16 ? 'Weights, the 16 columns that matter most' : 'Weights of each class', rows: list.length, cols: cols.length, values: q, tone: 'two-sided', numbers: q.length <= 30, rowNames: list.map((g) => short(names[g])), colNames: cols.map(named) };
    },
    /** Shares of right rows along the way: the weights of this moment, their mean, and the pocket. */
    wrong(seen, now, mean, pocket) {
      lines.at.push(seen); lines.now.push(now); lines.mean.push(mean); lines.pocket.push(pocket);
      const keep = lines.at.length > 200 ? thin(lines.at.length - 1, 200) : () => true, some = (a) => a.filter((_, q) => keep(q));
      return { title: 'Share of right rows', x: some(lines.at), lines: [{ label: 'the weights of this moment', y: some(lines.now), tone: 'quiet' }, { label: 'their mean', y: some(lines.mean), tone: 'a' }, { label: 'the pocket', y: some(lines.pocket), tone: 'b' }], axes: { x: 'rows seen', y: 'share of right rows' } };
    },
    /** Length of the weights against the number of mistakes, between the two lines of the proof. */
    length(mistakes, length, { gamma, far }) {
      if (size.at[size.at.length - 1] !== mistakes) { size.at.push(mistakes); size.y.push(length); }
      const keep = size.at.length > 160 ? thin(size.at.length - 1, 160) : () => true, at = size.at.filter((_, q) => keep(q)), end = Math.max(10, mistakes * 1.15), grid = Array.from({ length: 41 }, (_, q) => (end * q) / 40);
      const list = [{ label: 'this run', x: at, y: size.y.filter((_, q) => keep(q)), tone: 'main' }, { label: k === 2 ? 'at most R √M' : 'at most R √(2M)', x: grid, y: grid.map((q) => Math.sqrt(far * q)), tone: 'bad', dash: true }];
      if (gamma > 0) list.push({ label: 'at least γ M', x: grid, y: grid.map((q) => gamma * q), tone: 'good', dash: true });
      return { title: 'Length of the weights', x: grid, lines: list, axes: { x: 'mistakes M', y: 'length' } };
    },
    /** The loss over two weights with the others as they end, the steps, and the flow from the weights after the first mistake. */
    bowl(W, whole, { end, start }) {
      if (whole) {
        const g = new Float64Array(k * w), q = Float64Array.from(start), line = [[q[u], q[v]]], unit = Math.sqrt(dot(q, q)) || 1;
        for (let s = 0; s < 900; s++) { lossAt(q, F, t, m, d, k, g); const len = Math.sqrt(dot(g, g)); if (!(len > 1e-12)) break; axpy((-0.006 * unit) / Math.max(len, 0.02), g, q); if (s % 6 === 5) line.push([q[u], q[v]]); }
        line.push([q[u], q[v]]); smooth = line;
        const a = [end[u], end[v]], r = fitTo([line, [a, [1.3 * a[0], 1.3 * a[1]], [-0.5 * a[0], -0.5 * a[1]], [0.5, 0.5], [-0.5, -0.5]]], { air: 0.12 }), at = Float64Array.from(end), axes = { x: `weight of ${named(i)} for ${short(names[own])}`, y: `${j === d ? '' : 'weight of '}${named(j)} for ${short(names[own])}` };
        const set = (p, s) => { at[u] = p; at[v] = s; if (two) { at[i] = -p; at[j] = -s; } };
        ranges = { x: [r.x0, r.x1], y: [r.y0, r.y1] };
        still = { surface: { title: 'The loss over two weights', ...surfaceOf((p, s) => { set(p, s); return lossAt(at, F, t, m, d, k); }, ranges, 33, 33), axes, others: [{ label: 'the flow', path: smooth }] }, flow: { title: 'The flow of the loss', ...ranges, axes, arrows: flowOf((p, s) => { set(p, s); lossAt(at, F, t, m, d, k, g); return two ? [-2 * g[u], -2 * g[v]] : [-g[u], -g[v]]; }, ranges, 15, 11) } };
      }
      const inside = (p, [l, h]) => Math.min(h, Math.max(l, p)), spot = [inside(W[u], ranges.x), inside(W[v], ranges.y)], past = path[path.length - 1];
      if (!past || past[0] !== spot[0] || past[1] !== spot[1]) path.push(spot);
      const steps = path.length > 200 ? thin(path, 200) : path.slice();
      return { surface: { ...(whole ? still.surface : {}), at: spot, path: steps }, flow: { ...(whole ? still.flow : {}), at: spot, paths: [{ points: smooth, tone: 'quiet', label: 'the flow', dash: true }, { points: steps, tone: 'main', label: 'the steps' }] } };
    },
  };
}

/* ── The walk itself ── */
/** The state of the walk: weights, the sum that gives their mean without adding them up at every row, and the pocket. */
function walker(d, k, { mean, pocket }) {
  const m = k * (d + 1), W = new Float64Array(m), U = mean ? new Float64Array(m) : null, best = pocket ? new Float64Array(m) : null, z = new Float64Array(k);
  return {
    W, U, best, z, t: 0, mistakes: 0, run: 0, record: 0, checked: false, right: 0, rival: 0,
    /** One row. Gives true when its answer was wrong and the weights have changed. */
    see(Z, q, own) {
      const r = this.rival = scoresOf(W, Z, q, d, k, own, z);
      this.t++;
      if (z[own] > z[r]) { this.run++; return false; }
      const a = own * (d + 1), b = r * (d + 1), late = this.t - 1;
      for (let j = 0; j < d; j++) { const v = Z[q + j]; W[a + j] += v; W[b + j] -= v; if (U) { U[a + j] += late * v; U[b + j] -= late * v; } }
      W[a + d] += 1; W[b + d] -= 1;
      if (U) { U[a + d] += late; U[b + d] -= late; }
      this.mistakes++; this.run = 0; this.checked = false;
      return true;
    },
    /** The mean of the weights after every row: W₁ … W_t added up and divided by t. */
    average() { return this.t ? Float64Array.from(W, (v, j) => v - U[j] / this.t) : Float64Array.from(W); },
    store(right) { best.set(W); this.right = right; },
  };
}
const lengthOf = (W, k) => Math.sqrt(dot(W, W) / (k === 2 ? 2 : 1));

function* train(input) {
  const { X, y, n, d, classes: k, names, params, way, rng, look, data } = input, S = standardise(X, n, d, params.scale), Z = S.X, { rounds } = params, of = rounds * n, cells = n * k * (d + 1);
  const go = walker(d, k, { mean: look || way === 'averaged', pocket: look || way === 'pocket' }), { W } = go;
  const answer = () => plain(way === 'averaged' ? go.average() : way === 'pocket' ? go.best : W, S, d, k), share = (V) => rightOf(V, Z, y, n, d, k) / n;
  let paint = null, gap = null, last = 0, stop = false, clean = false;
  const order0 = look && params.shuffle ? rng.fork('picture') : null, number = (r) => (data?.rows?.[r] ?? r) + 1;
  const now = (kept) => ({ loss: lossAt(kept, Z, y, n, d, k), accuracy: share(kept), mistakes: go.mistakes });
  const first = now(W);

  if (look) {
    gap = marginOf(Z, y, n, d, k);
    paint = painter(input.k ? input : { ...input, k }, S, Z);
    // the same walk once ahead, without pictures, to know where it will end
    const ahead = walker(d, k, { mean: false, pocket: false }), start = new Float64Array(W.length), seenRows = someRows(n, 400);
    for (let r = 0; r < Math.min(rounds, 12); r++) for (const i of order0 ? order0.shuffle(Int32Array.from(seenRows)) : seenRows) if (ahead.see(Z, i * d, y[i]) && ahead.mistakes === 1) start.set(ahead.W);
    paint.choose(ahead.W);
    const views = { plane: paint.plane(answer(), true), 'series:right': paint.wrong(0, first.accuracy, first.accuracy, first.accuracy), 'series:length': paint.length(0, 0, gap), matrix: paint.weights(W), ...paint.bowl(W, true, { end: ahead.W, start }) };
    if (yield { phase: 'start', step: 0, of, eq: 'score', put: { 'z_{ik}': 0 }, values: first, views, say: `All weights are 0, and every row has the score 0. ${n} rows will now come one after the other, ${params.shuffle ? 'in a new order each round' : 'always in the same order'}.` }) return answer();
  } else if (yield { phase: 'start', step: 0, of, values: first }) return answer();

  let shown = 0, work = 0;
  const views = (kept) => ({ plane: paint.plane(plain(kept, S, d, k), false), 'series:length': paint.length(go.mistakes, lengthOf(W, k), gap), matrix: paint.weights(kept), ...paint.bowl(W, false, {}) });
  const keep = look ? thin(rounds, 60) : null;
  // the pocket: a run of right answers that is longer than all before is a reason to ask all rows
  const check = () => {
    if (go.run > go.record) { go.record = go.run; if (!go.checked) { go.checked = true; work += cells; const right = rightOf(W, Z, y, n, d, k, n - go.right - 1); if (right > go.right) { go.store(right); return true; } } }
    return false;
  };
  for (let round = 1; round <= rounds && !stop && !clean; round++) {
    const before = go.mistakes, order = params.shuffle ? rng.order(n) : null;
    for (let s = 0; s < n && !stop; s++) {
      const r = order ? order[s] : s, own = y[r], wrong = go.see(Z, r * d, own);
      work += 2 * k * (d + 1) + 20;
      if (look) {
        const near = go.t <= 24, told = near || (wrong && go.mistakes <= 40);
        if (near) {
          // the scores before the change are still in go.z
          const z = go.z, text = k === 2 ? `Its score is ${say(z[1])}, and ${z[1] > 0 ? 'above' : 'below'} 0 means ${short(names[z[1] > 0 ? 1 : 0])}` : `${short(names[own])} scores ${say(z[own])}, the strongest other class is ${short(names[go.rival])} with ${say(z[go.rival])}`;
          if (yield { phase: 'ask', step: go.t, of, eq: 'score', put: { 'z_{ik}': say(k === 2 ? z[1] : z[own]) }, values: { ...last0(), mistakes: wrong ? go.mistakes - 1 : go.mistakes }, views: { plane: { lit: paint.lit(r) } }, say: k === 2 && z[1] === 0 ? `Row ${number(r)} is ${short(names[own])}. Its score is exactly 0. That decides nothing, so it counts as wrong.` : `Row ${number(r)} is ${short(names[own])}. ${text}: ${wrong ? (z[own] === z[go.rival] ? 'a tie, which counts as wrong' : 'wrong') : 'right, and nothing changes'}.` }) { stop = true; break; }
        }
        if (wrong && told) {
          const old = go.z[own] - go.z[go.rival], z = new Float64Array(k), c = go.rival;
          scoresOf(W, Z, r * d, d, k, own, z);
          const values = now(W), lead = z[own] - z[c]; last = values;
          const line = k === 2 ? `Mistake ${go.mistakes}: row ${number(r)} ${own ? 'is added to the weights' : 'is taken from the weights'}. Its score goes from ${say(go.z[1])} to ${say(z[1])}.` : `Mistake ${go.mistakes}: row ${number(r)} is added to ${short(names[own])} and taken from ${short(names[c])}. Its lead goes from ${say(old)} to ${say(lead)}.`;
          if (yield { phase: 'move', step: go.t, of, eq: 'rule', put: {}, values, views: { ...views(W), ...(near ? {} : { plane: { ...views(W).plane, lit: paint.lit(r) } }), 'series:right': paint.wrong(go.t, values.accuracy, share(go.average()), go.right / n) }, say: line }) { stop = true; break; }
        }
      }
      if (go.best && check() && look && way === 'pocket' && shown < 60) {
        shown++;
        if (yield { phase: 'pocket', step: go.t, of, eq: 'pocket', put: { r: go.record }, values: now(go.best), views: { ...views(go.best), 'series:right': paint.wrong(go.t, go.right / n, share(go.average()), go.right / n) }, say: `${go.record === 1 ? 'A first right answer' : `${go.record} right answers in a row, more than ever before`}. Asked all rows: ${say((100 * go.right) / n)} % are right, so these weights go into the pocket.` }) { stop = true; break; }
      }
      if (!look && work > 1.2e8 && s < n - 1) { work = 0; if (yield { phase: 'move', step: go.t, of, values: { ...first, mistakes: go.mistakes } }) { stop = true; break; } }
    }
    clean = go.mistakes === before && !stop;
    if (go.best && !stop) { const right = rightOf(W, Z, y, n, d, k, n - go.right - 1); work += cells; if (right > go.right) go.store(right); }
    if (stop) break;
    if (look ? keep(round) || clean || round === rounds : cells > 20000 || round % 50 === 0) {
      const kept = answer().W, values = now(kept), frame = { phase: way === 'averaged' ? 'mean' : 'round', step: go.t, of, values };
      work = 0; last = values;
      if (look) {
        const here = share(W), all = go.mistakes - before;
        Object.assign(frame, {
          eq: way === 'averaged' ? 'mean' : way === 'pocket' ? 'pocket' : 'rule', put: way === 'averaged' ? { T: go.t } : way === 'pocket' ? { r: go.record } : {},
          views: { ...views(kept), 'series:right': paint.wrong(go.t, here, share(go.average()), go.right / n) },
          say: clean ? `Round ${round} had no mistake. Nothing will change any more, so the run ends here.`
            : `Round ${round}: ${all} ${all === 1 ? 'mistake' : 'mistakes'}. ${way === 'classic' ? `The weights now get ${say(100 * here)} % of the rows right.` : `The weights of this moment get ${say(100 * here)} % right, ${way === 'averaged' ? 'their mean' : 'the pocket'} ${say(100 * values.accuracy)} %.`}`,
        });
        frame.views.plane.lit = null;
      }
      if (yield frame) break;
    }
  }
  if (go.best && !stop) { const right = rightOf(W, Z, y, n, d, k, n - go.right - 1); if (right > go.right) go.store(right); }
  const state = answer(), values = now(state.W);
  if (!look) { yield { phase: 'done', step: clean ? of : go.t, of, values }; return state; }
  if (stop) return state;
  if (!gap.sure && gap.gamma === 0 && values.accuracy === 1) {       // these weights separate the classes themselves, so their own gap is good for a bound
    let least = Infinity;
    for (let i = 0; i < n; i++) { const c = scoresOf(state.W, Z, i * d, d, k, y[i], go.z); least = Math.min(least, k === 2 ? (go.z[y[i]] - go.z[c]) / 2 : go.z[y[i]] - go.z[c]); }
    gap = { ...gap, gamma: least / lengthOf(state.W, k) };
  }
  const limit = gap.gamma > 0 ? gap.far / gap.gamma ** 2 : 0, R = Math.sqrt(gap.far / (k === 2 ? 1 : 2));       // far is the longest φ squared: with more classes that is 2R²
  if (yield {
    phase: 'bound', step: go.t, of, eq: 'bound', put: gap.gamma > 0 ? { R: say(R), gamma: say(gap.gamma) } : { R: say(R) }, values, views: { 'series:length': paint.length(go.mistakes, lengthOf(W, k), gap), plane: { lit: null } },
    say: gap.gamma > 0 ? `${gap.sure ? 'The widest gap between the classes is' : 'The gap is at least'} ${say(gap.gamma)}, and no row is longer than ${say(R)}. ${k === 2 ? 'So at most' : 'By 2R²/γ² at most'} ${limit < 1e6 ? Math.floor(limit) : say(limit)} mistakes were possible. There were ${go.mistakes}.`
      : gap.sure ? `${k === 2 ? 'No straight line' : 'No set of weights'} separates all rows. The mistakes never end, but the length of the weights stays below R times the root of their number.` : 'It was not found out in time whether the classes can be separated. Without that there is no bound on the mistakes.',
  }) return state;
  yield {
    phase: 'done', step: go.t, of, eq: way === 'averaged' ? 'mean' : way === 'pocket' ? 'pocket' : 'score', put: {}, values, views: { ...views(state.W), plane: { ...paint.plane(state, false), lit: null } },
    say: `${say(100 * values.accuracy)} % of the training rows are right${values.accuracy < 1 && way === 'classic' ? '. These are the weights after the last row, and one row more could change them' : ` after ${go.t} rows and ${go.mistakes} ${go.mistakes === 1 ? 'mistake' : 'mistakes'}`}.`,
  };
  return state;
  function last0() { return last || first; }
}

/* ── Rows in pieces: the rule needs only one row at a time ── */
const stream = {
  passes: [1, 20, 2], exact: false,
  rows: ({ d, classes }) => [1, Math.max(256, Math.min(65536, Math.floor(1.2e8 / (2 * classes * (d + 9)))))],
  begin({ d, classes: k, params, way, stats, names, columns, show }) {
    const on = params.scale, m = k * (d + 1);
    return { d, k, way, names, columns, show, mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale, (s) => (s > 0 ? s : 1)) : new Float64Array(d).fill(1), shuffle: params.shuffle, W: new Float64Array(m), U: new Float64Array(m), best: new Float64Array(m), t: 0, mistakes: 0, run: 0, record: 0 };
  },
  first: (s, { rows }) => ({ phase: 'start', values: { mistakes: 0 }, eq: 'score', put: { 'z_{ik}': 0 }, say: `All weights are 0. About ${rows} rows come in pieces, and each is looked at once in a pass.` }),
  piece(s, { X, y, n }, { look, rng }) {
    const { d, k, way, names, columns, show } = s, go = walker(d, k, { mean: true, pocket: true }), Z = new Float64Array(d), before = s.mistakes;
    go.W.set(s.W); go.U.set(s.U); go.best.set(s.best); Object.assign(go, { t: s.t, mistakes: s.mistakes, run: s.run, record: s.record });
    const order = s.shuffle && n ? rng.order(n) : null;
    let off = 0;
    for (let i = 0; i < n; i++) {
      const r = order ? order[i] : i, q = r * d;
      for (let j = 0; j < d; j++) Z[j] = (X[q + j] - s.mean[j]) / s.scale[j];
      if (go.see(Z, 0, y[r])) off += go.z[go.rival] - go.z[y[r]];
      if (go.run > go.record) { go.record = go.run; if (way === 'pocket' && !go.checked) { go.checked = true; go.best.set(go.W); } }
    }
    Object.assign(s, { W: go.W, U: go.U, best: go.best, t: go.t, mistakes: go.mistakes, run: go.run, record: go.record });
    const wrong = s.mistakes - before, frame = { phase: way === 'averaged' ? 'mean' : 'round', values: { ...(n ? { loss: off / n, accuracy: 1 - wrong / n } : {}), mistakes: s.mistakes } };
    if (!n && look) frame.say = 'All rows of this part are held back for the test, so there is nothing new to learn from.';
    if (!look || !n) return frame;
    const V = partOf(s), views = {}, state = plain(V, s, d, k);
    if (!s.box) { const all = columnsOf(X, n, d, show), few = someRows(n, 800), x = Float64Array.from(few, (i) => all.x[i]), z = Float64Array.from(few, (i) => (d === 1 ? y[i] / (k - 1) : all.y[i])); s.box = fitTo({ x, y: z }); views.plane = { points: { x, y: z, c: Float64Array.from(few, (i) => y[i]) }, axes: { x: columns[show[0]], y: d === 1 ? 'class' : columns[show[1]] } }; }
    views.plane = { ...views.plane, field: answers(state, s.box, show, 0.75) };
    if (d <= 16 && k <= 16) { const list = k === 2 ? [1] : Array.from({ length: k }, (_, c) => c), values = new Float64Array(list.length * (d + 1)); list.forEach((c, a) => { for (let j = 0; j <= d; j++) values[a * (d + 1) + j] = V[c * (d + 1) + j]; }); views.matrix = { title: 'Weights', rows: list.length, cols: d + 1, values, tone: 'two-sided', numbers: values.length <= 30, rowNames: list.map((c) => short(names[c])), colNames: [...columns.map(short), 'fixed number'] }; }
    return { ...frame, eq: way === 'averaged' ? 'mean' : 'rule', put: way === 'averaged' ? { T: s.t } : {}, views, say: `${n} more rows brought ${wrong} ${wrong === 1 ? 'mistake' : 'mistakes'}, ${say((100 * wrong) / n)} %. That makes ${s.mistakes} after ${s.t} rows.` };
  },
  end: (s) => plain(partOf(s), s, s.d, s.k),
  keep: ({ box, ...rest }) => rest,
  back: (kept) => kept,
};
const partOf = ({ way, W, U, best, t }) => (way === 'averaged' && t ? Float64Array.from(W, (v, j) => v - U[j] / t) : way === 'pocket' ? best : W);

export default {
  slug: 'perceptron',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 1000, step: 1, def: 20, log: true, say: 'How many times all rows are seen. A round without a mistake ends the run.' },
    { id: 'shuffle', label: 'New order each round', kind: 'switch', def: true, say: 'Rows that are sorted by class lead to long runs of the same answer. Mixing prevents that.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 first. Otherwise the greatest column decides each step.' },
  ],
  ways: [
    { id: 'classic', label: 'Classic', say: 'The weights after the last row are the answer.' },
    { id: 'averaged', label: 'Averaged', say: 'The mean of the weights after every row is the answer.' },
    { id: 'pocket', label: 'Pocket', say: 'The best weights that came along are the answer.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look, classes: k = 2 }) {
    const w = d + 1, cells = n * (1.6 * k * w + 12), seen = look ? 5e7 + 150 * (3072 * k * (1.6 * w + 4) + 6 * n * k * w * 1.5) + 2000 * Math.min(n, 400) * k * w * 2 + 3e8 : 0;
    return { ops: params.rounds * (cells * (way === 'pocket' ? 7 : 3) + 15 * n) + n * d * 15 + seen + 1e5, bytes: 8 * n * d + 8 * n + 60 * k * w + 2e6 + (look ? 2e7 : 0) };
  },
  /** The rule follows the slope of this loss for one row at a time. */
  grads: ({ X, y, n, d, classes: k, rng }) => [{ name: 'how far the wrong rows are off', start: Float64Array.from({ length: k * (d + 1) }, () => rng.normal()), f: (W, grad) => lossAt(W, X, y, n, d, k, grad) }],
  train,
  predict,
  proba,
  stream,
  // two classes: only the row of the second class, the first is its opposite
  save: ({ W, d, k, mean, scale }) => { const list = k === 2 ? [1] : Array.from({ length: k }, (_, c) => c); return { classes: k, weights: list.map((c) => Array.from(W.subarray(c * (d + 1), c * (d + 1) + d))), b: list.map((c) => W[c * (d + 1) + d]), mean: Array.from(mean), scale: Array.from(scale) }; },
  load: ({ classes: k, weights, b, mean, scale }) => { const rows = weights.map((w, c) => [...w, b[c]]); return { W: Float64Array.from((k === 2 ? [rows[0].map((v) => -v), rows[0]] : rows).flat()), d: mean.length, k, mean: Float64Array.from(mean), scale: Float64Array.from(scale) }; },
};
