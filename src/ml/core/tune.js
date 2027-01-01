// Cross-validation and a small search for settings, for the page and the server. Both can be stopped and keep to a time.
import { folds } from './data.js';
import { makeRng } from './rng.js';
import { SCORES } from './metrics.js';
import { aimOf, cleanParams, runModel, splitOf } from './run.js';

/** The score that counts for a model: R² for numbers (the plain error for a forecast, whose R² is often below 0), accuracy for classes, silhouette for groups. */
export const mainScore = (model, data) => (model.task === 'clustering' ? 'silhouette' : { number: model.task === 'sequence' ? 'rmse' : 'r2', class: 'accuracy' }[aimOf(model, data)] ?? null);

/**
 * Cross-validation as an async generator: after each fold { fold, of, score, scores } and at the end it returns
 * { score, mean, deviation, each: [{ scores }], stopped }. options: those of runModel, k 5, stop: () → true to end early.
 * For sequences the folds grow forward in time: the model never sees the future.
 */
export async function* crossValidate(model, { data, k = 5, seed = 1, score = mainScore(model, data), stop = () => false, budget = {}, ...options }) {
  const { n } = data, rng = makeRng(seed).fork('folds'), each = [], until = performance.now() + (budget.ms ?? Infinity);
  let parts;
  if (splitOf(model) === 'time') {
    const size = Math.floor(n / (k + 1)), all = Int32Array.from({ length: n }, (_, i) => i);
    parts = Array.from({ length: k }, (_, f) => ({ train: all.slice(0, n - (k - f) * size), test: all.slice(n - (k - f) * size, n - (k - f - 1) * size) }));
  } else parts = folds({ n, k, rng, by: aimOf(model, data) === 'class' ? data.y : null });
  let ended = null;
  for (let f = 0; f < parts.length; f++) {
    const left = until - performance.now();
    if (stop() || left <= 0) { ended = stop() ? 'user' : 'time'; break; }
    const run = runModel(model, { ...options, data, seed, look: false, rows: parts[f], scoreTrain: false, budget: { ...budget, ms: left } });
    for await (const frame of run) if (frame && stop()) run.stop();
    const { scores, stopped } = await run.result;
    if (stopped) { ended = stopped; break; }                         // a fold that did not end would spoil the mean
    each.push({ scores: scores.test });
    yield { fold: f + 1, of: parts.length, score: scores.test[score], scores: scores.test };
  }
  const v = each.map((e) => e.scores[score]).filter(Number.isFinite), mean = v.reduce((a, b) => a + b, 0) / v.length;
  return { score, mean, deviation: Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length), each, stopped: ended };
}

/** Values of one setting worth trying: both ends, and steps between them (by factors on a logarithmic slider). */
export function valuesOf(param, count = 5) {
  if (param.kind === 'switch') return [true, false];
  if (param.kind === 'text') return [param.def];
  if (param.kind === 'choice') return param.choices.map(([id]) => id);
  const { min, max, step, kind } = param, out = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0;
    let v = param.log ? min * (max / min) ** t : min + t * (max - min);
    if (kind === 'whole') v = Math.round(v); else if (step && !param.log) v = Number((min + Math.round((v - min) / step) * step).toPrecision(12)); else v = Number(v.toPrecision(3));
    out.push(Math.min(max, Math.max(min, v)));
  }
  return [...new Set(out)];
}

/**
 * Tries settings with cross-validation. grid: { id: [values] }. All combinations if there are at most `most` of them, else `most` different
 * ones drawn by chance. After each try yields { done, of, params, mean, deviation, best }, returns { best, tries, stopped }.
 */
export async function* search(model, { grid, most = 24, k = 3, seed = 1, params = {}, stop = () => false, budget = {}, score: asked, ...options }) {
  const score = asked ?? mainScore(model, options.data), ids = Object.keys(grid), all = ids.reduce((a, id) => a * grid[id].length, 1), rng = makeRng(seed).fork('search');
  const picks = all <= most ? Array.from({ length: all }, (_, i) => i) : Array.from(rng.some(all, most)).sort((a, b) => a - b);
  const up = SCORES[score]?.better !== 'down', tries = [], until = performance.now() + (budget.ms ?? Infinity);
  let best = null, stopped = null;
  for (const pick of picks) {
    let rest = pick;
    const mine = { ...params };
    for (const id of ids) { mine[id] = grid[id][rest % grid[id].length]; rest = Math.floor(rest / grid[id].length); }
    const walk = crossValidate(model, { ...options, params: cleanParams(model, mine), k, seed, score, stop, budget: { ...budget, ms: until - performance.now() } });
    let r;
    do r = await walk.next(); while (!r.done);
    if (r.value.stopped) { stopped = r.value.stopped; break; }
    const one = { params: mine, mean: r.value.mean, deviation: r.value.deviation };
    tries.push(one);
    if (Number.isFinite(one.mean) && (!best || (up ? one.mean > best.mean : one.mean < best.mean))) best = one;
    yield { done: tries.length, of: picks.length, ...one, best };
  }
  return { score, best, tries, stopped };
}
