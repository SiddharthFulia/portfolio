// What diffusion and flow matching share. Clean rows z and noise ε are mixed to x = a·z + s·ε. All there is to learn is one
// thing: the mean of the clean rows that could have led to x. For known data this mean has a formula, for a net it is a guess.
import { apply, spread, takeRows } from '../../core/data.js';
import { eigSym } from '../../core/linalg.js';
import { makeNet } from '../../core/nn/index.js';
import { makeOptimiser, schedules } from '../../core/optim.js';

const LOG2PI = Math.log(2 * Math.PI);

/** Mean 0 and deviation 1 for each column. Pictures get one scale for all points: a point that is nearly always white must stay small. */
export function frameOf(X, n, d, picture = null) {
  const { mean, scale } = spread(X, n, d);
  if (picture) {
    let v = 0;
    for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) v += (X[p] - mean[j]) ** 2 / (n * d);
    scale.fill(v > 0 ? Math.sqrt(v) : 1);
  }
  const Z = apply(X, n, d, { mean, scale }), low = new Float64Array(d).fill(Infinity), high = new Float64Array(d).fill(-Infinity);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) { if (Z[p] < low[j]) low[j] = Z[p]; if (Z[p] > high[j]) high[j] = Z[p]; }
  return { Z, mean, scale, low, high };
}

/* ── Fields that are known exactly: clean(x, n, a, s, out) is the mean of z given x, density(x, n, a, s) is log p(x) ── */

/** The data are these rows and nothing else: p(x) is a sum of bells with the width s around a·row. */
export function rowsField(Z, m, d) {
  const far = new Float64Array(m);
  const look = (x, p, a) => {                            // squared distances from every row, gives the least
    let least = Infinity;
    for (let i = 0, q = 0; i < m; i++) { let v = 0; for (let j = 0; j < d; j++, q++) { const e = x[p + j] - a * Z[q]; v += e * e; } far[i] = v; if (v < least) least = v; }
    return least;
  };
  return {
    clean(x, n, a, s, out) {
      const f = -0.5 / (s * s);
      for (let k = 0, p = 0; k < n; k++, p += d) {
        const least = look(x, p, a);
        let sum = 0;
        for (let j = 0; j < d; j++) out[p + j] = 0;
        for (let i = 0; i < m; i++) { const e = f * (far[i] - least); if (e < -40) continue; const w = Math.exp(e), q = i * d; sum += w; for (let j = 0; j < d; j++) out[p + j] += w * Z[q + j]; }
        for (let j = 0; j < d; j++) out[p + j] /= sum;
      }
      return out;
    },
    density(x, n, a, s) {
      const f = -0.5 / (s * s), out = new Float64Array(n), base = -Math.log(m) - 0.5 * d * (LOG2PI + 2 * Math.log(s));
      for (let k = 0; k < n; k++) { const least = look(x, k * d, a); let sum = 0; for (let i = 0; i < m; i++) { const e = f * (far[i] - least); if (e > -40) sum += Math.exp(e); } out[k] = base + f * least + Math.log(sum); }
      return out;
    },
  };
}

/** The data are a mixture of normals { share, mean, cov }, known because the set was made that way. */
export function groupsField(groups, d, { mean, scale }) {
  const list = groups.map((g) => {
    const C = new Float64Array(d * d);
    for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) C[i * d + j] = g.cov[i][j] / (scale[i] * scale[j]);
    const { values, vectors } = eigSym(C, d);
    return { log: Math.log(g.share), mu: Float64Array.from(g.mean, (v, j) => (v - mean[j]) / scale[j]), wide: Float64Array.from(values, (v) => Math.max(0, v)), V: vectors };
  }), k = list.length, turned = new Float64Array(k * d), logs = new Float64Array(k);
  const look = (x, p, a, s) => {
    let top = -Infinity;
    for (let g = 0; g < k; g++) {
      const { log, mu, wide, V } = list[g];
      let l = log;
      for (let r = 0; r < d; r++) { let y = 0; for (let j = 0; j < d; j++) y += V[r * d + j] * (x[p + j] - a * mu[j]); const v = a * a * wide[r] + s * s; turned[g * d + r] = y / v; l -= 0.5 * (y * y / v + Math.log(v) + LOG2PI); }
      logs[g] = l; if (l > top) top = l;
    }
    return top;
  };
  return {
    clean(x, n, a, s, out) {
      for (let i = 0, p = 0; i < n; i++, p += d) {
        const top = look(x, p, a, s);
        let sum = 0;
        for (let j = 0; j < d; j++) out[p + j] = 0;
        for (let g = 0; g < k; g++) {
          const w = Math.exp(logs[g] - top), { mu, wide, V } = list[g];
          sum += w;
          for (let j = 0; j < d; j++) { let v = mu[j]; for (let r = 0; r < d; r++) v += a * wide[r] * V[r * d + j] * turned[g * d + r]; out[p + j] += w * v; }
        }
        for (let j = 0; j < d; j++) out[p + j] /= sum;
      }
      return out;
    },
    density(x, n, a, s) { const out = new Float64Array(n); for (let i = 0; i < n; i++) { const top = look(x, i * d, a, s); let sum = 0; for (let g = 0; g < k; g++) sum += Math.exp(logs[g] - top); out[i] = top + Math.log(sum); } return out; },
  };
}

/* ── The net: it reads x and the time, and gives d numbers. With `skip` it gives the difference to x ── */
const TIMES = 6, PART = 1024;
/** How the net reads the time t from 0 to 1: itself, its root, two waves. */
function tell(t, out, p) { out[p] = 2 * t - 1; out[p + 1] = Math.sqrt(t); for (let k = 1; k <= 2; k++) { out[p + 2 * k] = Math.cos(Math.PI * k * t); out[p + 2 * k + 1] = Math.sin(Math.PI * k * t); } }

export const weightsOf = (d, width) => (d + TIMES + 1) * width + (width + 1) * width + (width + 1) * d;
export function makeGuess({ d, width, skip = false }, rng) {
  const net = makeNet({ rng }), wide = d + TIMES, body = net.mlp([wide, width, width, d], { act: 'silu' });
  const clock = new Float64Array(TIMES);
  let box = new Float64Array(0);
  const f = (x, from, n, time) => { const y = body(fill(x, from, n, time)); return skip ? net.add(y, net.input(x.subarray(from * d, (from + n) * d), [n, d])) : y; };
  const fill = (x, from, n, time) => {
    const one = typeof time === 'number';
    if (box.length < n * wide) box = new Float64Array(n * wide);
    if (one) tell(time, clock, 0);
    for (let i = 0, p = 0, q = from * d; i < n; i++) { for (let j = 0; j < d; j++) box[p++] = x[q++]; if (!one) tell(time[from + i], clock, 0); for (let k = 0; k < TIMES; k++) box[p++] = clock[k]; }
    return net.input(box.subarray(0, n * wide), [n, wide]);
  };
  return {
    net,
    /** What the net says about n rows at a time (one for all, or one for each), written into out. */
    ask(x, n, time, out) { for (let from = 0; from < n; from += PART) { const m = Math.min(PART, n - from); net.start({ train: false }); out.set(f(x, from, m, time).data, from * d); } return out; },
    /** The mean squared error between what the net says and what it should have said, on the tape. */
    loss: (x, n, time, aim) => net.mse(f(x, 0, n, time), aim),
  };
}

/**
 * Training steps one after the other. fill(batch) puts x, time and aim of one batch in place; step() gives the loss of the batch. With `average`
 * the net that is used is the running mean of the weights of all steps, which shakes less than the newest one.
 */
export function makeLearner(guess, { d, size, rate, rounds, average }) {
  const { net } = guess, go = makeOptimiser('adam', { rate }, net.size), live = Float64Array.from(net.theta), mean = average ? Float64Array.from(net.theta) : null;
  const batch = { x: new Float64Array(size * d), time: new Float64Array(size), aim: new Float64Array(size * d), size };
  let k = 0;
  return {
    batch,
    /** share: how much of the whole training lies behind, for the rate. Without it the steps are counted. */
    step(fill, share = k / rounds) {
      if (mean) net.theta.set(live);
      fill(batch);
      net.start();
      const loss = guess.loss(batch.x, size, batch.time, batch.aim), value = loss.item();
      net.backward(loss);
      const slope = net.clip(20);
      if (Number.isFinite(value) && Number.isFinite(slope)) go(net.theta, net.grad, schedules.cosine(share, 1, rate));
      k++;
      if (mean) { live.set(net.theta); const keep = Math.min(0.995, k / (k + 9)); for (let i = 0; i < live.length; i++) mean[i] += (1 - keep) * (live[i] - mean[i]); }
      return { loss: value, slope };
    },
    /** From now on the net answers with the weights that are kept. */
    settle() { if (mean) net.theta.set(mean); },
    /** Everything that is needed to go on after a pause as if there had been none. */
    keep: () => ({ k, live: mean ? live.slice() : net.theta.slice(), mean: mean?.slice() ?? null, go: go.keep() }),
    back(kept) { k = kept.k; live.set(kept.live); net.theta.set(kept.live); mean?.set(kept.mean); go.back(kept.go); },
  };
}

/* ── How far two clouds of rows are apart ── */
const few = (X, n, d, most) => (n <= most ? [X, n] : [takeRows(X, d, Int32Array.from({ length: most }, (_, i) => Math.floor((i * n) / most))), most]);
function between(U, u, V, v, d, same) {                  // mean distance of a row of U to a row of V, or of two different rows of U
  const pairs = same ? (u * (u - 1)) / 2 : u * v, quick = d >= 16 ? products(U, u, V, v, d, same) : NaN;
  if (Number.isFinite(quick)) return pairs ? quick / pairs : 0;
  let sum = 0;
  for (let i = 0; i < u; i++) for (let j = same ? i + 1 : 0; j < v; j++) { let e = 0; for (let k = 0, p = i * d, q = j * d; k < d; k++) { const w = U[p++] - V[q++]; e += w * w; } sum += Math.sqrt(e); }
  return pairs ? sum / pairs : 0;
}
/** The sum of the same distances through |a − b|² = |a|² + |b|² − 2·a·b, four rows of V at once. Twice as fast when the rows have many columns. */
function products(U, u, V, v, d, same) {
  const squares = (X, n) => Float64Array.from({ length: n }, (_, i) => { let e = 0; for (let k = i * d; k < i * d + d; k++) e += X[k] * X[k]; return e; });
  const A = squares(U, u), B = same ? A : squares(V, v), root = (i, j, dot) => Math.sqrt(Math.max(0, A[i] + B[j] - 2 * dot));
  let sum = 0;
  for (let i = 0; i < u; i++) {
    const p = i * d;
    let j = same ? i + 1 : 0;
    for (; j + 3 < v; j += 4) {
      const q = j * d, r = q + d, s = r + d, t = s + d;
      let a = 0, b = 0, c = 0, e = 0;
      for (let k = 0; k < d; k++) { const x = U[p + k]; a += x * V[q + k]; b += x * V[r + k]; c += x * V[s + k]; e += x * V[t + k]; }
      sum += root(i, j, a) + root(i, j + 1, b) + root(i, j + 2, c) + root(i, j + 3, e);
    }
    for (; j < v; j++) { let a = 0; for (let k = 0; k < d; k++) a += U[p + k] * V[j * d + k]; sum += root(i, j, a); }
  }
  return sum;
}
/**
 * The energy distance 2·E|a − b| − E|a − a′| − E|b − b′| of a sample A to the rows B. It is 0 only when both come from the same distribution. Pairs of
 * a row with itself are left out, so chance can push it below 0; then it says 0. At most `most` rows of each are compared.
 * these: B is no sample but all there is, the question is how far A is from these very rows. Then b and b′ may be the same row.
 */
export function energyTo(B, m, d, most = 400, these = false) {
  const [Q, q] = few(B, m, d, most), own = between(Q, q, Q, q, d, true) * (these ? 1 - 1 / q : 1);
  return (A, n) => { const [P, p] = few(A, n, d, most); return Math.max(0, 2 * between(P, p, Q, q, d, false) - between(P, p, P, p, d, true) - own); };
}
export const energy = (A, n, B, m, d, most) => energyTo(B, m, d, most)(A, n);

/** Σ ∂fⱼ/∂xⱼ for each row, by central differences. f(x, n, out) → out. */
export function divergence(f, x, n, d, e = 1e-4) {
  const out = new Float64Array(n), y = Float64Array.from(x.subarray(0, n * d)), up = new Float64Array(n * d), down = new Float64Array(n * d);
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < n; i++) y[i * d + j] = x[i * d + j] + e;
    f(y, n, up);
    for (let i = 0; i < n; i++) y[i * d + j] = x[i * d + j] - e;
    f(y, n, down);
    for (let i = 0; i < n; i++) { y[i * d + j] = x[i * d + j]; out[i] += (up[i * d + j] - down[i * d + j]) / (2 * e); }
  }
  return out;
}
/**
 * log p of n rows, carried along their paths to pure noise, where it is known: d log p / dτ = −div v on a path dx/dτ = v(x, τ). nodes: the places of τ
 * from the row to the noise, push(node, x, n, out) gives v, at(node) is τ. x is moved along. Two looks a step (Heun).
 */
export function carried(x, n, d, nodes, at, push) {
  const V = new Float64Array(n * d), W = new Float64Array(n * d), y = new Float64Array(n * d), sum = new Float64Array(n), f = (node) => (u, k, out) => push(node, u, k, out);
  let div = divergence(f(nodes[0]), x, n, d);
  push(nodes[0], x, n, V);
  for (let k = 1; k < nodes.length; k++) {
    const h = at(nodes[k]) - at(nodes[k - 1]);
    for (let q = 0; q < y.length; q++) y[q] = x[q] + h * V[q];
    push(nodes[k], y, n, W);
    for (let q = 0; q < y.length; q++) x[q] += (h / 2) * (V[q] + W[q]);
    push(nodes[k], x, n, V);
    const next = divergence(f(nodes[k]), x, n, d);
    for (let i = 0; i < n; i++) sum[i] += (h / 2) * (div[i] + next[i]);
    div = next;
  }
  const end = bell(x, n, d);
  for (let i = 0; i < n; i++) sum[i] += end[i];
  return sum;
}
/** log of the standard normal density for each row. */
export function bell(x, n, d) { const out = new Float64Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < d; j++) v += x[i * d + j] ** 2; out[i] = -0.5 * (v + d * LOG2PI); } return out; }

/**
 * A lower bound of log p for rows with many columns: the noise that the net misses at 12 strengths, each with the same noise for every row.
 * mixOf(h) gives { a, s, t } where log(a²/s²) = h. noise(x, n, mix, out) is the noise the net sees in x.
 */
export function boundOf(z, n, d, { high, low, mixOf, noise, rng }, draws = 12) {
  const out = new Float64Array(n), x = new Float64Array(n * d), seen = new Float64Array(n * d), e = new Float64Array(d), wide = (high - low) / draws, { a: a1, s: s1 } = mixOf(low), { a: a0, s: s0 } = mixOf(high);
  for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < d; j++) v += z[i * d + j] ** 2; out[i] = -0.5 * (a1 * a1 * v + d * (s1 * s1 - 1 - 2 * Math.log(s1))) - 0.5 * d * (1 + LOG2PI + 2 * Math.log(s0 / a0)); }
  for (let k = 0; k < draws; k++) {
    const mix = mixOf(low + (k + 0.5) * wide);
    for (let j = 0; j < d; j++) e[j] = rng.normal();
    for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) x[p] = mix.a * z[p] + mix.s * e[j];
    noise(x, n, mix, seen);
    for (let i = 0, p = 0; i < n; i++) { let v = 0; for (let j = 0; j < d; j++, p++) v += (seen[p] - e[j]) ** 2; out[i] -= 0.5 * wide * v; }
  }
  return out;
}
