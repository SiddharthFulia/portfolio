// The training of one tree, watched or not, for decision-tree (classes) and regression-tree (numbers): level by level, best leaf first, or grown
// in full and then pruned. Growing itself is in grow.js, the pictures are in paint.js.
import { folds, take, takeRows } from '../../core/data.js';
import { say, thin } from '../../core/fit.js';
import { answersOf, grower, importanceOf, leavesOf, pathOf, pruningPath, tableSteps, without } from './grow.js';
import { borders, columnBars, gainView, planeOf, short, top, treeView, trials } from './paint.js';

export const MOST_LEAVES = 20000, FOLDS = 5;
const FEW = 20000;                                                     // up to so many rows every cut is tried, above it 256 for each column
const percent = (v) => `${say(100 * v)}%`, rowsOf = (n) => (n === 1 ? '1 row' : `${n} rows`), leavesIn = (n) => (n === 1 ? 'one leaf' : `${n} leaves`);

export const binsFor = (cuts, n) => (cuts === 'all' ? 0 : cuts === 'bins' ? 256 : n > FEW ? 256 : 0);

/** The settings a run of growing takes, for grower(). */
const plan = (way, { depth, leaves, leaf }) => ({ leaf, split: 2, depth: way === 'level' ? depth : 200, leaves: way === 'best' ? Math.min(leaves, MOST_LEAVES) : MOST_LEAVES, order: way === 'best' ? 'best' : 'level' });

export function* trainTree({ X, y, n, d, classes, names, columns, target, params, way, rng, look, show }) {
  const sorts = classes > 0, kind = params.measure, options = plan(way, params), goal = { kind, y, classes };
  const bins = kind === 'absolute' ? 0 : binsFor(params.cuts, n);
  const one = { gini: 'Gini impurity', entropy: 'entropy', squared: 'variance', absolute: 'mean distance from the median' }[kind], low = sorts ? 'impurity' : 'error', Low = sorts ? 'Impurity' : 'Error';
  const most = Math.max(2, Math.min(way === 'level' ? 2 ** Math.min(params.depth, 30) : options.leaves, n)) + (way === 'prune' ? n + FOLDS : 0) + 4;
  let step = 0, shownNodes = new Set([0]);

  // ── the table: every column sorted once. With many rows this alone takes a moment, so it can be stopped after each column ──
  const half = { d, size: 1, width: sorts ? classes : 1 };
  const work = tableSteps(X, n, d, { bins });
  let table, r = work.next();
  while (!r.done) { if (!look && n * d > 50000 && r.value % Math.max(1, Math.round(4e5 / n)) === 0) { if (yield { phase: 'start', step: 0, of: most, values: { loss: 0, leaves: 1 } }) return onlyRoot(); } r = work.next(); }
  table = r.value;
  function onlyRoot() {
    const value = new Float64Array(half.width);
    if (sorts) for (let i = 0; i < n; i++) value[y[i]] += 1 / n; else { for (let i = 0; i < n; i++) value[0] += y[i] / n; }
    return { tree: { ...half, feature: Int32Array.of(-1), cut: new Float64Array(1), left: Int32Array.of(-1), right: Int32Array.of(-1), parent: Int32Array.of(-1), depth: new Int32Array(1), n: Int32Array.of(n), weight: Float64Array.of(n), impurity: new Float64Array(1), gain: new Float64Array(1), value }, classes };
  }

  const g = grower(table, goal, options);
  let tree = g.tree(), loss = tree.impurity[0], leaves = 1, wrong = 0;
  const first = loss, sizes = [1], risks = [loss], wrongIn = (t) => Math.round(tree.n[t] * (1 - tree.value[t * classes + top(tree.value, t * classes, classes)]));
  if (sorts) wrong = wrongIn(0);
  const values = () => (sorts ? { loss, leaves, wrong: wrong / n } : { loss, leaves });
  const plane = look ? planeOf({ X, y, n, d, classes, columns, target, show }) : null, gains = new Float64Array(d);
  const kindOf = (t) => (sorts ? short(names[top(tree.value, t * classes, classes)]) : say(tree.value[t]));
  const pathView = (more = {}) => { const k = sizes.length, keep = thin(k - 1, 150), list = sizes.map((_, i) => i).filter((i) => keep(i)); return { title: `${Low} by size`, x: list.map((i) => sizes[i]), lines: [{ label: 'on the rows it learned from', y: list.map((i) => risks[i]), tone: 'a' }], axes: { x: 'leaves', y: one }, ...more }; };
  const planeNow = (t, node) => { const V = plane.answer(t); return plane.wall ? { lines: [plane.stairs(V), ...borders(t, plane.show, plane.box, plane.base, { node, wall: true })] } : { field: plane.field(V), lines: borders(t, plane.show, plane.box, plane.base, { node }) }; };
  // how a node is called in a sentence: by the last question on the way to it
  const who = (t) => { const p = tree.parent[t]; return p < 0 ? (tree.n[t] === 1 ? 'The only row' : `All ${tree.n[t]} rows`) : `The ${rowsOf(tree.n[t])} with ${short(columns[tree.feature[p]])} ${tree.left[p] === t ? 'at most' : 'above'} ${say(tree.cut[p], 4)}`; };
  const shares = (t) => Array.from({ length: Math.min(classes, 4) }, (_, c) => say(tree.value[t * classes + c])).join(', ') + (classes > 4 ? ', …' : '');
  const measured = (t) => (sorts ? { n_t: tree.n[t], p_k: shares(t), I: say(tree.impurity[t]) } : { n_t: tree.n[t], c_t: say(tree.value[t]), I: say(tree.impurity[t]) });
  const lit = (t) => plane.lit(g.rows(t));
  const treeNow = (t, on = null, path = null) => { const view = treeView(t, { names: sorts ? names : null, columns }), there = new Set(view.nodes.map((e) => e.id)), some = (list) => { const out = list?.filter((id) => there.has(id)); return out?.length ? out : null; }; shownNodes = there; return { ...view, lit: some(on), path: some(path) }; };
  const mark = (t) => ({ lit: shownNodes.has(t) ? [t] : null });

  const open = look ? trials(g, 0, n) : [], blank = { title: 'Gain of each cut', x: [0], lines: [{ label: 'no cut is possible', y: [0], tone: 'a' }], axes: { x: String(columns[0]), y: 'gain' } };
  const bestOf = (list, best) => columnBars(list.map((e) => ({ column: e.column, value: e.gain })), columns, 'Best of each column', best);
  if (yield look
    ? { phase: 'start', step, of: most, eq: kind, put: measured(0), values: values(), say: sorts ? `${n === 1 ? 'The only row begins' : `All ${n} rows begin`} in one node. ${kindOf(0)} is the largest class with ${percent(tree.value[top(tree.value, 0, classes)])}. The ${one} is ${say(loss)}.` : `${n === 1 ? 'The only row begins' : `All ${n} rows begin`} in one node. Its answer is ${say(tree.value[0])}, and the ${one} is ${say(loss)}.`,
      views: { plane: { ...plane.first, ...planeNow(tree, -1) }, tree: treeNow(tree, [0]), 'series:gain': open.length ? gainView(open[0], columns) : blank, 'series:path': pathView(), bars: bestOf(open, open[0]?.column) } }
    : { phase: 'start', step, of: most, values: values() }) return { tree, classes };

  // ── growing ──
  const many = way === 'level' ? Math.min(2 ** Math.min(params.depth, 30) - 1, n - 1) : way === 'best' ? options.leaves - 1 : n - 1;
  const shown = look ? thin(Math.max(1, many), way === 'prune' ? 34 : 64) : null, close = way === 'prune' ? 3 : 10;
  let note = null, ended = false, queue = 0, cuts = 0, leafTold = 0;
  for (;;) {
    if (look && tree.size !== g.size && cuts < close) tree = g.tree();
    const before = look && cuts < close && !(way === 'prune' && cuts) ? next() : null;
    if (before) {                                                      // the node that comes next, seen closely: each column on trial, then the cut
      const list = trials(g, before.id, tree.n[before.id]), t = before.id;
      if (list.length) {
        if (way === 'best') { const w = g.waiting().sort((a, b) => b.gain - a.gain).slice(0, 12); if (yield { phase: 'pick', step, of: most, eq: 'pick', put: { Delta_t: say(before.gain / n), '|T|': leaves }, values: values(), say: w.length === 1 ? `Only one leaf can be cut. Its best cut lowers the ${low} of the whole tree by ${say(before.gain / n)}.` : `${w.length} leaves could be cut. This one is taken first: its cut lowers the ${low} of the whole tree most, by ${say(before.gain / n)}.`, views: { plane: { lit: lit(t) }, tree: mark(t), bars: { title: 'Open leaves', items: w.map((e, k) => ({ label: `${kindOf(e.id)}, ${rowsOf(tree.n[e.id])}`, value: e.gain / n, tone: k ? 'a' : 'main' })) } } }) return state(); }
        const few = cuts === 0 ? list.slice(0, 4).reverse() : list.slice(0, 1);
        for (const e of few) {
          const last = e === few[few.length - 1];
          if (yield { phase: 'try', step, of: most, eq: 'gain', put: { n_t: tree.n[t], I: say(tree.impurity[t]), Delta: say(e.gain) }, values: values(), say: `Column ${short(columns[e.column])}: ${e.count === 1 ? `one cut is possible, at ${say(e.cut, 4)}. It` : `${e.count} cuts are tried. The best one, at ${say(e.cut, 4)},`} lowers the ${low} by ${say(e.gain)}${last && list.length > 1 ? (list[1].gain < list[0].gain * (1 - 1e-9) ? ', more than any other column' : ', and no column does better') : ''}.`, views: { plane: { lit: lit(t) }, tree: mark(t), 'series:gain': gainView(e, columns), bars: bestOf(list, e.column) } }) return state();
        }
      }
    }
    const cut = g.step();
    if (!cut) break;
    cuts++; step++;
    gains[cut.feature] += cut.gain;
    loss -= cut.gain / n; if (loss < 1e-12 * first) loss = 0; leaves++;
    sizes.push(leaves); risks.push(loss);
    if (!look) {
      queue += (g.count(cut.left) + g.count(cut.right)) * d;
      if (queue > 1.5e6) { queue = 0; if (yield { phase: 'cut', step, of: most, values: { loss, leaves } }) { ended = true; break; } }
      continue;
    }
    if (sorts) wrong += g.misses(cut.left) + g.misses(cut.right) - g.misses(cut.id);
    if (!shown(cuts) && cuts > close) { if (cuts % 200 === 0 && n * d > 20000 && (yield { phase: 'cut', step, of: most, eq: 'split', put: { j: short(columns[cut.feature]), s: say(cut.cut, 4) }, values: values(), say: `${leaves} leaves so far, the ${low} of the tree is ${say(loss)}.` })) { ended = true; break; } continue; }
    tree = g.tree();
    const { id, left, right } = cut, name = short(columns[cut.feature]);
    if (yield { phase: 'cut', step, of: most, eq: 'split', put: { j: name, s: say(cut.cut, 4), n_L: tree.n[left], n_R: tree.n[right] }, values: values(), say: `Cut at ${name} = ${say(cut.cut, 4)}: ${rowsOf(tree.n[left])} ${tree.n[left] === 1 ? 'goes' : 'go'} left (${kindOf(left)}), ${tree.n[right]} right (${kindOf(right)}). The ${low} of the tree ${cut.gain > 1e-12 * n ? 'falls to' : 'stays at'} ${say(loss)}.`, views: { plane: { ...planeNow(tree, id), lit: null }, tree: treeNow(tree, [left, right]), 'series:path': pathView() } }) { ended = true; break; }
    const ends = [left, right].filter((t) => g.why[t] !== null);
    if (ends.length && leafTold < 4) { leafTold++; const t = ends[0]; if (yield leafFrame(t)) { ended = true; break; } }
  }
  if (!look && sorts) { tree = g.tree(); wrong = 0; for (let t = 0; t < tree.size; t++) if (tree.feature[t] < 0) wrong += wrongIn(t); }
  tree = g.tree();
  if (look && !leafTold && !ended) { const ends = []; for (let t = 0; t < tree.size; t++) if (tree.feature[t] < 0) ends.push(t); if (yield leafFrame(ends[ends.length - 1])) ended = true; }
  if (way === 'prune' && !ended) { const out = yield* pruned(); if (out.stop) return state(); note = out; }
  const deep = tree.depth.reduce((a, b) => Math.max(a, b), 0);
  if (!look) { yield { phase: 'done', step, of: most, values: values() }; return state(); }

  // ── one row walks through the finished tree ──
  const row = plane.rows[Math.floor(plane.rows.length * 0.38)], path = pathOf(tree, X, row * d), end = path[path.length - 1];
  const turns = path.slice(0, -1).map((t) => `${short(columns[tree.feature[t]], 16)} ${X[row * d + tree.feature[t]] <= tree.cut[t] ? '≤' : '>'} ${say(tree.cut[t], 4)}`);
  let text = `Row ${row + 1}: ${turns.slice(0, 3).join(', ')}${turns.length > 3 ? ' …' : ''}${turns.length ? ', so ' : ''}the answer is ${kindOf(end)}${sorts ? ` with ${percent(tree.value[end * classes + top(tree.value, end * classes, classes)])}` : ''}. It is ${sorts ? short(names[y[row]]) : say(y[row])}.`;
  if (text.length > 160) text = `Row ${row + 1} answers ${turns.length} questions and ends in a leaf that says ${kindOf(end)}. It is ${sorts ? short(names[y[row]]) : say(y[row])}.`;
  yield { phase: 'walk', step, of: most, eq: 'leaf', put: sorts ? { p_k: shares(end), c_t: kindOf(end) } : { c_t: kindOf(end) }, values: values(), say: text, views: { plane: { lit: plane.lit([row]), lines: planeNow(tree, -1).lines }, tree: treeNow(tree, [end], path) } };
  const share = importanceOf(tree);
  yield { phase: 'done', step, of: most, eq: 'cost', put: { R: say(loss), '|T|': leaves }, values: values(), say: `The tree has ${leaves === 1 ? 'one leaf' : `${leaves} leaves`} and asks at most ${deep === 1 ? '1 question' : `${deep} questions`}. The ${one} fell from ${say(first)} to ${say(loss)}${!sorts ? '' : wrong ? `, and ${percent(wrong / n)} of these rows are wrong` : ', and none of these rows is wrong'}.`, views: { plane: { lit: null }, tree: { lit: null, path: null }, bars: columnBars(Array.from(share, (value, column) => ({ column, value })), columns, 'Gain by column') } };
  return state();

  function state() { return { tree: way === 'prune' && note ? tree : g.tree(), classes }; }
  function next() { const id = g.next(); return id < 0 ? null : { id, gain: g.waiting().find((e) => e.id === id)?.gain ?? 0 }; }
  function leafFrame(t) {
    const why = { pure: sorts ? `are all ${kindOf(t)}` : `all have the value ${kindOf(t)}`, deep: `are ${tree.depth[t] === 1 ? 'one question' : `${tree.depth[t]} questions`} deep, the limit`, small: 'are too few to be cut again', same: 'are equal in every column', full: 'stay together: the tree has all its leaves', poor: 'gain nothing from a cut', light: 'weigh too little' }[g.why[t]] ?? 'stay together';
    return { phase: 'leaf', step, of: most, eq: 'leaf', put: sorts ? { p_k: shares(t), c_t: kindOf(t) } : { c_t: kindOf(t) }, values: values(), say: `${who(t)} ${tree.n[t] === 1 && g.why[t] === 'pure' ? 'can\'t be cut' : why}. The node becomes a leaf that says ${kindOf(t)}.`, views: { plane: { lit: lit(t) }, tree: mark(t) } };
  }

  // ── pruning: the branch that buys the least for each of its leaves goes first ──
  function* pruned() {
    const full = tree, path = pruningPath(full), full0 = path[0], err = sorts ? 'share of wrong rows' : kind === 'absolute' ? 'mean absolute error' : 'mean squared error';
    const xs = [], ys = [], keep = thin(path.length - 1, 150);
    for (let k = path.length - 1; k >= 0; k--) if (keep(k)) { xs.push(path[k].leaves); ys.push(path[k].risk); }
    const line = { label: `${low} left, same rows`, y: ys, tone: 'a' };
    if (look) {
      const a = path[1];
      if (yield { phase: 'test', step, of: most, eq: 'alpha', put: a ? { alpha_t: say(a.alpha), '|T|': full0.leaves } : { '|T|': 1 }, values: values(), say: a ? `The full tree has ${full0.leaves} leaves. Its weakest branch lowers the ${low} by only ${say(a.alpha)} for each leaf it adds.` : 'The full tree is a single leaf, there is nothing to prune.', views: { plane: { ...planeNow(tree, -1), lit: a ? lit(a.node) : null }, tree: a ? mark(a.node) : { lit: null }, 'series:path': { ...pathView(), title: `${Low} by size`, x: xs, lines: [line] } } }) return { stop: true };
    }
    // the steps with one alpha belong together: each of the trees that are left is the smallest one that is best for its alpha
    const stages = [];
    for (let k = 0; k < path.length; k++) { const last = stages[stages.length - 1]; if (last && path[k].alpha <= last.alpha * (1 + 1e-12) + 1e-15 && k > 0) last.to = k; else stages.push({ alpha: path[k].alpha, to: k }); }
    let alpha = params.alpha;
    if (params.choose !== 'fixed' && stages.length > 1 && n >= 2 * FOLDS) {
      const list = pickSome(stages, 80), at = list.map((s, k) => (k + 1 < list.length ? Math.sqrt(s.alpha * list[k + 1].alpha) : Infinity)), B = list.length, sum = new Float64Array(B), square = new Float64Array(B);
      let done = 0;
      for (const { train, test } of folds({ n, k: FOLDS, rng: rng.fork('folds'), by: sorts ? y : null })) {
        const A = takeRows(X, d, train), ya = take(y, train), steps = tableSteps(A, train.length, d, { bins });
        let s = steps.next();
        while (!s.done) { if (!look && n * d > 50000 && s.value % Math.max(1, Math.round(4e5 / n)) === 0 && (yield { phase: 'test', step, of: most, values: values() })) return { stop: true }; s = steps.next(); }
        const h = grower(s.value, { kind, y: ya, classes }, options);
        let c, busy = 0;
        while ((c = h.step())) { busy += (h.count(c.left) + h.count(c.right)) * d; if (!look && busy > 1.5e6) { busy = 0; if (yield { phase: 'test', step, of: most, values: values() }) return { stop: true }; } }
        const T = h.tree(), falls = new Float64Array(T.size).fill(Infinity), off = new Float64Array(B), rows = test.length > 20000 ? test.subarray(0, 20000) : test;
        for (const p of pruningPath(T)) if (p.node >= 0) falls[p.node] = Math.min(falls[p.node], p.alpha);
        for (const i of rows) {
          const way2 = pathOf(T, X, i * d);
          let k = B - 1;                                               // from the strongest pruning down: how far does this row get
          for (const t of way2) {
            const e = errorOf(T, t, y[i]), stopAt = T.feature[t] < 0 ? -Infinity : falls[t];
            while (k >= 0 && at[k] >= stopAt) off[k--] += e;
            if (k < 0) break;
          }
        }
        for (let k = 0; k < B; k++) { const e = off[k] / rows.length; sum[k] += e; square[k] += e * e; }
        done++; step++;
        const mean = Array.from(sum, (v) => v / done);
        if (look && (yield { phase: 'test', step, of: most, eq: 'test', put: { v: done, E: say(Math.min(...mean)) }, values: values(), say: `Part ${done} of ${FOLDS}: a tree grown on ${train.length} rows is pruned at ${B} strengths and tested on the other ${test.length}. Lowest mean error ${say(Math.min(...mean))}.`, views: { plane: { lit: lit2(test) }, tree: { lit: null }, 'series:path': cv(list, mean, null) } })) return { stop: true };
      }
      const mean = Array.from(sum, (v) => v / FOLDS), se = Array.from(square, (v, k) => Math.sqrt(Math.max(0, v / FOLDS - mean[k] ** 2) / (FOLDS - 1)));
      let low = 0;
      for (let k = 1; k < B; k++) if (mean[k] <= mean[low] * (1 + 1e-12)) low = k;
      let pick = low;
      if (params.choose === 'simple') for (let k = B - 1; k > low; k--) if (mean[k] <= mean[low] + se[low]) { pick = k; break; }
      alpha = list[pick].alpha;
      if (look && (yield { phase: 'test', step, of: most, eq: 'test', put: { alpha: say(alpha), E: say(mean[pick]) }, values: values(), say: pick === low ? `The ${err} on unseen rows is lowest with ${leavesIn(path[list[pick].to].leaves)}: ${say(mean[pick])}. That is alpha ${say(alpha)}.` : `Lowest error: ${say(mean[low])} with ${leavesIn(path[list[low].to].leaves)}. Within one error bar of it, ${leavesIn(path[list[pick].to].leaves)} ${path[list[pick].to].leaves === 1 ? 'is' : 'are'} enough (${say(mean[pick])}).`, views: { plane: { lit: null }, 'series:path': { ...cv(list, mean, se), at: path[list[pick].to].leaves } } })) return { stop: true };
    } else if (look && params.choose !== 'fixed' && (yield { phase: 'test', step, of: most, eq: 'test', put: { E: '?' }, values: values(), say: 'There is too little to test, so the tree stays as it is.' })) return { stop: true };
    const gone = path.filter((p) => p.node >= 0 && p.alpha <= alpha * (1 + 1e-12)), seenCut = look ? thin(Math.max(1, gone.length), 40) : null;
    for (let k = 0; k < gone.length; k++) {
      const p = gone[k];
      step++;
      if (!look || (!seenCut(k + 1) && k < gone.length - 1)) continue;
      tree = without(full, gone.slice(0, k + 1).map((e) => e.node)); loss = p.risk; leaves = p.leaves; count();
      const t = without(full, gone.slice(0, k + 1).map((e) => e.node));
      if (yield { phase: 'prune', step, of: most, eq: 'alpha', put: { alpha_t: say(p.alpha), '|T|': leaves }, values: values(), say: `A branch over ${rowsOf(full.n[p.node])} brings ${say(p.alpha)} for each leaf and is cut off. ${leaves === 1 ? 'One leaf is' : `${leaves} leaves are`} left, the ${low} is ${say(loss)}.`, views: { plane: { ...planeNow(t, -1), lit: lit(p.node) }, tree: treeNow(t), 'series:path': { at: leaves } } }) break;
    }
    if (look && !gone.length && (yield { phase: 'prune', step, of: most, eq: 'alpha', put: { alpha_t: say(alpha), '|T|': leaves }, values: values(), say: `At alpha ${say(alpha)} every branch is worth its leaves. Nothing is cut off.`, views: { plane: { lit: null } } })) { /* the tree is whole */ }
    tree = without(full, gone.map((e) => e.node)); if (gone.length) { loss = gone[gone.length - 1].risk; leaves = gone[gone.length - 1].leaves; } count();
    return { alpha };

    function count() { if (!sorts) return; wrong = 0; for (let t = 0; t < tree.size; t++) if (tree.feature[t] < 0) wrong += wrongIn(t); }
    function lit2(list) { return plane.lit(list); }
    function cv(list, mean, se) {
      const k = list.map((_, i) => B2(list.length - 1 - i)), x = k.map((i) => path[list[i].to].leaves), view = { title: 'Error by size', x, lines: [{ label: 'error on rows left out', y: k.map((i) => mean[i]), tone: 'main' }, { label: sorts ? 'impurity left, same rows' : 'error on the same rows', y: k.map((i) => path[list[i].to].risk), tone: 'a', dash: true }], axes: { x: 'leaves', y: err } };
      if (se) view.band = { low: k.map((i) => Math.max(0, mean[i] - se[i])), high: k.map((i) => mean[i] + se[i]), tone: 'main' };
      return view;
      function B2(i) { return i; }
    }
  }
  function errorOf(T, t, real) { if (sorts) return top(T.value, t * classes, classes) === real ? 0 : 1; const e = T.value[t] - real; return kind === 'absolute' ? Math.abs(e) : e * e; }
}
// at most `most` of the stages, the strong ones close together, always the first and the last
function pickSome(stages, most) {
  if (stages.length <= most) return stages;
  const keep = thin(stages.length - 1, most);
  return stages.filter((_, k) => keep(stages.length - 1 - k));
}

/* ── what both models do with a tree ── */
export const classesOf = ({ tree, classes }, X, n) => { const at = leavesOf(tree, X, n), out = new Float64Array(n), best = new Int32Array(tree.size).fill(-1); for (let i = 0; i < n; i++) { const t = at[i]; if (best[t] < 0) best[t] = top(tree.value, t * classes, classes); out[i] = best[t]; } return out; };
export const sharesOf = ({ tree }, X, n) => answersOf(tree, X, n);
export const sizeOf = ({ tree }) => { let leaves = 0, deep = 0; for (let t = 0; t < tree.size; t++) { if (tree.feature[t] < 0) leaves++; if (tree.depth[t] > deep) deep = tree.depth[t]; } return { leaves, questions: deep }; };
export const SIZES = { leaves: { label: 'Leaves', better: 'down', form: 'number' }, questions: { label: 'Most questions for one row', better: 'down', form: 'number' } };

/** Upper estimates in nanoseconds and bytes, see the comment of each part. */
export function costOf({ n, d, params, way, classes, look }) {
  const bins = params.measure === 'absolute' ? 0 : binsFor(params.cuts, n), k = classes || 1, deep = way === 'level' ? Math.min(params.depth, Math.log2(n) * 1.6 + 2) : way === 'best' ? Math.min(params.leaves, 30) * 0.7 + 1 : Math.log2(n) * 1.6 + 2;
  const table = n * d * (bins ? 120 : 30 + 9 * Math.log2(n + 2));                                                // sorting, and the place of each value
  const level = n * d * (params.measure === 'absolute' ? 60 * Math.log2(n + 2) : bins ? 12 : 32 + 2 * k);        // one look at all rows in every column
  const small = Math.min(bins ? n / 16 : n, way === 'level' ? 2 ** Math.min(params.depth, 30) : way === 'best' ? params.leaves : n) * d * (bins ? 1500 + 250 * k : 150);   // a fixed piece of work for every node. With bins it is large only in a node with many rows
  const one = table + level * deep + small, grown = way === 'prune' && params.choose !== 'fixed' ? one * 5 + n * 3000 : one;
  const most = Math.min(n, MOST_LEAVES, way === 'level' ? 2 ** Math.min(params.depth, 30) : way === 'best' ? params.leaves : n) * 2;
  const held = (bins ? n * d + n * (4 + 8 + 4 + 8 + 8 + 8) : 12 * n * d + 8 * n * d + 4 * n * d) + 60 * n + most * (260 + 24 * k) + (bins ? Math.min(48e6, 8 * d * 256 * (k + 2) * 24) + 8 * d * 512 : 0);
  return { ops: grown * 1.5 + 2e6 + (look ? 2.5e8 + n * d * 200 : 0), bytes: held * (way === 'prune' && params.choose !== 'fixed' ? 2.2 : 1) + (way === 'prune' ? 8 * n * d + most * 400 : 0) + 3e6 + (look ? 3e7 + 64 * n * d : 0) };
}
