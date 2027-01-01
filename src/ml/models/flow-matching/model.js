// Flow matching. A point of noise ε and a row z are joined by a straight line, x = (1−t)·ε + t·z. A net learns the mean velocity z − ε of all lines
// that pass through x at time t. Following dx/dt = v(x, t) from 0 to 1 turns a cloud of noise into new rows. Time runs from noise to data.
import { takeRows, unapply } from '../../core/data.js';
import { say, thin } from '../../core/fit.js';
import { asFunction } from '../../core/nn/index.js';
import { makeRng } from '../../core/rng.js';
import { boundOf, carried, energy, energyTo, frameOf, groupsField, makeGuess, makeLearner, rowsField, weightsOf } from '../_noise/field.js';
import { painter, sheet } from '../_noise/draw.js';
import { closeUp, examCost, examOf, fillerOf, longer, looksOf, many, missOf, nearest } from '../_noise/exam.js';
import { piecesOf } from '../_noise/pieces.js';

const SLIDE = 24, END = 0.99, MADE = 240, KNOWN = 2000, TEAM = 64, STOCK = 1024, CAREFUL = 12;
/** Rows made for the pictures: fewer when they have many columns. */
const cloudOf = (d) => Math.max(8, Math.min(MADE, Math.floor(1200 / Math.sqrt(d))));
/** From a row back to the noise, for the density. */
const STOPS = Array.from({ length: 13 }, (_, k) => END * (1 - k / 12));
/** How often a step of a solver asks for the field, and the places inside a step where it asks. */
const SOLVERS = { euler: { asks: 1, name: 'Euler' }, heun: { asks: 2, name: 'Heun' }, rk4: { asks: 4, name: 'Runge-Kutta' } };
const mixAt = (t) => ({ t, a: t, s: 1 - t }), coefs = () => [1, -1];

/* ── The state: the scale of the columns and the field, either a net or the rows themselves ── */
function build(j, rng = makeRng(1)) {
  const { way, solver, steps, d, width, picture, most, columns, show, mean, scale, rows } = j;
  const s = { way, solver, steps, d, width, picture, most, columns, show, mean, scale, rows, made: null };
  if (way === 'rows') s.field = rowsField(rows, rows.length / d, d); else s.guess = makeGuess({ d, width }, rng);
  return s;
}
/** The velocity at time t for n points. The formula has no answer at t = 1, where all lines have arrived. */
function speed(s, x, n, t, V) {
  if (!s.field) return s.guess.ask(x, n, t, V);
  const at = Math.min(t, 0.9995);                        // only the arrows of the last picture ask later than that
  s.field.clean(x, n, at, 1 - at, V);
  for (let q = 0; q < n * s.d; q++) V[q] = (V[q] - x[q]) / (1 - at);
  return V;
}
/** The same field, read as the clean row C and the noise E that lie at the two ends of the line. */
function see(s, x, n, { t }, C, E) { speed(s, x, n, t, C); for (let q = 0; q < n * s.d; q++) { const v = C[q]; C[q] = x[q] + (1 - t) * v; E[q] = x[q] - t * v; } }

/**
 * From noise to rows in K steps, x is changed in place. After each step a report: the time, and the velocity of the step (the mean of all looks).
 * The last step of the formula is always Euler's: its other looks would be at t = 1.
 */
export function* walk(s, x, n, rng, K = s.steps, solver = s.solver) {
  const N = n * s.d, V = new Float64Array(N), h = 1 / K, [B, D, y] = solver === 'euler' ? [] : [new Float64Array(N), new Float64Array(N), new Float64Array(N)], A = solver === 'rk4' ? new Float64Array(N) : null;
  const ahead = (v, f) => { for (let q = 0; q < N; q++) y[q] = x[q] + f * v[q]; return y; };
  for (let k = 0; k < K; k++) {
    const t = k * h, how = s.field && k === K - 1 ? 'euler' : solver;
    speed(s, x, n, t, V);
    if (how === 'heun') { speed(s, ahead(V, h), n, t + h, B); for (let q = 0; q < N; q++) V[q] = (V[q] + B[q]) / 2; }
    if (how === 'rk4') { speed(s, ahead(V, h / 2), n, t + h / 2, B); speed(s, ahead(B, h / 2), n, t + h / 2, D); speed(s, ahead(D, h), n, t + h, A); for (let q = 0; q < N; q++) V[q] = (V[q] + 2 * B[q] + 2 * D[q] + A[q]) / 6; }
    for (let q = 0; q < N; q++) x[q] += h * V[q];
    yield { k: k + 1, t: (k + 1) / K, V, h };
  }
}
const noiseOf = (n, d, rng) => { const x = new Float64Array(n * d); for (let q = 0; q < x.length; q++) x[q] = rng.normal(); return x; };
function make(s, n, rng, K, how) { const x = noiseOf(n, s.d, rng); for (const _ of walk(s, x, n, rng, K, how)); return x; }   // eslint-disable-line no-unused-vars

/* ── How likely a row is ── */
/**
 * log p of each row at t = 0.99, just before the end. The rows themselves: a sum of bells. Up to 8 columns: the continuity equation says
 * d log p / dt = −div v along a path, from the row back to pure noise. More columns: the same lower bound as in a diffusion model.
 */
function predict(s, X, n) {
  const { d, mean, scale } = s, begin = mixAt(END), bound = !s.field && d > 8, a = bound ? 1 : END, shift = scale.reduce((t, v) => t - Math.log(v), d * Math.log(a)), out = new Float64Array(n), PART = 512;
  for (let from = 0; from < n; from += PART) {
    const m = Math.min(PART, n - from), z = new Float64Array(m * d);
    for (let i = 0, p = from * d; i < z.length; i++, p++) z[i] = (a * (X[p] - mean[i % d])) / scale[i % d];
    const log = s.field ? s.field.density(z, m, begin.a, begin.s) : !bound ? carried(z, m, d, STOPS, (t) => t, (t, u, k, V) => speed(s, u, k, t, V)) : boundOf(z, m, d, { high: 2 * Math.log(END / (1 - END)), low: -2 * Math.log(END / (1 - END)), mixOf: (h) => mixAt(1 / (1 + Math.exp(-h / 2))), noise: (x, k, mix, E) => see(s, x, k, mix, new Float64Array(k * d), E), rng: makeRng('bound') });
    for (let i = 0; i < m; i++) out[from + i] = log[i] + shift;
  }
  return out;
}
/* ── Who goes with whom ── */
/** The cheapest way to give each of n rows a partner of its own (Hungarian method). cost[i·n + j] → the partner of each row i. */
export function match(cost, n) {
  const u = new Float64Array(n + 1), v = new Float64Array(n + 1), p = new Int32Array(n + 1), way = new Int32Array(n + 1), least = new Float64Array(n + 1), used = new Uint8Array(n + 1);
  for (let i = 1; i <= n; i++) {
    let j0 = 0;
    p[0] = i; least.fill(Infinity); used.fill(0);
    do {
      used[j0] = 1;
      const i0 = p[j0], row = (i0 - 1) * n - 1, u0 = u[i0];
      let step = Infinity, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) { const c = cost[row + j] - u0 - v[j]; if (c < least[j]) { least[j] = c; way[j] = j0; } if (least[j] < step) { step = least[j]; j1 = j; } }
      for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += step; v[j] -= step; } else least[j] -= step;
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const out = new Int32Array(n);
  for (let j = 1; j <= n; j++) out[p[j] - 1] = j - 1;
  return out;
}
/** Swaps the noises inside teams of 64 so that the lines are short all together. */
function pairUp(z, e, size, d) {
  for (let from = 0; from < size; from += TEAM) {
    const n = Math.min(TEAM, size - from), cost = new Float64Array(n * n), Z = z.subarray(from * d, (from + n) * d), E = e.subarray(from * d, (from + n) * d), old = Float64Array.from(E);
    for (let i = 0, q = 0; i < n; i++) for (let j = 0; j < n; j++) { let v = 0; for (let k = 0; k < d; k++) v += (Z[i * d + k] - old[j * d + k]) ** 2; cost[q++] = v; }
    match(cost, n).forEach((j, i) => E.set(old.subarray(j * d, j * d + d), i * d));
  }
}
const lengthOf = (z, e, n, d) => { let sum = 0; for (let i = 0; i < n; i++) { let v = 0; for (let j = 0, q = i * d; j < d; j++, q++) v += (z[q] - e[q]) ** 2; sum += Math.sqrt(v) / n; } return sum; };

/* ── Training ── */
function* train({ X, y, n, d, classes, columns, params, way, rng, look, show, data }) {
  const { steps, solver, size, width, rate } = params, net = way !== 'rows', rounds = net ? params.rounds : 0, between = Math.max(1, Math.round(30 / steps)), of = SLIDE + rounds + steps * between + 1;
  const picture = Array.isArray(data?.picture) && data.picture[0] * data.picture[1] === d ? [...data.picture] : null, S = frameOf(X, n, d, picture), { Z } = S;
  const keep = net ? 0 : Math.max(2, Math.min(KNOWN, Math.floor(200000 / d))), rows = net ? null : n <= keep ? Z : takeRows(Z, d, rng.fork('rows').some(n, keep));
  const s = build({ way, solver, steps, d, width, picture, most: data?.most ?? 16, columns: columns.slice(0, 500), show: [...show], mean: S.mean, scale: S.scale, rows }, rng.fork('weights'));
  const groups = data?.truth?.groups?.[0]?.mean?.length === d ? groupsField(data.truth.groups, d, S) : null, seen = (x, k, mix, C, E) => see(s, x, k, mix, C, E);
  const pair = way === 'paired' ? (z, e, k) => pairUp(z, e, k, d) : null, questions = { Z, n, d, mixOf: mixAt, coefs, see: seen, ask: net ? s.guess.ask : null, pair };
  let exam = examOf({ ...questions, rng: rng.fork('exam'), truth: way === 'rows' || way === 'straight' ? groups : null });
  const count = cloudOf(d), eye = rng.fork('picture'), paint = look ? painter({ n, d, columns, classes, y, show }, S, picture, count) : null, unit = 4 * weightsOf(d, width) + 40 * d + 300;
  let loss = exam.loss(), off = exam.off(), slope = 0, work = 0;
  const same = way === 'straight', floor = same ? exam.floor() : null, first = loss, valuesOf = (more) => ({ loss, ...(floor === null ? {} : { floor }), ...(off === null ? {} : { off }), ...more }), apart = energyTo(Z, n, d, 400, true);

  /* each row gets a noise, and a straight line to it */
  const m = look ? paint.count : 0, e0 = look ? noiseOf(m, d, eye) : null, film = look ? paint.film() : null;
  if (look && way === 'paired') pairUp(paint.clean, e0, m, d);
  const mid = look ? rowsField(paint.clean, m, d) : null, lines = (t, k = paint.walks) => Array.from({ length: k }, (_, r) => [paint.spot(paint.clean, r), paint.spot(slid(t), r)]);
  const slid = (t) => { const x = new Float64Array(m * d); for (let q = 0; q < x.length; q++) x[q] = t * paint.clean[q] + (1 - t) * e0[q]; return x; };
  const flowing = (t) => (g, k, out) => { const a = Math.min(t, 0.95); mid.clean(g, k, a, 1 - a, out); for (let q = 0; q < k * d; q++) out[q] = (out[q] - g[q]) / (1 - a); };
  const images = (title, x, k, place) => (picture ? { pictures: { ...paint.pictures(x, k, s.most), title } } : { pictures: { ...film.put(x, k, place), title: 'Into noise, and back' } });
  if (yield look
    ? { phase: 'slide', step: 0, of, eq: 'line', put: { t: 1 }, say: `${many(n)} ${n === 1 ? 'row' : 'rows'}, not moved yet. Each gets a partner made of pure noise${way === 'paired' ? ', chosen so that all lines are short' : ', by chance'}, and slides along a straight line to it.`, values: valuesOf({ apart: 0 }),
      views: { plane: paint.plane(paint.clean, m, 1, 0, { title: 'The rows over their density', c: paint.known, whole: true }), flow: paint.flow(flowing(0.95), 'Mean velocity, t = 1', lines(1), paint.spot(paint.clean, 0)), series: paint.series(paint.clean, m, 1, 0, true), ...images('Rows slide into noise', paint.clean, m, 0), 'bars:steps': compare(net ? 'before the training' : null) } }
    : { phase: 'slide', step: 0, of, values: valuesOf() }) return s;
  if (look) for (let k = 1; k <= SLIDE; k++) {
    const t = 1 - k / SLIDE, x = slid(t);
    if (yield { phase: 'slide', step: k, of, eq: k % 2 ? 'line' : 'marginal', put: { t: say(t) }, values: valuesOf({ apart: apart(x, m) }),
      say: k % 2 ? `t = ${say(t, 2)}: every point has ${say(100 * (1 - t), 2)} % of the way to its noise behind it. A line has a mean length of ${say(lengthOf(paint.clean, e0, m, d), 3)}.` : `t = ${say(t, 2)}: lines cross, so one place has many velocities. The arrows show their mean.`,
      views: { plane: paint.plane(x, m, t, 1 - t, { title: `On the straight lines, t = ${say(t, 2)}`, c: paint.known }), flow: paint.flow(flowing(t), `Mean velocity, t = ${say(t, 2)}`, lines(t), paint.spot(x, 0)), series: paint.series(x, m, t, 1 - t), ...images(`Rows slide into noise, t = ${say(t, 2)}`, x, m, (0.999 * k) / SLIDE) } }) return s;
  }

  if (net) {
    /* learn the mean velocity */
    const learner = makeLearner(s.guess, { d, size, rate, rounds, average: params.average }), { net: tape } = s.guess, before = new Float64Array(tape.size), half = way === 'again' ? Math.ceil(rounds / 2) : Infinity;
    const plain = fillerOf({ Z, n, d, size, rng: rng.fork('learn'), mixOf: mixAt, coefs, pair });
    let fill = plain;
    const shown = look ? thin(rounds, 42) : () => false, middle = Math.round(rounds / 2), start = look ? noiseOf(count, d, eye) : null;
    if (look && (yield near(SLIDE, 'Before the training'))) return s;
    for (let round = 1; round <= rounds; round++) {
      const step = SLIDE + round;
      if (round === 1) before.set(tape.theta);
      ({ slope } = learner.step(fill));
      work += size * unit;
      if (round === half) {                              // rectified flow: from now on the pairs are the two ends of a path of the field that was learned
        learner.settle();
        const dice = rng.fork('again'), from = noiseOf(STOCK, d, dice), to = Float64Array.from(from), old = pathLook(from, 20);
        for (const _ of walk(s, to, STOCK, dice, CAREFUL, 'heun')) if (!look && (work += 40 * STOCK * unit) > 2e8) { work = 0; if (yield { phase: 'again', step, of, values: valuesOf() }) return s; }   // eslint-disable-line no-unused-vars
        fill = fillerOf({ Z: to, n: STOCK, d, size, rng: dice, mixOf: mixAt, coefs, mate: from });
        exam = examOf({ ...questions, Z: to, n: STOCK, mate: from, rng: dice, truth: null }); loss = exam.loss();
        if (look && (yield { phase: 'again', step, of, eq: 'again', put: {}, values: valuesOf({ slope }), say: `${many(STOCK)} noises were carried to the end with the field so far. Each noise and its end are a new pair. ${longer(old)}`, views: { plane: paint.plane(to, Math.min(STOCK, count), 1, 0, { title: 'The ends of the new pairs' }) } })) return s;
      }
      if (!shown(round) && (look || work < 2e8) && round !== rounds) continue;
      work = 0;
      learner.settle(); loss = exam.loss(); off = exam.off();
      if (!Number.isFinite(loss) || loss > 1e3 * (1 + first)) {
        tape.theta.set(before); loss = exam.loss(); off = exam.off();
        yield look ? { phase: 'learn', step, of, eq: 'step', put: { '\\eta': rate }, say: 'The steps are too long: the loss explodes instead of falling. Take a smaller learning rate.', values: valuesOf() } : { phase: 'learn', step, of, values: valuesOf() };
        return s;
      }
      if (!look) { if (yield { phase: 'learn', step, of, values: valuesOf({ slope }) }) return s; continue; }
      const z = Float64Array.from(start);
      for (const _ of walk(s, z, count, eye, 5, 'euler'));                                                                   // eslint-disable-line no-unused-vars
      if (yield { phase: 'learn', step, of, eq: 'loss', put: { L: say(loss) }, values: valuesOf({ apart: apart(z, count), slope }),
        say: `Step ${round}: the net misses the velocity of a line by ${say(loss)} on average, squared.${off === null ? '' : ` Its field is ${say(100 * off, 2)} % off the true one.`}${floor === null ? '' : ` The best possible is ${say(floor)}.`}`,
        views: { plane: paint.plane(z, count, 1, 0, { title: 'What the net of this moment would make, in 5 steps' }), flow: paint.flow(speedAt(0.5), 'Learned velocity'), series: paint.series(z, count, 1, 0), ...(picture ? images('What the net of this moment would make, in 5 steps', z, count, 0) : {}) } }) return s;
      if (round === middle && round < rounds && way !== 'again' && (yield near(step, 'Half way'))) return s;
    }
    if (look && (yield near(SLIDE + rounds, 'After the training'))) return s;
  }

  /* from noise to new rows */
  const steer = rng.fork('walk'), z = noiseOf(count, d, steer), all = steps * between, shownBack = look ? thin(all, 64) : () => false, trail = look ? Array.from({ length: paint.walks }, (_, r) => [paint.spot(z, r)]) : null, base = SLIDE + rounds;
  const cost = SOLVERS[solver].asks * count * (net ? 1.6 * weightsOf(d, width) + 400 : 3 * (rows.length + rows.length / d)), moved = new Float64Array(count), begin = Float64Array.from(z);
  if (look && (yield { phase: 'flow', step: base, of, eq: solver, put: { t: 0 }, values: valuesOf({ apart: apart(z, count) }), say: `${count} points of pure noise. From here on each follows the arrows, in ${steps} ${steps === 1 ? 'step' : 'steps'} of the length ${say(1 / steps, 2)}.`,
    views: { plane: paint.plane(z, count, 0, 1, { title: 'Pure noise, t = 0' }), flow: paint.flow(speedAt(0), 'Wind, 7 paths, t = 0', trail, trail[0][0]), series: paint.series(z, count, 0, 1), ...images('Pure noise, t = 0', z, count, 1) } })) return s;
  let old = look ? Float64Array.from(z) : null;
  for (const { k, t, V, h } of walk(s, z, count, steer)) {
    work += cost;
    for (let i = 0; i < count; i++) { let v = 0; for (let j = 0, q = i * d; j < d; j++, q++) v += V[q] * V[q]; moved[i] += h * Math.sqrt(v); }
    if (!look) { if (work > 2e8) { work = 0; if (yield { phase: 'flow', step: base + k * between, of, values: valuesOf() }) return s; } continue; }
    for (let part = 1; part <= between; part++) {        // inside a step a point goes straight, a few frames show it
      const no = (k - 1) * between + part;
      if (!shownBack(no)) continue;
      const f = part / between, x = part === between ? z : Float64Array.from(old, (v, q) => v + f * h * V[q]), now = t - h + f * h, fast = Math.hypot(...V.subarray(0, d));
      const path = trail.map((p, i) => [...p, paint.spot(x, i)]);
      if (yield { phase: 'flow', step: base + no, of, eq: solver, put: { t: say(t - h), h: say(h) }, values: valuesOf({ apart: apart(x, count) }),
        say: `Step ${k} of ${steps}, t = ${say(now, 2)}: point 1 goes ${d <= 3 ? `with the velocity (${Array.from(V.subarray(0, d), (v) => say(v, 2)).join(', ')})` : `with the speed ${say(fast, 3)}`}, ${part < between ? 'straight on until the step ends' : `${say(h * fast, 2)} in this step`}.`,
        views: { plane: paint.plane(x, count, now, 1 - now, { title: `New rows on the way, t = ${say(now, 2)}` }), ...(part === between || part === 1 ? { flow: paint.flow(speedAt(part === between ? t : t - h), `Wind, 7 paths, t = ${say(part === between ? t : t - h, 2)}`, path, path[0].at(-1)) } : {}), series: paint.series(x, count, now, 1 - now), ...images(`Noise becomes rows, t = ${say(now, 2)}`, x, count, 1 + (0.999 * no) / all) } }) return s;
    }
    if (shownBack(k * between)) trail.forEach((p, i) => p.push(paint.spot(z, i)));
    old.set(z);
  }
  s.made = z;
  const end = apart(z, count);
  const bend = moved.reduce((t, v) => t + v, 0) / Math.max(1e-12, count * lengthOf(z, begin, count, d));
  yield look
    ? { phase: 'done', step: of, of, eq: 'energy', put: { D: end ? say(end) : 'about 0' }, values: valuesOf({ apart: end }), say: `${count} new rows. ${longer(bend)} ${nearest(z, count, Z, n, d)}`,
      views: { plane: paint.plane(z, count, 1, 0, { title: 'New rows over the density of the old ones' }), series: paint.series(z, count, 1, 0), 'bars:steps': compare(null) } }
    : { phase: 'done', step: of, of, values: valuesOf({ apart: end }) };
  return s;

  function speedAt(t) { return (g, k, out) => { speed(s, g, k, t, out); }; }
  /** How much longer than a straight line the paths are: 1 is straight. */
  function pathLook(from, K) {
    const k = 128, x = Float64Array.from(from.subarray(0, k * d)), way = new Float64Array(k);
    for (const { V, h } of walk(s, x, k, null, K, 'euler')) for (let i = 0; i < k; i++) { let v = 0; for (let j = 0, q = i * d; j < d; j++, q++) v += V[q] * V[q]; way[i] += h * Math.sqrt(v); }
    return way.reduce((t, v) => t + v, 0) / Math.max(1e-12, k * lengthOf(x, from, k, d));
  }
  /** How good the new rows are when the field may be asked 1, 2, 4, 8 and 16 times for each. */
  function compare(when) {
    const items = [], k = d > 8 ? Math.min(count, 160) : 400, judge = makeRng('steps');
    for (const asks of [1, 2, 4, 8, 16]) for (const how of net ? ['euler', 'heun'] : ['euler']) if (asks >= SOLVERS[how].asks) items.push({ label: `asked ${asks === 1 ? 'once' : `${asks} times`}, ${SOLVERS[how].name}`, value: apart(make(s, k, judge.fork('one cloud'), asks / SOLVERS[how].asks, how), k), tone: how === 'euler' ? 'a' : 'b' });
    return { title: `Distance by looks${when ? `, ${when}` : ''}`, items };
  }
  /** One row, its noise, and what the net makes of it. */
  function near(step, when) {
    const mix = mixAt(0.5), q = closeUp({ paint, d, mix, see: seen }), m = paint.count;
    return {
      phase: 'guess', step, of, eq: 'loss', put: { t: 0.5, L: say(4 * q.one) }, values: valuesOf(slope ? { slope } : {}),
      say: d <= 3 ? `${when}: the marked line ends at the noise ${q.true}, the net expects ${q.seen}. The mean squared miss of its velocity is ${say(4 * q.one)}.` : `${when}: the velocity of one line is missed by ${say(4 * q.one)} on average over the ${d} numbers, squared, and by ${say(4 * q.all)} over all rows.`,
      views: { plane: { ...paint.plane(q.at, m, mix.a, mix.s, { title: 'Half way, t = 0.5, and one guess', c: paint.known }), ...q.marks }, flow: paint.flow(speedAt(0.5), net ? 'Learned velocity' : 'Velocity, t = 0.5'), series: paint.series(q.at, m, mix.a, mix.s) },
    };
  }
}

/** m new rows in the units of the data, from a new cloud of noise. Pictures stay between white and black. */
function settled(s, z, m) { const out = unapply(z, m, s.d, s); return s.picture ? out.map((v) => Math.min(s.most, Math.max(0, v))) : out; }
const LEARNED = ['straight', 'paired', 'again'];

export default {
  slug: 'flow-matching',
  task: 'generation',
  split: 'random',
  needs: { y: 'none', rows: [2, 200000], features: [2, 500] },
  params: [
    { id: 'steps', label: 'Steps', sign: 'K', kind: 'whole', min: 1, max: 200, step: 1, def: 10, log: true, say: 'In how many steps the way from noise to data is walked.' },
    { id: 'solver', label: 'How to take a step', kind: 'choice', choices: [['euler', 'Euler, one look'], ['heun', 'Heun, two looks'], ['rk4', 'Runge-Kutta, four looks']], def: 'euler', say: 'More looks at the field for each step, and a smaller error.' },
    { id: 'rounds', label: 'Training steps', sign: 'T', kind: 'whole', min: 50, max: 20000, step: 50, def: 600, log: true, ways: LEARNED, say: 'How often the net is corrected, each time with one batch.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 4, max: 512, step: 4, def: 64, ways: LEARNED, say: 'So many lines, each looked at in one point, decide one step.' },
    { id: 'width', label: 'Units in a layer', kind: 'whole', min: 8, max: 256, step: 8, def: 64, ways: LEARNED, say: 'The net has two hidden layers of this width.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.05, step: 0.0001, def: 0.008, log: true, ways: LEARNED, say: 'How far Adam moves the weights at the start. It falls to zero along a cosine.' },
    { id: 'average', label: 'Use the mean of the weights', kind: 'switch', def: true, ways: LEARNED, say: 'A running mean over the last steps makes the net calmer.' },
  ],
  ways: [
    { id: 'straight', label: 'Partners by chance', say: 'Each row gets any noise. The plain form of flow matching.' },
    { id: 'paired', label: 'Near partners', say: 'In each batch the noises are dealt out so that the lines are short.' },
    { id: 'again', label: 'Learn twice', say: 'The ends of the paths of the first half are the pairs of the second. The paths get straighter.' },
    { id: 'rows', label: 'No net, the formula', say: 'For known rows the mean velocity has a formula. It learns them by heart.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const { steps, rounds, size, width, solver } = params, w = weightsOf(d, width), net = way !== 'rows', m = cloudOf(d), few = Math.min(n, KNOWN, Math.max(2, Math.floor(200000 / d)));
    const ask = net ? 0.7 * w + 300 + 15 * d : 3 * few * d + 10 * few, walks = m * steps * (ask + 30 * d) * SOLVERS[solver].asks;
    const pairs = way === 'paired' ? rounds * Math.ceil(size / TEAM) * (TEAM * TEAM * (d + 110)) : 0, again = way === 'again' ? 2 * STOCK * CAREFUL * ask : 0;
    const learn = net ? rounds * (size * (2 * w + 25 * d + 500) + 8 * w) : 0, pictures = look ? 110 * (m * Math.min(n, m) * 2 * (d + 8) + 3e6 + 221 * m * 3 * d) + (net ? 46 * m * 5 : 0) * ask + 120 * m * ask : 0;
    return { ops: learn + walks + pairs + again + examCost(n, d) + ask * looksOf({ n, d, stops: net ? STOPS.length : 0, learn: 2.5 * learn, look }) + 60 * n * d + pictures + 1e7, bytes: 8 * (n * d + 9 * w + 3 * (size + 1024) * (d + 6 + 6 * width) + 12 * m * d + 1280 * d + (way === 'again' ? 4 * STOCK * d : 0) + (net ? 0 : few * d)) + 6e6 + (look ? 3e7 : 0) };
  },
  grads({ X, n, d, way, rng }) {
    if (way === 'rows') return [];
    const size = Math.min(n, 12), S = frameOf(X, n, d), s = build({ way, solver: 'euler', steps: 5, d, width: 7, picture: null, most: 1, columns: [], show: [0, 1], ...S, rows: null }, rng), q = { x: new Float64Array(size * d), aim: new Float64Array(size * d), time: new Float64Array(size) };
    fillerOf({ Z: S.Z, n, d, size, rng, mixOf: mixAt, coefs, pair: way === 'paired' ? (z, e, k) => pairUp(z, e, k, d) : null })(q);
    return [asFunction('mean squared miss of the velocity', s.guess.net, () => s.guess.loss(q.x, size, q.time, q.aim))];
  },
  train,
  stream: piecesOf({
    make: build, noiseOf, phases: { first: 'slide', made: 'flow', again: 'again' }, mixOf: () => mixAt, coefs: () => coefs, see: (...a) => see(...a), pair: (s) => (s.way === 'paired' ? (z, e, k) => pairUp(z, e, k, s.d) : null),
    sample(s, x, n) { for (const _ of walk(s, x, n, null, 5, 'euler')); },                                                   // eslint-disable-line no-unused-vars
    arrows: (s) => ({ title: 'Learned velocity', push: (g, k, out) => { speed(s, g, k, 0.5, out); } }),
    again: { most: (d) => Math.min(STOCK, Math.max(64, Math.floor(1e5 / d))), looks: 2 * CAREFUL, carry(s, m, rng) { const from = noiseOf(m, s.d, rng), to = Float64Array.from(from); for (const _ of walk(s, to, m, rng, CAREFUL, 'heun')); return { from, to }; } },   // eslint-disable-line no-unused-vars
  }),
  predict,
  more: (s, m, rng) => settled(s, make(s, m, rng), m),
  score(s, { X, n }) {
    if (!n) return {};
    const { d, mean, scale } = s, Z = Float64Array.from(X.subarray(0, n * d), (v, i) => (v - mean[i % d]) / scale[i % d]), made = s.made ?? make(s, Math.min(100, MADE), makeRng('score'), Math.min(s.steps, 25)), few = Math.min(n, 200), ask = (x, k, mix, C, E) => see(s, x, k, mix, C, E);
    return { apart: energy(made, made.length / d, Z, n, d, 400), density: predict(s, X, few).reduce((a, v) => a + v / few, 0), ...(s.way === 'again' ? {} : { miss: missOf({ Z, n, d, mixOf: mixAt, coefs, see: ask, ask: s.guess?.ask, pair: s.way === 'paired' ? (z, e, k) => pairUp(z, e, k, d) : null }) }) };
  },
  scoreNames: { apart: { label: 'Energy distance to the rows', better: 'down', form: 'number' }, density: { label: 'Mean log density of a row', better: 'up', form: 'number' }, miss: { label: 'Mean squared miss', better: 'down', form: 'number' } },
  ask: [{
    id: 'make', title: 'Make new rows', button: 'Make them', say: 'The trained model stays as it is, only the way from noise to data changes.',
    fields: [
      { id: 'steps', label: 'Steps', kind: 'whole', min: 1, max: 100, step: 1, def: 4, log: true, say: 'One step is a single straight jump from noise to data.' },
      { id: 'solver', label: 'How to take a step', kind: 'choice', choices: [['euler', 'Euler'], ['heun', 'Heun'], ['rk4', 'Runge-Kutta']], def: 'euler', say: 'One, two or four looks at the field for each step.' },
    ],
    * answer(s, { steps, solver }, { rng }) {
      const m = s.picture ? 20 : 300, x = noiseOf(m, s.d, rng), keep = thin(steps, 24);
      yield { text: `${m} points of pure noise.`, views: sheet(s, x, m, settled) };
      for (const { k, t } of walk(s, x, m, rng, steps, solver)) if (keep(k)) yield { text: k < steps ? `Step ${k} of ${steps}, t = ${say(t, 2)}.` : `${m} new rows after ${steps} ${steps === 1 ? 'step' : 'steps'}, the field was asked ${say(steps * SOLVERS[solver].asks)} ${steps * SOLVERS[solver].asks === 1 ? 'time' : 'times'} for each.`, views: sheet(s, x, m, settled) };
    },
  }],
  save: ({ guess, field, rows, made, picture, mean, scale, ...s }) => ({ ...s, picture: picture ?? [], mean: Array.from(mean), scale: Array.from(scale), ...(field ? { rows: Array.from(rows) } : { theta: guess.net.save().theta }), made: Array.from(made ?? []) }),
  load(j) {
    const list = (v) => Float64Array.from(v), s = build({ ...j, picture: j.picture.length ? j.picture : null, mean: list(j.mean), scale: list(j.scale), rows: j.rows ? list(j.rows) : null });
    if (s.guess) s.guess.net.load({ theta: j.theta });
    s.made = j.made.length ? list(j.made) : null;
    return s;
  },
};
