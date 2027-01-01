// Bayesian linear regression: not one best line, but a belief about all lines. It starts from a prior, every row narrows it, and a prediction
// says how unsure it is. Two precisions rule it: α of the prior and β of the noise. They are given, or taken where the evidence is greatest.
import { dot, eigSym, matMul, transpose } from '../../core/linalg.js';
import { spread } from '../../core/data.js';
import { fitTo, flowOf, readable, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

const LOG_TAU = Math.log(2 * Math.PI), LN10 = Math.log(10), LOW = 1e-8, HIGH = 1e8, MOST = 301;
const inside = (v, low, high) => Math.min(high, Math.max(low, v)), short = (t, most = 24) => (t.length > most ? `${t.slice(0, most - 1)}…` : t);

/* ── The columns of the sum: a one, then each column brought to one scale, and its powers ── */
/** How many powers each column gets. With many columns fewer than asked, so that there are at most 301 weights. */
const powersFor = (d, degree) => Math.max(1, Math.min(degree, Math.floor((MOST - 1) / d)));
function fill(phi, X, at, { d, powers, mean, scale }) {
  phi[0] = 1;
  for (let j = 0, q = 1; j < d; j++) { const z = (X[at + j] - mean[j]) / scale[j]; for (let p = 0, v = z; p < powers; p++, q++, v *= z) phi[q] = v; }
  return phi;
}
/** ΦᵀΦ, Φᵀt and tᵀt: all that is ever needed of the rows. t = (y − middle) / wide. */
function sums(shape) {
  const D = 1 + shape.d * shape.powers;
  return { ...shape, D, n: 0, G: new Float64Array(D * D), g: new Float64Array(D), tt: 0, phi: new Float64Array(D) };
}
function addRow(s, X, y, i) {
  const { D, G, g, phi } = s, t = (y[i] - s.middle) / s.wide;
  fill(phi, X, i * s.d, s);
  for (let a = 0; a < D; a++) { const v = phi[a], p = a * D; g[a] += v * t; if (v !== 0) for (let b = a; b < D; b++) G[p + b] += v * phi[b]; }
  s.tt += t * t; s.n++;
  return t;
}
function shapeOf({ X, y, n, d, params }) {
  const { mean, scale } = spread(X, n, d), t = spread(y, n, 1);
  return { d, powers: powersFor(d, params.degree), mean, scale, middle: t.mean[0], wide: t.scale[0] };
}

/* ── The belief, along the directions v₁ … v_D in which the rows say nothing about each other ── */
function turned({ D, n, G, g, tt }) {
  const A = Float64Array.from(G);
  for (let a = 1; a < D; a++) for (let b = 0; b < a; b++) A[a * D + b] = A[b * D + a];
  const { values, vectors } = eigSym(A, D), small = 1e-13 * Math.max(1, values[0]), lambda = values.map((v) => (v > small ? v : 0)), q = new Float64Array(D);
  let rest = tt;                                              // squared error of the best line there is
  for (let k = 0; k < D; k++) { q[k] = lambda[k] > 0 ? dot(vectors.subarray(k * D, k * D + D), g) : 0; if (lambda[k] > 0) rest -= (q[k] * q[k]) / lambda[k]; }
  return { D, n, lambda, V: vectors, q, rest: Math.max(0, rest) };
}
/** Everything that α and β decide: squared length of the mean weights, squared error, number of weights the rows decide (γ), log evidence. */
function judge({ D, n, lambda, q, rest }, alpha, beta) {
  let size = 0, error = rest, gamma = 0, trace = 0, logs = 0;
  for (let k = 0; k < D; k++) {
    const a = alpha + beta * lambda[k], m = (beta * q[k]) / a;
    size += m * m; gamma += (beta * lambda[k]) / a; trace += 1 / a; logs += Math.log(a);
    if (lambda[k] > 0) error += (((q[k] * alpha) / a) ** 2) / lambda[k];
  }
  return { size, error, gamma, trace, evidence: 0.5 * (D * Math.log(alpha) + n * (Math.log(beta) - LOG_TAU) - beta * error - alpha * size - logs) };
}
/** Mean weights m and their covariance S. The last answer is kept, because several pictures ask for the same. */
function belief(T, alpha, beta) {
  if (T.last?.alpha === alpha && T.last.beta === beta) return T.last;
  const { D, lambda, V, q } = T, w = new Float64Array(D), S = new Float64Array(D * D);
  for (let k = 0; k < D; k++) {
    const s = 1 / (alpha + beta * lambda[k]), v = k * D, m = beta * q[k] * s;
    for (let a = 0; a < D; a++) { const u = s * V[v + a], p = a * D; w[a] += m * V[v + a]; for (let b = a; b < D; b++) S[p + b] += u * V[v + b]; }
  }
  for (let a = 1; a < D; a++) for (let b = 0; b < a; b++) S[a * D + b] = S[b * D + a];
  return (T.last = { alpha, beta, w, S });
}
const stateOf = (s, T, alpha, beta) => ({ d: s.d, powers: s.powers, mean: s.mean, scale: s.scale, middle: s.middle, wide: s.wide, evidence: judge(T, alpha, beta).evidence - T.n * Math.log(s.wide), ...belief(T, alpha, beta) });
/** φᵀSφ: how much the belief about the weights spreads the prediction. */
function doubt(S, phi, D) {
  let s = 0;
  for (let a = 0; a < D; a++) { const v = phi[a]; if (v === 0) continue; let u = 0; for (let b = 0, p = a * D; b < D; b++, p++) u += S[p] * phi[b]; s += v * u; }
  return Math.max(0, s);
}
/** Mean and deviation of the prediction for each row, in the units of y. */
function foresee(state, X, n, both = true) {
  const D = state.w.length, phi = new Float64Array(D), mean = new Float64Array(n), sd = both ? new Float64Array(n) : null;
  for (let i = 0; i < n; i++) { fill(phi, X, i * state.d, state); mean[i] = state.middle + state.wide * dot(phi, state.w, D); if (both) sd[i] = state.wide * Math.sqrt(1 / state.beta + doubt(state.S, phi, D)); }
  return { mean, sd };
}

/* ── One step towards the greatest evidence ── */
const STEPS = {
  evidence: (T, j) => [j.gamma / j.size, (T.n - j.gamma) / j.error],                            // the two derivatives are 0, solved for α and β
  em: (T, j, beta) => [T.D / (j.size + j.trace), T.n / (j.error + j.gamma / beta)],             // expected squares over the belief, then the best α and β for them
};
const step = (way, T, j, beta) => STEPS[way](T, j, beta).map((v) => (v === v ? inside(v, LOW, HIGH) : HIGH));
function climb(way, T, alpha, beta, rounds) {
  let round = 0, j = judge(T, alpha, beta);
  for (; round < rounds; round++) {
    const [a, b] = step(way, T, j, beta), moved = Math.max(Math.abs(Math.log(a / alpha)), Math.abs(Math.log(b / beta)));
    alpha = a; beta = b; j = judge(T, a, b);
    if (moved < 1e-11) { round++; break; }
  }
  return { alpha, beta, round, ...j };
}

/* ── The pictures ── */
function painter({ X, y, n, d, columns, target, show, rng }, s) {
  const i = show[0], rows = someRows(n, 800), x = Float64Array.from(rows, (r) => X[r * d + i]), up = Float64Array.from(rows, (r) => y[r]), box = fitTo({ x, y: up }, { air: 0.14 }), { D } = s;
  const bent = s.powers > 1, many = D > 200 ? 4 : bent ? 8 : 12, chance = rng.fork('picture'), noise = Float64Array.from({ length: many * D }, () => chance.normal());
  const grid = (m) => Array.from({ length: m }, (_, k) => box.x0 + ((box.x1 - box.x0) * k) / (m - 1)), fine = grid(bent ? 48 : 2), edge = grid(bent ? 48 : 25);
  const place = (v) => { const row = Float64Array.from(s.mean); row[i] = v; return fill(new Float64Array(D), row, 0, s); };       // the other columns stay at their mean
  const atFine = fine.map(place), atEdge = edge.map(place), real = (v) => s.middle + s.wide * v, first = 1 + i * s.powers, tilt = s.wide / s.scale[i];
  const names = ['y at the middle', ...Array.from({ length: d }, (_, j) => Array.from({ length: s.powers }, (_, p) => (p ? `${columns[j]}, power ${p + 1}` : columns[j]))).flat()];
  let zoom = null;
  /** Weights drawn from the belief, always from the same chance numbers, so that the lines glide: w = m + S^½ ε. */
  const draws = (T, alpha, beta, w) => Array.from({ length: many }, (_, l) => {
    const e = noise.subarray(l * D, l * D + D), out = Float64Array.from(w);
    for (let k = 0; k < D; k++) { const v = T.V.subarray(k * D, k * D + D), c = dot(v, e) / Math.sqrt(alpha + beta * T.lambda[k]); for (let a = 0; a < D; a++) out[a] += c * v[a]; }
    return out;
  });
  return {
    rows, x, i, names, first, tilt, place, real,
    points: { x, y: up }, axes: { x: columns[i], y: target }, box: [box.x0, box.x1, box.y0, box.y1],
    look(T, alpha, beta, whole = false) {
      const { w, S } = belief(T, alpha, beta), drawn = draws(T, alpha, beta, w), line = (v, at, xs, tone, more) => ({ points: xs.map((q, k) => [q, real(dot(at[k], v, D))]), tone, ...more });
      const mean = atEdge.map((p) => dot(p, w, D)), wide = atEdge.map((p) => 1.96 * Math.sqrt(1 / beta + doubt(S, p, D)));
      const lines = [...drawn.map((v) => line(v, atFine, fine, 'quiet', { wide: 1 })), ...[[-1, 'a'], [1, 'a']].map(([sign, tone]) => ({ points: edge.map((q, k) => [q, real(mean[k] + sign * wide[k])]), tone, dash: true, ...(sign > 0 ? { label: '95 % of new rows' } : {}) })), line(w, atFine, fine, 'main', { label: 'the mean line', wide: 3 })];
      // the same belief seen from above: every point is a line, the rings hold 39 % and 86 % of them
      const a = s.wide * s.wide * S[0], b = s.wide * tilt * S[first], c = tilt * tilt * S[first * D + first], h = (a + c) / 2, r = Math.hypot((a - c) / 2, b), long = Math.sqrt(h + r), slim = Math.sqrt(Math.max(h - r, 1e-12 * h)), angle = 0.5 * Math.atan2(2 * b, a - c);
      const at = [real(w[0]), tilt * w[first]], reach = [Math.sqrt(a), Math.sqrt(c)];
      if (!zoom || [0, 1].some((k) => zoom.reach[k] > 3.5 * reach[k] || Math.abs(at[k] - zoom.at[k]) > 2.6 * zoom.reach[k] - 2 * reach[k])) zoom = { at, reach: reach.map((v) => 1.25 * v) };
      const list = Array.from({ length: D }, (_, k) => k).slice(1).sort((p, q) => Math.abs(w[q]) - Math.abs(w[p]) || p - q).slice(0, 16);
      return {
        plane: { ...(whole ? { points: this.points, axes: this.axes, box: this.box } : {}), lines },
        'plane:weights': { title: 'The belief: each point is a line', points: { x: Float64Array.from(drawn, (v) => real(v[0])), y: Float64Array.from(drawn, (v) => tilt * v[first]) }, axes: { x: `${target} at the middle`, y: s.powers > 1 ? 'first weight of the curve' : `slope of ${columns[i]}` },
          box: [zoom.at[0] - 2.8 * zoom.reach[0], zoom.at[0] + 2.8 * zoom.reach[0], zoom.at[1] - 2.8 * zoom.reach[1], zoom.at[1] + 2.8 * zoom.reach[1]], rings: [2, 1].map((k) => ({ x: at[0], y: at[1], rx: k * long, ry: k * slim, angle, tone: 'a' })), marks: [{ x: at[0], y: at[1], label: 'mean line', tone: 'main' }] },
        bars: { title: 'Weights in one scale, with their doubt', items: list.map((k) => { const e = 2 * Math.sqrt(S[k * D + k]); return { label: names[k], value: w[k], low: w[k] - e, high: w[k] + e, tone: w[k] < 0 ? 'b' : 'a' }; }) },
      };
    },
  };
}
/** The evidence of all rows for every pair of precisions, the gradient flow over it, and the steps that were taken. */
function landscape(T, wide, start, goal) {
  const from = start.map(Math.log10), to = goal.map(Math.log10), n = T.n, scaled = (v) => -v / n + Math.log(wide);
  const range = (k, air) => { const low = Math.min(from[k], to[k]) - air, high = Math.max(from[k], to[k]) + air; return [low, high]; }, x = range(0, 1.5), y = range(1, 1);
  const slope = (a, b) => { const j = judge(T, 10 ** a, 10 ** b); return [(0.5 * (j.gamma - 10 ** a * j.size)) / n, (0.5 * (n - j.gamma - 10 ** b * j.error)) / n]; };
  // dθ/ds = ∇ log evidence / n in θ = (ln α, ln β). Steps of changing length: short where the slope changes fast
  const curve = [from.slice()], z = from.slice();
  for (let k = 0; k < 1200; k++) {
    const [u, v] = slope(z[0], z[1]), h = Math.min(0.08 / (Math.hypot(u, v) + 1e-12), 0.5 / (0.5 + Math.abs(v)), 40);
    const [p, q] = slope(inside(z[0] + (h * u) / LN10 / 2, -9, 9), inside(z[1] + (h * v) / LN10 / 2, -9, 9));
    z[0] = inside(z[0] + (h * p) / LN10, -8, 8); z[1] = inside(z[1] + (h * q) / LN10, -8, 8); curve.push(z.slice());
    if (Math.hypot(p, q) < 1e-7) break;
  }
  const way = thin(curve, 120).map(([a, b]) => [inside(a, ...x), inside(b, ...y)]), path = [], axes = { x: 'log₁₀ α, precision of the prior', y: 'log₁₀ β, precision of the noise' };
  return {
    add(alpha, beta) { path.push([inside(Math.log10(alpha), ...x), inside(Math.log10(beta), ...y)]); },
    views(whole) {
      const at = path.at(-1), steps = path.length > 150 ? thin(path, 150) : path.slice();
      return {
        surface: { ...(whole ? { title: 'Minus log evidence of all rows, for each row', ...surfaceOf((a, b) => scaled(judge(T, 10 ** a, 10 ** b).evidence), { x, y }), axes, others: [{ label: 'gradient flow', path: way }] } : {}), at, path: steps },
        flow: { ...(whole ? { title: 'Where the evidence grows', x, y, axes, arrows: flowOf(slope, { x, y }) } : {}), at, paths: [{ points: way, tone: 'quiet', label: 'gradient flow', dash: true }, { points: steps, tone: 'main', label: 'the steps' }] },
      };
    },
  };
}

/* ── Watched: every row narrows the belief ── */
function* rowByRow(input, s) {
  const { X, y, n, d, target, columns, params, rng } = input, { alpha, beta } = params, paint = painter(input, s), { D } = s, order = rng.fork('picture').order(n);
  const all = { ...s, G: s.G.slice(), g: s.g.slice() }, mean = { ...s, n: 0 };
  for (let i = 0; i < n; i++) addRow(all, X, y, i);
  const T = turned(all), goal = climb('evidence', T, alpha, beta, 2000), world = landscape(T, s.wide, [alpha, beta], [goal.alpha, goal.beta]);
  world.add(alpha, beta);
  const of = n + 4, keep = thin(n, D > 200 ? 5 : D > 60 ? 24 : D > 12 ? 90 : 170), size = new Float32Array(paint.rows.length).fill(0.35), spot = new Map(Array.from(paint.rows, (r, k) => [r, k])), test = someRows(n, 400), phi = new Float64Array(D);
  const numbers = (Q, loss) => {
    const { w, S } = belief(Q, alpha, beta);
    let wrong = 0, wide = 0;
    for (const r of test) { fill(phi, X, r * d, s); const e = (y[r] - s.middle) / s.wide - dot(phi, w, D); wrong += e * e; wide += doubt(S, phi, D); }
    return { ...(loss === null ? {} : { loss }), rmse: s.wide * Math.sqrt(wrong / test.length), doubt: s.wide * Math.sqrt(wide / test.length) };
  };
  const slopeText = (Q) => { const { w, S } = belief(Q, alpha, beta), k = paint.first; return [say(paint.tilt * w[k]), say(Math.abs(paint.tilt) * Math.sqrt(S[k * D + k]))]; };
  let Q = turned(mean), fresh = 0;
  const before = slopeText(Q), first = paint.look(Q, alpha, beta, true);
  if (yield { phase: 'start', step: 0, of, say: `No row has been seen. Every line is possible, flat ones a little more: the slope of ${short(columns[paint.i])} is 0, give or take ${before[1]}.`, eq: 'prior', put: { '\\alpha': say(alpha) }, values: numbers(Q, null),
    views: { ...first, ...world.views(true), plane: { ...first.plane, points: { ...paint.points, size: size.slice() } } } }) return end(T);
  for (let m = 1; m <= n; m++) {
    const r = order[m - 1];
    if (!keep(m)) { addRow(mean, X, y, r); if (spot.has(r)) size[spot.get(r)] = 1; continue; }
    if (fresh !== m - 1) Q = turned(mean);
    const { w, S } = belief(Q, alpha, beta);
    fill(phi, X, r * d, s);
    const guess = paint.real(dot(phi, w, D)), wide = s.wide * Math.sqrt(1 / beta + doubt(S, phi, D));
    addRow(mean, X, y, r);
    if (spot.has(r)) size[spot.get(r)] = 1;
    Q = m === n ? T : turned(mean);
    fresh = m;
    const [value, give] = slopeText(Q), views = paint.look(Q, alpha, beta);
    if (yield { phase: 'row', step: m, of, say: `Row ${readable((input.data?.rows?.[r] ?? r) + 1)}: ${short(target)} should be ${say(guess)}, give or take ${say(wide)}, and is ${say(y[r])}. The slope is now ${value}, give or take ${give}.`, eq: 'update', put: { 'm^\\top \\varphi': say(guess), y: say(y[r]) }, values: numbers(Q, Math.log(s.wide) - judge(Q, alpha, beta).evidence / m),
      views: { ...views, plane: { ...views.plane, points: { size: size.slice() }, lit: spot.has(r) ? [spot.get(r)] : null } } }) return end(T);
  }
  const state = end(T), values = numbers(T, Math.log(s.wide) - judge(T, alpha, beta).evidence / n);
  yield* band(state, paint, s, { step: n, of, values });
  const mine = judge(T, alpha, beta).evidence;
  world.add(goal.alpha, goal.beta);
  yield { phase: 'done', step: of, of, say: `Your precisions have the log evidence ${say(mine - n * Math.log(s.wide), 4)}. The greatest is ${say(goal.evidence - n * Math.log(s.wide), 4)}, at α = ${say(goal.alpha)} and β = ${say(goal.beta)}.`, eq: 'evidence', put: { '\\alpha': say(alpha), '\\beta': say(beta) }, values, views: world.views() };
  return state;
  function end(turn) { return stateOf(s, turn, alpha, beta); }
}
/** The prediction at three places: left of all rows, in the middle, right of all rows. */
function* band(state, paint, s, { step: from, of, values }) {
  const [x0, x1] = paint.box, D = s.D, places = [['At the left edge', x0], ['In the middle', s.mean[paint.i]], ['At the right edge', x1]], noise = s.wide / Math.sqrt(state.beta);
  for (let k = 0; k < 3; k++) {
    const [where, x] = places[k], phi = paint.place(x), y = paint.real(dot(phi, state.w, D)), own = s.wide * Math.sqrt(doubt(state.S, phi, D)), all = Math.hypot(own, noise);
    if (yield { phase: 'band', step: from + k + 1, of, say: `${where}, ${short(paint.axes.x)} = ${say(x)}: ${say(y)}. Noise gives ${say(noise)}, doubt about the line ${say(own)}, together ${say(all)}.`, eq: 'predictive', put: { '1/\\beta': say(noise ** 2), '\\varphi^\\top S \\varphi': say(own ** 2) }, values,
      views: { plane: { lit: null, ...(k ? {} : { points: { size: null } }), marks: [{ x, y, label: `${say(y)} ± ${say(1.96 * all)}`, tone: 'd' }], links: [[x, y - 1.96 * all, x, y + 1.96 * all, 'd']] } } }) return;
  }
}

/* ── Watched: the precisions climb to the greatest evidence ── */
function* climbing(input, s) {
  const { X, y, n, params, way } = input, paint = painter(input, s);
  for (let i = 0; i < n; i++) addRow(s, X, y, i);
  const T = turned(s), { rounds } = params, last = climb(way, T, params.alpha, params.beta, rounds), goal = climb('evidence', T, params.alpha, params.beta, 2000), world = landscape(T, s.wide, [params.alpha, params.beta], [goal.alpha, goal.beta]);
  const turns = last.round, of = turns + 4, keep = thin(turns, s.D > 200 ? 12 : 120), lossOf = (j) => Math.log(s.wide) - j.evidence / n;
  let { alpha, beta } = params, j = judge(T, alpha, beta), round = 0, fresh = 1;
  const values = () => ({ loss: lossOf(j), alpha, beta, gamma: j.gamma }), log = () => say(j.evidence - n * Math.log(s.wide), 4);
  const gain = (v) => (v >= 0 ? `The log evidence grows by ${say(v, 2)} to ` : `The log evidence falls by ${say(-v, 2)} to `);
  world.add(alpha, beta);
  if (yield { phase: 'start', step: 0, of, say: `${n === 1 ? 'The only row is' : `All ${readable(n)} rows are`} gathered in two small tables. Start with α = ${say(alpha)} and β = ${say(beta)}: the log evidence is ${log()}.`, eq: 'evidence', put: { '\\alpha': say(alpha), '\\beta': say(beta) }, values: values(), views: { ...paint.look(T, alpha, beta, true), ...world.views(true) } }) return stateOf(s, T, alpha, beta);
  for (round = 1; round <= turns; round++) {
    const near = round <= 3 && fresh > 0.002;
    if (near && (yield { phase: 'belief', step: round - 1, of, say: `With these precisions the rows decide ${say(j.gamma)} of the ${readable(s.D)} weights, the prior decides the rest. The squared error is ${say(j.error * s.wide * s.wide)}.`, eq: 'gamma', put: { '\\gamma': say(j.gamma), '\\alpha': say(alpha), '\\beta': say(beta) }, values: values(), views: paint.look(T, alpha, beta) })) return stateOf(s, T, alpha, beta);
    const old = [alpha, beta], was = j.evidence;
    [alpha, beta] = step(way, T, j, beta);
    fresh = Math.abs(Math.log(alpha / old[0])) + Math.abs(Math.log(beta / old[1]));
    j = judge(T, alpha, beta);
    world.add(alpha, beta);
    if (round < turns && !near && !(keep(round) && fresh > 1e-5)) continue;              // rounds in which nothing moves are not shown
    const end = round === turns && (alpha >= HIGH || beta >= HIGH) ? ' It stops at the limit.' : '';
    if (yield { phase: 'precision', step: round, of, say: `Round ${readable(round)}: ${fresh > 1e-5 ? `α ${sayPair(old[0], alpha)}, β ${sayPair(old[1], beta)}. ${gain(j.evidence - was)}` : 'the two precisions hardly move any more. The log evidence is '}${log()}.${end}`, eq: way === 'em' ? 'em' : 'fixed', put: { '\\alpha': say(alpha), '\\beta': say(beta) }, values: values(), views: { ...paint.look(T, alpha, beta), ...world.views() } }) return stateOf(s, T, alpha, beta);
  }
  const state = stateOf(s, T, alpha, beta);
  yield* band(state, paint, s, { step: turns, of, values: values() });
  const gap = goal.evidence - j.evidence;
  yield { phase: 'done', step: of, of, say: `After ${readable(turns)} ${turns === 1 ? 'round' : 'rounds'} α = ${say(alpha)} and β = ${say(beta)}: noise of ${say(s.wide / Math.sqrt(beta))} in ${short(input.target)}. ${alpha >= HIGH || beta >= HIGH ? 'One precision is at its limit, so there is no top before it.' : gap > 1e-6 ? `The top is ${say(gap)} higher.` : 'This is the top of the evidence.'}`, eq: 'evidence', put: { '\\alpha': say(alpha), '\\beta': say(beta) }, values: values(), views: world.views() };
  return state;
}

/* ── Nobody watches: the sums over the rows, then the same numbers ── */
function finish(s, way, { alpha, beta, rounds }) {
  const T = turned(s), end = way === 'rows' ? { alpha, beta, round: 0, ...judge(T, alpha, beta) } : climb(way, T, alpha, beta, rounds);
  return { state: stateOf(s, T, end.alpha, end.beta), loss: Math.log(s.wide) - end.evidence / s.n, rounds: end.round };
}
function* unwatched(input, s) {
  const { X, y, n, params, way } = input, size = Math.max(16, Math.floor(1e8 / (s.D * s.D)));
  for (let i = 0; i < n; i++) { addRow(s, X, y, i); if ((i + 1) % size === 0 && i + 1 < n && (yield { phase: 'start', step: i + 1, of: n + 1, values: {} })) return finish(s, way, params).state; }
  const { state, loss } = finish(s, way, params);
  yield { phase: 'done', step: n + 1, of: n + 1, values: { loss } };
  return state;
}

/* ── Pieces of a large file: the sums are added, the rest is the same ── */
/** The sums for another scale: φ′ = T·φ, because a power of (z − a)/b is a sum of powers of z. */
function rescaled(s) {
  const { d, powers, D, n, G, g } = s, sym = Float64Array.from(G), M = new Float64Array(D * D), mean = new Float64Array(d), scale = new Float64Array(d);
  for (let a = 1; a < D; a++) for (let b = 0; b < a; b++) sym[a * D + b] = sym[b * D + a];
  M[0] = 1;
  for (let j = 0; j < d; j++) {
    const at = 1 + j * powers, m = sym[at] / n;
    let v = 0;                                                  // the spread of the column in the scale it was gathered in
    v = powers > 1 ? sym[at + 1] / n - m * m : sym[at * D + at] / n - m * m;
    mean[j] = s.mean[j] + s.scale[j] * m;
    scale[j] = s.scale[j] * Math.sqrt(Math.max(0, v));
    if (!(scale[j] > 1e-12 * Math.max(1, Math.abs(mean[j])))) scale[j] = 1;
    const b = scale[j] / s.scale[j];
    for (let p = 1, c; p <= powers; p++) { c = 1; for (let k = p; k >= 0; k--) { M[(at + p - 1) * D + (k ? at + k - 1 : 0)] += (c * (-m) ** (p - k)) / b ** p; c = (c * k) / (p - k + 1); } }
  }
  const up = s.up / n, mid = s.middle + s.wide * up;
  let wide = s.wide * Math.sqrt(Math.max(0, s.tt / n - up * up));
  if (!(wide > 1e-12 * Math.max(1, Math.abs(mid)))) wide = 1;
  const g1 = Float64Array.from(g, (v, a) => ((v - up * sym[a]) * s.wide) / wide), New = matMul(matMul(M, sym, D, D, D), transpose(M, D, D), D, D, D), h = new Float64Array(D);
  for (let a = 0; a < D; a++) for (let b = 0; b < D; b++) h[a] += M[a * D + b] * g1[b];
  return { ...s, mean, scale, middle: mid, wide, G: New, g: h, tt: n * Math.max(0, s.tt / n - up * up) * (s.wide / wide) ** 2 };
}
const stream = {
  passes: [1, 1], exact: true,
  rows: ({ d, params }) => [1, inside(Math.floor(1e8 / (1 + d * powersFor(d, params?.degree ?? 1)) ** 2), 64, 65536)],
  begin({ d, params, way, stats, columns, target, look, show, sample, rng }) {
    const s = { way, params, up: 0, column: String(columns?.[0] ?? 'the first column'), ...sums({ d, powers: powersFor(d, params.degree), mean: Float64Array.from(stats.mean), scale: Float64Array.from(stats.scale), middle: stats.target?.mean ?? 0, wide: stats.target?.scale || 1 }) };
    if (look && sample?.n && s.D <= 120) s.paint = painter({ X: sample.X, y: sample.y, n: sample.n, d, columns, target, show, rng }, s);
    return s;
  },
  first: (s, { rows }) => ({ phase: 'start', values: {}, say: `${readable(rows)} rows come in pieces. Of all of them only two tables of sums are kept.`, eq: 'prior', put: { '\\alpha': say(s.params.alpha) }, ...(s.paint ? { views: s.paint.look(turned(s), s.params.alpha, s.params.beta, true) } : {}) }),
  piece(s, { X, y, n }, { look }) {
    for (let i = 0; i < n; i++) s.up += addRow(s, X, y, i);
    if (!s.n || s.D > 120) return { phase: 'start', values: {}, ...(look ? { say: `${readable(s.n)} rows are in the two tables of sums.` } : {}) };
    const { state, loss } = finish(rescaled(s), s.way, s.params), out = { phase: 'start', values: { loss } }, D = s.D, tilt = state.wide / state.scale[0];
    return look ? { ...out, say: `${readable(s.n)} rows are in the sums. ${s.way === 'rows' ? 'With your precisions the' : `Their evidence asks for α = ${say(state.alpha)} and β = ${say(state.beta)}. The`} slope of ${short(s.column)} is ${say(tilt * state.w[1])}, give or take ${say(tilt * Math.sqrt(state.S[D + 1]))}.`, eq: 'posterior', ...(s.paint ? { views: s.paint.look(turned(s), state.alpha, state.beta) } : {}) } : out;
  },
  end: (s) => finish(rescaled(s), s.way, s.params).state,
  keep: ({ phi, paint, ...s }) => s,
  back: (s, c) => ({ ...stream.begin(c), ...s }),
};

const triangle = (S, D) => { const out = []; for (let a = 0; a < D; a++) for (let b = a; b < D; b++) out.push(S[a * D + b]); return out; };
export default {
  slug: 'bayesian-linear-regression',
  task: 'regression',
  needs: { y: 'number', rows: [2, 200000], features: [1, 300] },
  params: [
    { id: 'alpha', label: 'Precision of the prior', sign: '\\alpha', kind: 'number', min: 0.0001, max: 10000, step: 0.0001, def: 1, log: true, say: 'High: the weights are believed to be near 0 before any row is seen. The two other ways only start here.' },
    { id: 'beta', label: 'Precision of the noise', sign: '\\beta', kind: 'number', min: 0.01, max: 1000000, step: 0.01, def: 4, log: true, say: 'High: the rows are believed to lie close to the line. 4 means noise of half the spread of the values.' },
    { id: 'degree', label: 'Powers of each column', sign: 'p', kind: 'whole', min: 1, max: 8, step: 1, def: 1, say: '1 gives lines. More powers give curves, with a belief about every weight.' },
    { id: 'rounds', label: 'Rounds at most', sign: 'T', kind: 'whole', min: 1, max: 2000, step: 1, def: 300, ways: ['evidence', 'em'], say: 'The climb ends earlier when the precisions no longer move.' },
  ],
  ways: [
    { id: 'rows', label: 'Row by row', say: 'You choose the two precisions. Each row narrows the belief.' },
    { id: 'evidence', label: 'Greatest evidence', say: 'The rows choose the two precisions too, by a quick fixed-point rule.' },
    { id: 'em', label: 'Greatest evidence, by EM', say: 'The same top in smaller steps that never go down.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const D = 1 + d * powersFor(d, params.degree), turns = D > 200 ? 20 : D > 60 ? 52 : D > 12 ? 190 : 350;
    return { ops: n * D * D * 1.2 + n * D * 6 + 40 * D * D * D + params.rounds * D * 60 + 1e5 + (look ? 2e7 + 3000 * D * 60 + (way === 'rows' ? turns : 130) * (40 * D * D * D + 900 * D * D + 1e5) : 0), bytes: 8 * D * D * 14 + 24 * D * D + 2e6 + (look ? 6e6 + 60 * D * 8 * 12 : 0) };
  },
  /** Minus the log evidence by ln α and ln β, and minus the log of the posterior by the weights. */
  grads({ X, y, n, d, params, rng }) {
    const s = sums(shapeOf({ X, y, n, d, params: { degree: Math.min(3, params.degree) } })), { alpha, beta } = params;
    for (let i = 0; i < n; i++) addRow(s, X, y, i);
    const T = turned(s), { D } = s;
    return [
      { name: 'minus log evidence', start: Float64Array.of(rng.normal(), rng.normal()), f(theta, grad) { const a = Math.exp(theta[0]), b = Math.exp(theta[1]), j = judge(T, a, b); grad[0] = -0.5 * (j.gamma - a * j.size); grad[1] = -0.5 * (n - j.gamma - b * j.error); return -j.evidence; } },
      { name: 'minus log posterior of the weights', start: Float64Array.from({ length: D }, () => rng.normal()), f(w, grad) {
        let loss = 0;
        for (let a = 0; a < D; a++) { grad[a] = alpha * w[a]; loss += 0.5 * alpha * w[a] * w[a]; }
        const phi = new Float64Array(D);
        for (let i = 0; i < n; i++) { fill(phi, X, i * d, s); const e = dot(phi, w, D) - (y[i] - s.middle) / s.wide; loss += 0.5 * beta * e * e; for (let a = 0; a < D; a++) grad[a] += beta * e * phi[a]; }
        return loss;
      } },
    ];
  },
  * train(input) { const s = sums(shapeOf(input)); return yield* (!input.look ? unwatched(input, s) : input.way === 'rows' ? rowByRow(input, s) : climbing(input, s)); },
  predict: (state, X, n) => foresee(state, X, n, false).mean,
  /** Share of rows inside the band that should hold 95 % of them, and the mean surprise −log p(y | x) of a row. */
  score(state, { X, y, n, d }) {
    const some = someRows(n, 2000), part = new Float64Array(some.length * d);
    some.forEach((r, i) => part.set(X.subarray(r * d, r * d + d), i * d));
    const { mean, sd } = foresee(state, part, some.length);
    let hit = 0, surprise = 0;
    some.forEach((r, i) => { const z = (y[r] - mean[i]) / sd[i]; if (Math.abs(z) <= 1.96) hit++; surprise += 0.5 * (LOG_TAU + z * z) + Math.log(sd[i]); });
    return { coverage: hit / some.length, surprise: surprise / some.length };
  },
  scoreNames: { surprise: { label: 'Surprise of a row, −log p(y)', better: 'down', form: 'number' } },
  save: ({ d, powers, mean, scale, middle, wide, evidence, alpha, beta, w, S }) => ({ d, powers, mean: Array.from(mean), scale: Array.from(scale), middle, wide, evidence, alpha, beta, w: Array.from(w), S: triangle(S, w.length) }),
  load({ mean, scale, w, S: half, ...rest }) {
    const D = w.length, S = new Float64Array(D * D);
    for (let a = 0, k = 0; a < D; a++) for (let b = a; b < D; b++, k++) { S[a * D + b] = half[k]; S[b * D + a] = half[k]; }
    return { ...rest, mean: Float64Array.from(mean), scale: Float64Array.from(scale), w: Float64Array.from(w), S };
  },
  stream,
};
