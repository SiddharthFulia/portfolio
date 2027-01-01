// What the pictures and sentences of the analysis are made of: the look at a table before the training, and the judgement of a model after it.
//
// Names everywhere: y the truth, p the answer, P probabilities n × k (row after row), X n × d, k the number of classes.
// Whatever takes long is a generator that says how far it is ({ done, of, … }) and returns its result. Those that ask a model are async
// generators, and the model is a function: ask(X, n) → Float64Array or a promise of one. drive() runs all of them without blocking the page.
import { someRows } from './fit.js';
import { makeRng } from './rng.js';

const clock = () => globalThis.performance.now();
const ok = Number.isFinite;
const breathe = () => new Promise((done) => {
  if (typeof setImmediate === 'function') return setImmediate(done);
  const c = new MessageChannel();
  c.port1.onmessage = () => { c.port1.close(); done(); };
  c.port2.postMessage(0);
});
/** Walks a generator to its end in short slices: its result, or null when stop() said so. onStep hears every step. */
export async function drive(walk, { onStep = null, stop = () => false, slice = 8 } = {}) {
  let last = clock();
  for (;;) {
    if (stop()) { await walk.return?.(); return null; }
    const now = walk.next(), { done, value } = typeof now.then === 'function' ? await now : now;
    if (done) return value;
    onStep?.(value);
    if (clock() - last > slice) { await breathe(); last = clock(); }
  }
}
/** The result of a generator at once, for tests and small data. */
export const finish = (walk) => { for (;;) { const { done, value } = walk.next(); if (done) return value; } };

/* ── Small sums ─────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const ascending = (values) => Float64Array.from(values).sort();
/** Value at share q of a sorted list, between two neighbours by a straight line (as numpy and R do by default). */
export function quantile(sorted, q) {
  const n = sorted.length;
  if (!n) return NaN;
  const at = (n - 1) * q, i = Math.floor(at), rest = at - i;
  return i + 1 < n ? sorted[i] + (sorted[i + 1] - sorted[i]) * rest : sorted[n - 1];
}
/** { n, mean, sd (divided by n − 1), skew, kurtosis (0 for a normal distribution) } of the finite values. */
export function moments(values) {
  let n = 0, mean = 0, top = 0;
  for (const v of values) if (ok(v)) { n++; mean += (v - mean) / n; if (Math.abs(v) > top) top = Math.abs(v); }
  if (!n) return { n: 0, mean: NaN, sd: NaN, skew: NaN, kurtosis: NaN };
  let a = 0, b = 0, c = 0;
  for (const v of values) if (ok(v)) { const e = v - mean, q = e * e; a += q; b += q * e; c += q * q; }
  const flat = !(Math.sqrt(a / n) > 1e-13 * top);
  return { n, mean, sd: n > 1 ? (flat ? 0 : Math.sqrt(a / (n - 1))) : NaN, skew: flat ? NaN : b / n / (a / n) ** 1.5, kurtosis: flat ? NaN : c / n / (a / n) ** 2 - 3 };
}
/** Places 1 … n in the sorted order, equal values share the mean of their places. */
export function ranks(values) {
  const n = values.length, order = Int32Array.from({ length: n }, (_, i) => i).sort((a, b) => values[a] - values[b]), out = new Float64Array(n);
  for (let i = 0; i < n;) { let j = i; while (j < n && values[order[j]] === values[order[i]]) j++; for (let q = i; q < j; q++) out[order[q]] = (i + j + 1) / 2; i = j; }
  return out;
}
/** Pearson's r over the rows where both are numbers: { r, n }. NaN when one of them never changes. */
export function pearson(a, b) {
  let n = 0, ma = 0, mb = 0;
  for (let i = 0; i < a.length; i++) if (ok(a[i]) && ok(b[i])) { n++; ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) if (ok(a[i]) && ok(b[i])) { const u = a[i] - ma, v = b[i] - mb; ab += u * v; aa += u * u; bb += v * v; }
  const tiny = (s, m) => !(Math.sqrt(s / n) > 1e-13 * Math.abs(m));
  return { r: n < 2 || tiny(aa, ma) || tiny(bb, mb) ? NaN : Math.max(-1, Math.min(1, ab / Math.sqrt(aa * bb))), n };
}

/* ── Chance ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const LANCZOS = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
const lnGamma = (x) => {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lnGamma(1 - x);
  let s = 0.99999999999980993;
  for (let i = 0; i < 8; i++) s += LANCZOS[i] / (x + i);
  const t = x + 6.5;
  return 0.5 * Math.log(2 * Math.PI) + (x - 0.5) * Math.log(t) - t + Math.log(s);
};
/** The regularised incomplete beta function, by its continued fraction. Student's and Fisher's distributions are made of it. */
export function betaPart(x, a, b) {
  if (!(x > 0)) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - betaPart(1 - x, b, a);
  const front = Math.exp(a * Math.log(x) + b * Math.log1p(-x) + lnGamma(a + b) - lnGamma(a) - lnGamma(b)) / a, small = 1e-300;
  let c = 1, d = 1 - ((a + b) * x) / (a + 1);
  d = 1 / (Math.abs(d) < small ? small : d);
  let h = d;
  for (let m = 1; m < 500; m++) {
    for (const t of [(m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m)), (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1))]) {
      d = 1 + t * d; c = 1 + t / c;
      if (Math.abs(d) < small) d = small;
      if (Math.abs(c) < small) c = small;
      d = 1 / d; h *= d * c;
    }
    if (Math.abs(d * c - 1) < 1e-15) break;
  }
  return front * h;
}
/** How likely is a |t| at least this large by chance (Student, both sides). */
export const studentTail = (t, df) => (ok(t) && df > 0 ? betaPart(df / (df + t * t), df / 2, 0.5) : ok(df) && Math.abs(t) === Infinity ? 0 : NaN);
/** How likely is an F at least this large by chance. */
export const fisherTail = (F, a, b) => (F === Infinity ? 0 : F >= 0 && a > 0 && b > 0 ? betaPart(b / (b + a * F), b / 2, a / 2) : NaN);
/** The t that holds the middle `share` of Student's distribution: 1.96 for many rows, more for few. */
export function studentReach(df, share = 0.95) {
  if (!(df > 0)) return NaN;
  let lo = 0, hi = 2;
  while (studentTail(hi, df) > 1 - share && hi < 1e9) hi *= 2;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (studentTail(m, df) > 1 - share) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const tailOf = (a, x, c) => { let s = 0; for (let i = a.length - 1; i > 0; i--) s = (s + a[i]) * x; return (s + a[0]) * c; };
/** The place in a normal distribution below which the share q lies (Wichura, AS 241). */
export function normalPlace(q) {
  if (!(q > 0 && q < 1)) return q === 0 ? -Infinity : q === 1 ? Infinity : NaN;
  const d = q - 0.5;
  if (Math.abs(d) <= 0.425) {
    const r = 0.180625 - d * d;
    return (d * tailOf([3.387132872796366608, 133.14166789178437745, 1971.5909503065514427, 13731.693765509461125, 45921.953931549871457, 67265.770927008700853, 33430.575583588128105, 2509.0809287301226727], r, 1))
      / tailOf([1, 42.313330701600911252, 687.1870074920579083, 5394.1960214247511077, 21213.794301586595867, 39307.89580009271061, 28729.085735721942674, 5226.495278852545925], r, 1);
  }
  let r = Math.sqrt(-Math.log(d < 0 ? q : 1 - q)), v;
  if (r <= 5) {
    r -= 1.6;
    v = tailOf([1.42343711074968357734, 4.6303378461565452959, 5.7694972214606914055, 3.64784832476320460504, 1.27045825245236838258, 0.24178072517745061177, 0.0227238449892691845833, 7.7454501427834140764e-4], r, 1)
      / tailOf([1, 2.05319162663775882187, 1.6763848301838038494, 0.68976733498510000455, 0.14810397642748007459, 0.0151986665636164571966, 5.475938084995344946e-4, 1.05075007164441684324e-9], r, 1);
  } else {
    r -= 5;
    v = tailOf([6.6579046435011037772, 5.4637849111641143699, 1.7848265399172913358, 0.29656057182850489123, 0.026532189526576123093, 0.0012426609473880784386, 2.71155556874348757815e-5, 2.01033439929228813265e-7], r, 1)
      / tailOf([1, 0.59983220655588793769, 0.13692988092273580531, 0.0148753612908506148525, 7.868691311456132591e-4, 1.8463183175100546818e-5, 1.4215117583164458887e-7, 2.04426310338993978564e-15], r, 1);
  }
  return d < 0 ? -v : v;
}
/** Where a share really lies when `hits` of n were counted, with 95 of 100 (Wilson): [low, high]. */
export function shareRange(hits, n, z = 1.959963984540054) {
  if (!(n > 0)) return [0, 1];
  const q = hits / n, a = z * z, mid = (q + a / (2 * n)) / (1 + a / n), half = (z / (1 + a / n)) * Math.sqrt((q * (1 - q)) / n + a / (4 * n * n));
  return [hits === 0 ? 0 : Math.max(0, mid - half), hits === n ? 1 : Math.min(1, mid + half)];
}
/** A coin thrown a + b times: how likely is a split at least as uneven as a to b (the exact sign test, McNemar's for two models). */
export function coin(a, b) {
  const n = a + b, m = Math.min(a, b);
  if (!n) return 1;
  // from the split itself to the more uneven ones, each out of the one before: millions of rows need some thousand terms
  let sum = 0;
  for (let i = m, t = Math.exp(lnGamma(n + 1) - lnGamma(m + 1) - lnGamma(n - m + 1) - n * Math.LN2); i >= 0 && t > sum * 1e-17; i--) { sum += t; t *= i / (n - i + 1); }
  return Math.min(1, a === b ? 1 : 2 * sum);
}

/* ── Classes ────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * Who was taken for whom. counts is k × k, row: the truth, column: the answer. share: the same as shares of each row. each: for every class
 * { rows, said, hit, precision, recall, f1 }, NaN where there is nothing to divide by. pairs: the mistakes { real, said, count }, most first.
 */
export function confusionOf(y, p, k, n = p.length) {
  const counts = new Float64Array(k * k);
  for (let i = 0; i < n; i++) if (y[i] >= 0 && y[i] < k && p[i] >= 0 && p[i] < k) counts[y[i] * k + p[i]]++;
  return confusionFrom(counts, k);
}
/** The same from a table that is counted already: counts[truth · k + answer]. */
export function confusionFrom(counts, k) {
  const share = new Float64Array(k * k).fill(NaN), each = [], pairs = [];
  let total = 0, hits = 0, recall = 0, there = 0;
  for (let c = 0; c < k; c++) {
    let rows = 0, said = 0;
    for (let o = 0; o < k; o++) { rows += counts[c * k + o]; said += counts[o * k + c]; if (o !== c && counts[c * k + o]) pairs.push({ real: c, said: o, count: counts[c * k + o] }); }
    const hit = counts[c * k + c];
    if (rows) for (let o = 0; o < k; o++) share[c * k + o] = counts[c * k + o] / rows;
    each.push({ rows, said, hit, precision: said ? hit / said : NaN, recall: rows ? hit / rows : NaN, f1: rows + said ? (2 * hit) / (rows + said) : NaN });
    total += rows; hits += hit;
    if (rows) { recall += hit / rows; there++; }
  }
  pairs.sort((a, b) => b.count - a.count || a.real - b.real || a.said - b.said);
  return { k, n: total, counts, share, hits, accuracy: total ? hits / total : NaN, balanced: there ? recall / there : NaN, each, pairs };
}

/** Column c of P, n × k: the probability that each row got for class c. */
export const probabilityOf = (P, k, c, n = P.length / k) => Float64Array.from({ length: n }, (_, i) => P[i * k + c]);

/**
 * Every threshold at once: a row counts as "yes" when its score is at least cut[i]. yes: 1 or true for the rows that really are.
 * cut runs downwards from Infinity (nobody) to the lowest score (everybody); tp, fp, tpr, fpr, precision, recall, f1, accuracy go along with it.
 * auc: area under the ROC curve; ap: average precision, the area under precision over recall; base: the share of "yes", what guessing gets there.
 */
export function thresholds(yes, score, n = score.length) {
  const order = Int32Array.from({ length: n }, (_, i) => i).filter((i) => ok(score[i])).sort((a, b) => score[b] - score[a]);
  const cut = [Infinity], tp = [0], fp = [0];
  let t = 0, f = 0;
  order.forEach((i, at) => {
    if (yes[i]) t++; else f++;
    if (at + 1 === order.length || score[order[at + 1]] !== score[i]) { cut.push(score[i]); tp.push(t); fp.push(f); }
  });
  const m = cut.length, out = { cut, tp, fp, P: t, N: f, tpr: [], fpr: [], precision: [], recall: [], f1: [], accuracy: [], auc: 0, ap: 0, base: t / (t + f) };
  for (let i = 0; i < m; i++) {
    out.tpr.push(t ? tp[i] / t : NaN); out.fpr.push(f ? fp[i] / f : NaN); out.recall.push(out.tpr[i]);
    out.precision.push(i ? tp[i] / (tp[i] + fp[i]) : 1); out.f1.push((2 * tp[i]) / (tp[i] + fp[i] + t)); out.accuracy.push((tp[i] + f - fp[i]) / (t + f));
    if (i) { out.auc += ((fp[i] - fp[i - 1]) * (tp[i] + tp[i - 1])) / 2; out.ap += (tp[i] - tp[i - 1]) * out.precision[i]; }
  }
  out.auc = t && f ? out.auc / (t * f) : NaN; out.ap = t ? out.ap / t : NaN;
  return out;
}
/** What happens at one threshold: { at (place in the lists), cut, tp, fp, fn, tn, precision, recall, fpr, f1, accuracy }. */
export function atThreshold(T, cut) {
  let lo = 0, hi = T.cut.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (T.cut[m] >= cut) lo = m; else hi = m - 1; }
  const tp = T.tp[lo], fp = T.fp[lo];
  return { at: lo, cut, tp, fp, fn: T.P - tp, tn: T.N - fp, precision: tp + fp ? tp / (tp + fp) : NaN, recall: T.recall[lo], fpr: T.fpr[lo], f1: T.f1[lo], accuracy: T.accuracy[lo] };
}
/** The threshold with the best F1 or accuracy, set halfway to the next score so that it does not hang on one row. */
export function bestThreshold(T, by = 'f1') {
  let at = 0;
  for (let i = 1; i < T.cut.length; i++) if (T[by][i] > T[by][at]) at = i;
  return at === 0 ? 1 : at + 1 < T.cut.length ? (T.cut[at] + T.cut[at + 1]) / 2 : T.cut[at];
}
/** Row numbers of a long curve that are enough to draw it: corners and both ends, at most `most`. */
export function corners(x, y, most = 400) {
  const n = x.length, list = [];
  for (let i = 0; i < n; i++) if (i === 0 || i === n - 1 || (x[i] - x[i - 1]) * (y[i + 1] - y[i]) !== (x[i + 1] - x[i]) * (y[i] - y[i - 1])) list.push(i);
  return list.length <= most ? list : Array.from({ length: most }, (_, i) => list[Math.round((i * (list.length - 1)) / (most - 1))]);
}

/** How sure the model was of each answer, and whether it was right: { p, right }, what the calibration of more than two classes looks at. */
export function certainty(y, P, k, n = P.length / k) {
  const p = new Float64Array(n), right = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let c = 0; for (let o = 1; o < k; o++) if (P[i * k + o] > P[i * k + c]) c = o; p[i] = P[i * k + c]; right[i] = c === y[i] ? 1 : 0; }
  return { p, right };
}
/**
 * Does 80 % mean 80 %? Rows in bins by the probability they got: { bins: [{ from, to, n, mean (promised), share (came true), low, high }], error, worst, brier, n }.
 * error: the expected calibration error, the mean distance between promise and truth, weighted by rows. by: 'width' equal parts of 0 to 1, 'rows' equally many rows.
 */
export function calibrationOf(yes, p, { bins = 10, by = 'width', n = p.length } = {}) {
  let edges = Array.from({ length: bins + 1 }, (_, i) => i / bins);
  if (by === 'rows') { const s = ascending(p); edges = edges.map((q) => quantile(s, q)); }
  const inner = edges.slice(1, -1), count = new Float64Array(bins), sum = new Float64Array(bins), hit = new Float64Array(bins);
  let brier = 0, all = 0;
  for (let i = 0; i < n; i++) {
    if (!ok(p[i])) continue;
    let b = 0;
    while (b < inner.length && inner[b] < p[i]) b++;
    count[b]++; sum[b] += p[i]; hit[b] += yes[i] ? 1 : 0; brier += (p[i] - (yes[i] ? 1 : 0)) ** 2; all++;
  }
  const out = { bins: [], error: 0, worst: 0, over: 0, brier: brier / all, n: all };
  for (let b = 0; b < bins; b++) {
    if (!count[b]) continue;
    const mean = sum[b] / count[b], share = hit[b] / count[b], gap = Math.abs(share - mean), [low, high] = shareRange(hit[b], count[b]);
    out.bins.push({ from: edges[b], to: edges[b + 1], n: count[b], mean, share, low, high });
    out.error += (gap * count[b]) / all; out.over += ((mean - share) * count[b]) / all; out.worst = Math.max(out.worst, gap);
  }
  if (!all) out.error = out.worst = out.over = NaN;
  return out;
}

/** How often a model whose probabilities are perfectly honest would look at least as bad as `error` on these rows: 1 = always, below 0.05 = hardly by luck. */
export function calibrationLuck(p, error, { bins = 10, by = 'width', tries = 400, rng = makeRng(1), most = 4000 } = {}) {
  const q = p.length > most ? Float64Array.from(rng.some(p.length, most), (i) => p[i]) : p, hit = new Uint8Array(q.length);
  let worse = 0;
  for (let t = 0; t < tries; t++) { for (let i = 0; i < q.length; i++) hit[i] = rng.next() < q[i] ? 1 : 0; if (calibrationOf(hit, q, { bins, by }).error >= error) worse++; }
  return worse / tries;
}

/** What somebody does who never looks at the rows: the most common class, or the mean, of the rows the model learned from. */
export function guessOf(y, rows, k = 0) {
  const n = rows ? rows.length : y.length, at = (i) => y[rows ? rows[i] : i];
  if (k > 0) { const c = new Float64Array(k); for (let i = 0; i < n; i++) if (at(i) >= 0) c[at(i)]++; let best = 0; for (let i = 1; i < k; i++) if (c[i] > c[best]) best = i; return best; }
  let s = 0;
  for (let i = 0; i < n; i++) s += at(i);
  return s / n;
}
/**
 * Two answers to the same rows, a and b, with the truth y. classes: { a, b (rows each has right), onlyA, onlyB, chance }; chance: how often a
 * split as uneven as onlyA to onlyB comes by luck alone. numbers: { a, b (root mean square errors), less (mean of b² − a²), low, high, chance };
 * power 1 takes the errors as they are, so a and b are mean errors.
 * sure: the difference is larger than luck explains (chance below 5 of 100).
 */
export function duel(y, a, b, { classes = true, n = y.length, power = 2 } = {}) {
  if (classes) {
    let x = 0, z = 0, both = 0;
    for (let i = 0; i < n; i++) { const u = a[i] === y[i], v = b[i] === y[i]; if (u && v) both++; else if (u) x++; else if (v) z++; }
    const chance = coin(x, z);
    return { n, a: both + x, b: both + z, onlyA: x, onlyB: z, chance, sure: chance < 0.05 };
  }
  const gain = new Float64Array(n);
  let u = 0, v = 0;
  for (let i = 0; i < n; i++) { const s = Math.abs(y[i] - a[i]) ** power, t = Math.abs(y[i] - b[i]) ** power; u += s; v += t; gain[i] = t - s; }
  const { mean, sd } = moments(gain), se = sd / Math.sqrt(n), reach = studentReach(n - 1) * se, chance = se > 0 ? studentTail(mean / se, n - 1) : mean === 0 ? 1 : 0;
  return { n, a: (u / n) ** (1 / power), b: (v / n) ** (1 / power), less: mean, low: mean - reach, high: mean + reach, chance, sure: n > 2 && chance < 0.05 };
}
/** duel() of a model against always saying class g, out of its mix-ups alone: c of confusionOf or confusionFrom. */
export function duelWithOne(c, g) {
  const { rows, hit } = c.each[g], onlyA = c.hits - hit, onlyB = rows - hit, chance = coin(onlyA, onlyB);
  return { n: c.n, a: c.hits, b: rows, onlyA, onlyB, chance, sure: chance < 0.05 };
}
/** Two shares counted on different rows: { diff, low, high, sure } (Newcombe, from the two Wilson ranges). */
export function twoShares(hitsA, nA, hitsB, nB) {
  const a = hitsA / nA, b = hitsB / nB, [la, ha] = shareRange(hitsA, nA), [lb, hb] = shareRange(hitsB, nB), diff = a - b;
  const low = diff - Math.sqrt((a - la) ** 2 + (hb - b) ** 2), high = diff + Math.sqrt((ha - a) ** 2 + (b - lb) ** 2);
  return { diff, low, high, sure: low > 0 || high < 0 };
}

/* ── Numbers ────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** The errors of a model that says numbers: r = truth − answer, so a positive one means the answer was too low. exact: nothing is left but rounding. */
export function residualsOf(y, p, n = p.length) {
  const r = new Float64Array(n);
  let s = 0, a = 0, far = 0, m = 0;
  for (let i = 0; i < n; i++) { r[i] = y[i] - p[i]; s += r[i] * r[i]; a += Math.abs(r[i]); m += y[i]; if (Math.abs(r[i]) > Math.abs(r[far])) far = i; }
  m /= n;
  let around = 0;
  for (let i = 0; i < n; i++) around += (y[i] - m) ** 2;
  const sorted = ascending(r), size = ascending(r.map(Math.abs));
  return { r, n, ...moments(r), median: quantile(sorted, 0.5), half: quantile(size, 0.5), most: quantile(size, 0.9), rmse: Math.sqrt(s / n), mae: a / n, r2: around > 0 ? 1 - s / around : s === 0 ? 1 : 0, far, exact: a === 0 || a / n <= 1e-6 * Math.sqrt(around / n) };
}
/**
 * Counts in bins of equal width: { edges, counts, n }. Without `bins` their number is chosen as numpy's "auto" does (Sturges, or finer by
 * Freedman and Diaconis), at most 60. Whole numbers with few different values get one bin each.
 */
export function histogramOf(values, { bins = 0, whole = false } = {}) {
  const s = ascending(Array.from(values).filter(ok)), n = s.length;
  if (!n) return { edges: [0, 1], counts: [0], n: 0 };
  let lo = s[0], hi = s[n - 1], k = bins;
  if (whole && !bins && hi - lo < 40) { lo -= 0.5; hi += 0.5; k = Math.round(hi - lo); }
  else if (lo === hi) { lo -= 0.5; hi += 0.5; k = bins || 1; }
  else if (!k) {
    const fine = (2 * (quantile(s, 0.75) - quantile(s, 0.25))) / Math.cbrt(n), plain = (hi - lo) / (Math.log2(n) + 1), width = fine > 0 ? Math.min(fine, plain) : plain;
    k = Math.min(60, Math.max(1, Math.ceil((hi - lo) / width)));
    if (whole) { const w = Math.ceil((hi - lo + 1) / k); k = Math.ceil((hi - lo + 1) / w); lo -= 0.5; hi = lo + k * w; }      // every bin holds equally many whole numbers
  }
  const edges = Array.from({ length: k + 1 }, (_, i) => (i === k ? hi : lo + (i * (hi - lo)) / k)), counts = new Array(k).fill(0);
  for (const v of s) { let i = Math.min(k - 1, Math.floor(((v - lo) / (hi - lo)) * k)); if (v < edges[i]) i--; else if (i < k - 1 && v >= edges[i + 1]) i++; counts[i]++; }
  return { edges, counts, n };
}
/**
 * Are these numbers spread like a normal distribution? Each against the place it would have there: { x (expected, in deviations), y (sorted), slope,
 * middle, r, low, high, outside }. low, high: where 95 of 100 points would be if it were one; outside: how many are not. At most `most` points.
 */
export function normalPlot(values, { most = 400 } = {}) {
  const s = ascending(Array.from(values).filter(ok)), n = s.length, x = new Float64Array(n);
  const last = 0.5 ** (1 / n);                                       // Filliben's estimate of the middle of each place
  for (let i = 0; i < n; i++) x[i] = normalPlace(i === n - 1 ? last : i === 0 ? 1 - last : (i + 1 - 0.3175) / (n + 0.365));
  const { r } = pearson(x, s), a = moments(s), b = moments(x), slope = n > 1 ? ((ok(r) ? r : 0) * a.sd) / b.sd : 0, out = { x: [], y: [], low: [], high: [], slope, middle: a.mean, r, n, outside: 0, skew: a.skew, kurtosis: a.kurtosis };
  const step = Math.max(1, n / most), want = new Set(Array.from({ length: Math.min(n, most) }, (_, i) => Math.floor(i * step)));
  for (let i = 0; i < 20 && i < n; i++) { want.add(i); want.add(n - 1 - i); }                    // the ends are what one looks at
  for (let i = 0; i < n; i++) {
    const q = (i + 0.5) / n, wide = (1.959963984540054 * a.sd * Math.sqrt((q * (1 - q)) / n)) / (Math.exp(-x[i] * x[i] / 2) / Math.sqrt(2 * Math.PI)), mid = a.mean + a.sd * x[i];
    if (Math.abs(s[i] - mid) > wide) out.outside++;
    if (want.has(i)) { out.x.push(x[i]); out.y.push(s[i]); out.low.push(mid - wide); out.high.push(mid + wide); }
  }
  // Jarque and Bera: lopsidedness and heavy ends together. Only for enough rows, it is too kind to few
  const jb = (n / 6) * (a.skew ** 2 + a.kurtosis ** 2 / 4);
  out.chance = n >= 30 && ok(jb) ? Math.exp(-jb / 2) : NaN;
  return out;
}
/** Do the means of these groups differ by more than chance? { share: of the spread that the groups explain (η²), fair: the same without the gift of many groups, F, chance, means, counts }. */
export function betweenGroups(values, groups, k) {
  const sum = new Float64Array(k), count = new Float64Array(k);
  let n = 0, all = 0, used = 0;
  for (let i = 0; i < values.length; i++) if (ok(values[i]) && groups[i] >= 0 && groups[i] < k) { sum[groups[i]] += values[i]; count[groups[i]]++; all += values[i]; n++; }
  const mean = all / n, means = sum.map((s, c) => (count[c] ? s / count[c] : NaN));
  let inside = 0, outside = 0;
  for (let c = 0; c < k; c++) if (count[c]) { used++; outside += count[c] * (means[c] - mean) ** 2; }
  for (let i = 0; i < values.length; i++) if (ok(values[i]) && groups[i] >= 0 && groups[i] < k) inside += (values[i] - means[groups[i]]) ** 2;
  const total = inside + outside, a = used - 1, b = n - used;
  if (!(Math.sqrt(total / n) > 1e-13 * Math.abs(mean)) || a < 1 || b < 1) return { share: NaN, fair: NaN, F: NaN, chance: NaN, means, counts: count, n };
  const F = inside > 0 ? outside / a / (inside / b) : Infinity;
  return { share: outside / total, fair: Math.max(0, 1 - (inside / b) / (total / (n - 1))), F, chance: fisherTail(F, a, b), means, counts: count, n };
}
/** In which of at most k parts with equally many rows each value lies: { at: Int32Array (−1 where there is none), k, edges }. Equal values stay together. */
export function partsOf(values, k = 10) {
  const s = ascending(Array.from(values).filter(ok)), edges = [];
  for (let i = 1; i < k; i++) { const e = quantile(s, i / k); if (e > (edges.at(-1) ?? s[0]) ) edges.push(e); }
  const at = Int32Array.from(values, (v) => { if (!ok(v)) return -1; let lo = 0, hi = edges.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v >= edges[m]) lo = m + 1; else hi = m; } return lo; });
  return { at, k: edges.length + 1, edges: [s[0], ...edges, s.at(-1)] };
}
/** The errors along a column: { parts: [{ x, n, mean, low, high }], share, chance }. A mean far from 0 in one place is something the model has not learned. */
export function errorsAlong(x, r, { parts = 10, kind = 'number', k = 0 } = {}) {
  const cut = kind === 'class' ? { at: Int32Array.from(x, (v) => (ok(v) ? v : -1)), k } : partsOf(x, Math.max(2, Math.min(parts, Math.floor(r.length / 8))));
  const g = betweenGroups(r, cut.at, cut.k), list = Array.from({ length: cut.k }, () => ({ xs: 0, r: [] }));
  for (let i = 0; i < r.length; i++) if (cut.at[i] >= 0 && cut.at[i] < cut.k) { list[cut.at[i]].xs += x[i]; list[cut.at[i]].r.push(r[i]); }
  return {
    share: g.fair, chance: g.chance,
    parts: list.filter((p) => p.r.length).map((p) => { const m = moments(p.r), reach = p.r.length > 1 ? (studentReach(p.r.length - 1) * m.sd) / Math.sqrt(p.r.length) : NaN; return { x: p.xs / p.r.length, n: p.r.length, mean: m.mean, low: m.mean - reach, high: m.mean + reach }; }),
  };
}
/** Do the two go up together, whatever the shape of the curve? Spearman's { rho, chance, n }. */
export function together(a, b) {
  const rows = []; for (let i = 0; i < a.length; i++) if (ok(a[i]) && ok(b[i])) rows.push(i);
  const n = rows.length, { r } = pearson(ranks(rows.map((i) => a[i])), ranks(rows.map((i) => b[i])));
  return { rho: r, n, chance: n > 2 ? (Math.abs(r) >= 1 ? 0 : studentTail(r * Math.sqrt((n - 2) / (1 - r * r)), n - 2)) : NaN };
}

/* ── The worst mistakes ─────────────────────────────────────────────────────────────────────────────────────────────────── */

/** Rows where the model was most wrong, worst first: [{ i, real, said, off, sure?, chance? }]. Classes: the wrong ones, those it was most sure of first. Numbers: the largest errors. */
export function worstOf({ y, p, P = null, k = 0, n = p.length, most = 12 }) {
  const list = [];
  if (k > 0) for (let i = 0; i < n; i++) { if (p[i] !== y[i]) { const sure = P ? P[i * k + p[i]] : NaN, chance = P ? P[i * k + y[i]] : NaN; list.push({ i, real: y[i], said: p[i], sure, chance, off: P ? sure : 1 }); } }
  else for (let i = 0; i < n; i++) list.push({ i, real: y[i], said: p[i], off: Math.abs(y[i] - p[i]) });
  return list.sort((a, b) => b.off - a.off || a.chance - b.chance || a.i - b.i).slice(0, most);
}

/* ── Groups ─────────────────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * How well every row sits in its group, from −1 (nearer to another one) to 1. Groups below 0 are noise and left out, but counted.
 * Returns { mean, n, sampled, noise, groups: [{ id, n, rows (looked at), mean, below (share under 0), values (sorted, highest first) }], each, list }.
 */
export function* silhouetteOf(X, n, d, labels, { most = 1500, rng = makeRng(1) } = {}) {
  const sizes = new Map();
  let noise = 0;
  for (let i = 0; i < n; i++) if (labels[i] >= 0) sizes.set(labels[i], (sizes.get(labels[i]) ?? 0) + 1); else noise++;
  const some = n > most ? Array.from(rng.some(n, most)).sort((a, b) => a - b) : Array.from({ length: n }, (_, i) => i), list = some.filter((i) => labels[i] >= 0);
  const ids = [...sizes.keys()].sort((a, b) => a - b), at = new Map(ids.map((g, i) => [g, i])), g = Int32Array.from(list, (i) => at.get(labels[i])), k = ids.length, size = new Float64Array(k);
  for (const c of g) size[c]++;
  const each = new Float64Array(list.length).fill(NaN), sum = new Float64Array(k), m = list.length;
  if (k > 1) for (let a = 0; a < m; a++) {
    sum.fill(0);
    const p = list[a] * d;
    for (let b = 0; b < m; b++) { const q = list[b] * d; let s = 0; for (let j = 0; j < d; j++) { const v = X[p + j] - X[q + j]; s += v * v; } sum[g[b]] += Math.sqrt(s); }
    let best = Infinity;
    for (let c = 0; c < k; c++) if (c !== g[a] && size[c] && sum[c] / size[c] < best) best = sum[c] / size[c];
    if (size[g[a]] > 1) { const own = sum[g[a]] / (size[g[a]] - 1), top = Math.max(own, best); each[a] = top > 0 ? (best - own) / top : 0; } else each[a] = 0;
    if (a % 24 === 23) yield { done: a + 1, of: m };
  }
  const groups = ids.map((id, c) => {
    const values = Float64Array.from(each.filter((_, a) => g[a] === c)).sort().reverse();
    return { id, n: sizes.get(id), rows: values.length, mean: values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN, below: values.length ? values.filter((v) => v < 0).length / values.length : NaN, values };
  });
  return { mean: m && k > 1 ? each.reduce((a, b) => a + b, 0) / m : NaN, n, rows: m, sampled: n > most, noise, groups, each, list };
}
/** The sum of the squared distances to the middle of the own group: what the elbow is drawn from, for any way of grouping. */
export function withinGroups(X, n, d, labels) {
  const at = new Map();
  for (let i = 0; i < n; i++) if (labels[i] >= 0) { let m = at.get(labels[i]); if (!m) at.set(labels[i], m = { n: 0, mean: new Float64Array(d) }); m.n++; for (let j = 0; j < d; j++) m.mean[j] += (X[i * d + j] - m.mean[j]) / m.n; }
  let s = 0;
  for (let i = 0; i < n; i++) { const m = at.get(labels[i]); if (m) for (let j = 0; j < d; j++) s += (X[i * d + j] - m.mean[j]) ** 2; }
  return s;
}
/** Where a falling curve bends most: { at, bend }, the point farthest under the straight line between its ends. bend from 0 (straight) to 1 (a corner). */
export function elbowOf(x, y) {
  const n = x.length, w = x[n - 1] - x[0], h = y[0] - Math.min(...y);
  if (n < 3 || !(h > 0) || !(w > 0)) return { at: -1, bend: 0 };
  let at = -1, bend = 0;
  for (let i = 1; i < n - 1; i++) { const gap = 1 - (x[i] - x[0]) / w - (y[i] - y[n - 1]) / (y[0] - y[n - 1]); if (gap > bend) { bend = gap; at = i; } }
  return { at, bend };
}
/** What sets each group apart: the mean of every column in every group, in deviations from the mean of all rows. { ids, sizes, values (groups × d), top: [j, …] of each } */
export function groupMeans(X, n, d, labels) {
  const ids = [...new Set(Array.from(labels).filter((v) => v >= 0))].sort((a, b) => a - b), at = new Map(ids.map((g, i) => [g, i])), k = ids.length, values = new Float64Array(k * d), sizes = new Float64Array(k);
  for (let i = 0; i < n; i++) { const g = at.get(labels[i]); if (g !== undefined) sizes[g]++; }
  for (let j = 0; j < d; j++) {
    const m = moments({ *[Symbol.iterator]() { for (let i = 0; i < n; i++) yield X[i * d + j]; } });
    for (let i = 0; i < n; i++) { const g = at.get(labels[i]); if (g !== undefined && m.sd > 0 && ok(X[i * d + j])) values[g * d + j] += (X[i * d + j] - m.mean) / m.sd / sizes[g]; }
  }
  return { ids, sizes, values, top: ids.map((_, g) => Array.from({ length: d }, (__, j) => j).sort((a, b) => Math.abs(values[g * d + b]) - Math.abs(values[g * d + a]) || a - b)) };
}

/* ── Questions to a trained model ───────────────────────────────────────────────────────────────────────────────────────── */

/**
 * What a model loses when one column is shuffled, so that it says nothing any more. ask(X, n) → answers, score(answers) → a number where more is
 * better. Yields { done, of, now: [{ j, mean, sd, drops }] } after each column and returns { base, columns (the most important first), rows, repeats }.
 * order(j, repeat): for tests, the row numbers in shuffled order.
 */
export async function* importanceOf({ X, n, d, ask, score, repeats = 5, seed = 1, columns = null, order = null }) {
  const base = score(await ask(X, n)), list = columns ?? Array.from({ length: d }, (_, j) => j), out = [], rng = makeRng(seed).fork('importance'), Z = Float64Array.from(X);
  for (const j of list) {
    const drops = [];
    for (let t = 0; t < repeats; t++) {
      const from = order ? order(j, t) : rng.order(n);
      for (let i = 0; i < n; i++) Z[i * d + j] = X[from[i] * d + j];
      drops.push(base - score(await ask(Z, n)));
      yield { done: out.length * repeats + t + 1, of: list.length * repeats, base, now: out };
    }
    for (let i = 0; i < n; i++) Z[i * d + j] = X[i * d + j];
    const mean = drops.reduce((a, b) => a + b, 0) / repeats;
    out.push({ j, mean, sd: Math.sqrt(drops.reduce((a, b) => a + (b - mean) ** 2, 0) / repeats), drops });
  }
  return { base, rows: n, repeats, columns: [...out].sort((a, b) => b.mean - a.mean || a.j - b.j) };
}
/** The values of a column that are tried: all of them when there are few, else even steps between its 5th and 95th of 100. */
export function stepsOf(values, steps = 24) {
  const s = ascending(Array.from(values).filter(ok)), few = Float64Array.from(new Set(s));
  if (few.length <= steps) return few;
  // the same two ends as scikit-learn: places (n + 1/5)·q + 2/5, between two neighbours by a straight line
  const end = (q) => { const at = Math.min(s.length, Math.max(1, 0.4 + q * (s.length + 0.2))), i = Math.floor(at), rest = at - i; return i < s.length ? s[i - 1] * (1 - rest) + s[i] * rest : s[s.length - 1]; };
  const lo = end(0.05), hi = end(0.95);
  return hi > lo ? Float64Array.from({ length: steps }, (_, i) => (i === steps - 1 ? hi : lo + (i * (hi - lo)) / (steps - 1))) : Float64Array.of(s[0], s[s.length - 1]);
}
/**
 * What the model says on the whole when one column takes a value for all rows and everything else stays as it is. ask(X, n) gives `outs` numbers for
 * each row (probabilities: one for each class). Returns { at: the values, means: [outs lists], singles: [a few rows, each a list for output `single`] }.
 */
export async function* dependenceOf({ X, n, d, column, ask, steps = 24, values = null, outs = 1, single = 0, few = 24 }) {
  const at = values ?? stepsOf({ *[Symbol.iterator]() { for (let i = 0; i < n; i++) yield X[i * d + column]; } }, steps), Z = Float64Array.from(X);
  const means = Array.from({ length: outs }, () => new Float64Array(at.length)), one = someRows(n, few), shown = one.length, singles = Array.from({ length: shown }, () => new Float64Array(at.length));
  for (let s = 0; s < at.length; s++) {
    for (let i = 0; i < n; i++) Z[i * d + column] = at[s];
    const a = await ask(Z, n);
    for (let i = 0; i < n; i++) for (let o = 0; o < outs; o++) means[o][s] += a[i * outs + o] / n;
    for (let q = 0; q < shown; q++) singles[q][s] = a[one[q] * outs + single];
    yield { done: s + 1, of: at.length };
  }
  return { at, means, singles, rows: n };
}

/** Numbers of rows to learn from, growing by the same factor: [10, 21, 44, …, n]. */
export function rowSteps(n, { from = 10, steps = 6 } = {}) {
  const lo = Math.min(n, Math.max(2, from)), out = [];
  for (let i = 0; i < steps; i++) out.push(Math.round(lo * (n / lo) ** (steps > 1 ? i / (steps - 1) : 1)));
  return [...new Set(out)];
}
/** `rows` in random order, with the classes mixed evenly when `by` is given: any beginning of it is a fair small sample. */
export function fairOrder(rows, rng, by = null) {
  const mixed = Array.from(rng.order(rows.length), (i) => rows[i]);
  if (!by) return Int32Array.from(mixed);
  const size = new Map(), seen = new Map(), place = new Map();
  for (const r of mixed) size.set(by[r], (size.get(by[r]) ?? 0) + 1);
  const shift = new Map([...size.keys()].sort((a, b) => a - b).map((c, i, all) => [c, (i + 0.5) / all.length]));
  for (const r of mixed) { const c = by[r], i = seen.get(c) ?? 0; seen.set(c, i + 1); place.set(r, (i + shift.get(c)) / size.get(c)); }
  return Int32Array.from(mixed.sort((a, b) => place.get(a) - place.get(b)));
}
/**
 * Would more rows help? Trains on growing parts of the same rows, always measured on the same held-out ones. train({ rows, size, repeat }) → { train, test },
 * two scores (or a promise). Yields and returns { points: [{ size, train, test, trainSd, testSd, tries }] }, each the mean over the repeats done so far.
 */
export async function* learningCurve({ rows, sizes, repeats = 3, seed = 1, by = null, train, order = null }) {
  const rng = makeRng(seed).fork('learning'), tries = sizes.map((size) => ({ size, a: [], b: [] }));
  const stat = (v) => { const w = v.filter(ok), m = w.reduce((x, e) => x + e, 0) / w.length; return [m, Math.sqrt(w.reduce((x, e) => x + (e - m) ** 2, 0) / w.length)]; };
  const now = () => tries.filter((t) => t.b.length).map((t) => { const [tr, trainSd] = stat(t.a), [te, testSd] = stat(t.b); return { size: t.size, train: tr, test: te, trainSd, testSd, tries: t.b.length }; });
  let done = 0;
  for (let q = 0; q < repeats; q++) {
    const mixed = order ? order(q) : fairOrder(rows, rng, by);
    for (const t of tries) {
      if (q > 0 && t.size >= rows.length) { done++; continue; }       // all rows are all rows: once is enough
      const s = await train({ rows: Int32Array.from(mixed.slice(0, t.size)).sort(), size: t.size, repeat: q });
      if (s) { t.a.push(s.train); t.b.push(s.test); }
      yield { done: ++done, of: repeats * sizes.length, points: now() };
    }
  }
  return { points: now() };
}

/* ── Curves over the training ───────────────────────────────────────────────────────────────────────────────────────────── */

/** The best place of a curve: the first step that no later one beats by more than a thousandth of its whole range. better: 'down' or 'up'. */
export function bestStep(values, better = 'down') {
  const s = better === 'down' ? 1 : -1;
  let best = Infinity, lo = Infinity, hi = -Infinity;
  for (const v of values) if (ok(v)) { best = Math.min(best, s * v); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (best === Infinity) return -1;
  return Array.from(values).findIndex((v) => ok(v) && s * v <= best + (hi - lo) * 1e-3);
}
/** The first step from which on a curve stays within one hundredth of its range of where it ends. */
export function settledAt(values) {
  const list = Array.from(values), v = list.filter(ok), end = v.at(-1), room = (Math.max(...v) - Math.min(...v)) * 0.01;
  for (let i = list.length - 1; i >= 0; i--) if (ok(list[i]) && Math.abs(list[i] - end) > room) return Math.min(i + 1, list.length - 1);
  return 0;
}

/* ── The table before the training ──────────────────────────────────────────────────────────────────────────────────────── */

/** One column: where its values lie, what is missing, what is unusual. values: numbers, NaN is missing; a class column holds places in `classes`. */
export function columnOf(values, { kind = 'number', classes = null } = {}) {
  const n = values.length;
  if (kind === 'class') {
    const k = classes?.length ?? 0, counts = new Float64Array(k);
    let missing = 0;
    for (const v of values) if (v >= 0 && v < k) counts[v]++; else missing++;
    const used = counts.filter((c) => c > 0).length;
    return { kind, n: n - missing, missing, counts, distinct: used, constant: used < 2 };
  }
  const s = ascending(Array.from(values).filter(ok)), m = moments(s);
  let distinct = s.length ? 1 : 0, whole = true;
  for (let i = 0; i < s.length; i++) { if (i && s[i] !== s[i - 1]) distinct++; if (whole && s[i] !== Math.round(s[i])) whole = false; }
  const q1 = quantile(s, 0.25), q3 = quantile(s, 0.75), reach = 1.5 * (q3 - q1);
  let out = 0, far = 0;
  if (reach > 0) for (const v of s) { const e = v < q1 ? q1 - v : v > q3 ? v - q3 : 0; if (e > reach) out++; if (e > 2 * reach) far++; }
  // 1, 2, 3, … in the order of the rows
  let line = n > 2 && distinct === n && whole;
  for (let i = 1; line && i < n; i++) if (values[i] - values[i - 1] !== values[1] - values[0]) line = false;
  return { kind, n: s.length, missing: n - s.length, min: s[0], max: s.at(-1), mean: m.mean, sd: m.sd, skew: m.skew, median: quantile(s, 0.5), q1, q3, distinct, whole, out, far, constant: distinct < 2, rowNumber: line, shape: histogramOf(s, { whole }) };
}
/** How strongly two columns go together, whatever they hold: { value, sign } — numbers: Pearson's r; a number and classes: the correlation ratio η; two class columns: Cramér's V. The last two have no direction and are corrected for the gift of many classes. */
export function bond(a, b) {
  if (a.kind !== 'class' && b.kind !== 'class') return { value: pearson(a.values, b.values).r, sign: true };
  if (a.kind === 'class' && b.kind === 'class') return { value: cramer(a.values, b.values, a.k, b.k).fair, sign: false };
  const [g, v] = a.kind === 'class' ? [a, b] : [b, a];
  return { value: Math.sqrt(betweenGroups(v.values, g.values, g.k).fair), sign: false };
}
/** Cramér's V of two class columns: { plain, fair }; fair: with the correction by Bergsma, about 0 when they have nothing to do with each other. */
export function cramer(a, b, ka, kb) {
  const M = new Float64Array(ka * kb), A = new Float64Array(ka), B = new Float64Array(kb);
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] >= 0 && a[i] < ka && b[i] >= 0 && b[i] < kb) { M[a[i] * kb + b[i]]++; A[a[i]]++; B[b[i]]++; n++; }
  const r = A.filter((v) => v > 0).length, c = B.filter((v) => v > 0).length;
  if (r < 2 || c < 2) return { plain: NaN, fair: NaN };
  let chi = 0;
  for (let i = 0; i < ka; i++) for (let j = 0; j < kb; j++) { const e = (A[i] * B[j]) / n; if (e > 0) chi += (M[i * kb + j] - e) ** 2 / e; }
  const phi = chi / n, less = Math.max(0, phi - ((r - 1) * (c - 1)) / (n - 1)), rr = r - (r - 1) ** 2 / (n - 1), cc = c - (c - 1) ** 2 / (n - 1);
  return { plain: Math.sqrt(phi / Math.min(r - 1, c - 1)), fair: Math.min(1, Math.sqrt(less / Math.min(rr - 1, cc - 1))) };
}
/**
 * How far one column alone gets: it is cut into parts, each part answers with its most common class (or its mean) in one half of the rows, and is
 * measured on the other half, both ways round. Classes: the share of right answers. Numbers: R². A column that gets (nearly) all alone may be the answer in disguise.
 */
export function alone(col, y, { k = 0, rng = makeRng(1) } = {}) {
  const n = y.length, parts = col.kind === 'class' ? { at: Int32Array.from(col.values, (v) => (ok(v) ? v : -1)), k: col.k } : partsOf(col.values, Math.max(2, Math.min(64, Math.floor(n / 10))));
  const g = parts.at.map((v) => v + 1), m = parts.k + 1, half = new Uint8Array(n);                // part 0: missing
  rng.order(n).forEach((row, i) => { half[row] = i % 2; });
  let right = 0, off = 0, mean = 0, all = 0;
  for (let i = 0; i < n; i++) mean += y[i] / n;
  for (const side of [0, 1]) {
    const table = new Float64Array(m * Math.max(1, k)), count = new Float64Array(m), total = new Float64Array(Math.max(1, k));
    let learned = 0;
    for (let i = 0; i < n; i++) if (half[i] !== side) { count[g[i]]++; learned++; if (k) { table[g[i] * k + y[i]]++; total[y[i]]++; } else { table[g[i]] += y[i]; total[0] += y[i]; } }
    const top = (from, at) => { let b = 0; for (let c = 1; c < k; c++) if (from[at + c] > from[at + b]) b = c; return b; }, usual = k ? top(total, 0) : total[0] / (learned || 1);
    const answer = Float64Array.from({ length: m }, (_, q) => (count[q] ? (k ? top(table, q * k) : table[q] / count[q]) : usual));
    for (let i = 0; i < n; i++) if (half[i] === side) { if (k) right += answer[g[i]] === y[i] ? 1 : 0; else { off += (y[i] - answer[g[i]]) ** 2; all += (y[i] - mean) ** 2; } }
  }
  if (!k) return all > 0 ? Math.max(0, 1 - off / all) : NaN;
  return Math.max(right, col.kind === 'class' ? 0 : nearest(col.values, y, half)) / n;
}
// the same question with a finer answer: every row takes the class of the row in the other half whose value is nearest
function nearest(x, y, half) {
  let right = 0;
  for (const side of [0, 1]) {
    const known = []; for (let i = 0; i < y.length; i++) if (half[i] !== side && ok(x[i])) known.push(i);
    if (!known.length) continue;
    known.sort((a, b) => x[a] - x[b]);
    for (let i = 0; i < y.length; i++) {
      if (half[i] !== side || !ok(x[i])) continue;
      let lo = 0, hi = known.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (x[known[m]] < x[i]) lo = m + 1; else hi = m; }
      const at = lo > 0 && x[i] - x[known[lo - 1]] < Math.abs(x[known[lo]] - x[i]) ? lo - 1 : lo;
      if (y[known[at]] === y[i]) right++;
    }
  }
  return right;
}

/**
 * Everything the page says about a table before the training. Rows, missing values, smallest and largest, classes: counted over all rows. Shapes, bonds
 * and the rest: over a fair sample of at most `most` rows (sampled: how many, or null). The bonds of very wide tables take fewer rows.
 * Returns { n, d, sampled, columns, target, balance, bonds: { values d × d, signed }, toTarget, strong, same, leaks, repeated, scales }.
 */
export function* lookAt({ X, y = null, n, d, columns = [], target = null, classes = null, missing = null }, { most = 20000, wide = 120, seed = 1 } = {}) {
  const rng = makeRng(seed).fork('look'), rows = n > most ? rng.some(n, most).sort() : null, m = rows ? most : n;
  const k = Array.isArray(classes) ? classes.length : typeof classes === 'number' ? classes : 0, out = { n, d, sampled: rows ? m : null, columns: [], target: null, balance: null };
  const ys = y ? (rows ? Float64Array.from(rows, (i) => y[i]) : y) : null, cols = [], of = 2 * d + 4;
  let work = 0, done = 0;
  for (let j = 0; j < d; j++) {
    const c = typeof columns[j] === 'string' ? { name: columns[j] } : columns[j] ?? {}, kind = c.kind === 'class' ? 'class' : 'number', values = Float64Array.from({ length: m }, (_, i) => X[(rows ? rows[i] : i) * d + j]);
    const info = columnOf(values, { kind, classes: c.classes });
    if (rows) {                                                      // what can be counted is counted over all rows
      let lo = Infinity, hi = -Infinity, gone = 0;
      const counts = kind === 'class' ? new Float64Array(c.classes?.length ?? 0) : null;
      for (let i = 0, q = j; i < n; i++, q += d) { const v = X[q]; if (!ok(v)) { gone++; continue; } if (v < lo) lo = v; if (v > hi) hi = v; if (counts && v >= 0 && v < counts.length) counts[v]++; }
      info.missing = gone; info.n = n - gone; info.constant = n - gone === 0 || lo === hi;
      if (counts) { info.counts = counts; info.distinct = counts.filter((v) => v > 0).length; } else { info.min = lo; info.max = hi; info.rowNumber &&= hi - lo === n - 1; }
      work += n;
    }
    info.filled = missing?.[j] ?? 0;
    out.columns.push({ j, name: String(c.name ?? `x${j + 1}`), classes: c.classes ?? null, of: c.of ?? null, unit: c.unit ?? null, ...info });
    cols.push({ kind, values, k: c.classes?.length ?? 0 });
    done++; work += m;
    if (work > 2e5) { work = 0; yield { done, of, what: 'columns' }; }
  }
  const answer = ys ? { kind: k ? 'class' : 'number', values: ys, k } : null;
  if (answer) {
    const info = columnOf(ys, { kind: answer.kind, classes: k ? Array(k).fill('') : null });
    if (k) { const counts = new Float64Array(k); for (let i = 0; i < n; i++) if (y[i] >= 0 && y[i] < k) counts[y[i]]++; info.counts = counts; const some = [...counts].filter((c) => c > 0); out.balance = { counts, k, most: Math.max(...counts), least: some.length ? Math.min(...some) : 0, empty: k - some.length, share: Math.max(...counts) / n }; }
    out.target = { name: String(target?.name ?? target ?? 'y'), classes: Array.isArray(classes) ? classes : k ? Array.from({ length: k }, (_, i) => `Class ${i + 1}`) : null, ...info };
  }

  // how everything goes together
  const shown = d <= wide ? out.columns.map((c) => c.j) : out.columns.filter((c) => !c.constant).slice(0, wide).map((c) => c.j), s = shown.length, take = Math.min(m, Math.max(400, Math.floor(1.2e8 / Math.max(1, s * s)))), picked = someRows(m, take);
  const cut = take < m ? (v) => Float64Array.from(picked, (i) => v[i]) : (v) => v, part = shown.map((j) => ({ ...cols[j], values: cut(cols[j].values) }));
  const values = new Float64Array(s * s), signed = new Uint8Array(s * s), strong = [], same = [];
  for (let a = 0; a < s; a++) {
    values[a * s + a] = out.columns[shown[a]].constant ? NaN : 1; signed[a * s + a] = part[a].kind === 'class' ? 0 : 1;
    for (let b = 0; b < a; b++) {
      const own = out.columns[shown[a]].of, t = own !== null && own === out.columns[shown[b]].of ? { value: NaN, sign: false } : bond(part[a], part[b]); // two categories of one column always push each other away
      values[a * s + b] = values[b * s + a] = t.value; signed[a * s + b] = signed[b * s + a] = t.sign ? 1 : 0;
      if (Math.abs(t.value) >= 0.9) { const pair = { a: shown[b], b: shown[a], value: t.value, sign: t.sign }; if (Math.abs(t.value) > 0.9999999 && part[a].kind === part[b].kind) same.push(pair); else strong.push(pair); }
      work += take; if (work > 1e6) { work = 0; yield { done: d + Math.floor((a * d) / s), of, what: 'bonds' }; }
    }
  }
  strong.sort((p, q) => Math.abs(q.value) - Math.abs(p.value));
  Object.assign(out, { bonds: { shown, values, signed, rows: take }, strong, same, toTarget: [], leaks: [], repeated: 0 });

  // how much each column has to do with the answer, and whether one of them gives it away
  if (answer && !out.target.constant) {
    const luck = k ? out.balance.share : 0;
    for (let j = 0; j < d; j++) {
      const c = out.columns[j];
      if (c.constant) { out.toTarget.push({ j, value: NaN, sign: false, alone: NaN }); continue; }
      const t = bond(cols[j], answer), by = alone(cols[j], ys, { k, rng: rng.fork('alone') }), follows = !k && c.kind !== 'class' ? Math.abs(together(cols[j].values, ys).rho) : 0;
      out.toTarget.push({ j, value: t.value, sign: t.sign, alone: by });
      if (m >= 30 && (k ? by >= 0.995 && luck < 0.95 : by >= 0.99 || follows >= 0.9995)) out.leaks.push({ j, alone: by, follows });
      work += m * 8; if (work > 1e6) { work = 0; yield { done: d + Math.floor(j / 2) + 2, of, what: 'answer' }; }
    }
  }
  const seen = new Map();
  for (let i = 0; i < m; i++) {
    const row = rows ? rows[i] : i;
    let h = y ? hashNumber(y[row]) : 2166136261;
    for (let j = 0; j < d; j++) h = Math.imul(h ^ hashNumber(X[row * d + j]), 16777619);
    const before = seen.get(h);
    if (before === undefined) seen.set(h, row); else if (sameRow(X, before * d, row * d, d) && (!y || y[before] === y[row])) out.repeated++;
    if (i % 4096 === 4095) yield { done: of - 1, of, what: 'rows' };
  }
  const spreads = out.columns.filter((c) => c.kind === 'number' && !c.constant && c.sd > 0).sort((a, b) => a.sd - b.sd);
  out.scales = spreads.length > 1 ? { small: spreads[0].j, large: spreads.at(-1).j, times: spreads.at(-1).sd / spreads[0].sd } : null;
  return out;
}
const bits = new DataView(new ArrayBuffer(8));
const hashNumber = (v) => { bits.setFloat64(0, v); return bits.getInt32(0) ^ Math.imul(bits.getInt32(4), 0x9e3779b1); };
const sameRow = (X, a, b, d) => { for (let j = 0; j < d; j++) if (!Object.is(X[a + j], X[b + j])) return false; return true; };
