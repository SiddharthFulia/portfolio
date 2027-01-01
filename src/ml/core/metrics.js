// How good an answer is. y: the truth, p: the answer, P: probabilities n × k.

/** What the names of scores mean: label, which way is better, how to write it. A model adds its own in `scoreNames`, in the same form. */
export const SCORES = {
  r2: { label: 'R²', better: 'up', form: 'number' },
  rmse: { label: 'Root mean square error', better: 'down', form: 'number' },
  mae: { label: 'Mean absolute error', better: 'down', form: 'number' },
  accuracy: { label: 'Accuracy', better: 'up', form: 'percent' },
  f1: { label: 'F1, mean of the classes', better: 'up', form: 'percent' },
  logLoss: { label: 'Log loss', better: 'down', form: 'number' },
  auc: { label: 'Area under ROC', better: 'up', form: 'number' },
  silhouette: { label: 'Silhouette', better: 'up', form: 'number' },
  rand: { label: 'Adjusted Rand index', better: 'up', form: 'number' },
  kept: { label: 'Variance kept', better: 'up', form: 'percent' },
  rebuild: { label: 'Mean squared rebuild error', better: 'down', form: 'number' },
  ahead: { label: 'Error one step ahead', better: 'down', form: 'number' },
  naive: { label: 'Error of repeating the last value', better: 'down', form: 'number' },
  coverage: { label: 'Inside the 95 % band', better: 'up', form: 'percent' },
  solved: { label: 'Episodes that reach the goal', better: 'up', form: 'percent' },
  length: { label: 'Steps of an episode', better: 'up', form: 'number' },
  trust: { label: 'Trustworthiness', better: 'up', form: 'number' },
  near: { label: 'Nearest 10 rows kept', better: 'up', form: 'percent' },
  far: { label: 'Far distances in the right order', better: 'up', form: 'number' },
  fold: { label: 'Rows whose two best nodes do not touch', better: 'down', form: 'percent' },
  kl: { label: 'Kullback-Leibler divergence', better: 'down', form: 'number' },
  reward: { label: 'Reward of one run', better: 'up', form: 'number' },
  regret: { label: 'Regret', better: 'down', form: 'number' },
  best: { label: 'Best arm chosen', better: 'up', form: 'percent' },
  steps: { label: 'Steps to the goal', better: 'down', form: 'number' },
  gap: { label: 'Distance from the exact values', better: 'down', form: 'number' },
  inertia: { label: 'Mean squared distance to the centre', better: 'down', form: 'number' },
};

/** Mean of the squared errors. */
export function mse(y, p, n = y.length) {
  let s = 0;
  for (let i = 0; i < n; i++) { const e = y[i] - p[i]; s += e * e; }
  return s / n;
}
/** Mean of the absolute errors. */
export function mae(y, p, n = y.length) {
  let s = 0;
  for (let i = 0; i < n; i++) s += Math.abs(y[i] - p[i]);
  return s / n;
}
/** 1 − (squared errors / squared distances from the mean). When all y are equal: 1 for no error, else 0, as scikit-learn. */
export function r2(y, p, n = y.length) {
  let m = 0, a = 0, b = 0;
  for (let i = 0; i < n; i++) m += y[i];
  m /= n;
  for (let i = 0; i < n; i++) { a += (y[i] - p[i]) ** 2; b += (y[i] - m) ** 2; }
  return b > 0 ? 1 - a / b : a === 0 ? 1 : 0;
}
/** Share of right answers. */
export function accuracy(y, p, n = y.length) {
  let s = 0;
  for (let i = 0; i < n; i++) if (y[i] === p[i]) s++;
  return s / n;
}
/** −mean log of the probability that the right class got, P is n × k. Probabilities are kept above 1e-15. */
export function logLoss(y, P, k, n = y.length) {
  let s = 0;
  for (let i = 0; i < n; i++) s -= Math.log(Math.min(1, Math.max(1e-15, P[i * k + y[i]])));
  return s / n;
}
/** k × k counts, row: the truth, column: the answer. */
export function confusion(y, p, k, n = y.length) {
  const M = new Float64Array(k * k);
  for (let i = 0; i < n; i++) M[y[i] * k + p[i]]++;
  return M;
}
/** For each class { precision, recall, f1, support }, and their plain means in `mean` (over the classes that occur). */
export function precisionRecall(y, p, k, n = y.length) {
  const M = confusion(y, p, k, n), each = [];
  for (let c = 0; c < k; c++) {
    let said = 0, real = 0;
    for (let o = 0; o < k; o++) { said += M[o * k + c]; real += M[c * k + o]; }
    const hit = M[c * k + c], precision = said ? hit / said : 0, recall = real ? hit / real : 0;
    each.push({ precision, recall, f1: said + real ? (2 * hit) / (said + real) : 0, support: real, said });
  }
  const seen = each.filter((e) => e.support || e.said), mean = { precision: 0, recall: 0, f1: 0 };
  for (const key in mean) mean[key] = seen.reduce((a, e) => a + e[key], 0) / (seen.length || 1);
  return { each, mean };
}
/** Area under the ROC curve for y in {0, 1} and a score for each row; equal scores count half. NaN when only one class is there, or a score is NaN. */
export function rocAuc(y, score, n = y.length) {
  for (let i = 0; i < n; i++) if (Number.isNaN(score[i])) return NaN;             // NaN equals nothing, not even itself: the walk below would never end
  const order = Int32Array.from({ length: n }, (_, i) => i).sort((a, b) => score[a] - score[b]);
  let ranks = 0, ones = 0;
  for (let i = 0; i < n;) {
    let j = i, here = 0;
    while (j < n && score[order[j]] === score[order[i]]) { if (y[order[j]] > 0) here++; j++; }
    ranks += here * ((i + j + 1) / 2); ones += here; i = j;
  }
  return (ranks - (ones * (ones + 1)) / 2) / (ones * (n - ones));
}
/**
 * Mean silhouette: (b − a) / max(a, b), a the mean distance to the own group, b to the nearest other one. Distances between all
 * pairs, so pass few rows or `rows`, a list of row numbers that are looked at. Groups below 0 (noise) are left out.
 * each: a Float64Array that gets the value of every row. Gives NaN when there are fewer than 2 groups.
 */
export function silhouette(X, n, d, labels, { rows = null, each = null } = {}) {
  const list = (rows ? Array.from(rows) : Array.from({ length: n }, (_, i) => i)).filter((i) => labels[i] >= 0);
  const names = [...new Set(list.map((i) => labels[i]))], at = new Map(names.map((g, i) => [g, i]));
  const g = Int32Array.from(list, (i) => at.get(labels[i])), k = names.length, size = new Float64Array(k);
  if (k < 2) return NaN;
  for (const c of g) size[c]++;
  const sum = new Float64Array(k);
  let all = 0;
  for (let a = 0; a < list.length; a++) {
    sum.fill(0);
    const p = list[a] * d;
    for (let b = 0; b < list.length; b++) {
      const q = list[b] * d;
      let s = 0;
      for (let j = 0; j < d; j++) { const v = X[p + j] - X[q + j]; s += v * v; }
      sum[g[b]] += Math.sqrt(s);
    }
    let best = Infinity, value = 0;
    for (let c = 0; c < k; c++) if (c !== g[a] && sum[c] / size[c] < best) best = sum[c] / size[c];
    if (size[g[a]] > 1) { const own = sum[g[a]] / (size[g[a]] - 1), top = Math.max(own, best); value = top > 0 ? (best - own) / top : 0; }
    if (each) each[list[a]] = value;
    all += value;
  }
  return all / list.length;
}
/** How much two groupings agree, 1: the same, about 0: by chance. The names of the groups do not matter. */
export function adjustedRand(a, b, n = a.length) {
  const cell = new Map(), A = new Map(), B = new Map();
  for (let i = 0; i < n; i++) {
    const key = `${a[i]}|${b[i]}`;
    cell.set(key, (cell.get(key) ?? 0) + 1); A.set(a[i], (A.get(a[i]) ?? 0) + 1); B.set(b[i], (B.get(b[i]) ?? 0) + 1);
  }
  const pairs = (m) => { let s = 0; for (const v of m.values()) s += (v * (v - 1)) / 2; return s; };
  const same = pairs(cell), x = pairs(A), y = pairs(B), all = (n * (n - 1)) / 2;
  const chance = all ? (x * y) / all : 0, top = (x + y) / 2;
  return top === chance ? 1 : (same - chance) / (top - chance);
}
