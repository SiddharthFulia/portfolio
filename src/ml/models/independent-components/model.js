// Independent component analysis: every column is a mix of signals that have nothing to do with each other, and the mixing is undone.
// First the rows are made round (whitening), then only a turn is missing. Mixes look more like a bell curve than what they are made of,
// so the turn is found by going away from the bell curve. Three ways: FastICA for all signals together, FastICA one signal after the other,
// and climbing the likelihood with the natural gradient (infomax).
import { axpy, dot, eigSym, gram, inverse, logDet, matMul, matVec, norm } from '../../core/linalg.js';
import { apply, spread } from '../../core/data.js';
import { columnsOf, flowOf, say, someRows, thin } from '../../core/fit.js';
import { TONES, momentsOf, onShow, percent, short, straighten } from '../_directions/directions.js';

/* ── The numbers ── */

// ln cosh u without overflow
const lnCosh = (u) => { const a = Math.abs(u); return a + Math.log1p(Math.exp(-2 * a)) - Math.LN2; };
/** Contrast functions: G, its slope g, the slope of that, and the mean of G over a bell curve of width 1. */
const CONTRASTS = {
  logcosh: { G: lnCosh, g: Math.tanh, dg: (u) => { const t = Math.tanh(u); return 1 - t * t; }, bell: 0.3745672075 },
  bump: { G: (u) => -Math.exp((-u * u) / 2), g: (u) => u * Math.exp((-u * u) / 2), dg: (u) => (1 - u * u) * Math.exp((-u * u) / 2), bell: -Math.SQRT1_2 },
  fourth: { G: (u) => u ** 4 / 4, g: (u) => u ** 3, dg: (u) => 3 * u * u, bell: 0.75 },
};
/** How far u = w·z is from a bell curve: (mean of G − the mean of a bell curve)². */
const away = (f, Z, n, k, w) => { let s = 0; for (let i = 0, p = 0; i < n; i++) { let u = 0; for (let j = 0; j < k; j++, p++) u += w[j] * Z[p]; s += f.G(u); } return s / n - f.bell; };

/** What makes the centred (and scaled) columns white, from their covariance: { k, white (k × d), colour (k × d, its way back), values, total }. */
function whitener(C, d, most, total) {
  const E = eigSym(C, d);
  let k = 0;
  while (k < Math.min(most, d) && E.values[k] > 1e-10 * E.values[0] && total > 0) k++;
  const real = k > 0;
  k = Math.max(1, k);
  const white = new Float64Array(k * d), colour = new Float64Array(k * d);
  for (let c = 0; c < k && real; c++) { const s = Math.sqrt(E.values[c]); for (let j = 0; j < d; j++) { white[c * d + j] = E.vectors[c * d + j] / s; colour[c * d + j] = E.vectors[c * d + j] * s; } }
  return { k, white, colour, values: E.values, turn: E.vectors, total };
}
/** (WWᵀ)^(−½)·W: the nearest set of directions at right angles, none is preferred. */
function straightAll(W, k) {
  const E = eigSym(matMul(W, flip(W, k, k), k, k, k), k), M = new Float64Array(k * k);
  if (!(E.values[k - 1] > 1e-14 * E.values[0]) || !(E.values[0] > 0)) return straighten(Float64Array.from(W), k, k, false);
  for (let e = 0; e < k; e++) { const f = 1 / Math.sqrt(E.values[e]); for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) M[a * k + b] += f * E.vectors[e * k + a] * E.vectors[e * k + b]; }
  return matMul(M, W, k, k, k);
}
const flip = (A, m, n) => { const T = new Float64Array(m * n); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) T[j * m + i] = A[i * n + j]; return T; };

/**
 * Where the search begins. FastICA jumps to the resting point nearby, and some are poorer than others: any turn may be the start, so that another seed
 * can find another one. The climb starts near the white columns as they are, with a little chance, so that it never stands on a ridge.
 */
const startOf = (way, k, rng) => Float64Array.from({ length: k * k }, (_, i) => (way === 'natural' ? (i % (k + 1) ? 0 : 1) + 0.1 * rng.normal() : rng.normal()));

/** Sums for one FastICA step of the rows `from` to `to` of W: adds z·g(w·z) to M and g′(w·z) to slope. */
function addStep(f, Z, n, k, W, from, to, M, slope) {
  for (let i = 0, p = 0; i < n; i++, p += k) for (let c = from, q = from * k; c < to; c++, q += k) {
    let u = 0;
    for (let j = 0; j < k; j++) u += W[q + j] * Z[p + j];
    const v = f.g(u);
    slope[c] += f.dg(u);
    for (let j = 0; j < k; j++) M[q + j] += v * Z[p + j];
  }
}
/** Sums for the likelihood: E[φ(u)uᵀ] needs E[uuᵀ] and E[tanh(u)uᵀ]; flat = Σ sech²(u) says on which side of the bell curve each signal is. */
function addClimb(Z, n, k, W, T, U, flat) {
  const u = new Float64Array(k), t = new Float64Array(k);
  for (let i = 0, p = 0; i < n; i++, p += k) {
    for (let c = 0, q = 0; c < k; c++) { let s = 0; for (let j = 0; j < k; j++, q++) s += W[q] * Z[p + j]; u[c] = s; t[c] = Math.tanh(s); flat[c] += 1 - t[c] * t[c]; }
    for (let a = 0, q = 0; a < k; a++) for (let b = 0; b < k; b++, q++) { T[q] += t[a] * u[b]; U[q] += u[a] * u[b]; }
  }
}
/** I − E[φ(u)uᵀ] with φ(u) = u + κ·tanh(u), and κ = 1 for signals with long tails, −1 for flat ones (the sign of E[sech²]E[u²] − E[u·tanh u]). */
function climbOf(T, U, flat, n, k, kinds) {
  const D = new Float64Array(k * k);
  for (let a = 0; a < k; a++) {
    kinds[a] = (flat[a] / n) * (U[a * k + a] / n) - T[a * k + a] / n >= 0 ? 1 : -1;
    for (let b = 0; b < k; b++) D[a * k + b] = (a === b ? 1 : 0) - (U[a * k + b] + kinds[a] * T[a * k + b]) / n;
  }
  return D;
}
// what makes each density sum to 1: the mean of 1 / cosh u over a bell curve is 0.74126, that of cosh u is √e
const SIZES = { 1: 0.5 * Math.log(2 * Math.PI) + Math.log(0.7412642740973169), '-1': 0.5 * Math.log(2 * Math.PI) + 0.5 };
/** −log likelihood of one row, on average: Σ (u²/2 + κ·ln cosh u + what makes each density sum to 1) − ln|det W|. */
function surprise(Z, n, k, W, kinds) {
  let s = 0;
  for (let i = 0, p = 0; i < n; i++, p += k) for (let c = 0, q = 0; c < k; c++) { let u = 0; for (let j = 0; j < k; j++, q++) u += W[q] * Z[p + j]; s += u * u / 2 + kinds[c] * lnCosh(u); }
  s /= n;
  for (let c = 0; c < k; c++) s += SIZES[kinds[c]];
  return s - logDet(W, k);
}

/**
 * From W (on white rows) to what stays: unmixing (k × d, on centred rows as they came), mixing (k × d, one row for each signal), both in the order of how
 * much each signal adds to the table, each signal with width 1 and the greatest entry of its mixing row positive. Order and sign carry no meaning.
 */
function finish(W, H, S, d) {
  const { k, white, colour, total } = H, V = Float64Array.from(W);
  for (let c = 0; c < k; c++) { const r = V.subarray(c * k, c * k + k), s = norm(r) || 1; for (let j = 0; j < k; j++) r[j] /= s; }
  const back = inverse(V, k) ?? flip(V, k, k), U = matMul(V, white, k, k, d), A = new Float64Array(k * d), share = new Float64Array(k);
  for (let c = 0; c < k; c++) { const a = A.subarray(c * d, c * d + d); for (let b = 0; b < k; b++) axpy(back[b * k + c], colour.subarray(b * d, b * d + d), a); share[c] = total ? dot(a, a) / total : 0; }
  const order = Array.from(share.keys()).sort((a, b) => (Math.abs(share[b] - share[a]) > 1e-9 ? share[b] - share[a] : a - b));
  const out = { k, d, mean: S.mean, scale: S.scale, unmixing: new Float64Array(k * d), mixing: new Float64Array(k * d), share: new Float64Array(k), turn: new Float64Array(k * k) };
  order.forEach((from, c) => {
    let best = 0;
    for (let j = 0; j < d; j++) { const v = A[from * d + j] * S.scale[j]; if (Math.abs(v) > Math.abs(best) * (1 + 1e-9)) best = v; }
    const s = best < 0 ? -1 : 1;
    for (let j = 0; j < d; j++) { out.unmixing[c * d + j] = (s * U[from * d + j]) / S.scale[j]; out.mixing[c * d + j] = s * A[from * d + j] * S.scale[j]; }
    for (let j = 0; j < k; j++) out.turn[c * k + j] = s * V[from * k + j];
    out.share[c] = share[from];
  });
  return out;
}
/** The signals of any rows, n × k. */
function signals({ unmixing, mean, k, d }, X, n) {
  const out = new Float64Array(n * k);
  for (let i = 0, p = 0; i < n; i++, p += d) for (let c = 0, q = 0; c < k; c++) { let s = 0; for (let j = 0; j < d; j++, q++) s += unmixing[q] * (X[p + j] - mean[j]); out[i * k + c] = s; }
  return out;
}
/** E[y⁴]/E[y²]² − 3 of each column of Y: 0 for a bell curve, below for flat signals, above for signals with long tails. */
function tails(Y, n, k) {
  const out = new Float64Array(k);
  for (let c = 0; c < k; c++) { let two = 0, four = 0; for (let i = 0; i < n; i++) { const v = Y[i * k + c] ** 2; two += v / n; four += (v * v) / n; } out[c] = two > 0 ? four / (two * two) - 3 : 0; }
  return out;
}

/* ── The pictures ── */
function painter({ X, y, n, d, columns, classes, show, params, data }, S, way) {
  const rows = someRows(n, 1000), m = rows.length, all = columnsOf(X, n, d, show), colour = {}, long = Math.min(n, 220), x = Float64Array.from({ length: long }, (_, i) => i + 1), flat = d === 1;
  if (y && classes > 0) colour.c = Float64Array.from(rows, (r) => y[r]); else if (y) colour.v = Float64Array.from(rows, (r) => y[r]);
  const f = CONTRASTS[way === 'natural' ? 'logcosh' : params.contrast], names = columns.map(short), truth = data?.hidden && data.hidden.length === 2 * n && !data.rows ? level(data.hidden, n, 2) : null;
  const [pw, ph] = data?.picture?.length === 2 && data.picture[0] * data.picture[1] === d ? data.picture : [0, 0];
  const two = (P, k) => { const a = new Float32Array(m), b = new Float32Array(m); for (let i = 0; i < m; i++) { a[i] = P[rows[i] * k]; if (k > 1) b[i] = P[rows[i] * k + 1]; } return { x: a, y: b }; };
  const line = (P, k, c) => Float32Array.from({ length: long }, (_, i) => P[i * k + c]);
  let Z = null, few = null, curve = null, path = [], k = 1;
  return {
    pictures: pw > 0, truth: !!truth,
    first() {
      const { mean, scale } = spread(X, n, d), some = Math.min(d, 4);
      return {
        plane: { title: 'The columns as they came', points: { x: Float32Array.from(rows, (r) => all.x[r]), y: flat ? new Float32Array(m) : Float32Array.from(rows, (r) => all.y[r]), ...colour }, axes: { x: columns[show[0]], y: flat ? 'all on one line' : columns[show[1]] } },
        'series:mixed': { title: `What was measured, ${long < n ? `the first ${long} rows` : 'row by row'}`, x, axes: { x: 'row', y: 'in deviations' }, lines: Array.from({ length: some }, (_, j) => ({ label: names[j], y: Float32Array.from({ length: long }, (_, i) => (X[i * d + j] - mean[j]) / scale[j]), tone: TONES[j] })) },
        series: { title: 'The signals found', x, axes: { x: 'row', y: 'in deviations' }, lines: [{ label: 'not known yet', y: new Float32Array(long), tone: 'quiet' }] },
        bars: { title: 'Tails of each signal, 0 is a bell curve', items: Array.from({ length: Math.min(d, 8) }, (_, j) => ({ label: names[j], value: tails(Float64Array.from({ length: n }, (_, i) => X[i * d + j] - mean[j]), n, 1)[0], tone: 'quiet' })) },
        matrix: { title: 'How much of each signal is in each column', rows: Math.min(d, 20), cols: 1, values: new Float64Array(Math.min(d, 20)), rowNames: names.slice(0, 20), colNames: ['not known'], tone: 'two-sided' },
        'series:contrast': { title: 'Distance from a bell curve, by angle', x: [0, 180], axes: { x: 'angle', y: 'distance' }, lines: [{ label: 'not known yet', y: [0, 0], tone: 'quiet' }] },
        ...(way === 'natural' ? { flow: { title: 'Where signal 1 is pulled to', x: [-1.6, 1.6], y: [-1.6, 1.6], arrows: { w: 1, h: 1, dx: [0], dy: [0] }, paths: [], axes: { x: 'weight of white column 1', y: 'weight of white column 2' } } } : {}),
        ...(pw ? { pictures: { title: 'The mean picture', w: pw, h: ph, count: 1, values: grey(mean), captions: ['mean'] } } : {}),
      };
    },
    points: (P, k2, title, axes) => ({ plane: { title, points: two(P, k2), axes } }),
    white(rows2, k2) {
      Z = rows2; k = k2;
      const some = someRows(n, 400);
      few = new Float64Array(some.length * k);
      some.forEach((r, i) => few.set(Z.subarray(r * k, r * k + k), i * k));
      if (k === 2) {
        const at = Float32Array.from({ length: 91 }, (_, i) => 2 * i), many = someRows(n, 2000), Q = new Float64Array(many.length * 2);
        many.forEach((r, i) => Q.set(Z.subarray(r * 2, r * 2 + 2), i * 2));
        curve = { x: at, lines: [{ label: 'distance', y: Float32Array.from(at, (a) => away(f, Q, many.length, 2, [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]) ** 2), tone: 'main' }] };
      }
    },
    /** Everything that follows from W: lines over the white rows, the signals, their tails, the angle on the curve, the mixing. */
    state(W, H, whole = false) {
      const V = Float64Array.from(W);
      for (let c = 0; c < k; c++) { const r = V.subarray(c * k, c * k + k), s = norm(r) || 1; for (let j = 0; j < k; j++) r[j] /= s; }
      const Y = new Float64Array(n * k), back = inverse(V, k) ?? flip(V, k, k), tall = Math.min(d, 20), wide = Math.min(k, 8), M = new Float64Array(tall * wide);
      for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) { let s = 0; for (let j = 0; j < k; j++) s += V[c * k + j] * Z[i * k + j]; Y[i * k + c] = s; }
      for (let r = 0; r < tall; r++) for (let c = 0; c < wide; c++) { let s = 0; for (let b = 0; b < k; b++) s += back[b * k + c] * H.colour[b * d + r]; M[r * wide + c] = s; }
      const lines = Array.from({ length: Math.min(k, 4) }, (_, c) => ({ label: `signal ${c + 1}`, y: line(Y, k, c), tone: TONES[c] })), match = truth && k === 2 ? pair(Y, n, truth) : null;
      if (match) for (const { who, sign, c } of match.list) lines.push({ label: `true signal ${who + 1}`, y: Float32Array.from({ length: long }, (_, i) => sign * truth[i * 2 + who]), tone: TONES[c + 4], dash: true });
      const t = tails(Y, n, k), views = {
        plane: { ...(whole ? { title: 'The rows, white', points: two(Z, k), axes: { x: 'white column 1', y: k > 1 ? 'white column 2' : 'all on one line' } } : {}), lines: k > 1 ? Array.from({ length: Math.min(k, 4) }, (_, c) => ({ points: [[-2.4 * V[c * k], -2.4 * V[c * k + 1]], [2.4 * V[c * k], 2.4 * V[c * k + 1]]], tone: TONES[c], label: `signal ${c + 1}` })) : [] },
        series: { lines }, bars: { items: Array.from({ length: Math.min(k, 16) }, (_, c) => ({ label: `signal ${c + 1}`, value: t[c], tone: TONES[c % 8] })) },
        matrix: { cols: wide, values: M, colNames: Array.from({ length: wide }, (_, c) => `signal ${c + 1}`), numbers: tall * wide <= 24 },
      };
      if (curve) { let a = (180 / Math.PI) * Math.atan2(V[1], V[0]); while (a < 0) a += 180; views['series:contrast'] = { ...(whole ? curve : {}), at: Math.min(180, a) }; }
      else if (whole) views['series:contrast'] = null;
      return { views, tails: t, match: match?.value ?? null };
    },
    /** dw₁/dt of the natural gradient while the other signals stand still. */
    flow(W, kinds) {
      if (k !== 2) return {};
      const q = few.length / 2, v = new Float64Array(q), c = W[2], e = W[3];
      for (let i = 0; i < q; i++) v[i] = c * few[i * 2] + e * few[i * 2 + 1];
      const slope = (a, b) => { let one = 0, two2 = 0; for (let i = 0; i < q; i++) { const u = a * few[i * 2] + b * few[i * 2 + 1], g = u + kinds[0] * Math.tanh(u); one += (g * u) / q; two2 += (g * v[i]) / q; } return [(1 - one) * a - two2 * c, (1 - one) * b - two2 * e]; };
      const inside = (u) => Math.min(1.6, Math.max(-1.6, u));
      path.push([inside(W[0]), inside(W[1])]);
      return { flow: { arrows: flowOf(slope, { x: [-1.6, 1.6], y: [-1.6, 1.6] }, 15, 15), at: path[path.length - 1], paths: [{ points: path.slice(), tone: 'main', label: 'the steps' }] } };
    },
    sheet(state) {
      const s = Math.min(state.k, 11), out = new Uint8Array((s + 1) * d).fill(128);
      out.set(grey(state.mean), 0);
      for (let c = 0; c < s; c++) { let top = 1e-12; for (let j = 0; j < d; j++) top = Math.max(top, Math.abs(state.mixing[c * d + j])); for (let j = 0; j < d; j++) out[(c + 1) * d + j] = Math.round(127.5 + (127 * state.mixing[c * d + j]) / top); }
      return { title: 'The mean picture, then what each signal adds', w: pw, h: ph, count: s + 1, values: out, captions: ['mean', ...Array.from({ length: s }, (_, c) => `signal ${c + 1}`)] };
    },
  };
  function grey(row) { return Uint8Array.from(row, (v) => Math.min(255, Math.max(0, Math.round((255 * v) / (data?.most ?? 255))))); }
}
const level = (H, n, k) => { const { mean, scale } = spread(H, n, k); return apply(H, n, k, { mean, scale }); };
// which found signal is which true one: the pairing with the greatest correlations
function pair(Y, n, truth) {
  const r = (c, who) => { let s = 0; for (let i = 0; i < n; i++) s += (Y[i * 2 + c] * truth[i * 2 + who]) / n; return s; }, a = [r(0, 0), r(1, 1)], b = [r(0, 1), r(1, 0)], straight = Math.abs(a[0]) + Math.abs(a[1]) >= Math.abs(b[0]) + Math.abs(b[1]);
  const list = straight ? [{ c: 0, who: 0, sign: Math.sign(a[0]) || 1 }, { c: 1, who: 1, sign: Math.sign(a[1]) || 1 }] : [{ c: 0, who: 1, sign: Math.sign(b[0]) || 1 }, { c: 1, who: 0, sign: Math.sign(b[1]) || 1 }];
  return { list, value: Math.min(...(straight ? a : b).map(Math.abs)) };
}

/* ── The training ── */
function* train(given) {
  const input = { ...given, show: given.look ? onShow(given) : given.show }, { X, n, d, columns, params, way, rng, look } = input, S = spread(X, n, d);
  if (!params.scale) S.scale.fill(1);
  const paint = look ? painter(input, S, way) : null, B = apply(X, n, d, S), ROUNDS = way === 'natural' ? params.climbs : params.rounds;
  const C = gram(B, n, d).map((v) => v / n);
  let total = 0, far = 0;
  for (let j = 0; j < d; j++) { total += C[j * d + j]; far += (S.mean[j] / S.scale[j]) ** 2; }
  if (!(total > 1e-28 * far)) total = 0;
  const H = whitener(C, d, params.k, total), { k } = H, of = 4 + ROUNDS * (way === 'single' ? k : 1) + 1, chance = rng.fork('start');
  let W = startOf(way, k, chance), step = 0;
  W = straighten(W, k, k, false);
  const none = { away: 0 };
  let over = yield look
    ? { phase: 'start', step, of, eq: 'mix', put: { k, A: `${k} × ${d}` }, values: none, say: total ? `${n} rows of ${d} columns. Each column is taken for a mix of ${k} ${k === 1 ? 'signal' : 'signals'}${d > k ? ' and what is left over' : ''}.` : 'All rows are equal, so there is no signal to find.', views: paint.first() }
    : { phase: 'start', step, of, values: none };
  if (over) return finish(W, H, S, d);
  if (!total) {                                           // equal rows: whatever a round said about them would be wrong
    yield look ? { phase: 'order', step: of, of, eq: 'mix', put: { k }, values: none, say: 'Every row is the same, so each signal has the value 0 in all of them.' } : { phase: 'order', step: of, of, values: none };
    return finish(W, H, S, d);
  }

  /* white: no column says anything about another one, and all have width 1 */
  const Z = matMul(B, flip(H.white, k, d), n, d, k);
  if (look) {
    const a = show2(input), share = total ? H.values.slice(0, k).reduce((s, v) => s + Math.max(0, v), 0) / total : 1, P = matMul(B, flip(H.turn.slice(0, k * d), k, d), n, d, k);
    over = yield { phase: 'white', step: ++step, of, eq: 'white', put: { n }, values: none, say: `The middle of the rows is taken away${params.scale ? ', and every column gets the width 1' : ''}. Now the covariance of ${short(columns[a[0]])} and ${short(columns[a[1]])} is ${say(C[a[0] * d + a[1]])}.`, views: paint.points(shown(B, n, d, a), 2, params.scale ? 'The rows, centred and on one scale' : 'The rows, centred', { x: `${short(columns[a[0]])}, centred`, y: d > 1 ? `${short(columns[a[1]])}, centred` : 'all on one line' }) };
    if (!over) over = yield { phase: 'white', step: ++step, of, eq: 'white', put: { '\\Lambda': `diag(${Array.from(H.values.subarray(0, Math.min(k, 3)), (v) => say(Math.max(0, v))).join('; ')}${k > 3 ? '; …' : ''})` }, values: none, say: `The rows are turned to their principal directions${k < d ? `, and ${k} of ${d} are kept with ${percent(share)} of the variance` : ''}. Now every covariance is 0.`, views: paint.points(P, k, 'The rows, turned', { x: 'principal direction 1', y: k > 1 ? 'principal direction 2' : 'all on one line' }) };
    paint.white(Z, k);
    if (!over) { const { views } = paint.state(W, H, true); over = yield { phase: 'white', step: ++step, of, eq: 'white', put: { n, '\\Lambda': `diag(${Array.from(H.values.subarray(0, Math.min(k, 3)), (v) => say(Math.max(0, v))).join('; ')}${k > 3 ? '; …' : ''})` }, values: none, say: k > 1 ? 'Each direction is divided by its deviation. Now the cloud is as wide on every side, and only a turn is missing.' : 'The only direction is divided by its deviation. There is nothing to turn.', views: { ...views, ...(way === 'natural' ? paint.flow(W, new Float64Array(k).fill(-1)) : {}) } }; }
  } else over = yield { phase: 'white', step: step += 3, of, values: none };
  if (over) return finish(W, H, S, d);

  const done = yield* (way === 'natural' ? climb : way === 'single' ? single : together)({ Z, n, k, W, H, params, look, paint, step, of });
  const state = finish(done.W, H, S, d);
  if (done.over) return state;
  const { mean } = gapOf(state.turn, Z, n, k), values = { ...done.values, away: mean };
  if (look) {
    const { views, tails: t } = paint.state(state.turn, H), Y = matMul(Z, flip(state.turn, k, k), n, k, k);
    yield { phase: 'order', step: Math.min(of, done.step + 1), of, eq: 'share', put: { c: 1, q_c: percent(state.share[0]) }, values, say: `Order and sign are free. Here signal 1 is the one that adds most to the table, ${percent(state.share[0])} of the variance. Its tails measure ${say(t[0])}, a bell curve has 0.`, views: { ...views, plane: { title: 'The map of the rows', points: shownAll(paint, Y, k), lines: null, axes: { x: 'signal 1', y: k > 1 ? 'signal 2' : 'all on one line' } }, ...(paint.pictures ? { pictures: paint.sheet(state) } : {}) } };
  } else yield { phase: 'order', step: Math.min(of, done.step + 1), of, values };
  return state;
}
const show2 = ({ show, d }) => [Math.min(show[0], d - 1), Math.min(show[1], d - 1)];
const shown = (B, n, d, [a, b]) => { const P = new Float64Array(n * 2); for (let i = 0; i < n; i++) { P[i * 2] = B[i * d + a]; P[i * 2 + 1] = d > 1 ? B[i * d + b] : 0; } return P; };
const shownAll = (paint, Y, k) => paint.points(Y, k, '-', {}).plane.points;
/** How far the signals are from a bell curve: for each |mean of ln cosh − that of a bell curve|, and the mean of these. */
function gapOf(W, Z, n, k) { const each = Float64Array.from({ length: k }, (_, c) => { const w = Float64Array.from(W.subarray(c * k, c * k + k)), s = norm(w) || 1; return Math.abs(away(CONTRASTS.logcosh, Z, n, k, w.map((v) => v / s))); }); return { each, mean: each.reduce((a, v) => a + v / k, 0) }; }

/* FastICA for all signals together: a Newton step for each, then all straight at once. */
function* together({ Z, n, k, W, H, params, look, paint, step, of }) {
  const f = CONTRASTS[params.contrast], heavy = n * k * k > 2e6, keep = look ? thin(params.rounds, 90) : null;
  let values = { away: 0, moved: 1 }, over = false;
  for (let round = 1; round <= params.rounds && !over; round++) {
    const M = new Float64Array(k * k), slope = new Float64Array(k);
    addStep(f, Z, n, k, W, 0, k, M, slope);
    for (let c = 0; c < k; c++) for (let j = 0; j < k; j++) M[c * k + j] = (M[c * k + j] - slope[c] * W[c * k + j]) / n;
    const next = straightAll(M, k), moved = movedBy(next, W, k);
    W = next; step++;
    const last = moved < 1e-13 || round === params.rounds;
    if (!look && !heavy && !last && round % 20) continue;
    if (look && !keep(round) && !last) continue;
    values = { away: gapOf(W, Z, n, k).mean, moved };
    if (!look) { over = yield { phase: 'turn', step, of, values }; if (last) break; continue; }
    const now = paint.state(W, H);
    if (now.match !== null) values.match = now.match;
    over = yield { phase: 'turn', step, of, eq: 'fast', put: { t: round - 1, c: 1, "\\mathbb{E}[g'(w_c^\\top z)]": say(slope[0] / n) }, values, say: `Round ${round}: ${last && moved < 1e-13 ? 'the directions stand still' : `the directions moved by ${say(moved)}`}. ${now.match !== null ? `The signals agree with the true ones to ${say(now.match)}.` : `They are ${say(values.away)} away from a bell curve.`}`, views: now.views };
    if (last) break;
  }
  return { W, step, over, values };
}
// 1 − |cos| between the old and the new direction, the greatest of all; written so that small turns are not lost to rounding
const movedBy = (a, b, k) => { let most = 0; for (let c = 0; c < a.length / k; c++) { let plus = 0, minus = 0; for (let j = 0; j < k; j++) { plus += (a[c * k + j] - b[c * k + j]) ** 2; minus += (a[c * k + j] + b[c * k + j]) ** 2; } most = Math.max(most, Math.min(plus, minus) / 2); } return most; };

/* FastICA one signal after the other: each stays at right angles to those already found. */
function* single({ Z, n, k, W: start, H, params, look, paint, step, of }) {
  const f = CONTRASTS[params.contrast], W = Float64Array.from(start), heavy = n * k > 2e6, keep = look ? thin(params.rounds, Math.max(5, Math.floor(200 / k))) : null;
  let values = { away: 0, moved: 1 }, over = false;
  for (let c = 0; c < k && !over; c++) {
    const begin = step, w = W.subarray(c * k, c * k + k);
    straighten(W, c + 1, k, false);
    for (let round = 1; round <= params.rounds && !over; round++) {
      const M = new Float64Array((c + 1) * k), slope = new Float64Array(c + 1), old = Float64Array.from(w);
      addStep(f, Z, n, k, W, c, c + 1, M, slope);
      for (let j = 0; j < k; j++) w[j] = (M[c * k + j] - slope[c] * old[j]) / n;
      if (!(norm(w) > 1e-12)) w.set(old);
      straighten(W, c + 1, k, false);
      const moved = movedBy(w, old, k) * (k > 1 ? 1 : 0), last = moved < 1e-13 || round === params.rounds;
      step = begin + round;
      if (!look && !heavy && !last && round % 20) continue;
      if (look && !keep(round) && !last) continue;
      values = { away: gapOf(W, Z, n, k).mean, moved };
      if (!look) { over = yield { phase: 'turn', step, of, values }; if (last) break; continue; }
      if (c + 1 < k) straighten(W, k, k, false);           // only for the picture: the others stand at right angles and wait
      const now = paint.state(W, H);
      if (now.match !== null) values.match = now.match;
      over = yield { phase: 'turn', step, of, eq: 'single', put: { c: c + 1 }, values, say: `Signal ${c + 1}, round ${round}: ${c && c === k - 1 ? 'only one direction is left at right angles to the others' : last && moved < 1e-13 ? 'it stands still' : `it moved by ${say(moved)}`}. ${now.match !== null ? `The signals agree with the true ones to ${say(now.match)}.` : `Its tails are ${say(now.tails[c])}, a bell curve has 0.`}`, views: now.views };
      if (last) break;
    }
  }
  return { W: straighten(W, k, k, false), step, over, values };
}

/* Uphill on the likelihood with the natural gradient: W ← W + η·(I − E[φ(u)uᵀ])·W. */
function* climb({ Z, n, k, W: start, H, params, look, paint, step, of }) {
  let W = Float64Array.from(start), over = false, values = { away: 0 }, work = 0, before = null;
  const kinds = new Float64Array(k), keep = look ? thin(params.climbs, 130) : null;
  // the cheapest weights so far: with steps that are too long a run leaves a good place again. They are only weighed where the slope rises afterwards
  let best = { loss: Infinity, W };
  const weigh = (V, sorts) => { const loss = surprise(Z, n, k, V, sorts); if (loss < best.loss) best = { loss, W: V }; return loss; };
  const slopeAt = (V) => { const T = new Float64Array(k * k), U = new Float64Array(k * k), flat = new Float64Array(k); addClimb(Z, n, k, V, T, U, flat); return climbOf(T, U, flat, n, k, kinds); };
  for (let round = 1; round <= params.climbs && !over; round++) {
    const old = W, D = slopeAt(W);
    let slope = norm(D);
    if (before && slope > before.slope) weigh(before.W, before.kinds);
    before = { W, slope, kinds: Float64Array.from(kinds) };
    W = matMul(D, W, k, k, k);
    for (let i = 0; i < k * k; i++) W[i] = old[i] + params.rate * W[i];
    step++; work += n * k * (4 * k + 20);
    const lost = !W.every(Number.isFinite) || norm(W) > 1e6 || !(logDet(W, k) > -30 * k), last = lost || slope < 1e-11 || round === params.climbs;
    if (lost) W = old;
    // once only the last digits move there is nothing new to see: then every 25th round is enough
    if (look ? (!keep(round) || (slope < 1e-6 && round % 25)) && !last : work < 3e7 && !last) continue;
    work = 0;
    let loss = surprise(Z, n, k, W, kinds), back = lost;
    if (last) {                                           // what comes back is the best, and this frame shows it
      weigh(W, kinds);
      if (lost || loss > best.loss + 1e-9) { back = true; W = best.W; slope = norm(slopeAt(W)); loss = surprise(Z, n, k, W, kinds); }
    }
    values = { loss, slope, away: gapOf(W, Z, n, k).mean };
    if (!look) { over = yield { phase: 'climb', step, of, values }; if (last) break; continue; }
    const now = paint.state(W, H);
    if (now.match !== null) values.match = now.match;
    const sort = k === 2 ? (kinds[0] === kinds[1] ? `Both signals count as ${kinds[0] > 0 ? 'long-tailed' : 'flat'}.` : `Signal ${kinds[0] > 0 ? 1 : 2} counts as long-tailed, the other as flat.`) : `${Array.from(kinds).filter((v) => v > 0).length} of ${k} count as long-tailed.`;
    over = yield {
      phase: 'climb', step, of, eq: 'natural', put: { eta: params.rate, t: round - 1 }, values,
      say: back ? `The steps are too long: ${lost ? 'the weights run away' : 'the run jumps to and fro'}. The best weights so far are kept, one row costs ${say(loss, 4)} nats with them. Take a smaller rate.` : `Round ${round}: one row costs ${say(loss, 4)} nats, the slope is ${say(slope)}. ${now.match !== null ? `The signals agree with the true ones to ${say(now.match)}.` : sort}${last && slope > 1e-3 ? ' It is not at rest yet.' : ''}`,
      views: { ...now.views, ...paint.flow(W, kinds) },
    };
    if (last) break;
  }
  return { W, step, over, values };
}

/* ── Rows that come in pieces. Pass 1 adds up the covariance. Then each pass is one round of FastICA with all rows, or many small steps uphill ── */
const stream = {
  passes: ({ params, way }) => (way === 'natural' ? [2, 60, 20] : way === 'single' ? [1 + 2 * params.k, 100, Math.min(100, 1 + 10 * params.k)] : [3, 60, 15]),
  exact: false, mix: true,
  begin({ d, params, way, rng, stats, passes, rows }) {
    // few rows: smaller batches, so that there are enough steps uphill. The rate begins to fall after a fifth of them
    const batch = Math.min(256, Math.max(32, Math.round((rows || 16384) / 64))), calm = Math.max(50, ((rows || 16384) / batch) * (passes - 1) / 5);
    const S = { mean: Float64Array.from(stats.mean), scale: params.scale ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) }, size = Math.min(params.k, d);
    const start = startOf(way, size, rng);
    return { way, params, d, batch, calm, mean: S.mean, scale: S.scale, sums: momentsOf(d, S), start, n: 0, k: 0, c: 0, turns: 0, steps: 0, moved: 1, still: false };
  },
  first: ({ params }, { rows, look }) => ({ phase: 'start', values: { rows: 0 }, ...(look ? { eq: 'mix', say: `${rows} rows. The first pass adds up the covariance, the others look for ${params.k} signals.` } : {}) }),
  piece(state, { X, n }, { pass, passes, last, look, part, of }) {
    const { d, params, way } = state, end = last || part === of - 1, out = { phase: pass ? (way === 'natural' ? 'climb' : 'turn') : 'white', values: {} };
    if (!pass) {
      state.sums.add(X, n); state.n += n;
      out.values = { rows: state.n };
      if (look) Object.assign(out, { eq: 'white', put: { n: state.n }, say: `${state.n} rows are added up to the covariance of the columns.` });
      return out;
    }
    if (!state.H) prepare(state);
    const { H, k } = state, Z = matMul(apply(X.subarray(0, n * d), n, d, state), flip(H.white, k, d), n, d, k);
    if (way === 'natural') {
      const kinds = state.kinds;
      for (let from = 0; from < n; from += state.batch) {
        const rows = Math.min(state.batch, n - from), part2 = Z.subarray(from * k, (from + rows) * k), T = new Float64Array(k * k), U = new Float64Array(k * k), flat = new Float64Array(k);
        if (rows < state.batch / 2 && from) break;
        addClimb(part2, rows, k, state.W, T, U, flat);
        // which side of the bell curve: a slow mean over the batches, so that it does not jump
        const keepKinds = Float64Array.from(kinds), D = climbOf(T, U, flat, rows, k, kinds);
        for (let c = 0; c < k; c++) { const v = (flat[c] / rows) * (U[c * k + c] / rows) - T[c * k + c] / rows; state.side[c] += 0.05 * (v - state.side[c]); const kind = state.side[c] >= 0 ? 1 : -1; if (kind !== kinds[c]) for (let b = 0; b < k; b++) D[c * k + b] -= ((kind - kinds[c]) * T[c * k + b]) / rows; kinds[c] = kind; if (!keepKinds[c]) state.side[c] = v; }
        const rate = params.rate / (1 + state.steps / state.calm), next = matMul(D, state.W, k, k, k);
        for (let i = 0; i < k * k; i++) next[i] = state.W[i] + rate * next[i];
        if (next.every(Number.isFinite) && norm(next) < 1e6) state.W = next;
        state.steps++;
      }
      if (n) out.values = { loss: surprise(Z, n, k, state.W, kinds) };
    } else if (!state.still) {
      addStep(CONTRASTS[params.contrast], Z, n, k, state.W, way === 'single' ? state.c : 0, way === 'single' ? state.c + 1 : k, state.M, state.slope);
      state.m += n;
      if (end) finishRound(state, passes - 1 - pass);
      out.values = { moved: state.moved };
    } else out.values = { moved: state.moved };
    if (look) {
      const m = Math.min(n, 600), Y = matMul(Z.subarray(0, m * k), flip(state.W, k, k), m, k, k), x = Float32Array.from({ length: m }, (_, i) => Y[i * k]), y = Float32Array.from({ length: m }, (_, i) => (k > 1 ? Y[i * k + 1] : 0)), t = n ? tails(matMul(Z, flip(state.W, k, k), n, k, k), n, k) : new Float64Array(k);
      Object.assign(out, {
        eq: way === 'natural' ? 'natural' : way === 'single' ? 'single' : 'fast', put: way === 'natural' ? { eta: say(params.rate / (1 + state.steps / state.calm)) } : way === 'single' ? { c: state.c + 1 } : { t: state.turns },
        say: way === 'natural' ? `${state.steps} small steps uphill, the rate falls a little with each. ${n ? `One row of this piece costs ${say(out.values.loss, 4)} nats.` : ''}`.trim() : state.still ? `The directions stand still since pass ${state.turns + 1}. Nothing changes any more.` : `Pass ${pass + 1}: all rows vote for one step. ${state.turns ? `The last step moved the directions by ${say(state.moved)}.` : 'It is the first one.'}`,
        views: { 'plane:map': { title: `The map of ${m} rows of this piece`, points: { x, y }, axes: { x: 'signal 1', y: k > 1 ? 'signal 2' : 'all on one line' } }, bars: { title: 'Tails of each signal, 0 is a bell curve', items: Array.from({ length: Math.min(k, 16) }, (_, c) => ({ label: `signal ${c + 1}`, value: t[c], tone: TONES[c % 8] })) } },
      });
    }
    return out;
  },
  end(state) { if (!state.H) prepare(state); return finish(state.W, state.H, state, state.d); },
  keep: ({ sums, ...rest }) => ({ ...rest, sums: sums?.keep() ?? null }),
  back: ({ sums, ...rest }) => ({ ...rest, sums: sums ? momentsOf(rest.d, rest, sums) : null }),
};
// after the first pass: the covariance is known, and with it what makes the rows white
function prepare(state) {
  const { mean, scale, C, total } = state.sums.table(state.params.scale), H = whitener(C, state.d, state.params.k, total), { k } = H, size = Math.min(state.params.k, state.d), W = new Float64Array(k * k);
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) W[a * k + b] = state.start[a * size + b];
  Object.assign(state, { sums: null, mean, scale, H, k, W: straighten(W, k, k, false), M: new Float64Array(k * k), slope: new Float64Array(k), m: 0, kinds: new Float64Array(k), side: new Float64Array(k) });
}
// the end of a pass: one Newton step from what all rows added up
function finishRound(state, left) {
  const { k, W, M, slope, way, c } = state, m = state.m || 1, old = Float64Array.from(W);
  for (let a = way === 'single' ? c : 0; a < (way === 'single' ? c + 1 : k); a++) for (let j = 0; j < k; j++) W[a * k + j] = (M[a * k + j] - slope[a] * old[a * k + j]) / m;
  state.W = way === 'single' ? straighten(W, k, k, false) : straightAll(W, k);
  state.moved = way === 'single' ? movedBy(state.W.subarray(c * k, c * k + k), old.subarray(c * k, c * k + k), k) : movedBy(state.W, old, k);
  state.turns++;
  M.fill(0); slope.fill(0); state.m = 0;
  if (way === 'single') { if (state.moved < 1e-12 || left <= 2 * (k - 1 - c) - 1) { if (c + 1 < k) state.c++; else if (state.moved < 1e-12) state.still = true; } } else if (state.moved < 1e-13) state.still = true;
}

export default {
  slug: 'independent-components',
  task: 'reduction',
  needs: { y: 'none', rows: [2, 200000], features: [2, 500] },
  params: [
    { id: 'k', label: 'Signals looked for', sign: 'k', kind: 'whole', min: 1, max: 20, step: 1, def: 2, say: 'How many independent signals the columns are a mix of. Never more than there are columns.' },
    { id: 'contrast', label: 'Contrast', sign: 'G', kind: 'choice', choices: [['logcosh', 'ln cosh, for most signals'], ['bump', 'Bell-shaped, for rows with strays'], ['fourth', 'Fourth power, quick but easily misled']], def: 'logcosh', ways: ['parallel', 'single'], say: 'How the distance from a bell curve is measured.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 500, step: 1, def: 200, ways: ['parallel', 'single'], say: 'The turning ends here even if the directions still move.' },
    { id: 'climbs', label: 'Steps uphill', sign: 'T', kind: 'whole', min: 5, max: 2000, step: 5, def: 300, ways: ['natural'], say: 'How many steps are taken, each with all rows.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.005, max: 1, step: 0.005, def: 0.2, log: true, ways: ['natural'], say: 'How far each step goes uphill.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Counts only when fewer signals than columns are looked for.' },
  ],
  ways: [
    { id: 'parallel', label: 'FastICA, all together', say: 'All directions take a Newton step, then they are set at right angles.' },
    { id: 'single', label: 'FastICA, one by one', say: 'One signal is found after the other, each at right angles to the last.' },
    { id: 'natural', label: 'Uphill on the likelihood', say: 'Small steps towards weights that make the rows more likely (infomax).' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const k = Math.min(params.k, d), base = 30 * n * d + 1.5 * n * d * d + 30 * d ** 3 + 4 * n * d * k + 1e5, one = n * k * (6 * k + 60);
    const work = way === 'natural' ? params.climbs * (one + 100 * k ** 3) : way === 'single' ? k * Math.min(params.rounds, 60) * n * (6 * k + 60) * 2 : Math.min(params.rounds, 60) * (one * 2 + 300 * k ** 3);
    return { ops: base + work + (look ? 130 * (n * k * (8 * k + 60) + 225 * 400 * 40) + 91 * 2000 * 40 : 0), bytes: 8 * (2 * n * d + 2 * n * k + 8 * d * d) + 2e6 + (look ? 2e7 + 8 * n * (k + 4) + 8 * n * d : 0) };
  },
  grads({ X, n, d, params, way, rng }) {
    const S = spread(X, n, d), B = apply(X, n, d, S), H = whitener(gram(B, n, d).map((v) => v / n), d, d, d), { k } = H, Z = matMul(B, flip(H.white, k, d), n, d, k), f = CONTRASTS[params.contrast];
    if (way !== 'natural') return [{ name: 'mean contrast, by one direction', start: Float64Array.from({ length: k }, () => rng.normal() / 2), f: (w, grad) => { const slope = new Float64Array(1); grad.fill(0); addStep(f, Z, n, k, w, 0, 1, grad, slope); for (let j = 0; j < k; j++) grad[j] /= n; return away(f, Z, n, k, w) + f.bell; } }];
    const kinds = Float64Array.from({ length: k }, (_, c) => (c % 2 ? 1 : -1)), start = Float64Array.from({ length: k * k }, (_, i) => (i % (k + 1) ? 0.3 * rng.normal() : 1.2));
    return [{ name: 'minus log likelihood, by the unmixing matrix', start, f: (W, grad) => {
      // ∇L = E[φ(u)zᵀ] − W⁻ᵀ
      const back = inverse(W, k);
      for (let c = 0; c < k; c++) for (let j = 0; j < k; j++) { let s = 0; for (let i = 0; i < n; i++) { const u = dot(W.subarray(c * k, c * k + k), Z.subarray(i * k, i * k + k)); s += (u + kinds[c] * Math.tanh(u)) * Z[i * k + j]; } grad[c * k + j] = s / n - back[j * k + c]; }
      return surprise(Z, n, k, W, kinds);
    } }];
  },
  train,
  stream,
  predict: (state, X, n) => signals({ ...state, k: 1 }, X, n),
  space: signals,
  score(state, { X, n }) {
    if (!n) return {};
    const { k, d, mean, scale, mixing } = state, Y = signals(state, X, n);
    let lost = 0, all = 0, far = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) { let s = X[i * d + j] - mean[j]; all += (s / scale[j]) ** 2 / n; for (let c = 0; c < k; c++) s -= Y[i * k + c] * mixing[c * d + j]; lost += (s / scale[j]) ** 2 / n; }
    for (let c = 0; c < k; c++) { let s = 0; for (let i = 0; i < n; i++) s += lnCosh(Y[i * k + c]) / n; far += Math.abs(s - CONTRASTS.logcosh.bell) / k; }
    return { away: far, kept: all > 0 ? 1 - lost / all : 1, rebuild: lost };
  },
  scoreNames: { away: { label: 'Distance from a bell curve', better: 'up', form: 'number' } },
  save: ({ unmixing, mixing, mean, scale, share, k, d }) => ({ unmixing: rowsOf(unmixing, k, d), mixing: rowsOf(mixing, k, d), share: Array.from(share), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ unmixing, mixing, share, mean, scale }) => ({ unmixing: Float64Array.from(unmixing.flat()), mixing: Float64Array.from(mixing.flat()), share: Float64Array.from(share), k: unmixing.length, d: mean.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
function rowsOf(M, rows, cols) { return Array.from({ length: rows }, (_, r) => Array.from(M.subarray(r * cols, r * cols + cols))); }
