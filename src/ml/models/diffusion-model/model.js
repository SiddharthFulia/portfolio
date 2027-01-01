// A diffusion model. Noise is mixed into the rows step by step, x = √ᾱ·z + √(1−ᾱ)·ε, a net learns to tell the two apart again, and the walk
// back turns pure noise into new rows. Three targets for the net, and one way without a net: for known rows the best guess has a formula.
import { takeRows, unapply } from '../../core/data.js';
import { say, thin } from '../../core/fit.js';
import { asFunction } from '../../core/nn/index.js';
import { makeRng } from '../../core/rng.js';
import { boundOf, carried, energy, energyTo, frameOf, groupsField, makeGuess, makeLearner, rowsField, weightsOf } from '../_noise/field.js';
import { painter, sheet } from '../_noise/draw.js';
import { closeUp, examCost, examOf, fillerOf, looksOf, many, missOf, nearest } from '../_noise/exam.js';
import { piecesOf } from '../_noise/pieces.js';

const DISSOLVE = 24, END = 0.01, MADE = 240, KNOWN = 2000;
/** Rows made for the pictures: fewer when they have many columns. */
const cloudOf = (d) => Math.max(8, Math.min(MADE, Math.floor(1200 / Math.sqrt(d))));
const WORDS = { noise: 'noise', clean: 'clean row', velocity: 'velocity' };

/* ── How the noise grows: B(t) = ∫β, and ᾱ = exp(−B). All three end at ᾱ(1) = exp(−10.05) ── */
const S0 = (0.008 / 1.008) * (Math.PI / 2), S1 = Math.acos(Math.exp(-5.025) * Math.cos(S0)) - S0;
const GROW = {
  linear: { B: (t) => 0.1 * t + 9.95 * t * t, beta: (t) => 0.1 + 19.9 * t },
  cosine: { B: (t) => 2 * Math.log(Math.cos(S0) / Math.cos(S0 + S1 * t)), beta: (t) => 2 * S1 * Math.tan(S0 + S1 * t) },
  steady: { B: (t) => 10.05 * t, beta: () => 10.05 },
};
/** What is left of the row (a) and how strong the noise is (s) at time t. */
export const mixAt = (schedule, t) => { const B = GROW[schedule].B(t); return { t, a: Math.exp(-B / 2), s: Math.sqrt(-Math.expm1(-B)) }; };
/** The time at which log(a²/s²) is h. */
function timeOf(schedule, h) { let low = 1e-6, high = 1; for (let i = 0; i < 50; i++) { const t = (low + high) / 2, { a, s } = mixAt(schedule, t); if (2 * Math.log(a / s) > h) low = t; else high = t; } return mixAt(schedule, (low + high) / 2); }

/** What the net has to say for a row z with the noise ε: α·z + β·ε. */
const coefsOf = (way) => ({ a, s }) => (way === 'clean' ? [1, 0] : way === 'velocity' ? [-s, a] : [0, 1]);

/* ── The state: the scale of the columns and the field, either a net or the rows themselves ── */
function build(j, rng = makeRng(1)) {
  const { way, schedule, sampler, steps, d, width, picture, most, columns, show, mean, scale, low, high, rows } = j;
  const s = { way, schedule, sampler, steps, d, width, picture, most, columns, show, mean, scale, low, high, rows, made: null };
  if (way === 'rows') s.field = rowsField(rows, rows.length / d, d); else s.guess = makeGuess({ d, width, skip: way === 'noise' }, rng);
  return s;
}

/**
 * The field at time t for n points x: C, the clean row that is expected, and E, the noise that is seen. The true mean of clean rows never leaves the
 * range of the rows, so the guess of a net is held there (cut), with one deviation of room on each side.
 */
function see(s, x, n, { t, a, s: w }, C, E, cut = true) {
  const { d, low, high } = s, N = n * d;
  if (s.field) s.field.clean(x, n, a, w, C);
  else {
    s.guess.ask(x, n, t, C);
    if (s.way === 'noise') for (let q = 0; q < N; q++) C[q] = (x[q] - w * C[q]) / a;
    if (s.way === 'velocity') for (let q = 0; q < N; q++) C[q] = a * x[q] - w * C[q];
    if (cut) for (let i = 0, q = 0; i < n; i++) for (let j = 0; j < d; j++, q++) C[q] = Math.min(high[j] + 1, Math.max(low[j] - 1, C[q]));
  }
  for (let q = 0; q < N; q++) E[q] = (x[q] - a * C[q]) / w;
}

/** The way back in K steps, x is changed in place. Before each step nothing, after it a report: the time, and the clean rows that were expected. */
export function* walk(s, x, n, rng, K = s.steps, how = s.sampler) {
  const N = n * s.d, C = new Float64Array(N), E = new Float64Array(N), C2 = how === 'heun' ? new Float64Array(N) : null, E2 = how === 'heun' ? new Float64Array(N) : null;
  for (let k = K; k >= 1; k--) {
    const now = mixAt(s.schedule, k / K), next = k > 1 ? mixAt(s.schedule, (k - 1) / K) : { t: 0, a: 1, s: 0 };
    see(s, x, n, now, C, E);
    const chance = how === 'ddpm' ? (next.s * next.s / (now.s * now.s)) * (1 - (now.a * now.a) / (next.a * next.a)) : 0, stay = Math.sqrt(Math.max(0, next.s * next.s - chance)), jump = Math.sqrt(chance);
    if (how === 'heun' && k > 1) {                       // the flow equation du/dλ = ε in u = x/a and λ = s/a, with the mean of two slopes
      const y = new Float64Array(N), way = next.s / next.a - now.s / now.a;
      for (let q = 0; q < N; q++) y[q] = next.a * C[q] + next.s * E[q];
      see(s, y, n, next, C2, E2);
      for (let q = 0; q < N; q++) x[q] = next.a * (x[q] / now.a + (way / 2) * (E[q] + E2[q]));
    } else for (let q = 0; q < N; q++) x[q] = next.a * C[q] + stay * E[q] + (jump > 0 ? jump * rng.normal() : 0);
    yield { k, now, next, C, jump };
  }
}
const noiseOf = (n, d, rng) => { const x = new Float64Array(n * d); for (let q = 0; q < x.length; q++) x[q] = rng.normal(); return x; };
function make(s, n, rng, K, how) { const x = noiseOf(n, s.d, rng); for (const _ of walk(s, x, n, rng, K, how)); return x; }   // eslint-disable-line no-unused-vars

/* ── How likely a row is ── */
/**
 * log p of each row at the small noise of t = 0.01. The rows themselves: a sum of bells. Up to 8 columns: the flow equation carries the density along,
 * from the row to pure noise. More columns: the lower bound that follows from the loss.
 */
function predict(s, X, n) {
  const { d, mean, scale, schedule } = s, begin = mixAt(schedule, END), bound = !s.field && d > 8, a = bound ? 1 : begin.a, shift = scale.reduce((t, v) => t - Math.log(v), d * Math.log(a)), out = new Float64Array(n), PART = 512, stops = !s.field && !bound ? stopsOf(schedule, begin) : null;
  for (let from = 0; from < n; from += PART) {
    const m = Math.min(PART, n - from), z = new Float64Array(m * d);
    for (let i = 0, p = from * d; i < z.length; i++, p++) z[i] = (a * (X[p] - mean[i % d])) / scale[i % d];
    const log = s.field ? s.field.density(z, m, begin.a, begin.s) : !bound ? carried(z, m, d, stops, (p) => p.angle, pushOf(s, m)) : boundOf(z, m, d, { high: 2 * Math.log(begin.a / begin.s), low: 2 * Math.log(mixAt(schedule, 1).a), mixOf: (h) => timeOf(schedule, h), noise: (x, k, mix, E) => see(s, x, k, mix, new Float64Array(k * d), E), rng: makeRng('bound') });
    for (let i = 0; i < m; i++) out[from + i] = log[i] + shift;
  }
  return out;
}
/** From a row to the noise along the angle φ with a = cos φ and s = sin φ, in short steps first. There dx/dφ is the velocity v = a·ε − s·z. */
function stopsOf(schedule, first, N = 20) {
  const from = Math.atan2(first.s, first.a), to = 1.47;       // there a = 0.1, and the density is a normal one to three digits
  return Array.from({ length: N + 1 }, (_, k) => { const angle = from + (to - from) * (k / N) ** 1.5; return { ...timeOf(schedule, -2 * Math.log(Math.tan(angle))), angle }; });
}
function pushOf(s, n) {
  const C = new Float64Array(n * s.d);
  return (mix, x, k, V) => { see(s, x, k, mix, C, V, false); for (let q = 0; q < k * s.d; q++) V[q] = mix.a * V[q] - mix.s * C[q]; };
}

/* ── Training ── */
function* train({ X, y, n, d, classes, columns, params, way, rng, look, show, data }) {
  const { steps, sampler, schedule, size, width, rate } = params, net = way !== 'rows', rounds = net ? params.rounds : 0, of = DISSOLVE + rounds + steps + 1;
  const picture = Array.isArray(data?.picture) && data.picture[0] * data.picture[1] === d ? [...data.picture] : null, S = frameOf(X, n, d, picture), { Z } = S;
  const keep = net ? 0 : Math.max(2, Math.min(KNOWN, Math.floor(200000 / d))), rows = net ? null : n <= keep ? Z : takeRows(Z, d, rng.fork('rows').some(n, keep));
  const s = build({ way, schedule, sampler, steps, d, width, picture, most: data?.most ?? 16, columns: columns.slice(0, 500), show: [...show], mean: S.mean, scale: S.scale, low: S.low, high: S.high, rows }, rng.fork('weights'));
  const groups = data?.truth?.groups?.[0]?.mean?.length === d ? groupsField(data.truth.groups, d, S) : null, coefs = coefsOf(way), mixOf = (v) => mixAt(schedule, v);
  const exam = examOf({ Z, n, d, rng: rng.fork('exam'), truth: groups, mixOf, coefs, see: (x, k, mix, C, E) => see(s, x, k, mix, C, E), ask: net ? s.guess.ask : null });
  const count = cloudOf(d), eye = rng.fork('picture'), paint = look ? painter({ n, d, columns, classes, y, show }, S, picture, count) : null;
  const unit = 4 * weightsOf(d, width) + 40 * d + 300;
  let loss = exam.loss(), off = exam.off(), slope = 0, work = 0;
  const floor = exam.floor(), first = loss, valuesOf = (more) => ({ loss, ...(floor === null || !net ? {} : { floor }), ...(off === null ? {} : { off }), ...more });
  const apart = energyTo(Z, n, d, 400, true);

  /* rows into noise: the steps of the forward equation, which are known exactly */
  const m = look ? paint.count : 0, x = look ? Float64Array.from(paint.clean) : null, walks = look ? Array.from({ length: paint.walks }, (_, r) => [paint.spot(x, r)]) : null, film = look ? paint.film() : null;
  const pull = (t) => (g, k, out) => { const f = -0.5 * GROW[schedule].beta(t); for (let q = 0; q < k * d; q++) out[q] = f * g[q]; };
  const images = (title, z, k, place) => (picture ? { pictures: { ...paint.pictures(z, k, s.most), title } } : { pictures: film.put(z, k, place) });
  if (yield look
    ? { phase: 'dissolve', step: 0, of, eq: 'forward', put: { t: 0 }, say: `${many(n)} ${n === 1 ? 'row' : 'rows'}, not changed yet. From here on noise is mixed in, little by little, until nothing of them is left.`, values: valuesOf({ apart: 0 }),
      views: { plane: paint.plane(x, m, 1, 0, { title: 'The rows over their density', c: paint.known, whole: true }), flow: paint.flow(pull(0.02), 'Forward: pull, chance', walks, walks[0][0]), series: paint.series(x, m, 1, 0, true), ...images('Rows into noise', x, m, 0), 'bars:steps': compare(net ? 'before the training' : null) } }
    : { phase: 'dissolve', step: 0, of, values: valuesOf() }) return s;
  if (look) for (let k = 1; k <= DISSOLVE; k++) {
    const A = k > 1 ? mixAt(schedule, (k - 1) / DISSOLVE) : { a: 1, s: 0 }, B = mixAt(schedule, k / DISSOLVE), r = B.a / A.a, w = Math.sqrt(Math.max(0, B.s * B.s - r * r * A.s * A.s));
    for (let q = 0; q < x.length; q++) x[q] = r * x[q] + w * eye.normal();
    walks.forEach((p, i) => p.push(paint.spot(x, i)));
    if (yield { phase: 'dissolve', step: k, of, eq: k % 2 ? 'forward' : 'closed', put: k % 2 ? { t: say(B.t), '\\beta(t)': say(GROW[schedule].beta(B.t)) } : { t: say(B.t), '\\bar\\alpha_t': say(B.a * B.a) },
      say: `t = ${say(B.t, 2)}: a row still counts ${say(100 * B.a, 2)} % of itself, and the noise in it has the strength ${say(B.s, 2)}.`, values: valuesOf({ apart: apart(x, m) }),
      views: { plane: paint.plane(x, m, B.a, B.s, { title: `The rows with noise, t = ${say(B.t, 2)}`, c: paint.known }), flow: paint.flow(pull(B.t), 'Forward: pull, chance', walks, walks[0][k]), series: paint.series(x, m, B.a, B.s), ...images(`Rows into noise, t = ${say(B.t, 2)}`, x, m, 0.999 * k / DISSOLVE) } }) return s;
  }

  if (net) {
    /* learn to tell row and noise apart */
    const learner = makeLearner(s.guess, { d, size, rate, rounds, average: params.average }), fill = fillerOf({ Z, n, d, size, rng: rng.fork('learn'), mixOf, coefs }), { net: tape } = s.guess, before = new Float64Array(tape.size);
    const shown = look ? thin(rounds, 42) : () => false, middle = Math.round(rounds / 2), start = look ? noiseOf(count, d, eye) : null;
    if (look && (yield near(DISSOLVE, 'Before the training'))) return s;
    for (let round = 1; round <= rounds; round++) {
      const step = DISSOLVE + round;
      if (round === 1) before.set(tape.theta);
      ({ slope } = learner.step(fill));
      work += size * unit;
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
      for (const _ of walk(s, z, count, eye, 5, 'ddim'));                                                                    // eslint-disable-line no-unused-vars
      const mix = mixAt(schedule, 0.25);
      if (yield { phase: 'learn', step, of, eq: 'loss', put: { L: say(loss) }, values: valuesOf({ apart: apart(z, count), slope }),
        say: `Step ${round}: the net misses the ${WORDS[way]} by ${say(loss)} on average, squared.${off === null ? '' : ` Its field is ${say(100 * off, 2)} % off the true one.`}${floor === null ? '' : ` The best possible is ${say(floor)}.`}`,
        views: { plane: paint.plane(z, count, 1, 0, { title: 'What the net of this moment would make, in 5 steps' }), flow: paint.flow(against(mix), 'Learned field, t = 0.25'), series: paint.series(z, count, 1, 0), ...(picture ? images('What the net of this moment would make, in 5 steps', z, count) : {}) } }) return s;
      if (round === middle && round < rounds && (yield near(step, 'Half way'))) return s;
    }
    if (look && (yield near(DISSOLVE + rounds, 'After the training'))) return s;
  }

  /* from noise to new rows */
  const steer = rng.fork('walk'), z = noiseOf(count, d, steer), shownBack = look ? thin(steps, 64) : () => false, trail = look ? Array.from({ length: paint.walks }, (_, r) => [paint.spot(z, r)]) : null, base = DISSOLVE + rounds, cost = count * (net ? 1.6 * weightsOf(d, width) + 400 : 3 * (rows.length + rows.length / d)) * (sampler === 'heun' ? 2 : 1);
  if (look) {
    if (yield { phase: 'back', step: base, of, eq: EQ[sampler], put: { t: 1 }, values: valuesOf({ apart: apart(z, count) }), say: `${count} points of pure noise. ${net ? 'The net' : 'The formula'} says for each of them which clean row it expects, and the walk back begins.`,
      views: { plane: paint.plane(z, count, ...pairAt(1), { title: 'Pure noise, t = 1' }), flow: paint.flow(against(mixAt(schedule, 1)), 'Field, 7 walks, t = 1', trail, trail[0][0]), series: paint.series(z, count, ...pairAt(1)), ...images('Pure noise, t = 1', z, count, 1) } }) return s;
  }
  let old = look ? z.slice(0, d) : null;
  for (const { k, now, next, C, jump } of walk(s, z, count, steer)) {
    const step = base + steps - k + 1;
    work += cost;
    if (look) trail.forEach((p, i) => { if (shownBack(steps - k + 1)) p.push(paint.spot(z, i)); });
    if (!look) { if (work > 2e8) { work = 0; if (yield { phase: 'back', step, of, values: valuesOf() }) return s; } continue; }
    if (!shownBack(steps - k + 1)) { old = z.slice(0, d); continue; }
    let went = 0;
    for (let j = 0; j < d; j++) went += (z[j] - old[j]) ** 2;
    const word = d <= 3 ? `(${Array.from(C.subarray(0, d), (v, j) => say(v * s.scale[j] + s.mean[j], 2)).join(', ')})` : `a row ${say(Math.sqrt(went), 2)} away`;
    if (yield { phase: 'back', step, of, eq: EQ[sampler], put: { ...(sampler === 'ddim' ? { "t'": say(next.t), "\\bar\\alpha_{t'}": say(next.a * next.a) } : { t: say(now.t), '\\bar\\alpha_t': say(now.a * now.a) }), ...(jump > 0 ? { '\\tilde\\sigma_t': say(jump) } : {}) }, values: valuesOf({ apart: apart(z, count) }),
      say: d <= 3 ? `t = ${say(next.t, 2)}: for point 1 a clean row at ${word} is expected. It moves by ${say(Math.sqrt(went), 2)}${jump > 0 ? `, chance with the strength ${say(jump, 2)} included` : ', without chance'}.` : `t = ${say(next.t, 2)}: point 1 moves by ${say(Math.sqrt(went), 2)} towards the clean row that is expected${jump > 0 ? `, chance with the strength ${say(jump, 2)} included` : ''}.`,
      views: { plane: paint.plane(z, count, next.a, next.s, { title: `New rows on the way, t = ${say(next.t, 2)}` }), flow: paint.flow(against(next.t > 0 ? next : now), `Field, 7 walks, t = ${say(next.t, 2)}`, trail, trail[0].at(-1)), series: paint.series(z, count, next.a, next.s), ...images(`The way back, t = ${say(next.t, 2)}`, z, count, 1 + 0.999 * (steps - k + 1) / steps) } }) return s;
    old = z.slice(0, d);
  }
  s.made = z;
  const end = apart(z, count);
  yield look
    ? { phase: 'done', step: of, of, eq: 'energy', put: { D: end ? say(end) : 'about 0' }, values: valuesOf({ apart: end }), say: net ? `${count} new rows, ${end ? `their energy distance to the data is ${say(end)}` : 'too near the data for so few to show a distance'}. ${nearest(z, count, Z, n, d)}` : `${count} new rows. ${nearest(z, count, Z, n, d)}`,
      views: { plane: paint.plane(z, count, 1, 0, { title: 'New rows over the density of the old ones' }), series: paint.series(z, count, 1, 0), 'bars:steps': compare(null) } }
    : { phase: 'done', step: of, of, values: valuesOf({ apart: end }) };
  return s;

  function pairAt(t) { const { a, s: w } = mixAt(schedule, t); return [a, w]; }
  /** Against the noise that is seen: the direction of the score, times the strength of the noise. */
  function against(mix) { return (g, k, out) => { see(s, g, k, mix, new Float64Array(k * d), out); for (let q = 0; q < k * d; q++) out[q] = -out[q]; }; }
  /** How good the new rows are after 1, 2, 5, 10 and 25 steps, with chance and without. */
  function compare(when) {
    const items = [], k = d > 8 ? Math.min(count, 160) : 400, judge = makeRng('steps');
    for (const K of [1, 2, 5, 10, 25]) for (const how of ['ddim', 'ddpm']) items.push({ label: `${K} ${K === 1 ? 'step' : 'steps'}, ${how.toUpperCase()}`, value: apart(make(s, k, judge.fork('one cloud'), K, how), k), tone: how === 'ddim' ? 'a' : 'b' });
    return { title: `Distance by steps${when ? `, ${when}` : ''}`, items };
  }
  /** One row, its noise, and what the net makes of it. */
  function near(step, when) {
    const mix = mixAt(schedule, 0.3), q = closeUp({ paint, d, mix, see: (x, k, at, C, E) => see(s, x, k, at, C, E) }), m = paint.count;
    return {
      phase: 'guess', step, of, eq: 'loss', put: { t: 0.3, L: say(q.one) }, values: valuesOf(slope ? { slope } : {}),
      say: d <= 3 ? `${when}: the noise in the marked row is ${q.true}, the net sees ${q.seen}. That is a miss of ${say(q.one)}, and ${say(q.all)} over all rows.` : `${when}: the net misses the ${d} numbers of noise in one row by ${say(q.one)} on average, squared, and by ${say(q.all)} over all rows.`,
      views: { plane: { ...paint.plane(q.at, m, mix.a, mix.s, { title: 'Rows with noise at t = 0.3, and one guess', c: paint.known }), ...q.marks }, flow: paint.flow(against(mix), 'Field, t = 0.3'), series: paint.series(q.at, m, mix.a, mix.s) },
    };
  }
}
const EQ = { ddpm: 'ddpm', ddim: 'ddim', heun: 'heun' };

/** m new rows in the units of the data, from a new cloud of noise. */
function more(s, m, rng, K, how) { return settled(s, make(s, m, rng, K, how), m); }
/** Back to the units of the columns. Pictures stay between white and black. */
function settled(s, z, m) { const out = unapply(z, m, s.d, s); return s.picture ? out.map((v) => Math.min(s.most, Math.max(0, v))) : out; }

export default {
  slug: 'diffusion-model',
  task: 'generation',
  split: 'random',
  needs: { y: 'none', rows: [2, 200000], features: [2, 500] },
  params: [
    { id: 'steps', label: 'Steps back', sign: 'K', kind: 'whole', min: 1, max: 1000, step: 1, def: 50, log: true, say: 'In how many steps noise becomes new rows. Each step asks the net once.' },
    { id: 'sampler', label: 'How to walk back', kind: 'choice', choices: [['ddpm', 'DDPM, with chance'], ['ddim', 'DDIM, without chance'], ['heun', 'Heun, two looks a step']], def: 'ddpm', say: 'With chance the walk needs many steps, without it a few are enough.' },
    { id: 'schedule', label: 'How the noise grows', sign: '\\beta(t)', kind: 'choice', choices: [['linear', 'Linear'], ['cosine', 'Cosine'], ['steady', 'Constant']], def: 'linear', say: 'How quickly the rows drown in noise. All three end at the same strength.' },
    { id: 'rounds', label: 'Training steps', sign: 'T', kind: 'whole', min: 50, max: 20000, step: 50, def: 600, log: true, ways: ['noise', 'velocity', 'clean'], say: 'How often the net is corrected, each time with one batch.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 4, max: 512, step: 4, def: 64, ways: ['noise', 'velocity', 'clean'], say: 'So many rows, each with a time and a noise of its own, decide one step.' },
    { id: 'width', label: 'Units in a layer', kind: 'whole', min: 8, max: 256, step: 8, def: 64, ways: ['noise', 'velocity', 'clean'], say: 'The net has two hidden layers of this width.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.05, step: 0.0001, def: 0.008, log: true, ways: ['noise', 'velocity', 'clean'], say: 'How far Adam moves the weights at the start. It falls to zero along a cosine.' },
    { id: 'average', label: 'Use the mean of the weights', kind: 'switch', def: true, ways: ['noise', 'velocity', 'clean'], say: 'A running mean over the last steps makes the net calmer.' },
  ],
  ways: [
    { id: 'noise', label: 'Guess the noise', say: 'The net says which noise was mixed in. The way of the paper on DDPM.' },
    { id: 'velocity', label: 'Guess the velocity', say: 'The net says a mixture of noise and row that is well scaled at all times.' },
    { id: 'clean', label: 'Guess the clean row', say: 'The net says what was there before the noise.' },
    { id: 'rows', label: 'No net, the formula', say: 'For known rows the best guess has a formula. It learns them by heart.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const { steps, rounds, size, width, sampler } = params, w = weightsOf(d, width), net = way !== 'rows', m = cloudOf(d), few = Math.min(n, KNOWN, Math.max(2, Math.floor(200000 / d)));
    const ask = net ? 0.7 * w + 300 + 15 * d : 3 * few * d + 10 * few, walks = m * steps * (ask + 30 * d) * (sampler === 'heun' ? 2 : 1), floor = examCost(n, d);
    const learn = net ? rounds * (size * (2 * w + 25 * d + 500) + 8 * w) : 0, pictures = look ? 110 * (m * Math.min(n, m) * 2 * (d + 8) + 3e6) + (net ? 46 * m * 5 : 0) * ask + 172 * m * ask : 0;
    return { ops: learn + walks + floor + ask * looksOf({ n, d, stops: net ? 21 : 0, learn: 2.5 * learn, look }) + 60 * n * d + pictures + 1e7, bytes: 8 * (n * d + 9 * w + 3 * (size + 1024) * (d + 6 + 6 * width) + 12 * m * d + 1280 * d + (net ? 0 : few * d)) + 6e6 + (look ? 3e7 : 0) };
  },
  grads({ X, n, d, way, rng }) {
    if (way === 'rows') return [];
    const size = Math.min(n, 12), S = frameOf(X, n, d), s = build({ way, schedule: 'linear', sampler: 'ddim', steps: 5, d, width: 7, picture: null, most: 1, columns: [], show: [0, 1], ...S, rows: null }, rng), q = { x: new Float64Array(size * d), aim: new Float64Array(size * d), time: new Float64Array(size) };
    fillerOf({ Z: S.Z, n, d, size, rng, mixOf: (t) => mixAt('linear', t), coefs: coefsOf(way) })(q);
    return [asFunction(`mean squared miss of the ${WORDS[way]}`, s.guess.net, () => s.guess.loss(q.x, size, q.time, q.aim))];
  },
  train,
  stream: piecesOf({
    make: build, noiseOf, phases: { first: 'dissolve', made: 'back' }, mixOf: (s) => (t) => mixAt(s.schedule, t), coefs: (s) => coefsOf(s.way), see: (...a) => see(...a),
    sample(s, x, n) { for (const _ of walk(s, x, n, null, 5, 'ddim')); },                                                    // eslint-disable-line no-unused-vars
    arrows: (s) => ({ title: 'Learned field, t = 0.25', push: (g, k, out) => { see(s, g, k, mixAt(s.schedule, 0.25), new Float64Array(k * s.d), out); for (let q = 0; q < k * s.d; q++) out[q] = -out[q]; } }),
  }),
  predict,
  more: (s, m, rng) => more(s, m, rng),
  score(s, { X, n }) {
    if (!n) return {};
    const { d, mean, scale } = s, Z = Float64Array.from(X.subarray(0, n * d), (v, i) => (v - mean[i % d]) / scale[i % d]), made = s.made ?? make(s, Math.min(100, MADE), makeRng('score'), Math.min(s.steps, 25)), few = Math.min(n, 200), ask = (x, k, mix, C, E) => see(s, x, k, mix, C, E);
    return { apart: energy(made, made.length / d, Z, n, d, 400), density: predict(s, X, few).reduce((a, v) => a + v / few, 0), miss: missOf({ Z, n, d, mixOf: (t) => mixAt(s.schedule, t), coefs: coefsOf(s.way), see: ask, ask: s.guess?.ask }) };
  },
  scoreNames: { apart: { label: 'Energy distance to the rows', better: 'down', form: 'number' }, density: { label: 'Mean log density of a row', better: 'up', form: 'number' }, miss: { label: 'Mean squared miss', better: 'down', form: 'number' } },
  ask: [{
    id: 'make', title: 'Make new rows', button: 'Make them', say: 'The trained model stays as it is, only the walk back changes.',
    fields: [
      { id: 'steps', label: 'Steps back', kind: 'whole', min: 1, max: 200, step: 1, def: 20, log: true, say: 'With few steps the rows stay blurred between the groups.' },
      { id: 'sampler', label: 'How to walk back', kind: 'choice', choices: [['ddpm', 'DDPM'], ['ddim', 'DDIM'], ['heun', 'Heun']], def: 'ddim', say: 'With chance, without chance, or with two looks a step.' },
    ],
    * answer(s, { steps, sampler }, { rng }) {
      const m = s.picture ? 20 : 300, x = noiseOf(m, s.d, rng), keep = thin(steps, 24);
      yield { text: `${m} points of pure noise.`, views: sheet(s, x, m, settled) };
      for (const { k, next } of walk(s, x, m, rng, steps, sampler)) if (keep(steps - k + 1)) yield { text: k > 1 ? `Step ${steps - k + 1} of ${steps}, t = ${say(next.t, 2)}.` : `${m} new rows after ${steps} ${steps === 1 ? 'step' : 'steps'}, the net was asked ${sampler === 'heun' ? 2 * steps - 1 : steps} times for each.`, views: sheet(s, x, m, settled) };
    },
  }],
  save: ({ guess, field, rows, made, picture, mean, scale, low, high, ...s }) => ({ ...s, picture: picture ?? [], mean: Array.from(mean), scale: Array.from(scale), low: Array.from(low), high: Array.from(high), ...(field ? { rows: Array.from(rows) } : { theta: guess.net.save().theta }), made: Array.from(made ?? []) }),
  load(j) {
    const list = (v) => Float64Array.from(v), s = build({ ...j, picture: j.picture.length ? j.picture : null, mean: list(j.mean), scale: list(j.scale), low: list(j.low), high: list(j.high), rows: j.rows ? list(j.rows) : null });
    if (s.guess) s.guess.net.load({ theta: j.theta });
    s.made = j.made.length ? list(j.made) : null;
    return s;
  },
};
