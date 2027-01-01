// Growing of one tree, for every model that is made of trees. Cuts are found exactly (every column is sorted once, the order is kept while
// the rows are dealt to the children) or with a histogram of at most 256 bins for each column (large data).
//
//   const table = tableOf(X, n, d, { bins: 0 })            once for all trees over the same rows. bins: 0 exact, 2 … 256 histogram
//                                                          tableSteps(…) is the same as a generator that yields after each column
//   const tree = grow(table, target, options)              one tree, at once
//   const g = grower(table, target, options)               the same cut by cut: g.step() → { id, feature, cut, gain, left, right } or null at the end,
//                                                          g.tree() the tree so far, g.rows(id) the row numbers in a node, g.why[id] why a node is a leaf,
//                                                          g.leafOf(X) → Int32Array: the leaf of all n rows, known for the rows in the tree, walked for those left out,
//                                                          g.try(id, (column, low, high, gain) => …) every cut of every column of a node that is not cut yet
//   target   { kind: 'gini' | 'entropy', y, classes, w? }  y: class numbers. The node keeps the shares of the classes
//            { kind: 'squared' | 'absolute', y, w? }       y: numbers. The node keeps the mean or the median ('absolute' needs bins: 0)
//            { kind: 'newton', g, h, w? }                  first and second derivative of a loss for each row. The node keeps −T(G) / (H + lambda)
//            w: weight of each row (default 1). Rows of weight 0 are left out, so the counts of a bootstrap sample are weights
//   options  depth ∞ · leaves ∞ · split 2 (rows a node needs to be cut) · leaf 1 (rows each child needs) · weight 0 (Σw, or Σh for newton, each child needs)
//            gain 0 (what a cut must bring at least; newton: more than this) · order 'depth' | 'level' | 'best' (best: the cut with the greatest gain first, default
//            when leaves is set) · columns: how many random columns each cut may look at (needs rng) · only: list of columns the whole tree may use
//            cuts 'best' | 'random' (one random cut for each column, needs rng) · lambda 0, alpha 0 (newton: the L2 and L1 penalty on a leaf) · rng
//   gain     what the cut takes from the sum over the rows: Σw·impurity before − after (bits for entropy, squared error, absolute error);
//            newton: T(GL)²/(HL+λ) + T(GR)²/(HR+λ) − T(G)²/(H+λ), without the factor ½. Equal gains: the first column and the lowest cut win
//   g.waiting() → [{ id, gain }] with order 'best': the leaves that may be cut next · g.next() → the node that the next step looks at, or −1
//   g.count(id) rows in a node · g.misses(id) rows of a node that are not of its largest class · g.size nodes so far
//   tree     { d, size, width, feature (−1: leaf), cut, left, right, parent, depth, n (rows), weight, impurity (mean of the node), gain, value (size × width) }
//            a row goes left when x[feature] <= cut. Children are made in pairs: right = left + 1. Node 0 is the root. value may be overwritten
//   leavesOf(tree, X, n) → Int32Array    the leaf of every row · answersOf(tree, X, n) → Float64Array (n × width) · addAnswers(tree, X, n, out, factor)
//   importanceOf(tree) → Float64Array(d) shares of the gain that came from each column
//   pruningPath(tree) → steps of cost-complexity pruning · prune(tree, alpha) → a smaller tree · packTree(tree, { full, short }), openTree(json)

import { someRows } from '../../core/fit.js';

/* ── the table: sorted order or bins ── */

/** What all trees over the same rows share. X is never changed. */

export function tableOf(X, n, d, options) { const work = tableSteps(X, n, d, options); for (;;) { const { done, value } = work.next(); if (done) return value; } }
/** The same as a generator that stops after every column, for large data: const table = yield* …, or next() until done. */
export function* tableSteps(X, n, d, { bins = 0 } = {}) {
  const col = new Float64Array(n);
  if (!bins) {
    const rank = new Int32Array(n * d), order = new Int32Array(n * d), values = [];
    for (let j = 0; j < d; j++) {
      for (let i = 0, p = j; i < n; i++, p += d) col[i] = X[p];
      const u = distinct(Float64Array.from(col).sort()), at = j * n, start = new Int32Array(u.length + 1);
      for (let i = 0; i < n; i++) { const r = place(u, col[i]); rank[at + i] = r; start[r + 1]++; }
      for (let r = 1; r <= u.length; r++) start[r] += start[r - 1];
      for (let i = 0; i < n; i++) order[at + start[rank[at + i]]++] = i;
      values.push(u);
      yield j + 1;
    }
    return { n, d, bins: 0, rank, order, values };
  }
  const most = Math.max(2, Math.min(256, bins)), code = new Uint8Array(n * d), count = new Int32Array(d), low = new Float64Array(d * most).fill(Infinity), high = new Float64Array(d * most).fill(-Infinity);
  const step = Math.max(1, Math.floor(n / 200000)), seen = step > 1 ? someRows(n, Math.floor(n / step)) : null;                    // the edges come from at most 400,000 rows
  for (let j = 0; j < d; j++) {
    for (let i = 0, p = j; i < n; i++, p += d) col[i] = X[p];
    const some = seen ? Float64Array.from(seen, (i) => col[i]) : Float64Array.from(col), m = some.length;
    some.sort();
    let edges = distinct(some);                                        // the greatest value of each bin but the last
    if (edges.length > most) { const list = []; for (let b = 1; b < most; b++) { const v = some[Math.ceil((b * m) / most) - 1]; if (v !== list[list.length - 1] && v < some[m - 1]) list.push(v); } edges = Float64Array.from(list); } else edges = edges.subarray(0, edges.length - 1);
    const at = j * n, lo = j * most;
    count[j] = edges.length + 1;
    for (let i = 0; i < n; i++) {
      const v = col[i], c = place(edges, v);
      code[at + i] = c;
      if (v < low[lo + c]) low[lo + c] = v;
      if (v > high[lo + c]) high[lo + c] = v;
    }
    yield j + 1;
  }
  return { n, d, bins: most, code, count, low, high };
}
function distinct(sorted) {
  let k = 0;
  for (let i = 0; i < sorted.length; i++) if (i === 0 || sorted[i] !== sorted[k - 1]) sorted[k++] = sorted[i];
  return sorted.slice(0, k);
}
// the first place whose value is not below v
function place(u, v) {
  let a = 0, b = u.length;
  while (a < b) { const m = (a + b) >> 1; if (u[m] < v) a = m + 1; else b = m; }
  return a;
}
// the middle between two values, never the upper one
const between = (a, b) => { const t = a / 2 + b / 2; return t < b && t >= a ? t : a; };

/* ── the grower ── */

const LOG2 = Math.LN2, SMALL = 48;
const soft = (G, alpha) => (alpha ? Math.sign(G) * Math.max(0, Math.abs(G) - alpha) : G);

export function grower(table, target, { depth: deepest = Infinity, leaves = Infinity, split = 2, leaf = 1, weight: light = 0, gain: least = 0, order: how = leaves < Infinity ? 'best' : 'depth', columns = Infinity, only = null, cuts = 'best', lambda = 0, alpha = 0, rng = null } = {}) {
  const { n, d, bins } = table, { kind } = target, sorts = kind === 'gini' || kind === 'entropy', newton = kind === 'newton', away = kind === 'absolute';
  if (away && bins) throw new Error('The absolute error needs a table with bins: 0.');
  const K = sorts ? target.classes : 0, width = sorts ? K : 1, pool = only ? Int32Array.from(only) : Int32Array.from({ length: d }, (_, j) => j), look = Math.max(1, Math.min(pool.length, Math.round(Math.min(columns, pool.length))));
  const some = look < pool.length, chance = cuts === 'random';
  if ((some || chance) && !rng) throw new Error('Random columns or cuts need rng.');

  // the rows that count, their weights and targets
  const w = new Float64Array(n), inside = new Uint8Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) { const v = target.w ? target.w[i] : 1; if (v > 0) { w[i] = v; inside[i] = 1; m++; } }
  const y = sorts ? Int32Array.from(target.y) : null, real = sorts || newton ? null : target.y;
  let g = null, h = null, base = 0;
  if (newton) { g = Float64Array.from(target.g); h = Float64Array.from(target.h); if (target.w) for (let i = 0; i < n; i++) { g[i] *= w[i]; h[i] *= w[i]; } }
  else if (!sorts && !away) {
    let W = 0;
    for (let i = 0; i < n; i++) { base += w[i] * real[i]; W += w[i]; }
    base = W > 0 ? base / W : 0; h = w; g = new Float64Array(n);        // centred, so that a large mean costs no digits
    for (let i = 0; i < n; i++) g[i] = w[i] * (base - real[i]);
  }

  // where the rows of each node are: a piece [from, to) of `list` (bins), or the same piece of the order of every column (exact)
  const list = new Int32Array(bins ? m : m * d), side = new Uint8Array(n), spare = new Int32Array(m);
  if (bins) { for (let i = 0, k = 0; i < n; i++) if (inside[i]) list[k++] = i; }
  else if (m === n) list.set(table.order);
  else { const all = table.order; for (let p = 0, k = 0; p < all.length; p++) if (inside[all[p]]) list[k++] = all[p]; }
  const rank = table.rank, values = table.values, code = table.code;

  const F = [], C = [], L = [], R = [], P = [], D = [], N = [], W = [], I = [], A = [], V = [], from = [], to = [], why = [], blocks = [];
  const open = [];                                                     // nodes that may still be cut
  const found = [];                                                    // their best cut, in the order 'best'
  const SL = new Float64Array(K), SR = new Float64Array(K), all = new Float64Array(K);
  let G = 0, H = 0, total = 0, S = 0;                                  // sums of the node in hand
  let best = null, tiny = 0;
  const xlx = sorts && kind === 'entropy' ? makeXlx(w, n) : null;
  const med = away ? makeMedian(real, w, n) : null;

  function add(parent, a, b, p) {                                      // a new node over the rows at [a, b) of the order of column p (p = 0 for bins)
    const id = F.length, at = bins ? 0 : p * m, m0 = at + a, m1 = at + b;
    let weight = 0, impurity = 0, pure = false;
    if (sorts) {
      all.fill(0);
      for (let i = m0; i < m1; i++) { const r = list[i]; all[y[r]] += w[r]; weight += w[r]; }
      let s = 0, kinds = 0;
      for (let c = 0; c < K; c++) if (all[c] > 0) { const q = all[c] / weight; kinds++; s += kind === 'gini' ? q * q : q * Math.log(q); }
      pure = kinds < 2; impurity = pure ? 0 : kind === 'gini' ? 1 - s : -s / LOG2;
      for (let c = 0; c < K; c++) V.push(weight > 0 ? all[c] / weight : 0);
    } else if (newton) {
      let sg = 0;
      for (let i = m0; i < m1; i++) { const r = list[i]; sg += g[r]; weight += h[r]; }
      const t = soft(sg, alpha), under = weight + lambda;
      V.push(under > 0 ? -t / under || 0 : 0); impurity = under > 0 && weight > 0 ? (-0.5 * t * t) / under / weight : 0;
    } else {
      let low = Infinity, top = -Infinity, sum = 0;
      for (let i = m0; i < m1; i++) { const r = list[i], v = real[r]; weight += w[r]; sum += w[r] * (v - base); if (v < low) low = v; if (v > top) top = v; }
      pure = !(low < top);
      const mid = pure ? low : away ? med.middle(list, m0, m1, weight) : base + sum / weight;
      if (!pure) { for (let i = m0; i < m1; i++) { const r = list[i], e = real[r] - mid; impurity += w[r] * (away ? Math.abs(e) : e * e); } impurity /= weight; }
      V.push(mid);
    }
    F.push(-1); C.push(0); L.push(-1); R.push(-1); P.push(parent); D.push(parent < 0 ? 0 : D[parent] + 1); N.push(b - a); W.push(weight); I.push(impurity); A.push(0); from.push(a); to.push(b); blocks.push(null);
    why.push(pure ? 'pure' : D[id] >= deepest ? 'deep' : b - a < split || b - a < 2 * leaf ? 'small' : weight < 2 * light ? 'light' : null);
    return id;
  }

  /* one column of one node. Each scan calls see() for every cut that is allowed; a cut lies between the codes a and b */
  let trace = null, J = 0;
  const see = (gain, a, b, rows) => {
    if (trace) trace(J, a, b, gain);
    if (best === null) best = { feature: J, a, b, gain, rows };
    else if (gain > best.gain + Math.max(1e-10 * Math.abs(best.gain), tiny)) { best.feature = J; best.a = a; best.b = b; best.gain = gain; best.rows = rows; }
  };
  const gainOf = (GL, HL) => {
    const GR = G - GL, HR = H - HL;
    if (!lambda && !alpha) { if (!(HL > 0) || !(HR > 0)) return 0; const t = GL * H - G * HL; return (t / H) * (t / HL / HR); }
    const a = HL + lambda, b = HR + lambda, c = H + lambda;
    return (a > 0 ? soft(GL, alpha) ** 2 / a : 0) + (b > 0 ? soft(GR, alpha) ** 2 / b : 0) - (c > 0 ? soft(G, alpha) ** 2 / c : 0);
  };
  const gainOfClasses = (WL, left, right) => {
    const WR = total - WL;
    let s = 0;
    if (xlx) { for (let c = 0; c < K; c++) s += xlx(left[c]) + xlx(right[c]); return (s - xlx(WL) - xlx(WR) - S) / LOG2; }
    let t = 0;
    for (let c = 0; c < K; c++) { s += left[c] * left[c]; t += right[c] * right[c]; }
    return s / WL + t / WR - S;
  };

  // the rows at [at + a, at + b) of `list` stand in the order of column j, rank[rk + row] is the code of a value
  function scan(j, list, rank, rk, at, a, b) {
    const end = at + b - 1;
    let now = rank[rk + list[at + a]];
    const last = rank[rk + list[end]];
    if (now === last) return false;
    J = j;
    if (chance) { oneCut(j, a, b, now, last); return true; }
    let count = 0;
    const size = b - a, stop = size - leaf;
    if (sorts) {
      SL.fill(0); for (let c = 0; c < K; c++) SR[c] = all[c];
      let WL = 0, l = 0, r = 0;
      const plain = !xlx;
      if (plain) for (let c = 0; c < K; c++) r += SR[c] * SR[c];
      for (let i = at + a; i < end; i++) {
        const row = list[i], v = w[row], c = y[row];
        if (plain) { l += v * (2 * SL[c] + v); r += v * (v - 2 * SR[c]); }
        SL[c] += v; SR[c] -= v; WL += v; count++;
        const next = rank[rk + list[i + 1]];
        if (next === now) continue;
        if (count > stop) break;
        if (count >= leaf && WL >= light && total - WL >= light) see(plain ? l / WL + r / (total - WL) - S : gainOfClasses(WL, SL, SR), now, next, count);
        now = next;
      }
    } else if (away) {
      med.begin();
      for (let i = at + a; i < end; i++) {
        med.move(list[i]); count++;
        const next = rank[rk + list[i + 1]];
        if (next === now) continue;
        if (count > stop) { for (let q = i + 1; q < end; q++) med.move(list[q]); break; }
        if (count >= leaf && med.weight() >= light && total - med.weight() >= light) see(S - med.cost(), now, next, count);
        now = next;
      }
      med.move(list[end]); med.turn();                                 // now everything is on the left: the two sides change their names
    } else {
      let GL = 0, HL = 0;
      const plain = !lambda && !alpha && !trace;
      let top = best === null ? -Infinity : best.gain + Math.max(1e-10 * Math.abs(best.gain), tiny);
      for (let i = at + a; i < end; i++) {
        const row = list[i];
        GL += g[row]; HL += h[row]; count++;
        const next = rank[rk + list[i + 1]];
        if (next === now) continue;
        if (count > stop) break;
        if (count >= leaf && HL >= light && H - HL >= light) {
          let gain;
          if (plain) { const HR = H - HL, t = GL * H - G * HL; gain = HL > 0 && HR > 0 ? (t / H) * (t / HL / HR) : 0; } else gain = gainOf(GL, HL);
          if (gain > top || trace) { see(gain, now, next, count); top = best.gain + Math.max(1e-10 * Math.abs(best.gain), tiny); }
        }
        now = next;
      }
    }
    return true;
  }
  function oneCut(j, a, b, first, last) {                              // one cut at a random place between the least and the greatest value
    const u = values[j], t = u[first] + rng.next() * (u[last] - u[first]), at = j * m, rk = j * n;
    let p = a, WL = 0, GL = 0, HL = 0;
    if (sorts) { SL.fill(0); for (let c = 0; c < K; c++) SR[c] = all[c]; }
    if (away) med.begin();
    while (p < b) {
      const row = list[at + p];
      if (u[rank[rk + row]] > t || rank[rk + row] === last) break;
      if (sorts) { SL[y[row]] += w[row]; SR[y[row]] -= w[row]; WL += w[row]; } else if (away) med.move(row); else { GL += g[row]; HL += h[row]; }
      p++;
    }
    const count = p - a, left = sorts ? WL : away ? med.weight() : HL;
    if (count >= leaf && b - p >= leaf && left >= light && (away || sorts ? total : H) - left >= light) {
      see(sorts ? gainOfClasses(WL, SL, SR) : away ? S - med.cost() : gainOf(GL, HL), rank[rk + list[at + p - 1]], rank[rk + list[at + p]], count);
      if (best.feature === j && best.rows === count) best.at = t; else if (best.feature !== j) return;
    }
    if (away) { for (; p < b; p++) med.move(list[at + p]); med.turn(); }
  }

  const mini = new Int32Array(bins ? SMALL : 0), codes = new Int32Array(bins ? n : 0);
  function few(j, a, b) {                                              // a handful of rows in bins: sorted on the spot, quicker than walking over every bin
    const at = j * n, size = b - a;
    for (let i = 0; i < size; i++) { const row = list[a + i], c = code[at + row]; let q = i; codes[row] = c; while (q > 0 && codes[mini[q - 1]] > c) { mini[q] = mini[q - 1]; q--; } mini[q] = row; }
    return scan(j, mini, codes, 0, 0, 0, size);
  }

  /* histograms: for each bin the sums and, last, the number of rows */
  const stride = sorts ? K + 1 : 3, most = bins || 1, one = bins ? new Float64Array(most * stride) : null, keepAll = bins > 0 && !some && !chance, room = Math.floor(48e6 / (8 * d * most * stride));
  const idle = [], gg = bins && !sorts ? new Float64Array(m) : null, hh = bins ? new Float64Array(m) : null, yy = bins && sorts ? new Int32Array(m) : null;
  let used = 0;
  const gather = (a, b) => { for (let i = a; i < b; i++) { const r = list[i]; if (sorts) { yy[i] = y[r]; hh[i] = w[r]; } else { gg[i] = g[r]; hh[i] = h[r]; } } };
  function fill(j, a, b, to, off) {
    const at = j * n;
    if (sorts) for (let i = a; i < b; i++) { const p = off + code[at + list[i]] * stride; to[p + yy[i]] += hh[i]; to[p + K]++; }
    else for (let i = a; i < b; i++) { const p = off + code[at + list[i]] * 3; to[p] += gg[i]; to[p + 1] += hh[i]; to[p + 2]++; }
  }
  function bars(j, bin, off, rows) {
    const k = table.count[j], o = j * most, low = table.low, high = table.high;
    let first = 0, last = k - 1;
    while (first < k && bin[off + first * stride + stride - 1] === 0) first++;
    while (last > first && bin[off + last * stride + stride - 1] === 0) last--;
    if (first >= last) return false;
    J = j;
    let stopAt = last, t = 0;
    if (chance) { const u = low[o + first], v = high[o + last]; t = u + rng.next() * (v - u); stopAt = first; while (stopAt < last && high[o + stopAt] <= t) stopAt++; if (stopAt > first) stopAt--; }
    let count = 0, WL = 0, GL = 0, HL = 0;
    if (sorts) { SL.fill(0); for (let c = 0; c < K; c++) SR[c] = all[c]; }
    for (let q = first; q < last; q++) {
      const p = off + q * stride, c0 = bin[p + stride - 1];
      if (c0 === 0) continue;
      count += c0;
      if (sorts) for (let c = 0; c < K; c++) { const v = bin[p + c]; if (v !== 0) { SL[c] += v; SR[c] -= v; WL += v; } } else { GL += bin[p]; HL += bin[p + 1]; }
      if (rows - count < leaf) break;
      if (chance && q < stopAt && nextFull(bin, off, q, last) <= stopAt) continue;
      const left = sorts ? WL : HL;
      if (count >= leaf && left >= light && (sorts ? total : H) - left >= light) see(sorts ? gainOfClasses(WL, SL, SR) : gainOf(GL, HL), q, nextFull(bin, off, q, last), count);
      if (chance) break;
    }
    return true;
  }
  const nextFull = (bin, off, q, last) => { let r = q + 1; while (r < last && bin[off + r * stride + stride - 1] === 0) r++; return r; };
  function block(id, a, b) {
    const space = idle.pop() ?? (used++, new Float64Array(d * most * stride));
    space.fill(0); gather(a, b);
    for (const j of pool) fill(j, a, b, space, j * most * stride);
    blocks[id] = space;
  }
  const free = (id) => { if (blocks[id]) { idle.push(blocks[id]); blocks[id] = null; } };

  function search(id) {                                                // the best cut of a node, or null
    const a = from[id], b = to[id];
    best = null; total = W[id]; G = 0; H = 0; S = 0;
    tiny = newton ? 0 : 1e-13 * total * I[id];
    if (sorts) { for (let c = 0; c < K; c++) all[c] = 0; for (let i = a; i < b; i++) { const r = list[i]; all[y[r]] += w[r]; } for (let c = 0; c < K; c++) S += xlx ? xlx(all[c]) : all[c] * all[c]; S = xlx ? S - xlx(total) : S / total; }
    else if (away) { S = total * I[id]; med.load(list, a, b); } else for (let i = a; i < b; i++) { const r = list[i]; G += g[r]; H += h[r]; }
    if (keepAll && b - a > most && (blocks[id] || used - idle.length < room)) {
      if (!blocks[id]) block(id, a, b);
      for (const j of pool) bars(j, blocks[id], j * most * stride, b - a);
    } else {
      const tiny = bins > 0 && !chance && b - a <= SMALL;
      if (bins && !tiny) gather(a, b);
      let seen = 0, useful = 0;
      for (let k = 0; k < pool.length; k++) {
        if (some) { if (seen >= look && useful > 0) break; const q = k + rng.int(pool.length - k), t = pool[k]; pool[k] = pool[q]; pool[q] = t; }
        seen++;
        const j = pool[k];
        if (tiny) { if (few(j, a, b)) useful++; } else if (bins) { const size = table.count[j] * stride; one.fill(0, 0, size); fill(j, a, b, one, 0); if (bars(j, one, 0, b - a)) useful++; } else if (scan(j, list, rank, j * n, j * m, a, b)) useful++;
      }
    }
    if (away) med.clear(list, a, b);
    if (best === null) { why[id] = 'same'; return null; }
    const enough = newton ? best.gain > least : best.gain >= least - Math.max(tiny, 1e-12 * Math.abs(least));
    if (!enough) { why[id] = 'poor'; return null; }
    if (!newton && best.gain < 0) best.gain = 0;                       // rounding only: the gain of a cut is never negative
    return best;
  }

  function cutAt(id, cut) {                                            // deals the rows to two children
    const a = from[id], b = to[id], mid = a + cut.rows, j = cut.feature;
    let value;
    if (bins) {
      const at = j * n, o = j * most;
      let l = a, r = 0;
      for (let i = a; i < b; i++) { const row = list[i]; if (code[at + row] <= cut.a) list[l++] = row; else spare[r++] = row; }
      list.set(spare.subarray(0, r), l);
      value = between(table.high[o + cut.a], table.low[o + cut.b]);
    } else value = cut.at ?? between(values[j][cut.a], values[j][cut.b]);
    const left = add(id, a, mid, bins ? 0 : j), right = add(id, mid, b, bins ? 0 : j);
    F[id] = j; C[id] = value; L[id] = left; R[id] = right; A[id] = cut.gain; why[id] = null;
    if (!bins && d > 1) {                                              // the order of every other column is split too, and stays sorted
      const at = j * m, back = why[left] === null || why[right] === null;
      if (back) {
        for (let i = at + a; i < at + mid; i++) side[list[i]] = 1;
        for (let i = at + mid; i < at + b; i++) side[list[i]] = 0;
        for (const q of pool) if (q !== j) deal(q * m + a, q * m + b);
        if (only && pool.indexOf(0) < 0 && j !== 0) deal(a, b);
      } else if (j !== 0) { for (let i = a; i < b; i++) list[i] = list[at + i]; }
    }
    if (blocks[id]) {
      const small = mid - a <= b - mid ? left : right, big = small === left ? right : left;
      if (why[big] === null && N[big] > most && used - idle.length < room) {
        block(small, from[small], to[small]);
        const A0 = blocks[id], B0 = blocks[small];
        for (let i = 0; i < A0.length; i++) A0[i] -= B0[i];            // what the small child does not have belongs to the large one
        blocks[big] = A0; blocks[id] = null;
        if (why[small] !== null || N[small] <= most) free(small);
      } else free(id);
    }
    return { id, feature: j, cut: value, gain: cut.gain, left, right };
  }
  function deal(a, b) {
    let l = a, r = 0;
    for (let i = a; i < b; i++) { const row = list[i], s = side[row]; list[l] = row; spare[r] = row; l += s; r += 1 - s; }
    for (let i = 0; i < r; i++) list[l + i] = spare[i];
  }

  const ready = (id) => { if (why[id] !== null) return; if (how !== 'best') { open.push(id); return; } const cut = search(id); free(id); if (cut) { open.push(id); found[id] = cut; } };
  if (m > 0) ready(add(-1, 0, m, 0));
  let head = 0, ends = 1;
  return {
    why,
    get size() { return F.length; },
    step() {
      while (ends < leaves) {
        let id, cut;
        if (how === 'best') {
          if (!open.length) return null;
          let p = 0;
          for (let i = 1; i < open.length; i++) if (found[open[i]].gain > found[open[p]].gain || (found[open[i]].gain === found[open[p]].gain && open[i] < open[p])) p = i;
          [id] = open.splice(p, 1); cut = found[id]; found[id] = undefined;
        } else {
          if (head >= open.length) return null;
          id = how === 'level' ? open[head++] : open.pop();
          cut = search(id);
          if (!cut) { free(id); continue; }
        }
        const out = cutAt(id, cut);
        ends++;
        if (how === 'depth') { ready(out.right); ready(out.left); } else { ready(out.left); ready(out.right); }
        return out;
      }
      for (const id of how === 'level' ? open.slice(head) : open) why[id] ??= 'full';
      return null;
    },
    rows: (id) => list.slice(from[id], to[id]),
    leafOf(X) {
      const out = new Int32Array(n).fill(-1);
      for (let t = 0; t < F.length; t++) if (F[t] < 0) for (let i = from[t]; i < to[t]; i++) out[list[i]] = t;
      if (m < n) for (let i = 0; i < n; i++) if (out[i] < 0) { let t = 0; while (F[t] >= 0) t = L[t] + (X[i * d + F[t]] <= C[t] ? 0 : 1); out[i] = t; }
      return out;
    },
    tree: () => ({
      d, size: F.length, width, feature: Int32Array.from(F), cut: Float64Array.from(C), left: Int32Array.from(L), right: Int32Array.from(R), parent: Int32Array.from(P), depth: Int32Array.from(D),
      n: Int32Array.from(N), weight: Float64Array.from(W), impurity: Float64Array.from(I), gain: Float64Array.from(A), value: Float64Array.from(V),
    }),
    /** the node that is cut next (or found to be a leaf), −1 at the end; the rows in a node */
    next() { if (ends >= leaves) return -1; if (how === 'best') { let p = -1; for (const id of open) if (p < 0 || found[id].gain > found[p].gain || (found[id].gain === found[p].gain && id < p)) p = id; return p; } return how === 'level' ? open[head] ?? -1 : open[open.length - 1] ?? -1; },
    count: (id) => to[id] - from[id],
    /** rows of a node that are not of its largest class */
    misses(id) { let b = 0; for (let c = 0; c < K; c++) if (V[id * K + c] > b) b = V[id * K + c]; return Math.round(N[id] * (1 - b)); },
    /** order 'best': the leaves that wait to be cut, with the gain of their best cut */
    waiting: () => (how === 'best' ? open.map((id) => ({ id, gain: found[id].gain })) : []),
    /** every column on trial in a node: try(id, (column, from, to, gain) => …). Only for a node that is not cut yet, from and to as values. */
    try(id, tell) {
      const names = bins ? [(j, c) => table.high[j * most + c], (j, c) => table.low[j * most + c]] : [(j, c) => values[j][c], (j, c) => values[j][c]], kept = pool.slice();
      trace = (j, a, b, gain) => tell(j, names[0](j, a), names[1](j, b), gain);
      const before = why[id], cut = search(id);
      trace = null; pool.set(kept); why[id] = before; if (how === 'best') free(id);
      return cut && { ...cut, cut: cut.at ?? between(names[0](cut.feature, cut.a), names[1](cut.feature, cut.b)) };
    },
  };
}
/** The whole tree at once. */
export function grow(table, target, options) { const g = grower(table, target, options); while (g.step()); return g.tree(); }

// c·ln c, from a list when all weights are whole numbers
function makeXlx(w, n) {
  let whole = true, sum = 0;
  for (let i = 0; i < n; i++) { sum += w[i]; if (w[i] !== Math.floor(w[i])) { whole = false; break; } }
  if (!whole || sum > 2e6) return (v) => (v > 0 ? v * Math.log(v) : 0);
  const list = new Float64Array(sum + 1);
  for (let c = 2; c <= sum; c++) list[c] = c * Math.log(c);
  return (v) => list[v];
}

// Sum of |y − median| on both sides of a cut while rows move from right to left: two Fenwick trees over the sorted values of y
function makeMedian(y, w, n) {
  const u = distinct(Float64Array.from(y).sort()), k = u.length, at = Int32Array.from(y, (v) => place(u, v));
  let top = 1;
  while (top * 2 <= k) top *= 2;
  const make = () => ({ c: new Float64Array(k + 1), s: new Float64Array(k + 1), W: 0, S: 0 });
  let L = make(), R = make();
  const put = (t, row, sign) => { const v = sign * w[row], z = v * u[at[row]]; t.W += v; t.S += z; for (let i = at[row] + 1; i <= k; i += i & -i) { t.c[i] += v; t.s[i] += z; } };
  const cost = (t) => {
    if (!(t.W > 0)) return 0;
    let p = 0, c = 0, s = 0;
    const half = t.W / 2;
    for (let b = top; b; b >>= 1) if (p + b <= k && c + t.c[p + b] < half) { p += b; c += t.c[p]; s += t.s[p]; }
    const mid = u[Math.min(p, k - 1)];
    return mid * c - s + (t.S - s) - mid * (t.W - c);
  };
  return {
    begin() {}, load(list, a, b) { for (let i = a; i < b; i++) put(R, list[i], 1); },
    move(row) { put(R, row, -1); put(L, row, 1); },
    turn() { const t = L; L = R; R = t; L.W = 0; L.S = 0; },
    clear(list, a, b) { for (let i = a; i < b; i++) put(R, list[i], -1); R.W = 0; R.S = 0; },
    weight: () => L.W, cost: () => cost(L) + cost(R),
    middle(list, a, b, W) {                                            // the weighted median; the middle of two when exactly half lies on each side
      const rows = Array.from(list.subarray(a, b)).sort((p, q) => at[p] - at[q]);
      let c = 0;
      for (let i = 0; i < rows.length; i++) { c += w[rows[i]]; if (c > W / 2) return y[rows[i]]; if (c === W / 2) return (y[rows[i]] + y[rows[Math.min(i + 1, rows.length - 1)]]) / 2; }
      return y[rows[rows.length - 1]];
    },
  };
}

/* ── what to do with a tree ── */

/** The leaf every row of X ends in. */
export function leavesOf({ feature, cut, left, d }, X, n, out = new Int32Array(n)) {
  for (let i = 0, p = 0; i < n; i++, p += d) {
    let t = 0, f = feature[0];
    while (f >= 0) { t = left[t] + (X[p + f] <= cut[t] ? 0 : 1); f = feature[t]; }
    out[i] = t;
  }
  return out;
}
/** The value of the leaf of every row: n × width. */
export function answersOf(tree, X, n) { return addAnswers(tree, X, n, new Float64Array(n * tree.width), 1); }
/** out += factor · value of the leaf, for sums over many trees. */
export function addAnswers({ feature, cut, left, d, width, value }, X, n, out, factor = 1) {
  for (let i = 0, p = 0; i < n; i++, p += d) {
    let t = 0, f = feature[0];
    while (f >= 0) { t = left[t] + (X[p + f] <= cut[t] ? 0 : 1); f = feature[t]; }
    if (width === 1) out[i] += factor * value[t]; else for (let c = 0; c < width; c++) out[i * width + c] += factor * value[t * width + c];
  }
  return out;
}
/** The nodes one row passes, from the root to its leaf. */
export function pathOf({ feature, cut, left }, x, at = 0) {
  const out = [0];
  for (let t = 0; feature[t] >= 0;) { t = left[t] + (x[at + feature[t]] <= cut[t] ? 0 : 1); out.push(t); }
  return out;
}
/** How much of the whole gain came from each column; adds up to 1 (all 0 for a tree without a cut). */
export function importanceOf({ feature, gain, size, d }) {
  const out = new Float64Array(d);
  let sum = 0;
  for (let t = 0; t < size; t++) if (feature[t] >= 0) { out[feature[t]] += gain[t]; sum += gain[t]; }
  if (sum > 0) for (let j = 0; j < d; j++) out[j] /= sum;
  return out;
}

/**
 * Cost-complexity pruning, weakest link first. Gives the steps [{ alpha, node, leaves, risk, gone }]: at this alpha the branch below `node` becomes a leaf, and
 * after it the tree has this many leaves and this risk R = Σ over the leaves of (weight / all weight)·impurity. Step 0 is the whole tree (node −1).
 * For trees from 'gini', 'entropy', 'squared' and 'absolute'.
 */
export function pruningPath(tree) {
  const { size, feature, left, right, parent, weight, impurity } = tree, all = weight[0] || 1;
  const own = Float64Array.from({ length: size }, (_, t) => (weight[t] / all) * impurity[t]), below = Float64Array.from(own), ends = new Int32Array(size).fill(1), gone = new Uint8Array(size);
  for (let t = size - 1; t >= 0; t--) if (feature[t] >= 0) { below[t] = below[left[t]] + below[right[t]]; ends[t] = ends[left[t]] + ends[right[t]]; }
  // a heap of nodes by alpha. The alpha of a node never falls when something below it is cut off, so an old entry is corrected when it comes up
  const heap = new Int32Array(size), key = new Float64Array(size), less = (a, b) => key[a] < key[b] || (key[a] === key[b] && a < b);
  const alphaOf = (t) => Math.max(0, (own[t] - below[t]) / (ends[t] - 1));
  let count = 0;
  const up = (t) => { let i = count++; while (i > 0) { const p = (i - 1) >> 1; if (!less(t, heap[p])) break; heap[i] = heap[p]; i = p; } heap[i] = t; };
  const down = (t) => { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= count) break; if (c + 1 < count && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], t)) break; heap[i] = heap[c]; i = c; } heap[i] = t; };
  const pop = () => { count--; if (count) down(heap[count]); };
  for (let t = 0; t < size; t++) if (feature[t] >= 0) { key[t] = alphaOf(t); up(t); }
  const steps = [{ alpha: 0, node: -1, leaves: ends[0], risk: below[0], gone: 0 }];
  let last = 0;
  while (count) {
    const t = heap[0];
    if (gone[t]) { pop(); continue; }
    const alpha = alphaOf(t);
    if (alpha > key[t] * (1 + 1e-12)) { key[t] = alpha; down(t); continue; }
    pop();
    const lost = [left[t], right[t]], fewer = ends[t] - 1, more = own[t] - below[t];
    let nodes = 0;
    while (lost.length) { const q = lost.pop(); if (gone[q]) continue; gone[q] = 1; nodes++; if (feature[q] >= 0) lost.push(left[q], right[q]); }
    ends[t] = 1; below[t] = own[t];
    for (let p = parent[t]; p >= 0; p = parent[p]) { ends[p] -= fewer; below[p] += more; }
    last = Math.max(last, key[t]);
    steps.push({ alpha: last, node: t, leaves: ends[0], risk: below[0], gone: nodes });
  }
  return steps;
}
/** The tree with these nodes turned into leaves (a list of node numbers), numbered anew. */
export function without(tree, nodes) {
  const stop = new Set(nodes), { size, width, d } = tree, to = new Int32Array(size).fill(-1), keep = [0];
  to[0] = 0;
  for (let k = 0; k < keep.length; k++) { const t = keep[k]; if (tree.feature[t] >= 0 && !stop.has(t)) for (const c of [tree.left[t], tree.right[t]]) { to[c] = keep.length; keep.push(c); } }
  const ends = (t) => tree.feature[t] < 0 || stop.has(t), pick = (a, Type) => Type.from(keep, (t) => a[t]);
  const out = { d, size: keep.length, width, feature: Int32Array.from(keep, (t) => (ends(t) ? -1 : tree.feature[t])), cut: Float64Array.from(keep, (t) => (ends(t) ? 0 : tree.cut[t])), left: Int32Array.from(keep, (t) => (ends(t) ? -1 : to[tree.left[t]])), right: Int32Array.from(keep, (t) => (ends(t) ? -1 : to[tree.right[t]])), parent: Int32Array.from(keep, (t) => (t ? to[tree.parent[t]] : -1)), depth: pick(tree.depth, Int32Array), n: pick(tree.n, Int32Array), weight: pick(tree.weight, Float64Array), impurity: pick(tree.impurity, Float64Array), gain: Float64Array.from(keep, (t) => (ends(t) ? 0 : tree.gain[t])), value: new Float64Array(keep.length * width) };
  keep.forEach((t, k) => { for (let c = 0; c < width; c++) out.value[k * width + c] = tree.value[t * width + c]; });
  return out;
}
/** The tree after all steps of the path whose alpha is not above this one. */
export function prune(tree, alpha, path = pruningPath(tree)) { return without(tree, path.filter((s) => s.node >= 0 && s.alpha <= alpha).map((s) => s.node)); }

// long lists of numbers as base64: a third of the length, and the same bits come back
const toText = (a) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(t); };
const toBytes = (t) => { const s = atob(t), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };
/**
 * A tree as plain JSON and back. full: with n, weight, impurity and gain. short: base64, only what an answer needs, values of leaves only
 * (about 10 bytes for each node and 11 for each number in a leaf). Trees of more than 4,000 nodes are always short.
 */
export function packTree(tree, { full = true, short = tree.size > 4000 } = {}) {
  const { d, width, size, feature, cut, left, value } = tree;
  if (!short) {
    const out = { d, width, feature: Array.from(feature), cut: Array.from(cut), left: Array.from(left), value: Array.from(value) };
    if (full) for (const k of ['n', 'weight', 'impurity', 'gain']) out[k] = Array.from(tree[k]);
    return out;
  }
  const inner = [], ends = [];
  for (let t = 0; t < size; t++) (feature[t] < 0 ? ends : inner).push(t);
  const values = new Float64Array(ends.length * width);
  ends.forEach((t, k) => { for (let c = 0; c < width; c++) values[k * width + c] = value[t * width + c]; });
  return { d, width, size, short: { feature: toText(Int16Array.from(feature)), cut: toText(Float64Array.from(inner, (t) => cut[t])), left: toText(Int32Array.from(inner, (t) => left[t])), value: toText(values) } };
}
export function openTree(json) {
  if (json.short) {
    const { short, size, width } = json, feature = new Int16Array(toBytes(short.feature)), c0 = new Float64Array(toBytes(short.cut)), l0 = new Int32Array(toBytes(short.left)), v0 = new Float64Array(toBytes(short.value));
    const cut = new Float64Array(size), left = new Int32Array(size).fill(-1), value = new Float64Array(size * width);
    for (let t = 0, i = 0, e = 0; t < size; t++) if (feature[t] >= 0) { cut[t] = c0[i]; left[t] = l0[i++]; } else { for (let c = 0; c < width; c++) value[t * width + c] = v0[e * width + c]; e++; }
    return openTree({ d: json.d, width, feature, cut, left, value });
  }
  const size = json.feature.length, left = Int32Array.from(json.left), parent = new Int32Array(size).fill(-1), depth = new Int32Array(size), none = new Float64Array(size);
  for (let t = 0; t < size; t++) if (left[t] >= 0) for (const c of [left[t], left[t] + 1]) { parent[c] = t; depth[c] = depth[t] + 1; }
  return { d: json.d, size, width: json.width, feature: Int32Array.from(json.feature), cut: Float64Array.from(json.cut), left, right: left.map((l) => (l < 0 ? -1 : l + 1)), parent, depth, n: Int32Array.from(json.n ?? none), weight: Float64Array.from(json.weight ?? none), impurity: Float64Array.from(json.impurity ?? none), gain: Float64Array.from(json.gain ?? none), value: Float64Array.from(json.value) };
}
