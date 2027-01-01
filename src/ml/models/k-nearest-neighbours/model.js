// K nearest neighbours: nothing is fitted, all rows are kept. A new row asks the k rows that are most like it, and they vote.
// Two ways to find them: measure the distance to every row, or walk through a k-d tree that leaves most rows out.
import { apply, standardise } from '../../core/data.js';
import { fieldOf, fitTo, say, someRows, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], tone = (c) => TONES[c % 8];
const MOST = 100;                                                   // the greatest k there is
const ASKED = 300;                                                  // so many rows are left out, one by one, to measure the error
const KS = [1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20, 25, 32, 40, 50, 64, 80, 100];

/* ── Distances. Inside, the cheapest number with the same order is used: no root for the straight line, half the square for the angle ── */
const MEASURES = ['euclid', 'manhattan', 'chebyshev', 'cosine'];
function gap(A, p, B, q, d, kind) {
  let s = 0;
  if (kind === 0 || kind === 3) for (let j = 0; j < d; j++) { const v = A[p + j] - B[q + j]; s += v * v; }
  else if (kind === 1) for (let j = 0; j < d; j++) { const v = A[p + j] - B[q + j]; s += v < 0 ? -v : v; }
  else for (let j = 0; j < d; j++) { let v = A[p + j] - B[q + j]; if (v < 0) v = -v; if (v > s) s = v; }
  return s;
}
const real = (r, kind) => (kind === 0 ? Math.sqrt(r) : kind === 3 ? r / 2 : r);

/** Rows as they are compared: on one scale, and for the angle each brought to length 1 (then |a − b|² = 2(1 − cos)). */
function ready(X, n, d, S, kind) {
  const Z = apply(X, n, d, S);
  if (kind !== 3) return Z;
  const w = d + 1, U = new Float64Array(n * w);                     // a row without length has no angle: it gets a direction of its own
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < d; j++) s += Z[i * d + j] ** 2;
    s = Math.sqrt(s);
    if (s > 0) for (let j = 0; j < d; j++) U[i * w + j] = Z[i * d + j] / s; else U[i * w + d] = 1;
  }
  return U;
}

/* ── The k-d tree: every node cuts its rows in two halves, at the middle value of the column that is spread the widest ── */
/** A generator: yields after about every 4 million numbers read, with the count of nodes so far, and returns the tree. */
function* plant(Z, n, w, leaf) {
  const order = Int32Array.from({ length: n }, (_, i) => i), dim = [], cut = [], left = [], right = [], from = [], to = [], queue = [0];
  const add = (a, b) => { from.push(a); to.push(b); dim.push(-1); cut.push(0); left.push(-1); right.push(-1); return from.length - 1; };
  add(0, n);
  let read = 0;
  for (let h = 0; h < queue.length; h++) {
    const node = queue[h], a = from[node], b = to[node];
    if (b - a <= leaf) continue;
    let most = 0, j = -1;
    for (let c = 0; c < w; c++) {
      let low = Infinity, high = -Infinity;
      for (let i = a; i < b; i++) { const v = Z[order[i] * w + c]; if (v < low) low = v; if (v > high) high = v; }
      if (high - low > most) { most = high - low; j = c; }
    }
    read += (b - a) * (w + 4);
    if (j < 0) continue;                                            // all rows are equal: no cut can part them
    const mid = (a + b) >> 1;
    middle(order, a, b - 1, mid, Z, w, j);
    dim[node] = j; cut[node] = Z[order[mid] * w + j]; left[node] = add(a, mid); right[node] = add(mid, b);
    queue.push(left[node], right[node]);
    if (read > 4e6) { read = 0; yield from.length; }
  }
  return { order, dim: Int32Array.from(dim), cut: Float64Array.from(cut), left: Int32Array.from(left), right: Int32Array.from(right), from: Int32Array.from(from), to: Int32Array.from(to), size: from.length };
}
// Hoare's selection: afterwards place `mid` has the value it has in sorted order, smaller ones stand before it, greater ones behind
function middle(order, a, b, mid, Z, w, j) {
  while (a < b) {
    const v = Z[order[(a + b) >> 1] * w + j];
    let l = a, r = b;
    while (l <= r) {
      while (Z[order[l] * w + j] < v) l++;
      while (Z[order[r] * w + j] > v) r--;
      if (l <= r) { const t = order[l]; order[l] = order[r]; order[r] = t; l++; r--; }
    }
    if (mid <= r) b = r; else if (mid >= l) a = l; else return;
  }
}
const grown = (walk) => { let r; do r = walk.next(); while (!r.done); return r.value; };

/**
 * Looks for the k nearest of the kept rows. ask(Q, p, skip) fills near (row numbers) and far (inner distances), nearest first, of equal ones the lower
 * number first, and gives how many were found. looked() tells how many distances were measured. skip: a row that must not count.
 */
function seeker({ Z, n, w, kind, tree }, k, rows = null) {
  const near = new Int32Array(k), far = new Float64Array(k), off = new Float64Array(w);
  let have = 0, looked = 0, Q, p, skip, note = null;
  const meet = (i) => {
    if (i === skip) return;
    looked++;
    const r = gap(Q, p, Z, i * w, w, kind);
    if (have === k) { const last = far[k - 1]; if (r > last || (r === last && i > near[k - 1])) return; } else have++;
    let at = have - 1;
    while (at > 0 && (far[at - 1] > r || (far[at - 1] === r && near[at - 1] > i))) { far[at] = far[at - 1]; near[at] = near[at - 1]; at--; }
    far[at] = r; near[at] = i;
  };
  // low: how far the box of this node is at least. It grows by what the cut adds, column by column.
  const walk = (node, low) => {
    const j = tree.dim[node];
    if (j < 0) {
      note?.({ kind: 'leaf', node });
      for (let i = tree.from[node]; i < tree.to[node]; i++) meet(tree.order[i]);
      return;
    }
    const v = Q[p + j] - tree.cut[node], first = v < 0 ? tree.left[node] : tree.right[node], other = v < 0 ? tree.right[node] : tree.left[node];
    note?.({ kind: 'down', node, next: first, value: Q[p + j] });
    walk(first, low);
    const old = off[j], far2 = kind === 1 ? low - Math.abs(old) + Math.abs(v) : kind === 2 ? Math.max(low, Math.abs(v)) : low - old * old + v * v;
    const open = have < k || far2 * (1 - 1e-12) <= far[have - 1];   // the small share is for rounding
    note?.({ kind: open ? 'open' : 'shut', node: other, low: far2, worst: have ? far[have - 1] : Infinity, have, looked });
    if (open) { off[j] = v; walk(other, far2); off[j] = old; }
  };
  return {
    near, far, looked: () => looked,
    ask(question, place, without = -1, tell = null) {
      Q = question; p = place; skip = without; have = 0; note = tell;
      if (tree && !rows) { off.fill(0); walk(0, 0); } else if (rows) for (let i = 0; i < rows.length; i++) meet(rows[i]); else for (let i = 0; i < n; i++) meet(i);
      return have;
    },
  };
}

/** What the first k of the neighbours say, into out: shares of the classes, or one number. Gives the sum of the weights. */
function vote(near, far, k, { y, classes, closer, kind }, out) {
  out.fill(0);
  let sum = 0;
  const same = closer && k > 0 && far[0] === 0;                     // rows at distance 0 decide alone
  for (let i = 0; i < k; i++) {
    const a = !closer ? 1 : same ? (far[i] === 0 ? 1 : 0) : 1 / real(far[i], kind);
    sum += a;
    if (classes) out[y[near[i]]] += a; else out[0] += a * y[near[i]];
  }
  for (let c = 0; c < out.length; c++) out[c] /= sum || 1;
  return sum;
}
const best = (S, at, k) => { let c = 0; for (let i = 1; i < k; i++) if (S[at + i] > S[at + c]) c = i; return c; };

/** Shares of the classes (n × classes) or numbers (n × 1) for new rows. The last answer is kept: predict and proba ask the same rows. */
function answers(state, X, n) {
  const { kind, S, d, w, classes, last } = state, size = n * d;
  if (last && last.X.length === size) { let i = 0; while (i < size && last.X[i] === X[i]) i++; if (i === size) return last.out; }
  const wide = classes || 1, out = new Float64Array(n * wide), Q = ready(X, n, d, S, kind), k = Math.min(state.k, state.n), look = seeker(state, k), one = new Float64Array(wide);
  for (let i = 0; i < n; i++) { const have = look.ask(Q, i * w); vote(look.near, look.far, have, state, one); out.set(one, i * wide); }
  state.last = size <= 4e6 ? { X: X.slice(0, size), out } : null;
  return out;
}
const predict = (state, X, n) => {
  const S = answers(state, X, n), c = state.classes;
  return c ? Float64Array.from({ length: n }, (_, i) => best(S, i * c, c)) : S.slice();
};

/* ── How good is a k? Every asked row is left out once, and the others answer for it ── */
/** One list of shares for each k of ks: lists[a] is asked × wide. The neighbours are looked for once, for the greatest k. own: a row may ask itself, too. */
function leftOut(state, asked, ks, rows = null, own = false) {
  const { Z, w, classes } = state, wide = classes || 1, most = ks[ks.length - 1], look = seeker(state, most, rows), one = new Float64Array(wide);
  const lists = ks.map(() => new Float64Array(asked.length * wide));
  for (let i = 0; i < asked.length; i++) {
    const have = look.ask(Z, asked[i] * w, own ? -1 : asked[i]);
    ks.forEach((k, a) => { vote(look.near, look.far, Math.min(k, have), state, one); lists[a].set(one, i * wide); });
  }
  return { lists, looked: look.looked() / Math.max(1, asked.length) };
}
/** Share of wrong answers, or the mean squared error for numbers. square: the squared error of the shares also for classes. */
function errorOf(list, asked, { y, classes }, square = false) {
  const m = asked.length, wide = classes || 1;
  let sum = 0;
  for (let i = 0; i < m; i++) {
    const t = y[asked[i]];
    if (!classes) sum += (list[i] - t) ** 2;
    else if (square) for (let c = 0; c < wide; c++) sum += (list[i * wide + c] - (c === t ? 1 : 0)) ** 2;
    else if (best(list, i * wide, wide) !== t) sum++;
  }
  return sum / Math.max(1, m);
}
/** The squared error for each k in two parts, measured: what changes from one half of the rows to another, and the rest. */
function partsOf(state, asked, ks, rng, times = 10) {
  const { n, classes } = state, wide = classes || 1, size = asked.length * wide, half = Math.max(1, n >> 1);
  const sum = ks.map(() => new Float64Array(size)), square = new Float64Array(ks.length), miss = new Float64Array(ks.length);
  for (let t = 0; t < times; t++) {
    const { lists } = leftOut(state, asked, ks, rng.some(n, half));
    lists.forEach((l, a) => { miss[a] += errorOf(l, asked, state, true) / times; for (let i = 0; i < size; i++) { sum[a][i] += l[i]; square[a] += l[i] * l[i]; } });
  }
  return ks.map((_, a) => {
    let s = square[a];
    for (let i = 0; i < size; i++) s -= (sum[a][i] * sum[a][i]) / times;
    const chance = Math.max(0, s / (times - 1) / asked.length);
    return { all: miss[a], chance, rest: miss[a] - chance };
  });
}

/* ── Pictures ── */
function painter({ X, y, n, d, classes, names, columns, target, show, state }) {
  const rows = someRows(n, 1200), flat = d === 1, [u, v] = show, { S, kind } = state;
  const x = Float64Array.from(rows, (r) => X[r * d + u]), h = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + v])), box = fitTo({ x, y: h }, { air: 0.06 });
  const place = new Map(Array.from(rows, (r, i) => [r, i])), colour = Float64Array.from(rows, (r) => y[r]), cells = Math.min(1, Math.sqrt(3e5 / (n * d))), gw = Math.max(20, Math.round(56 * cells)), gh = Math.max(15, Math.round(42 * cells));
  const at = (r) => [X[r * d + u], flat ? y[r] : X[r * d + v]];
  const back = (j, z) => z * S.scale[j] + S.mean[j];
  const field = (s) => {
    const ask = (G, m) => predict(s, G, m), sure = (G, m) => answers(s, G, m);
    if (classes) return { field: fieldOf(ask, box, gw, gh, { d, show, base: S.mean, classes: true, proba: sure, k: classes }) };
    if (!flat) return { field: fieldOf(ask, box, gw, gh, { d, show, base: S.mean }) };
    const G = Float64Array.from({ length: 161 }, (_, i) => box.x0 + (i / 160) * (box.x1 - box.x0)), p = ask(G, 161);
    return { answer: { points: Array.from(G, (g, i) => [g, p[i]]), tone: 'main', label: 'the answer' } };
  };
  return {
    box, at, back, field, flat, place,
    axes: { x: columns[u], y: flat ? target : columns[v] },
    /** Rows that are kept already show their class, the others are pale. whole: with their places. */
    points(stored, whole) {
      const c = classes ? Float64Array.from(rows, (r, i) => (stored[r] ? colour[i] : -1)) : flat ? Float64Array.from(rows, (r) => (stored[r] ? 0 : -1)) : null;
      return { ...(whole ? { x, y: h } : {}), ...(c ? { c } : whole ? { v: colour } : {}) };
    },
    shown: (list) => Array.from(list, (r) => place.get(r)).filter((i) => i !== undefined),
    /** The line of all places that are r away from the question q (in the scaled columns). Only where the plane shows all columns. */
    reach(q, r) {
      if (d > 2 || kind === 3 || !(r < Infinity)) return {};
      const sx = S.scale[u], [a, b] = [back(u, q[u]), flat ? 0 : back(v, q[v])];
      if (flat) return { lines: [a - r * sx, a + r * sx].map((e) => ({ points: [[e, box.y0], [e, box.y1]], tone: 'main', dash: true })) };
      const sy = S.scale[v];
      if (kind === 0) return { rings: [{ x: a, y: b, rx: r * sx, ry: r * sy, tone: 'main' }] };
      const corner = kind === 1 ? [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0]] : [[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 1]];
      return { lines: [{ points: corner.map(([e, f]) => [a + e * r * sx, b + f * r * sy]), tone: 'main' }] };
    },
    word: (c) => names[c] ?? `class ${c + 1}`,
  };
}

// the tree as the view wants it: the top of it, and whatever lies beside the way of the question
function drawTree(tree, { y, classes, kind }, { columns, back }, extra) {
  const parent = new Int32Array(tree.size).fill(-1), shown = new Set();
  for (let i = 0; i < tree.size; i++) if (tree.dim[i] >= 0) { parent[tree.left[i]] = i; parent[tree.right[i]] = i; }
  for (let i = 0; i < Math.min(tree.size, 63); i++) shown.add(i);
  for (let i of extra) for (; i >= 0; i = parent[i]) { shown.add(i); if (tree.dim[i] >= 0) { shown.add(tree.left[i]); shown.add(tree.right[i]); } }
  const list = [...shown].sort((a, b) => a - b), cutOf = (i) => { const j = tree.dim[i], c = tree.cut[i]; return kind === 3 ? `${columns[j] ?? 'no length'} ${say(c)} of length 1` : `${columns[j]} ${say(back(j, c))}`; };
  const nodes = list.map((i) => {
    const size = tree.to[i] - tree.from[i], node = { id: i, label: tree.dim[i] < 0 ? 'a box' : cutOf(i), n: size };
    if (parent[i] >= 0) node.parent = parent[i];
    if (classes && classes <= 8) { const share = new Float64Array(classes); for (let r = tree.from[i]; r < tree.to[i]; r++) share[y[tree.order[r]]] += 1 / size; node.share = Array.from(share, (s) => Math.min(1, s)); }
    return node;
  });
  return { nodes, cutOf, parent, inner: list.filter((i) => tree.dim[i] >= 0) };
}
// the cuts as lines in the plane, each only as long as the box it cuts
function cutLines(tree, upTo, { box, back, flat }, d, show, kind) {
  if (d > 2 || kind === 3) return [];
  const lines = [], walk = [[0, box.x0, box.x1, box.y0, box.y1]];
  for (let h = 0; h < walk.length && lines.length < 160; h++) {
    const [i, x0, x1, y0, y1] = walk[h], j = tree.dim[i];
    if (j < 0 || i > upTo) continue;
    const c = back(j, tree.cut[i]), across = flat || j === show[0];
    lines.push({ points: across ? [[c, y0], [c, y1]] : [[x0, c], [x1, c]], tone: 'quiet' });
    if (across) walk.push([tree.left[i], x0, c, y0, y1], [tree.right[i], c, x1, y0, y1]); else walk.push([tree.left[i], x0, x1, y0, c], [tree.right[i], x0, x1, c, y1]);
  }
  return lines;
}

/* ── The run ── */
function* train(input) {
  const { X, y, n, d, classes, params, way, rng, look } = input, kind = MEASURES.indexOf(params.measure), S = standardise(X, n, d, params.scale);
  const w = kind === 3 ? d + 1 : d, Z = ready(X, n, d, S, kind), closer = params.weights === 'distance';
  const state = { X, Z, y, n, d, w, kind, classes, closer, k: Math.min(params.k, n), S: { mean: S.mean, scale: S.scale }, tree: null, leaf: params.leaf, way, last: null };
  const pack = () => ({ ...state, X: Float64Array.from(X), y: Float64Array.from(y), last: null });
  if (look) return yield* watched(input, state, pack);

  /* nobody watches: keep, build, ask some rows */
  const steps = 3;
  if (yield { phase: 'store', step: 0, of: steps, values: { loss: blind(y, n, classes) } }) return pack();
  let over = false;
  const tree = plant(Z, n, w, params.leaf);                         // both ways answer the same, so the sample is asked through the tree
  for (let r = tree.next(); ; r = tree.next()) { if (r.done) { state.tree = r.value; break; } over = (yield { phase: way === 'tree' ? 'split' : 'store', step: 0, of: steps, values: { loss: blind(y, n, classes) } }) || over; }
  const asked = rng.fork('asked').some(n, Math.min(n, ASKED)), ks = n > 1 ? (params.pick ? kList(n, state.k) : [Math.min(state.k, n - 1)]) : [1];
  let miss = new Float64Array(ks.length), at = 0;
  for (const part = Math.max(4, Math.min(64, Math.floor(4e7 / (n * w)))); at < asked.length && !over; at += part) {
    const now = asked.subarray(at, at + part), { lists } = leftOut(state, now, ks);
    lists.forEach((l, a) => { miss[a] += errorOf(l, now, state) * now.length; });
    const seen = at + now.length;
    over = yield { phase: 'choose', step: 1, of: steps, values: { loss: miss[0] / seen } };
    if (over) { miss = miss.map((m) => m / seen); break; }
  }
  if (!over) miss = miss.map((m) => m / asked.length);
  let chosen = 0;
  for (let a = 1; a < ks.length; a++) if (miss[a] <= miss[chosen]) chosen = a;
  if (params.pick && n > 1) state.k = ks[chosen];
  if (way !== 'tree') state.tree = null;
  yield { phase: 'done', step: steps, of: steps, values: { loss: miss[chosen] } };
  return pack();
}
const kList = (n, k) => [...new Set([...KS, k])].filter((v) => v < n).sort((a, b) => a - b);
// the error without any neighbour: always the most common class, or the mean
function blind(y, n, classes) {
  if (classes) { const c = new Float64Array(classes); for (let i = 0; i < n; i++) c[y[i]]++; return 1 - Math.max(...c) / n; }
  let m = 0, s = 0;
  for (let i = 0; i < n; i++) m += y[i] / n;
  for (let i = 0; i < n; i++) s += (y[i] - m) ** 2 / n;
  return s;
}

function* watched(input, state, pack) {
  const { X, y, n, d, classes, columns, target, params, way, rng, show } = input, { Z, w, kind, k, S } = state, byTree = way === 'tree';
  const full = grown(plant(Z, n, w, params.leaf)), paint = painter({ ...input, state }), { box, back, flat } = paint, wide = classes || 1;
  const whole = { ...state, tree: full }, last = paint.field({ ...whole, last: null }), unit = classes ? 'of the rows are answered wrongly' : 'is the mean squared error', errorSays = (e) => (classes ? `${say(100 * e)} % ${unit}` : `${say(e)} ${unit}`);

  /* the question: where the neighbours agree least, all other columns at their mean */
  const q = placeOf(whole, paint, last, d, show, classes), asks = ready(q, 1, d, S, kind), seek = seeker(whole, k), notes = [];
  const have = seek.ask(asks, 0, -1, (e) => notes.push({ ...e, near: seek.near.slice(0, k), far: seek.far.slice(0, k) })), near = seek.near.slice(0, have), far = seek.far.slice(0, have), used = seek.looked();
  const zq = Float64Array.from(q, (v, j) => (v - S.mean[j]) / S.scale[j]), spot = [q[show[0]], flat ? null : q[show[1]]], mark = (h) => [{ x: spot[0], y: spot[1] ?? h ?? (box.y0 + box.y1) / 2, label: 'the question', tone: 'main' }];
  const order = rng.fork('order').order(n), asked = rng.fork('asked').some(n, Math.min(n, ASKED)), sizes = [];
  for (let m = Math.min(n, 2); m < n; m = Math.max(m + 1, Math.round(m * (n > 60 ? n / 2 : 30) ** (1 / 13)))) sizes.push(m);
  sizes.push(n);
  const picture = byTree ? drawTree(full, state, { columns, back }, notes.filter((e) => e.kind !== 'down').map((e) => e.node)) : null;
  const inner = byTree ? picture.inner.filter((i) => i < 63) : [], keepCut = thin(Math.max(1, inner.length), 34), cuts = inner.filter((_, i) => keepCut(i + 1));
  const downs = notes.filter((e) => e.kind === 'down').slice(0, Math.max(0, notes.findIndex((e) => e.kind === 'leaf'))), turns = notes.filter((e) => e.kind === 'open' || e.kind === 'shut'), keepTurn = thin(Math.max(1, turns.length), 36), backs = turns.filter((_, i) => keepTurn(i) || i === turns.length - 1);
  const groups = Math.min(n, 14), ks = n > 1 ? kList(n, k) : [], halves = ks.filter((v) => v <= Math.max(1, (n >> 1) - 1));
  const of = sizes.length + (byTree ? Math.max(1, cuts.length) + downs.length + 1 + Math.max(1, backs.length) : groups) + 1 + Math.max(1, ks.length);
  let step = 0, loss = blind(y, n, classes), distances = 0;

  /* rows are kept, more and more of them */
  const stored = new Uint8Array(n), curve = [];
  for (const [s, m] of sizes.entries()) {
    for (let i = s ? sizes[s - 1] : 0; i < m; i++) stored[order[i]] = 1;
    const rows = order.slice(0, m), part = m === n ? whole : { ...state, ...some(state, rows) }, pictured = m === n ? last : paint.field(part);
    if (n > 1) { const { lists } = m === n ? leftOut(whole, asked, [Math.min(k, n - 1)]) : leftOut(state, asked, [Math.min(k, m)], rows); loss = errorOf(lists[0], asked, state); }
    distances = m; curve.push(loss);
    const frame = {
      phase: 'store', step: step++, of, eq: 'error', put: { n: m, E: say(loss) }, values: { loss, distances },
      say: m < n ? `${m} rows are kept, nothing else is learned. With them ${errorSays(loss)}.` : `All ${n} rows are kept. Asked about rows that are left out one by one, ${errorSays(loss)}.`,
      views: { plane: { ...(s ? {} : { axes: paint.axes, none: 'not seen yet' }), ...planeOf(pictured), points: paint.points(stored, !s) }, 'series:rows': { title: 'Error by rows kept', x: sizes.slice(), lines: [{ label: classes ? 'share of wrong answers' : 'mean squared error', y: curve.slice(), tone: 'main' }], axes: { x: 'rows kept', y: classes ? 'wrong' : 'error' } } },
    };
    if (!s) Object.assign(frame.views, { bars: votes(near, far, 0), 'series:k': overK(0), 'series:parts': inParts(0), ...(byTree ? { tree: { title: 'The k-d tree', nodes: [{ id: 0, label: 'all rows', n }] } } : {}) });
    if (yield frame) { state.tree = byTree ? full : null; return pack(); }
  }

  if (byTree) {
    state.tree = full;
    /* the cuts */
    const shown = new Set([0]), nodes = (upTo) => picture.nodes.filter((e) => shown.has(e.id)).map((e) => (e.id > upTo && full.dim[e.id] >= 0 ? { ...e, label: `${e.n} rows` } : e));
    let done = 0;
    for (const i of cuts) {
      while (done < inner.length && inner[done] <= i) { shown.add(full.left[inner[done]]); shown.add(full.right[inner[done]]); done++; }
      const a = full.to[full.left[i]] - full.from[full.left[i]], b = full.to[full.right[i]] - full.from[full.right[i]];
      if (yield { phase: 'split', step: step++, of, eq: 'cut', put: { c: say(kind === 3 ? full.cut[i] : back(full.dim[i], full.cut[i])) }, say: `${a + b} rows are cut at ${picture.cutOf(i)}: ${a} to the left, ${b} to the right.`, values: { loss }, views: { plane: { lines: [...cutLines(full, i, paint, d, show, kind), ...answerLine(last)], ...(i ? {} : { lit: [] }) }, tree: { nodes: nodes(i), lit: [i] } } }) return pack();
    }
    if (!cuts.length) yield { phase: 'split', step: step++, of, say: `The ${n} rows fit into one leaf, or are all the same. There is nothing to cut.`, values: { loss } };
    /* down to the leaf of the question */
    const lines = [...cutLines(full, full.size, paint, d, show, kind), ...answerLine(last)], path = [0], seenRows = [];
    const leafAt = notes.findIndex((e) => e.kind === 'leaf'), leaf = notes[leafAt];
    for (const e of downs) {
      path.push(e.next);
      const j = full.dim[e.node], v = kind === 3 ? e.value : back(j, e.value), c = kind === 3 ? full.cut[e.node] : back(j, full.cut[e.node]);
      if (yield { phase: 'down', step: step++, of, eq: 'cut', put: { c: say(c), q_j: say(v) }, say: `The question has ${columns[j] ?? 'no length'} ${near4(v)}, the cut is at ${near4(c)}. It goes to the ${v < c ? 'left' : 'right'}, where ${full.to[e.next] - full.from[e.next]} rows are.`, values: { loss }, views: { plane: { lines, marks: mark() }, tree: { nodes: picture.nodes, lit: [e.next], path: path.slice() } } }) return pack();
    }
    const rowsOf = (i) => { for (let r = full.from[i]; r < full.to[i]; r++) seenRows.push(full.order[r]); };
    rowsOf(leaf.node);
    const first = seekIn(seenRows);
    if (yield { phase: 'down', step: step++, of, eq: 'distance', put: { k: first.have, r_k: say(real(first.far[first.have - 1], kind)) }, say: `${seenRows.length} rows are in this leaf. Their distances are measured. Number ${first.have} of the nearest is ${say(real(first.far[first.have - 1], kind))} away.`, values: { loss, distances: seenRows.length }, views: { plane: { marks: mark(), lit: paint.shown(seenRows), ...withLines(paint.reach(zq, reached(first)), lines) }, tree: { nodes: picture.nodes, lit: [leaf.node], path: path.slice() } } }) return pack();
    /* back up: which of the other sides can hold a nearer row? */
    const visited = new Set(path);
    let skipped = 0, b = 0;
    for (const [t, e] of turns.entries()) {
      const size = full.to[e.node] - full.from[e.node], shut = e.kind === 'shut';
      if (shut) skipped += size; else { visited.add(e.node); for (let i = notes.indexOf(e) + 1; i < notes.length; i++) { if (notes[i].kind === 'leaf') rowsOf(notes[i].node); if (notes[i].node !== undefined) visited.add(notes[i].node); if (notes[i].kind === 'open' || notes[i].kind === 'shut') break; } }
      if (backs[b] !== e) continue;
      b++;
      const now = seekIn(seenRows), low = real(e.low, kind), worst = real(e.worst, kind), few = e.have < k;
      const text = few ? `Only ${e.have} neighbours are found yet, so the other side with ${size} rows is opened too.` : shut ? `The other side is at least ${say(low)} away, neighbour ${k} only ${say(worst)}. Its ${size} rows are left out.` : `The other side is ${say(low)} away, nearer than neighbour ${k} with ${say(worst)}. Its ${size} rows are looked at.`;
      if (yield { phase: 'back', step: step++, of, eq: 'bound', put: { 'Delta(q, B)': say(low), r_k: say(worst) }, say: text, values: { loss, distances: seenRows.length }, views: { plane: { marks: mark(), lit: paint.shown(seenRows), ...withLines(paint.reach(zq, reached(now)), lines) }, tree: { lit: [e.node], path: [...visited].filter((i) => picture.nodes.some((v) => v.id === i)) } } }) return pack();
      if (t === turns.length - 1) break;
    }
    if (!backs.length) yield { phase: 'back', step: step++, of, say: 'There is no other side, so the walk ends here.', values: { loss, distances: seenRows.length } };
    distances = used;
  } else {
    for (let g = 1; g <= groups; g++) {
      const m = Math.round((g * n) / groups), now = seekIn(null, m), r = real(now.far[now.have - 1], kind);
      if (yield { phase: 'measure', step: step++, of, eq: 'distance', put: { m, r_k: say(r) }, say: `The distances to rows 1 to ${m} are measured. Of these, number ${now.have} of the nearest is ${say(r)} away.`, values: { loss, distances: m }, views: { plane: { marks: mark(), lit: paint.shown(now.near.slice(0, now.have)), ...withLines(paint.reach(zq, reached(now)), []) } } }) return pack();
    }
    distances = n;
  }

  /* the vote */
  const one = new Float64Array(wide);
  vote(near, far, have, state, one);
  const winner = classes ? best(one, 0, classes) : one[0], height = flat ? (classes ? winner : one[0]) : null;
  const links = near.length <= 40 ? Array.from(near, (r) => { const [a, b] = paint.at(r); return [spot[0], spot[1] ?? height, a, b, classes ? tone(y[r]) : 'main']; }) : null;
  const words = classes ? Array.from(one, (s, c) => [s, c]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 3).map(([s, c]) => `${paint.word(c)} ${say(100 * s)} %`).join(', ') : '';
  const share = byTree ? ` ${used} of ${n} distances were needed.` : '', who = have === 1 ? 'nearest' : `${have} nearest`, even = classes && Array.from(one).some((s, c) => c !== winner && s === one[winner]) ? ` A tie: ${paint.word(winner)} wins, it stands first.` : '';
  if (yield { phase: 'vote', step: step++, of, eq: classes ? 'vote' : 'mean', put: classes ? { k: have, 'hat p_c': say(one[winner]) } : { k: have, 'hat y': say(one[0]) }, say: classes ? `The ${who} ${have === 1 ? 'says' : 'say'}: ${words}.${even}${share}` : `The ${state.closer ? 'weighted mean' : 'mean'} of ${target} over the ${who} is ${say(one[0])}.${share}`, values: { loss, distances }, views: { plane: { marks: mark(height), lit: paint.shown(near), links, ...withLines(paint.reach(zq, reached({ have, far })), []) }, bars: votes(near, far, have), ...(byTree ? { tree: { lit: null } } : {}) } }) return pack();

  /* every k is tried on the same rows */
  let chosen = state.k;
  if (ks.length) {
    const { lists } = leftOut(whole, asked, ks), miss = lists.map((l) => errorOf(l, asked, state)), own = leftOut(whole, asked, ks, null, true).lists.map((l) => errorOf(l, asked, state)), parts = halves.length > 1 && asked.length > 1 ? partsOf(state, asked, halves, rng.fork('halves')) : [];
    let low = 0;
    for (let a = 1; a < ks.length; a++) if (miss[a] <= miss[low]) low = a;
    for (let a = 0; a < ks.length; a++) {
      const p = parts[a], more = p ? ` With other rows the answer would change by ${say(Math.sqrt(p.chance))}.` : '';
      if (yield { phase: 'choose', step: step++, of, eq: 'parts', put: { k: ks[a], 'E(k)': say(miss[a]) }, say: `With k = ${ks[a]}, ${errorSays(miss[a])}.${more}`, values: { loss }, views: { ...(a ? {} : { plane: { links: null, lit: [], marks: [], rings: null, lines: answerLine(last) } }), 'series:k': overK(a + 1, miss, own), 'series:parts': inParts(Math.min(a + 1, parts.length), parts) } }) return pack();
    }
    if (params.pick) { chosen = ks[low]; loss = miss[low]; }
    state.k = chosen;
    const after = chosen === k ? last : paint.field({ ...whole, k: chosen, last: null });
    yield { phase: 'done', step: step++, of, eq: 'error', put: { n, E: say(loss) }, say: params.pick ? `k = ${chosen} has the smallest error and is kept: ${errorSays(loss)}.` : ks[low] === chosen || miss[low] === miss[ks.indexOf(chosen)] ? `k = ${chosen} is as good as the best one: ${errorSays(loss)}.` : `With k = ${chosen}, ${errorSays(loss)}. The smallest error, ${say(classes ? 100 * miss[low] : miss[low])}${classes ? ' %' : ''}, belongs to k = ${ks[low]}.`, values: { loss, distances }, views: { plane: planeOf(after), 'series:k': { at: chosen } } };
  } else {
    yield { phase: 'choose', step: step++, of, say: 'With a single row there is nothing to compare: it answers every question.', values: { loss } };
    yield { phase: 'done', step: step++, of: Math.max(of, step), say: 'One row is kept, and it gives every answer.', values: { loss, distances } };
  }
  return pack();

  function planeOf(f) { return f.field ? { field: f.field } : { lines: [f.answer] }; }
  function answerLine(f) { return f.answer ? [f.answer] : []; }
  function withLines({ lines = [], rings = null }, more) { return { lines: [...(more.length ? more : answerLine(last)), ...lines], rings }; }
  function reached({ have: m, far: f }) { return m < Math.min(k, n) ? Infinity : real(f[m - 1], kind); }
  /** The k nearest among some rows only, or among the first m. */
  function seekIn(list, m = 0) { const s = seeker({ ...state, tree: null }, k, list ?? Int32Array.from({ length: m }, (_, i) => i)), h = s.ask(asks, 0); return { near: s.near, far: s.far, have: h }; }
  function votes(list, dist, m) {
    if (classes) { const s = new Float64Array(classes); if (m) vote(list, dist, m, state, s); return { title: 'The vote', limit: 1, items: Array.from({ length: Math.min(classes, 24) }, (_, c) => ({ label: paint.word(c), value: s[c], tone: tone(c) })) }; }
    const s = new Float64Array(1); if (m) vote(list, dist, m, state, s);
    return { title: `${target} of the nearest rows`, items: [...Array.from({ length: Math.min(k, n, 12) }, (_, i) => ({ label: `neighbour ${i + 1}`, value: m ? y[list[i]] : 0, tone: 'a' })), { label: 'their mean', value: s[0], tone: 'main' }] };
  }
  function overK(m, miss = [], own = []) {
    return { title: 'Error by k', x: ks.length ? ks : [1], lines: [{ label: 'rows left out', y: miss.slice(0, m), tone: 'main' }, { label: 'rows that may ask themselves', y: own.slice(0, m), tone: 'quiet', dash: true }], axes: { x: 'k', y: classes ? 'wrong' : 'error' }, at: Math.min(state.k, ks.length ? ks[ks.length - 1] : 1) };
  }
  function inParts(m, parts = []) {
    return { title: 'Two parts of error', x: halves.length ? halves : [1], lines: [{ label: 'all of it', y: parts.slice(0, m).map((p) => p.all), tone: 'main' }, { label: 'variance: changes with the rows', y: parts.slice(0, m).map((p) => p.chance), tone: 'b' }, { label: 'bias and noise: the rest', y: parts.slice(0, m).map((p) => p.rest), tone: 'a' }], axes: { x: 'k', y: 'squared error' } };
  }
}
const near4 = (v) => say(v, Math.abs(v) < 1 ? 3 : 4);
// only some of the rows, as a store of its own
function some({ Z, y, w, k, leaf }, rows) {
  const m = rows.length, P = new Float64Array(m * w), t = new Float64Array(m);
  for (let i = 0; i < m; i++) { t[i] = y[rows[i]]; for (let j = 0; j < w; j++) P[i * w + j] = Z[rows[i] * w + j]; }
  return { Z: P, y: t, n: m, k: Math.min(k, m), tree: grown(plant(P, m, w, leaf)), last: null };
}
// a place in the plane where the answer hangs in the balance
function placeOf(state, { box, flat }, { field, answer }, d, show, classes) {
  const q = Float64Array.from(state.S.mean), middle = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  if (answer) { let at = 80, most = -1; for (let i = 20; i < 140; i++) { const s = Math.abs(answer.points[i + 3][1] - answer.points[i - 3][1]); if (s > most) { most = s; at = i; } } q[0] = answer.points[at][0]; return q; }
  const { w, h, p, v } = field;
  let least = Infinity, spot = middle;
  for (let r = 1; r < h - 1; r++) for (let c = 1; c < w - 1; c++) {
    const i = r * w + c, x = box.x0 + ((c + 0.5) / w) * (box.x1 - box.x0), y = box.y0 + ((r + 0.5) / h) * (box.y1 - box.y0), far = Math.hypot((x - middle[0]) / (box.x1 - box.x0), flat ? 0 : (y - middle[1]) / (box.y1 - box.y0));
    const calm = classes ? p[i] : -Math.hypot(v[i + 1] - v[i - 1], v[i + w] - v[i - w]), score = calm + (classes ? 0.25 * far : 0);
    if (score < least) { least = score; spot = [x, y]; }
  }
  q[show[0]] = spot[0];
  if (!flat) q[show[1]] = spot[1];
  return q;
}

export default {
  slug: 'k-nearest-neighbours',
  task: 'classification',
  needs: { y: 'either', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'k', label: 'Neighbours', sign: 'k', kind: 'whole', min: 1, max: MOST, step: 1, def: 5, say: 'How many of the nearest rows are asked.' },
    { id: 'pick', label: 'Take the best k', kind: 'switch', def: false, say: 'Every k is tried on rows that are left out, and the one with the smallest error is kept.' },
    { id: 'weights', label: 'Weight of a vote', sign: 'w', kind: 'choice', choices: [['equal', 'All the same'], ['distance', 'Nearer counts more']], def: 'equal', say: 'Nearer counts more: a row at half the distance has twice the weight.' },
    { id: 'measure', label: 'Distance', sign: '\\delta', kind: 'choice', choices: [['euclid', 'Straight line'], ['manhattan', 'Along the streets'], ['chebyshev', 'Greatest difference'], ['cosine', 'Angle']], def: 'euclid', say: 'What near means. It changes who the neighbours are.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it the column with the greatest numbers decides who is near.' },
    { id: 'leaf', label: 'Rows in a leaf', kind: 'whole', min: 1, max: 100, step: 1, def: 10, ways: ['tree'], say: 'The tree stops cutting when a box has this many rows or fewer. The answers stay the same.' },
  ],
  ways: [
    { id: 'tree', label: 'K-d tree', say: 'A tree of cuts leaves out the rows that cannot be near.' },
    { id: 'brute', label: 'Every distance', say: 'The question is compared with every row that is kept.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, look, classes }) {
    const w = d + 2, deep = Math.log2(n / params.leaf + 2), asked = Math.min(n, ASKED), ks = params.pick || look ? KS.length : 1, cells = Math.min(2400, 7e8 / (n * d));
    const ask = (many) => many * n * (1.6 * w + 4), votesOf = (many) => many * ks * (40 + 4 * MOST + 4 * (classes || 1));
    return {
      ops: n * d * 12 + 6 * n * w * deep + ask(asked) + votesOf(asked) + (look ? 20 * ask(300) + 5 * ask(cells) + 30 * votesOf(300) + 3e7 : 0) + 1e6,
      bytes: 8 * n * (4 * d + 3) + 80 * (4 * n / params.leaf + 4) + 24 * n + 8 * asked * ks * (classes || 1) + 4e6 + (look ? 2e7 + 400 * n : 0),
    };
  },
  grads: 'none: the rows are kept as they are, no number is fitted to them, so there is no slope to follow',
  train,
  predict,
  proba: (state, X, n) => (state.classes ? answers(state, X, n).slice() : new Float64Array(0)),
  /** How many distances a question takes, measured on some of the rows. */
  score(state, { X, n, d }) {
    const m = Math.min(n, 200);
    if (!m) return {};
    const Q = ready(X, m, d, state.S, state.kind), s = seeker(state, Math.min(state.k, state.n));
    for (let i = 0; i < m; i++) s.ask(Q, i * state.w);
    return { looked: s.looked() / m };
  },
  scoreNames: { looked: { label: 'Distances for one question', better: 'down', form: 'number' } },
  save: ({ X, y, n, d, kind, classes, closer, k, S, leaf, way }) => ({ rows: Array.from(X), answers: Array.from(y), n, d, measure: MEASURES[kind], classes, closer, k, mean: Array.from(S.mean), scale: Array.from(S.scale), leaf, way }),
  load: ({ rows, answers: y, n, d, measure, classes, closer, k, mean, scale, leaf, way }) => {
    const kind = MEASURES.indexOf(measure), S = { mean: Float64Array.from(mean), scale: Float64Array.from(scale) }, X = Float64Array.from(rows), w = kind === 3 ? d + 1 : d, Z = ready(X, n, d, S, kind);
    return { X, Z, y: Float64Array.from(y), n, d, w, kind, classes, closer, k, S, leaf, way, tree: way === 'tree' ? grown(plant(Z, n, w, leaf)) : null, last: null };
  },
};
