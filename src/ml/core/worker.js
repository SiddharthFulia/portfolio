// The web worker around run.js. serve(port, load) answers messages; in a worker it starts by itself.
//   in   { type: 'start', id, slug, options }   { type: 'stop', id }   { type: 'predict', id, ask, X, n, proba }   { type: 'save', id, ask }
//        { type: 'call', id, ask, part, args }: make → model.make.draw(state, Z, m), more → model.more(state, m, rng of a seed), decided → model.decided(state, row),
//          question → the answers of model.ask with this id, as a list of { text?, views? }
//        { type: 'load', id, slug, saved, params }   { type: 'cross' | 'search', id, slug, options }   { type: 'drop', id }
//   out  { type: 'frames', id, frames }   { type: 'result', id, result }   { type: 'answer', id, ask, values, proba | saved | answer }   { type: 'tried', id, now }
//        { type: 'error', id, ask?, message, code }
import { cleanParams, runModel } from './run.js';
import { makeRng } from './rng.js';
import { crossValidate, search } from './tune.js';

let models = {};
try { models = import.meta.glob('../models/*/model.js'); } catch { /* Node has no glob: the caller gives `load` */ }
const loadModel = async (slug) => {
  const open = models[`../models/${slug}/model.js`];
  if (!open) throw Object.assign(new Error(`There is no model called ${slug}.`), { code: 'model' });
  return (await open()).default;
};

// The answers to one question of model.ask: all parts at once, the page plays them one after the other.
async function answers({ model, state, params }, id, values, seed) {
  const q = model.ask?.find((one) => one.id === id);
  if (!q) throw new Error(`This model has no question called ${id}.`);
  const given = await q.answer(state, cleanParams({ params: q.fields }, values), { rng: makeRng(seed), params }), list = [];
  if (typeof given?.next !== 'function') return [given];
  for (const one of given) if (list.push(one) >= 600) break;
  return list;
}

export function serve(port, load = loadModel) {
  const runs = new Map();                    // id → { model, run, state, ended: a stop came before there was a run }
  const handle = async (m) => {
    const entry = runs.get(m.id);
    if (m.type === 'stop') { if (entry && !entry.run) entry.ended = true; return entry?.run?.stop(); }      // the code of the model may still be on its way
    if (m.type === 'drop') { entry?.run?.stop(); return runs.delete(m.id); }
    if (m.type === 'load') { const model = await load(m.slug); runs.set(m.id, { model, state: model.load(m.saved), params: cleanParams(model, m.params) }); return port.postMessage({ type: 'result', id: m.id, result: null }); }
    if (m.type === 'predict') {
      if (entry?.state === undefined) throw new Error('This model is not trained yet.');
      const { model, state } = entry, values = model.predict(state, m.X, m.n), proba = m.proba && model.proba ? model.proba(state, m.X, m.n) : null;
      return port.postMessage({ type: 'answer', id: m.id, ask: m.ask, values, proba });
    }
    if (m.type === 'save') {
      if (entry?.state === undefined) throw new Error('This model is not trained yet.');
      return port.postMessage({ type: 'answer', id: m.id, ask: m.ask, saved: entry.model.save(entry.state) });
    }
    if (m.type === 'call') {
      if (entry?.state === undefined) throw new Error('This model is not trained yet.');
      const work = { make: entry.model.make?.draw, decided: entry.model.decided, more: entry.model.more && ((state, count, seed) => entry.model.more(state, count, makeRng(seed))), question: (_, ...args) => answers(entry, ...args) }[m.part];
      if (!work) throw new Error(`This model has no part called ${m.part}.`);
      return port.postMessage({ type: 'answer', id: m.id, ask: m.ask, answer: await work(entry.state, ...m.args) });
    }
    if (m.type === 'cross' || m.type === 'search') {
      let ended = false;
      runs.set(m.id, { run: { stop() { ended = true; } } });
      const walk = (m.type === 'cross' ? crossValidate : search)(await load(m.slug), { ...m.options, stop: () => ended });
      for (;;) {
        const { done, value } = await walk.next();
        if (done) return port.postMessage({ type: 'result', id: m.id, result: value });
        port.postMessage({ type: 'tried', id: m.id, now: value });
      }
    }
    if (m.type !== 'start') return undefined;
    const mine = { model: null, run: null, state: undefined };
    runs.set(m.id, mine);
    mine.model = await load(m.slug);
    if (runs.get(m.id) !== mine) return undefined;
    mine.run = runModel(mine.model, m.options);
    if (mine.ended) mine.run.stop();
    let pack = [], sent = 0;
    const flush = () => { if (pack.length) port.postMessage({ type: 'frames', id: m.id, frames: pack }); pack = []; sent = performance.now(); };
    for await (const frame of mine.run) { pack.push(frame); if (performance.now() - sent > 16) flush(); }
    flush();
    const { state, save, predict, proba, ...result } = await mine.run.result;
    mine.state = state; mine.params = result.params;
    return port.postMessage({ type: 'result', id: m.id, result });
  };
  port.onmessage = ({ data }) => { handle(data).catch((e) => port.postMessage({ type: 'error', id: data.id, ask: data.ask, message: e.message, code: e.code ?? 'model' })); };
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) serve(globalThis);
