// The page's side of worker.js. One worker for all runs of a page; it is made when the first run starts.
let worker = null, count = 0;
const ears = new Map();

const wake = () => {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => ears.get(data.id)?.(data);
  worker.onerror = (e) => { const all = [...ears]; quit(); for (const [id, hear] of all) hear({ type: 'error', id, message: e.message || 'The calculation could not start.', code: 'worker' }); };
  return worker;
};
/** Ends the worker and all its runs at once, whatever they are doing. */
export function quit() { worker?.terminate(); worker = null; ears.clear(); }

function handle(begin, hear) {
  const id = `run-${++count}`, asks = new Map();
  let nextAsk = 0, yes, no, over = false;
  const result = new Promise((a, b) => { yes = a; no = b; });
  result.catch(() => {});
  ears.set(id, (m) => {
    if (m.type === 'answer') { asks.get(m.ask)?.yes(m); asks.delete(m.ask); return; }
    if (m.type === 'error' && m.ask !== undefined) { asks.get(m.ask)?.no(new Error(m.message)); asks.delete(m.ask); return; }
    if (m.type === 'frames') { hear.onFrames?.(m.frames); return; }
    if (m.type === 'tried') { hear.onTry?.(m.now); return; }
    over = true;
    if (m.type === 'error') { const e = Object.assign(new Error(m.message), { code: m.code }); no(e); for (const a of asks.values()) a.no(e); asks.clear(); hear.onError?.(e); return; }
    yes(m.result ?? null); hear.onResult?.(m.result ?? null);
  });
  wake().postMessage({ id, ...begin });
  const question = (message) => new Promise((a, b) => {
    if (!worker) { b(new Error('The worker was ended.')); return; }
    const ask = ++nextAsk;
    asks.set(ask, { yes: a, no: b });
    worker.postMessage({ id, ask, ...message });
  });
  return {
    id, result,
    stop: () => worker?.postMessage({ type: 'stop', id }),
    kill: () => { if (!over) quit(); },
    predict: (X, n, { proba = false } = {}) => question({ type: 'predict', X, n, proba }),
    save: () => question({ type: 'save' }).then((m) => m.saved),
    make: (Z, m) => question({ type: 'call', part: 'make', args: [Z, m] }).then((r) => r.answer),
    more: (m, seed = 1) => question({ type: 'call', part: 'more', args: [m, seed] }).then((r) => r.answer),
    decided: (...args) => question({ type: 'call', part: 'decided', args }).then((r) => r.answer),
    ask: (q, values = {}, seed = 1) => question({ type: 'call', part: 'question', args: [q, values, seed] }).then((r) => r.answer),
    drop: () => { worker?.postMessage({ type: 'drop', id }); ears.delete(id); },
  };
}
/** startRun(slug, options, { onFrames, onResult, onError }) → { result, stop, predict, save, drop, kill }. options: those of runModel without functions. */
export const startRun = (slug, options = {}, hear = {}) => handle({ type: 'start', slug, options }, hear);
/** A trained model from what save() gave, with the params of its run: the same form, predict, save, ask work at once. */
export const wakeModel = (slug, saved, params = {}) => handle({ type: 'load', slug, saved, params }, {});
/** Cross-validation in the worker: options of crossValidate in tune.js; onTry hears every fold. */
export const startCross = (slug, options, hear = {}) => handle({ type: 'cross', slug, options }, hear);
/** The search for settings in the worker: options of search in tune.js; onTry hears every try. */
export const startSearch = (slug, options, hear = {}) => handle({ type: 'search', slug, options }, hear);
