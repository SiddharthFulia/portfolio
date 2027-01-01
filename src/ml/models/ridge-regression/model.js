// Ridge regression: least squares with a penalty on the squares of the weights. Columns that say the same share their weight instead of fighting over it.
// Four ways: one system of equations, the directions of the table one by one, gradient descent, and descent without any penalty that is stopped early.
import { backward, cholesky, dot, eigSym, forward } from '../../core/linalg.js';
import { say, sayPair, thin } from '../../core/fit.js';
import { closest, fitOf, gatherRows, load, painterOf, partsOf, penaltyOf, plain, predict, pullOf, save, short, streamOf, sumsOf } from '../_shrink/shrink.js';
import { gradsOf } from '../_shrink/net.js';

/** G + λI, positive definite as soon as λ is above 0. */
function lifted({ G, d }, lambda) { const H = Float64Array.from(G); for (let j = 0; j < d; j++) H[j * d + j] += lambda; return H; }
/** Σ factor(s_k)·(v_k·c)·v_k over the directions of the table. */
function along({ values, vectors }, c, factor, upTo = c.length) {
  const d = c.length, w = new Float64Array(d);
  for (let k = 0; k < upTo; k++) { const f = factor(Math.max(0, values[k])) * dot(vectors.subarray(k * d, k * d + d), c); for (let j = 0; j < d; j++) w[j] += f * vectors[k * d + j]; }
  return w;
}
const none = (s) => s < 1e-10;                            // a direction without spread says nothing about y

/** table: what sumsOf().table() gave, when the rows were added up before. Then the run begins with the first round, unwatched. */
function* train(input, table = null) {
  const { X, y, n, d, columns, target, params, way, show, look } = input, lambda = params.strength, zero = new Float64Array(d);
  const parts = partsOf(n, d, look), walks = way === 'descent' || way === 'stopped', of = parts + (way === 'cholesky' ? 2 * d + 3 : way === 'svd' ? d + 2 : params.rounds);
  const name = (j) => short(columns[j]), numbers = (P, w, q = pullOf(P, w)) => { const penalty = penaltyOf(w, 0, lambda); return { loss: fitOf(P, w, q) + (way === 'stopped' ? 0 : penalty), penalty }; };
  let paint = null, E = null, kept = null, goal = null;

  if (look) {
    // the pictures show the goal from the beginning, so it is worked out before
    const sums = sumsOf(d, { mean: zero.map((_, j) => X[j]), scale: zero.map(() => 1) });
    sums.add(X, y, n);
    const P = sums.table(params.scale);
    E = eigSym(P.G, d);
    goal = along(E, P.c, (s) => 1 / (s + lambda));
    const lambdas = Array.from({ length: 49 }, (_, k) => 100 * 1e-6 ** (k / 48)), W = lambdas.map((l) => along(E, P.c, (s) => 1 / (s + l)));
    const plus = way === 'stopped' ? 0 : lambda, end = way === 'stopped' ? 1 / lambda : 12 / (Math.max(0, E.values[d - 1]) + lambda);
    // the flow is known exactly: along each direction the way to the goal shrinks like exp(−(s + λ)t)
    const flow = Array.from({ length: 81 }, (_, k) => along(E, P.c, (s) => { const a = s + plus, t = end * (k / 80) ** 3; return a * t < 1e-8 ? t : -Math.expm1(-a * t) / a; }));
    paint = painterOf({ P, X, y, n, d, columns, target, show, lambda, mix: 0, goal, path: { x: lambdas.map((l) => -Math.log10(l)), W, lambdas }, flow, flowName: way === 'stopped' ? 'the flow without penalty' : 'the gradient flow' });
    const inPlay = Math.min(d, 16), D = E, full = Array.from({ length: inPlay }, (_, k) => dot(E.vectors.subarray(k * d, k * d + d), P.c));
    kept = (w) => ({ title: d > 16 ? `Share kept, 16 of ${d} directions` : 'Share kept of each direction', limit: 1, items: full.map((c, k) => { const s = D.values[k], own = dot(D.vectors.subarray(k * d, k * d + d), w); return { label: `${k + 1}, spread ${none(s) ? 0 : say(s, 2)}`, value: none(s) || Math.abs(c) < 1e-12 ? 0 : Math.max(0, Math.min(1, (own * s) / c)), tone: 'c' }; }) });
    const views = { ...paint.all(zero), 'bars:kept': kept(zero) };
    if (yield { phase: 'start', step: 0, of, say: `${target} and its ${d === 1 ? 'column' : `${d} columns`} get mean 0 and deviation 1. Without weights the loss is ${say(0.5 * P.yy)}.`, eq: 'objective', put: { J: say(0.5 * P.yy), lambda }, values: numbers(P, zero), views }) return plain(P, zero);
  } else if (!table && (yield { phase: 'start', step: 0, of, values: { loss: 0.5, penalty: 0 } })) { const s = sumsOf(d, { mean: zero, scale: zero.map(() => 1) }); s.add(X, y, Math.min(n, 1000)); return plain(s.table(true), zero); }

  const { P, step: read, over } = table ? { P: table, step: 0 } : yield* gatherRows(input, { of, parts, loss: { loss: 0.5, penalty: 0 } }, (rows, sums) => {
    const Q = sums.table(params.scale), [a, b, r] = closest(Q);
    return { say: rows < 2 || d < 2 ? `${rows} of ${n} rows are in the table of products.` : `${rows} of ${n} rows are in the table. The closest pair is ${name(a)} and ${name(b)}, correlation ${say(r)}.`, eq: 'table', put: { n: rows }, views: { matrix: paint.alike(Q) } };
  });
  const { c } = P, exact = () => { const L = cholesky(lifted(P, lambda), d); return L ? backward(L, forward(L, c, d), d) : along(E ?? eigSym(P.G, d), c, (s) => 1 / (s + lambda)); };
  if (over) return plain(P, exact());
  if (look) goal = exact();
  E = null;                                                                // from here on watched and unwatched runs count with the same bits
  if (way === 'cholesky') return yield* solved();
  if (way === 'svd') return yield* directions();
  return yield* downhill();

  function pictures(w) { return { ...paint.now(w), 'bars:kept': kept(w) }; }
  function free() { let s = 0; for (const v of (E ??= eigSym(P.G, d)).values) s += Math.max(0, v) / (Math.max(0, v) + lambda); return s; }

  /* ── (G + λI)·w = c as a triangle times its mirror image ── */
  function* solved() {
    if (!look) { const w = exact(); yield { phase: 'done', step: of, of, values: numbers(P, w) }; return plain(P, w); }
    const H = lifted(P, lambda), L = cholesky(H, d), m = Math.min(d, 13), names = columns.slice(0, m), keep = thin(d, 40);
    const matrix = (upTo, lit) => { const v = new Float64Array(m * m); for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) v[a * m + b] = a < upTo ? (b <= a ? L[a * d + b] : 0) : H[a * d + b]; return { title: upTo ? 'The triangle' : 'The lifted table', rows: m, cols: m, values: v, rowNames: names, colNames: names, numbers: m <= 8, lit }; };
    if (yield { phase: 'lift', step: read + 1, of, say: `λ = ${say(lambda)} is added on the diagonal: ${say(P.G[0])} becomes ${say(H[0])}. Now the table can always be solved.`, eq: 'solve', put: { lambda }, values: numbers(P, zero), views: { matrix: matrix(0, Array.from({ length: m }, (_, j) => [j, j])) } }) return plain(P, goal);
    const w = new Float64Array(d);
    if (L) {
      for (let i = 0; i < d; i++) if (i === d - 1 || keep(i)) {
        if (yield { phase: 'triangle', step: read + 2 + i, of, say: i === 0 ? `Row 1 of the triangle is the root of ${say(H[0])}: ${say(L[0])}.` : `Row ${i + 1}: what ${name(i)} has in common with the rows above is taken out. The root of what is left is ${say(L[i * d + i])}.`, eq: 'triangle', put: { i: i + 1, L_ii: say(L[i * d + i]) }, values: numbers(P, zero), views: { matrix: matrix(i + 1, i < m ? Array.from({ length: i + 1 }, (_, j) => [i, j]) : null) } }) return plain(P, goal);
      }
      const z = forward(L, c, d), answer = backward(L, z, d);
      if (yield { phase: 'solve', step: read + d + 2, of, say: `From above: the triangle turns the pulls of ${target} into ${d} number${d === 1 ? '' : 's'}, the first is ${say(z[0])}.`, eq: 'back', put: { i: 1, z_i: say(z[0]) }, values: numbers(P, zero), views: { matrix: { lit: null } } }) return plain(P, goal);
      for (let i = d - 1; i >= 0; i--) {
        w[i] = answer[i];
        paint.add(w);
        if (i && !keep(d - 1 - i)) continue;
        if (yield { phase: 'solve', step: read + 2 * d + 2 - i, of, say: `From below: row ${i + 1} has one unknown left, the weight of ${name(i)} is ${say(w[i])}.`, eq: 'back', put: { i: i + 1, w_i: say(w[i]) }, values: numbers(P, w), views: { ...pictures(w), matrix: { lit: i < m ? [[i, i]] : null } } }) return plain(P, goal);
      }
    }
    const now = numbers(P, goal);
    yield { phase: 'done', step: of, of, say: `All weights are known, the loss is ${say(now.loss)}. Of ${d} direction${d === 1 ? '' : 's'} the penalty leaves ${say(free())} free.`, eq: 'freedom', put: { '\\mathrm{df}': say(free()) }, values: now, views: { ...pictures(goal), matrix: { lit: null } } };
    return plain(P, goal);
  }

  /* ── direction by direction ── */
  function* directions() {
    E ??= eigSym(P.G, d);
    const answer = along(E, c, (s) => 1 / (s + lambda));
    if (!look) { yield { phase: 'done', step: of, of, values: numbers(P, answer) }; return plain(P, answer); }
    const { values, vectors } = E, m = Math.min(d, 13), all = values.reduce((a, b) => a + Math.max(0, b), 0) || 1, keep = thin(d, 60);
    const V = new Float64Array(m * m);
    for (let k = 0; k < m; k++) V.set(vectors.subarray(k * d, k * d + m), k * m);
    if (yield { phase: 'directions', step: read + 1, of, say: d === 1 ? 'One column is one direction.' : `${d} directions at right angles. The first holds ${say((100 * Math.max(0, values[0])) / all)} % of the spread of the rows, the last ${say((100 * Math.max(0, values[d - 1])) / all)} %.`, eq: 'directions', put: { k: 1, s_k: say(values[0]) }, values: numbers(P, zero), views: { matrix: { title: 'The directions', rows: m, cols: m, values: V, rowNames: Array.from({ length: m }, (_, k) => `direction ${k + 1}`), colNames: columns.slice(0, m), numbers: m <= 8, lit: null } } }) return plain(P, zero);
    for (let k = 0; k < d; k++) {
      const w = along(E, c, (s) => 1 / (s + lambda), k + 1), s = Math.max(0, values[k]), share = s / (s + lambda);
      paint.add(w);
      if (k < d - 1 && !keep(k)) continue;
      if (yield { phase: 'shrink', step: read + 2 + k, of, say: none(s) ? `Direction ${k + 1} has no spread. The rows say nothing about it, so nothing of it is kept.` : `Direction ${k + 1} has the spread ${say(s)}: ${say(s)} / (${say(s)} + ${say(lambda)}) = ${say(share)} of its share is kept.`, eq: 'shrink', put: { k: k + 1, s_k: say(s), lambda, f_k: say(share) }, values: numbers(P, w), views: { ...pictures(w), matrix: { lit: k < m ? Array.from({ length: m }, (_, j) => [k, j]) : null } } }) return plain(P, w);
    }
    const now = numbers(P, answer);
    yield { phase: 'done', step: of, of, say: `All directions are in, the loss is ${say(now.loss)}. The kept shares add up to ${say(free())} of ${d}.`, eq: 'freedom', put: { '\\mathrm{df}': say(free()) }, values: now, views: { ...pictures(answer), matrix: { lit: null } } };
    return plain(P, answer);
  }

  /* ── downhill, with the penalty to the end or without it to the time 1/λ ── */
  function* downhill() {
    const early = way === 'stopped', plus = early ? 0 : lambda, bend = Math.max(1e-12, (E ??= eigSym(P.G, d)).values[0]) + plus, most = params.rounds, want = 1 / lambda;
    // the last step of the stopped way shall end exactly at the time 1/λ, so the steps are made a little shorter
    const whole = early ? Math.max(1, Math.ceil((want * bend) / params.length)) : 0, eta = early ? want / whole : params.length / bend, last = early ? Math.min(most, whole) : most;
    const heavy = Math.max(1, Math.min(200, Math.ceil(2e7 / (d * d)))), first = 0.5 * P.yy + 1e-300;
    const pullAt = (w, out) => { pullOf(P, w, out); for (let j = 0; j < d; j++) out[j] -= plus * w[j]; return out; };
    let keep = () => true, w = new Float64Array(d), q = pullAt(w, new Float64Array(d)), best = Infinity, good = w;
    const slopeOf = (v) => Math.sqrt(dot(v, v)), small = 1e-8 * slopeOf(q);
    if (look) { let rounds = last; if (!early) { const u = new Float64Array(d), p = pullAt(u, new Float64Array(d)); for (let r = 1; r <= last; r++) { for (let j = 0; j < d; j++) u[j] += eta * p[j]; pullAt(u, p); if (!(slopeOf(p) > small) || slopeOf(p) > 1e8) { rounds = r; break; } } } keep = thin(rounds, 110); }
    for (let round = 1; round <= last; round++) {
      let j = 0;
      for (let k = 1; k < d; k++) if (Math.abs(q[k]) > Math.abs(q[j])) j = k;
      const old = w[j], slope = -q[j], next = Float64Array.from(w, (v, k) => v + eta * q[k]);
      w = next;
      pullAt(w, q);
      const now = numbers(P, w), lost = !(now.loss < 1e6 * first), over = lost || round === last || !(slopeOf(q) > small), step = read + round;
      if (!lost && (early || now.loss <= best)) { best = now.loss; good = w; }
      if (!look) { if (over || round % heavy === 0) if (yield { phase: over ? 'done' : 'step', step, of, values: lost ? numbers(P, good) : now }) break; if (over) break; continue; }
      if (!lost) paint.add(w);
      if (over) {
        const away = Math.max(...good.map((v, k) => Math.abs(v - goal[k])));
        const tell = lost ? 'The steps are too long, the loss grows instead of falling. The best weights so far are kept.'
          : early ? (round === whole ? `Time ${say(want)} = 1/λ is reached after ${round === 1 ? '1 round' : `${round} rounds`}. No weight is more than ${say(away, 2)} away from ridge.` : `${round === 1 ? 'The only round is' : `The ${round} rounds are`} used up at time ${say(round * eta)} of ${say(want)}. The weights are still shorter than they should be.`)
            : `After ${round === 1 ? '1 round' : `${round} rounds`} the loss is ${say(now.loss)} and no weight is more than ${say(away, 2)} away from the exact answer.`;
        yield { phase: 'done', step, of, say: tell, eq: early ? 'early' : 'objective', put: early ? { t: say(round * eta), lambda } : { J: say(now.loss), lambda }, values: lost ? numbers(P, good) : now, views: pictures(good) };
        break;
      }
      if (round > 3 && !keep(round)) continue;
      if (yield { phase: 'step', step, of, say: early ? `Time ${say(round * eta)} of ${say(want)}: the slope for ${name(j)} is ${say(slope)}, its weight ${sayPair(old, w[j])}.` : `Round ${round}: the steepest slope is ${say(slope)}, for ${name(j)}. Its weight ${sayPair(old, w[j])}.`, eq: early ? 'early' : 'step', put: early ? { t: say(round * eta), eta: say(eta) } : { j: j + 1, eta: say(eta), g_j: say(slope), w_j: say(w[j]) }, values: now, views: pictures(w) }) break;
    }
    return plain(P, good);
  }
}

const stream = streamOf({
  mixOf: () => 0,
  now(P, { strength }) {
    const L = cholesky(lifted(P, strength), P.d), w = L ? backward(L, forward(L, P.c, P.d), P.d) : along(eigSym(P.G, P.d), P.c, (s) => 1 / (s + strength)), penalty = penaltyOf(w, 0, strength);
    return { w, values: { loss: fitOf(P, w, pullOf(P, w)) + penalty, penalty }, tell: 'Solved for these rows' };
  },
  path(P) { const E = eigSym(P.G, P.d), lambdas = Array.from({ length: 49 }, (_, k) => 100 * 1e-6 ** (k / 48)); return { x: lambdas.map((l) => -Math.log10(l)), W: lambdas.map((l) => along(E, P.c, (s) => 1 / (s + l))), lambdas }; },
  last: (input, P) => train(input, P),
});

export default {
  slug: 'ridge-regression',
  task: 'regression',
  needs: { y: 'number', rows: [2, 1000000], features: [1, 500] },
  params: [
    { id: 'strength', label: 'Strength of the penalty', sign: '\\lambda', kind: 'number', min: 0.0001, max: 100, step: 0.0001, def: 0.1, log: true, say: 'At 0.0001 it is almost least squares. At 100 little more than the mean is left.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 5000, step: 1, def: 1000, ways: ['descent', 'stopped'], say: 'The run ends earlier when it has arrived.' },
    { id: 'length', label: 'Step length', sign: 'r', kind: 'number', min: 0.05, max: 2.5, step: 0.05, def: 0.5, ways: ['descent', 'stopped'], say: 'In units of 1 / steepest bend. Above 2 the steps overshoot and the loss grows.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it a column in small units pays more penalty for the same effect.' },
  ],
  ways: [
    { id: 'cholesky', label: 'Exact, one system', say: 'The table plus λ on its diagonal is solved at once.' },
    { id: 'svd', label: 'Direction by direction (SVD)', say: 'Shows how much the penalty keeps of each direction.' },
    { id: 'descent', label: 'Gradient descent', say: 'Step by step downhill on the loss with its penalty.' },
    { id: 'stopped', label: 'No penalty, stopped early', say: 'Plain descent that ends at time 1/λ. Close to ridge, not the same.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const c = d + 2, rounds = way === 'descent' || way === 'stopped' ? params.rounds : 0, turn = way === 'cholesky' && !look ? 0 : 30 * d * d * d;
    return { ops: 3 * n * c + 1.2 * n * c * c + 2 * d * d * d + turn + rounds * (3 * d * d + 30 * d) + (look ? 4e6 + 140 * d * d * 3 + 400 * d * 200 + 60 * d * d * d : 0) + 1e5, bytes: 8 * (10 * c * c + 34000) + 2e6 + (look ? 8e6 : 0) };
  },
  grads: gradsOf(0),
  * train(input) { return yield* train(input); },
  predict, save, load,
  stream,
};
