// Exponential smoothing: a level that follows the newest value by a fixed share, if wanted with a trend and a season (Holt, Winters).
// The shares are set by hand, looked for on a grid, or found downhill with exact derivatives of the one-step error.
import { rk4, say, sayPair, surfaceOf, thin } from '../../core/fit.js';
import { lbfgs } from '../../core/optim.js';
import { before, clockOf, finite, openTimes, packTimes, stepsAhead, timeScores, timesOf, windowOf } from '../_time/clock.js';

const Z = 1.959963984540054, LOW = 1e-4, HIGH = 1 - 1e-4;
const NAMES = { level: 'level', trend: 'level and trend', season: 'level, trend and season' };
/** How many of the three shares a kind has: α, then β for the trend, then γ for the season. */
const SHARES = { level: 1, trend: 2, season: 3 };
const squeeze = (u) => LOW + (HIGH - LOW) / (1 + Math.exp(-u)), stretch = (a) => { const p = (Math.min(HIGH - 1e-9, Math.max(LOW + 1e-9, a)) - LOW) / (HIGH - LOW); return Math.log(p / (1 - p)); };

/**
 * What is believed before the first row: the level one step earlier, the trend for each step, the season of each place in the period.
 * level: the mean of the first rows. trend: the straight line through them. season: the first two periods.
 */
function opening(y, kind, m) {
  const n = y.length, s = new Float64Array(kind === 'season' ? m : 1);
  if (kind === 'season') {
    let a = 0, b = 0;
    for (let i = 0; i < m; i++) { a += y[i] / m; b += y[m + i] / m; }
    const slope = (b - a) / m, mid = (m - 1) / 2;
    for (let i = 0; i < m; i++) s[i] = (y[i] - a + y[m + i] - b) / 2 - slope * (i - mid);
    return { l: a - slope * (mid + 1), b: slope, s, rows: 2 * m };
  }
  const k = Math.min(n, 10), mid = (k - 1) / 2;
  let mean = 0, up = 0, wide = 0;
  for (let i = 0; i < k; i++) mean += y[i] / k;
  if (kind === 'level') return { l: mean, b: 0, s, rows: k };
  for (let i = 0; i < k; i++) { up += (i - mid) * (y[i] - mean); wide += (i - mid) ** 2; }
  const slope = wide ? up / wide : 0;
  return { l: mean - slope * (mid + 1), b: slope, s, rows: k };
}

/**
 * One pass: guess, look, correct. Gives J = 1/(2n) Σ e², the half mean square of the errors one step ahead.
 * In the form with the error e the three updates are l ← l + b + αe, b ← b + αβe, s ← s + γ(1 − α)e, the same as the averages in the texts.
 * grad: derivatives with respect to α, β, γ (as many as there are). keep: { guess, level, rise, year } get the state before and after each row.
 */
function pass(y, kind, m, [A, B = 0, G = 0], start, { grad = null, keep = null, until = y.length } = {}) {
  const season = kind === 'season', trend = kind !== 'level', k = season ? m : 1, s = Float64Array.from(start.s), n = until;
  const ab = trend ? A * B : 0, ga = season ? G * (1 - A) : 0;
  let { l, b } = start, sum = 0;
  if (!grad) {
    for (let t = 0; t < n; t++) {
      const j = season ? t % k : 0;
      let f = l + b + s[j], e = y[t] - f;
      if (!(e < 1e100 && e > -1e100)) { l = start.l; b = 0; s.fill(0); f = l; e = 0; sum += 1e200; }       // shares that swing up without an end: begin again
      sum += e * e;
      if (keep) keep.guess[t] = f;
      l += b + A * e; b += ab * e; if (season) s[j] += ga * e;
      if (keep) { keep.level[t] = l; keep.rise[t] = b; keep.year[t] = s[j]; }
    }
  } else {
    // the derivatives of level, trend and season walk along with them
    const la = new Float64Array(3), lb = new Float64Array(3), ls = new Float64Array(3 * k), many = SHARES[kind], dA = [1, 0, 0], dAB = [trend ? B : 0, trend ? A : 0, 0], dGA = [season ? -G : 0, 0, season ? 1 - A : 0];
    grad.fill(0, 0, many);
    for (let t = 0; t < n; t++) {
      const j = season ? t % k : 0, e = y[t] - (l + b + s[j]);
      sum += e * e;
      for (let p = 0; p < many; p++) {
        const q = 3 * j + p, de = -(la[p] + lb[p] + ls[q]);
        grad[p] += e * de;
        la[p] += lb[p] + dA[p] * e + A * de; lb[p] += dAB[p] * e + ab * de; if (season) ls[q] += dGA[p] * e + ga * de;
      }
      l += b + A * e; b += ab * e; if (season) s[j] += ga * e;
    }
    for (let p = 0; p < many; p++) grad[p] /= n;
  }
  if (keep) { keep.last = { l, b, s }; keep.sse = sum; }
  return sum / (2 * n);
}
/** The same loss and slope in free numbers u, α = low + (high − low)·σ(u): every step stays between 0 and 1. */
const freely = (y, kind, m, start) => (u, grad) => {
  const a = Array.from(u, squeeze), J = pass(y, kind, m, a, start, { grad });
  for (let p = 0; p < u.length; p++) grad[p] *= ((a[p] - LOW) * (HIGH - a[p])) / (HIGH - LOW);
  return J;
};

/** The forecast h steps after the last row, and how the error of h steps grows: 1 + Σ c², c = α(1 + βj) and γ(1 − α) more in full periods. */
const later = ({ kind, m, last: { l, b, s }, n }, h) => finite(l + h * b + (kind === 'season' ? s[(n + h - 1) % m] : 0));
function spreads({ kind, m, a: [A, B = 0, G = 0] }, H) {
  const out = new Float64Array(H + 1);
  for (let h = 1, sum = 1; h <= H; h++) { out[h] = Math.sqrt(sum); sum += (A * (1 + (kind === 'level' ? 0 : B * h)) + (kind === 'season' && h % m === 0 ? G * (1 - A) : 0)) ** 2; }
  return out;
}

function settle({ clock, y, kind, m, a }) {
  const n = y.length, start = opening(y, kind, m), keep = { guess: new Float64Array(n), level: new Float64Array(n), rise: new Float64Array(n), year: new Float64Array(n) };
  pass(y, kind, m, a, start, { keep });
  return { clock, y, kind, m, a: Array.from(a), n, guess: keep.guess, level: keep.level, rise: keep.rise, year: keep.year, last: keep.last, sd: Math.sqrt(keep.sse / Math.max(1, n - a.length)) };
}

export default {
  slug: 'exponential-smoothing',
  task: 'sequence',
  split: 'time',
  needs: { y: 'number', rows: [4, 200000], features: [1, 500] },
  params: [
    { id: 'kind', label: 'What is followed', kind: 'choice', choices: [['level', 'Level'], ['trend', 'Level and trend'], ['season', 'Level, trend and season']], def: 'season', say: 'How much structure the forecast may carry on.' },
    { id: 'period', label: 'Length of a season', sign: 'm', kind: 'whole', min: 2, max: 60, step: 1, def: 12, say: 'Rows until the pattern repeats: 12 for months, 7 for days. Only used with a season.' },
    { id: 'alpha', label: 'Share for the level', sign: '\\alpha', kind: 'number', min: 0.01, max: 0.99, step: 0.01, def: 0.5, say: 'How much of each surprise goes into the level. When learning it is the start.' },
    { id: 'beta', label: 'Share for the trend', sign: '\\beta', kind: 'number', min: 0.01, max: 0.99, step: 0.01, def: 0.3, say: 'How quickly the trend follows the level. Only used with a trend.' },
    { id: 'gamma', label: 'Share for the season', sign: '\\gamma', kind: 'number', min: 0.01, max: 0.99, step: 0.01, def: 0.3, say: 'How quickly the pattern of the season may change.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 100, step: 1, def: 40, ways: ['descent', 'grid'], say: 'The most rounds that the search for the shares may take.' },
    { id: 'ahead', label: 'Steps ahead', sign: 'h', kind: 'whole', min: 1, max: 120, step: 1, def: 24, say: 'How far the picture looks past the last row.' },
  ],
  ways: [
    { id: 'descent', label: 'Downhill', say: 'Exact derivatives of the error lead to the best shares.' },
    { id: 'grid', label: 'Grid, then finer', say: 'Tries a grid of shares, then a finer one around the best, again and again.' },
    { id: 'hand', label: 'Shares by hand', say: 'You set the shares, the series is smoothed once.' },
  ],
  where: ['browser', 'server'],
  cost({ n, params, way, look }) {
    // downhill the search ends by itself after 10 to 20 rounds; the grid has 7 values for each share, and 3 around the best one
    const many = SHARES[params.kind], passes = way === 'hand' ? 10 : way === 'grid' ? 7 ** many + params.rounds * [3, 9, 45][many - 1] : Math.min(params.rounds, 20) * 9 + 20;
    return { ops: n * [8, 9, 18][many - 1] * passes + 1e5 + (look ? n * 9 * 700 + 8e6 : 0), bytes: 8 * n * 8 + 2e6 + (look ? 5e6 : 0) };
  },
  grads: ({ X, y, n, d, params, columns }) => {
    clockOf({ X, n, d, columns });
    return ['level', 'trend', 'season'].map((kind) => {
      const m = Math.max(2, Math.min(params.period, n >> 1)), many = SHARES[kind];
      return { name: `half the mean square error one step ahead, ${NAMES[kind]}`, start: Float64Array.from([0.3, -0.8, 0.2].slice(0, many)), f: freely(y, kind, m, opening(y, kind, m)) };
    });
  },

  * train({ X, y: given, n, d, columns, target, params, way, look }) {
    const clock = clockOf({ X, n, d, columns }), y = Float64Array.from(given), m = params.period;
    const kind = params.kind === 'season' && n < 2 * m ? 'trend' : params.kind, many = SHARES[kind], start = opening(y, kind, m);
    let a = [params.alpha, params.beta, params.gamma].slice(0, many);
    const done = () => settle({ clock, y, kind, m, a }), walk = way === 'hand' ? [] : way === 'grid' ? byGrid(y, kind, m, start, a, params.rounds) : byDescent(y, kind, m, start, a, params.rounds);
    if (!look) {
      if (yield { phase: 'start', step: 0, of: params.rounds, values: lossOf(pass(y, kind, m, a, start)) }) return done();
      for (const now of walk) { a = now.a; if (yield { phase: 'learn', step: Math.min(now.round, params.rounds), of: params.rounds, values: lossOf(now.loss) }) return done(); }
      yield { phase: 'forecast', step: params.rounds, of: params.rounds, values: lossOf(pass(y, kind, m, a, start)) };
      return done();
    }

    const paint = painter({ clock, y, kind, m, start, target, params, way }), W = paint.win, learns = way !== 'hand';
    let S = done(), loss = pass(y, kind, m, a, start), step = 0;
    const rows = [], lots = n - W.from, keep = thin(Math.max(1, lots), learns ? 40 : 80);
    for (let k = 0; k < lots; k++) if (k < 6 || keep(k + 1) || k === lots - 1) rows.push(W.from + k);
    const of = rows.length + 6 + (learns ? params.rounds : 0) + 2;
    const notes = [];
    if (kind !== params.kind) notes.push(`${n} rows hold no two seasons of ${m}, so the season is left out.`);
    if (!clock.even) notes.push('The steps of the clock differ, the rows are counted instead.');
    if (clock.left) notes.push(`${clock.name} is the clock, ${clock.left === 1 ? 'one other column is' : `${clock.left} other columns are`} not used.`);
    const first = W.from ? `The first ${W.from} rows are smoothed already, the picture shows the last ${W.count}.` : kind === 'level' ? `The level starts at the mean of the first ${start.rows} rows: ${say(start.l, 4)}.` : `The first ${start.rows} rows give the start: level ${say(start.l, 4)}, trend ${say(start.b)} per step.`;
    if (yield {
      phase: 'start', step, of, eq: 'start', put: { '\\ell_0': say(start.l, 4), ...(many > 1 ? { b_0: say(start.b) } : {}) }, values: lossOf(loss), say: [first, ...notes].join(' ').slice(0, 160).replace(/\s+\S*$/, (t) => (`${first} ${notes.join(' ')}`.length > 160 ? '' : t)),
      views: { series: paint.series(S, W.from - 1), 'bars:weights': paint.weights(a), surface: paint.surface(a, loss, true), 'series:jump': paint.jump(a), ...(kind === 'season' ? { 'bars:season': paint.season(S, W.from - 1) } : {}) },
    }) return S;

    /* row after row */
    for (let k = 0; k < rows.length; k++) {
      const t = rows[k], f = S.guess[t], e = y[t] - f, old = t ? S.level[t - 1] : start.l, rise = t ? S.rise[t - 1] : start.b;
      if (k < 6) {
        step++;
        if (yield {
          phase: 'guess', step, of, eq: 'forecast', put: { '\\ell_{t-1}': say(old, 4), ...(many > 1 ? { 'b_{t-1}': say(rise) } : {}), ...(many > 2 ? { 's_{t-m}': say(f - old - rise) } : {}), '\\hat y_t': say(f, 4) }, values: lossOf(loss),
          say: many === 1 ? `Row ${t + 1}: the level says ${say(f, 4)}.` : `Row ${t + 1}: level ${say(old, 4)}, trend ${say(rise)}${many > 2 ? `, season ${say(f - old - rise)}` : ''} make ${say(f, 4)}.`,
          views: { series: paint.series(S, t - 1) },
        }) return S;
      }
      step++;
      if (yield {
        phase: 'correct', step, of, eq: 'error', put: { e_t: say(e), '\\alpha': say(a[0]), '\\ell_t': say(S.level[t], 4) }, values: lossOf(loss),
        say: `It is ${say(y[t], 4)}, a surprise of ${say(e)}. ${say(100 * a[0])} % of it goes into the level: ${say(S.level[t], 4)}.`,
        views: { series: paint.series(S, t), ...(kind === 'season' ? { 'bars:season': paint.season(S, t) } : {}) },
      }) return S;
    }
    step = rows.length + 6;

    /* the best shares */
    let tries = 0;
    for (const now of walk) {
      tries = now.tries;
      if (!now.round) continue;
      const old = loss;
      a = now.a; loss = now.loss; S = done();
      const shares = a.map((v, i) => `${['α', 'β', 'γ'][i]} ${say(v, 2)}`).join(', ');
      if (yield {
        phase: 'learn', step: step + now.round, of, eq: way === 'grid' ? 'grid' : 'slope', put: way === 'grid' ? { J: say(loss, 4) } : Object.fromEntries(now.slope.map((v, i) => [`\\partial J/\\partial\\${['alpha', 'beta', 'gamma'][i]}`, say(v, 2)])), values: lossOf(loss),
        say: way === 'grid' ? `Round ${now.round}: cells of ${say(now.cell, 2)}, ${now.tries} sets of shares tried so far. The best is ${shares}.` : old - loss < 1e-7 * (old || 1) ? `Round ${now.round}: the slope is almost zero. The shares stay at ${shares}.` : `Round ${now.round}: ${shares}. The usual error ${sayPair(Math.sqrt(2 * old), Math.sqrt(2 * loss), { verb: 'falls' })}.`,
        views: { series: paint.series(S, n - 1), 'bars:weights': paint.weights(a), surface: paint.surface(a, loss), 'series:jump': paint.jump(a), ...(kind === 'season' ? { 'bars:season': paint.season(S, n - 1) } : {}) },
      }) return S;
    }
    const H = params.ahead, wide = Z * S.sd * spreads(S, H)[H];
    yield {
      phase: 'forecast', step: of, of, eq: 'band', put: { h: H, '\\hat y_{n+h}': say(later(S, H), 4), '\\sigma': say(S.sd) }, values: lossOf(loss),
      say: `${H} ${H === 1 ? 'step' : 'steps'} after the last row: ${say(later(S, H), 4)}, give or take ${say(wide)}. One step ahead it is ${say(Z * S.sd)}.`,
      views: { series: paint.series(S, n - 1, true) },
    };
    return S;
  },

  predict(state, X, n) {
    const { clock, guess } = state, v = timesOf(X, n, clock), m = clock.t.length, out = new Float64Array(n);
    for (let i = 0; i < n; i++) { const k = before(clock.t, v[i]); out[i] = k < m ? guess[k] : later(state, stepsAhead(clock, v[i])); }
    return out;
  },
  score(state, { X, y, n }) {
    const { clock, kind, m, a, sd, n: rows } = state, v = timesOf(X, n, clock), end = clock.t[rows - 1];
    if (v[0] <= end) return timeScores({ y, n, ask: (i) => ({ mean: state.guess[Math.min(rows - 1, before(clock.t, v[i]))], sd }) });
    const next = new Float64Array(n), h = Array.from(v, (t) => stepsAhead(clock, t)), s = Float64Array.from(state.last.s), wide = spreads(state, h.reduce((x, w) => Math.max(x, w), 1));
    let { l, b } = state.last;
    for (let i = 0; i < n; i++) {
      const j = kind === 'season' ? (rows + i) % m : 0, e = y[i] - (next[i] = finite(l + b + s[j]));
      l += b + a[0] * e; if (kind !== 'level') b += a[0] * a[1] * e; if (kind === 'season') s[j] += a[2] * (1 - a[0]) * e;
    }
    return timeScores({ y, n, next, last: state.y[rows - 1], ask: (i) => ({ mean: later(state, h[i]), sd: sd * wide[h[i]] }) });
  },
  save: ({ clock, y, kind, m, a }) => ({ times: packTimes(clock.t), unit: clock.unit, col: clock.col, d: clock.d, name: clock.name, y: Array.from(y), kind, m, a }),
  load: ({ times, unit, col, d, name, y, kind, m, a }) => settle({ clock: { t: openTimes(times), unit, col, d, name }, y: Float64Array.from(y), kind, m, a }),
};
const lossOf = (J) => ({ loss: J, error: Math.sqrt(2 * J) });

/* ── Two searches for the shares ── */
function* byDescent(y, kind, m, start, a, rounds) {
  const f = freely(y, kind, m, start), grad = new Float64Array(a.length), slope = new Float64Array(a.length);
  let tries = 0, calm = 0, old = Infinity;
  if (pass(y, kind, m, a, start) > 1e150) a = [0.3, 0.1, 0.1].slice(0, a.length);            // a start that explodes has no slope
  const size = pass(y, kind, m, a, start) || 1, scaled = (u, g) => { tries++; const J = f(u, g); for (let p = 0; p < g.length; p++) g[p] /= size; return J / size; };   // the same stop rule for every scale of y
  for (const r of lbfgs(scaled, Float64Array.from(a, stretch), { rounds, tol: 1e-9 })) {
    const now = Array.from(r.theta, squeeze), loss = pass(y, kind, m, now, start, { grad });
    slope.set(grad);
    yield { round: r.round, a: now, loss, slope: Array.from(slope), tries };
    calm = old - loss <= 1e-11 * size ? calm + 1 : 0; old = loss;
    if (calm > 2) return;                                                                     // on the flat ground near 0 and 1 it would creep for ever
  }
}
function* byGrid(y, kind, m, start, a, rounds) {
  let best = a, loss = pass(y, kind, m, a, start), tries = 1, cell = 0.15;
  const many = a.length, look = (p) => { const J = pass(y, kind, m, p, start); tries++; if (J < loss) { loss = J; best = p; return true; } return false; };
  yield { round: 0, a: best, loss, tries, cell };
  // round 1: everywhere. later: the 3, 9 or 27 neighbours of the best, in cells that are halved when none of them is better
  const all = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95], walk = (list, depth, p) => { if (depth === many) { look(p); return; } for (const v of list(depth)) walk(list, depth + 1, [...p, v]); };
  walk(() => all, 0, []);
  yield { round: 1, a: best, loss, tries, cell };
  for (let round = 2; round <= rounds; round++) {
    const mid = best, old = loss;
    cell /= 2;
    for (let moves = 0; moves < 4; moves++) { const was = best; walk((p) => [...new Set([-1, 0, 1].map((k) => Math.min(HIGH, Math.max(LOW, was[p] + k * cell))))], 0, []); if (best === was) break; }
    yield { round, a: best, loss, tries, cell };
    if (cell < 1e-6 || (best === mid && old === loss && cell < 1e-5)) return;
  }
}

/* ── The pictures ── */
function painter({ clock, y, kind, m, start, target, params, way }) {
  const n = y.length, H = params.ahead, W = windowOf(clock, y, H, target), { from, count } = W, past = W.line((i, row) => y[row], count), path = [];
  const title = W.cut ? `The series, ${W.cut}` : 'The series';
  let relief = null, fixed = null;
  const inside = (v, [l, h]) => Math.min(h, Math.max(l, v)), heights = (a, from = start) => Math.min(1e37, pass(y, kind, m, a, from));          // the relief is kept in short numbers
  function ground(a, loss) {
    // with a trend: the shares α and β, γ stays at its start. Level alone: the share α and the level it starts from
    let low = Infinity, sum = 0, mean = 0;
    for (const v of y) mean += v / n;
    for (const v of y) sum += (v - mean) ** 2 / n;
    const wide = 2.5 * Math.sqrt(sum) || 1, ys = kind === 'level' ? [start.l - wide, start.l + wide] : [0.01, 0.99];
    fixed = a[2];
    const grid = surfaceOf(kind === 'level' ? (p, q) => heights([p], { ...start, l: q }) : (p, q) => heights([p, q, fixed].slice(0, a.length)), { x: [0.01, 0.99], y: ys }, n > 20000 ? 15 : 29, n > 20000 ? 13 : 25);
    for (const z of grid.z) if (z < low) low = z;
    const high = low + Math.max(4 * low, Math.min(40 * low, 1.3 * (loss - low)), 1e-12);                 // high walls are cut, or the valley would look flat
    for (let i = 0; i < grid.z.length; i++) if (!(grid.z[i] < high)) grid.z[i] = high;
    return { ...grid, axes: kind === 'level' ? { x: 'share α', y: 'level at the start' } : { x: 'share α', y: 'share β' }, title: kind === 'season' ? `Error, γ = ${say(fixed, 2)}` : 'Error by shares' };
  }
  return {
    win: W,
    /** The guess for each row up to row t, and the forecast made from there. The band is as wide as the errors were. */
    series(S, t) {
      const at = t < 0 ? { l: start.l, b: start.b, s: start.s, n: 0 } : null, ends = spreads(S, n - 1 - t + H + 1);
      let seasonNow = null;
      if (kind === 'season') { seasonNow = new Float64Array(m); for (let j = 0; j < m; j++) { let k = t - ((((t - j) % m) + m) % m); seasonNow[j] = k >= 0 ? S.year[k] : start.s[j]; } }
      const l = at ? start.l : S.level[t], b = at ? start.b : S.rise[t];
      const mean = (i, row) => (row <= t ? S.guess[row] : l + (row - t) * b + (seasonNow ? seasonNow[row % m] : 0)), wide = (i, row) => Z * S.sd * (row <= t ? 1 : ends[row - t]);
      return {
        title, x: W.x, axes: W.axes, at: clock.t[Math.max(0, t)],
        lines: [{ label: 'measured', y: past, tone: 'quiet' }, { label: 'guessed from the rows before', y: W.trace(mean), tone: 'main' }],
        band: { low: W.line((i, row) => mean(i, row) - wide(i, row)), high: W.line((i, row) => mean(i, row) + wide(i, row)), tone: 'main' },
      };
    },
    /** How much the value k steps back counts in the next guess: the answer of the whole recursion to a single 1. */
    weights(a) {
      const K = kind === 'season' ? Math.min(40, Math.max(16, m + 4)) : 16, one = new Float64Array(K + 1), keep = { guess: new Float64Array(K + 1), level: new Float64Array(K + 1), rise: new Float64Array(K + 1), year: new Float64Array(K + 1) };
      one[0] = 1;
      pass(one, kind, m, a, { l: 0, b: 0, s: new Float64Array(kind === 'season' ? m : 1) }, { keep });
      return { title: 'How the past counts', items: Array.from({ length: K }, (_, k) => ({ label: k ? `${k + 1} back` : 'newest', value: keep.guess[k + 1], tone: keep.guess[k + 1] < 0 ? 'b' : 'a' })) };
    },
    season(S, t) { return { title: 'The season', items: Array.from({ length: m }, (_, j) => { const k = t - ((((t - j) % m) + m) % m), v = k >= 0 ? S.year[k] : start.s[j]; return { label: String(j + 1), value: v, tone: v < 0 ? 'b' : 'a' }; }) }; },
    surface(a, loss, whole = false) {
      if (whole) relief = ground(a, loss);
      path.push([inside(a[0], relief.x), inside(kind === 'level' ? start.l : a[1], relief.y)]);
      return { ...(whole ? relief : {}), at: path[path.length - 1], path: way === 'hand' ? [path[path.length - 1]] : path.slice() };
    },
    /** The series jumps from 0 to 1 and stays there: the steps of the level, and the differential equation they follow. */
    jump(a) {
      const T = 20, parts = 6, x = Float64Array.from({ length: T * parts + 1 }, (_, i) => i / parts), steps = new Float64Array(x.length), A = a[0], ab = kind === 'level' ? 0 : a[0] * a[1];
      let l = 0, b = 0;
      for (let t = 1; t <= T; t++) { for (let k = 0; k < parts; k++) steps[(t - 1) * parts + k] = l; const e = 1 - l - b; l += b + A * e; b += ab * e; }
      steps[T * parts] = l;
      const rate = kind === 'level' ? -Math.log(1 - A) : A, flow = rk4(([u, v], t, out) => { out[0] = v + rate * (1 - u); out[1] = ab * (1 - u); }, [0, 0], T, T * parts * 4);
      return { title: 'A jump from 0 to 1', x, axes: { x: 'steps after the jump', y: 'level' }, lines: [{ label: 'the series', y: new Float64Array(x.length).fill(1), tone: 'quiet' }, { label: 'the level, step by step', y: steps, tone: 'b' }, { label: 'its differential equation', y: Float64Array.from(x, (_, i) => flow[i * 4][0]), tone: 'main', dash: true }] };
    },
  };
}
export const inside = { pass, opening, spreads, later, settle, freely };                 // for the tests of the parts
