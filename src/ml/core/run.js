// One run of one model, the same in the browser, in Node and on the server: checks the data, holds rows back, trains frame by
// frame inside its limits of time and memory, and measures the answer on rows the model has not seen.
import { split, take, takeRows } from './data.js';
import { makeRng } from './rng.js';
import { accuracy, adjustedRand, confusion, logLoss, mae, mse, precisionRecall, r2, rocAuc, silhouette } from './metrics.js';

const clock = () => globalThis.performance.now();
// a turn for other messages (stop!) that costs no 4 ms like setTimeout does
const breathe = () => new Promise((done) => {
  if (typeof setImmediate === 'function') return setImmediate(done);
  const c = new MessageChannel();
  c.port1.onmessage = () => { c.port1.close(); done(); };
  c.port2.postMessage(0);
});
const memoryNow = () => { const u = globalThis.process?.memoryUsage?.(); return u ? u.heapUsed + u.arrayBuffers : 0; };
/** After a stop by the visitor the scores have this long, in ms: whoever stops does not want to wait, and a server ends such a run soon after. */
export const AFTER_STOP = 3000;
const fail = (text, code = 'input') => Object.assign(new Error(text), { code });

/** The settings of a model, complete and inside their limits: unknown ones are left out, missing ones get their default. */
export function cleanParams(model, params = {}) {
  const out = {};
  for (const p of model.params ?? []) {
    let v = params[p.id] ?? p.def;
    if (p.kind === 'switch') v = v === true || v === 'true' || v === 1;
    else if (p.kind === 'text') v = String(v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, p.most) || p.def;
    else if (p.kind === 'choice') { if (!p.choices.some(([id]) => id === v)) v = p.def; }
    else {
      v = Number(v);
      if (!Number.isFinite(v)) v = p.def;
      if (p.kind === 'whole') v = Math.round(v);
      v = Math.min(p.max, Math.max(p.min, v));
    }
    out[p.id] = v;
  }
  return out;
}

/** What the model learns from these data: 'number', 'class' or 'none'. needs.y 'either' goes by the data: with classes it learns classes. */
export function aimOf(model, data) {
  const y = model.needs?.y ?? 'none', { classes } = data ?? {};
  return y !== 'either' ? y : (Array.isArray(classes) ? classes.length : Number(classes) || 0) > 0 ? 'class' : 'number';
}

/** What is wrong with these data for this model: null, or one sentence for the visitor. */
export function problemWith(model, data) {
  const { needs } = model;
  if (!needs) return null;
  if (!data) return 'This model needs data.';
  const { X, y, n, d } = data, [low, high] = needs.rows ?? [1, Infinity], [thin, wide] = needs.features ?? [1, Infinity];
  if (!X || X.length !== n * d) return `The table does not have ${n} rows of ${d} numbers.`;
  if (n < low) return `This model needs at least ${low} rows, here are ${n}.`;
  if (n > high) return `This model takes at most ${high} rows, here are ${n}.`;
  if (d < thin) return `This model needs at least ${thin} columns, here ${d === 1 ? 'is 1' : `are ${d}`}.`;
  if (d > wide) return `This model takes at most ${wide} columns, here are ${d}.`;
  for (let i = 0; i < X.length; i++) if (!Number.isFinite(X[i])) return `Row ${Math.floor(i / d) + 1} has no number in column ${columnNames(data, d)[i % d]}.`;
  const aim = aimOf(model, data);
  if (aim === 'none') return null;
  if (!y || y.length !== n) return aim === 'class' ? 'This model needs a column with the class of each row.' : 'This model needs a column with the number to predict.';
  if (aim === 'number' && data.target?.kind === 'class') return `This model predicts numbers, and ${data.target.name} is a class. Choose a column with numbers.`;
  if (aim === 'class' && data.target?.kind === 'number') return `This model predicts classes, and ${data.target.name} is a number. Choose a column with classes.`;
  const k = classCount(data);
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(y[i])) return `Row ${i + 1} has no answer to learn from.`;
    if (aim === 'number' && y[i] < needs.low) return `Row ${i + 1} has the answer ${Number(y[i].toPrecision(6))}. This model takes only numbers from ${needs.low} upwards.`;
    if (aim === 'class' && (y[i] < 0 || y[i] !== Math.floor(y[i]) || y[i] >= k)) return `Row ${i + 1} has the class ${y[i]}, and there are ${k} classes.`;
  }
  if (aim === 'class' && k < 2) return 'This model needs at least two classes.';
  return null;
}
const classCount = ({ classes, y, n }) => {
  if (Array.isArray(classes)) return classes.length;
  if (typeof classes === 'number') return classes;
  let m = -1;
  if (y) for (let i = 0; i < n; i++) if (y[i] > m) m = y[i];
  return m + 1;
};
/** The names of the columns, whether a set has them as texts or as { name, kind }. */
export const columnNames = (data, d) => Array.from({ length: d }, (_, j) => { const c = data?.columns?.[j]; return String(c?.name ?? c ?? `x${j + 1}`); });
/** How run.js holds rows back for this model: random, time or none. */
export const splitOf = (model) => model.split ?? ({ regression: 'random', classification: 'random', recommend: 'random', sequence: 'time' })[model.task] ?? 'none';

/** The input of model.train for some rows of a data set. */
export function inputOf(data, rows = null) {
  const { X, y, n, d, columns, classes, target, ...rest } = data ?? { X: new Float64Array(0), n: 0, d: 0 };
  const k = Array.isArray(classes) || typeof classes === 'number' ? classCount(data) : 0;
  return {
    X: rows ? takeRows(X, d, rows) : X, y: y ? (rows ? take(y, rows) : y) : null, n: rows ? rows.length : n, d, classes: k,
    names: Array.isArray(classes) ? classes : Array.from({ length: k }, (_, i) => `Class ${i + 1}`),
    columns: columnNames(data, d), target: target?.name ?? target ?? 'y', data: { ...rest, columns, target, rows },
  };
}

/**
 * Scores by name for the answer of a trained model on rows with known truth, and the answers themselves: { scores, predictions, proba,
 * confusion, rows }. Works in parts and stops looking when `until` (a clock time) is over; rows says how many were scored.
 */
export async function judge(model, state, { X, y, n, d, classes }, { until = Infinity, rng = makeRng(1), stopped = () => false } = {}) {
  const out = { scores: {}, predictions: null, proba: null, confusion: null, rows: 0 };
  if (!n || !model.predict) return own(out);
  const p = new Float64Array(n), P = model.proba && classes > 1 && aimOf(model, { classes }) === 'class' ? new Float64Array(n * classes) : null;
  let at = 0, size = model.whole ? n : Math.min(n, 256);              // whole: the rows are one sequence, judged together
  while (at < n) {
    const now = clock(), rows = Math.min(size, n - at), part = X.subarray(at * d, (at + rows) * d);
    p.set(model.predict(state, part, rows), at);
    if (P) P.set(model.proba(state, part, rows), at * classes);
    at += rows;
    const took = clock() - now;
    if (took < 20) size = Math.min(65536, size * 2);
    await breathe();
    if (clock() > until || stopped()) break;
  }
  Object.assign(out, { predictions: at < n ? p.slice(0, at) : p, proba: P && at < n ? P.slice(0, at * classes) : P, rows: at });
  const s = out.scores, kind = aimOf(model, { classes });
  if (kind === 'number' && y) { s.r2 = r2(y, p, at); s.rmse = Math.sqrt(mse(y, p, at)); s.mae = mae(y, p, at); }
  if (kind === 'class' && y) {
    s.accuracy = accuracy(y, p, at); s.f1 = precisionRecall(y, p, classes, at).mean.f1; out.confusion = confusion(y, p, classes, at);
    if (P) { s.logLoss = logLoss(y, P, classes, at); if (classes === 2) { const one = new Float64Array(at); for (let i = 0; i < at; i++) one[i] = P[i * 2 + 1]; s.auc = rocAuc(y, one, at); } }
  }
  if (model.task === 'clustering') {
    const rows = at > 1500 ? rng.some(at, 1500) : null;
    s.silhouette = silhouette(model.space ? model.space(state, X.subarray(0, at * d), at) : X, at, d, p, { rows });
    if (y && classes > 0) s.rand = adjustedRand(y, p, at);
  }
  return own(out);
  function own(o) {
    Object.assign(o.scores, model.score?.(state, { X: n && o.rows ? X.subarray(0, o.rows * d) : X, y: y && o.rows ? y.subarray(0, o.rows) : y, n: o.rows || n, d, classes }) ?? {});
    for (const key in o.scores) if (!Number.isFinite(o.scores[key])) delete o.scores[key];
    return o;
  }
}

/**
 * runModel(model, options) → a run: `for await (const frame of run)`, `run.stop()`, `await run.result`.
 * options: data, params, way, seed 1, look true, show [0, 1], share 0.2 (held back), onFrame, scoreTrain true,
 * budget { ms: training time, bytes: memory the run may take on top of the data }. What the result has: see AUTHORS.md.
 */
export function runModel(model, { data = null, params = {}, way = null, seed = 1, look = true, show = [0, 1], share = 0.2, budget = {}, onFrame = null, scoreTrain = true, rows = null } = {}) {
  const { ms = Infinity, bytes = Infinity } = budget;
  let why = null, limit = Infinity, started = false, settle, refuse;           // limit: when the scores have to end after a stop by the visitor
  const promise = new Promise((yes, no) => { settle = yes; refuse = no; });
  promise.catch(() => {});

  async function* frames() {
    const ways = model.ways ?? [], chosen = ways.some((w) => w.id === way) ? way : ways[0]?.id ?? null;
    const settings = cleanParams(model, params), problem = problemWith(model, data);
    if (problem) throw fail(problem);
    const rng = makeRng(seed), how = splitOf(model), whole = inputOf(data);
    let parts = rows;
    if (!parts && how === 'random') parts = split({ n: whole.n, share, rng: rng.fork('split'), by: aimOf(model, data) === 'class' ? whole.y : null });
    if (!parts && how === 'time' && share > 0) { const cut = Math.max(1, Math.round(whole.n * (1 - share))), all = Int32Array.from({ length: whole.n }, (_, i) => i); parts = { train: all.slice(0, cut), test: all.slice(cut) }; }
    const cut = parts?.test?.length > 0, input = cut ? inputOf(data, parts.train) : whole;
    const cost = model.cost?.({ n: input.n, d: input.d, params: settings, way: chosen, classes: input.classes, look }) ?? { ops: 0, bytes: 0 };
    if (cost.bytes > bytes) throw fail(`This run needs about ${Math.ceil(cost.bytes / 1e6)} MB, and ${Math.floor(bytes / 1e6)} MB are free. Take fewer rows or smaller settings.`, 'memory');

    const before = memoryNow(), begin = clock();
    const at = [Math.min(show[0], Math.max(0, input.d - 1)), Math.min(show[1] ?? 1, Math.max(0, input.d - 1))];
    const walk = model.train({ ...input, params: settings, way: chosen, rng: rng.fork('train'), look, show: at });
    let count = 0, steps = 0, values = null, words = null, last = begin, checked = begin, state, asked = 0;
    for (;;) {
      const ending = why !== null, { done, value } = walk.next(ending);
      if (done) { state = value; break; }
      if (why !== null && count && ++asked > 2) { walk.return(); break; }       // it was asked to end and goes on: then without a state. The first frame does not count, a generator can't be told anything before it
      count++; steps = value.step; if (value.values) values = value.values;
      if (ending && value.say) words = value.say;                       // what the model says about its early end
      const now = clock();
      if (!why && now - begin > ms) why = 'time';
      if (!why && bytes < Infinity && now - checked > 50) { checked = now; if (memoryNow() - before > bytes) why = 'memory'; }
      onFrame?.(value);
      yield value;
      if (clock() - last > 12) { await breathe(); last = clock(); }
    }
    const took = clock() - begin;
    if (state === undefined) throw fail(why === 'memory' ? 'This run needs more memory than it may take. Take fewer rows or smaller settings.' : why === 'time' ? 'This run did not end in the time it has. Take fewer rows or smaller settings.' : 'The run was stopped before there was a result.', why ?? 'model');
    const scoring = { until: clock() + Math.min(20000, Math.max(2000, ms)), rng: rng.fork('score'), stopped: () => clock() > limit };
    const held = cut ? inputOf(data, parts.test) : null;
    const test = held ? await judge(model, state, held, scoring) : null;
    const most = Math.min(input.n, 20000);                           // the training rows need no more for a fair look
    const train = scoreTrain ? await judge(model, state, input.n > most ? inputOf(data, parts ? parts.train.subarray(0, most) : Int32Array.from({ length: most }, (_, i) => i)) : input, scoring) : null;
    settle({
      slug: model.slug, way: chosen, params: settings, seed, stopped: why, words, ms: took, steps, frames: count, values,
      n: { train: input.n, test: held?.n ?? 0 }, d: input.d, classes: input.classes, cost, state,
      rows: { train: cut ? parts.train : Int32Array.from({ length: whole.n }, (_, i) => i), test: cut ? parts.test : new Int32Array(0) },
      scores: { train: train?.scores ?? {}, test: test?.scores ?? null }, scored: { train: train?.rows ?? 0, test: test?.rows ?? 0 },
      held: test && { rows: test.rows, predictions: test.predictions, proba: test.proba, confusion: test.confusion },
      seen: train && { rows: train.rows, predictions: train.predictions, proba: train.proba, confusion: train.confusion },
      save: () => model.save(state), predict: (X, n) => model.predict(state, X, n), proba: model.proba ? (X, n) => model.proba(state, X, n) : null,
    });
  }
  const walk = async function* () { try { yield* frames(); } catch (e) { refuse(e); throw e; } finally { refuse(fail('The run was left before its end.', 'left')); } };
  const open = () => { if (started) throw new Error('A run can be walked through once.'); started = true; return walk(); };
  return {
    stop: (reason = 'user') => { why ??= reason; if (reason === 'user') limit = Math.min(limit, clock() + AFTER_STOP); },
    [Symbol.asyncIterator]: open,
    get result() { if (!started) { const it = open(); (async () => { while (!(await it.next()).done); })().catch(() => {}); } return promise; },
  };
}
