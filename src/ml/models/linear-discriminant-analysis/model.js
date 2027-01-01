// Discriminant analysis: every class is a cloud with a middle and a spread, and a row belongs to the cloud it fits best.
// One table of spreads for all classes gives straight borders, a table for each class gives curved ones. Fisher's way asks instead for the
// direction along which the classes stand furthest apart, and comes to the same straight borders.
import { axpy, backward, cholesky, dot, eigSym, forward, matVec, tMatVec } from '../../core/linalg.js';
import { spread } from '../../core/data.js';
import { fitTo, flowOf, say, someRows, thin } from '../../core/fit.js';

const NEVER = -1e300;                                     // the score of a class without a single row
const tone = (c) => 'abcdefgh'[c % 8];
const most = (list) => list.reduce((a, b) => Math.max(a, b), 0);

/* ── The answer: a score for each class ── */
function scoresOf(state, X, n) {
  const { k, d, mean, scale } = state, out = new Float64Array(n * k), z = new Float64Array(d), a = new Float64Array(d);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) z[j] = (X[i * d + j] - mean[j]) / scale[j];
    for (let c = 0; c < k; c++) {
      let s = state.b[c];
      if (s === NEVER) { out[i * k + c] = s; continue; }
      if (state.tri) {                                    // −½·(distance to the middle, measured in the spread of the class)²
        const L = state.tri[c], at = c * d;
        for (let j = 0, p = 0; j < d; j++) {
          let v = z[j] - state.means[at + j];
          for (let l = 0; l < j; l++, p++) v -= L[p] * a[l];
          a[j] = v / L[p++];
          s -= 0.5 * a[j] * a[j];
        }
      } else for (let j = 0, p = c * d; j < d; j++, p++) s += state.W[p] * z[j];
      out[i * k + c] = s;
    }
  }
  return out;
}
function predict(state, X, n) {
  const S = scoresOf(state, X, n), { k } = state, out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let best = 0; for (let c = 1; c < k; c++) if (S[i * k + c] > S[i * k + best]) best = c; out[i] = best; }
  return out;
}
function proba(state, X, n) {
  const P = scoresOf(state, X, n), { k } = state;
  for (let i = 0; i < n; i++) soften(P.subarray(i * k, i * k + k));
  return P;
}
// scores to shares: exp, divided by the sum
function soften(s) {
  let top = -Infinity, sum = 0;
  for (const v of s) if (v > top) top = v;
  for (let c = 0; c < s.length; c++) { s[c] = Math.exp(s[c] - top); sum += s[c]; }
  for (let c = 0; c < s.length; c++) s[c] /= sum;
  return s;
}

/* ── Tables of spreads ── */
/** L with L·Lᵀ = S. Where columns say the same, a little is added to the diagonal first. unit: the usual variance of a column. */
function triangle(S, d, unit) {
  const good = (L, A) => { if (!L) return false; for (let j = 0; j < d; j++) if (!(L[j * d + j] ** 2 > 1e-10 * A[j * d + j])) return false; return true; };
  let L = cholesky(S, d);
  if (good(L, S)) return { L, added: 0 };
  for (let add = 1e-6; ; add *= 10) {
    const A = Float64Array.from(S);
    for (let j = 0; j < d; j++) A[j * d + j] += add * unit;
    L = cholesky(A, d);
    if (good(L, A) || add > 1e3) return { L, added: add };
  }
}
const logDetOf = (L, d) => { let s = 0; for (let j = 0; j < d; j++) s += 2 * Math.log(L[j * d + j]); return s; };
/** (1 − s)·S + s·(mean of its diagonal)·I, in place. */
function towardsRound(S, d, s) {
  let middle = 0;
  for (let j = 0; j < d; j++) middle += S[j * d + j] / d;
  for (let p = 0; p < S.length; p++) S[p] *= 1 - s;
  for (let j = 0; j < d; j++) S[j * d + j] += s * middle;
  return s;
}
/** The shrinkage of Ledoit and Wolf for one class, on columns with spread 1, in place. four: Σ |row|⁴ of these scaled rows, m their number. */
function ledoitWolf(S, d, four, m) {
  const sd = Float64Array.from({ length: d }, (_, j) => (S[j * d + j] > 1e-24 ? Math.sqrt(S[j * d + j]) : 1));
  let trace = 0, sum = 0;
  for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) { const v = (S[a * d + b] /= sd[a] * sd[b]); sum += v * v; if (a === b) trace += v; }
  const middle = trace / d, far = (sum - 2 * middle * trace + d * middle * middle) / d, shake = Math.min(far, (four / m - sum) / (d * m));
  const s = shake > 0 && far > 0 ? shake / far : 0;
  for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) S[a * d + b] = ((1 - s) * S[a * d + b] + (a === b ? s * middle : 0)) * sd[a] * sd[b];
  return s;
}

/* ── Fisher ── */
/** The middles of the classes where every class is a round cloud of spread 1, times the root of its share: S_B is BᵀB there. */
function rounded(means, share, L, k, d) {
  const B = new Float64Array(k * d);
  for (let c = 0; c < k; c++) { if (!(share[c] > 0)) continue; const row = B.subarray(c * d, c * d + d); forward(L, means.subarray(c * d, c * d + d), d, row); const f = Math.sqrt(share[c]); for (let j = 0; j < d; j++) row[j] *= f; }
  return B;
}
/** 1 − uᵀMu/(uᵀu·total), M = BᵀB: the share of the class differences that the direction u misses, and its gradient. */
function missed(B, total, u, grad, k, d) {
  const uu = dot(u, u), along = matVec(B, u, k, d), ratio = dot(along, along) / (total * uu);
  tMatVec(B, along, k, d, grad);
  for (let j = 0; j < d; j++) grad[j] = (-2 * (grad[j] / total - ratio * u[j])) / uu;
  return 1 - ratio;
}
/** The greatest r eigenvectors of BᵀB as rows, through the smaller one of BᵀB and BBᵀ. */
function eigen(B, k, d, r) {
  const wide = k < d, m = wide ? k : d, G = new Float64Array(m * m);
  for (let a = 0; a < m; a++) for (let b = 0; b <= a; b++) {
    let s = 0;
    if (wide) s = dot(B.subarray(a * d, a * d + d), B.subarray(b * d, b * d + d));
    else for (let c = 0; c < k; c++) s += B[c * d + a] * B[c * d + b];
    G[a * m + b] = G[b * m + a] = s;
  }
  const { values, vectors } = eigSym(G, m), U = [], list = [];
  for (let i = 0; i < Math.min(r, m) && values[i] > 1e-12 * values[0]; i++) {
    const v = vectors.subarray(i * m, i * m + m), u = wide ? tMatVec(B, v, k, d) : Float64Array.from(v), len = Math.sqrt(dot(u, u));
    for (let j = 0; j < d; j++) u[j] /= len;
    U.push(u); list.push(values[i]);
  }
  return { U, values: list };
}
/** From directions among round clouds to directions among the columns; the greatest weight is positive. */
function toColumns(U, L, d) {
  return U.map((u) => { const v = backward(L, u, d); let top = 0; for (const a of v) if (Math.abs(a) > Math.abs(top)) top = a; if (top < 0) for (let j = 0; j < d; j++) v[j] = -v[j]; return v; });
}
/** The rule that goes by the nearest middle along the directions V, each class with its share. */
function ruleAlong(V, means, share, k, d) {
  const W = new Float64Array(k * d), b = new Float64Array(k).fill(NEVER);
  for (let c = 0; c < k; c++) {
    if (!(share[c] > 0)) continue;
    b[c] = Math.log(share[c]);
    for (const v of V) { const p = dot(v, means.subarray(c * d, c * d + d)); b[c] -= 0.5 * p * p; axpy(p, v, W.subarray(c * d, c * d + d)); }
  }
  return { W, b };
}

/* ── The pictures ── */
function painter({ X, y, n, d, k, names, columns, target, show, mean, scale, order, begin, size }) {
  const rows = someRows(n, 1200), [i, j] = show, flat = i === j, c = Uint8Array.from(rows, (r) => Math.min(255, y[r]));
  const x = Float64Array.from(rows, (r) => X[r * d + i]), up = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + j]));
  const box = flat ? { ...fitTo({ x, y: up }), y0: -0.6, y1: k - 0.4 } : fitTo({ x, y: up }, { air: 0.1 }), few = Math.min(k, 24), side = Math.min(d, 12);
  const title = d > 2 ? 'Two of the columns, all others at their mean' : 'The rows and their classes';
  const real = (v, q) => v * scale[q] + mean[q];
  // the spread of each class in the two shown columns, as far as it has been read
  const own = Array.from({ length: few }, () => null);
  const ring = (means, a, h, b, c0) => {
    const s = (a + b) / 2, t = Math.hypot((a - b) / 2, h);
    return { x: real(means[c0 * d + i], i), y: flat ? c0 : real(means[c0 * d + j], j), rx: 2 * Math.sqrt(s + t), ry: flat ? 0.3 : 2 * Math.sqrt(Math.max(0, s - t)), angle: flat ? 0 : 0.5 * Math.atan2(2 * h, a - b), tone: tone(c0) };
  };
  const paint = {
    marks: (means) => Array.from({ length: few }, (_, q) => q).filter((q) => size[q] > 0).map((q) => ({ x: real(means[q * d + i], i), y: flat ? q : real(means[q * d + j], j), label: names[q], tone: tone(q) })),
    /** Reads the rows of class q up to place `to` for its ring. */
    see(q, to, means) {
      if (q >= few) return;
      let a = 0, h = 0, b = 0;
      const m = to - begin[q];
      for (let p = begin[q]; p < to; p++) { const r = order[p] * d, u = X[r + i] - real(means[q * d + i], i), v = X[r + j] - real(means[q * d + j], j); a += u * u; h += u * v; b += v * v; }
      own[q] = ring(means, a / m, h / m, b / m, q);
    },
    own: () => own.filter(Boolean),
    /** Rings of the tables the model goes by: of(q) gives the table of class q, scaled columns. */
    rings: (means, of) => Array.from({ length: few }, (_, q) => q).filter((q) => size[q] > 0).map((q) => { const S = of(q); return ring(means, S[i * d + i] * scale[i] ** 2, S[i * d + j] * scale[i] * scale[j], S[j * d + j] * scale[j] ** 2, q); }),
    plane: (more, whole) => ({ ...(whole ? { title, points: { x, y: up, c }, axes: { x: columns[i], y: flat ? target : columns[j] } } : {}), ...more }),
    /** Who wins where. The scores are parabolas of the two columns at most, so a few places give them everywhere. */
    field(state, w = 48, h = 36) {
      const X6 = new Float64Array(6 * d), places = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]], cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, rx = (box.x1 - box.x0) / 2, ry = (box.y1 - box.y0) / 2;
      places.forEach(([a, b], r) => { X6.set(mean, r * d); if (!flat) X6[r * d + j] = cy + b * ry; X6[r * d + i] = cx + a * rx; });
      const S = scoresOf(state, X6, 6), f = { w, h, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1, c: new Uint8Array(w * h), p: new Float32Array(w * h) };
      const forms = Array.from({ length: k }, (_, q) => { const s = (r) => S[r * k + q], o = s(0); return state.b[q] === NEVER ? null : [o, (s(1) - s(2)) / 2, (s(3) - s(4)) / 2, (s(1) + s(2)) / 2 - o, (s(3) + s(4)) / 2 - o, s(5) - s(1) - s(3) + o]; });
      const s = new Float64Array(k);
      for (let r = 0, p = 0; r < h; r++) for (let q = 0; q < w; q++, p++) {
        const a = ((q + 0.5) / w) * 2 - 1, b = ((r + 0.5) / h) * 2 - 1;
        let best = -1;
        for (let e = 0; e < k; e++) { const t = forms[e]; s[e] = t ? t[0] + t[1] * a + t[2] * b + t[3] * a * a + t[4] * b * b + t[5] * a * b : NEVER; if (t && (best < 0 || s[e] > s[best])) best = e; }
        soften(s); f.c[p] = best; f.p[p] = s[best];
      }
      return f;
    },
    /** A bell for each class along one direction: middle, spread and share of each. */
    bells(at, sd, share, name) {
      const list = Array.from({ length: Math.min(k, 8) }, (_, q) => q).filter((q) => size[q] > 0), low = Math.min(...list.map((q) => at(q) - 3.6 * sd(q))), high = Math.max(...list.map((q) => at(q) + 3.6 * sd(q))), m = 121;
      const g = Float64Array.from({ length: m }, (_, e) => low + (e / (m - 1)) * (high - low));
      return { title: 'The classes along one direction', x: g, axes: { x: name, y: 'share of the class × density' }, lines: list.map((q) => { const s = Math.max(1e-9, sd(q)); return { label: names[q], tone: tone(q), y: Float64Array.from(g, (v) => (share[q] * Math.exp(-0.5 * ((v - at(q)) / s) ** 2)) / (s * 2.5066282746310002)) }; }) };
    },
    table: (S, name) => { const v = new Float64Array(side * side); for (let a = 0; a < side; a++) for (let b = 0; b < side; b++) v[a * side + b] = S ? S[a * d + b] : 0; return { title: name, rows: side, cols: side, values: v, tone: 'two-sided', rowNames: columns.slice(0, side), colNames: columns.slice(0, side), numbers: side <= 7 }; },
    /** The rows along two directions (rows of numbers for the scaled columns), with the middles of the classes. */
    map(a, b, means, { name, round = true, whole = false, rule = null } = {}) {
      const at = (v, r) => { let s = 0; for (let q = 0; q < d; q++) s += v[q] * ((X[r * d + q] - mean[q]) / scale[q]); return s; };
      const mx = Float32Array.from(rows, (r) => at(a, r)), my = b ? Float32Array.from(rows, (r) => at(b, r)) : Float32Array.from(c), to = (v, q) => dot(v, means.subarray(q * d, q * d + d));
      const seen = Array.from({ length: few }, (_, q) => q).filter((q) => size[q] > 0), place = seen.map((q) => [to(a, q), b ? to(b, q) : q]);
      const view = { title: 'The rows along the directions', points: { x: mx, y: my }, axes: { x: name[0], y: name[1] }, marks: seen.map((q, e) => ({ x: place[e][0], y: place[e][1], label: names[q], tone: tone(q) })), rings: round ? seen.map((q, e) => ({ x: place[e][0], y: place[e][1], rx: 2, ry: b ? 2 : 0.3, angle: 0, tone: tone(q) })) : null };
      if (whole) view.points.c = c;
      if (rule) {
        const e = fitTo({ x: mx, y: my }, { air: 0.08 }), w = 48, h = 36, f = { w, h, ...e, c: new Uint8Array(w * h), p: new Float32Array(w * h) }, s = new Float64Array(k);
        for (let r = 0, p = 0; r < h; r++) for (let q = 0; q < w; q++, p++) {
          const u = e.x0 + ((q + 0.5) / w) * (e.x1 - e.x0), v = e.y0 + ((r + 0.5) / h) * (e.y1 - e.y0);
          s.fill(NEVER);
          seen.forEach((g, o) => { s[g] = rule.b[g] + u * place[o][0] + (b && rule.two ? v * place[o][1] : 0); });
          let best = seen[0];
          for (const g of seen) if (s[g] > s[best]) best = g;
          soften(s); f.c[p] = best; f.p[p] = s[best];
        }
        view.field = f;
      }
      return view;
    },
  };
  return paint;
}

/* ── Training ── */
function* train({ X, y, n, d, classes: k, names, columns, target, params, way, rng, look, show }) {
  const own = way === 'quadratic', seek = way === 'fisher' || way === 'ascent', { auto, rounds, rate } = params, shrink = auto ? 0 : params.shrink, common = own ? params.common : 0;
  const s0 = spread(X, n, d), { mean } = s0, scale = params.scale ? s0.scale : new Float64Array(d).fill(1);
  let unit = 0;                                            // the usual variance of a column in the units that are used
  for (let j = 0; j < d; j++) unit += (s0.scale[j] / scale[j]) ** 2 / d;

  // the rows in the order of their classes
  const size = new Float64Array(k), begin = new Int32Array(k + 1), order = new Int32Array(n);
  for (let i = 0; i < n; i++) size[y[i]]++;
  for (let c = 0; c < k; c++) begin[c + 1] = begin[c] + size[c];
  const next = begin.slice(0, k);
  for (let i = 0; i < n; i++) order[next[y[i]]++] = i;
  const share = Float64Array.from(size, (m) => m / n), filled = Array.from(share.keys()).filter((c) => size[c] > 0);

  // pieces of work: class after class, a class in several parts when somebody watches or when it is long
  const parts = Math.max(1, Math.min(6, Math.floor(24 / filled.length)));
  const cut = (long) => filled.flatMap((c) => { const step = Math.max(1, Math.min(long, look ? Math.ceil(size[c] / parts) : n)), list = []; for (let a = begin[c]; a < begin[c + 1]; a += step) list.push({ c, a, b: Math.min(begin[c + 1], a + step) }); return list; });
  const one = cut(Math.ceil(2e7 / d)), two = cut(Math.max(32, Math.ceil(4e7 / (d * d))));
  const r = Math.min(filled.length - 1, d, params.kept === 'all' ? Infinity : Number(params.kept)), head = one.length + two.length + 1;
  const of = head + (way === 'fisher' ? r + 2 : way === 'ascent' ? r * rounds + 2 : filled.length + 1), keep = look ? thin(head + (way === 'ascent' ? 0 : of - head), 240) : () => true;
  const ctx = { X, y, n, d, k, names, columns, target, show, mean, scale, order, begin, size };
  const paint = look ? painter(ctx) : null, axis = (j) => Float64Array.from({ length: d }, (_, q) => (q === j ? 1 : 0)), [si, sj] = show;
  const means = new Float64Array(k * d), b = Float64Array.from(share, (p) => (p > 0 ? Math.log(p) : NEVER));
  let step = 0, over = false, B = null, total = 0;          // B: the middles among round clouds, total: all differences between the classes
  // what is made small: −log of the density of all rows in the density ways, the class differences that are missed in Fisher's ways
  const all = seek ? null : totals(), loss = seek ? 1 : Math.log(filled.length) + d * 0.9189385332046727 + all.squares / 2, values = { loss };
  const scaled = params.scale ? ', scaled' : '';
  const state = { k, d, mean, scale, W: new Float64Array(k * d), b, V: [], values: [] };

  const first = look ? {
    plane: paint.plane({ marks: null }, true), matrix: paint.table(null, `Spread inside the classes${scaled}`), series: paint.bells(() => 0, () => 1, share, `${columns[si]}${scaled}`),
    ...(seek ? { 'plane:map': paint.map(axis(si), sj === si ? null : axis(sj), means, { name: [`${columns[si]}${scaled}`, sj === si ? target : `${columns[sj]}${scaled}`], round: false, whole: true }), bars: bars([]) } : {}),
    ...(way === 'ascent' ? { flow: field(null, 0) } : {}),
  } : null;
  if (yield look
    ? { phase: 'start', step: 0, of, say: `${n} rows, ${filled.length} ${filled.length === 1 ? 'class' : 'classes'}, ${d} ${d === 1 ? 'column' : 'columns'}. The greatest class is ${names[filled.reduce((a, c) => (size[c] > size[a] ? c : a), filled[0])]} with ${say(100 * most(share))} % of the rows.`, eq: 'share', put: { n, n_k: most(size) }, values, views: first }
    : { phase: 'start', step: 0, of, values }) return state;

  /* the middle of each class */
  const z = new Float64Array(d);
  for (const { c, a, b: to } of one) {
    step++;
    const m = means.subarray(c * d, c * d + d), had = a - begin[c], now = to - begin[c];
    z.fill(0);
    for (let p = a; p < to; p++) { const q = order[p] * d; for (let j = 0; j < d; j++) z[j] += (X[q + j] - mean[j]) / scale[j]; }
    for (let j = 0; j < d; j++) m[j] = (m[j] * had + z[j]) / now;
    if (look && !keep(step) && step < one.length) continue;
    if (!seek) { let fall = 0; for (const q of filled) for (let j = q * d; j < q * d + d; j++) fall += share[q] * means[j] * (all.means[j] - 0.5 * means[j]); values.loss = loss - fall; }
    if (yield look
      ? { phase: 'means', step, of, say: `After ${now} of ${size[c]} rows of ${names[c]} its mean of ${columns[si]} is ${say(m[si] * scale[si] + mean[si])}.`, eq: 'mean', put: { k: names[c], n_k: now, mu_k: say(m[si] * scale[si] + mean[si]) }, values: { ...values }, views: { plane: paint.plane({ marks: paint.marks(means).slice(0, filled.indexOf(c) + 1) }), series: paint.bells((q) => means[q * d + si], () => 1, share, `${columns[si]}${scaled}`) } }
      : { phase: 'means', step, of, values: { ...values } }) { over = true; break; }
  }

  /* how far the rows lie from the middle of their class: one table for all classes, or one for each */
  const pool = new Float64Array(d * d), tables = own ? Array.from({ length: k }, () => null) : null, strength = [];
  let S = null, read = 0;
  for (const { c, a, b: to } of over ? [] : two) {
    step++;
    const m = means.subarray(c * d, c * d + d);
    if (a === begin[c]) S = own || auto ? new Float64Array(d * d) : pool;
    for (let p = a; p < to; p++) {
      const q = order[p] * d;
      for (let j = 0; j < d; j++) z[j] = (X[q + j] - mean[j]) / scale[j] - m[j];
      for (let e = 0; e < d; e++) { const v = z[e], t = e * d; if (v !== 0) for (let f = 0; f <= e; f++) S[t + f] += v * z[f]; }
    }
    read += to - a;
    const whole = to === begin[c + 1];
    if (whole && S !== pool) {                             // the class is complete: its own table
      mirror(S, d, size[c]);
      if (auto) {
        let four = 0;
        for (let p = begin[c]; p < to; p++) { const q = order[p] * d; let s = 0; for (let j = 0; j < d; j++) { const v = (X[q + j] - mean[j]) / scale[j] - m[j], g = S[j * d + j]; s += g > 1e-24 ? (v * v) / g : 0; } four += s * s; }
        strength.push(ledoitWolf(S, d, four, size[c]));
      }
      for (let p = 0; p < pool.length; p++) pool[p] += size[c] * S[p];
      if (own) tables[c] = S;
    }
    if (look && !keep(step) && step < head - 1) continue;
    if (look) paint.see(c, to, means);
    const so = look && (S === pool ? mirror(Float64Array.from(S), d, read) : whole ? S : mirror(Float64Array.from(S), d, to - begin[c]));
    const sd = look && Math.sqrt(so[si * d + si]) * scale[si];
    if (yield look
      ? { phase: 'spread', step, of, say: `${names[c]}, ${to - begin[c]} of ${size[c]} rows: ${S === pool ? 'inside the classes' : 'inside this class'} ${columns[si]} has a deviation of ${say(sd)}.`, eq: own ? 'own' : 'pooled', put: own ? { k: names[c], sigma_j: say(sd) } : { sigma_j: say(sd) }, values: { ...values }, views: { plane: paint.plane({ rings: paint.own() }), matrix: paint.table(so, S === pool ? `Spread inside the classes${scaled}` : `Spread inside ${names[c]}${scaled}`), series: paint.bells((q) => means[q * d + si], (q) => (S === pool || q === c ? Math.sqrt(so[si * d + si]) : tables?.[q] ? Math.sqrt(tables[q][si * d + si]) : 1), share, `${columns[si]}${scaled}`) } }
      : { phase: 'spread', step, of, values: { ...values } }) { over = true; break; }
  }
  // the table for all classes, and what the settings do to it. A run that was stopped goes by what it has read
  const complete = filled.filter((c) => begin[c + 1] <= read), rowsRead = own || auto ? complete.reduce((a, c) => a + size[c], 0) : read;
  if (own || auto) { if (rowsRead) for (let p = 0; p < pool.length; p++) pool[p] /= rowsRead; } else if (read) mirror(pool, d, read);
  if (rowsRead < n && !pool.some((v) => v !== 0)) for (let j = 0; j < d; j++) pool[j * d + j] = unit;
  if (own) for (const c of filled) { if (!tables[c]) tables[c] = Float64Array.from(pool); else if (common) for (let p = 0; p < pool.length; p++) tables[c][p] = (1 - common) * tables[c][p] + common * pool[p]; }
  if (shrink) { towardsRound(pool, d, shrink); if (own) for (const c of filled) towardsRound(tables[c], d, shrink); }
  const { L, added } = triangle(pool, d, unit);
  B = rounded(means, share, L, k, d); total = dot(B, B);
  step = head;
  if (!seek && !own) values.loss = fit([{ L, added }]);
  const strong = auto && strength.length ? strength.reduce((a, v) => a + v, 0) / strength.length : shrink;
  if (!over) over = yield look
    ? { phase: 'table', step, of, say: added ? `Some columns say the same inside the classes, so ${say(added)} is added to the diagonal of the table.` : own ? (common || strong ? `Each class keeps its own table: ${say(100 * common)} % comes from all classes, shrinkage is ${say(strong)}.` : 'Each class keeps its own table of spreads.') : strong ? `One table for all classes, shrunk by ${say(strong)}: the numbers beside the diagonal become smaller.` : 'One table for all classes: the mean of their own tables, each with its share.', eq: strong || common ? 'shrink' : own ? 'own' : 'pooled', put: strong || common ? (own ? { s: say(strong), lambda: say(common) } : { s: say(strong) }) : { n }, values: { ...values }, views: { plane: paint.plane({ rings: paint.rings(means, (q) => (own ? tables[q] : pool)) }), matrix: paint.table(own ? tables[filled[0]] : pool, own ? `Spread inside ${names[filled[0]]}${scaled}` : `Spread inside the classes${scaled}`), series: paint.bells((q) => means[q * d + si], (q) => Math.sqrt((own ? tables[q] : pool)[si * d + si]), share, `${columns[si]}${scaled}`) } }
    : { phase: 'table', step, of, values: { ...values } };

  /* ── through the densities: one score for each class ── */
  if (!seek) {
    const quick = look || Math.min(k, d) <= 60, best = total > 0 && quick ? eigen(B, k, d, r) : { U: [], values: [] }, V = toColumns(best.U, L, d);
    Object.assign(state, { V, values: best.values.map((v) => v / total), b: new Float64Array(k).fill(NEVER) });
    if (own) Object.assign(state, { tri: Array.from({ length: k }, () => new Float64Array(0)), means: Float64Array.from(means), W: null });
    const last = filled[filled.length - 1], turned = [];
    for (const c of filled) {
      step++;
      const m = means.subarray(c * d, c * d + d);
      let extra = 0, size1 = 0;
      if (own) {
        const t = triangle(tables[c], d, unit), L1 = new Float64Array((d * (d + 1)) / 2);
        for (let j = 0, p = 0; j < d; j++) for (let l = 0; l <= j; l++, p++) L1[p] = t.L[j * d + l];
        extra = t.added; size1 = logDetOf(t.L, d);
        state.tri[c] = L1;
        state.b[c] = Math.log(share[c]) - 0.5 * size1;
        turned.push(t);
      } else {
        const a = forward(L, m, d), w = backward(L, a, d);
        state.W.set(w, c * d);
        state.b[c] = Math.log(share[c]) - 0.5 * dot(a, a);
      }
      if (own && c === last) values.loss = fit(turned);
      if (over || (look && !keep(step) && c !== filled[0])) continue;
      if (!look) { if (d * d * (own ? d : 1) > 2e7 || c === last) over = yield { phase: 'border', step, of, values: { ...values } }; continue; }
      const w = own ? null : state.W.subarray(c * d, c * d + d), top = own ? 0 : w.reduce((a, v, j) => (Math.abs(v) > Math.abs(w[a]) ? j : a), 0), shown = { k: names[c], [own ? '\\log|\\Sigma_k|' : 'b_k']: say(own ? size1 : state.b[c]) };
      over = yield { phase: 'border', step, of, say: extra ? `${names[c]}: its table can't be turned around, so ${say(extra)} is added to the diagonal.` : own ? `${names[c]} gets its own score. The size of its cloud counts with ${say(-0.5 * size1)}.` : `The score of ${names[c]} changes most with ${columns[top]}: ${say(w[top])} for each ${params.scale ? 'deviation' : 'unit'}.`, eq: own ? 'quadratic' : 'score', put: shown, values: { ...values }, views: { plane: paint.plane({ field: paint.field(state) }), ...(own ? { matrix: paint.table(tables[c], `Spread inside ${names[c]}${scaled}`) } : {}) } };
    }
    if (look && V.length) first.along = paint.bells((q) => dot(V[0], means.subarray(q * d, q * d + d)), (q) => (own ? Math.sqrt(quad(tables[q], V[0], d)) : 1), share, 'the best direction');
    if (!over) yield done(first?.along ? { series: first.along } : {});
    return state;
  }

  /* ── through Fisher's ratio: the directions first ── */
  const found = [], ratios = [];
  const wrap = () => { const V = toColumns(found, L, d); Object.assign(state, { V, values: ratios.slice(), ...ruleAlong(V, means, share, k, d) }); return V; };
  const mate = (u, hint) => { if (d < 2) return null; for (let t = 0; t <= d; t++) { const v = t ? axis((sj + t - 1) % d) : Float64Array.from(hint ?? axis(sj)); for (let o = 0; o < 2; o++) axpy(-dot(u, v), u, v); const len = Math.sqrt(dot(v, v)); if (len > 0.1) { for (let j = 0; j < d; j++) v[j] /= len; return v; } } return null; };
  const back = (u) => backward(L, u, d);
  let side = null;
  if (look && !over) {
    const a = axis(si), c = sj === si ? mate(a) : axis(sj);
    side = c;
    over = yield { phase: 'whiten', step: ++step, of, say: total > 0 ? `The columns are mixed so that every class has spread 1 in all directions. The middles of the classes now lie about ${say(Math.sqrt(total))} from the centre.` : 'The middles of all classes are the same. No direction can tell them apart.', eq: 'whiten', put: { '\\operatorname{tr} M': say(total) }, values: { ...values }, views: { 'plane:map': paint.map(back(a), c && back(c), means, { name: ['mixed column 1', c ? 'mixed column 2' : target] }) } };
  }
  if (way === 'fisher') {
    const best = total > 0 ? eigen(B, k, d, r) : { U: [], values: [] };
    for (let i = 0; i < best.U.length; i++) {
      found.push(best.U[i]); ratios.push(best.values[i] / total);
      values.loss = values.loss - ratios[i] < 1e-12 ? 0 : values.loss - ratios[i];          // what is left is no dust of rounding
      step = Math.min(of - 1, head + 2 + i);
      if (over) continue;
      if (!look) { if (i === best.U.length - 1) over = yield { phase: 'direction', step, of, values: { ...values } }; continue; }
      const V = wrap(), m = found[1] ?? mate(found[0]);
      if (i < 12 || i === best.U.length - 1) over = yield { phase: 'direction', step, of, say: `Along direction ${i + 1} the spread between the classes is ${say(best.values[i])} times the spread inside. That is ${say(100 * ratios[i])} % of all there is.`, eq: 'eigen', put: { i: i + 1, lambda_i: say(best.values[i]) }, values: { ...values }, views: { ...(i < 2 ? { 'plane:map': paint.map(V[0], V[1] ?? (m && back(m)), means, { name: ['direction 1', V[1] ? 'direction 2' : m ? 'a direction that tells nothing' : target] }) } : {}), ...(i === 0 ? { series: paint.bells((q) => dot(V[0], means.subarray(q * d, q * d + d)), () => 1, share, 'direction 1') } : {}), bars: bars(ratios), plane: paint.plane({ field: paint.field(state) }) } };
    }
  } else {
    const grad = new Float64Array(d), u = new Float64Array(d), kept = new Float64Array(d), truth = look && total > 0 ? eigen(B, k, d, Math.min(r + 1, k, d)) : null, seen = look ? thin(rounds, Math.max(8, Math.floor(180 / Math.max(1, Math.min(r, 24))))) : null;
    for (let i = 0; i < r && !over; i++) {
      const gone = ratios.reduce((a, v) => a + v, 0), part = 1 - gone, left = total * part;      // what the directions before have left over
      if (!(total > 0) || part < 1e-9) break;
      const clean = () => { for (let o = 0; o < 2; o++) for (const f of found) axpy(-dot(f, u), f, u); const len = Math.sqrt(dot(u, u)); if (!(len > 1e-9)) return false; for (let j = 0; j < d; j++) u[j] /= len; return true; };
      for (let tries = 0; tries < 5; tries++) { for (let j = 0; j < d; j++) u[j] = rng.normal(); if (clean()) break; }
      const measure = () => { const v = missed(B, left, u, grad, k, d); for (const f of found) axpy(-dot(f, grad), f, grad); return v; };
      let miss = measure(), low = miss;
      kept.set(u);
      const world = look ? field(truth, i, left) : null, whose = i ? 'the class differences that are left' : 'the class differences', base = head + 1 + i * rounds;
      const shown = (round, last, settled) => {
        world.add(u);
        side = i ? u : mate(u, side);
        const a = i ? found[0] : u;
        return { phase: 'climb', step: Math.min(of - 1, base + round), of, say: last ? settled ? `Direction ${i + 1} is found after ${round === 1 ? '1 round' : `${round} rounds`}. It holds ${say(100 * (1 - miss))} % of ${whose}.` : `The ${round} rounds are used up. The best direction ${i + 1} on the way is kept, it holds ${say(100 * (1 - miss))} % of ${whose}.` : `Direction ${i + 1}, round ${round}: it holds ${say(100 * (1 - miss))} % of ${whose}, and the slope is ${say(Math.sqrt(dot(grad, grad)))}.`, eq: 'climb', put: { eta: rate, 'R(u)': say(1 - miss) }, values: { ...values }, views: { flow: world.view(round === 0), 'plane:map': paint.map(back(a), side && back(side), means, { name: ['direction 1', i ? `direction ${i + 1}` : d > 1 ? 'at right angles to it' : target] }), ...(i === 0 ? { series: paint.bells((q) => dot(back(u), means.subarray(q * d, q * d + d)), () => 1, share, 'direction 1') } : {}), bars: bars([...ratios, (1 - miss) * part]), plane: paint.plane({ field: paint.field({ ...state, ...ruleAlong(toColumns([...found, u], L, d), means, share, k, d) }) }) } };
      };
      values.loss = Math.max(0, miss * part);
      if (look && i < 24) over = yield shown(0, false);
      for (let round = 1; round <= rounds && !over; round++) {
        axpy(-rate, grad, u);
        if (!clean()) { u.set(kept); clean(); }
        miss = measure();
        if (miss < low) { low = miss; kept.set(u); }
        values.loss = Math.max(0, miss * part);
        const settled = dot(grad, grad) <= 1e-18, last = round === rounds || settled;
        if (last && miss > low) { u.set(kept); miss = measure(); values.loss = Math.max(0, miss * part); }         // the last frame shows what is kept
        if (look ? i < 24 && (seen(round) || last) : last || round % Math.max(1, Math.ceil(2e7 / (k * d))) === 0) over = yield look ? shown(round, last, settled) : { phase: 'climb', step: Math.min(of - 1, base + round), of, values: { ...values } };
        if (last) break;
      }
      found.push(Float64Array.from(kept)); ratios.push((1 - low) * part);
    }
  }
  const V = wrap();
  if (!over) {
    const m = look && found.length ? (found[1] ?? mate(found[0])) : null;
    yield done(look ? { bars: bars(ratios), 'plane:map': paint.map(V[0] ?? back(axis(si)), V[1] ?? (m ? back(m) : V.length ? null : sj === si ? null : back(axis(sj))), means, { name: [V.length ? 'direction 1' : 'mixed column 1', V[1] ? 'direction 2' : d > 1 ? (V.length ? 'a direction that tells nothing' : 'mixed column 2') : target], rule: { b: V.length ? middleOnly(V) : b, two: V.length > 1 } }) } : {});
  }
  return state;

  // ── small helpers of this run
  function done(views) {
    if (!look) return { phase: 'done', step: of, of, values: { ...values } };
    const rows = someRows(n, 5000), P = new Float64Array(rows.length * d);
    rows.forEach((row, i) => { for (let j = 0; j < d; j++) P[i * d + j] = X[row * d + j]; });
    const p = predict(state, P, rows.length);
    let right = 0;
    rows.forEach((row, i) => { if (p[i] === y[row]) right++; });
    return { phase: 'done', step: of, of, say: `A new row goes to the class with the greatest score. Of the rows used here ${say((100 * right) / rows.length)} % go to their own class.`, eq: 'bayes', values: { ...values }, views: { plane: paint.plane({ field: paint.field(state) }), ...views } };
  }
  // the middles of the classes over all rows, and the sum of all squares per row: the error of a guess can be worked out from them
  function totals() {
    const m = new Float64Array(k * d);
    let squares = 0;
    for (let i = 0; i < n; i++) for (let j = 0, p = i * d, q = y[i] * d; j < d; j++, p++, q++) { const v = (X[p] - mean[j]) / scale[j]; m[q] += v; squares += v * v; }
    for (const c of filled) for (let j = c * d; j < c * d + d; j++) m[j] /= size[c];
    return { means: m, squares: squares / n };
  }
  // −log of the density of a row, the mean over all: shares, sizes of the clouds, and the squared distances to the middles
  function fit(list) {
    let s = d * 0.9189385332046727;
    for (const c of filled) s -= share[c] * Math.log(share[c]);
    if (!own) return s + 0.5 * logDetOf(list[0].L, d) + 0.5 * inside(list[0], filled, n);
    filled.forEach((c, i) => { s += 0.5 * share[c] * (logDetOf(list[i].L, d) + inside(list[i], [c], size[c])); });
    return s;
  }
  // the mean of (z − μ)ᵀΣ⁻¹(z − μ): exactly d when Σ is the table of these very rows and nothing was added to it
  function inside({ L: L1, added: more }, classes, count) {
    if (!shrink && !auto && !common && !more && read === n) return d;
    const jump = Math.max(1, Math.ceil((count * d * d) / 2e7)), a = new Float64Array(d);
    let sum = 0, m = 0;
    for (const c of classes) for (let p = begin[c]; p < begin[c + 1]; p += jump) { const q = order[p] * d; for (let j = 0; j < d; j++) z[j] = (X[q + j] - mean[j]) / scale[j] - means[c * d + j]; forward(L1, z, d, a); sum += dot(a, a); m++; }
    return sum / m;
  }
  function middleOnly(V1) { const two = V1.slice(0, 2), list = new Float64Array(k).fill(NEVER); for (const c of filled) { list[c] = Math.log(share[c]); for (const v of two) list[c] -= 0.5 * dot(v, means.subarray(c * d, c * d + d)) ** 2; } return list; }
  function bars(list) { const m = Math.max(1, Math.min(r, 12)); return { title: 'Share of the class differences each direction holds', items: Array.from({ length: m }, (_, i) => ({ label: `Direction ${i + 1}`, value: list[i] ?? 0, tone: 'main' })), limit: 1 }; }
  // the flow du/dt = 2(Mu − (uᵀMu)u) in the plane of the best direction and the next one; its exact way is exp(2Mt)·u₀, brought to length 1
  function field(truth, i, left = 1) {
    const a = truth?.U[i] ?? null, c = truth?.U[i + 1] ?? null, la = (truth?.values[i] ?? 0) / left, lc = (truth?.values[i + 1] ?? 0) / left, x = [-1.15, 1.15], path = [];
    const rest = (u) => (a ? dot(u, a) : 0);
    const other = c ?? (a && d > 1 ? mate(a) : null), at = (u) => [rest(u), other ? dot(u, other) : 0];
    const axes = { x: `part along the best direction${i ? ` ${i + 1}` : ''}`, y: 'part along the next one' };
    let curve = [];
    const view = (whole) => ({ ...(whole ? { title: 'The flow of the direction', x, y: x, axes, arrows: a ? flowOf((p, q) => { const m = Math.max(0.08, p * p + q * q), J = (la * p * p + lc * q * q) / m; return [(2 * (la - J) * p) / m, (2 * (lc - J) * q) / m]; }, { x, y: x }, 15, 15) : flowOf(() => [0, 0], { x, y: x }, 15, 15) } : {}), at: path[path.length - 1] ?? [0, 0], paths: [{ points: curve, tone: 'quiet', label: 'gradient flow', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] });
    if (!truth) return view(true);
    return {
      add(u) {
        if (!path.length) {
          const M = eigen(B, k, d, Math.min(k, d)), parts = M.U.map((v) => dot(v, u)), T = rate * rounds, others = Math.max(0, 1 - parts.reduce((s, p) => s + p * p, 0));
          const gaze = other ? dot(u, other) : 0, lonely = !c && other ? gaze : null;
          for (let t = 0; t <= 80; t++) { const e = 2 * T * (t / 80) ** 3, g = parts.map((p, q) => p * Math.exp(Math.max(-700, ((M.values[q] - M.values[i]) / left) * e))), rot = Math.exp(Math.max(-700, (-M.values[i] / left) * e)), len = Math.sqrt(g.reduce((s, p, q) => s + (q < i ? 0 : p * p), 0) + others * rot * rot); curve.push([g[i] / len, lonely === null ? (c ? g[i + 1] : 0) / len : (lonely * rot) / len]); }
        }
        path.push(at(u));
      },
      view,
    };
  }
}
/** The lower half of a sum of products becomes a whole table, divided by m. In place. */
function mirror(S, d, m) { for (let a = 0; a < d; a++) for (let b = 0; b <= a; b++) S[b * d + a] = S[a * d + b] /= m; return S; }
/** vᵀSv */
const quad = (S, v, d) => dot(v, matVec(S, v, d, d));

/** The gradient of Fisher's ratio at a random direction, for these data. */
function grads({ X, y, n, d, classes: k, rng }) {
  const { mean, scale } = spread(X, n, d), size = new Float64Array(k), means = new Float64Array(k * d), S = new Float64Array(d * d), z = new Float64Array(d);
  for (let i = 0; i < n; i++) { size[y[i]]++; for (let j = 0; j < d; j++) means[y[i] * d + j] += (X[i * d + j] - mean[j]) / scale[j]; }
  for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) means[c * d + j] /= size[c] || 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < d; j++) z[j] = (X[i * d + j] - mean[j]) / scale[j] - means[y[i] * d + j]; for (let a = 0; a < d; a++) for (let b = 0; b <= a; b++) S[a * d + b] += z[a] * z[b]; }
  const { L } = triangle(mirror(S, d, n), d, 1), B = rounded(means, size.map((m) => m / n), L, k, d), total = dot(B, B) || 1;
  return [{ name: 'the share of the class differences a direction misses', start: Float64Array.from({ length: d }, () => rng.normal()), f: (u, grad) => missed(B, total, u, grad, k, d) }];
}

/* ── In pieces: rows that never lie in memory together ──
   Everything is made of counts, means and sums of products. Each piece brings its own, and two of them are joined without loss: the products around the joint mean
   are those around both means and one more for the distance of the means. The shrinkage of Ledoit and Wolf needs the means first, so it takes two passes */
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
const stream = {
  passes: ({ params }) => (params.auto ? [2, 2] : [1, 1]),
  exact: ({ way }) => way !== 'ascent',                    // the climb begins with a random direction, and it may end before it is there
  rows: ({ d }) => [1, Math.max(256, Math.min(8192, Math.floor(1e8 / (d * d + 20))))],
  begin({ d, classes: k, names, columns, target, params, way, stats, look, show, sample, rng }) {
    const scale = params.scale ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1), apart = way === 'quadratic' || params.auto, r = Math.min(k - 1, d, params.kept === 'all' ? Infinity : Number(params.kept));
    const s = { d, k, way, params, names, mean: Float64Array.from(stats.mean), scale, size: new Float64Array(k), means: new Float64Array(k * d), sums: Array.from({ length: apart ? k : 1 }, () => new Float64Array(d * d)) };
    if (params.auto) Object.assign(s, { wide: new Float64Array(k * d), four: new Float64Array(k) });
    if (way === 'ascent') s.starts = Float64Array.from({ length: Math.max(1, r) * d }, () => rng.normal());
    if (look && sample?.n) {
      const size = new Float64Array(k), begin = new Int32Array(k + 1), order = new Int32Array(sample.n);
      for (let i = 0; i < sample.n; i++) size[sample.y[i]]++;
      for (let c = 0; c < k; c++) begin[c + 1] = begin[c] + size[c];
      const next = begin.slice(0, k);
      for (let i = 0; i < sample.n; i++) order[next[sample.y[i]]++] = i;
      s.paint = painter({ X: sample.X, y: sample.y, n: sample.n, d, k, names, columns, target, show, mean: s.mean, scale, order, begin, size });
      s.show = show; s.columns = columns;
    }
    return s;
  },
  first: (s, { rows }) => ({ phase: 'start', values: {}, say: `${many(rows)} rows come piece by piece. What is kept are counts, means and sums, never the rows.`, ...(s.paint ? { views: { plane: s.paint.plane({ marks: null }, true), matrix: s.paint.table(null, 'Spread inside the classes'), series: s.paint.bells(() => 0, () => 1, new Float64Array(s.k).fill(1 / s.k), s.columns[s.show[0]]) } } : {}) }),
  piece(s, { X, y, n }, { look, pass, last }) {
    const { d, k, mean, scale, means, sums, size } = s, { auto } = s.params, Z = new Float64Array(n * d), now = new Float64Array(k), own = new Float64Array(k * d), dev = new Float64Array(d), second = auto && pass === 1;
    for (let i = 0, p = 0; i < n; i++) { const c = y[i]; now[c]++; for (let j = 0; j < d; j++, p++) own[c * d + j] += Z[p] = (X[p] - mean[j]) / scale[j]; }
    const product = (S, v, f) => { for (let a = 0; a < d; a++) { const u = f * v[a], t = a * d; if (u !== 0) for (let b = 0; b <= a; b++) S[t + b] += u * v[b]; } };
    for (let c = 0; c < k; c++) for (let j = c * d; j < c * d + d; j++) own[j] /= now[c] || 1;
    for (let i = 0; i < n; i++) {
      const c = y[i], at = c * d;
      for (let j = 0; j < d; j++) dev[j] = Z[i * d + j] - (second ? means : own)[at + j];
      if (auto && !second) for (let j = 0; j < d; j++) s.wide[at + j] += dev[j] * dev[j];
      else product(sums[sums.length > 1 ? c : 0], dev, 1);
      if (second) { let q = 0; for (let j = 0; j < d; j++) { const g = s.wide[at + j] / size[c]; q += g > 1e-24 ? (dev[j] * dev[j]) / g : 0; } s.four[c] += q * q; }
    }
    if (!second) for (let c = 0; c < k; c++) {
      if (!now[c]) continue;
      const at = c * d, all = size[c] + now[c], f = (size[c] * now[c]) / all;
      for (let j = 0; j < d; j++) dev[j] = own[at + j] - means[at + j];
      if (auto) for (let j = 0; j < d; j++) s.wide[at + j] += f * dev[j] * dev[j]; else product(sums[sums.length > 1 ? c : 0], dev, f);
      for (let j = 0; j < d; j++) means[at + j] += (dev[j] * now[c]) / all;
      size[c] = all;
    }
    const out = { phase: auto && !second ? 'means' : 'spread' }, rows = size.reduce((a, v) => a + v, 0), early = auto && (!second || !last);
    if (early || (!look && sums.length * d ** 3 > 2e7)) return look ? { ...out, say: `Pass ${pass + 1}: ${second ? 'the products around the means are added up.' : `the means hold ${many(rows)} rows now.`}`, eq: second ? 'own' : 'mean', ...(s.paint ? { views: { plane: s.paint.plane({ marks: s.paint.marks(means) }) } } : {}) } : out;
    const { state, loss, show } = settle(s);
    out.values = { loss };
    if (!look) return out;
    Object.assign(out, { say: `The sums hold ${many(rows)} rows now, and the rule is the best one for all of them.`, eq: s.way === 'quadratic' ? 'own' : 'pooled', put: { n: many(rows) } });
    if (s.paint) { const i = s.show[0], of = (c) => show[show.length > 1 ? c : 0], share = size.map((m) => m / rows); out.views = { plane: s.paint.plane({ marks: s.paint.marks(means), rings: s.paint.rings(means, (c) => of(c) ?? show[0]), field: s.paint.field(state) }), matrix: s.paint.table(show.find(Boolean), s.way === 'quadratic' ? `Spread inside ${s.names[show.findIndex(Boolean)]}` : 'Spread inside the classes'), series: s.paint.bells((c) => means[c * d + i], (c) => Math.sqrt((of(c) ?? show.find(Boolean))[i * d + i]), share, s.columns[i]) }; }
    return out;
  },
  end: (s) => settle(s).state,
  keep: ({ paint, params, names, columns, show, mean, scale, ...s }) => s,
  back: (kept, context) => ({ ...stream.begin(context), ...kept }),
};
/** From the sums to the rule, with the same steps as in train(). show: the tables the rule goes by. */
function settle({ d, k, way, params, mean, scale, size, means, sums, four, starts }) {
  const own = way === 'quadratic', { auto, common, kept } = params, filled = Array.from(size.keys()).filter((c) => size[c] > 0), n = size.reduce((a, v) => a + v, 0), share = size.map((m) => m / n), shrink = auto ? 0 : params.shrink, unit = params.scale ? 1 : scaleUnit(sums, size, d, n);
  const real = sums.length > 1 ? sums.map((S, c) => (size[c] ? mirror(S.slice(), d, size[c]) : null)) : [mirror(sums[0].slice(), d, n)], tables = real.map((S) => S && S.slice());
  if (auto) filled.forEach((c) => ledoitWolf(tables[c], d, four[c], size[c]));
  let pool = tables[0];
  if (tables.length > 1) { pool = new Float64Array(d * d); for (const c of filled) for (let p = 0; p < pool.length; p++) pool[p] += share[c] * tables[c][p]; }
  if (own) for (const c of filled) { if (common) for (let p = 0; p < pool.length; p++) tables[c][p] = (1 - common) * tables[c][p] + common * pool[p]; if (shrink) towardsRound(tables[c], d, shrink); }
  if (shrink) towardsRound(pool, d, shrink);
  const { L } = triangle(pool, d, unit), B = rounded(means, share, L, k, d), total = dot(B, B), r = Math.min(filled.length - 1, d, kept === 'all' ? Infinity : Number(kept)), state = { k, d, mean, scale, W: new Float64Array(k * d), b: new Float64Array(k).fill(NEVER), V: [], values: [] };
  // the mean of the squared distance to the middle, measured in a table with the triangle T, when the rows have the table R
  const inside = (T, R) => { let s = 0; const H = new Float64Array(d * d); for (let j = 0; j < d; j++) H.set(forward(T, R.subarray(j * d, j * d + d), d), j * d); for (let j = 0; j < d; j++) s += forward(T, Float64Array.from({ length: d }, (_, q) => H[q * d + j]), d)[j]; return s; };
  let loss = d * 0.9189385332046727;
  for (const c of filled) loss -= share[c] * Math.log(share[c]);
  if (way === 'fisher' || way === 'ascent') {
    const best = !(total > 0) ? { U: [], values: [] } : way === 'fisher' ? eigen(B, k, d, r) : uphill(B, total, starts, r, k, d, params);
    Object.assign(state, { V: toColumns(best.U, L, d), values: best.values.map((v) => v / total) });
    Object.assign(state, ruleAlong(state.V, means, share, k, d));
    loss = Math.max(0, 1 - state.values.reduce((a, v) => a + v, 0));
  } else {
    const best = total > 0 && Math.min(k, d) <= 60 ? eigen(B, k, d, r) : { U: [], values: [] };
    Object.assign(state, { V: toColumns(best.U, L, d), values: best.values.map((v) => v / total) });
    if (own) Object.assign(state, { tri: Array.from({ length: k }, () => new Float64Array(0)), means: Float64Array.from(means), W: null });
    else { const R = new Float64Array(d * d); if (real.length > 1) { for (const c of filled) for (let p = 0; p < R.length; p++) R[p] += share[c] * real[c][p]; } else R.set(real[0]); loss += 0.5 * logDetOf(L, d) + 0.5 * inside(L, R); }
    for (const c of filled) {
      const m = means.subarray(c * d, c * d + d);
      if (own) {
        const T = triangle(tables[c], d, unit).L, packed = new Float64Array((d * (d + 1)) / 2);
        for (let j = 0, p = 0; j < d; j++) for (let l = 0; l <= j; l++, p++) packed[p] = T[j * d + l];
        state.tri[c] = packed; state.b[c] = Math.log(share[c]) - 0.5 * logDetOf(T, d);
        loss += 0.5 * share[c] * (logDetOf(T, d) + inside(T, real[c]));
      } else { const a = forward(L, m, d); state.W.set(backward(L, a, d), c * d); state.b[c] = Math.log(share[c]) - 0.5 * dot(a, a); }
    }
  }
  return { state, loss, show: own ? tables : [pool] };
}
/** The usual variance of a column, when the columns are taken as they are. */
function scaleUnit(sums, size, d, n) { let s = 0; for (const S of sums) for (let j = 0; j < d; j++) s += S[j * d + j] / (n * d); return s > 0 ? s : 1; }
/** The same climb as in train(), without pictures. starts: a random direction for each one that is looked for. */
function uphill(B, total, starts, r, k, d, { rate, rounds }) {
  const U = [], values = [], grad = new Float64Array(d);
  let gone = 0;
  for (let i = 0; i < r && 1 - gone >= 1e-9; i++) {
    const left = total * (1 - gone), u = starts.slice(i * d, i * d + d), clean = () => { for (let o = 0; o < 2; o++) for (const f of U) axpy(-dot(f, u), f, u); const len = Math.sqrt(dot(u, u)); for (let j = 0; j < d; j++) u[j] /= len || 1; return len > 1e-9; }, measure = () => { const v = missed(B, left, u, grad, k, d); for (const f of U) axpy(-dot(f, grad), f, grad); return v; };
    if (!clean()) break;
    let low = measure(), kept = u.slice();
    for (let round = 1; round <= rounds && dot(grad, grad) > 1e-18; round++) { axpy(-rate, grad, u); if (!clean()) break; const miss = measure(); if (miss < low) { low = miss; kept = u.slice(); } }
    U.push(kept); values.push((1 - low) * left); gone += (1 - low) * (1 - gone);
  }
  return { U, values };
}

export default {
  slug: 'linear-discriminant-analysis',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'shrink', label: 'Shrinkage', sign: 's', kind: 'number', min: 0, max: 1, step: 0.01, def: 0, say: 'Pulls every cloud towards a round one. Helps when there are few rows for many columns.' },
    { id: 'auto', label: 'Choose the shrinkage from the data', kind: 'switch', def: false, say: 'The formula of Ledoit and Wolf sets it for each class. The slider above then does nothing.' },
    { id: 'common', label: 'Common part of the tables', sign: '\\lambda', kind: 'number', min: 0, max: 1, step: 0.01, def: 0, ways: ['quadratic'], say: 'How much of each table comes from all classes together. At 1 the borders are straight again.' },
    { id: 'kept', label: 'Directions kept', sign: 'r', kind: 'choice', choices: [['all', 'All'], ['1', 'One'], ['2', 'Two'], ['3', 'Three']], def: 'all', ways: ['fisher', 'ascent'], say: 'The classes are told apart along these directions only.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 3, step: 0.01, def: 0.3, log: true, ways: ['ascent'], say: 'How far the direction turns in each round.' },
    { id: 'rounds', label: 'Rounds for a direction', sign: 'T', kind: 'whole', min: 5, max: 1000, step: 5, def: 100, ways: ['ascent'], say: 'The most steps for one direction. It ends earlier when the slope is 0.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 first. It only matters with shrinkage.' },
  ],
  ways: [
    { id: 'densities', label: 'Class densities', say: 'A bell for each class, all with the same spread. Means and spreads are counted, nothing is searched.' },
    { id: 'fisher', label: 'Fisher, by eigenvectors', say: 'Finds the directions along which the classes stand furthest apart, all at once.' },
    { id: 'ascent', label: 'Fisher, step by step', say: 'Turns a random direction uphill until the classes stand as far apart as they can.' },
    { id: 'quadratic', label: 'Quadratic', say: 'Each class has its own spread, so the borders become curves.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, classes: k = 2, look }) {
    const own = way === 'quadratic', dd = d * d, one = Math.min(k, d);
    const climb = way === 'ascent' ? Math.min(k, d, params.kept === 'all' ? 1e9 : 3) * params.rounds * (6 * k * d + 4 * one * d) + (look ? 180 * (6e5 + 8e4 * k + 6000 * d + 250 * dd) : 0) : 0;      // at most 180 pictures on the way
    return {
      ops: 30 * n * d + 3 * n * dd + 3 * d * dd * (own ? k : 1) + 60 * one ** 3 + 8 * k * dd + climb + (look ? 2.5e7 + 400 * dd + (own ? 6000 * k * dd : 0) + 60 * 1200 * d + 50 * n * d : 0) + 8e6 + 15 * n,
      bytes: 8 * (dd * ((own ? 2.5 * k : 0) + 6) + 8 * k * d) + 16 * n + 2e6 + (look ? 8e6 + 40 * k * d : 0),
    };
  },
  grads,
  train,
  predict,
  proba,
  save: ({ k, d, mean, scale, W, b, tri, means, V, values }) => ({ k, d, mean: Array.from(mean), scale: Array.from(scale), b: Array.from(b), directions: V.map((v) => Array.from(v)), shares: Array.from(values), ...(tri ? { means: Array.from(means), tri: tri.map((t) => Array.from(t)) } : { W: Array.from(W) }) }),
  load: ({ k, d, mean, scale, b, directions, shares, W, means, tri }) => ({ k, d, mean: Float64Array.from(mean), scale: Float64Array.from(scale), b: Float64Array.from(b), V: directions.map((v) => Float64Array.from(v)), values: shares, ...(tri ? { means: Float64Array.from(means), tri: tri.map((t) => Float64Array.from(t)), W: null } : { W: Float64Array.from(W) }) }),
  stream,
};
