// Isolation forest: trees of random cuts. A row that is alone after few cuts is a stray. Two ways: straight cuts through one column, as in the first
// paper and in scikit-learn, and slanted cuts through several columns. Nothing is fitted and there is no gradient, the trees are chance.
import { apply, standardise } from '../../core/data.js';
import { columnsOf, fieldOf, fitTo, say, someRows, thin } from '../../core/fit.js';
import { rocAuc } from '../../core/metrics.js';
import { addPaths, endOf, expected, growTree, openTree, packTree, wayOf } from './forest.js';

const BINS = 16, count = (v, one, more = `${one}s`) => `${say(v)} ${say(v) === '1' ? one : more}`;
const scoreOf = (sum, trees, norm) => 2 ** (-sum / (Math.max(1, trees) * norm));

/** The score above which the given share of the rows lies, read between two rows as numpy's percentile does. */
function limitOf(scores, share) {
  const s = Float64Array.from(scores, (v) => -v).sort(), at = (s.length - 1) * share, i = Math.floor(at), a = s[i], b = s[Math.min(i + 1, s.length - 1)], t = at - i;
  return -(t >= 0.5 ? b - (b - a) * (1 - t) : a + (b - a) * t);
}
/** Scores of n rows. */
function scoresOf({ trees, d, mean, scale, slanted, norm }, X, n) {
  const Z = slanted ? apply(X, n, d, { mean, scale }) : X, sum = new Float64Array(n);
  for (const tree of trees) addPaths(tree, Z, d, n, sum);
  return sum.map((s) => scoreOf(s, trees.length, norm));
}
const predict = (state, X, n) => { const { limit } = state; return scoresOf(state, X, n).map((s) => (s > limit ? 1 : 0)); };

/* ── the pictures ── */
/** Cuts a polygon by a·x + b·y <= c: { inside, outside, edge: the two ends of the cut or null }. */
function halve(poly, a, b, c) {
  const inside = [], outside = [], edge = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c;
    (u <= 0 ? inside : outside).push(p);
    if ((u <= 0) !== (v <= 0)) { const t = u / (u - v), m = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]; inside.push(m); outside.push(m); edge.push(m); }
  }
  return { inside: inside.length > 2 ? inside : null, outside: outside.length > 2 ? outside : null, edge: edge.length === 2 ? edge : null };
}
function painter({ X, n, d, columns, show, S, slanted, first }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), flat = d === 1, [u, v] = show, base = new Float64Array(d);
  const x = Float64Array.from(rows, (r) => all.x[r]), y = flat ? new Float64Array(rows.length) : Float64Array.from(rows, (r) => all.y[r]), box = fitTo({ x, y });
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) base[j] += X[i * d + j] / n;
  // the part of the plane that belongs to each node of the first tree. Columns that are not shown stand at their means
  const part = new Array(first.size).fill(null), edge = new Array(first.size).fill(null), { mix, col, w, cut, right } = first;
  part[0] = [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]];
  for (let t = 0; t < first.size; t++) {
    if (col[t * mix] < 0 || !part[t]) continue;
    let a = 0, b = 0, c = cut[t];
    for (let q = t * mix; q < t * mix + mix && col[q] >= 0; q++) {
      const j = col[q], k = (w ? w[q] : 1) / S.scale[j];
      if (j === u) a += k; else if (j === v && !flat) b += k; else c -= k * (base[j] - S.mean[j]);
      if (j === u || (j === v && !flat)) c += k * S.mean[j];
    }
    const h = a === 0 && b === 0 ? { inside: c >= 0 ? part[t] : null, outside: c >= 0 ? null : part[t], edge: null } : halve(part[t], a, b, c);
    part[t + 1] = h.inside; part[right[t]] = h.outside; edge[t] = h.edge;
  }
  const spot = (r) => ({ x: all.x[r], y: flat ? 0 : all.y[r] });
  return {
    rows, box,
    begin: () => ({ points: { x, y }, axes: { x: columns[u], y: flat ? 'all on one line' : columns[v] } }),
    lit: (list) => { const on = new Set(list), out = []; rows.forEach((r, i) => { if (on.has(r)) out.push(i); }); return out; },
    lines: (list, fresh) => list.flatMap((t) => (edge[t] ? [[...edge[t][0], ...edge[t][1], fresh.has(t) ? 'main' : 'quiet']] : [])),
    room: (t, tone) => (part[t] ? [{ points: [...part[t], part[t][0]], tone, wide: 2.5 }] : []),
    mark: (r, tone, label) => ({ ...spot(r), tone, label }),
    shade: (scores) => ({ c: null, v: Float64Array.from(rows, (r) => scores[r]) }),
    kinds: (scores, limit) => ({ c: Int32Array.from(rows, (r) => (scores[r] > limit ? 1 : 0)), v: null }),
    /** Middle of every cell of a field of 64 × 48, as rows. The path lengths are added up tree by tree. */
    cells() { let G = null; fieldOf((M, m) => { G = M; return new Float64Array(m); }, box, 64, 48, { d, show, base }); return slanted ? apply(G, 3072, d, S) : G; },
    field: (v) => ({ w: 64, h: 48, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1, v: Float32Array.from(v) }),
    area: (v, limit) => ({ w: 64, h: 48, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1, c: Uint8Array.from(v, (s) => (s > limit ? 1 : 0)) }),
    hist(scores, limit = Infinity) {
      let low = 1, high = 0;
      for (const s of scores) { if (s < low) low = s; if (s > high) high = s; }
      if (high - low < 1e-9) low -= 0.12;                  // before the first tree all rows have 0.5
      low = Math.floor(low * 50) / 50; high = Math.max(low + 0.24, Math.ceil(high * 50) / 50);
      const many = new Float64Array(BINS), step = (high - low) / BINS;
      for (const s of scores) many[Math.min(BINS - 1, Math.floor((s - low) / step))]++;
      return { title: 'Rows by score', items: Array.from(many, (value, i) => ({ label: say(low + (i + 0.5) * step), value, tone: low + (i + 0.5) * step > limit ? 'bad' : 'quiet' })).reverse() };
    },
  };
}
/** The tree as far as it is grown: the first levels, and the ways of the watched rows down to their ends. */
function treeView(tree, columns, cuts, { deep = 5, also = [], tones = {} } = {}) {
  const { col, cut, right, depth, many, mix, w } = tree, grown = new Set(cuts), nodes = [], keep = new Set(also), all = [0];
  for (const t of also) if (col[t * mix] >= 0) { keep.add(t + 1); keep.add(right[t]); }
  const short = (s) => (s.length > 18 ? `${s.slice(0, 17).trim()}…` : s);
  for (let k = 0; k < all.length && nodes.length < 400; k++) {
    const t = all[k], node = { id: t, label: say(many[t]), n: many[t] }, open = col[t * mix] >= 0 && grown.has(t);
    if (k) node.parent = parentOf(t);
    if (tones[t]) node.tone = tones[t];
    if (open) { node.split = w ? 'slanted cut' : `${short(columns[col[t]])} ≤ ${say(cut[t])}`; for (const c of [t + 1, right[t]]) if (depth[c] <= deep || keep.has(c)) all.push(c); }
    nodes.push(node);
  }
  function parentOf(t) { let p = t - 1; while (p >= 0 && !(col[p * mix] >= 0 && (right[p] === t || p + 1 === t))) p--; return p; }
  return { title: 'The first tree', nodes };
}

/* ── the training ── */
function* train({ X, n, d, columns, params, way, rng, show, look, data }) {
  const slanted = way === 'slanted', S = standardise(X, n, d, slanted), Z = S.X, T = params.trees, size = Math.min(params.size, n), deepest = Math.ceil(Math.log2(Math.max(size, 2))), mix = slanted ? Math.min(params.mix, d) : 1, norm = expected(size);
  const given = data?.trees ?? null, all = Int32Array.from({ length: n }, (_, i) => i), trees = [], sum = new Float64Array(n);
  const samples = (t) => given?.[t]?.rows ?? (size < n ? rng.fork(`rows ${t}`).some(n, size) : all);
  const grow = (t) => growTree(Z, samples(t), d, { deepest, mix, slanted, rng: rng.fork(`tree ${t}`), given: given?.[t] });
  const pack = (limit = 0.5) => ({ trees: trees.length ? trees.slice() : [growTree(Z, samples(0), d, { deepest: 0, mix, slanted, rng })], d, mean: S.mean, scale: S.scale, slanted, mix, size, norm, limit });
  const few = someRows(n, 1000), now = () => Float64Array.from(few, (r) => scoreOf(sum[r], trees.length, norm)), step = { now: 0 };
  let old = new Float64Array(few.length).fill(0.5), change = 0, path = norm;
  /** One more tree: its path lengths are added, and what it changed in the scores is measured on at most 1,000 rows. */
  const add = (tree) => {
    addPaths(tree, Z, d, n, sum); trees.push(tree);
    const s = now();
    change = 0; path = 0;
    for (let i = 0; i < few.length; i++) { change += Math.abs(s[i] - old[i]) / few.length; path += sum[few[i]] / trees.length / few.length; }
    old = s;
  };
  const limitNow = () => { const s = sum.map((v) => scoreOf(v, trees.length, norm)); return { s, limit: params.auto ? 0.5 : limitOf(s, params.share) }; };

  if (!look) {
    const of = T + 2;
    if (yield { phase: 'start', step: 0, of, values: { loss: 0, path: norm } }) return pack();
    for (let t = 0, work = 0; t < T; t++) {
      add(grow(t));
      work += n * (deepest * 8 + 20) + size * deepest * 30;
      if (work > 1.2e8 && t < T - 1) { work = 0; if (yield { phase: 'average', step: t + 1, of, values: { loss: change, path } }) return pack(limitNow().limit); }
    }
    const { limit } = limitNow();
    yield { phase: 'done', step: of, of, values: { loss: change, path } };
    return pack(limit);
  }

  /* ── watched: the forest is grown first, to know which two rows are followed. Chance is the same in both cases ── */
  const forest = Array.from({ length: T }, (_, t) => grow(t)), first = forest[0], paint = painter({ X, n, d, columns, show, S, slanted, first }), ahead = new Float64Array(n);
  for (const r of paint.rows) for (const tree of forest) ahead[r] += tree.add[endOf(tree, Z, r * d)];
  const odd = paint.rows.reduce((a, r) => (ahead[r] < ahead[a] ? r : a), paint.rows[0]), calm = paint.rows.reduce((a, r) => (a === odd || (r !== odd && ahead[r] > ahead[a]) ? r : a), paint.rows[0]);
  const cuts = Array.from({ length: first.size }, (_, t) => t).filter((t) => first.col[t * mix] >= 0).sort((a, b) => first.depth[a] - first.depth[b] || a - b), singles = Math.min(8, cuts.length);
  const groups = [...cuts.slice(0, singles).map((t) => [t])];
  for (let k = 0; k <= deepest; k++) { const level = cuts.slice(singles).filter((t) => first.depth[t] === k); if (level.length) groups.push(level); }
  const ways = [[odd, 'bad', 'an odd row'], [calm, 'good', 'a usual row']].map(([r, tone]) => ({ r, tone, way: wayOf(first, Z, r * d) })), keep = thin(T, 40);
  const of = 1 + groups.length + ways[0].way.length + ways[1].way.length + T + 2, scores = () => sum.map((v) => scoreOf(v, trees.length, norm));
  const taken = samples(0), marks = [paint.mark(odd, 'bad', `row ${odd + 1}`), paint.mark(calm, 'good', `row ${calm + 1}`)], start = { loss: 0, path: norm }, same = new Float64Array(n).fill(0.5);
  const followed = { x: [0], odd: [norm], calm: [norm] }, lines = () => ({ title: 'Mean path length of two rows', x: followed.x.slice(), axes: { x: 'trees', y: 'cuts' }, lines: [{ label: `row ${odd + 1}`, y: followed.odd.slice(), tone: 'bad' }, { label: `row ${calm + 1}`, y: followed.calm.slice(), tone: 'good' }, { label: 'expected by chance', y: followed.x.map(() => norm), tone: 'quiet', dash: true }] });
  if (yield {
    phase: 'start', step: 0, of, eq: 'expected', put: { n: say(size), 'c(n)': say(norm) }, values: start,
    say: `${count(n, 'row')} and no tree yet. In a tree over ${count(size, 'row')} a row is expected to end after ${count(norm, 'cut')}.`,
    views: { plane: paint.begin(), tree: treeView(first, columns, []), series: lines(), bars: paint.hist(same) },
  }) return pack();
  if (yield {
    phase: 'sample', step: ++step.now, of, eq: 'expected', put: { n: say(size) }, values: start,
    say: size < n ? `The first tree gets ${say(size)} rows by chance out of ${say(n)}. The tree may be ${count(deepest, 'cut')} deep at most.` : `The first tree gets all ${say(n)} rows, there are no more. The tree may be ${count(deepest, 'cut')} deep at most.`,
    views: { plane: { lit: size < n ? paint.lit(taken) : null } },
  }) return pack();

  /* the first tree, cut by cut and then level by level */
  const done = [];
  for (const group of groups) {
    done.push(...group);
    const t = group[0], [l, r] = [first.many[t + 1], first.many[first.right[t]]], j = first.col[t * mix], alone = new Set(done);
    let ends = 0;
    for (const q of done) for (const e of [q + 1, first.right[q]]) if (!alone.has(e) && first.many[e] === 1) ends++;
    if (yield {
      phase: 'cut', step: ++step.now, of, eq: slanted ? 'slant' : 'cut', put: group.length === 1 ? { p: say(first.cut[t]) } : undefined, values: start,
      say: group.length === 1 ? `Cut ${done.length}: ${slanted ? 'a line in a random direction' : `${columns[j].length > 30 ? `${columns[j].slice(0, 29)}…` : columns[j]} at ${say(first.cut[t])}`} divides ${count(first.many[t], 'row')} into ${say(l)} and ${say(r)}.`
        : `${count(group.length, 'cut')} at depth ${first.depth[t] + 1}. Now ${count(ends, 'row is', 'rows are')} alone out of ${say(size)}.`,
      views: { plane: { links: paint.lines(done, new Set(group)), lit: null }, tree: treeView(first, columns, done) },
    }) return pack();
  }

  /* the ways of two rows through this tree */
  const web = paint.lines(cuts, new Set()), tones = {};
  for (const { r, tone, way: nodes } of ways) for (let k = 1; k <= nodes.length; k++) {
    const t = nodes[k - 1], end = k === nodes.length, others = Math.max(0, first.many[t] - 1);
    tones[t] = tone;
    if (yield {
      phase: 'path', step: ++step.now, of, eq: 'path', put: end ? { e: first.depth[t], m: say(first.many[t]), 'h(x)': say(first.add[t]) } : { e: first.depth[t] }, values: start,
      say: k === 1 ? `Row ${r + 1}, ${r === odd ? 'the strangest one in the end' : 'the most usual one in the end'}, begins at the top of the tree.`
        : end ? `Row ${r + 1} ends after ${count(first.depth[t], 'cut')}${first.many[t] > 1 ? ` in a leaf of ${say(first.many[t])} rows. With the ${count(expected(first.many[t]), 'cut')} missing there, its path is ${say(first.add[t])}` : '. It is alone'}.`
          : `After ${count(first.depth[t], 'cut')} row ${r + 1} shares its part with ${count(others, 'other row')}.`,
      views: { plane: { links: web, lines: paint.room(t, tone), marks }, tree: { ...treeView(first, columns, cuts, { also: ways.flatMap((q) => q.way), tones }), path: nodes.slice(0, k) } },
    }) return pack();
  }

  /* all trees */
  const cells = paint.cells(), ground = new Float64Array(3072), shade = () => ground.map((v) => scoreOf(v, trees.length, norm));
  for (let t = 0; t < T; t++) {
    add(forest[t]); addPaths(forest[t], cells, d, 3072, ground);
    followed.x.push(t + 1); followed.odd.push(sum[odd] / (t + 1)); followed.calm.push(sum[calm] / (t + 1));
    step.now++;
    if (!keep(t + 1) && t < T - 1) continue;
    const s = scores();
    if (yield {
      phase: 'average', step: step.now, of, eq: 'score', put: { 'E[h(x)]': say(sum[odd] / (t + 1)), 'c(n)': say(norm), 's(x)': say(s[odd]) }, values: { loss: change, path },
      say: t === 0 ? `One tree alone. Row ${odd + 1} has the path ${say(sum[odd])} and the score ${say(s[odd])}, row ${calm + 1} the path ${say(sum[calm])} and the score ${say(s[calm])}.`
        : `${t + 1} trees. Row ${odd + 1} is cut off after ${count(sum[odd] / (t + 1), 'cut')} on average, row ${calm + 1} after ${say(sum[calm] / (t + 1))}. The scores are ${say(s[odd])} and ${say(s[calm])}.`,
      views: { plane: { points: paint.shade(s), field: paint.field(shade()), links: null, lines: null, marks }, ...(t ? {} : { tree: { path: null } }), series: lines(), bars: paint.hist(s) },
    }) return pack(limitNow().limit);
  }

  /* the limit */
  const { s, limit } = limitNow(), values = { loss: change, path };
  let strays = 0;
  for (const v of s) if (v > limit) strays++;
  const part = `${say((100 * strays) / n)} %`;
  if (yield {
    phase: 'limit', step: ++step.now, of, eq: 'limit', put: { t: say(limit) }, values,
    say: params.auto ? `The limit is 0.5, the score of a row with the expected path. ${count(strays, 'row lies', 'rows lie')} above it, ${part} of all.` : !strays ? `Many rows have the same score of ${say(limit)}, so none of them lies above the limit.` : `The limit is laid so that ${say(100 * params.share)} % of the rows lie above it: at ${say(limit)}. ${strays === 1 ? 'This is' : 'These are'} ${count(strays, 'row')}.`,
    views: { plane: { points: paint.kinds(s, limit), marks: null }, bars: paint.hist(s, limit) },
  }) return pack(limit);
  yield {
    phase: 'done', step: of, of, eq: 'limit', put: { t: say(limit) }, values,
    say: `${count(strays, 'row is', 'rows are')} marked as ${strays === 1 ? 'a stray' : 'strays'}. A new row is one when its score is above ${say(limit)}. The plane shows ${d > 2 ? 'it for rows that are average in the other columns' : 'where that is'}.`,
    views: { plane: { points: paint.kinds(s, limit), field: paint.area(shade(), limit) } },
  };
  return pack(limit);
}

/** With two classes, one of them rare (at most 40 % of the rows), the rare one is taken as the strays: how well the scores sort them, how many are found, how many of the marked rows are right. */
function score(state, { X, y, n, d, classes }) {
  if (!n || !y || classes !== 2) return {};
  const rows = someRows(n, 20000), m = rows.length, P = m < n ? new Float64Array(m * d) : X;
  if (m < n) rows.forEach((r, i) => P.set(X.subarray(r * d, r * d + d), i * d));
  let ones = 0, hits = 0, marked = 0;
  for (const r of rows) ones += y[r] === 1;
  const rare = ones * 2 <= m ? 1 : 0, many = rare ? ones : m - ones;
  if (!many || many > 0.4 * m) return {};
  const s = scoresOf(state, P, m), truth = Float64Array.from(rows, (r) => (y[r] === rare ? 1 : 0));
  for (let i = 0; i < m; i++) if (s[i] > state.limit) { marked++; hits += truth[i]; }
  return { auc: rocAuc(truth, s), caught: hits / many, ...(marked ? { right: hits / marked } : {}) };
}

export default {
  slug: 'isolation-forest',
  task: 'anomaly',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'trees', label: 'Trees', sign: 'T', kind: 'whole', min: 1, max: 300, step: 1, def: 100, say: 'The path lengths are averaged over this many trees.' },
    { id: 'size', label: 'Rows for each tree', sign: 'n', kind: 'whole', min: 2, max: 1024, step: 1, def: 256, log: true, say: 'Every tree gets its own random rows. Fewer of them help when strays lie close together.' },
    { id: 'share', label: 'Share of strays', sign: '\\alpha', kind: 'number', min: 0.005, max: 0.5, step: 0.005, def: 0.05, say: 'So many of the rows are marked as strays. It moves the limit and changes no score.' },
    { id: 'auto', label: 'Limit at 0.5', kind: 'switch', def: false, say: 'The limit is the score of a row with the expected path length. The share above is not used then.' },
    { id: 'mix', label: 'Columns in each cut', kind: 'whole', min: 2, max: 10, step: 1, def: 2, ways: ['slanted'], say: 'How many columns a slanted cut looks at together.' },
  ],
  ways: [
    { id: 'straight', label: 'Straight cuts', say: 'Each cut takes one column by chance and a place on it by chance.' },
    { id: 'slanted', label: 'Slanted cuts', say: 'Each cut takes a random direction across several columns, and a place along it by chance.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const size = Math.min(params.size, n), deep = Math.ceil(Math.log2(Math.max(size, 2))), mix = way === 'slanted' ? Math.min(params.mix, d) : 1, T = params.trees;
    const grow = T * size * (deep * (24 + 8 * mix) + 300), walk = (rows) => T * rows * deep * (6 + 6 * mix);
    return { ops: grow + walk(n) * 1.5 + n * (150 + 10 * d) + (look ? grow + walk(3072 + 1200) + 45 * n * 60 + 2e7 : 0) + 1e6, bytes: T * size * 2 * (32 + 12 * mix) + n * 48 + (way === 'slanted' ? 8 * n * d : 0) + 2e6 + (look ? 2e7 : 0) };
  },
  grads: 'none: nothing is made smaller here. All cuts are drawn by chance, and no number is learned from an error.',
  train,
  predict,
  score,
  scoreNames: {
    caught: { label: 'Strays that were found', better: 'up', form: 'percent' },
    right: { label: 'Marked rows that are strays', better: 'up', form: 'percent' },
  },
  save: ({ trees, mean, scale, slanted, mix, size, limit }) => ({ trees: trees.map(packTree), mean: Array.from(mean), scale: Array.from(scale), slanted, mix, size, limit }),
  load: ({ trees, mean, scale, slanted, mix, size, limit }) => ({ trees: trees.map((t) => openTree(t, mix)), d: mean.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale), slanted, mix, size, norm: expected(size), limit }),
};
