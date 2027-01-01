// Random forest: many trees, each grown on rows drawn with replacement, each cut looking only at a few random columns. The forest answers with their mean.
// Rows that a tree has not seen test it on the way: the out-of-bag error. The trees themselves are grown in ../_trees/grow.js.
import { say, thin } from '../../core/fit.js';
import { addAnswers, grower, importanceOf, openTree, packTree, tableSteps } from '../_trees/grow.js';
import { columnBars, gainView, planeOf, short, toneOf, top, treeView, trials } from '../_trees/paint.js';

const FEW = 4000, ROOM = 6e6;                                          // up to FEW rows every cut is tried; ROOM: most bytes of the saved forest
const percent = (v) => `${say(100 * v)}%`, rowsOf = (n) => (n === 1 ? '1 row' : `${n} rows`);
const binsFor = (cuts, n) => (cuts === 'all' ? 0 : cuts === 'bins' ? 256 : n > FEW ? 256 : 0);
/** How many random columns a cut may look at. */
const columnsFor = (choice, d, sorts) => Math.max(1, Math.min(d, Math.round({ root: Math.sqrt(d), third: d / 3, half: d / 2, one: 1 }[choice] ?? (sorts ? Math.sqrt(d) : d / 3))));
/** Leaves that one tree may have, so that the whole forest can be saved. */
const leavesFor = (trees, k) => Math.min(20000, Math.max(8, Math.floor(ROOM / trees / (22 + 11 * k))));

function plan({ n, d, classes, params, way }) {
  const sorts = classes > 0, m = way === 'bagging' ? d : columnsFor(params.columns, d, sorts), most = leavesFor(params.trees, classes || 1);
  return { kind: sorts ? params.measure : 'squared', m, bins: binsFor(params.cuts, n), options: { leaf: params.leaf, depth: params.depth, columns: m, cuts: way === 'extra' ? 'random' : 'best', ...(most < n ? { leaves: most, order: 'best' } : { order: 'level' }) } };
}

function* train({ X, y, n, d, classes, names, columns, target, params, way, rng, look, show }) {
  const sorts = classes > 0, K = classes || 1, B = params.trees, { kind, m, bins, options } = plan({ n, d, classes, params, way }), trees = [];
  const err = sorts ? 'share of wrong rows' : 'mean squared error', words = (v) => (sorts ? percent(v) : say(v));

  const work = tableSteps(X, n, d, { bins });
  let r = work.next();
  while (!r.done) { if (!look && n * d > 50000 && r.value % Math.max(1, Math.round(4e5 / n)) === 0 && (yield { phase: 'start', step: 0, of: B, values: { loss: 0 } })) return state(); r = work.next(); }
  const table = r.value;

  /** The rows of tree b, drawn with replacement, and the chance that goes on into its cuts. */
  const draw = (b) => { const own = rng.fork(`tree ${b}`), w = new Float64Array(n); for (let i = 0; i < n; i++) w[own.int(n)]++; return { own, w }; };
  const growerOf = ({ own, w }) => grower(table, sorts ? { kind, y, classes, w } : { kind, y, w }, { ...options, rng: own });

  // what all trees said so far about the rows they had not seen
  const sum = new Float64Array(n * K), seen = new Int32Array(n), gains = new Float64Array(d);
  const first = alone(), missed = (value, at, i) => (sorts ? (top(value, at, K) === y[i] ? 0 : 1) : (value[at] - y[i]) ** 2);
  let loss = first, singles = 0, judged = 0, leaves = 0;
  function alone() {                                                   // the error of one answer for all rows
    if (sorts) { const c = new Float64Array(K); for (let i = 0; i < n; i++) c[y[i]]++; return 1 - Math.max(...c) / n; }
    let a = 0, s = 0; for (let i = 0; i < n; i++) a += y[i] / n; for (let i = 0; i < n; i++) s += (y[i] - a) ** 2 / n; return s;
  }
  function judge() { let e = 0, k = 0; for (let i = 0; i < n; i++) if (seen[i]) { k++; e += sorts ? (top(sum, i * K, K) === y[i] ? 0 : 1) : (sum[i] / seen[i] - y[i]) ** 2; } return k ? e / k : first; }
  const values = () => ({ loss, tree: judged ? singles / judged : first });

  // ── pictures ──
  const plane = look ? planeOf({ X, y, n, d, classes, columns, target, show }) : null, oobLine = [], treeLine = [];
  const size = look ? plane.rows.length : 0, air = { title: 'Gain of each cut', x: [0], lines: [{ label: 'no cut yet', y: [0], tone: 'a' }], axes: { x: String(columns[0]), y: 'gain' } };
  let ground = null, kept = null;
  const areas = () => { const V = ground.map((v) => v / trees.length); return plane.wall ? { lines: [plane.stairs(V, 'the forest')] } : { field: plane.field(V) }; };
  const errors = () => ({ title: 'Out-of-bag error', x: Array.from({ length: B }, (_, b) => b + 1), lines: [{ label: 'the forest so far', y: oobLine.length ? [...oobLine] : [first], tone: 'main' }, { label: 'one tree, on average', y: treeLine.length ? [...treeLine] : [first], tone: 'quiet', dash: true }], axes: { x: 'trees', y: err } });
  const shares = (title = 'Gain by column') => { let s = 0; for (const v of gains) s += v; return columnBars(Array.from(gains, (v, column) => ({ column, value: s ? v / s : 0 })), columns, title); };
  const nameOf = (c) => short(names[c]), drawnOf = (w) => Float64Array.from(plane.rows, (i) => w[i]);
  if (look) {                                                          // rows on which columns are shuffled at the end, and who has not seen them
    const some = rng.fork('picture').some(n, Math.min(n, 400)); kept = { rows: some, out: [] };
  }

  if (yield look
    ? { phase: 'start', step: 0, of: B, eq: 'forest', put: { B }, values: values(), say: `${rowsOf(n)}, and ${B === 1 ? 'one tree' : `${B} trees`} to grow. ${sorts ? `Always saying ${nameOf(top(counts(), 0, K))} would be wrong for ${percent(first)} of the rows.` : `Always saying the mean would give a squared error of ${say(first)}.`}`,
      views: { plane: plane.first, tree: { nodes: [{ id: 0, n, label: 'no tree yet' }] }, 'series:oob': errors(), bars: shares(), 'series:gain': air } }
    : { phase: 'start', step: 0, of: B, values: values() }) return state();

  const told = look ? thin(B, 60) : null, every = n * d > 2e5;
  for (let b = 1; b <= B; b++) {
    const { own, w } = draw(b), near = look && b <= 3;
    if (near) {
      let out = 0, more = 0; for (let i = 0; i < n; i++) { if (!w[i]) out++; if (w[i] > more) more = w[i]; }
      if (yield { phase: 'draw', step: b - 1, of: B, eq: 'draw', put: { b, n, u_b: percent(out / n) }, values: values(), say: `Tree ${b}: ${n} times a row is drawn and put back. ${rowsOf(out)} (${percent(out / n)}) never ${out === 1 ? 'comes' : 'come'}, one comes ${more === 1 ? 'once' : `${more} times`}.`, views: { plane: { points: { size: drawnOf(w) }, lit: plane.lit(rowsWhere(w, 0)) } } }) return state();
      if (way !== 'bagging' && b === 1) {
        // the same chance once more, so that the root on show looks at the same columns as the root of this tree
        const g = growerOf(draw(b)), list = trials(g, 0, n), all = list.map((e) => short(columns[e.column], 22));
        if (list.length && (yield { phase: 'columns', step: b - 1, of: B, eq: 'columns', put: { m, d }, values: values(), say: `${m === d ? (d === 1 ? 'There is only one column' : `All ${d} columns are tried`) : `Of ${d} columns the first cut may look at ${m}`}: ${all.slice(0, 2).join(', ')}${all.length > 2 ? ' …' : ''}. Best: ${all[0]} at ${say(list[0].cut, 4)}.`, views: { 'series:gain': gainView(list[0], columns, way === 'extra' ? 'Random cuts' : undefined) } })) return state();
      }
    }
    const g = growerOf({ own, w });
    let c, busy = 0;
    while ((c = g.step())) { busy += (g.count(c.left) + g.count(c.right)) * m; if (!look && busy > 1.5e6) { busy = 0; if (yield { phase: 'grow', step: b - 1, of: B, values: values() }) return state(); } }
    const tree = g.tree(), at = g.leafOf(X);
    let wrong = 0, out = 0;
    for (let i = 0; i < n; i++) if (!w[i]) { const v = at[i] * K; out++; wrong += missed(tree.value, v, i); for (let q = 0; q < K; q++) sum[i * K + q] += tree.value[v + q]; seen[i]++; }
    if (out) { singles += wrong / out; judged++; }
    trees.push(light(tree)); loss = judge();
    let ends = 0; for (let t = 0; t < tree.size; t++) if (tree.feature[t] < 0) ends++;
    leaves += ends;
    const gain = importanceOf(tree); for (let j = 0; j < d; j++) gains[j] += gain[j];
    if (!look) { if ((every || b % 10 === 0) && (yield { phase: 'vote', step: b, of: B, values: values() })) return state(); continue; }

    oobLine.push(loss); treeLine.push(values().tree);
    const V = plane.answer(tree); if (!ground) ground = V.slice(); else for (let k = 0; k < V.length; k++) ground[k] += V[k];
    const blind = []; for (let k = 0; k < kept.rows.length; k++) if (!w[kept.rows[k]]) blind.push(k); kept.out.push(blind);
    if (near && (yield { phase: 'grow', step: b, of: B, eq: 'tree', put: { b, e_b: words(out ? wrong / out : 0) }, values: values(), say: `Tree ${b} is grown: ${ends === 1 ? '1 leaf' : `${ends} leaves`}. ${out ? `On the ${out === 1 ? 'only row' : `${out} rows`} it has not seen ${sorts ? `it is wrong ${wrong === 1 ? 'once' : `${wrong} times`}` : `its squared error is ${say(wrong / out)}`}.` : 'It has seen every row.'}`, views: { plane: { ...(plane.wall ? { lines: [plane.stairs(V, `tree ${b}`)] } : { field: plane.field(V) }), lit: null }, tree: treeView(tree, { names: sorts ? names : null, columns }) } })) return state();
    if (!told(b)) continue;
    const heard = count();
    if (yield { phase: 'vote', step: b, of: B, eq: 'oob', put: { B: b, E: words(loss) }, values: values(), say: b === 1 ? `With one tree the forest is that tree. ${heard} of ${rowsOf(n)} ${n === 1 ? 'has' : 'have'} been left out at least once.` : `${b} trees together ${sorts ? `are wrong on ${percent(loss)} of the rows they have not seen` : `have a squared error of ${say(loss)} on rows they have not seen`}, one tree alone ${sorts ? 'on' : 'has'} ${words(values().tree)}.`, views: { plane: { ...areas(), ...(b === 4 ? { points: { size: null } } : {}) }, ...(b > 3 ? { tree: treeView(tree, { names: sorts ? names : null, columns, most: 160 }) } : {}), 'series:oob': errors(), bars: shares() } }) return state();
  }
  if (!look) { yield { phase: 'done', step: B, of: B, values: values() }; return state(); }

  // ── which columns matter: shuffle one among the rows left out, and see how much worse the forest gets ──
  {
    const S = kept.rows, chance = rng.fork('picture').fork('shuffle'), before = shaken(-1), best = Array.from(gains, (v, j) => [v, j]).sort((a, b) => b[0] - a[0]).slice(0, 5), rise = [];
    for (const [, j] of best) {
      const now = shaken(j), up = Math.max(0, now - before); rise.push({ column: j, value: up });
      if (yield { phase: 'weigh', step: B, of: B, eq: 'weigh', put: { j: short(columns[j]), V_j: words(up) }, values: values(), say: up > 0 ? `Shuffle ${short(columns[j])} among the rows: the error of the forest rises from ${words(before)} to ${words(now)}.` : `Shuffle ${short(columns[j])} among the rows: the error of the forest stays at ${words(before)}.`, views: { plane: { points: { size: null } }, bars: columnBars(rise, columns, 'Shuffled columns', j) } }) return state();
    }
    function shaken(j) {
      const from = j < 0 ? null : chance.order(S.length), x = new Float64Array(d), add = new Float64Array(S.length * K), times = new Int32Array(S.length);
      trees.forEach((t, b) => { for (const k of kept.out[b]) { const at = S[k] * d; for (let q = 0; q < d; q++) x[q] = X[at + q]; if (j >= 0) x[j] = X[S[from[k]] * d + j]; addAnswers(t, x, 1, K === 1 ? add.subarray(k, k + 1) : add.subarray(k * K, k * K + K)); times[k]++; } });
      let e = 0, heard = 0;
      for (let k = 0; k < S.length; k++) if (times[k]) { heard++; if (K > 1 || sorts) e += top(add, k * K, K) === y[S[k]] ? 0 : 1; else e += (add[k] / times[k] - y[S[k]]) ** 2; }
      return heard ? e / heard : 0;
    }
  }

  // ── one row asks all trees that have not seen it: the row about which they agree least ──
  {
    let pick = -1, doubt = -1;
    for (const i of plane.rows) if (seen[i]) { const v = sorts ? 1 - sum[i * K + top(sum, i * K, K)] / seen[i] : 0; if (sorts ? v > doubt && top(sum, i * K, K) === y[i] : pick < 0) { doubt = v; pick = i; } }
    if (pick < 0) pick = plane.rows[Math.floor(size / 2)];
    const said = [], x = X.subarray(pick * d, pick * d + d), chosen = draws(pick);
    for (const b of chosen.length ? chosen : trees.keys()) { const o = addAnswers(trees[b], x, 1, new Float64Array(K)); said.push(sorts ? top(o, 0, K) : o[0]); }
    const all = new Float64Array(K); for (const b of chosen.length ? chosen : trees.keys()) addAnswers(trees[b], x, 1, all, 1 / said.length);
    const who = chosen.length ? `${said.length === 1 ? '1 tree has' : `${said.length} trees have`} not seen row ${pick + 1}` : `${said.length === 1 ? 'The only tree looks' : `All ${said.length} trees look`} at row ${pick + 1}`;
    let bars, text, answer;
    if (sorts) {
      const votes = new Float64Array(K); for (const v of said) votes[v]++;
      const list = Array.from(votes, (v, k) => [v, k]).sort((a, b) => b[0] - a[0] || a[1] - b[1]), b = top(all, 0, K); answer = nameOf(b);
      bars = { title: 'Votes', items: list.slice(0, 8).map(([v, k]) => ({ label: nameOf(k), value: v, tone: toneOf(k) })) };
      text = `${who}: ${list.filter(([v]) => v).slice(0, 2).map(([v, k]) => `${v} ${v === 1 ? 'says' : 'say'} ${short(names[k], 18)}`).join(', ')}. Mean share for ${short(names[b], 18)}: ${percent(all[b])}. It is ${short(names[y[pick]], 18)}.`;
    } else {
      let low = Infinity, high = -Infinity; for (const v of said) { low = Math.min(low, v); high = Math.max(high, v); }
      const parts = high > low ? 7 : 1, box = new Float64Array(parts); for (const v of said) box[Math.min(parts - 1, Math.floor(((v - low) / (high - low || 1)) * parts))]++;
      answer = say(all[0]); bars = { title: 'What the trees say', items: Array.from(box, (v, k) => ({ label: say(low + ((k + 0.5) / parts) * (high - low)), value: v, tone: 'a' })) };
      text = `${who}. They say ${say(low)} to ${say(high)}, and the mean is ${answer}. The true value is ${say(y[pick])}.`;
    }
    if (yield { phase: 'ask', step: B, of: B, eq: 'forest', put: { B: said.length, [sorts ? 'P_k' : 'F']: sorts ? percent(Math.max(...all)) : answer }, values: values(), say: text, views: { plane: { lit: plane.lit([pick]) }, bars } }) return state();
  }
  yield { phase: 'done', step: B, of: B, eq: 'oob', put: { B, E: words(loss) }, values: values(), say: `${B === 1 ? 'One tree' : `${B} trees`} with ${leaves === B ? 'one leaf' : `${say(leaves / B)} leaves`}${B === 1 ? '' : ' each'}. On rows that were left out the ${err} is ${words(loss)}${B === 1 ? '' : `, for one tree alone ${words(values().tree)}`}.`, views: { plane: { lit: null }, bars: shares() } };
  return state();

  function counts() { const c = new Float64Array(K); for (let i = 0; i < n; i++) c[y[i]]++; return c; }
  function rowsWhere(w, v) { const out = []; for (const i of plane.rows) if (w[i] === v) out.push(i); return out; }
  function count() { let k = 0; for (let i = 0; i < n; i++) if (seen[i]) k++; return k; }
  function draws(row) { const out = []; for (let b = 1; b <= trees.length; b++) { const own = rng.fork(`tree ${b}`); let hit = false; for (let i = 0; i < n; i++) if (own.int(n) === row) { hit = true; break; } if (!hit) out.push(b - 1); } return out; }
  function state() {
    if (!trees.length) { const V = new Float64Array(K); if (sorts) { const c = counts(); for (let q = 0; q < K; q++) V[q] = c[q] / n; } else for (let i = 0; i < n; i++) V[0] += y[i] / n; trees.push({ d, size: 1, width: K, feature: Int32Array.of(-1), cut: new Float64Array(1), left: Int32Array.of(-1), value: V }); }
    return { trees, classes, oob: loss ?? 0 };
  }
}
/** What answering needs of a tree. */
const light = ({ d, size, width, feature, cut, left, value }) => ({ d, size, width, feature, cut, left, value });

/** The mean answer of all trees: shares of the classes, or a number. */
function answers({ trees, classes }, X, n) { const K = classes || 1, out = new Float64Array(n * K); for (const t of trees) addAnswers(t, X, n, out, 1 / trees.length); return out; }

export default {
  slug: 'random-forest',
  task: 'classification',
  needs: { y: 'either', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'trees', label: 'Trees', sign: 'B', kind: 'whole', min: 1, max: 300, step: 1, def: 100, say: 'More trees never make the forest overfit, they only cost time.' },
    { id: 'columns', label: 'Columns for each cut', sign: 'm', kind: 'choice', choices: [['auto', 'Root of d, for numbers a third'], ['root', 'Root of d'], ['third', 'A third'], ['half', 'Half'], ['one', 'One']], def: 'auto', ways: ['forest', 'extra'], say: 'Drawn anew for every cut. Fewer columns make the trees more different, and each a little worse.' },
    { id: 'measure', label: 'Impurity', sign: 'I', kind: 'choice', choices: [['gini', 'Gini'], ['entropy', 'Entropy']], def: 'gini', say: 'For classes. With numbers the squared error is used.' },
    { id: 'depth', label: 'Questions in a row', sign: 'D', kind: 'whole', min: 1, max: 30, step: 1, def: 30, say: 'The usual forest has no limit, and 30 is as good as none.' },
    { id: 'leaf', label: 'Rows in a leaf', kind: 'whole', min: 1, max: 100, step: 1, def: 1, say: 'Different rows that each leaf needs. On very noisy data more rows can help.' },
    { id: 'cuts', label: 'Cuts that are tried', kind: 'choice', choices: [['auto', 'All, 256 on many rows'], ['all', 'All'], ['bins', '256 a column']], def: 'auto', ways: ['forest', 'bagging'], say: 'Fewer cuts are quicker on many rows. Many means more than 4,000.' },
  ],
  ways: [
    { id: 'forest', label: 'Random forest', say: 'Every cut looks at a few random columns and takes the best cut among them.' },
    { id: 'bagging', label: 'Bagging, all columns', say: 'The trees differ only by the rows they were given.' },
    { id: 'extra', label: 'Random cuts', say: 'In each of the random columns one cut is drawn by chance, and the best of these is taken.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, classes, look }) {
    const K = classes || 1, { m, bins, options } = plan({ n, d, classes: classes || 0, params, way }), B = params.trees, most = Math.min(n * 0.64, options.leaves ?? Infinity, 2 ** params.depth, n / params.leaf), deep = Math.min(params.depth, Math.log2(n / params.leaf + 2) * 1.7 + 2);
    const table = n * d * (bins ? 120 : 30 + 9 * Math.log2(n + 2)), level = bins ? n * (m * 5.5 + 14) : n * (d * 1.5 + m * 3) * (1 + 1.3 * Math.min(1, n / 8000)), small = most * (bins ? m * (500 + 100 * K) + 800 : m * 120 + d * 40 + 800);
    const one = (level * deep + small) * (classes && params.measure === 'entropy' ? 1.3 : 1) + n * (150 + K * 4) + (bins ? 0 : n * d * 6);
    const held = (bins ? n * d + n * 60 : 32 * n * d + n * 60) + n * (8 * K + 40) + B * most * 2 * (20 + 8 * K) * 1.1 + most * (300 + 40 * K) + (bins ? Math.min(60e6, 8 * 256 * d * (K + 2) * 30) : 0);
    return { ops: (table + B * one) * 1.5 + 2e7 + (look ? 1.2e8 + B * 1.5e6 : 0), bytes: held + 4e6 + (look ? 3.5e7 + 40 * n * d : 0) };
  },
  grads: 'none: a forest is made of trees, and a cut is a jump that has no slope to follow',
  train,
  predict(state, X, n) {
    const V = answers(state, X, n);
    if (!state.classes) return V;
    const out = new Float64Array(n); for (let i = 0; i < n; i++) out[i] = top(V, i * state.classes, state.classes);
    return out;
  },
  proba: answers,
  score: ({ trees, oob }) => ({ oob, leaves: trees.reduce((a, t) => a + (t.size + 1) / 2, 0) / trees.length }),
  scoreNames: { oob: { label: 'Error on the rows left out of each tree', better: 'down', form: 'number' }, leaves: { label: 'Leaves of a tree, on average', better: 'down', form: 'number' } },
  save: ({ trees, classes, oob }) => ({ classes, oob, trees: trees.map((t) => packTree(t, { short: true })) }),
  load: ({ trees, classes, oob }) => ({ classes, oob, trees: trees.map((t) => light(openTree(t))) }),
};
