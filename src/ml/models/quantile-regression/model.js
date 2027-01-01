// Quantile regression: a line with a chosen share of the rows below it. The absolute errors are weighted: τ above the line, 1 − τ below it.
// Three lines are learned: the one for τ, and two outer ones that hold a chosen share of the rows between them.
// Three ways: from corner to corner (the simplex method, exact), Newton steps on a rounded loss, and subgradient steps.
import { axpy, dot, inverse, solveSpd } from '../../core/linalg.js';
import { standardise } from '../../core/data.js';
import { fitTo, flowOf, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

const levelsOf = ({ tau, band }) => [tau, Math.max(0.01, (1 - band) / 2), Math.min(0.99, (1 + band) / 2)];
const percent = (v) => `${Number((100 * v).toFixed(1))} %`;
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');

/** J = 1/n Σ ρ(y − b − w·x) and a subgradient of it, ρ(r) = τr above the line and (τ − 1)r below it. theta holds w and then b. below: the share of rows under the line, without those that lie on it up to rounding. */
function pinballAt(X, y, n, d, tau, theta, grad) {
  const b = theta[d];
  let sum = 0, under = 0;
  grad.fill(0);
  for (let i = 0, p = 0; i < n; i++, p += d) {
    let r = y[i] - b;
    for (let j = 0; j < d; j++) r -= theta[j] * X[p + j];
    const pull = r < 0 ? tau - 1 : tau;                    // rows above pull the line up, rows below push it down
    if (r < -1e-9 * (1 + Math.abs(y[i]))) under++;
    sum += pull * r;
    for (let j = 0; j < d; j++) grad[j] -= pull * X[p + j];
    grad[d] -= pull;
  }
  for (let j = 0; j <= d; j++) grad[j] /= n;
  return { loss: sum / n, below: under / n };
}
/** The same loss with a round corner of width h: ρ(r) = τr + h·log(1 + exp(−r/h)). H takes the second derivatives when it is given. from, to: only these rows, added up. */
function roundedAt(X, y, n, d, tau, h, theta, grad, H = null, from = 0, to = n) {
  const b = theta[d], c = d + 1;
  let sum = 0;
  for (let i = from; i < to; i++) {
    const p = i * d;
    let r = y[i] - b;
    for (let j = 0; j < d; j++) r -= theta[j] * X[p + j];
    const q = r / h, e = Math.exp(-Math.abs(q)), under = q > 0 ? e / (1 + e) : 1 / (1 + e), pull = tau - under;
    sum += tau * r + h * (Math.max(0, -q) + Math.log1p(e));
    for (let j = 0; j < d; j++) grad[j] -= pull * X[p + j];
    grad[d] -= pull;
    if (!H) continue;
    const bend = e / ((1 + e) * (1 + e) * h);
    if (!(bend * h > 1e-12)) continue;
    for (let u = 0; u < d; u++) { const v = bend * X[p + u], at = u * c; for (let k = u; k < d; k++) H[at + k] += v * X[p + k]; H[at + d] += v; }
    H[c * c - 1] += bend;
  }
  return sum;
}
const rounded = (X, y, n, d, tau, h, theta, grad) => { grad.fill(0); const sum = roundedAt(X, y, n, d, tau, h, theta, grad); for (let j = 0; j <= d; j++) grad[j] /= n; return sum / n; };

/** Sorts only as far as needed: the first place at which the weights of the smallest t add up to `need`. The arrays t, w and id are reordered together. */
function reach(t, w, id, size, need) {
  let low = 0, high = size - 1, had = 0;
  const swap = (a, b) => { const x = t[a], v = w[a], i = id[a]; t[a] = t[b]; w[a] = w[b]; id[a] = id[b]; t[b] = x; w[b] = v; id[b] = i; };
  while (low < high) {
    const mid = (low + high) >> 1;
    if (t[mid] < t[low]) swap(mid, low);
    if (t[high] < t[low]) swap(high, low);
    if (t[high] < t[mid]) swap(high, mid);
    const pivot = t[mid];
    let i = low, j = high, sum = 0;
    while (i <= j) { while (t[i] < pivot) i++; while (t[j] > pivot) j--; if (i <= j) { swap(i, j); i++; j--; } }
    for (let k = low; k <= j; k++) sum += w[k];
    if (had + sum >= need) { high = j; continue; }
    had += sum;
    for (let k = j + 1; k < i; k++) { had += w[k]; if (had >= need) return k; }
    low = i;
  }
  return Math.min(low, size - 1);
}

/**
 * The walk along the corners of the loss. A corner is a line through as many rows as it has numbers (c = d + 1); in the beginning some numbers are held at 0 instead.
 * From a corner one row is let go, the line turns along that edge as long as the loss falls, and the row it meets there takes the free place.
 *   hold[k]  the row in place k, or −1 − j when the number j is held at 0        D  row k: how the numbers change when row k is let go
 */
function walker(Z, t, n, d, shake) {
  const c = d + 1, D = new Float64Array(c * c), hold = new Int32Array(c), theta = new Float64Array(c), r = new Float64Array(n), a = new Float64Array(n), g = new Float64Array(c), held = new Uint8Array(n), x = new Float64Array(c);
  const T = new Float64Array(n), w = new Float64Array(n), id = new Int32Array(n);
  let tau = 0.5, moved = 0;
  const rowAt = (i) => { for (let j = 0; j < d; j++) x[j] = Z[i * d + j]; x[d] = 1; return x; };
  const shaken = (i) => t[i] + shake[i];                   // a hair added to every answer, so that no two rows are met at the same moment
  const along = (dir, out) => { const last = dir[d]; for (let i = 0, p = 0; i < n; i++, p += d) { let s = last; for (let j = 0; j < d; j++) s += dir[j] * Z[p + j]; out[i] = s; } };
  const slopes = () => {
    g.fill(0);
    for (let i = 0, p = 0; i < n; i++, p += d) { if (held[i]) continue; const pull = r[i] < 0 ? tau - 1 : tau; for (let j = 0; j < d; j++) g[j] += pull * Z[p + j]; g[d] += pull; }
  };
  const exact = (answers) => { const out = new Float64Array(c); for (let k = 0; k < c; k++) if (hold[k] >= 0) axpy(answers(hold[k]), D.subarray(k * c, k * c + c), out); return out; };
  const fresh = () => {                                    // everything from the rows that are held, without the rounding of the steps before
    const B = new Float64Array(c * c);
    for (let k = 0; k < c; k++) { if (hold[k] < 0) B[k * c - 1 - hold[k]] = 1; else B.set(rowAt(hold[k]), k * c); }
    const I = inverse(B, c);
    if (I) for (let k = 0; k < c; k++) for (let j = 0; j < c; j++) D[k * c + j] = I[j * c + k];
    theta.set(exact(shaken)); along(theta, r);
    for (let i = 0; i < n; i++) r[i] = held[i] ? 0 : shaken(i) - r[i];
    slopes();
    moved = 0;
  };
  return {
    c, n, hold, theta, r, D,
    /** Begins at the corner that holds these rows. */
    take(list) { held.fill(0); hold.set(list); for (const i of hold) if (i >= 0) held[i] = 1; fresh(); },
    level(now) { tau = now; slopes(); },
    get moved() { return moved; }, fresh,
    /** The edge along which the loss falls fastest: { k, sign, slope }, or null at the best corner. */
    edge() {
      let best = -1e-9, found = null;
      for (let k = 0; k < c; k++) {
        const dir = D.subarray(k * c, k * c + c), u = dot(dir, g), size = Math.sqrt(dot(dir, dir));
        for (const sign of [1, -1]) {
          const slope = -sign * u + (hold[k] < 0 ? 0 : sign > 0 ? 1 - tau : tau), steep = slope / size;
          if (slope < (hold[k] < 0 ? -1e-7 : -1e-9) * (1 + n * 1e-4) && steep < best) { best = steep; found = { k, sign, slope }; }
        }
      }
      return found;
    },
    /** How far to go: { t, row, passed, met(share of the way) }. The slope rises at every row that is met, and where it is no longer below 0 the walk ends. */
    far({ k, sign, slope }) {
      along(D.subarray(k * c, k * c + c), a);
      let size = 0;
      for (let i = 0; i < n; i++) { if (held[i]) continue; const v = sign * a[i]; if (Math.abs(v) > 1e-11 && v * r[i] > 0) { T[size] = r[i] / v; w[size] = Math.abs(v); id[size++] = i; } }
      if (!size) return null;
      const at = reach(T, w, id, size, -slope);
      return { t: T[at], row: id[at], passed: at, a, met: (share) => { let m = 0; for (let q = 0; q < at; q++) if (T[q] <= share * T[at]) m++; return m; } };
    },
    /** Goes there and puts the row in the place of the one that was let go. */
    go({ k, sign }, { t: far, row, passed }) {
      const leave = hold[k], pivot = a[row], D0 = D.slice(k * c, k * c + c), turn = (i, pull) => { const p = i * d; for (let j = 0; j < d; j++) g[j] += pull * Z[p + j]; g[d] += pull; };
      for (let q = 0; q < passed; q++) turn(id[q], r[id[q]] > 0 ? -1 : 1);          // rows that are on the other side now
      turn(row, r[row] < 0 ? 1 - tau : -tau);
      axpy(sign * far, D0, theta);
      for (let i = 0; i < n; i++) r[i] -= sign * far * a[i];
      if (leave >= 0) { held[leave] = 0; r[leave] = -sign * far; turn(leave, sign > 0 ? tau - 1 : tau); }
      held[row] = 1; r[row] = 0; hold[k] = row;
      rowAt(row);
      for (let m = 0; m < c; m++) { const at = D.subarray(m * c, m * c + c); if (m !== k) axpy(-dot(x, at) / pivot, D0, at); }
      for (let j = 0; j < c; j++) D[k * c + j] = D0[j] / pivot;
      moved++;
    },
    /** The numbers of this corner with the answers as they are. */
    here: () => exact((i) => t[i]),
  };
}

/** All three lines by corners. Yields { kind: 'edge' | 'corner' | 'level' | 'rest', … }. Long tables: first on some rows, then on eight times as many, and so on. */
function* corners({ Z, t, n, d, levels, rng, limit = Infinity }) {
  const c = d + 1, shake = new Float64Array(n);
  for (let i = 0; i < n; i++) shake[i] = 1e-9 * (rng.next() - 0.5);
  const sizes = [n];
  while (sizes[0] > Math.max(6000, 60 * c)) sizes.unshift(Math.ceil(sizes[0] / 8));
  const walks = sizes.map((m) => walker(Z, t, m, d, shake)), lines = [null, null, null];
  let first = Int32Array.from({ length: c }, (_, j) => -1 - j), work = 0, count = 0;
  for (let l = 0; l < 3; l++) {
    if (l && levels[l] === levels[l - 1]) { lines[l] = lines[l - 1].slice(); continue; }
    for (let s = 0; s < walks.length; s++) {
      const walk = walks[s];
      if (s || !l) { walk.take(s ? walks[s - 1].hold : first); work += walk.n * c * 3; }
      walk.level(levels[l]);
      if (l && !s) yield { kind: 'level', l, walk };
      for (let checked = false; count < limit;) {
        const edge = walk.edge();
        if (!edge) { if (checked || !walk.moved) break; walk.fresh(); checked = true; continue; }      // once more without rounding
        const far = walk.far(edge);
        if (!far) break;
        if (yield { kind: 'edge', l, walk, edge, far, count }) { lines[l] = walk.here(); return lines; }
        walk.go(edge, far);
        checked = false; count++;
        if (walk.moved >= 100) walk.fresh();
        work += walk.n * c * 2;
        if (yield { kind: work > 4e7 ? 'rest' : 'corner', l, walk, edge, far, count }) { lines[l] = walk.here(); return lines; }
        if (work > 4e7) work = 0;
      }
    }
    lines[l] = walks[walks.length - 1].here();
  }
  return lines;
}

/** All three lines on the rounded loss. Yields { kind: 'bend' | 'narrow' | 'level' | 'rest', … }. */
function* bends({ Z, t, n, d, levels, width }) {
  const c = d + 1, lines = [null, null, null], grad = new Float64Array(c), next = new Float64Array(c), none = new Float64Array(c), H = new Float64Array(c * c), slice = Math.max(64, Math.floor(8e7 / (c * c)));
  let work = 0;
  const widths = [1];
  while (widths[widths.length - 1] > width) widths.push(Math.max(width, widths[widths.length - 1] / 3));
  if (width >= 1) widths[0] = width;
  let theta = new Float64Array(c), count = 0;
  for (let l = 0; l < 3; l++) {
    if (l && levels[l] === levels[l - 1]) { lines[l] = lines[l - 1].slice(); continue; }
    const tau = levels[l];
    theta = theta.slice();
    if (l) yield { kind: 'level', l, theta, h: widths[0], count };
    for (let q = 0; q < widths.length; q++) {
      const h = widths[q], final = q === widths.length - 1;
      if (q) yield { kind: 'narrow', l, theta, h, count };
      for (let round = 0; round < (final ? 40 : 6); round++) {
        let value = 0;
        H.fill(0); grad.fill(0);
        for (let i = 0; i < n; i += slice) { value += roundedAt(Z, t, n, d, tau, h, theta, grad, H, i, Math.min(n, i + slice)) / n; if (i + slice < n && (yield { kind: 'rest', l, theta, h, count })) { lines[l] = theta; return lines; } }
        let most = 0, trace = 0;
        for (let j = 0; j < c; j++) { grad[j] /= n; most = Math.max(most, Math.abs(grad[j])); trace += H[j * c + j] / (n * c); for (let k = j; k < c; k++) H[k * c + j] = H[j * c + k] /= n; }
        if (most < (final ? 1e-10 : 0.03 * h)) break;
        for (let j = 0; j < c; j++) H[j * c + j] += 1e-9 * trace + 1e-9;
        const step = solveSpd(H, grad, c) ?? grad, fall = dot(step, grad);
        if (fall < 1e-14 * (1 + value)) { if (final) axpy(-1, step, theta); break; }      // the loss can't show any smaller step
        let far = 1, now = Infinity;
        for (let k = 0; k < 30; k++, far /= 2) { for (let j = 0; j < c; j++) next[j] = theta[j] - far * step[j]; now = rounded(Z, t, n, d, tau, h, next, none); if (now <= value - 1e-4 * far * fall) break; if (k === 29) now = Infinity; }
        if (!(now <= value)) break;                       // no step lowers it any more: rounding is all that is left
        theta.set(next); count++;
        work += n * (c * c + 60);
        if (yield { kind: 'bend', l, theta, h, count, far, value: now, slope: most, long: work > 5e7 }) { lines[l] = theta; return lines; }
        if (work > 5e7) work = 0;
      }
    }
    lines[l] = theta;
  }
  return lines;
}

/* ── Training ── */
function* train(input) {
  const { X, y, n, d, columns, target, params, way, rng, look, show } = input, levels = levelsOf(params), c = d + 1;
  const S = standardise(X, n, d, way === 'subgradient' ? params.scale : true), long = way === 'corners' && n > Math.max(6000, 60 * c);
  let middle = 0, unit = 0;
  for (let i = 0; i < n; i++) middle += y[i] / n;
  for (let i = 0; i < n; i++) unit += (y[i] - middle) ** 2 / n;
  unit = Math.sqrt(unit) > 1e-12 * Math.max(1, Math.abs(middle)) ? Math.sqrt(unit) : 1;
  const ties = rng.fork('ties'), order = long ? rng.fork('sample').order(n) : null;      // a long table in another order, so that its first rows are a fair sample
  const t = Float64Array.from({ length: n }, (_, i) => (y[order ? order[i] : i] - middle) / unit);
  let Z = S.X;
  if (order) { Z = new Float64Array(n * d); for (let i = 0; i < n; i++) for (let j = 0, p = order[i] * d; j < d; j++) Z[i * d + j] = S.X[p + j]; }
  const job = { Z, t, n, d, levels, S, middle, unit, ties };
  const lines = [0, 1, 2].map(() => new Float64Array(c)), none = new Float64Array(c);
  const state = () => plain(lines, job);
  const fits = lines.map((theta, l) => pinballAt(Z, t, n, d, levels[l], theta, none));
  const values = (slope) => ({ loss: (unit * (fits[0].loss + fits[1].loss + fits[2].loss)) / 3, tau: unit * fits[0].loss, ...(slope === undefined ? {} : { slope }) });
  const measure = (l) => { fits[l] = pinballAt(Z, t, n, d, levels[l], lines[l], none); };
  const paint = look ? painter({ ...input, ...job, rows: order }) : null;
  const begin = look ? {
    phase: 'start', say: `${many(n)} rows. All three lines begin flat, at the mean of ${target}, ${say(middle)}. The loss of the ${percent(levels[0])} line is ${say(unit * fits[0].loss)}.`, eq: 'objective', put: { tau: say(levels[0]), n, J: say(unit * fits[0].loss) },
    views: { ...paint.all(lines, fits, true), series: paint.cost(way === 'smooth' ? 1 : null), ...(way === 'corners' ? { 'series:edge': paint.along(lines[0], null, 0) } : {}) },
  } : { phase: 'start' };
  if (way === 'subgradient') return yield* pulls({ ...job, ...input, X: null, y: null, lines, fits, values, measure, state, paint, begin });

  // how many steps there will be: a short table is solved once before, so that the steps can be counted
  const solve = () => (way === 'corners' ? corners({ ...job, rng: ties.fork('hair') }) : bends({ ...job, width: params.width }));
  let of = 0;
  if (look && n * c <= 2e5) { const dry = solve(); for (let e = dry.next(); !e.done; e = dry.next()) if (e.value.kind !== 'edge' && e.value.kind !== 'rest') of++; of += 1; } else of = way === 'corners' ? 40 * c + 3000 : 400;
  if (yield { ...begin, step: 0, of, values: values() }) return state();
  const near = of < 60, keep = look ? thin(of, near ? 400 : 75) : () => true, walk = solve();
  let step = 0, seen = null, hint = false, start = 0;
  for (;;) {
    const { done, value: e } = walk.next(hint);
    if (done) { if (e) for (let l = 0; l < 3; l++) if (e[l]) lines[l].set(e[l]); break; }
    if (hint) continue;
    const { kind, l } = e, theta = e.walk ? e.walk.theta : e.theta;
    if (kind === 'level') for (let m = l; m < 3; m++) lines[m].set(theta); else lines[l].set(theta);
    if (!look) {
      if (kind === 'rest' || kind === 'level' || e.long) { step = Math.min(of - 1, step + 1); measure(l); hint = yield { phase: kind === 'level' ? 'level' : way === 'corners' ? 'corner' : 'bend', step, of, values: values() }; }
      continue;
    }
    if (kind === 'rest' && way === 'smooth') { hint = yield { phase: 'bend', step, of, values: values() }; continue; }
    if (kind === 'edge') {
      if (!keep(step + 1)) { seen = null; continue; }
      seen = lines[l].slice(); start = unit * fits[l].loss;
      const { edge, far, walk: w } = e, free = w.hold[edge.k], rest = Array.from(w.hold).filter((i, k) => k !== edge.k && i >= 0), shown = rest.slice(0, 200);
      const put = { tau: say(levels[l]) }, curve = paint.along(seen, { dir: w.D.slice(edge.k * c, edge.k * c + c), sign: edge.sign, far: far.t }, l);
      const what = free < 0 ? `${-1 - free === d ? 'The height of the line was held at the mean' : `The weight of ${columns[-1 - free]} was held at 0`} until now` : rest.length === 1 && d === 1 ? 'The line lets go of one of its two rows and turns around the other' : `The line lets go of one of its ${rest.length + 1} rows`;
      hint = yield { phase: 'edge', step, of, say: `${what}. Along this edge the loss of the ${percent(levels[l])} line falls by ${say((-edge.slope * unit) / n)} for each unit of t.`, eq: 'edge', put, values: values(), views: { plane: paint.plane(lines, shown.map((i) => (order ? order[i] : i))), 'series:edge': curve } };
      for (let q = 1; near && !hint && q < 4; q++) {       // the line on its way
        for (let j = 0; j < c; j++) lines[l][j] = seen[j] + edge.sign * (q / 4) * far.t * w.D[edge.k * c + j];
        measure(l);
        const met = far.met(q / 4);
        hint = yield { phase: 'edge', step, of, say: `On the way ${met ? `${many(met)} ${met === 1 ? 'row has' : 'rows have'} changed sides` : 'no row has changed sides yet'}. The loss of the ${percent(levels[l])} line is ${say(unit * fits[l].loss)} here.`, eq: 'edge', put, values: values(), views: { ...paint.all(lines, fits, false, l === 0, shown), 'series:edge': { at: (q / 4) * far.t } } };
      }
      continue;
    }
    step = Math.min(of - 1, step + 1);
    if (kind !== 'level' && !keep(step)) continue;
    const before = way === 'corners' && kind !== 'level' ? start : unit * fits[l].loss;
    measure(l);
    const now = unit * fits[l].loss, views = paint.all(lines, fits, false, l === 0, e.walk ? Array.from(e.walk.hold).filter((i) => i >= 0).slice(0, 200) : null), name = `${percent(levels[l])} line`;
    if (kind === 'level') hint = yield { phase: 'level', step, of, say: `The ${percent(levels[l - 1])} line is ready. The ${name} begins where it lies, and now ${percent(levels[l])} of the rows should be below.`, eq: 'level', put: { tau: say(levels[l]) }, values: values(), views: { ...views, ...(way === 'smooth' ? { series: paint.cost(e.h, l) } : {}) } };
    else if (way === 'corners') hint = yield { phase: 'corner', step, of, say: `It passes ${e.far.passed === 0 ? 'no row' : e.far.passed === 1 ? '1 row' : `${many(e.far.passed)} rows`} and stops at the next one. The loss of the ${name} ${sayPair(before, now)}, ${percent(fits[l].below)} of the rows are below.`, eq: 'corner', put: { tau: say(levels[l]), t: say(e.far.t) }, values: values(), views: { ...views, ...(seen ? { 'series:edge': { at: e.far.t } } : {}) } };
    else if (kind === 'narrow') hint = yield { phase: 'narrow', step, of, say: `The round corner of the loss becomes narrower: h is now ${say(e.h * unit)}. The ${name} starts from where it was.`, eq: 'rounded', put: { h: say(e.h * unit), tau: say(levels[l]) }, values: values(), views: { series: paint.cost(e.h, l) } };
    else hint = yield { phase: 'bend', step, of, say: `A Newton step${e.far < 1 ? `, cut to ${say(e.far)} of its length` : ''}: the loss of the ${name} ${sayPair(before, now)}, ${percent(fits[l].below)} of the rows are below.`, eq: 'newton', put: { h: say(e.h * unit), tau: say(levels[l]) }, values: values(e.slope), views };
  }
  for (let l = 0; l < 3; l++) measure(l);
  const inside = look ? paint.inside(lines) : 0;
  yield look
    ? { phase: 'done', step: of, of, say: `All three lines are ready. ${percent(fits[0].below)} of the rows lie below the ${percent(levels[0])} line, and ${percent(inside)} between the outer two.`, eq: 'objective', put: { J: say(unit * fits[0].loss), tau: say(levels[0]) }, values: values(), views: paint.all(lines, fits, false, true, []) }
    : { phase: 'done', step: of, of, values: values() };
  return state();
}

/* ── Subgradient steps: all three lines at once ── */
function* pulls({ Z, t, n, d, levels, unit, params, lines, fits, values, state, paint, begin, look, target, n: rows }) {
  const { rate, rounds } = params, c = d + 1, grads = lines.map(() => new Float64Array(c)), best = lines.map((v) => v.slice()), low = fits.map((f) => f.loss), heavy = 3 * n * d > 2e5;
  const keep = look ? thin(rounds, 130) : () => true, kept = () => { for (let l = 0; l < 3; l++) lines[l].set(best[l]); return state(); };
  const look2 = () => { for (let l = 0; l < 3; l++) { fits[l] = pinballAt(Z, t, n, d, levels[l], lines[l], grads[l]); if (fits[l].loss <= low[l]) { low[l] = fits[l].loss; best[l].set(lines[l]); } } };
  look2();
  const size = () => Math.sqrt(dot(grads[0], grads[0]));
  if (yield { ...begin, step: 0, of: rounds, values: values(size()) }) return kept();
  for (let round = 1; round <= rounds; round++) {
    const near = look && round <= 3, pace = rate / Math.sqrt(round), before = unit * fits[0].loss;
    if (near) yield { phase: 'pull', step: round - 1, of: rounds, say: `${percent(fits[0].below)} of the rows are below the ${percent(levels[0])} line. Rows above pull it up with ${say(levels[0])}, rows below push it down with ${say(1 - levels[0])}.`, eq: 'slope', put: { tau: say(levels[0]) }, values: values(size()) };
    for (let l = 0; l < 3; l++) axpy(-pace, grads[l], lines[l]);
    look2();
    const over = round === rounds;
    if (!look) { if ((heavy || round % 50 === 0 || over) && (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: values(size()) })) break; continue; }
    if (!(near || keep(round) || over)) continue;
    const now = unit * fits[0].loss;
    if (!over) { if (yield { phase: 'step', step: round, of: rounds, say: `Round ${round}: the loss of the ${percent(levels[0])} line ${sayPair(before, now)}. ${percent(fits[0].below)} of the rows are below it.`, eq: 'step', put: { eta: rate, t: round }, values: values(size()), views: paint.all(lines, fits, false, true) }) break; continue; }
    const state2 = kept();
    for (let l = 0; l < 3; l++) fits[l] = pinballAt(Z, t, n, d, levels[l], lines[l], grads[l]);
    yield { phase: 'done', step: round, of: rounds, say: `After ${round} rounds the best lines seen are kept. The loss of the ${percent(levels[0])} line is ${say(unit * fits[0].loss)}, and ${percent(paint.inside(lines))} of the rows are between the outer two.`, eq: 'objective', put: { J: say(unit * fits[0].loss), tau: say(levels[0]), n: rows }, values: values(size()), views: paint.all(lines, fits, false, true) };
    return state2;
  }
  return kept();
}

// from lines over scaled columns back to the columns and answers as they came
function plain(lines, { S: { mean, scale }, middle, unit, levels, d }) {
  const w = new Float64Array(3 * d), b = new Float64Array(3);
  lines.forEach((theta, l) => { let s = middle + unit * theta[d]; for (let j = 0; j < d; j++) { const v = (unit * theta[j]) / scale[j]; w[l * d + j] = v; s -= v * mean[j]; } b[l] = s; });
  return { d, levels: Float64Array.from(levels), w, b };
}
/** The height of line l (0: τ, 1: lower, 2: upper) for every row. */
function lineAt({ w, b, d }, X, n, l) {
  const out = new Float64Array(n), at = l * d;
  for (let i = 0, p = 0; i < n; i++) { let s = b[l]; for (let j = 0; j < d; j++, p++) s += w[at + j] * X[p]; out[i] = s; }
  return out;
}

/* ── Pictures ── */
// a title begins with a capital; names like y, x1 or pH stay as they are
const titled = (name) => name.replace(/^\p{Ll}(?=\p{Ll})/u, (c) => c.toUpperCase());
function painter({ X, y, Z, t, n, d, columns, target, show, levels, S, middle, unit, rows: order, way, params }) {
  const c = d + 1, i = show[0], rows = someRows(n, 1200), place = new Map(Array.from(rows, (r, k) => [r, k])), x = Float64Array.from(rows, (r) => X[r * d + i]), real = Float64Array.from(rows, (r) => y[r]);
  const box = fitTo({ x, y: real }, { air: 0.04 }), tones = ['main', 'a', 'c'], names = levels.map((v) => `${percent(v)} line`), { mean, scale } = S;
  const ends = (theta) => { let rest = middle + unit * theta[d]; for (let j = 0; j < d; j++) if (j !== i) rest += (unit * theta[j] * (columnMean(j) - mean[j])) / scale[j]; const at = (v) => rest + (unit * theta[i] * (v - mean[i])) / scale[i]; return [[box.x0, at(box.x0)], [box.x1, at(box.x1)]]; };
  const columnMean = way === 'subgradient' && !params.scale ? (() => { const m = standardise(X, n, d).mean; return (j) => m[j]; })() : (j) => mean[j];
  const land = landscape({ Z, t, n, d, tau: levels[0], unit, show, columns, scaled: way !== 'subgradient' || params.scale });
  const height = (theta, r) => { let s = theta[d]; for (let j = 0; j < d; j++) s += (theta[j] * (X[r * d + j] - mean[j])) / scale[j]; return middle + unit * s; };
  const cost = someRows(n, 1500);
  const self = {
    plane(lines, lit = null, whole = false) {
      const side = Uint8Array.from(rows, (r, k) => (real[k] < height(lines[1], r) ? 0 : real[k] > height(lines[2], r) ? 2 : 1));
      return { ...(whole ? { axes: { x: columns[i], y: target }, title: d > 1 ? `${titled(target)} against ${columns[i]}, other columns at their mean` : `${titled(target)} against ${columns[i]}` } : {}), points: { ...(whole ? { x, y: real } : {}), c: side }, lines: [1, 2, 0].map((l) => ({ points: ends(lines[l]), tone: tones[l], label: names[l] })), ...(lit ? { lit: lit.map((r) => place.get(r)).filter((k) => k !== undefined) } : {}) };
    },
    bars: (fits) => ({ title: 'Rows below each line', limit: 1, items: [1, 0, 2].map((l) => ({ label: names[l], value: fits[l].below, tone: tones[l] })) }),
    all(lines, fits, whole = false, first = true, lit = null) {
      const views = { plane: self.plane(lines, lit?.map((r) => (order ? order[r] : r)), whole), bars: self.bars(fits) };
      if (whole || first) { land.add(lines[0]); Object.assign(views, { surface: land.surface(whole), flow: land.flow(whole) }); }
      return views;
    },
    /** What an error costs: the sharp corner, and the round one of width h. */
    cost(h, l = 0) {
      const size = 61, xs = Float64Array.from({ length: size }, (_, k) => unit * 2 * ((2 * k) / (size - 1) - 1)), sharp = (v) => xs.map((r) => (r < 0 ? (v - 1) * r : v * r));
      return { title: 'What one error costs', x: xs, axes: { x: `${target} minus the line`, y: 'cost' }, lines: h === null ? [1, 0, 2].map((m) => ({ label: names[m], y: sharp(levels[m]), tone: tones[m] })) : [{ label: names[l], y: sharp(levels[l]), tone: 'quiet', dash: true }, { label: 'with a round corner', y: xs.map((r) => { const q = r / (h * unit); return levels[l] * r + h * unit * (Math.max(0, -q) + Math.log1p(Math.exp(-Math.abs(q)))); }), tone: tones[l] }] };
    },
    /** The loss along an edge, from this corner to a little behind the next one. */
    along(theta, edge, l) {
      const size = 41, m = cost.length, r = new Float64Array(m), a = new Float64Array(m), far = edge ? edge.far * 1.8 : 1, xs = Float64Array.from({ length: size }, (_, k) => (far * k) / (size - 1));
      for (let q = 0; q < m; q++) { const p = cost[q] * d; let s = t[cost[q]] - theta[d], v = edge ? edge.dir[d] : 0; for (let j = 0; j < d; j++) { s -= theta[j] * Z[p + j]; if (edge) v += edge.dir[j] * Z[p + j]; } r[q] = s; a[q] = edge ? v * edge.sign : 0; }
      const ys = xs.map((v) => { let s = 0; for (let q = 0; q < m; q++) { const e = r[q] - v * a[q]; s += e < 0 ? (levels[l] - 1) * e : levels[l] * e; } return (unit * s) / m; });
      return { title: 'The loss along this edge', x: xs, axes: { x: 't, the way along the edge', y: `loss of the ${names[l]}` }, lines: [{ label: 'loss', y: ys, tone: tones[l] }], at: 0 };
    },
    inside(lines) { let k = 0; for (let r = 0; r < n; r++) if (y[r] >= height(lines[1], r) - 1e-9 * unit && y[r] <= height(lines[2], r) + 1e-9 * unit) k++; return k / n; },
  };
  return self;
}

/** The loss of the τ line over two of its numbers with the others at their best, the path of the steps, and the curve that follows the slope without steps. */
function landscape({ Z, t, n, d, tau, unit, show, columns, scaled }) {
  const c = d + 1, rows = someRows(n, 1500), m = rows.length, a = d > 1 ? show[0] : 0, b = d > 1 && show[1] !== show[0] ? show[1] : d, own = new Float64Array(m * d), ans = Float64Array.from(rows, (r) => t[r]);
  for (let q = 0; q < m; q++) for (let j = 0; j < d; j++) own[q * d + j] = Z[rows[q] * d + j];
  let seed = 7;
  const walk = corners({ Z: own, t: ans, n: m, d, levels: [tau, tau, tau], rng: { next: () => (seed = (seed * 16807) % 2147483647) / 2147483647 }, limit: 3000 });
  let e = walk.next();
  while (!e.done) e = walk.next();
  const goal = e.value[0] ?? new Float64Array(c), u = new Float64Array(m), v = new Float64Array(m), rest = new Float64Array(m);
  for (let q = 0; q < m; q++) { const p = q * d; u[q] = own[p + a]; v[q] = b === d ? 1 : own[p + b]; let s = ans[q] - (b === d ? 0 : goal[d]); for (let j = 0; j < d; j++) if (j !== a && j !== b) s -= goal[j] * own[p + j]; rest[q] = s; }
  const height = (f, g) => { let s = 0; for (let q = 0; q < m; q++) { const r = rest[q] - f * u[q] - g * v[q]; s += r < 0 ? (tau - 1) * r : tau * r; } return (unit * s) / m; };
  const slope = (f, g) => { let p = 0, q2 = 0; for (let q = 0; q < m; q++) { const r = rest[q] - f * u[q] - g * v[q], pull = r < 0 ? tau - 1 : tau; p += pull * u[q]; q2 += pull * v[q]; } return [p / m, q2 / m]; };
  const curve = [[0, 0]], wide = Math.max(1e-9, u.reduce((s, x) => Math.max(s, Math.abs(x)), 0)), dt = 0.04 / Math.max(1, (wide / 4) ** 2);
  for (let k = 0, f = 0, g = 0; k < 800; k++) { const [p, q] = slope(f, g); f += dt * p; g += dt * q; if (k % 10 === 9) curve.push([f, g]); }
  const reach2 = Math.max(0.6, 1.3 * Math.abs(goal[a]) + 0.2, 1.3 * Math.abs(goal[b]) + 0.2), box = fitTo([curve, [[goal[a] - reach2 * 0.7, goal[b] - reach2 * 0.7], [goal[a] + reach2 * 0.7, goal[b] + reach2 * 0.7]]], { air: 0.05 });
  const x = [box.x0, box.x1], yy = [box.y0, box.y1], name = (j) => (j === d ? 'height b, scaled' : `weight of ${columns[j]}${scaled ? ', scaled' : ''}`), axes = { x: name(a), y: name(b) };
  const inside = (s, [l, h]) => Math.min(h, Math.max(l, s)), path = [];
  return {
    add(theta) { const p = [inside(theta[a], x), inside(theta[b], yy)], old = path[path.length - 1]; if (!old || old[0] !== p[0] || old[1] !== p[1]) path.push(p); },
    surface: (whole) => ({ ...(whole ? { ...surfaceOf(height, { x, y: yy }), axes, title: `The loss of the ${percent(tau)} line`, others: [{ label: 'without steps', path: curve }] } : {}), at: path[path.length - 1], path: path.slice() }),
    flow: (whole) => ({ ...(whole ? { x, y: yy, axes, title: 'Which way the rows pull', arrows: flowOf(slope, { x, y: yy }) } : {}), at: path[path.length - 1], paths: [{ points: curve, tone: 'quiet', label: 'without steps', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] }),
  };
}

/* ── In pieces: rows that never lie in memory together ──
   corners      each piece is solved exactly on its own, and the lines of all pieces are averaged by their rows
   smooth       one pass adds up slope and bend of the round loss, then comes one Newton step; the corner becomes narrower from pass to pass
   subgradient  64 rows decide each step, and the last lines on the way are averaged, so the shaking goes */
const stream = {
  passes: ({ way }) => (way === 'corners' ? [1, 1] : way === 'smooth' ? [6, 20, 10] : [1, 20, 3]),
  exact: false,
  rows: ({ d, way }) => { const c = d + 1; return [1, way === 'corners' ? Math.round(Math.max(10 * c, Math.min(4096, 6e6 / (c * c)))) : way === 'smooth' ? Math.max(64, Math.min(16384, Math.floor(8e7 / (c * c)))) : 8192]; },
  begin({ d, columns, target, params, way, stats, look, show, sample }) {
    const c = d + 1, on = way !== 'subgradient' || params.scale, zero = () => [0, 1, 2].map(() => new Float64Array(c));
    const S = { mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1) };
    const s = { d, way, S, levels: levelsOf(params), middle: stats.target.mean, unit: stats.target.scale, lines: zero(), n: 0, t: 0, rate: params.rate, width: params.width };
    if (way === 'smooth') { s.grads = zero(); s.H = [0, 1, 2].map(() => new Float64Array(c * c)); }
    if (way === 'subgradient') s.mean = zero();
    if (look && sample?.n) { const { Z, t } = shrink(sample, s); s.paint = painter({ ...s, X: sample.X, y: sample.y, Z, t, n: sample.n, columns, target, show, rows: null, params }); }
    return s;
  },
  first(s, { rows }) {
    const flat = s.lines.map(() => ({ below: 0.5 }));
    return { phase: 'start', values: {}, say: `${many(rows)} rows come piece by piece. All three lines begin flat, at the mean.`, ...(s.paint ? { views: { ...s.paint.all(s.lines, flat, true), series: s.paint.cost(s.way === 'smooth' ? 1 : null) } } : {}) };
  },
  piece(s, { X, y, n }, { look, rng, pass, passes, last }) {
    const { d, levels, unit, way } = s, c = d + 1, { Z, t } = shrink({ X, y, n }, s), none = new Float64Array(c);
    const ahead = way === 'subgradient' ? s.mean : s.lines, fits = n ? ahead.map((theta, l) => pinballAt(Z, t, n, d, levels[l], theta, none)) : null;       // before anything is learned from these rows
    const out = { phase: way === 'corners' ? 'corner' : way === 'smooth' ? 'bend' : 'step' };
    let h = 0;
    s.n += n;
    if (way === 'corners' && n) {
      const walk = corners({ Z, t, n, d, levels, rng });
      let e = walk.next();
      while (!e.done) e = walk.next();
      e.value.forEach((theta, l) => { for (let j = 0; j < c; j++) s.lines[l][j] += ((theta[j] - s.lines[l][j]) * n) / s.n; });
    }
    if (way === 'smooth') {
      h = Math.max(s.width, s.width ** Math.min(1, pass / Math.max(1, passes - 3)));
      if (n) for (let l = 0; l < 3; l++) roundedAt(Z, t, n, d, levels[l], h, s.lines[l], s.grads[l], s.H[l]);
      if (last) jump(s);
    }
    if (way === 'subgradient' && n) {
      const order = rng.order(n), size = Math.min(n, 64), A = new Float64Array(size * d), a = new Float64Array(size);
      for (let from = 0; from < n; from += size) {
        const m = Math.min(size, n - from);
        for (let i = 0; i < m; i++) { const q = order[from + i]; a[i] = t[q]; for (let j = 0; j < d; j++) A[i * d + j] = Z[q * d + j]; }
        s.t++;
        for (let l = 0; l < 3; l++) { pinballAt(A, a, m, d, levels[l], s.lines[l], none); axpy(-s.rate / Math.sqrt(s.t), none, s.lines[l]); for (let j = 0; j < c; j++) s.mean[l][j] += ((s.lines[l][j] - s.mean[l][j]) * 4) / (s.t + 3); }
      }
    }
    if (!fits && look) out.say = way === 'smooth' && last ? `Pass ${pass + 1}: all rows are in, and each line takes its Newton step.` : 'All rows of this part are held back for the test, so there is nothing new to learn from.';
    if (!fits) return out;
    out.values = { loss: (unit * (fits[0].loss + fits[1].loss + fits[2].loss)) / 3, tau: unit * fits[0].loss };
    if (!look) return out;
    const name = `${percent(levels[0])} line`, cost = say(out.values.tau);
    Object.assign(out, way === 'corners' ? { say: `These ${many(n)} rows are solved exactly on their own. The lines are now the mean over ${many(s.n)} rows. The ${name} had a loss of ${cost} on the newest rows.`, eq: 'objective', put: { n: many(s.n), tau: say(levels[0]) } }
      : way === 'smooth' ? { say: `Pass ${pass + 1}: ${last ? 'all rows are in, and each line takes its Newton step.' : 'slope and bend of these rows are added up.'} The loss of the ${name} is ${cost} here.`, eq: 'newton', put: { h: say(h * unit), tau: say(levels[0]) } }
        : { say: `Pass ${pass + 1}: ${many(s.t)} steps so far, each on 64 rows. The ${name} had a loss of ${cost} on the newest rows.`, eq: 'step', put: { eta: s.rate, t: s.t } });
    if (s.paint) out.views = { ...s.paint.all(way === 'subgradient' ? s.mean : s.lines, fits), ...(way === 'smooth' ? { series: s.paint.cost(h) } : {}) };
    return out;
  },
  end(s) {
    if (s.way === 'smooth' && !s.t && s.n) jump(s);                        // stopped in the first pass: the step that the rows so far ask for
    return plain(s.way === 'subgradient' ? s.mean : s.lines, s);
  },
  keep: ({ paint, S, levels, ...s }) => s,
  back: (kept, context) => ({ ...stream.begin(context), ...kept }),
};
/** All rows of a pass are added up, and each line takes its Newton step. */
function jump(s) {
  const c = s.d + 1, rows = s.n - s.t;
  for (let l = 0; l < 3; l++) {
    const g = s.grads[l], H = s.H[l];
    let trace = 0;
    for (let j = 0; j < c; j++) { g[j] /= rows; trace += H[j * c + j] / (rows * c); for (let k = j; k < c; k++) H[k * c + j] = H[j * c + k] /= rows; }
    for (let j = 0; j < c; j++) H[j * c + j] += 1e-9 * trace + 1e-9;
    const step = solveSpd(H, g, c) ?? g, size = Math.sqrt(dot(step, step));
    axpy(-Math.min(1, 3 / (size || 1)), step, s.lines[l]);
    g.fill(0); H.fill(0);
  }
  s.t = s.n;
}
// columns and answers on the scales of the whole file
function shrink({ X, y, n }, { S: { mean, scale }, middle, unit, d }) {
  const Z = new Float64Array(n * d), t = new Float64Array(n);
  for (let i = 0, p = 0; i < n; i++) { for (let j = 0; j < d; j++, p++) Z[p] = (X[p] - mean[j]) / scale[j]; t[i] = (y[i] - middle) / unit; }
  return { Z, t };
}

export default {
  slug: 'quantile-regression',
  task: 'regression',
  needs: { y: 'number', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'tau', label: 'Share of rows below the line', sign: '\\tau', kind: 'number', min: 0.05, max: 0.95, step: 0.01, def: 0.5, say: '0.5 gives the line through the middle, 0.9 a line with nine of ten rows below it.' },
    { id: 'band', label: 'Share between the outer lines', kind: 'number', min: 0, max: 0.98, step: 0.02, def: 0.8, say: 'Two more lines are learned, with this share of the rows between them.' },
    { id: 'width', label: 'Width of the round corner', sign: 'h', kind: 'number', min: 0.001, max: 1, step: 0.001, def: 0.02, log: true, ways: ['smooth'], say: 'In deviations of the answer. Small is close to the real loss, large is smooth.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 10, step: 0.01, def: 1, log: true, ways: ['subgradient'], say: 'Length of the first step. Later steps are divided by the root of the round.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 2000, step: 5, def: 300, ways: ['subgradient'], say: 'How many times all rows are seen.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, ways: ['subgradient'], say: 'Every column gets mean 0 and deviation 1 before the steps.' },
  ],
  ways: [
    { id: 'corners', label: 'From corner to corner', say: 'The simplex method: the line always lies on rows, and it lets go of one after the other.' },
    { id: 'smooth', label: 'Newton on a round loss', say: 'The sharp corner of the loss is rounded, and the rounding shrinks step by step.' },
    { id: 'subgradient', label: 'Subgradient steps', say: 'Rows above pull, rows below push, and the line moves a little each round.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const c = d + 1, pictures = look ? 6e7 + 1500 * 2200 * 4 + 300 * 1500 * 41 * 2 + 1200 * c * 300 : 0, seen = look ? 8e6 + 1500 * c * 8 : 0;
    // corners: about 30 corners for each number of a line (measured from 1 to 80 columns), and one pass over the rows for each corner
    const ops = way === 'corners' ? (30 * Math.min(c, n) + 30) * (1.25 * n * (3 * c + 40) + 8 * c * c) * (look && n * c <= 2e5 ? 2 : 1) + 60 * c * c * c
      : way === 'smooth' ? 60 * (n * (0.9 * c * c + 14 * c + 120) + c * c * c) * (look && n * c <= 2e5 ? 2 : 1) : params.rounds * 3.6 * n * (3 * c + 8);
    return { ops: ops + 40 * n * c + pictures + 2e5, bytes: 8 * (n * d * (way === 'corners' && n > 6000 ? 2 : 1) + 12 * n + 8 * c * c) + 2e6 + seen };
  },
  grads: ({ X, y, n, d, rng, params }) => [
    { name: 'the round loss', start: Float64Array.from({ length: d + 1 }, () => rng.normal()), f: (theta, grad) => rounded(X, y, n, d, params.tau, 0.3, theta, grad) },
    { name: 'the pinball loss away from its corners', start: Float64Array.from({ length: d + 1 }, () => rng.normal()), f: (theta, grad) => pinballAt(X, y, n, d, params.tau, theta, grad).loss },
  ],
  train,
  predict: (state, X, n) => lineAt(state, X, n, 0),
  score(state, { X, y, n }) {
    const [mid, low, high] = [0, 1, 2].map((l) => lineAt(state, X, n, l)), tau = state.levels[0];
    let sum = 0, inside = 0;
    for (let i = 0; i < n; i++) { const r = y[i] - mid[i], air = 1e-9 * (1 + Math.abs(y[i])); sum += r < 0 ? (tau - 1) * r : tau * r; if (y[i] >= low[i] - air && y[i] <= high[i] + air) inside++; }
    return n ? { pinball: sum / n, inside: inside / n } : {};
  },
  scoreNames: { pinball: { label: 'Pinball loss', better: 'down', form: 'number' }, inside: { label: 'Rows between the outer lines', better: 'up', form: 'percent' } },
  save: ({ d, levels, w, b }) => ({ d, levels: Array.from(levels), w: Array.from(w), b: Array.from(b) }),
  load: ({ d, levels, w, b }) => ({ d, levels: Float64Array.from(levels), w: Float64Array.from(w), b: Float64Array.from(b) }),
  stream,
};
