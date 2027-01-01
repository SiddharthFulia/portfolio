// Learning from a file that comes in pieces: the rows are read in their order, and the state goes on from piece to piece. Every column is a number.
import { schedules } from '../../core/optim.js';
import { say } from '../../core/fit.js';
import { build, countOf, load, save } from './net.js';
import { norm } from '../../core/nn/index.js';
import { layout, learnerOf, optimiserOf, perRow, rateOf } from './train.js';
import { NAMES, painter } from './paint.js';

export const piecesOf = (cell) => ({
  passes: [1, 20, 3],
  rows: ({ d, classes = 0, params }) => [1, Math.max(params.back, Math.min(8192, Math.floor(1.2e8 / perRow(cell, params.units, d, classes || 1))))],
  begin(c) {
    const { d, classes, params, way, stats, names, rng } = c, many = classes ? stats.classes : null, top = many ? many.indexOf(Math.max(...many)) : 0, all = many ? many.reduce((a, v) => a + v, 0) : 0;
    const s = build({
      cell, units: params.units, d, classes, reader: { sizes: Array.from({ length: d }, () => 0), mean: Array.from(stats.mean), scale: Array.from(stats.scale), wide: d, signs: false },
      base: classes ? 0 : stats.target.mean, unit: classes ? 1 : stats.target.scale, loops: false, names: classes ? Array.from(names) : null, signs: null, clock: null,
      usual: classes && many[top] > 0.6 * all && many[top] < all ? top : null, remember: params.remember, stretch: params.stretch,
    }, rng.fork('weights'));
    return { ...s, learn: { params, way, go: optimiserOf(s, params, way), state: null, k: 0, bar: null, lost: false, low: null, steep: null, good: null, race: [], words: { columns: c.columns, target: c.target } } };
  },
  first: (s, { look }) => (look ? { phase: 'start', eq: s.classes ? 'loss' : 'square', say: `The ${NAMES[cell]} with ${s.units} units has ${countOf(cell, s.units, s.d, s.classes || 1)} weights, all random still. Now the rows come in pieces, in their order.` } : null),
  piece(s, { X, y, n }, c) {
    const l = s.learn, { params, way } = l, values = () => ({ loss: l.loss ?? 0, slope: l.slope ?? 0, ...(s.classes ? { right: l.right ?? 0 } : {}) });
    if (c.part === 0 && c.cut === 0) l.state = null;        // a new pass begins with an empty state
    const over = c.last && c.pass === c.passes - 1, phase = over ? 'done' : 'step', ends = () => `After ${c.passes} ${c.passes === 1 ? 'pass' : 'passes'} and ${l.k} updates the last rows had a loss of ${say(l.loss ?? 0)}.`;
    const ended = 'The learning has ended, because the loss exploded. The best weights before that are kept. Take a smaller learning rate.';
    if (!n) return { phase, values: values(), ...(c.look ? { say: l.lost ? ended : over ? ends() : 'The rows of this piece are kept aside for the test.' } : {}) };
    const t = s.classes ? y : Float64Array.from({ length: n }, (_, i) => (y[i] - s.base) / s.unit), { T, B, S } = layout(n, params), many = Math.ceil(S / T), H = s.units;
    const before = Float64Array.from(s.net.theta), done = l.lost, learned = l.k;
    let begin = null;                                       // the first stream goes on where the piece before ended, the others begin empty
    if (l.state) { begin = { h: new Float64Array(B * H), ...(l.state.c ? { c: new Float64Array(B * H) } : {}) }; begin.h.set(l.state.h); if (begin.c) begin.c.set(l.state.c); }
    const learner = learnerOf(s, { X, t, n }, params, way, { go: l.go, begin }), rate = rateOf(params, way);
    let loss = 0, rows = 0, hit = 0, asked = 0, slope = 0, last = rate;
    for (let q = 0; q < many && !l.lost; q++) {
      const now = learner.look();
      l.bar ??= 1e4 * (now.loss + 1);
      l.loss ??= now.loss; l.slope ??= now.length;
      if (!(now.loss < l.bar) || !Number.isFinite(now.length)) { l.lost = true; break; }
      if (!q && !(now.loss >= l.low && l.good)) { l.low = now.loss; l.steep = now.length; l.good = before; }   // the best weights at the beginning of a piece
      loss += now.loss * now.rows; rows += now.rows; hit += now.hit; asked += now.asked; slope = now.length;
      last = learner.step(params.fall ? schedules.cosine(c.step + q / many, c.steps, rate) : rate);
      l.k++;
    }
    if (!Number.isFinite(norm(s.net.theta))) l.lost = true;
    if (l.lost) { s.net.theta.set(l.good ?? before); l.k = learned; l.loss = l.low ?? l.loss; l.slope = l.steep ?? l.slope; }   // the learning ends here
    const end = learner.state, tail = (v) => v.slice((B - 1) * H);
    if (!l.lost) {
      l.state = { h: tail(end.h), ...(end.c ? { c: tail(end.c) } : {}) };
      l.loss = loss / rows; l.slope = slope; if (asked) l.right = hit / asked;
    }
    if (!c.look) return { phase, values: values() };
    l.race.push(l.loss);
    const some = Math.min(n, 1000), columns = l.words.columns.map((name) => ({ name, kind: 'number' })), input = { X: X.slice(0, some * s.d), y: y.slice(0, some), n: some, d: s.d, classes: s.classes, names: s.names, data: { columns, target: { name: l.words.target } } };
    const paint = painter([{ cell, s, main: true, race: l.race }], input, { X: input.X, t: t.slice(0, some), n: some, shape: s }, c.rng.fork('picture'));
    return { phase, values: values(), eq: way === 'adam' ? 'adam' : 'step', put: { eta: say(last) }, views: paint.all(c.step, true),
      say: l.lost ? (done ? ended : 'The steps are too long and the loss explodes. The best weights so far are kept, and the learning ends. Take a smaller learning rate.') : over ? ends() : `Pass ${c.pass + 1}, piece ${c.part + 1}: ${many} update${many === 1 ? '' : 's'}. Before learning from them, these ${n} rows had a loss of ${say(l.loss)}.` };
  },
  end: ({ learn, ...s }) => s,
  keep: (s) => { const { go, state, k, bar, lost, low, steep, good, race, loss, slope, right } = s.learn; return { ...save(s), theta: s.net.theta, learn: { go: go.keep(), state, k, bar, lost, low, steep, good, race, loss, slope, right } }; },
  back({ learn, ...json }, c) {
    const s = load(json), go = optimiserOf(s, c.params, c.way);
    go.back(learn.go);
    return { ...s, learn: { ...learn, race: Array.from(learn.race ?? []), params: c.params, way: c.way, go, words: { columns: c.columns, target: c.target } } };
  },
});
