// What diffusion and flow matching ask while they learn. For both, the net has to say aim = α·z + β·ε, with α and β that depend on the time.
import { say } from '../../core/fit.js';
import { makeRng } from '../../core/rng.js';
import { rowsField } from './field.js';

const FIRST = 0.001, EXAM = 320, KNOWN = 2000;
export const examCost = (n, d) => EXAM * Math.min(n, KNOWN) * (4 * d + 12);
/**
 * Looks at the field besides learning and walking, for the promise of a run: the examinations on the way and the scores of both parts of the rows.
 * learn: the steps of all learning. stops: places on the way to the noise where the density is followed, 0 when a formula gives it.
 */
export function looksOf({ n, d, stops, learn, look }) {
  const exams = 2 * EXAM * (5 + (look ? 46 : learn / 2e8)), miss = 2 * 5 * EXAM, scored = Math.min(n, 200) + Math.min(n / 4, 200);
  return exams + miss + scored * (!stops ? 1 : d > 8 ? 12 : stops * (2 * d + 2));
}

/**
 * 320 questions that stay the same. mixOf(t) → { t, a, s }, coefs(mix) → [α, β], see(x, n, mix, C, E): the clean rows and the noise that the model sees,
 * ask(x, n, time, out): what the net says, null without a net. truth: the field of the source of the rows, when it is known. pair, mate: as for a batch.
 */
export function examOf({ Z, n, d, rng, truth, mixOf, coefs, see, ask, pair = null, mate = null }) {
  const m = EXAM, x = new Float64Array(m * d), aim = new Float64Array(m * d), time = new Float64Array(m), mixes = [], row = new Float64Array(m * d), mixed = new Float64Array(m * d);
  const times = pair ? rng.order(m) : null;              // partners are dealt out in teams, and every team has to see all times
  for (let i = 0; i < m; i++) {
    const mix = mixOf(FIRST + (1 - 2 * FIRST) * (((times ? times[i] : i) + 0.5) / m)), r = rng.int(n);
    mixes.push(mix); time[i] = mix.t;
    for (let j = 0, q = i * d; j < d; j++, q++) { row[q] = Z[r * d + j]; mixed[q] = mate ? mate[r * d + j] : rng.normal(); }
  }
  if (pair) pair(row, mixed, m);
  for (let i = 0, q = 0; i < m; i++) { const { a, s } = mixes[i], [u, v] = coefs(mixes[i]); for (let j = 0; j < d; j++, q++) { x[q] = a * row[q] + s * mixed[q]; aim[q] = u * row[q] + v * mixed[q]; } }
  const out = new Float64Array(m * d), C = new Float64Array(d), E = new Float64Array(d), noise = truth ? new Float64Array(m * d) : null;
  const exact = (field, put) => { for (let i = 0; i < m; i++) { const { a, s } = mixes[i], p = i * d, [u, v] = coefs(mixes[i]); field.clean(x.subarray(p, p + d), 1, a, s, C); for (let j = 0; j < d; j++) put(p + j, C[j], (x[p + j] - a * C[j]) / s, u, v); } };
  const answer = (q, z, e, u, v) => { out[q] = u * z + v * e; }, miss = () => { let sum = 0; for (let q = 0; q < out.length; q++) sum += (out[q] - aim[q]) ** 2; return sum / out.length; };
  if (truth) exact(truth, (q, z, e) => { noise[q] = e; });
  const big = truth ? noise.reduce((t, v) => t + v * v, 0) : 1;
  return {
    /** The mean squared miss. */
    loss() {
      if (ask) ask(x, m, time, out);
      else for (let i = 0; i < m; i++) { const p = i * d, [u, v] = coefs(mixes[i]); see(x.subarray(p, p + d), 1, mixes[i], C, E); for (let j = 0; j < d; j++) answer(p + j, C[j], E[j], u, v); }
      return miss();
    },
    /** The least that any net can reach on these rows: what the formula misses. Only when there are few enough rows to ask them all. */
    floor: () => { if (n > KNOWN) return null; exact(rowsField(Z, n, d), answer); return miss(); },
    /** How far the noise that is seen is from the true one, in parts of its length. */
    off() { if (!truth) return null; let sum = 0; for (let i = 0; i < m; i++) { const p = i * d; see(x.subarray(p, p + d), 1, mixes[i], C, E); for (let j = 0; j < d; j++) sum += (E[j] - noise[p + j]) ** 2; } return Math.sqrt(sum / big); },
  };
}

/** The mean squared miss on these rows over 1,600 questions, always with the same noise. */
export function missOf(c) { const parts = 5; let sum = 0; for (let k = 0; k < parts; k++) sum += examOf({ ...c, rng: makeRng('miss').fork(String(k)), truth: null }).loss() / parts; return sum; }

/**
 * Fills a batch: a row by chance, a time of its own (spread evenly over the batch), noise. pair(z, e, size) may deal the noises out anew, mate has a fixed noise for every row, pick() names
 * the next row when chance should not.
 */
export function fillerOf({ Z, n, d, size, rng, mixOf, coefs, pair = null, mate = null, pick = null }) {
  const z = new Float64Array(size * d), e = new Float64Array(size * d);
  return ({ x, time, aim }) => {
    for (let i = 0, q = 0; i < size; i++) { time[i] = FIRST + (1 - FIRST) * ((i + rng.next()) / size); const r = (pick ? pick() : rng.int(n)) * d; for (let j = 0; j < d; j++, q++) { z[q] = Z[r + j]; e[q] = mate ? mate[r + j] : rng.normal(); } }
    if (pair) pair(z, e, size);
    for (let i = 0, q = 0; i < size; i++) { const mix = mixOf(time[i]), [u, v] = coefs(mix), { a, s } = mix; for (let j = 0; j < d; j++, q++) { x[q] = a * z[q] + s * e[q]; aim[q] = u * z[q] + v * e[q]; } }
  };
}

/** A whole number with commas: 1,024. */
export const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
/** times: length of the paths, measured in straight lines. */
export const longer = (times) => (times < 1.0005 ? 'Their paths are straight lines.' : `Their paths are ${say(100 * (times - 1), 2)} % longer than straight lines.`);
/** How near the new rows are to rows that were there before: a model that copies is no use. */
export function nearest(made, k, Z, n, d) {
  const few = Math.min(n, KNOWN), list = Int32Array.from({ length: few }, (_, i) => Math.floor((i * n) / few));
  const least = (p, self) => { let best = Infinity; for (const r of list) { if (r === self) continue; let v = 0; for (let j = 0; j < d; j++) v += (p[j] - Z[r * d + j]) ** 2; if (v < best) best = v; } return Math.sqrt(best); };
  const half = (all) => all.sort((a, b) => a - b)[all.length >> 1], a = half(Array.from({ length: k }, (_, i) => least(made.subarray(i * d, i * d + d), -1))), b = half(Array.from(list.slice(0, 200), (r) => least(Z.subarray(r * d, r * d + d), r)));
  return `The nearest old row is ${say(a < 1e-9 ? 0 : a, 2)} away at the median${Number.isFinite(b) ? `, between two old rows it is ${say(b, 2)}` : ''}.`;
}

/** One marked row, its noise, and what the net makes of it. Gives the numbers of the sentence and the marks for the plane. */
export function closeUp({ paint, d, mix, see }) {
  const dice = makeRng('close'), m = paint.count, r = Math.floor(0.37 * m), e = new Float64Array(m * d), at = new Float64Array(m * d), C = new Float64Array(m * d), E = new Float64Array(m * d);
  for (let q = 0; q < e.length; q++) { e[q] = dice.normal(); at[q] = mix.a * paint.clean[q] + mix.s * e[q]; }
  see(at, m, mix, C, E);
  let all = 0, one = 0;
  for (let q = 0; q < e.length; q++) all += (E[q] - e[q]) ** 2 / e.length;
  for (let j = r * d; j < r * d + d; j++) one += (E[j] - e[j]) ** 2 / d;
  const two = (v) => `(${Array.from(v.subarray(r * d, r * d + d), (q) => say(q, 2)).join(', ')})`, [x0, y0] = paint.spot(paint.clean, r), [x1, y1] = paint.spot(at, r), [x2, y2] = paint.spot(C, r);
  return {
    at, all, one, true: two(e), seen: two(E),
    marks: { marks: [{ x: x0, y: y0, label: 'the clean row', tone: 'good' }, { x: x1, y: y1, label: 'with noise', tone: 'quiet' }, { x: x2, y: y2, label: 'what the net expects', tone: 'main' }], links: [[x1, y1, x0, y0, 'good'], [x1, y1, x2, y2, 'main']] },
  };
}
