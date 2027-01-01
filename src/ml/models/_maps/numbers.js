// What all maps (t-SNE, UMAP, self-organising map) need: nearest rows, the two widest directions, and how good a map is.
import { eigSym } from '../../core/linalg.js';
import { someRows } from '../../core/fit.js';

/** Squared distance of rows a and b of Z, given up once it is above `most`. */
export const gapOf = (Z, d, a, b, most = Infinity) => {
  let s = 0, j = 0;
  const p = a * d, q = b * d, whole = d - (d % 8);
  for (; j < whole; j += 8) {
    const u = Z[p + j] - Z[q + j], v = Z[p + j + 1] - Z[q + j + 1], w = Z[p + j + 2] - Z[q + j + 2], x = Z[p + j + 3] - Z[q + j + 3];
    const e = Z[p + j + 4] - Z[q + j + 4], f = Z[p + j + 5] - Z[q + j + 5], g = Z[p + j + 6] - Z[q + j + 6], h = Z[p + j + 7] - Z[q + j + 7];
    s += ((u * u + v * v) + (w * w + x * x)) + ((e * e + f * f) + (g * g + h * h));
    if (s > most) return s;
  }
  for (; j < d; j++) { const v = Z[p + j] - Z[q + j]; s += v * v; }
  return s;
};

/** Are all rows the same? Then there are no neighbours, and a map says nothing. */
export const allSame = (Z, n, d) => { for (let i = 1; i < n; i++) if (gapOf(Z, d, 0, i) > 0) return false; return true; };

const everyPair = (n, d, pairs) => 0.5 * n * n * (d + 15) <= pairs || n < 400;
const BACK = 16;                                         // rows that are remembered as having a row in their list
/**
 * The k nearest other rows of every row: { at: Int32Array n × k, far: Float64Array n × k (squared distances, the nearest first), exact }.
 * A generator: it yields the share that is done. Few rows: every pair is looked at. Many rows (more than `pairs` numbers to read):
 * trees of random cuts give first guesses, then the neighbours of neighbours are tried until little changes (nearest neighbour descent).
 */
export function* nearest(Z, n, d, k, rng, { pairs = 1e10 } = {}) {
  const at = new Int32Array(n * k).fill(-1), far = new Float64Array(n * k).fill(Infinity);
  const put = (i, j, s) => {                             // j into the list of i, which stays sorted. Equal distances: the first one stays in front
    let p = i * k + k - 1;
    if (!(s < far[p])) return 0;
    const low = i * k;
    while (p > low && far[p - 1] > s) { far[p] = far[p - 1]; at[p] = at[p - 1]; p--; }
    far[p] = s; at[p] = j;
    return 1;
  };
  if (everyPair(n, d, pairs)) {
    const part = Math.max(1, Math.min(n, Math.floor(8e7 / (n * (d + 15)))));
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = far[i * k + k - 1], b = far[j * k + k - 1], s = gapOf(Z, d, i, j, a > b ? a : b);
        if (s < a) put(i, j, s);
        if (s < b) put(j, i, s);
      }
      if (i % part === part - 1) yield 1 - (1 - (i + 1) / n) ** 2;
    }
    return { at, far, exact: true };
  }
  if (k < 24 && n > 400) {                               // short lists find too few ways on, so longer ones are searched and cut
    const more = yield* nearest(Z, n, d, 24, rng, { pairs });
    for (let i = 0; i < n; i++) for (let p = 0; p < k; p++) { at[i * k + p] = more.at[i * 24 + p]; far[i * k + p] = more.far[i * 24 + p]; }
    return { at, far, exact: false };
  }
  const fresh = new Uint8Array(n * k), once = (i, j, s) => {  // the same, but j may be in the list already
    const low = i * k, end = low + k - 1;
    if (!(s < far[end])) return 0;
    for (let p = low; p <= end && far[p] <= s; p++) if (at[p] === j) return 0;
    let p = end;
    while (p > low && far[p - 1] > s) { far[p] = far[p - 1]; at[p] = at[p - 1]; fresh[p] = fresh[p - 1]; p--; }
    far[p] = s; at[p] = j; fresh[p] = 1;
    return 1;
  };
  const trees = 8, rounds = 10, leaf = Math.max(24, Math.min(60, k + 8)), all = trees + rounds, list = new Int32Array(n), side = new Uint8Array(n);
  let work = 0;
  for (let t = 0; t < trees; t++) {
    for (let i = 0; i < n; i++) list[i] = i;
    const open = [[0, n]];
    while (open.length) {
      const [low, high] = open.pop(), m = high - low;
      if (m <= leaf) {
        for (let a = low; a < high; a++) for (let b = a + 1; b < high; b++) { const i = list[a], j = list[b], x = far[i * k + k - 1], y = far[j * k + k - 1], s = gapOf(Z, d, i, j, x > y ? x : y); if (s < x) once(i, j, s); if (s < y) once(j, i, s); }
        work += (m * m * d) / 2;
      } else {                                           // cut half way between two random rows
        const a = list[low + rng.int(m)] * d, b = list[low + rng.int(m)] * d;
        let edge = 0, right = 0;
        for (let j = 0; j < d; j++) edge += 0.5 * (Z[a + j] - Z[b + j]) * (Z[a + j] + Z[b + j]);
        for (let q = low; q < high; q++) { let s = -edge; const r = list[q] * d; for (let j = 0; j < d; j++) s += (Z[a + j] - Z[b + j]) * Z[r + j]; const is = s > 0 || (s === 0 && rng.next() < 0.5) ? 1 : 0; side[list[q]] = is; right += is; }
        if (right < m * 0.02 || right > m * 0.98) for (let q = low; q < high; q++) side[list[q]] = rng.next() < 0.5 ? 1 : 0;
        let x = low, y = high - 1;
        while (x <= y) { if (side[list[x]]) { const s = list[x]; list[x] = list[y]; list[y] = s; y--; } else x++; }
        open.push([low, x], [x, high]);
        work += 2 * m * d;
      }
      if (work > 1e8) { work = 0; yield (t + 0.5) / all; }
    }
  }
  const few = Math.min(k, 24), others = new Int32Array(few + BACK), isNew = new Uint8Array(few + BACK), back = new Int32Array(n * BACK), count = new Uint8Array(n);
  for (let round = 0; round < rounds; round++) {
    let better = 0;
    count.fill(0);                                       // for each row some of the rows that have it in their list
    for (let i = 0; i < n; i++) for (let p = 0; p < few; p++) { const j = at[i * k + p]; if (j < 0) break; if (count[j] < BACK) back[j * BACK + count[j]++] = i; else if (rng.next() < 0.1) back[j * BACK + rng.int(BACK)] = i; }
    for (let i = 0; i < n; i++) {
      let m = 0;
      const low = i * k;
      for (let p = 0; p < few && m < few; p++) { if (at[low + p] < 0) break; isNew[m] = fresh[low + p]; fresh[low + p] = 0; others[m++] = at[low + p]; }
      for (let p = 0; p < count[i]; p++) { isNew[m] = 1; others[m++] = back[i * BACK + p]; }
      for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) {
        if (!isNew[a] && !isNew[b]) continue;
        const u = others[a], v = others[b];
        if (u === v) continue;
        const x = far[u * k + k - 1], y = far[v * k + k - 1], s = gapOf(Z, d, u, v, x > y ? x : y);
        if (s < x) better += once(u, v, s);
        if (s < y) better += once(v, u, s);
      }
      work += 0.5 * m * m * (d + 8);
      if (work > 1e8) { work = 0; yield (trees + round + i / n) / all; }
    }
    if (better < 0.001 * n * k) break;
  }
  for (let i = 0; i < n; i++) if (at[i * k + k - 1] < 0) for (let t = 0; at[i * k + k - 1] < 0 && t < 50 * k; t++) { const j = rng.int(n); if (j !== i) once(i, j, gapOf(Z, d, i, j, Infinity)); }
  return { at, far, exact: false };
}

/** About how many nanoseconds nearest() takes. */
export const searchCost = (n, d, k) => (everyPair(n, d, 1e10) ? 0.5 * n * n * (d + 15) + 300 * n * k : n * (Math.max(k, 24) + 30) * 120 * (d + 25));

/**
 * The directions in which the rows spread most: { dirs (m × d, each of length 1, its greatest entry positive), places (n × m), share
 * (part of the variance), middle }. From at most `most` rows when there are very many numbers.
 */
export function widest(Z, n, d, m = 2, { work = 1.5e8 } = {}) {
  const middle = new Float64Array(d), rows = someRows(n, Math.max(200, Math.min(n, Math.floor(work / (d * d))))), r = rows.length;
  for (let i = 0; i < r; i++) for (let j = 0, p = rows[i] * d; j < d; j++) middle[j] += Z[p + j] / r;
  const C = new Float64Array(d * d), v = new Float64Array(d);
  for (let i = 0; i < r; i++) {
    for (let j = 0, p = rows[i] * d; j < d; j++) v[j] = Z[p + j] - middle[j];
    for (let a = 0; a < d; a++) { const f = v[a], o = a * d; if (f !== 0) for (let b = a; b < d; b++) C[o + b] += f * v[b]; }
  }
  for (let a = 0; a < d; a++) for (let b = a; b < d; b++) C[b * d + a] = C[a * d + b] /= r;
  const { values, vectors } = eigSym(C, d), dirs = new Float64Array(m * d), places = new Float64Array(n * m), share = new Float64Array(m);
  let all = 0;
  for (let j = 0; j < d; j++) all += Math.max(0, values[j]);
  for (let c = 0; c < Math.min(m, d); c++) { dirs.set(vectors.subarray(c * d, c * d + d), c * d); share[c] = all > 0 ? Math.max(0, values[c]) / all : 0; }
  for (let i = 0; i < n; i++) for (let c = 0; c < m; c++) { let s = 0; for (let j = 0; j < d; j++) s += (Z[i * d + j] - middle[j]) * dirs[c * d + j]; places[i * m + c] = s; }
  return { dirs, places, share, middle };
}

/** The `most` nearest other rows of one row, as sorted lists. way(j) gives the squared distance to row j. */
function closest(n, self, most, way, at, far) {
  let m = 0;
  for (let j = 0; j < n; j++) {
    if (j === self) continue;
    const s = way(j);
    if (m === most && !(s < far[m - 1])) continue;
    let p = m < most ? m++ : m - 1;
    while (p > 0 && far[p - 1] > s) { far[p] = far[p - 1]; at[p] = at[p - 1]; p--; }
    far[p] = s; at[p] = j;
  }
  return m;
}

/**
 * How many of the K nearest rows in the table are also among the K nearest on the map, for K = 1 … most. Looked at from a few rows.
 * const k = keeping(Z, n, d); k.of(Y) → Float64Array of shares for K = 1 … k.most; k.chance: the same for a map at random.
 */
export function keeping(Z, n, d, { most = 100, rows = 200 } = {}) {
  const K = Math.max(1, Math.min(most, n - 2)), list = someRows(n, rows), m = list.length, place = new Int32Array(n), at = new Int32Array(K), far = new Float64Array(K), known = new Int32Array(m * K);
  for (let r = 0; r < m; r++) { const i = list[r]; closest(n, i, K, (j) => gapOf(Z, d, i, j, Infinity), at, far); known.set(at, r * K); }
  const sum = (Y, each) => {
    const hits = new Float64Array(K);
    for (let r = 0; r < m; r++) {
      const i = list[r], x = Y[i * 2], y = Y[i * 2 + 1];
      for (let p = 0; p < K; p++) place[known[r * K + p]] = p + 1;
      closest(n, i, K, (j) => { const u = Y[j * 2] - x, v = Y[j * 2 + 1] - y; return u * u + v * v; }, at, far);
      for (let p = 0; p < K; p++) { const q = place[at[p]]; if (q) hits[Math.max(q - 1, p)]++; }
      for (let p = 0; p < K; p++) place[known[r * K + p]] = 0;
    }
    for (let p = 1; p < K; p++) hits[p] += hits[p - 1];
    for (let p = 0; p < K; p++) each[p] = hits[p] / (m * (p + 1));
    return each;
  };
  return { most: K, of: (Y) => sum(Y, new Float64Array(K)), chance: Float64Array.from({ length: K }, (_, p) => (p + 1) / (n - 1)) };
}

/**
 * Three numbers for a map Y (n × 2) of the rows Z: { trust, near, far }.
 * trust: trustworthiness as scikit-learn has it, near: share of the k nearest rows that stay the k nearest, far: rank correlation of
 * all distances. From `rows` rows at even distances (Infinity: all, then trust is exactly that of scikit-learn when no distances are equal).
 */
export function judgeMap(Z, n, d, Y, { k = 10, rows = 500 } = {}) {
  const K = Math.min(k, Math.floor((n - 1) / 2));
  if (K < 1) return {};
  const list = someRows(n, rows), m = list.length, real = new Float64Array(n), at = new Int32Array(K), far = new Float64Array(K);
  let lost = 0, hits = 0;
  for (const i of list) {
    for (let j = 0; j < n; j++) real[j] = j === i ? -1 : gapOf(Z, d, i, j, Infinity);
    const x = Y[i * 2], y = Y[i * 2 + 1];
    closest(n, i, K, (j) => { const u = Y[j * 2] - x, v = Y[j * 2 + 1] - y; return u * u + v * v; }, at, far);
    for (let p = 0; p < K; p++) {
      const j = at[p], s = real[j];
      let rank = 0;                                      // place of j among the neighbours in the table, the nearest is 1. Row i itself counts as the 1
      for (let q = 0; q < n; q++) if (real[q] < s || (real[q] === s && q < j)) rank++;
      if (rank > K) lost += rank - K; else hits++;
    }
  }
  const some = someRows(n, 220), q = some.length, a = new Float64Array((q * (q - 1)) / 2), b = new Float64Array(a.length);
  for (let i = 0, p = 0; i < q; i++) for (let j = i + 1; j < q; j++, p++) { a[p] = gapOf(Z, d, some[i], some[j], Infinity); b[p] = (Y[some[i] * 2] - Y[some[j] * 2]) ** 2 + (Y[some[i] * 2 + 1] - Y[some[j] * 2 + 1]) ** 2; }
  return { trust: 1 - (2 / (m * K * (2 * n - 3 * K - 1))) * lost, near: hits / (m * K), far: rankTogether(a, b) };
}
/** Spearman's rank correlation. Equal numbers share the mean of their ranks. 0 when one of the lists has only one value. */
export function rankTogether(a, b) {
  const n = a.length, ranks = (v) => {
    const order = Uint32Array.from({ length: n }, (_, i) => i).sort((p, q) => v[p] - v[q]), r = new Float64Array(n);
    for (let i = 0; i < n;) { let j = i; while (j < n && v[order[j]] === v[order[i]]) j++; for (let p = i; p < j; p++) r[order[p]] = (i + j - 1) / 2; i = j; }
    return r;
  };
  const x = ranks(a), y = ranks(b), mean = (n - 1) / 2;
  let xy = 0, xx = 0, yy = 0;
  for (let i = 0; i < n; i++) { const u = x[i] - mean, v = y[i] - mean; xy += u * v; xx += u * u; yy += v * v; }
  return xx > 0 && yy > 0 ? xy / Math.sqrt(xx * yy) : 0;
}

/* ── Rows that a map keeps, to find the place of other rows ── */
const ROOM = 250000;                                     // numbers of the table that a saved map keeps at most
const key = (X, p, d) => { let h = 0x811c9dc5; for (let j = 0; j < d; j++) { const v = Math.fround(X[p + j]); INTO[0] = v; h = Math.imul(h ^ BITS[0], 0x01000193); h ^= h >>> 15; } return h >>> 0; };
const INTO = new Float32Array(1), BITS = new Int32Array(INTO.buffer);

/** The rows that are kept beside the map (all of them when there is room), rounded to 32 bits: { rows: Float32Array, kept: Int32Array }. */
export function keepRows(X, n, d) {
  const kept = someRows(n, Math.max(5, Math.min(n, Math.floor(ROOM / d)))), rows = new Float32Array(kept.length * d);
  for (let i = 0; i < kept.length; i++) for (let j = 0; j < d; j++) rows[i * d + j] = X[kept[i] * d + j];
  return { rows, kept };
}
/** finder(rows, m, d)(X, p) → number of the kept row that is the same as the row of X at place p, or −1. */
export function finder(rows, m, d) {
  const first = new Map(), next = new Int32Array(m).fill(-1);
  for (let i = m - 1; i >= 0; i--) { const h = key(rows, i * d, d); next[i] = first.get(h) ?? -1; first.set(h, i); }
  return (X, p) => {
    for (let i = first.get(key(X, p, d)) ?? -1; i >= 0; i = next[i]) { let same = true; for (let j = 0; j < d && same; j++) same = rows[i * d + j] === Math.fround(X[p + j]); if (same) return i; }
    return -1;
  };
}
/** A number that fits into 32 bits with as few digits as it needs, for short files. */
export const shortOf = (v) => { for (let digits = 6; digits < 9; digits++) { const s = Number(v.toPrecision(digits)); if (Math.fround(s) === v) return s; } return Number(v.toPrecision(9)); };
