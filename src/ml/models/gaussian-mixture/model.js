// A mixture of Gaussians: the rows are thought of as drawn from k bell curves in all columns, and every row belongs to each of them by a share.
// Expectation maximisation (EM) finds the curves: from a k-means start, from random rows, or piece by piece.
import { apply, batches, spread } from '../../core/data.js';
import { cholesky } from '../../core/linalg.js';
import { columnsOf, fitTo, flowOf, say, someRows, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], TINY = 10 * Number.EPSILON;
// how many numbers one covariance has: all pairs of columns, one for each column, or one in all
const room = (shape, d) => (shape === 'full' ? d * d : shape === 'diag' ? d : 1);
const empty = (k, d, shape, floor) => ({ k, d, shape, floor, shares: new Float64Array(k).fill(1 / k), centres: new Float64Array(k * d), covs: new Float64Array(k * room(shape, d)) });
const copy = (g) => ({ ...g, shares: Float64Array.from(g.shares), centres: Float64Array.from(g.centres), covs: Float64Array.from(g.covs) });

/* ── The density ── */

/** What the density needs: W with WᵀW = Σ⁻¹, the inverse of the Cholesky triangle, and the log of all that stands before the exponential. */
function ready({ k, d, shape, floor, shares, covs }) {
  const m = room(shape, d), W = new Float64Array(k * m), lead = new Float64Array(k);
  for (let c = 0; c < k; c++) {
    const a = c * m;
    let half = 0;                                        // −½ log det Σ
    if (shape === 'full') {
      const A = covs.slice(a, a + m);
      let L = cholesky(A, d);
      for (let more = Math.max(floor, 1e-12), t = 0; !L && t < 40; more *= 10, t++) { for (let j = 0; j < d; j++) A[j * d + j] += more; L = cholesky(A, d); }
      for (let j = 0; j < d; j++) {
        W[a + j * d + j] = 1 / L[j * d + j];
        half += Math.log(W[a + j * d + j]);
        for (let i = j + 1; i < d; i++) { let s = 0; for (let q = j; q < i; q++) s -= L[i * d + q] * W[a + q * d + j]; W[a + i * d + j] = s / L[i * d + i]; }
      }
    } else for (let j = 0; j < m; j++) { W[a + j] = 1 / Math.sqrt(covs[a + j]); half += Math.log(W[a + j]) * (shape === 'round' ? d : 1); }
    lead[c] = Math.log(shares[c]) - (d / 2) * Math.log(2 * Math.PI) + half;
  }
  return { W, lead };
}

/** log πₖN(x | μₖ, Σₖ) of one row for every group into q, x − μₖ into D. Gives the group with the greatest. */
function logs(Z, p, { k, d, shape, centres }, { W, lead }, D, q) {
  let best = 0;
  for (let c = 0, a = 0, b = 0; c < k; c++, a += d) {
    let far = 0;
    for (let j = 0; j < d; j++) D[a + j] = Z[p + j] - centres[a + j];
    if (shape === 'full') {
      for (let j = 0; j < d; j++, b += d) { let v = 0; for (let l = 0; l <= j; l++) v += W[b + l] * D[a + l]; far += v * v; }
    } else if (shape === 'diag') { for (let j = 0; j < d; j++, b++) { const v = D[a + j] * W[b]; far += v * v; } }
    else { for (let j = 0; j < d; j++) far += D[a + j] * D[a + j]; far *= W[b] * W[b]; b++; }
    q[c] = lead[c] - far / 2;
    if (q[c] > q[best]) best = c;
  }
  return best;
}
/** q becomes the shares of the row, gives the log of the density. Nothing overflows, since the greatest is taken out first. */
function share(q, k, best) {
  const top = q[best];
  let all = 0;
  if (!(top > -Infinity)) { q.fill(1 / k); return -1e300; }  // farther away than numbers reach
  for (let c = 0; c < k; c++) all += q[c] = Math.exp(q[c] - top);
  for (let c = 0; c < k; c++) q[c] /= all;
  return top + Math.log(all);
}

/* ── The two steps ── */

const tally = ({ k, d, shape }) => ({ n: new Float64Array(k), s: new Float64Array(k * d), S: new Float64Array(k * room(shape, d)) });
/**
 * E step for the rows from … to: adds to `sum` what the M step needs (n = Σr, s = Σrδ, S = Σrδδᵀ with δ = x − μₖ) and gives the sum of the
 * log densities. who, sure, R take the greatest group of each row, its share, and all shares.
 */
function expect(Z, from, to, g, w, sum = null, { rows = null, who = null, sure = null, R = null } = {}) {
  const { k, d, shape } = g, D = new Float64Array(k * d), q = new Float64Array(k), m = room(shape, d);
  let total = 0;
  for (let i = from; i < to; i++) {
    const best = logs(Z, (rows ? rows[i] : i) * d, g, w, D, q);
    total += share(q, k, best);
    if (who) who[i] = best;
    if (sure) sure[i] = q[best];
    if (R) R.set(q, i * k);
    if (!sum) continue;
    for (let c = 0; c < k; c++) {
      const r = q[c], a = c * d, b = c * m;
      if (r < 1e-200) continue;
      sum.n[c] += r;
      for (let j = 0; j < d; j++) {
        const v = r * D[a + j];
        sum.s[a + j] += v;
        if (shape === 'full') for (let l = 0, o = b + j * d; l <= j; l++) sum.S[o + l] += v * D[a + l];
        else sum.S[shape === 'diag' ? b + j : b] += v * D[a + j];
      }
    }
  }
  return total;
}
/** M step: shares, centres and covariances from the sums of the E step. Changes g. */
function maximise(g, { n, s, S }) {
  const { k, d, shape, floor, shares, centres, covs } = g, m = room(shape, d), step = new Float64Array(d);
  let all = 0;
  for (let c = 0; c < k; c++) all += n[c] + TINY;
  for (let c = 0; c < k; c++) {
    const N = n[c] + TINY, a = c * d, b = c * m;
    shares[c] = N / all;
    for (let j = 0; j < d; j++) { step[j] = s[a + j] / N; centres[a + j] += step[j]; }
    if (shape === 'full') {
      for (let j = 0; j < d; j++) for (let l = 0; l <= j; l++) covs[b + j * d + l] = covs[b + l * d + j] = S[b + j * d + l] / N - step[j] * step[l] + (j === l ? floor : 0);
    } else if (shape === 'diag') for (let j = 0; j < d; j++) covs[b + j] = Math.max(0, S[b + j] / N - step[j] * step[j]) + floor;
    else { let v = S[b] / N; for (let j = 0; j < d; j++) v -= step[j] * step[j]; covs[b] = Math.max(0, v) / d + floor; }
  }
  return g;
}

/* ── Where it starts ── */

/** One bell curve over all rows. */
function whole(Z, n, d, shape, floor) {
  const g = empty(1, d, shape, floor), sum = tally(g);
  g.covs.fill(1);
  if (shape === 'full') g.covs.forEach((_, i) => { g.covs[i] = i % (d + 1) ? 0 : 1; });
  expect(Z, 0, n, g, ready(g), sum);
  return maximise(g, sum);
}
/** The best of a few k-means runs on at most 20,000 rows: the group of every row. */
function groupsOf(Z, n, d, k, rng, tries = 4) {
  const m = Math.min(n, 20000), rows = m < n ? rng.some(n, m) : null, at = (i) => (rows ? rows[i] : i) * d, far = new Float64Array(m);
  let least = Infinity, kept = null, rounds = 0;
  const nearest = (p, C) => { let best = Infinity, who = 0; for (let c = 0, a = 0; c < k; c++, a += d) { let s = 0; for (let j = 0; j < d; j++) { const v = Z[p + j] - C[a + j]; s += v * v; } if (s < best) { best = s; who = c; } } nearest.far = best; return who; };
  for (let t = 0; t < tries; t++) {
    const C = new Float64Array(k * d), near = new Int32Array(m).fill(-1);
    far.fill(Infinity);
    for (let c = 0; c < k; c++) {
      const p = at(c ? rng.weighted(far) : rng.int(m));
      C.set(Z.subarray(p, p + d), c * d);
      for (let i = 0; i < m; i++) { let s = 0; const r = at(i); for (let j = 0; j < d; j++) { const v = Z[r + j] - Z[p + j]; s += v * v; } if (s < far[i]) far[i] = s; }
    }
    let loss = 0, round = 0;
    for (let moved = true; moved && round < 60; round++) {
      const sum = new Float64Array(k * d), size = new Float64Array(k);
      moved = false; loss = 0;
      for (let i = 0; i < m; i++) { const p = at(i), c = nearest(p, C); loss += nearest.far; if (near[i] !== c) { near[i] = c; moved = true; } size[c]++; for (let j = 0; j < d; j++) sum[c * d + j] += Z[p + j]; }
      for (let c = 0; c < k; c++) if (size[c]) for (let j = 0; j < d; j++) C[c * d + j] = sum[c * d + j] / size[c];
    }
    if (loss < least) { least = loss; kept = C; rounds = round; }
  }
  return { near: Int32Array.from({ length: n }, (_, i) => nearest(i * d, kept)), rounds };
}
/** An M step in which every row belongs wholly to one group. */
function fromGroups(Z, n, near, g) {
  const { k, d, shape, centres } = g, m = room(shape, d), sum = tally(g);
  for (let i = 0; i < n; i++) { sum.n[near[i]]++; for (let j = 0; j < d; j++) centres[near[i] * d + j] += Z[i * d + j]; }
  for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) centres[c * d + j] /= sum.n[c] || 1;
  for (let i = 0; i < n; i++) {
    const a = near[i] * d, b = near[i] * m, p = i * d;
    for (let j = 0; j < d; j++) {
      const v = Z[p + j] - centres[a + j];
      if (shape === 'full') for (let l = 0; l <= j; l++) sum.S[b + j * d + l] += v * (Z[p + l] - centres[a + l]);
      else sum.S[shape === 'diag' ? b + j : b] += v * v;
    }
  }
  return maximise(g, sum);
}
/** k rows as centres, and the spread of the whole table for every group. */
function fromRows(Z, n, k, all, rng) {
  const { d, shape, floor } = all, g = empty(k, d, shape, floor), m = room(shape, d);
  rng.some(n, k).forEach((row, c) => { g.centres.set(Z.subarray(row * d, row * d + d), c * d); g.covs.set(all.covs, c * m); });
  return g;
}

/** The groups from left to right in the first column, so that the same answer always has the same names. */
function inLine(g, who = null) {
  const { k, d, shape } = g, m = room(shape, d), old = copy(g), order = Array.from({ length: k }, (_, c) => c).sort((a, b) => old.centres[a * d] - old.centres[b * d] || a - b), place = new Int32Array(k);
  order.forEach((from, c) => { place[from] = c; g.shares[c] = old.shares[from]; g.centres.set(old.centres.subarray(from * d, from * d + d), c * d); g.covs.set(old.covs.subarray(from * m, from * m + m), c * m); });
  if (who) for (let i = 0; i < who.length; i++) who[i] = place[who[i]];
  return g;
}

/* ── EM piece by piece (Cappé and Moulines 2009): the sums of the E step are running means over the pieces ── */

/** Running means of Σr, Σrx and Σrxxᵀ for each row, as a mixture has them. */
function meansOf(g) {
  const { k, d, shape, shares, centres, covs } = g, m = room(shape, d), at = tally(g);
  for (let c = 0; c < k; c++) {
    const r = shares[c], a = c * d, b = c * m;
    at.n[c] = r;
    for (let j = 0; j < d; j++) {
      const u = centres[a + j];
      at.s[a + j] = r * u;
      if (shape === 'full') for (let l = 0; l <= j; l++) at.S[b + j * d + l] = r * (covs[b + j * d + l] + u * centres[a + l]);
      else at.S[shape === 'diag' ? b + j : b] += r * (covs[shape === 'diag' ? b + j : b] + u * u);
    }
  }
  return at;
}
/** One piece: E step on its rows, the running means move towards it by `rate`, M step. Gives the mean log density before the step. */
function learn(Z, rows, count, g, at, rate) {
  const { k, d, shape, floor, centres, covs, shares } = g, m = room(shape, d), sum = tally(g), total = expect(Z, 0, count, g, ready(g), sum, { rows });
  for (let c = 0; c < k; c++) {
    const a = c * d, b = c * m, N = sum.n[c], keep = 1 - rate, now = rate / count;
    at.n[c] = keep * at.n[c] + now * N;
    for (let j = 0; j < d; j++) {
      const u = centres[a + j], s = sum.s[a + j];
      // from δ = x − μ back to x: Σrxxᵀ = Σrδδᵀ + sμᵀ + μsᵀ + Nμμᵀ
      if (shape === 'full') for (let l = 0, o = b + j * d; l <= j; l++) at.S[o + l] = keep * at.S[o + l] + now * (sum.S[o + l] + s * centres[a + l] + u * sum.s[a + l] + N * u * centres[a + l]);
      else if (shape === 'diag') at.S[b + j] = keep * at.S[b + j] + now * (sum.S[b + j] + 2 * s * u + N * u * u);
    }
    if (shape === 'round') { let v = sum.S[b]; for (let j = 0; j < d; j++) v += 2 * sum.s[a + j] * centres[a + j] + N * centres[a + j] ** 2; at.S[b] = keep * at.S[b] + now * v; }
    for (let j = 0; j < d; j++) at.s[a + j] = keep * at.s[a + j] + now * (sum.s[a + j] + N * centres[a + j]);
    const r = at.n[c] + TINY / 100;
    shares[c] = r;
    for (let j = 0; j < d; j++) centres[a + j] = at.s[a + j] / r;
    if (shape === 'full') for (let j = 0; j < d; j++) for (let l = 0; l <= j; l++) covs[b + j * d + l] = covs[b + l * d + j] = at.S[b + j * d + l] / r - centres[a + j] * centres[a + l] + (j === l ? floor : 0);
    else if (shape === 'diag') for (let j = 0; j < d; j++) covs[b + j] = Math.max(0, at.S[b + j] / r - centres[a + j] ** 2) + floor;
    else { let v = at.S[b] / r; for (let j = 0; j < d; j++) v -= centres[a + j] ** 2; covs[b] = Math.max(0, v) / d + floor; }
  }
  let all = 0;
  for (let c = 0; c < k; c++) all += shares[c];
  for (let c = 0; c < k; c++) shares[c] /= all;
  return total / count;
}
const rateAt = (t, fall) => (t + 2) ** -fall;

/* ── How many groups ── */

const free = (k, d, shape) => k - 1 + k * d + k * (shape === 'full' ? (d * (d + 1)) / 2 : shape === 'diag' ? d : 1);
/** −2·log likelihood + free numbers · log n. like: the mean log density of a row. */
const bicOf = (like, n, k, d, shape) => -2 * like * n + free(k, d, shape) * Math.log(n);

/** EM from g until the rise is below tol or the rounds are used up. Gives the mean log density of a row. For the rounds nobody watches. */
function* climb(Z, n, g, { rounds, tol }) {
  const part = partOf(n, g);
  let like = -Infinity;
  for (let round = 0; ; round++) {
    const sum = tally(g), w = ready(g);
    let total = 0;
    for (let from = 0; from < n; from += part) { total += expect(Z, from, Math.min(n, from + part), g, w, sum); if (n > part && (yield)) return like; }
    const rise = total / n - like;
    like = total / n;
    if (round >= rounds || Math.abs(rise) < tol) return like;
    maximise(g, sum);
  }
}
// rows for about 30 ms of work
const partOf = (n, { k, d, shape }) => Math.max(64, Math.ceil(2e7 / (k * (4 * d + 2 * room(shape, d) + 30))));

/* ── The pictures ── */

function painter({ X, n, d, columns, show, S, Z }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), [u, v] = show, flat = d === 1;
  const x = Float64Array.from(rows, (r) => all.x[r]), y = flat ? new Float64Array(rows.length) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y });
  const axes = { x: columns[u], y: flat ? 'all on one line' : columns[v] }, real = (g, c, j) => g.centres[c * d + j] * S.scale[j] + S.mean[j];
  const spot = (g, c) => [real(g, c, u), flat ? 0 : real(g, c, v)];
  // the covariance of the two shown columns, in their own units: [uu, uv, vv]
  const square = ({ shape, covs }, c) => {
    const at = (i, j) => (shape === 'full' ? covs[c * d * d + i * d + j] : i !== j ? 0 : shape === 'diag' ? covs[c * d + i] : covs[c]) * S.scale[i] * S.scale[j];
    return flat ? [at(u, u), 0, (0.06 * (box.y1 - box.y0)) ** 2] : [at(u, u), at(u, v), at(v, v)];
  };
  const ellipse = (g, c) => {
    const [a, b, e] = square(g, c), half = (a + e) / 2, off = Math.hypot((a - e) / 2, b);
    return { rx: Math.sqrt(half + off), ry: Math.sqrt(Math.max(1e-300, half - off)), angle: 0.5 * Math.atan2(2 * b, a - e) };
  };
  const name = (c) => `Group ${c + 1}`;
  return {
    rows, spot, ellipse, count: rows.length,
    first: () => ({ points: { x, y }, axes }),
    shapes: (g) => ({
      marks: Array.from({ length: g.k }, (_, c) => { const [a, b] = spot(g, c); return { x: a, y: b, label: name(c), tone: TONES[c % 8] }; }),
      rings: Array.from({ length: g.k * 2 }, (_, i) => { const c = i >> 1, [a, b] = spot(g, c), e = ellipse(g, c), r = (i % 2) + 1; return { x: a, y: b, rx: e.rx * r, ry: e.ry * r, angle: e.angle, tone: TONES[c % 8] }; }),
    }),
    /** What the two shown columns alone say about every place. A Gaussian stays one when the other columns are left out. */
    ground(g, w = 56, h = 42) {
      const c = new Uint8Array(w * h), p = new Float32Array(w * h), q = new Float64Array(g.k);
      const parts = Array.from({ length: g.k }, (_, i) => { const [a, b, e] = square(g, i), det = Math.max(1e-300, a * e - b * b), [mx, my] = spot(g, i); return [mx, my, e / det, -b / det, a / det, Math.log(g.shares[i]) - Math.log(det) / 2]; });
      for (let r = 0, i = 0; r < h; r++) for (let s = 0; s < w; s++, i++) {
        const gx = box.x0 + ((s + 0.5) / w) * (box.x1 - box.x0), gy = box.y0 + ((r + 0.5) / h) * (box.y1 - box.y0);
        let best = 0;
        for (let j = 0; j < g.k; j++) { const t = parts[j], dx = gx - t[0], dy = gy - t[1]; q[j] = t[5] - (t[2] * dx * dx + 2 * t[3] * dx * dy + t[4] * dy * dy) / 2; if (q[j] > q[best]) best = j; }
        share(q, g.k, best);
        c[i] = best; p[i] = q[best];
      }
      return { w, h, ...box, c, p };
    },
    colours: (who) => ({ c: Int16Array.from(rows, (r) => who[r]) }),
    bars: (g) => ({ title: 'Share of the rows', items: Array.from(g.shares, (s, c) => ({ label: name(c), value: s, tone: TONES[c % 8] })) }),
    /** Where the M step would put the centre of group 1 from every place, all else as it is now: M(θ) − θ in the two shown columns. */
    flow(g, path, smooth) {
      const few = someRows(n, 300), m = few.length, { W, lead } = ready(g), { k, shape } = g, D = new Float64Array(k * d), q = new Float64Array(k), out = new Float64Array(d);
      const col = (j, i) => (shape === 'full' ? (i >= j ? W[i * d + j] : 0) : i === j ? W[shape === 'diag' ? i : 0] : 0);
      let uu = 0, uv = 0, vv = 0;
      for (let i = 0; i < d; i++) { const a = col(u, i), b = flat ? 0 : col(v, i); uu += a * a; uv += a * b; vv += b * b; }
      const rest = new Float64Array(m), far = new Float64Array(m), bu = new Float64Array(m), bv = new Float64Array(m), px = new Float64Array(m), py = new Float64Array(m);
      for (let i = 0; i < m; i++) {
        const p = few[i] * d;
        logs(Z, p, g, { W, lead }, D, q);
        let top = -Infinity, sum = 0;
        for (let c = 1; c < k; c++) if (q[c] > top) top = q[c];
        for (let c = 1; c < k; c++) sum += Math.exp(q[c] - top);
        rest[i] = k > 1 ? top + Math.log(sum) : -Infinity;
        for (let a = 0; a < d; a++) { let t = 0; for (let b = 0; b < d; b++) t += col(b, a) * D[b]; out[a] = t; }
        for (let a = 0; a < d; a++) { far[i] += out[a] * out[a]; bu[i] += out[a] * col(u, a); if (!flat) bv[i] += out[a] * col(v, a); }
        px[i] = Z[p + u]; py[i] = flat ? 0 : Z[p + v];
      }
      const slope = (a, b) => {
        const x0 = (a - S.mean[u]) / S.scale[u], y0 = flat ? 0 : (b - S.mean[v]) / S.scale[v], da = x0 - g.centres[u], db = flat ? 0 : y0 - g.centres[v];
        let N = TINY, sx = 0, sy = 0;
        for (let i = 0; i < m; i++) {
          const r = 1 / (1 + Math.exp(Math.min(700, rest[i] - lead[0] + (far[i] - 2 * da * bu[i] - 2 * db * bv[i] + da * da * uu + 2 * da * db * uv + db * db * vv) / 2)));
          N += r; sx += r * (px[i] - x0); sy += r * (py[i] - y0);
        }
        return [(sx / N) * S.scale[u], flat ? 0 : (sy / N) * S.scale[v]];
      };
      const wide = [box.x0, box.x1], high = [box.y0, box.y1], paths = [{ points: path.slice(), tone: 'main', label: 'the rounds of EM' }];
      if (smooth) paths.unshift({ points: smooth, tone: 'quiet', label: 'the smooth flow', dash: true });
      return { title: 'The pull on group 1', x: wide, y: high, axes, arrows: flowOf(slope, { x: wide, y: high }, 15, 11), at: path[path.length - 1], paths };
    },
    /** dθ/dt = M(θ) − θ for all numbers of the mixture at once, by Runge-Kutta: the way of the centre of group 1. null where it would take too long. */
    smooth(g, T = 24, steps = 48) {
      const few = someRows(n, 300), m = few.length, h = T / steps, size = [g.shares, g.centres, g.covs];
      if (steps * 4 * m * g.k * (4 * d + 2 * room(g.shape, d) + 30) > 4e8) return null;
      const slope = (now) => { const sum = tally(now), next = copy(now); expect(Z, 0, m, now, ready(now), sum, { rows: few }); maximise(next, sum); return [next.shares, next.centres, next.covs].map((a, i) => a.map((t, j) => t - [now.shares, now.centres, now.covs][i][j])); };
      const go = (from, by, k1) => ({ ...from, shares: from.shares.map((t, j) => Math.max(1e-300, t + by * k1[0][j])), centres: from.centres.map((t, j) => t + by * k1[1][j]), covs: from.covs.map((t, j) => t + by * k1[2][j]) });
      let now = copy(g);
      const path = [spot(now, 0)];
      for (let s = 0; s < steps; s++) {
        const a = slope(now), b = slope(go(now, h / 2, a)), c = slope(go(now, h / 2, b)), e = slope(go(now, h, c));
        now = go(now, h / 6, size.map((_, i) => a[i].map((t, j) => t + 2 * b[i][j] + 2 * c[i][j] + e[i][j])));
        path.push(spot(now, 0));
      }
      return path;
    },
  };
}
// "Row 17 is the least sure: …" from the shares of the shown rows
function leastSure(R, k, rows) {
  let row = rows[0], low = Infinity, sure = 0;
  for (const i of rows) { let a = 0; for (let c = 0; c < k; c++) a = Math.max(a, R[i * k + c]); if (a < low) { low = a; row = i; } if (a >= 0.95) sure++; }
  const order = Array.from({ length: k }, (_, c) => c).sort((a, b) => R[row * k + b] - R[row * k + a]);
  return { row, a: order[0], b: order[1], ra: R[row * k + order[0]], rb: R[row * k + order[1]], sure };
}
/** The lower bound after an M step, Σᵢ Σₖ rᵢₖ (log πₖN(xᵢ) − log rᵢₖ) / n with the shares R from before it, and the true mean log density. */
function boundAt(Z, n, g, R) {
  const { k, d } = g, w = ready(g), D = new Float64Array(k * d), q = new Float64Array(k);
  let bound = 0, like = 0;
  for (let i = 0; i < n; i++) {
    const best = logs(Z, i * d, g, w, D, q);
    for (let c = 0; c < k; c++) { const r = R[i * k + c]; if (r > 1e-200) bound += r * (q[c] - Math.log(r)); }
    like += share(q, k, best);
  }
  return { bound: bound / n, like: like / n };
}
const percent = (v) => `${v > 0.995 && v < 1 ? say(Math.floor(v * 1000) / 10) : Math.round(v * 100)} %`;

/* ── The training ── */

function* train({ X, n, d, columns, params, way, rng, show, look }) {
  const { shape, rounds, tol, floor, size, fall, choose } = params, pieces = way === 'pieces', s = spread(X, n, d);
  const S = { mean: s.mean, scale: params.scale ? s.scale : new Float64Array(d).fill(1) }, Z = apply(X, n, d, S), unit = S.scale.map((v, j) => v / s.scale[j]);
  let k = Math.min(params.k, n), units = 0, step = 0, over = false;
  for (let j = 0; j < d; j++) units += Math.log(S.scale[j]);      // log densities are told in the units of the table
  const most = Math.min(choose ? k : 8, n), tries = pieces ? 1 : params.starts, passes = pieces ? Math.min(rounds, 50) : rounds, of = 3 + passes + most + tries;
  const all = whole(Z, n, d, shape, floor), first = expect(Z, 0, n, all, ready(all)) / n - units, heavy = n * d * k > 30000;
  const paint = look ? painter({ X, n, d, columns, show, S, Z }) : null, pack = (g) => ({ ...copy(g), mean: S.mean, scale: S.scale });
  const bic = { x: Array.from({ length: most }, (_, i) => i + 1), y: [] }, chart = (at) => ({ title: 'How many groups?', axes: { x: 'groups', y: 'BIC, less is better' }, x: bic.x, lines: [{ label: 'BIC', y: bic.y.slice(), tone: 'main' }], at });

  const open = { phase: 'start', step: 0, of, values: { loss: -first } };
  if (look) Object.assign(open, { say: `One bell curve over all ${n} rows gives a mean log likelihood of ${say(first, 4)}.`, eq: 'objective', put: { K: 1, n, '\\ell': say(first, 4) }, views: { plane: { ...paint.first(), ...paint.shapes(all), field: paint.ground(all) }, bars: paint.bars(all), 'series:bic': chart(null), flow: paint.flow(all, [paint.spot(all, 0)], null) } });
  if (yield open) return pack(all);

  /* how many groups: one EM run for each number, at most 2,000 rows when it is only for the picture */
  function* count(known = null) {
    const m = Math.min(n, choose ? 20000 : 2000), rows = m < n ? rng.fork('count').some(n, m) : null, P = rows ? new Float64Array(m * d) : Z, by = rng.fork('bic');
    if (rows) for (let i = 0; i < m; i++) P.set(Z.subarray(rows[i] * d, rows[i] * d + d), i * d);
    let best = 1;
    for (let c = 1; c <= most && !over; c++) {
      let like = known && !rows && known.k === c ? known.like : -Infinity;
      if (like === -Infinity) {
        for (let t = 0; t < Math.min(3, pieces ? 1 : params.starts) && !over; t++) {
          const walk = climb(P, m, t === 1 ? fromRows(P, m, c, all, by) : fromGroups(P, m, groupsOf(P, m, d, c, by).near, empty(c, d, shape, floor)), { rounds, tol });
          for (;;) { const { done, value } = walk.next(over); if (done) { like = Math.max(like, value); break; } if (!look) over = (yield { phase: 'count', step, of, values: { loss: -first } }) || over; }
        }
      }
      if (over) break;
      bic.y.push(bicOf(like - units, m, c, d, shape));
      if (bic.y[c - 1] < bic.y[best - 1]) best = c;
      step++;
      const frame = { phase: 'count', step, of, values: { loss: -(known?.like ?? like) + units, ...(look && known?.k ? { bound: units - known.like } : {}) } };
      if (look) Object.assign(frame, {
        eq: 'bic', put: { K: c, p: free(c, d, shape), n: m, '\\mathrm{BIC}': say(bic.y[c - 1], 5) }, views: { 'series:bic': chart(best) },
        say: `${c} ${c > 1 ? 'groups have' : 'group has'} ${free(c, d, shape)} free numbers${pieces ? ' and, in full rounds,' : ' and'} a BIC of ${say(bic.y[c - 1], 5)}${rows ? ` on ${m} of the rows` : ''}. ${best === c ? 'The least so far.' : `Least is ${say(bic.y[best - 1], 5)} with ${best}.`}`,
      });
      over = (yield frame) || over;
    }
    return best;
  }
  if (choose) { k = yield* count(); if (over) return pack(all); }

  let best = null;
  for (let go = 1; go <= tries && !over; go++) {
    const by = rng.fork(`go ${go}`), watched = look && go === 1, who = new Int32Array(n), R = watched && n * k <= 2e5 ? new Float64Array(n * k) : null;
    let g, path = null, smooth = null, like = -Infinity, text;
    /* the start */
    if (way === 'random') {
      g = fromRows(Z, n, k, all, by);
      text = `${k === 1 ? 'One random row is the centre' : `${k} random rows are the centres`}. Every ring has the spread of the whole table.`;
    } else {
      const m = pieces ? Math.min(n, Math.max(size, 50 * k, 2000)) : n, P = m < n ? new Float64Array(m * d) : Z;
      if (m < n) by.some(n, m).forEach((r, i) => P.set(Z.subarray(r * d, r * d + d), i * d));
      const { near, rounds: t } = groupsOf(P, m, d, k, by), rows = new Int32Array(k);
      for (let i = 0; i < m; i++) rows[near[i]]++;
      g = fromGroups(P, m, near, empty(k, d, shape, floor));
      text = `K-means ended after ${t} rounds${m < n ? ` on ${m} rows` : ''}. Its groups of ${listed(rows)} ${rows.every((v) => v === 1) ? 'row' : 'rows'} are the start.`;
      if (watched && m === n) who.set(near);
    }
    inLine(g, who);
    if (go === 1) step++;
    if (watched) {
      if (way === 'random' || pieces) expect(Z, 0, n, g, ready(g), null, { who });
      path = [paint.spot(g, 0)]; smooth = paint.smooth(g);
      const now = expect(Z, 0, n, g, ready(g)) / n - units;
      over = yield { phase: 'start', step, of, eq: 'model', put: { K: k }, say: text, values: { loss: -now }, views: { plane: { ...paint.shapes(g), field: paint.ground(g), points: paint.colours(who) }, bars: paint.bars(g), flow: paint.flow(g, path, smooth) } };
    }

    /* piece by piece */
    if (pieces) {
      const at = meansOf(g), m = Math.min(n, size), keep = thin(Math.ceil(n / m) * passes, 110), yieldAt = Math.max(1, Math.ceil(partOf(n, g) / m));
      let t = 0;
      for (let pass = 1; pass <= passes && !over; pass++) {
        step++;
        const parts = batches(n, m, by);
        let seen = 0, sum = 0;
        for (let b = 0; b < parts.length && !over; b++, t++) {
          const rows = parts[b], rate = rateAt(t, fall), old = look ? copy(g) : null;
          const now = learn(Z, rows, rows.length, g, at, rate) - units;
          sum += now * rows.length; seen += rows.length;
          if (!look) { if (heavy && (b + 1) % yieldAt === 0) over = yield { phase: 'piece', step, of, values: { loss: -sum / seen } }; continue; }
          path.push(paint.spot(g, 0));
          if (!keep(t + 1)) continue;
          const c = farthest(old, g), total = expect(Z, 0, n, g, ready(g), null, { who }) / n - units;
          over = yield {
            phase: 'piece', step, of, eq: 'piece', put: { t, '\\rho_t': say(rate), m: rows.length }, values: { loss: -total },
            say: t % 3 === 2 ? `Over all rows the mean log likelihood is ${say(total, 4)} after ${t + 1} pieces. Group ${c + 1} moved most in the last one.` : `Piece ${b + 1} of pass ${pass}: ${rows.length} rows count ${little(rate)}, all earlier ones ${rate < 0.01 ? 'the rest' : percent(1 - rate)}. Group ${c + 1} moves most, by ${say(moveOf(old, g, c, unit), 2)} deviations.`,
            views: { plane: { ...paint.shapes(g), field: paint.ground(g), points: paint.colours(who) }, bars: paint.bars(g), flow: paint.flow(g, path, smooth) },
          };
        }
        if (!look && (heavy || pass === passes) && !over) over = yield { phase: 'piece', step, of, values: { loss: -sum / Math.max(1, seen) } };
      }
      best = { g, like: expect(Z, 0, n, g, ready(g), null, { who }) / n, who, go };
      break;
    }

    /* E step, M step, round after round */
    const part = look ? n : partOf(n, g), keep = look ? thin(rounds, 70) : () => true;
    let told = 0;
    for (let round = 1; !over; round++) {
      const sum = tally(g), w = ready(g), now = { rows: null, who, R }, before = watched ? who.slice() : null;
      let total = 0;
      for (let from = 0; from < n && !over; from += part) {
        total += expect(Z, from, Math.min(n, from + part), g, w, sum, now);
        if (!look && from + part < n) over = yield { phase: 'expect', step, of, values: { loss: -(best ? best.like : like > -Infinity ? like : first + units) + units } };
      }
      if (over) break;
      const rise = total / n - like, still = Math.abs(rise) < tol || round > rounds;
      like = total / n;
      if (go === 1 && round <= rounds) step++;
      if (watched && (keep(round) || still)) {
        told++;
        const t = R ? leastSure(R, k, paint.rows) : null, at = t && paint.rows.indexOf(t.row), sides = t && k > 1 && told % 2 === 1, shown = paint.count < n ? 'shown ' : '';
        over = yield {
          phase: 'expect', step, of, values: { loss: units - like, bound: units - like },
          ...(still ? { eq: 'objective', put: { K: k, n, '\\ell': say(like - units, 4) }, say: Math.abs(rise) < tol ? `Round ${round} raises the mean log likelihood by less than ${say(tol)}. It stays at ${say(like - units, 4)}.` : `${rounds === 1 ? 'The one round is' : `All ${rounds} rounds are`} used. The mean log likelihood is ${say(like - units, 4)}.` }
            : { eq: 'share', put: sides ? { K: k } : t ? { i: t.row + 1, k: t.a + 1, 'r_{ik}': say(t.ra) } : { K: k }, say: k === 1 ? 'There is one group, so every row belongs to it wholly.' : sides ? `${changed(before, who)} main group in round ${round}. ${t.sure} of ${paint.count} ${shown}rows ${t.sure === 1 ? 'is' : 'are'} at least 95 % sure.` : t ? `Row ${t.row + 1} is the least sure: ${percent(t.ra)} group ${t.a + 1}, ${percent(t.rb)} group ${t.b + 1}. ${t.sure} of ${paint.count} ${shown}rows ${t.sure === 1 ? 'is' : 'are'} at least 95 % sure.` : `All ${n} rows get a share of every group. The mean log likelihood is ${say(like - units, 4)}.` }),
          views: { plane: { points: paint.colours(who), lit: t && k > 1 && !sides ? [at] : null } },
        };
      }
      if (still || over) break;
      const old = watched ? copy(g) : null;
      maximise(g, sum);
      if (!watched) { if (!look && heavy && part >= n) over = yield { phase: 'maximise', step, of, values: { loss: units - like } }; continue; }
      path.push(paint.spot(g, 0));
      if (!keep(round)) continue;
      const c = farthest(old, g), after = R ? boundAt(Z, n, g, R) : null, turn = turned(paint.ellipse(old, c), paint.ellipse(g, c)), odd = told % 2, gain = after ? after.like - like : 1;
      over = yield {
        phase: 'maximise', step, of, eq: odd ? 'centre' : 'spread', put: { k: c + 1, N_k: say(sum.n[c], 4) }, values: after ? { loss: units - after.like, bound: units - after.bound } : { loss: units - like },
        say: odd && gain > 0 && gain < 1e-3 ? `This round gains only ${say(gain, 2)}. The centre of group ${c + 1} still creeps by ${say(moveOf(old, g, c, unit), 2)} deviations, so EM goes on.`
          : after && odd && gain > 0.002 ? `The bound rises to ${say(after.bound - units, 4)}, the true value to ${say(after.like - units, 4)}. Group ${c + 1} now holds ${held(sum.n[c])}.`
          : `Group ${c + 1} holds ${held(sum.n[c])}. Its centre moves by ${say(moveOf(old, g, c, unit), 2)} deviations${shape === 'full' && d > 1 ? `, its ring turns by ${say(turn, 2)} degrees` : ''}.`,
        views: { plane: { ...paint.shapes(g), field: paint.ground(g), lit: null }, bars: paint.bars(g), flow: paint.flow(g, path, smooth) },
      };
    }
    if (over && like === -Infinity) like = expect(Z, 0, n, g, ready(g)) / n;
    const same = best && Math.abs(like - best.like) <= Math.max(1e-9, 10 * tol), wins = !best || (!same && like > best.like);
    if (wins) best = { g: copy(g), like, who, go };
    if (go > 1) {
      step++;
      const frame = { phase: 'again', step, of, values: { loss: units - best.like, ...(look ? { bound: units - best.like } : {}) } };
      if (look) Object.assign(frame, { eq: 'objective', put: { K: k, n, '\\ell': say(like - units, 4) }, say: `Start ${go} ends at ${say(like - units, 4)}. ${same ? 'That is the same top once more.' : wins ? 'That is the best so far.' : `Start ${best.go} stays the best with ${say(best.like - units, 4)}.`}`, views: { plane: { ...paint.shapes(g), field: paint.ground(g), points: paint.colours(who), lit: null } } });
      if (!over) over = yield frame;
    }
  }
  const { g, like, who, go } = best;
  inLine(g, who);
  if (look && !choose && !over) yield* count({ k: pieces ? 0 : k, like }); // a run in pieces is no measure for the others, they are all done in full rounds
  const value = bicOf(like - units, n, k, d, shape), least = bic.y.indexOf(Math.min(...bic.y)) + 1, thinnest = g.shares.indexOf(Math.min(...g.shares)), few = g.shares[thinnest] * n < (shape === 'full' ? d + 1 : 2) - 1e-6;
  const last = { phase: 'done', step: Math.min(of, step + 1), of, values: { loss: units - like, ...(look && !pieces ? { bound: units - like } : {}) } };
  if (look) Object.assign(last, {
    eq: 'model', put: { K: k }, views: { plane: { ...paint.shapes(g), field: paint.ground(g), points: paint.colours(who), lit: null }, bars: paint.bars(g) },
    say: `${tries > 1 ? `Start ${go} is kept` : 'The groups are kept'}: mean log likelihood ${say(like - units, 4)}, BIC ${say(value, 5)}.${few && g.shares[thinnest] * n < 0.5 ? ` Group ${thinnest + 1} stays empty.` : few ? ` Group ${thinnest + 1} holds ${held(g.shares[thinnest] * n)}, too few for a ring: only the least variance keeps it open.` : bic.y.length === most && !choose ? pieces && n <= 2000 && value - bic.y[k - 1] > 1 ? ` Full rounds get ${say(bic.y[k - 1], 5)} with as many groups.` : least === k ? ` No other number up to ${most} has less.` : ` With ${least} ${least > 1 ? 'groups' : 'group'} BIC would be less.` : ''}`,
  });
  yield last;
  return pack(g);
}
const held = (v) => { const t = say(v, 4); return `${t} ${t === '1' ? 'row' : 'rows'}`; };
const listed = (rows) => { const t = Array.from(rows); return t.length === 1 ? String(t[0]) : t.length > 6 ? `${t.slice(0, 5).join(', ')} and more` : `${t.slice(0, -1).join(', ')} and ${t.at(-1)}`; };
// how far a centre went, each column measured in its own deviations, and which one went farthest
const moveOf = (a, b, c, unit) => { let s = 0; for (let j = 0; j < a.d; j++) s += ((b.centres[c * a.d + j] - a.centres[c * a.d + j]) * unit[j]) ** 2; return Math.sqrt(s); };
const farthest = (a, b) => { let best = 0, most = -1; for (let c = 0; c < a.k; c++) { let s = 0; for (let j = 0; j < a.d; j++) s += (b.centres[c * a.d + j] - a.centres[c * a.d + j]) ** 2; if (s > most) { most = s; best = c; } } return best; };
const changed = (a, b) => { let c = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) c++; return c === 0 ? 'No row changes its' : c === 1 ? 'One row changes its' : `${c} rows change their`; };
const turned = (a, b) => { let t = Math.abs(a.angle - b.angle) % Math.PI; if (t > Math.PI / 2) t = Math.PI - t; return (t * 180) / Math.PI; };

/* ── What a trained mixture answers ── */

function ask(state, X, n, options) {
  const Z = apply(X, n, state.d, state);
  return expect(Z, 0, n, state, ready(state), null, options);
}

/* The log likelihood and its slope by every free number, for the test: shares (not held to the sum 1), centres, and the lower triangles of the covariances. */
function minusLike(Z, n, k, d, theta, grad) {
  const g = empty(k, d, 'full', 0), t = (d * (d + 1)) / 2;
  g.shares.set(theta.subarray(0, k)); g.centres.set(theta.subarray(k, k + k * d));
  for (let c = 0; c < k; c++) for (let i = 0, p = k + k * d + c * t; i < d; i++) for (let j = 0; j <= i; j++, p++) g.covs[c * d * d + i * d + j] = g.covs[c * d * d + j * d + i] = theta[p];
  const w = ready(g), sum = tally(g), total = expect(Z, 0, n, g, w, sum);
  grad?.fill(0);
  for (let c = 0; c < k && grad; c++) {
    // P = Σ⁻¹ = WᵀW. ∂ℓ/∂π = N/π, ∂ℓ/∂μ = P·s, ∂ℓ/∂Σ = ½(P·S·P − N·P)
    const P = new Float64Array(d * d), A = new Float64Array(d * d), at = c * d * d;
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) for (let l = Math.max(i, j); l < d; l++) P[i * d + j] += w.W[at + l * d + i] * w.W[at + l * d + j];
    const S = (i, j) => (i >= j ? sum.S[at + i * d + j] : sum.S[at + j * d + i]);
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) for (let l = 0; l < d; l++) A[i * d + j] += P[i * d + l] * S(l, j);
    grad[c] = -sum.n[c] / g.shares[c] / n;
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) grad[k + c * d + i] -= (P[i * d + j] * sum.s[c * d + j]) / n;
    for (let i = 0, p = k + k * d + c * t; i < d; i++) for (let j = 0; j <= i; j++, p++) {
      let v = -sum.n[c] * P[i * d + j];
      for (let l = 0; l < d; l++) v += A[i * d + l] * P[l * d + j];
      grad[p] = (-(i === j ? 0.5 : 1) * v) / n;            // an entry beside the diagonal stands in the table twice
    }
  }
  return -total / n;
}

const plainOf = (g) => ({ shape: g.shape, floor: g.floor, shares: Array.from(g.shares), centres: Array.from(g.centres), covs: Array.from({ length: g.k }, (_, c) => Array.from(g.covs.subarray((c * g.covs.length) / g.k, ((c + 1) * g.covs.length) / g.k))) });
const mixtureOf = ({ shape, floor, shares, centres, covs }) => ({ k: shares.length, d: centres.length / shares.length, shape, floor, shares: Float64Array.from(shares), centres: Float64Array.from(centres), covs: Float64Array.from(covs.flat()) });

/** A share as a percentage, with its first digit when it is less than one percent. */
const little = (v) => (v < 0.01 ? `${say(100 * v, 1)} %` : percent(v));

/* ── A file of any size ──
   kmeans, random     the first rows give the start, then each pass is one round of EM over all rows: E in every piece, M after the last one
   pieces             the curves move after every `size` rows, as in the usual run */
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
const stream = {
  passes: ({ way }) => (way === 'pieces' ? [1, 20, 2] : [1, 20, 6]),
  exact: false,
  rows: ({ d, params }) => [1, Math.max(256, Math.min(16384, 4 * partOf(0, { k: params.k, d, shape: params.shape })))],
  begin({ d, columns, params, way, stats, show, sample }) {
    const S = { mean: Float64Array.from(stats.mean), scale: params.scale ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) };
    let units = 0;
    for (let j = 0; j < d; j++) units += Math.log(S.scale[j]);
    const s = { way, d, params, ...S, units, g: null, sum: null, total: 0, n: 0, t: 0, like: null };
    if (sample?.n) { const Z = apply(sample.X, sample.n, d, S); Object.assign(s, { look: Z, who: new Int32Array(sample.n), paint: painter({ X: sample.X, n: sample.n, d, columns, show, S, Z }) }); }
    return s;
  },
  first: (s, { rows }) => ({ phase: 'start', values: {}, say: `${many(rows)} rows come piece by piece. The first ones decide where the groups start.`, ...(s.paint ? { views: { plane: s.paint.first() } } : {}) }),
  piece(s, { X, n }, { look, rng, last, pass, rows }) {
    const { d, mean, scale, params, units } = s, Z = apply(X, n, d, { mean, scale });
    let text = null, phase;
    if (!s.g) {
      if (!n) return { phase: 'start', values: {} };
      const m = Math.min(n, 5000), some = rng.fork('start').some(n, m), P = new Float64Array(m * d);
      for (let i = 0; i < m; i++) P.set(Z.subarray(some[i] * d, some[i] * d + d), i * d);
      const walk = train({ X: P, n: m, d, params: { ...params, scale: false, starts: Math.min(3, params.starts), rounds: Math.min(100, params.rounds) }, way: s.way === 'random' ? 'random' : 'kmeans', rng, look: false });
      let now = walk.next();
      while (!now.done) now = walk.next();
      const { mean: a, scale: b, ...g } = now.value;
      // the means of these rows are not quite 0: back to the scale of all rows
      for (let c = 0; c < g.k; c++) for (let j = 0; j < d; j++) g.centres[c * d + j] = g.centres[c * d + j] * b[j] + a[j];
      s.g = g; phase = 'start'; text = `EM on ${many(m)} rows gives ${g.k} ${g.k > 1 ? 'groups' : 'group'} to start from.`;
      if (s.way === 'pieces') { s.at = meansOf(g); s.t = Math.floor(m / params.size); } else s.sum = tally(g);
    }
    const { g } = s, old = look && s.paint ? copy(g) : null;
    let sum = 0;
    if (s.way === 'pieces') {
      const size = Math.max(1, Math.min(n, params.size)), order = rng.order(n);
      let rate = 1;
      for (let at = 0; at < n; at += size, s.t++) { const part = order.subarray(at, Math.min(n, at + size)); rate = rateAt(s.t, params.fall); sum += learn(Z, part, part.length, g, s.at, rate) * part.length; }
      phase ??= 'piece';
      text ??= `${many(rows + n)} rows are learned. The newest ${Math.min(n, params.size)} count ${little(rate)}, all earlier ones the rest.`;
    } else {
      sum = expect(Z, 0, n, g, ready(g), s.sum);
      s.total += sum; s.n += n;
      phase ??= 'expect';
      if (last) {
        s.like = s.total / s.n - units;
        maximise(g, s.sum);
        s.sum = tally(g); s.total = 0;
        text = `Round ${pass + 1} saw ${many(s.n)} rows with a mean log likelihood of ${say(s.like, 4)}. Now all centres and rings move at once.`;
        s.n = 0; phase = 'maximise';
      } else text ??= `${many(s.n)} rows of round ${pass + 1} gave their shares. The mean log likelihood is ${say(s.total / s.n - units, 4)} so far.`;
    }
    const frame = { phase, values: n ? { loss: units - sum / n } : s.like === null ? {} : { loss: -s.like } };
    if (!look) return frame;
    frame.say = text;
    if (s.paint && (phase !== 'expect')) {
      expect(s.look, 0, s.who.length, g, ready(g), null, { who: s.who });
      const c = farthest(old, g), name = { start: 'model', piece: 'piece', maximise: 'centre' }[phase];
      Object.assign(frame, { eq: name, put: phase === 'maximise' ? { k: c + 1 } : phase === 'piece' ? { t: s.t, m: Math.min(n, params.size) } : { K: g.k }, views: { plane: { ...s.paint.shapes(g), field: s.paint.ground(g), points: s.paint.colours(s.who) }, bars: s.paint.bars(g) } });
    }
    return frame;
  },
  end: ({ g, mean, scale }) => ({ ...inLine(copy(g)), mean, scale }),
  keep: ({ look, who, paint, ...s }) => s,
  back: (kept, context) => ({ ...stream.begin(context), ...kept }),
};

export default {
  slug: 'gaussian-mixture',
  task: 'clustering',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'k', label: 'Groups', sign: 'K', kind: 'whole', min: 1, max: 12, step: 1, def: 3, say: 'How many bell curves are looked for.' },
    { id: 'shape', label: 'Shape of a group', sign: '\\Sigma_k', kind: 'choice', choices: [['full', 'Any ellipse'], ['diag', 'Ellipse along the columns'], ['round', 'Circle']], def: 'full', say: 'More freedom fits stretched groups, and has more numbers to learn.' },
    { id: 'choose', label: 'Let BIC choose the number', kind: 'switch', def: false, say: 'Every number from 1 up to the one above is tried, and the one with the least BIC is kept.' },
    { id: 'starts', label: 'Starts', kind: 'whole', min: 1, max: 20, step: 1, def: 3, ways: ['kmeans', 'random'], say: 'The search is repeated from other starts, and the best result is kept.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 1000, step: 1, def: 200, say: 'The search ends here even if it still gets better. In pieces: passes over all rows, at most 50.' },
    { id: 'tol', label: 'Good enough', kind: 'number', min: 1e-12, max: 0.01, step: 1e-12, def: 1e-6, log: true, ways: ['kmeans', 'random'], say: 'It ends when a round raises the mean log likelihood by less than this.' },
    { id: 'size', label: 'Rows in a piece', sign: 'm', kind: 'whole', min: 8, max: 4096, step: 1, def: 64, ways: ['pieces'], say: 'How many rows are looked at before the curves are moved.' },
    { id: 'fall', label: 'Forgetting', sign: '\\kappa', kind: 'number', min: 0.55, max: 1, step: 0.01, def: 0.7, ways: ['pieces'], say: 'Small: old pieces are forgotten fast. At 1 every piece counts the same in the end.' },
    { id: 'floor', label: 'Least variance', sign: '\\varepsilon', kind: 'number', min: 1e-9, max: 0.1, step: 1e-9, def: 1e-6, log: true, say: 'Added to every variance, so that no group can shrink to a single point.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 first. It matters for the start and for circles.' },
  ],
  ways: [
    { id: 'kmeans', label: 'EM from k-means', say: 'K-means finds rough groups, EM makes them soft and lets them stretch.' },
    { id: 'random', label: 'EM from random rows', say: 'Any k rows are the first centres, with wide rings around them.' },
    { id: 'pieces', label: 'EM in pieces', say: 'The curves move after every small piece of rows.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const k = Math.min(params.k, n), m = room(params.shape, d), one = 1.3 * (4 * d + 2 * m + 30), row = k * one, cube = k * (params.shape === 'full' ? d * d * d : d);
    // EM ends by itself. On eleven sets with 3, 8 and 12 groups a start needed 4 to 480 rounds at a tolerance of 1e-6, in the middle up to about 40 for each group
    const need = (c) => Math.min(params.rounds, Math.ceil(40 * c * Math.max(1, -Math.log10(params.tol) / 6))), passes = way === 'pieces' ? Math.min(50, params.rounds) : need(k) * params.starts, tried = way === 'pieces' ? 1 : Math.min(3, params.starts);
    // the runs for 1 … `top` groups on `rows` rows that BIC compares
    const all = (top, rows) => { let ops = 0; for (let c = 1; c <= Math.min(top, n); c++) ops += tried * rows * (60 * 4 * (c * (d + 2) * 1.5 + 2 * d) + need(c) * c * one); return ops; };
    const start = Math.min(n, 20000) * 60 * 4 * (k * (d + 2) * 1.5 + 2 * d) + n * k * d * 2, tries = params.choose ? all(k, Math.min(n, 20000)) : look ? all(8, Math.min(n, 2000)) : 0;
    const steps = way === 'pieces' ? passes * Math.ceil(n / Math.min(n, params.size)) : passes, pictures = look ? 160 * (56 * 42 * k * 25 + 165 * 300 * 25 + 3 * n * row) + 192 * 300 * row : 0;
    return { ops: passes * n * row + steps * cube + (way === 'pieces' ? 1 : params.starts) * start + tries + pictures + 30 * n * d + 1e5, bytes: 8 * n * d + 8 * n + 16 * 8 * k * m + 8 * 20000 * (d + 2) + 2e6 + (way === 'pieces' ? 24 * n * d + 1e6 : 0) + (look ? 1.5e7 + 8 * Math.min(2e5, n * k) + 12 * n : 0) };
  },
  grads: ({ X, n, d, rng }) => {
    const k = Math.min(2, n), t = (d * (d + 1)) / 2, start = new Float64Array(k + k * d + k * t);
    for (let c = 0; c < k; c++) {
      start[c] = c ? 0.6 : 0.4;
      for (let j = 0; j < d; j++) start[k + c * d + j] = rng.normal() * 0.7;
      const L = new Float64Array(d * d);                   // any covariance: L·Lᵀ plus the identity
      for (let i = 0; i < d * d; i++) L[i] = rng.normal() * 0.4;
      for (let i = 0, p = k + k * d + c * t; i < d; i++) for (let j = 0; j <= i; j++, p++) { start[p] = i === j ? 1 : 0; for (let l = 0; l < d; l++) start[p] += L[i * d + l] * L[j * d + l]; }
    }
    return [{ name: 'minus the mean log likelihood, by shares, centres and covariances', start, f: (theta, grad) => minusLike(X, n, k, d, theta, grad) }];
  },
  train,
  predict(state, X, n) { const who = new Float64Array(n); ask(state, X, n, { who }); return who; },
  proba(state, X, n) { const R = new Float64Array(n * state.k); ask(state, X, n, { R }); return R; },
  space: ({ mean, scale, d }, X, n) => apply(X, n, d, { mean, scale }),
  scoreNames: {
    logLikelihood: { label: 'Mean log likelihood', better: 'up', form: 'number' },
    bic: { label: 'BIC', better: 'down', form: 'number' },
    aic: { label: 'AIC', better: 'down', form: 'number' },
  },
  score(state, { X, n }) {
    if (!n) return {};
    let units = 0;
    for (let j = 0; j < state.d; j++) units += Math.log(state.scale[j]);
    const like = ask(state, X, n) / n - units, p = free(state.k, state.d, state.shape);
    return { logLikelihood: like, bic: bicOf(like, n, state.k, state.d, state.shape), aic: 2 * p - 2 * like * n };
  },
  // `means` in the units of the table, for reading. The covariances are those of the scaled columns.
  save: (g) => ({ ...plainOf(g), mean: Array.from(g.mean), scale: Array.from(g.scale), means: Array.from({ length: g.k }, (_, c) => Array.from({ length: g.d }, (_, j) => g.centres[c * g.d + j] * g.scale[j] + g.mean[j])) }),
  load: (json) => ({ ...mixtureOf(json), mean: Float64Array.from(json.mean), scale: Float64Array.from(json.scale) }),
  stream,
};
