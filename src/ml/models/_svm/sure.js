// From the scores of a support vector machine to probabilities, shared by linear-svm and kernel-svm. One number a for the whole model:
// p = softmax(a · scores), for two classes p = 1 / (1 + e^(−a·f)). So the most probable class is always the predicted one.

/**
 * The a that fits scores G (n × k) of rows the model has not seen best to their classes y: the log loss is convex in a, so its slope is cut in
 * halves until it is 0. The right class counts (n + 1) / (n + k), every other 1 / (n + k): then a stays finite when all rows are right.
 */
export function slopeOf(G, y, n, k) {
  const other = 1 / (n + k), right = (n + 1) / (n + k);
  const down = (a) => {                                     // −dL/da = Σ (mean of the scores by target − by probability)
    let sum = 0;
    for (let i = 0, p = 0; i < n; i++, p += k) {
      let top = -Infinity, all = 0, mean = 0, want = 0;
      for (let c = 0; c < k; c++) if (G[p + c] > top) top = G[p + c];
      for (let c = 0; c < k; c++) { const e = Math.exp(a * (G[p + c] - top)); all += e; mean += e * G[p + c]; want += (c === y[i] ? right : other) * G[p + c]; }
      sum += want - mean / all;
    }
    return sum;
  };
  if (!(down(0) > 0)) return 0;                             // the scores say nothing about the classes
  let low = 0, high = 1;
  while (down(high) > 0 && high < 1e6) { low = high; high *= 4; }
  for (let r = 0; r < 44; r++) { const mid = (low + high) / 2; if (down(mid) > 0) low = mid; else high = mid; }
  return (low + high) / 2;
}
/** Scores (n × k) as probabilities. Classes that are not in `seen` get 0. */
export function shareOf(G, a, n, k, seen) {
  const out = new Float64Array(n * k);
  for (let i = 0, p = 0; i < n; i++, p += k) {
    let top = -Infinity, all = 0;
    for (let c = 0; c < k; c++) if (seen[c] && G[p + c] > top) top = G[p + c];
    for (let c = 0; c < k; c++) if (seen[c]) all += out[p + c] = Math.exp(a * (G[p + c] - top));
    for (let c = 0; c < k; c++) out[p + c] /= all;
  }
  return out;
}
/** For two classes: scores f as the columns 0 and f. */
export function pairUp(f) { const out = new Float64Array(f.length * 2); for (let i = 0; i < f.length; i++) out[2 * i + 1] = f[i]; return out; }
