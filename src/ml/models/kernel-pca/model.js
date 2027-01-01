// Kernel PCA: principal components in a space where a kernel measures how alike two rows are. Nobody ever writes a row down in that space,
// all that is needed are the similarities of pairs. Three ways: all eigenvectors of the centred kernel matrix, a few directions turned
// round after round, and landmark rows for tables that are too long for a matrix of all pairs.
import { axpy, dot, eigSym, gram, matVec, norm } from '../../core/linalg.js';
import { apply, spread, takeRows } from '../../core/data.js';
import { columnsOf, fitTo, say, someRows, thin } from '../../core/fit.js';
import { TONES, circleFlow, onShow, percent, straighten } from '../_directions/directions.js';

const MOST = { eigen: 600, turn: 2000 };                  // rows a matrix of all pairs is made of, more are drawn by chance
const EXTRA = 5;                                          // so many more directions are turned along, they make the search quicker

/* ── The numbers ── */

/** k(a, b) for every row of A (na × d) with every row of B (nb × d): na × nb. */
function similar({ kernel, gamma, degree, free }, A, na, B, nb, d, out = new Float64Array(na * nb)) {
  for (let i = 0, o = 0; i < na; i++) {
    const a = i * d;
    for (let j = 0, b = 0; j < nb; j++, o++) {
      let s = 0;
      if (kernel === 'bell') { for (let q = 0; q < d; q++, b++) { const v = A[a + q] - B[b]; s += v * v; } out[o] = Math.exp(-gamma * s); }
      else if (kernel === 'tent') { for (let q = 0; q < d; q++, b++) s += Math.abs(A[a + q] - B[b]); out[o] = Math.exp(-gamma * s); }
      else {
        for (let q = 0; q < d; q++, b++) s += A[a + q] * B[b];
        if (kernel === 'power') { const v = gamma * s + free; s = v; for (let q = 1; q < degree; q++) s *= v; }
        out[o] = s;
      }
    }
  }
  return out;
}
/** k(a, a) of every row, added up. */
const ownSum = (P, Z, n, d) => { if (P.kernel === 'bell' || P.kernel === 'tent') return n; let s = 0; const one = new Float64Array(1); for (let i = 0; i < n; i++) { const z = Z.subarray(i * d, i * d + d); s += similar(P, z, 1, z, 1, d, one)[0]; } return s; };

/** K̃ = K − means of the columns − means of the rows + mean of all, in place. Gives { rows: the means, all }. */
function centreKernel(K, n) {
  const rows = new Float64Array(n);
  let all = 0;
  for (let i = 0, p = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++, p++) s += K[p]; rows[i] = s / n; all += rows[i] / n; }
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < n; j++, p++) K[p] += all - rows[i] - rows[j];
  return { rows, all };
}
/** From unit eigenvectors V (k rows of m numbers) with eigenvalues L of K̃ to what maps any row: y_c = Σ_j A_cj·k(x, r_j) − b_c. */
function mapOf(V, L, k, m, means) {
  const A = new Float64Array(k * m), b = new Float64Array(k), top = Math.max(0, L[0]);
  for (let c = 0; c < k; c++) {
    if (!(L[c] > 1e-12 * top) || !(top > 0)) continue;     // a direction without spread: every row stands at 0
    const v = V.subarray(c * m, c * m + m);
    let best = 0;
    for (let j = 0; j < m; j++) if (Math.abs(v[j]) > Math.abs(best) * (1 + 1e-9)) best = v[j];
    const f = (best < 0 ? -1 : 1) / Math.sqrt(L[c]);
    for (let j = 0; j < m; j++) A[c * m + j] = f * v[j];
    b[c] = dot(A.subarray(c * m, c * m + m), means);
  }
  return { A, b };
}
/** The places of n scaled rows along all directions, n × k. extra(from, rows, K) hears the similarities of each block. */
function placesOf(state, Z, n, extra = null) {
  const { R, m, d, k, A, b } = state, out = new Float64Array(n * k), size = Math.max(1, Math.min(n, Math.floor(262144 / m) || 1)), K = new Float64Array(size * m);
  for (let from = 0; from < n; from += size) {
    const rows = Math.min(size, n - from);
    similar(state, Z.subarray(from * d, (from + rows) * d), rows, R, m, d, K);
    for (let i = 0; i < rows; i++) for (let c = 0; c < k; c++) { let s = -b[c]; for (let j = 0, p = i * m, q = c * m; j < m; j++, p++, q++) s += A[q] * K[p]; out[(from + i) * k + c] = s; }
    extra?.(from, rows, K);
  }
  return out;
}
/** Share of the variance in the space of the kernel that the directions hold, for any rows: Σ y² / Σ |φ(x) − middle|². */
function keptBy(state, Z, n) {
  const { m, d, k, g, size } = state;
  let along = 0, all = ownSum(state, Z, n, d) + n * size;
  const Y = placesOf(state, Z, n, (from, rows, K) => { for (let i = 0; i < rows; i++) { let s = 0; for (let j = 0, p = i * m; j < m; j++, p++) s += g[j] * K[p]; all -= 2 * s; } });
  for (let i = 0; i < n * k; i++) along += Y[i] * Y[i];
  return all > 1e-12 * n * (1 + size) ? Math.min(1, along / all) : 1;
}

/* ── The pictures ── */
function painter({ X, y, n, d, columns, classes, show, params }, S, { R, m, teachers }) {
  const [u, v] = show, flat = d === 1, rows = someRows(n, 1000), all = columnsOf(X, n, d, show), q = rows.length, W = 48, H = 36;
  const x = Float64Array.from(rows, (r) => all.x[r]), h = flat ? new Float64Array(q) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y: h });
  const few = Float64Array.from(apply(takeRows(X, d, rows), q, d, S)), colour = {};
  if (y && classes > 0) colour.c = Float64Array.from(rows, (r) => y[r]); else if (y) colour.v = Float64Array.from(rows, (r) => y[r]);
  // the places of the field, and how alike each of them is to every row the map is made of: worked out once, used in every frame
  const G = new Float64Array(W * H * d);
  for (let r = 0, i = 0; r < H; r++) for (let c = 0; c < W; c++, i++) { if (!flat && u !== v) G[i * d + v] = (box.y0 + ((r + 0.5) / H) * (box.y1 - box.y0) - S.mean[v]) / S.scale[v]; G[i * d + u] = (box.x0 + ((c + 0.5) / W) * (box.x1 - box.x0) - S.mean[u]) / S.scale[u]; }
  const near = Float32Array.from(similar(params, G, W * H, R, m, d)), here = Float32Array.from(similar(params, few, q, R, m, d));
  const field = (value) => ({ w: W, h: H, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1, v: value });
  const sum = (M, size, A, b, c) => { const out = new Float32Array(size); for (let i = 0, p = 0; i < size; i++) { let s = -b[c]; for (let j = 0, a = c * m; j < m; j++, p++, a++) s += A[a] * M[p]; out[i] = s; } return out; };
  const order = Array.from(someRows(m, 48)).sort((a, b) => (y ? y[teachers[a]] - y[teachers[b]] : R[a * d + u] - R[b * d + u]) || a - b), s = order.length;
  const sorted = y && classes > 0 ? ', sorted by class' : '';
  const high = Math.max(1, Math.min(params.up, params.k, m)) - 1;      // the direction that the map shows upwards
  let circle = null;
  return {
    high,
    plane: () => ({ title: 'The rows as they came', points: { x, y: h, ...colour }, axes: { x: columns[u], y: flat ? 'all on one line' : columns[v] } }),
    /** How alike every place is to one row. */
    like: (j) => ({ field: field(Float32Array.from({ length: W * H }, (_, i) => near[i * m + j])), marks: [{ x: X[teachers[j] * d + u], y: flat ? 0 : X[teachers[j] * d + v], label: `row ${teachers[j] + 1}`, tone: 'main' }] }),
    /** One direction as a height over the whole plane. */
    height: ({ A, b }, c) => ({ title: `Direction ${c + 1} ${d > 2 ? 'on a cut through the middle' : 'all over the plane'}`, field: field(sum(near, W * H, A, b, c)), marks: null }),
    map: ({ A, b }, count) => ({ points: { x: count > 0 ? sum(here, q, A, b, 0) : new Float32Array(q), y: high && count > high ? sum(here, q, A, b, high) : new Float32Array(q) }, axes: { x: 'direction 1', y: high ? `direction ${high + 1}` : 'only one direction' } }),
    start: () => ({ title: 'The map of the rows', points: { x: new Float32Array(q), y: new Float32Array(q), ...colour }, axes: { x: 'direction 1', y: high ? `direction ${high + 1}` : 'only one direction' } }),
    bars: (L, total, count) => ({ title: 'Share of the variance along each direction', items: Array.from({ length: Math.max(1, Math.min(L.length, 12)) }, (_, c) => ({ label: `direction ${c + 1}`, value: total ? Math.max(0, L[c] ?? 0) / total : 0, tone: c < count ? TONES[c % 8] : 'quiet' })) }),
    matrix: (K, title, upTo = m) => { const M = new Float64Array(s * s); for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) M[a * s + b] = order[a] < upTo ? K[order[a] * m + order[b]] : 0; return { title: `${title}${s < m ? `, ${s} of ${m} rows` : ''}${sorted}`, rows: s, cols: s, values: M, tone: 'two-sided' }; },
    flow(E, v, whole) {
      const parts = (w) => Float64Array.from({ length: m }, (_, c) => dot(w, E.vectors.subarray(c * m, c * m + m)));
      if (whole) circle = circleFlow(E.values, parts(v), { title: 'Where the first direction is pulled to', axes: { x: 'part along the true direction 1', y: 'part along the true direction 2' } });
      circle.add(Array.from({ length: 2 }, (_, c) => (c < m ? dot(v, E.vectors.subarray(c * m, c * m + m)) : 0)));
      return circle.view(whole);
    },
  };
}

/* ── The training ── */
function* train(input) {
  const { X, n, d, params, way } = input, S = spread(X, n, d);
  if (!params.scale) S.scale.fill(1);
  const given = { ...input, show: input.look ? onShow(input) : input.show };
  return yield* (way === 'landmarks' ? landmarks(given, S) : pairs(given, S));
}
const stateOf = (params, S, found) => ({ kernel: params.kernel, gamma: params.gamma, degree: params.degree, free: params.free, mean: S.mean, scale: S.scale, d: S.mean.length, ...found });
// what a run gives that is stopped before there are directions: every row stands at 0
const nothing = (params, S, k, R, m) => stateOf(params, S, { k, R, m, A: new Float64Array(k * m), b: new Float64Array(k), variance: new Float64Array(k), total: 0, g: new Float64Array(m), size: 0 });
const lossOf = (L, k, total) => { let s = 0; for (let c = 0; c < k; c++) s += Math.max(0, L[c] ?? 0); return { loss: Math.max(0, total - s), kept: total ? Math.min(1, s / total) : 1 }; };
const NONE = 'To this kernel all rows are alike. Nothing is left after centring, so there is no direction to find, and every row gets the place 0.';
const NAMES = { bell: 'the bell kernel', tent: 'the tent kernel', power: 'the polynomial kernel', line: 'the linear kernel' };

/* All pairs: the kernel matrix, centred, and its eigenvectors, all at once or a few by turning. */
function* pairs({ X, y, n, d, columns, classes, show, params, way, rng, look }, S) {
  const m = Math.min(n, MOST[way]), teachers = m < n ? rng.some(n, m).sort() : Int32Array.from({ length: n }, (_, i) => i), R = apply(takeRows(X, d, teachers), m, d, S), k = Math.min(params.k, m);
  const parts = look ? Math.min(8, m) : Math.ceil((m * m * (d + 20)) / 2e8), size = Math.ceil(m / parts), of = parts + 4 + (way === 'turn' ? params.rounds : 1) + k;
  const paint = look ? painter({ X, y, n, d, columns, classes, show, params }, S, { R, m, teachers }) : null;
  const own = ownSum(params, R, m, d) / m, before = { loss: own, kept: 0 };
  let step = 0, over = yield look ? {
    phase: 'start', step, of, eq: 'kernel', put: { K: `${m} × ${m}` }, values: before,
    say: m < n ? `${m} of ${n} rows are drawn by chance, and the map is made of them. All ${n} rows would need a matrix of ${say(n * n)} numbers.` : `${n} rows, and ${NAMES[params.kernel]} to say how alike two of them are. The matrix will have ${n * n} numbers.`,
    views: { plane: paint.plane(), 'plane:map': paint.start(), matrix: paint.matrix(new Float64Array(m * m), 'The kernel matrix'), bars: paint.bars(new Float64Array(k), 0, k), ...(m <= MOST.eigen ? { flow: null } : {}) },
  } : { phase: 'start', step, of, values: before };
  if (over) return nothing(params, S, k, R, m);

  const K = new Float64Array(m * m);
  for (let from = 0; from < m && !over; from += size) {
    const rows = Math.min(size, m - from), at = from + (rows >> 1);
    similar(params, R.subarray(from * d, (from + rows) * d), rows, R, m, d, K.subarray(from * m, (from + rows) * m));
    step++;
    if (!look) { over = yield { phase: 'compare', step, of, values: before }; continue; }
    let twin = at ? 0 : Math.min(1, m - 1);
    for (let j = 0; j < m; j++) if (j !== at && K[at * m + j] > K[at * m + twin]) twin = j;
    over = yield {
      phase: 'compare', step, of, eq: 'kernel', put: { i: teachers[at] + 1, j: teachers[twin] + 1, 'K_{ij}': say(K[at * m + twin]) }, values: before,
      say: `Row ${teachers[at] + 1} is compared with all ${m} rows. Most alike is row ${teachers[twin] + 1}, with ${say(K[at * m + twin])}.`,
      views: { plane: paint.like(at), matrix: paint.matrix(K, 'The kernel matrix', from + rows) },
    };
  }
  if (over) return nothing(params, S, k, R, m);

  const raw = look ? K.slice() : null, { rows: means, all } = centreKernel(K, m);
  let total = 0;
  for (let i = 0; i < m; i++) total += K[i * m + i] / m;
  if (!(total > 1e-13 * own)) { K.fill(0); total = 0; }
  const pack = (V, L) => stateOf(params, S, { k, R, m, ...mapOf(V, L, k, m, means), variance: Float64Array.from({ length: k }, (_, c) => (L[c] > 1e-12 * L[0] ? L[c] / m : 0)), total, g: new Float64Array(m).fill(1 / m), size: all });
  const first = { loss: total, kept: total ? 0 : 1 };
  if (!total) { yield look ? { phase: 'map', step: of, of, eq: 'map', values: first, say: NONE, views: { matrix: paint.matrix(K, 'The centred kernel matrix') } } : { phase: 'map', step: of, of, values: first }; return pack(new Float64Array(k * m), new Float64Array(k)); }
  if (look) {
    for (let i = 0; i < m * m; i++) raw[i] -= means[i % m];
    step++;
    over = yield { phase: 'centre', step, of, eq: 'centre', put: { '\\frac{1}{n} \\sum_{l} K_{lj}': say(means[0]) }, values: before, say: `From every column its mean is taken away. Row ${teachers[0] + 1} is ${say(means[0])} alike to all rows on average.`, views: { matrix: paint.matrix(raw, 'Without the means of the columns') } };
    if (!over) {
      step++;
      over = yield { phase: 'centre', step, of, eq: 'centre', put: { '\\frac{1}{n^2} \\sum_{l, m} K_{lm}': say(all) }, values: first, say: `The means of the rows go too, and the mean of all, ${say(all)}, comes back. The variance of all directions together is ${say(total)}.`, views: { matrix: paint.matrix(K, 'The centred kernel matrix') } };
    }
  } else over = yield { phase: 'centre', step: step += 2, of, values: first };

  // the start of the search, and for the pictures the true directions
  const wide = Math.min(m, k + EXTRA), chance = rng.fork('start');
  let V = new Float64Array(wide * m), L = new Float64Array(wide);
  for (let i = 0; i < V.length; i++) V[i] = chance.normal();
  straighten(V, wide, m, false);
  const E = way === 'eigen' ? eigSym(K, m) : look && m <= MOST.eigen ? eigSym(K, m) : null, shares = (L) => Float64Array.from(L, (v) => v / m);
  if (look && E && !over) { E.values.forEach((v, i) => { E.values[i] = v / m; }); over = yield { phase: 'centre', step, of, eq: 'centre', values: first, say: `A direction is a list of ${m} weights, one for each row. ${way === 'turn' ? 'The search begins at a random one.' : 'The picture shows where a random one would be pulled to.'}`, views: { flow: paint.flow(E, V.subarray(0, m), true) } }; E.values.forEach((v, i) => { E.values[i] = v * m; }); }

  if (way === 'eigen') {
    V = E.vectors.slice(0, k * m); L = E.values.slice(0, k);
    step++;
    const now = pack(V, L), values = lossOf(now.variance, k, total);
    if (over) return now;
    over = yield look
      ? { phase: 'solve', step, of, eq: 'eigen', put: { c: 1, 'n \\lambda_c': say(Math.max(0, L[0])) }, values, say: `The matrix stretches direction 1 by ${say(Math.max(0, L[0]))}${k > 1 ? ` and direction 2 by ${say(L[1] > 1e-12 * L[0] ? L[1] : 0)}` : ''}. Divided by ${m} rows this is their variance.`, views: { plane: paint.height(now, paint.high), 'plane:map': paint.map(now, k), bars: paint.bars(shares(E.values.subarray(0, 12)), total, k), flow: paint.flow(E, V.subarray(0, m)) } }
      : { phase: 'solve', step, of, values };
    return look && !over ? yield* showMap(now, paint, { step, of, values, total, sample: m < n ? [m, n] : null }) : now;
  }

  /* turn: a block of directions, times K̃, straight again, and inside the block the best mix */
  const Y = new Float64Array(wide * m), keep = look ? thin(params.rounds, 90) : null, H = new Float64Array(wide * wide);
  let values = first, work = 0, off = 1;
  for (let round = 1; round <= params.rounds && !over; round++) {
    for (let c = 0; c < wide; c++) matVec(K, V.subarray(c * m, c * m + m), m, m, Y.subarray(c * m, c * m + m));
    for (let a = 0; a < wide; a++) for (let b = a; b < wide; b++) H[a * wide + b] = H[b * wide + a] = dot(V.subarray(a * m, a * m + m), Y.subarray(b * m, b * m + m));
    const mix = eigSym(H, wide), next = new Float64Array(wide * m), old = new Float64Array(wide * m);
    for (let c = 0; c < wide; c++) for (let b = 0; b < wide; b++) { const f = mix.vectors[c * wide + b]; if (f) { axpy(f, Y.subarray(b * m, b * m + m), next.subarray(c * m, c * m + m)); axpy(f, V.subarray(b * m, b * m + m), old.subarray(c * m, c * m + m)); } }
    L = mix.values;
    // how far K̃v still is from λv, over the directions that are asked for
    off = 0;
    for (let c = 0; c < k; c++) { let s = 0; for (let j = 0, p = c * m; j < m; j++, p++) s += (next[p] - L[c] * old[p]) ** 2; off = Math.max(off, Math.sqrt(s) / (L[0] || 1)); }
    if (look) for (let c = 0; c < wide; c++) if (dot(V.subarray(c * m, c * m + m), old.subarray(c * m, c * m + m)) < 0) { axpy(-2, old.slice(c * m, c * m + m), old.subarray(c * m, c * m + m)); axpy(-2, next.slice(c * m, c * m + m), next.subarray(c * m, c * m + m)); }
    const last = off < 1e-11 || round === params.rounds || !(L[0] > 0);
    V = last ? old : total ? straighten(next, wide, m, false) : old;
    work += wide * m * (m + 6 * wide);
    step++;
    values = { ...lossOf(shares(L), k, total), off };
    if (!look) { if (work > 1e8 || last) { work = 0; over = yield { phase: 'turn', step, of, values }; } if (last) break; continue; }
    if ((keep(round) && (off > 1e-5 || round % 5 === 0)) || last) {
      const now = pack(V, L);
      if (last) V = old;
      over = yield {
        phase: 'turn', step, of, eq: 'turn', put: { t: round - 1, '\\Theta': `diag(${Array.from(L.subarray(0, Math.min(k, 3)), (v) => say(v > 1e-12 * L[0] ? v : 0)).join('; ')}${wide > Math.min(k, 3) ? '; …' : ''})` }, values,
        say: off < 1e-11 ? `After ${round} ${round === 1 ? 'round' : 'rounds'} the ${k === 1 ? 'direction stands' : `${k} directions stand`} still. Together they keep ${percent(values.kept)} of the variance.` : `Round ${round}: times the matrix, then straight again. Kept ${percent(values.kept)}. The distance from true eigenvectors is ${say(off)}.`,
        views: { plane: paint.height(now, paint.high), 'plane:map': paint.map(now, k), bars: paint.bars(shares(L), total, k), ...(E ? { flow: paint.flow(E, V.subarray(0, m)) } : {}) },
      };
    }
    if (last) break;
  }
  const now = pack(V, L);
  return look && !over ? yield* showMap(now, paint, { step, of, values, total, sample: m < n ? [m, n] : null }) : now;
}

/** The directions one by one: each is a height over the plane, and a place on the map. */
function* showMap(state, paint, { step, of, values, total, sample = null }) {
  const { k, variance, kernel } = state;
  for (let c = 0; c < k; c++) {
    const share = total ? variance[c] / total : 0, { loss: left, kept } = lossOf(variance, c + 1, total);
    if (yield {
      phase: 'map', step: Math.min(of, step + 1 + c), of, eq: 'map', put: { c: c + 1, lambda_c: say(variance[c]) }, values: { ...values, left },
      say: c === k - 1 ? `${k} ${k === 1 ? 'direction keeps' : 'directions keep'} ${percent(kept)} of the variance${sample ? ` of the ${sample[0]} drawn rows. All ${sample[1]} rows are placed on their map.` : '. Any new row finds its place through its likeness to these rows.'}`
        : c ? `Direction ${c + 1} holds ${percent(share)} of the variance, ${percent(kept)} together with those before.` : `Direction 1 holds ${percent(share)} of the variance in the space of the kernel. ${kernel === 'line' ? 'With the linear kernel its height is a flat slope.' : 'Its height over the plane bends with the rows.'}`,
      views: { plane: paint.height(state, c), 'plane:map': paint.map(state, c + 1), bars: paint.bars(variance, total, c + 1) },
    }) break;
  }
  return state;
}

/* Landmarks (Nyström): every row is only compared with a few, and the directions are made of those few. */
function* landmarks({ X, y, n, d, columns, classes, show, params, rng, look }, S) {
  const m = Math.min(n, params.landmarks), teachers = m < n ? rng.some(n, m).sort() : Int32Array.from({ length: n }, (_, i) => i), R = apply(takeRows(X, d, teachers), m, d, S), k = Math.min(params.k, m);
  // rows are always added up in the same blocks, watched or not: another order would change the last digits, and weights of nearly equal landmarks magnify them
  const block = Math.min(2048, Math.ceil(n / 12)), most = look ? n / 12 : Math.min(16384, 1e8 / (m * (d + m / 2 + 20))), size = block * Math.max(1, Math.floor(most / block)), parts = Math.ceil(n / size), of = 1 + parts + 2 + k;
  const paint = look ? painter({ X, y, n, d, columns, classes, show, params }, S, { R, m, teachers }) : null, before = { loss: ownSum(params, R, m, d) / m, kept: 0 };
  const sums = sumsOf(m);
  let step = 0, over = yield look ? {
    phase: 'start', step, of, eq: 'kernel', put: { K: `${n} × ${n}` }, values: before, say: `${n} rows, and ${NAMES[params.kernel]} to say how alike two of them are. A matrix of all pairs would have ${say(n * n)} numbers.`,
    views: { plane: paint.plane(), 'plane:map': paint.start(), matrix: paint.matrix(new Float64Array(m * m), 'The landmarks among themselves'), bars: paint.bars(new Float64Array(k), 0, k) },
  } : { phase: 'start', step, of, values: before };
  const inner = similar(params, R, m, R, m, d);
  if (look && !over) over = yield {
    phase: 'pick', step: ++step, of, eq: 'landmarks', put: { r: m }, values: before, say: `${m} rows are drawn by chance as landmarks. Every row is only compared with these, that is ${say(n * m)} numbers.`,
    views: { plane: { marks: Array.from({ length: Math.min(m, 200) }, (_, j) => ({ x: X[teachers[j] * d + show[0]], y: d === 1 ? 0 : X[teachers[j] * d + show[1]], tone: 'main' })) }, matrix: paint.matrix(inner, 'The landmarks among themselves') },
  }; else step = 1;
  for (let from = 0; from < n && !over; from += size) {
    const rows = Math.min(size, n - from);
    let K = null;                                          // the likenesses of the first block, for the picture
    for (let at = from; at < from + rows; at += block) {
      const some = Math.min(block, from + rows - at), Z = apply(X.subarray(at * d, (at + some) * d), some, d, S), L = similar(params, Z, some, R, m, d);
      sums.add(L, some, ownSum(params, Z, some, d));
      K ??= L;
    }
    step++;
    if (!look) { over = yield { phase: 'compare', step, of, values: before }; continue; }
    let at = 0;
    for (let j = 0; j < m; j++) if (K[j] > K[at]) at = j;
    over = yield { phase: 'compare', step, of, eq: 'landmarks', put: { r: m, 'k_r(x)': `(${Array.from(K.subarray(0, Math.min(m, 3)), (v) => say(v)).join('; ')}${m > 3 ? '; …' : ''})` }, values: before, say: `${rows > 1 ? `Rows ${from + 1} to ${from + rows} are` : `Row ${from + 1} is`} compared with the landmarks. Row ${from + 1} is ${teachers[at] === from ? 'a landmark itself.' : `most like row ${teachers[at] + 1}, with ${say(K[at])}.`}`, views: { plane: paint.like(at) } };
  }
  const now = stateOf(params, S, { k, R, m, ...fromLandmarks(inner, m, k, sums) }), values = lossOf(now.variance, k, now.total);
  if (over) return now;
  if (!now.total) { yield look ? { phase: 'map', step: of, of, eq: 'map', values, say: NONE } : { phase: 'map', step: of, of, values }; return now; }
  step++;
  over = yield look
    ? { phase: 'centre', step, of, eq: 'centre', put: { '\\frac{1}{n^2} \\sum_{l, m} K_{lm}': say(now.size) }, values: { loss: now.total, kept: now.total ? 0 : 1 }, say: `The mean likeness to each landmark is taken away. The variance of all directions together is ${say(now.total)}.`, views: { plane: { marks: null, field: null } } }
    : { phase: 'centre', step, of, values: { loss: now.total, kept: now.total ? 0 : 1 } };
  if (over) return now;
  step++;
  over = yield look
    ? { phase: 'solve', step, of, eq: 'landmarks', put: { r: m }, values, say: `${m < n ? `Instead of ${n} × ${n} a` : 'A'} matrix of ${m} × ${m} is solved. Direction 1 has the variance ${say(now.variance[0])}${k > 1 ? `, direction 2 ${say(now.variance[1])}` : ''}.`, views: { plane: paint.height(now, paint.high), 'plane:map': paint.map(now, k), bars: paint.bars(now.variance, now.total, k) } }
    : { phase: 'solve', step, of, values };
  return look && !over ? yield* showMap(now, paint, { step, of, values, total: now.total }) : now;
}
/** Σ over rows of their similarities to m landmarks, and of their products: all that the rows leave behind. */
function sumsOf(m, old = null) {
  const C = old ? Float64Array.from(old.C) : new Float64Array(m * m), mean = old ? Float64Array.from(old.mean) : new Float64Array(m);
  let n = old?.n ?? 0, own = old?.own ?? 0;
  return {
    add(K, rows, self) {
      for (let i = 0, p = 0; i < rows; i++) for (let j = 0; j < m; j++, p++) mean[j] += K[p];
      axpy(1, gram(K, rows, m), C); n += rows; own += self;
    },
    keep: () => ({ C: C.slice(), mean: mean.slice(), n, own }),
    get C() { return C; }, get mean() { return mean; }, get n() { return n; }, get own() { return own; },
  };
}
/**
 * PCA of φ(x) = F·k(x, landmarks) with FᵀF = K_mm⁻¹: among all directions that are mixes of landmarks these keep the most.
 * With F·k the map is linear, so the covariance of φ is F·Cov(k)·Fᵀ.
 */
function fromLandmarks(inner, m, k, { C, mean, n, own }) {
  const E = eigSym(inner, m);
  let r = 0;
  while (r < m && E.values[r] > 1e-10 * E.values[0]) r++;
  const empty = { A: new Float64Array(k * m), b: new Float64Array(k), variance: new Float64Array(k), total: 0, g: new Float64Array(m), size: 0 };
  if (!r || !n) return empty;
  const F = new Float64Array(r * m), half = new Float64Array(r * m), B = new Float64Array(r * r), M = Float64Array.from(mean, (v) => v / n), T = new Float64Array(m * m);
  for (let a = 0; a < r; a++) for (let j = 0; j < m; j++) F[a * m + j] = E.vectors[a * m + j] / Math.sqrt(E.values[a]);
  for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) T[a * m + b] = C[a * m + b] / n - M[a] * M[b];
  for (let a = 0; a < r; a++) matVec(T, F.subarray(a * m, a * m + m), m, m, half.subarray(a * m, a * m + m));
  for (let a = 0; a < r; a++) for (let b = a; b < r; b++) B[a * r + b] = B[b * r + a] = dot(half.subarray(a * m, a * m + m), F.subarray(b * m, b * m + m));
  const mid = matVec(F, M, r, m), size = dot(mid, mid), g = new Float64Array(m);
  for (let a = 0; a < r; a++) axpy(mid[a], F.subarray(a * m, a * m + m), g);
  let total = own / n - size;
  if (!(total > 1e-12 * (own / n))) return { ...empty, g, size };
  const { values, vectors } = eigSym(B, r), A = new Float64Array(k * m), b = new Float64Array(k), variance = new Float64Array(k);
  for (let c = 0; c < Math.min(k, r); c++) {
    if (!(values[c] > 1e-12 * values[0])) break;
    const w = A.subarray(c * m, c * m + m);
    variance[c] = values[c];
    for (let a = 0; a < r; a++) axpy(vectors[c * r + a], F.subarray(a * m, a * m + m), w);
    let best = 0;
    for (let j = 0; j < m; j++) if (Math.abs(w[j]) > Math.abs(best) * (1 + 1e-9)) best = w[j];
    if (best < 0) for (let j = 0; j < m; j++) w[j] = -w[j];
    b[c] = dot(w, M);
  }
  return { A, b, variance, total, g, size };
}

/* ── Rows that come in pieces: with landmarks every row counts, the other two ways keep a fair sample ── */
const stream = {
  passes: [1, 1], exact: false, mix: true,
  begin: ({ d, params, way, stats }) => {
    const S = { mean: Float64Array.from(stats.mean), scale: params.scale ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) };
    return { way, params, d, S, n: 0, m: 0, most: way === 'landmarks' ? params.landmarks : MOST[way], R: null, sums: null };
  },
  first: ({ params, way, most }, { rows, look }) => ({ phase: 'start', values: { rows: 0 }, ...(look ? { eq: 'kernel', say: way === 'landmarks' ? `${rows} rows, and ${NAMES[params.kernel]}. The first piece gives ${most} landmarks.` : `A matrix of all pairs is made of at most ${most} rows. ${rows > most ? `They are drawn from all ${rows}, each with the same chance.` : `All ${rows} rows fit in.`}` } : {}) }),
  piece(state, { X, n }, { rng, look }) {
    const { d, S, params, way, most } = state, Z = apply(X.subarray(0, n * d), n, d, S);
    if (way === 'landmarks') {
      if (!state.R && n) { const pick = rng.some(n, Math.min(n, most)).sort(); state.m = pick.length; state.R = takeRows(Z, d, pick); state.sums = sumsOf(state.m); }
      const size = Math.max(1, Math.min(4096, Math.floor(1e6 / (state.m || 1))));
      for (let from = 0; from < n; from += size) { const rows = Math.min(size, n - from), part = Z.subarray(from * d, (from + rows) * d); state.sums.add(similar(params, part, rows, state.R, state.m, d), rows, ownSum(params, part, rows, d)); }
    } else {
      state.R ??= new Float64Array(0);
      const room = new Float64Array(Math.min(most, state.m + n) * d);
      room.set(state.R);
      for (let i = 0; i < n; i++) { const seen = state.n + i, at = seen < most ? seen : rng.int(seen + 1); if (at < most) room.set(Z.subarray(i * d, i * d + d), at * d); }
      state.R = room; state.m = room.length / d;
    }
    state.n += n;
    const out = { phase: 'compare', values: { rows: state.n } };
    if (look) Object.assign(out, { eq: way === 'landmarks' ? 'landmarks' : 'kernel', put: way === 'landmarks' ? { r: state.m } : { K: `${state.m} × ${state.m}` }, say: way === 'landmarks' ? `${state.n} rows are compared with ${state.m} landmarks. Only sums of ${state.m} × ${state.m} numbers stay.` : `${state.n} rows seen, ${state.m < state.n ? `${state.m} of them are kept by chance` : 'all of them are kept'}.` });
    return out;
  },
  end({ way, params, d, S, R, m, sums }) {
    const k = Math.min(params.k, m);
    if (way === 'landmarks') return stateOf(params, S, { k, R, m, ...fromLandmarks(similar(params, R, m, R, m, d), m, k, sums) });
    const table = { mean: new Float64Array(d), scale: new Float64Array(d).fill(1) };
    const walk = pairs({ X: R, y: null, n: m, d, params, way, rng: fixed(), look: false }, table);
    for (;;) { const { done, value } = walk.next(false); if (done) return { ...value, mean: S.mean, scale: S.scale }; }
  },
  keep: ({ sums, ...rest }) => ({ ...rest, sums: sums?.keep() ?? null }),
  back: ({ sums, ...rest }) => ({ ...rest, sums: sums ? sumsOf(rest.m, sums) : null }),
};
// the start of the search after a stream: fixed numbers, the end does not depend on them
const fixed = () => { let t = 0; const next = { normal: () => Math.sin(12.9898 * ++t) * 1.4, fork: () => next }; return next; };

const places = (state, X, n) => placesOf(state, apply(X, n, state.d, state), n);

export default {
  slug: 'kernel-pca',
  task: 'reduction',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'kernel', label: 'Kernel', sign: 'k(x, y)', kind: 'choice', choices: [['bell', 'Bell (RBF)'], ['tent', 'Tent (Laplace)'], ['power', 'Polynomial'], ['line', 'Linear, the same as PCA']], def: 'bell', say: 'How it is measured that two rows are alike.' },
    { id: 'gamma', label: 'Sharpness', sign: '\\gamma', kind: 'number', min: 0.01, max: 50, step: 0.01, def: 0.5, log: true, say: 'Small: far rows are still alike. Great: only the nearest rows are. Not used by the linear kernel.' },
    { id: 'degree', label: 'Degree', sign: 'p', kind: 'whole', min: 1, max: 8, step: 1, def: 2, say: 'Only for the polynomial kernel: how high the power is.' },
    { id: 'free', label: 'Fixed number', sign: 'c', kind: 'number', min: 0, max: 5, step: 0.1, def: 1, say: 'Only for the polynomial kernel: it lets lower powers count too.' },
    { id: 'k', label: 'Directions kept', sign: 'm', kind: 'whole', min: 1, max: 10, step: 1, def: 2, say: 'How many numbers each row gets on the map.' },
    { id: 'up', label: 'Upright axis of the map', kind: 'whole', min: 2, max: 10, step: 1, def: 2, say: 'Which direction the map shows upwards. It changes the picture, not the result.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 500, step: 1, def: 100, ways: ['turn'], say: 'The turning ends here even if the directions still move.' },
    { id: 'landmarks', label: 'Landmarks', sign: 'r', kind: 'whole', min: 5, max: 300, step: 1, def: 60, ways: ['landmarks'], say: 'With how many rows every row is compared.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it the column with the greatest numbers decides which rows are alike.' },
  ],
  ways: [
    { id: 'turn', label: 'Turning a few directions', say: 'Only the directions that are kept are looked for, round by round.' },
    { id: 'eigen', label: 'All eigenvectors', say: 'The whole kernel matrix is solved at once.' },
    { id: 'landmarks', label: 'Landmarks (Nyström)', say: 'Every row is only compared with a few. Made for long tables.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const draw = look ? 1 : 0;
    if (way === 'landmarks') {
      const m = Math.min(n, params.landmarks);
      return { ops: 20 * n * d + n * m * (3 * d + 30 + 1.2 * m) + 60 * m ** 3 + draw * (2800 * m * (3 * d + 30) + 30 * 2800 * m * 3 + 1e7) + 1e5, bytes: 8 * (8 * m * m + 2 * m * d + 16384 * (d + 2)) + 2e7 + draw * (2800 * (4 * m + 16 * d) + 1e7) };
    }
    const m = Math.min(n, MOST[way]), wide = Math.min(m, params.k + EXTRA);
    // counted with all rounds: a very sharp kernel really needs them
    const solve = way === 'eigen' ? 12 * m ** 3 : params.rounds * wide * m * (1.5 * m + 12 * wide) + draw * (m <= MOST.eigen ? 12 * m ** 3 : 0);
    return { ops: 20 * n * d + m * m * (3 * d + 40) + solve + draw * (2800 * m * (3 * d + 30) + 100 * 2800 * m * 4 + 1e7) + 1e5, bytes: 8 * m * m * (way === 'eigen' ? 4 : draw ? 4 : 1.5) + 8 * m * (d + 6 * wide) + 2e6 + draw * (2800 * (4 * m + 16 * d) + 1.2e7) };
  },
  grads: ({ X, n, d, params, rng }) => {
    const S = spread(X, n, d), K = similar(params, apply(X, n, d, S), n, apply(X, n, d, S), n, d);
    centreKernel(K, n);
    for (let i = 0; i < K.length; i++) K[i] /= n;
    // R(v) = vᵀK̃v / (n·vᵀv), the variance along v: what every way makes as great as possible. Its slope is 2(K̃v/n − R·v)/vᵀv
    return [{ name: 'variance along one direction in the space of the kernel', start: Float64Array.from({ length: n }, () => rng.normal()), f: (v, grad) => { const Kv = matVec(K, v, n, n), size = dot(v, v), R = dot(v, Kv) / size; for (let i = 0; i < n; i++) grad[i] = (2 * (Kv[i] - R * v[i])) / size; return R; } }];
  },
  train,
  stream,
  predict: (state, X, n) => places({ ...state, k: 1 }, X, n),
  space: places,
  score: (state, { X, n }) => (n ? { kept: keptBy(state, apply(X, n, state.d, state), n) } : {}),
  save: ({ R, A, b, g, mean, scale, variance, m, d, k, ...rest }) => ({ ...rest, k, rows: split(R, m, d), weights: split(A, k, m), shift: Array.from(b), middle: Array.from(g), variance: Array.from(variance), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ rows, weights, shift, middle, variance, mean, scale, ...rest }) => ({ ...rest, R: Float64Array.from(rows.flat()), m: rows.length, d: mean.length, A: Float64Array.from(weights.flat()), b: Float64Array.from(shift), g: Float64Array.from(middle), variance: Float64Array.from(variance), mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
function split(M, rows, cols) { return Array.from({ length: rows }, (_, r) => Array.from(M.subarray(r * cols, r * cols + cols))); }
