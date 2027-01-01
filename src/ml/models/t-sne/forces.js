// The numbers of t-SNE: the shares of the pairs and the two forces from all pairs.
import { reach } from '../_maps/reach.js';
import { gapOf } from '../_maps/numbers.js';

/* ── The shares of the pairs: P ── */
/** Every pair: p of i < j, one after the other in one list. A generator, like the next one: it yields the share that is done. */
export function* allPairs(Z, n, d, u, one) {
  const size = (n * (n - 1)) / 2, far = new Float64Array(size), P = new Float64Array(size), D = new Float64Array(n - 1), p = new Float64Array(n - 1), beta = new Float64Array(n), low = (i) => (i * (2 * n - i - 1)) / 2;
  const part = Math.max(1, Math.floor(2e7 / (n * (d + 60)))), tries = [];
  let own = null, dist = null;
  for (let i = 0, q = 0; i < n; i++) { for (let j = i + 1; j < n; j++) far[q++] = gapOf(Z, d, i, j); if (i % part === part - 1) yield (0.3 * (i + 1)) / n; }
  for (let i = 0; i < n; i++) {
    for (let j = 0, q = i - 1; j < i; q += n - j - 2, j++) D[j] = far[q];                      // pair (j, i) stands n − j − 2 places before (j + 1, i)
    for (let q = low(i), e = low(i + 1), j = i; q < e; q++) D[j++] = far[q];
    beta[i] = reach(D, 0, n - 1, u, p, i === one ? (b, h) => tries.push([b, h]) : null);
    if (i === one) { own = Float64Array.from(p); dist = Float64Array.from(D); }
    for (let j = 0, q = i - 1; j < i; q += n - j - 2, j++) P[q] += p[j] / (2 * n);
    for (let q = low(i), e = low(i + 1), j = i; q < e; q++) P[q] += p[j++] / (2 * n);
    if (i % part === part - 1) yield 0.3 + (0.7 * (i + 1)) / n;
  }
  const at = Int32Array.from({ length: n - 1 }, (_, j) => (j < one ? j : j + 1));
  return { full: true, P, n, beta, watch: { one, tries, at, far: dist, p: own } };
}
/** Only the nearest rows: pairs i < j in `to` from start[i] to start[i + 1], with their shares in P. near: from numbers.js. */
export function* nearPairs({ at, far }, n, k, u, one) {
  const p = new Float64Array(k), each = new Float64Array(n * k), beta = new Float64Array(n), part = Math.max(1, Math.floor(2e7 / (k * 200))), tries = [];
  let own = null;
  for (let i = 0; i < n; i++) {
    beta[i] = reach(far, i * k, k, u, p, i === one ? (b, h) => tries.push([b, h]) : null);
    each.set(p, i * k);
    if (i === one) own = Float64Array.from(p);
    if (i % part === part - 1) yield (i + 1) / n;
  }
  // both directions of a pair come together at the lower row
  const start = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) for (let q = i * k; q < i * k + k; q++) start[Math.min(i, at[q]) + 1]++;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const fill = Int32Array.from(start), to = new Int32Array(n * k), P = new Float64Array(n * k), place = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) for (let q = i * k; q < i * k + k; q++) { const j = at[q], a = Math.min(i, j), f = fill[a]++; to[f] = Math.max(i, j); P[f] = each[q] / (2 * n); }
  let out = 0;
  for (let i = 0; i < n; i++) {
    const low = start[i], high = start[i + 1], from = out;
    start[i] = out;
    for (let q = low; q < high; q++) { const j = to[q]; if (place[j] >= from) P[place[j]] += P[q]; else { place[j] = out; to[out] = j; P[out++] = P[q]; } }
  }
  start[n] = out;
  return { full: false, P: P.slice(0, out), to: to.slice(0, out), start, n, beta, watch: { one, tries, at: at.slice(one * k, one * k + k), far: far.slice(one * k, one * k + k), p: own } };
}
/** All shares of one row with the others, as a list of n numbers. */
export function sharesOf(pairs, i) {
  const { n, P, full } = pairs, out = new Float64Array(n);
  if (full) { const low = (a) => (a * (2 * n - a - 1)) / 2; for (let j = 0; j < n; j++) if (j !== i) out[j] = i < j ? P[low(i) + j - i - 1] : P[low(j) + i - j - 1]; return out; }
  for (let a = 0; a < n; a++) for (let q = pairs.start[a]; q < pairs.start[a + 1]; q++) { if (a === i) out[pairs.to[q]] = P[q]; else if (pairs.to[q] === i) out[a] = P[q]; }
  return out;
}

/* ── The forces ── */
/**
 * Pull and push of all pairs with i in [from, to), i < j: adds Σ p·w·(y_i − y_j) to `pull`, Σ w²·(y_i − y_j) to `push`, w = 1/(1 + |y_i − y_j|²),
 * and gives Σ w. Shares may be all pairs (P in one list) or null: then only the push is worked out.
 */
export function pushPairs(Y, n, P, from, to, pull, push) {
  let sum = 0;
  for (let i = from, q = P ? (from * (2 * n - from - 1)) / 2 : 0; i < to; i++) {
    const x = Y[2 * i], y = Y[2 * i + 1];
    let ax = 0, ay = 0, bx = 0, by = 0;
    if (P) {
      for (let j = i + 1, o = 2 * i + 2; j < n; j++, o += 2, q++) {
        const u = x - Y[o], v = y - Y[o + 1], w = 1 / (1 + u * u + v * v), a = P[q] * w, b = w * w;
        sum += w;
        const au = a * u, av = a * v, bu = b * u, bv = b * v;
        ax += au; ay += av; bx += bu; by += bv;
        pull[o] -= au; pull[o + 1] -= av; push[o] -= bu; push[o + 1] -= bv;
      }
      pull[2 * i] += ax; pull[2 * i + 1] += ay;
    } else {
      for (let j = i + 1, o = 2 * i + 2; j < n; j++, o += 2) {
        const u = x - Y[o], v = y - Y[o + 1], w = 1 / (1 + u * u + v * v), b = w * w, bu = b * u, bv = b * v;
        sum += w; bx += bu; by += bv; push[o] -= bu; push[o + 1] -= bv;
      }
    }
    push[2 * i] += bx; push[2 * i + 1] += by;
  }
  return sum;
}
/** The pull of the pairs that are neighbours. */
export function pullNear(Y, { n, P, to, start }, pull) {
  for (let i = 0; i < n; i++) {
    const x = Y[2 * i], y = Y[2 * i + 1];
    let ax = 0, ay = 0;
    for (let q = start[i], end = start[i + 1]; q < end; q++) {
      const o = 2 * to[q], u = x - Y[o], v = y - Y[o + 1], a = P[q] / (1 + u * u + v * v), au = a * u, av = a * v;
      ax += au; ay += av; pull[o] -= au; pull[o + 1] -= av;
    }
    pull[2 * i] += ax; pull[2 * i + 1] += ay;
  }
}

/** KL(P‖Q) = Σ p·log p − Σ p·log w + log Σ w, over the pairs that are kept. sum: Σ w over all ordered pairs. */
export function divergence(Y, pairs, sum) {
  const { n, P, full, to, start } = pairs;
  let all = 0, s = 0;
  if (full) for (let i = 0, q = 0; i < n; i++) { const x = Y[2 * i], y = Y[2 * i + 1]; for (let j = i + 1; j < n; j++, q++) { const p = P[q]; if (p > 1e-14) { const u = x - Y[2 * j], v = y - Y[2 * j + 1]; s += p * Math.log(p * (1 + u * u + v * v)); all += p; } } }
  else for (let i = 0; i < n; i++) { const x = Y[2 * i], y = Y[2 * i + 1]; for (let q = start[i]; q < start[i + 1]; q++) { const p = P[q], u = x - Y[2 * to[q]], v = y - Y[2 * to[q] + 1]; if (p > 0) { s += p * Math.log(p * (1 + u * u + v * v)); all += p; } } }
  return 2 * s + 2 * all * Math.log(sum);
}
