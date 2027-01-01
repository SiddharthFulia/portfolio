// Spectral clustering: the rows become a graph, the eigenvectors of its Laplacian with the smallest eigenvalues become a map, and k-means looks for
// the groups in that map. Three ways for the three Laplacians: random walk, symmetric, plain.
import { apply, standardise } from '../../core/data.js';
import { columnsOf, fieldOf, fitTo, say, someRows, thin } from '../../core/fit.js';
import { nearestOf, neighboursOf } from '../_nearest/nearest.js';
import { greatest } from './eigen.js';
import { cutOf, joined, partsOf, warm } from './graph.js';
import { groupsOf, inOrder } from './groups.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], SEEN = 11, MOST_PARTS = 40;      // eigenvalues that are always looked for; parts that get an axis of their own
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

/** What the eigenvalues are taken of: x → B·x, where the greatest eigenvalues of B are the smallest of L. */
function operatorOf(graph, plain) {
  const { n, degree } = graph, root = Float64Array.from(degree, (v) => (v > 0 ? 1 / Math.sqrt(v) : 0)), y = new Float64Array(n);
  if (plain) return { times(x, out) { graph.times(x, out); for (let i = 0; i < n; i++) out[i] -= degree[i] * x[i]; }, toL: (t) => Math.max(0, -t), scale: Math.max(1e-300, 2 * degree.reduce((a, b) => Math.max(a, b), 0)), root };
  // a row that is joined with nobody has the eigenvalue 0 of L, so 1 of B
  return { times(x, out) { for (let i = 0; i < n; i++) y[i] = x[i] * root[i]; graph.times(y, out); for (let i = 0; i < n; i++) out[i] = degree[i] > 0 ? out[i] * root[i] : x[i]; }, toL: (t) => Math.max(0, 1 - t), scale: 1, root };
}

/** The eigenvectors that are known without work: one for each separate part of the graph. Columns as rows, n numbers each, length 1. */
function known(graph, { part, count }, plain) {
  const { n, degree } = graph, c = count, mass = new Float64Array(c), v = new Float64Array(n);
  for (let i = 0; i < n; i++) { v[i] = plain || !(degree[i] > 0) ? 1 : Math.sqrt(degree[i]); mass[part[i]] += v[i] * v[i]; }
  for (let i = 0; i < n; i++) v[i] /= Math.sqrt(mass[part[i]]);
  return {
    clean(x) { const s = new Float64Array(c); for (let i = 0; i < n; i++) s[part[i]] += v[i] * x[i]; for (let i = 0; i < n; i++) x[i] -= s[part[i]] * v[i]; },
    vector(p) { const out = new Float64Array(n); for (let i = 0; i < n; i++) if (part[i] === p) out[i] = v[i]; return out; },
  };
}
/** The entry with the greatest size becomes positive, so that the same graph always gives the same picture. */
function turned(v) {
  let m = 0;
  for (let i = 0; i < v.length; i++) if (Math.abs(v[i]) > Math.abs(m) * (1 + 1e-9)) m = v[i];
  return m < 0 ? v.map((e) => -e) : v;
}
/** The number of groups before the eigenvalue that is the most times greater than the one before it, from 2 groups on. */
function byGap(values) {
  let best = 2, most = -1;
  for (let i = 2; i < values.length; i++) { const jump = values[i] > 1e-12 ? 1 - values[i - 1] / values[i] : 0; if (jump > most + 1e-12) { most = jump; best = i; } }
  return Math.min(best, values.length);
}

const predict = ({ Z, labels, n: m, d, mean, scale }, X, n) => { const at = nearestOf(Z, m, d, apply(X, n, d, { mean, scale }), n); return Float64Array.from(at, (r) => labels[r]); };

/* ── the pictures ── */
function painter({ X, n, d, columns, show, S, graph }) {
  const rows = someRows(n, 1200), all = columnsOf(X, n, d, show), flat = d === 1, [u, v] = show, pick = (a) => Float64Array.from(rows, (r) => a[r]);
  const x = pick(all.x), y = flat ? new Float64Array(rows.length) : pick(all.y), box = fitTo({ x, y }), seat = new Map(Array.from(rows, (r, i) => [r, i]));
  const axes = { x: columns[u], y: flat ? 'all on one line' : columns[v] }, big = Math.min(30, n);
  let drawn = null;
  const colour = (a) => { let m = 0; for (const r of rows) m = Math.max(m, Math.abs(a[r])); return Float64Array.from(rows, (r) => (m > 0 ? a[r] / m : 0)); };
  return {
    box, rows, axes,
    points: () => ({ none: 'no group yet', points: { x, y, c: new Int32Array(rows.length).fill(-1) }, axes }),
    groups: (labels) => ({ c: Int32Array.from(rows, (r) => labels[r]), v: null }),
    shade: (a) => ({ c: null, v: colour(a) }),
    area: (state) => fieldOf((G, q) => predict(state, G, q), box, 72, 54, { d, show, base: S.mean, classes: true }),
    /** The pairs that are drawn: the strongest 2,500 whose two rows are both in the picture, the strongest first. rank: smaller is nearer. */
    setPairs(rank) { const out = []; graph.pairs((i, j, w) => { if (w > 1e-3 && seat.has(i) && seat.has(j)) out.push([i, j, rank(i, j, w)]); }); drawn = out.sort((a, b) => a[2] - b[2]).slice(0, 2500); },
    links: (most, from = -Infinity) => drawn.filter((e) => e[2] <= most).map(([i, j, r]) => [all.x[i], flat ? 0 : all.y[i], all.x[j], flat ? 0 : all.y[j], r > from && from > -Infinity ? 'main' : 'quiet']),
    cuts: (labels) => drawn.map(([i, j]) => [all.x[i], flat ? 0 : all.y[i], all.x[j], flat ? 0 : all.y[j], labels[i] === labels[j] ? 'quiet' : 'bad']),
    bars: (values, k) => ({ title: 'The smallest eigenvalues', items: Array.from(values.slice(0, Math.max(SEEN, k + 1)), (e, i) => ({ label: `λ${i + 1}`, value: e, tone: i < k ? 'main' : 'quiet' })) }),
    /** The weights as a table of at most 30 × 30 fields, rows in the given order. */
    table(order, title) {
      const at = new Int32Array(n), sum = new Float64Array(big * big), many = new Float64Array(big);
      order.forEach((r, i) => { at[r] = Math.floor((i * big) / n); many[at[r]]++; });
      graph.pairs((i, j, w) => { sum[at[i] * big + at[j]] += w; sum[at[j] * big + at[i]] += w; });
      for (let a = 0; a < big; a++) for (let b = 0; b < big; b++) sum[a * big + b] /= many[a] * many[b];
      return { title, rows: big, cols: big, values: sum, tone: 'one-sided' };
    },
    map([a, b], [na, nb], labels = null) {
      const px = pick(a), py = pick(b), out = { none: 'no group yet', points: { x: px, y: py }, axes: { x: na, y: nb } };
      if (!labels) { out.points.c = new Int32Array(rows.length).fill(-1); out.marks = null; return out; }
      const k = Math.max(...labels) + 1, s = Array.from({ length: k }, () => [0, 0, 0]);
      for (let i = 0; i < n; i++) { const m = s[labels[i]]; m[0] += a[i]; m[1] += b[i]; m[2]++; }
      out.points.c = Int32Array.from(rows, (r) => labels[r]);
      out.marks = s.flatMap(([p, q, m], g) => (m ? [{ x: p / m, y: q / m, label: `centre ${g + 1}`, tone: TONES[g % 8] }] : []));
      return out;
    },
  };
}

/* ── the training ── */
function* train({ X, n, d, columns, params, way, rng, show, look }) {
  const plain = way === 'plain', S = standardise(X, n, d, params.scale), Z = S.X, wanted = Math.min(params.k, n), K = Math.min(params.neighbours, n - 1), near = params.graph === 'nearest';
  const pack = (labels, more = {}) => ({ Z, labels: Int32Array.from(labels), n, d, mean: S.mean, scale: S.scale, values: [], cut: 0, bound: 0, ...more });
  const one = new Int32Array(n), first = { loss: wanted };
  let step = 0, of = 6, graph = null, lists = null;
  const quiet = (phase, values) => ({ phase, step, of, values });

  /* the graph. Watched, everything is worked out before the first picture: the colours of the pictures need the end */
  const build = near ? neighboursOf(Z, n, d, K) : warm(Z, n, d, params.width);
  if (!look && (yield quiet('start', first))) return pack(one);
  for (let r = build.next(); ; r = build.next()) {
    if (r.done) { lists = near ? r.value : null; graph = near ? joined(lists.near, n, K) : r.value; break; }
    if (!look) { step = 1; if (yield quiet('graph', first)) return pack(one); }
  }
  const { times, toL, scale, root } = operatorOf(graph, plain), { degree } = graph, parts = partsOf(graph), c = parts.count, zero = known(graph, parts, plain);
  const count = Math.min(n, Math.max(wanted + 1, SEEN)), want = Math.max(0, count - c), solver = () => greatest({ n, times, clean: zero.clean, want, free: n - c, rng: rng.fork('directions'), tol: 1e-10 * scale });
  step = 2;
  if (!look && (yield quiet('degree', first))) return pack(one);

  /* the eigenvectors. The ones of the separate parts come first, they are known; then the ones that are looked for */
  const middle = plain ? degree.reduce((a, b) => a + b, 0) / n : 1, zeros = Math.min(c, count);
  const valuesOf = (top) => Float64Array.from([...new Array(zeros).fill(0), ...Array.from(top.values, toL)]).slice(0, count);
  const sumOf = (L, k) => { let s = 0; for (let i = 0; i < k; i++) s += L[i] ?? middle; return s; };
  const vectorOf = (top, i) => (i < c ? zero.vector(i) : (i - c + 1) * n <= top.vectors.length ? turned(top.vectors.subarray((i - c) * n, (i - c + 1) * n)) : new Float64Array(n));
  const level = (v) => (plain ? v : v.map((e, i) => (degree[i] > 0 ? e * root[i] : e)));            // by row divided by the root of the degree
  let found = null, rounds = 0, spent = 0, back = false;
  for (const walk = solver(); ;) {
    const r = walk.next(back);
    if (r.done) { found = r.value; break; }
    rounds++; spent += graph.count * 3 + r.value.size * n * 9;
    if (!look && spent > 1.5e8) { spent = 0; step++; of = step + 4; back = yield quiet('eigen', first); }
  }
  const L = valuesOf(found);
  if (back) return pack(one, { values: Array.from(L) });
  const k = params.gap ? byGap(L) : wanted, bound = sumOf(L, k);

  /* the map: one row of width numbers for each row */
  const width = c > k ? Math.min(c, MOST_PARTS) : k, base = Array.from({ length: Math.max(width, 3) }, (_, i) => vectorOf(found, i)), M = new Float64Array(n * width);
  for (let j = 0; j < width; j++) { const v = way === 'walk' ? level(base[j]) : base[j]; for (let i = 0; i < n; i++) M[i * width + j] = v[i]; }
  if (way === 'symmetric') for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < width; j++) s += M[i * width + j] ** 2; s = Math.sqrt(s); if (s > 0) for (let j = 0; j < width; j++) M[i * width + j] /= s; }
  step++; of = step + 2;
  if (!look && (yield quiet('map', { loss: bound, bound }))) return pack(one, { values: Array.from(L) });

  /* the groups */
  const grouping = groupsOf(M, n, width, k, { starts: params.starts, rng: rng.fork('groups') }), told = [];
  let best = null, work = 0;
  for (;;) {
    const r = grouping.next(back);
    if (r.done) { best = r.value; break; }
    const { go, round, loss, near: who, changed } = r.value;
    if (look) { if (go === 1 && (round <= 12 || round % 8 === 0 || !changed)) told.push({ round, loss, changed, labels: inOrder(who).labels }); continue; }
    work += n * k * (width + 4);
    if (work > 1e8) { work = 0; step++; of = step + 2; back = yield quiet('group', { loss: bound, bound }); }
  }
  const { labels, k: made } = inOrder(best.near), cut = cutOf(graph, labels, made, plain), state = pack(labels, { values: Array.from(L), cut, bound }), end = { loss: cut, bound };
  if (!look) { yield { phase: 'done', step: step + 1, of: step + 1, values: end }; return state; }

  /* ── from here on only pictures ── */
  const paint = painter({ X, n, d, columns, show, S, graph }), half = pack(one, { values: Array.from(L) }), warmth = heatPlan({ graph, plain, L, k });
  paint.setPairs(near ? (i, j) => Math.min(rankIn(lists.near, K, i, j), rankIn(lists.near, K, j, i)) : (i, j, w) => -w);
  const levels = near ? [1, 2, 3, ...Array.from({ length: 6 }, (_, i) => Math.round(3 + ((K - 3) * (i + 1)) / 6))].filter((v, i, a) => v <= K && v > (a[i - 1] ?? 0)) : [-0.9, -0.5, -0.2, -0.05, -0.001];
  const shownMap = Math.min(k, 6), start = levels.length + 1, at = (way === 'symmetric' && k === 2) || c > 1 ? [0, 1] : [1, 2], nextOne = Math.min(c, n - 1);
  const names = at.map((i) => `vector ${i + 1}${i >= width ? ', not used' : ''}`), pair = at.map((i) => (i < width ? Float64Array.from({ length: n }, (_, r) => M[r * width + i]) : way === 'walk' ? level(base[i]) : base[i]));
  of = start + rounds + shownMap + 1 + told.length + 1 + warmth.stops.length + 1 + 1;
  const order = Array.from({ length: n }, (_, i) => i), nothing = new Float64Array(n), places = paint.points().points;
  if (yield {
    phase: 'start', step: 0, of, eq: 'graph', put: near ? { K } : { '\\sigma': say(params.width) }, values: first,
    say: near ? `${n} rows, nothing is joined yet. Every row will be joined with its ${K === 1 ? 'nearest one' : `${K} nearest ones`}.` : `${n} rows, nothing is joined yet. All pairs will be joined, near ones strongly and far ones hardly.`,
    views: {
      plane: paint.points(), 'plane:map': { title: 'The map of the eigenvectors', ...paint.map([nothing, nothing], names) }, bars: { title: 'The smallest eigenvalues', items: [{ label: 'λ1', value: 0, tone: 'main' }] },
      'plane:heat': { title: 'Heat on the graph', points: { x: places.x, y: places.y, v: new Float64Array(paint.rows.length) }, axes: paint.axes },
      series: { title: 'Mean heat of each group', x: timesOf(warmth), lines: [{ label: 'all rows', y: timesOf(warmth).fill(1), tone: 'quiet' }], axes: { x: 'time', y: 'mean heat of a row' } }, matrix: paint.table(order, 'Weights between the rows, in the order of the data'),
    },
  }) return half;
  let before = -Infinity;
  step = 0;
  for (const r of levels) {
    step++;
    const links = paint.links(r, before);
    before = r;
    if (yield {
      phase: 'graph', step, of, eq: 'graph', values: first, put: near ? { K: r } : { 'w_{ij}': say(-r) }, views: { plane: { links } },
      say: near ? `Each row is joined with its ${r === 1 ? 'nearest neighbour' : `${r} nearest neighbours`}. The new pairs are marked.` : `All pairs with a weight of ${say(-r)} or more are drawn. They are at most ${say(params.width * Math.sqrt(-2 * Math.log(-r)))} apart.`,
    }) return half;
  }
  let most = 0, least = 0;
  for (let i = 1; i < n; i++) { if (degree[i] > degree[most]) most = i; if (degree[i] < degree[least]) least = i; }
  step++;
  if (yield {
    phase: 'degree', step, of, eq: 'degree', put: { i: most + 1, d_i: say(degree[most]) }, values: first,
    say: `Row ${most + 1} has the greatest degree, ${say(degree[most])}, and row ${least + 1} the smallest, ${say(degree[least])}. The graph ${c === 1 ? 'hangs together' : `has ${c} separate parts`}.`,
    views: { plane: { points: paint.shade(degree), links: paint.links(Infinity) } },
  }) return half;

  const keep = thin(Math.max(1, rounds), 40);
  let old = Infinity;
  for (const walk = solver(); ;) {
    const r = walk.next(false);
    if (r.done) break;
    const now = r.value.steps, last = now === rounds;
    step++;
    if (!last && !keep(now)) continue;
    const top = r.value.top(Math.max(3, want)), V = valuesOf(top), loss = sumOf(V, c > k ? c + 1 : Math.max(k, 2)), here = Array.from(V.slice(0, Math.min(4, V.length)), (v) => say(v));
    if (!last && Math.abs(old - loss) < 1e-3 * old) continue;
    old = loss;
    if (yield {
      phase: 'eigen', step, of, eq: 'eigen', put: { '\\lambda': say(V[Math.min(nextOne, V.length - 1)] ?? 0) }, values: { loss: sumOf(V, k) },
      say: last ? `After ${now} ${now === 1 ? 'step' : 'steps'} nothing changes any more. The smallest eigenvalues are ${list(here)}.` : c > 1 && now === 1 ? `Each of the ${c} separate parts gives an eigenvalue of 0 at once. Now the next ones are looked for.` : `Step ${now}: the smallest eigenvalues are ${list(here)} so far. The colour shows vector ${nextOne + 1}.`,
      views: { plane: { points: paint.shade(level(vectorOf(top, nextOne))) }, bars: paint.bars(V, k), 'plane:map': paint.map(at.map((i) => level(vectorOf(top, i))), at.map((i) => `vector ${i + 1}`)) },
    }) return half;
  }
  for (let i = 0; i < shownMap; i++) {
    step++;
    if (yield {
      phase: 'map', step, of, eq: 'eigen', put: { '\\lambda': say(L[i] ?? 0) }, values: { loss: bound, bound },
      say: i >= c ? `Vector ${i + 1} has the eigenvalue ${say(L[i] ?? 0)}. Rows that are joined have nearly the same value in it.` : c === 1 ? `Vector 1 has the eigenvalue 0. ${way === 'symmetric' ? 'It only follows the degrees' : 'It is the same for all rows'}, because every row can be reached from every other.` : `Vector ${i + 1} has the eigenvalue 0. Only part ${i + 1} of the graph has values in it.`,
      views: { plane: { points: paint.shade(level(base[i])) }, bars: paint.bars(L, i + 1) },
    }) return half;
  }
  step++;
  const jump = k < L.length ? say(L[k] - L[k - 1]) : null;
  if (yield {
    phase: 'map', step, of, eq: params.gap ? 'gap' : 'map', put: params.gap ? { k } : { k }, values: { loss: bound, bound },
    say: params.gap ? `After ${k} eigenvalues the next one is ${L[k - 1] > 1e-12 ? `${say((L[k] ?? 0) / L[k - 1])} times greater` : 'the first above 0'}. So ${k} groups are looked for.` : `Each row becomes a point with ${width === 1 ? 'one number, its value in the vector' : `${width} numbers, its values in the vectors`}.${jump ? ` The gap to the next eigenvalue is ${jump}.` : ''}`,
    views: { plane: { points: { c: new Int32Array(paint.rows.length).fill(-1), v: null } }, bars: paint.bars(L, k), 'plane:map': paint.map(pair, names) },
  }) return half;
  for (const { round, loss, changed, labels: now } of told) {
    step++;
    const part = cutOf(graph, now, Math.max(...now) + 1, plain);
    if (yield {
      phase: 'group', step, of, eq: 'group', put: { k, J: say(loss) }, values: { loss: part, bound },
      say: `Round ${round} of k-means in the map: ${!changed ? 'no row changes its group any more' : round === 1 ? 'all rows get a first group' : `${changed} ${changed === 1 ? 'row changes' : 'rows change'} the group`}. The groups cut ${say(part)}.`,
      views: { plane: { points: paint.groups(now) }, 'plane:map': paint.map(pair, names, now) },
    }) return pack(now, { values: Array.from(L), cut: part, bound });
  }
  order.sort((a, b) => labels[a] - labels[b] || a - b);
  step++;
  if (yield {
    phase: 'group', step, of, eq: 'cut', put: { k: made, C: say(cut) }, values: end,
    say: `${params.starts > 1 ? `The best of ${params.starts} starts is kept. ` : ''}Its groups cut ${say(cut)}. No ${made === 1 ? 'single group' : `${made} groups`} can cut less than ${say(bound)}, the sum of the first ${k === 1 ? 'eigenvalue' : `${k} eigenvalues`}.`,
    views: { plane: { points: paint.groups(labels), links: paint.cuts(labels) }, 'plane:map': paint.map(pair, names, labels), matrix: paint.table(order, 'Weights between the rows, sorted by group') },
  }) return state;
  for (const frame of heat({ graph, plain, paint, labels, made, warmth, n })) if (yield { ...frame, step: ++step, of, values: end }) return state;
  const size = new Array(made).fill(0);
  for (const g of labels) size[g]++;
  yield {
    phase: 'done', step: ++step, of, values: end, eq: 'cut', put: { k: made, C: say(cut) },
    say: `${made} ${made === 1 ? 'group' : 'groups'} of ${size.length > 6 ? `${size.slice(0, 6).join(', ')} …` : list(size)} rows. A new row goes with the row it is nearest to.`,
    views: { plane: { points: paint.groups(labels), field: paint.area(state), links: paint.cuts(labels) } },
  };
  return state;
}
function rankIn(near, k, i, j) { for (let a = 0; a < k; a++) if (near[i * k + a] === j) return a + 1; return Infinity; }

/* ── heat on the graph ──
   du/dt = −L·u, solved with the classical Runge-Kutta method: one row gets all the heat, the edges carry it on. Only for the picture, the groups do
   not need it. For the random walk and the symmetric way L is 1 − D⁻¹W (the symmetric flow is the same one, with u divided by the root of the degree). */
/** How long it runs: until the groups begin to mix, or until the time for pictures is over. { dt, stops: the steps that are shown } */
function heatPlan({ graph, plain, L, k }) {
  const { n, count, degree } = graph, top = (plain ? degree.reduce((a, b) => Math.max(a, b), 0) : 1) || 1, h = 0.25 / top;
  const room = Math.max(40, Math.min(12000, Math.floor(1.5e8 / (4 * (count * 2 + 8 * n))))), slow = L[k - 1] > 1e-9 ? L[k - 1] : 0, next = L[k] > 1e-9 ? L[k] : 0.1 * top;
  const T = Math.min(room * h, slow ? Math.max(2 / next, 0.5 / slow) : 6 / next), steps = Math.max(14, Math.ceil(T / h));
  return { dt: T / steps, stops: [...new Set(Array.from({ length: 14 }, (_, i) => Math.max(1, Math.round(steps * ((i + 1) / 14) ** 2.2))))] };
}
const timesOf = ({ dt, stops }) => [0, ...stops.map((s) => s * dt)]; // the moments that are shown
function* heat({ graph, plain, paint, labels, made, warmth: { dt, stops }, n }) {
  const { degree, times } = graph, slope = (u, out) => { times(u, out); for (let i = 0; i < n; i++) out[i] = plain ? out[i] - degree[i] * u[i] : degree[i] > 0 ? out[i] / degree[i] - u[i] : 0; };
  const u = new Float64Array(n), z = new Float64Array(n), k1 = new Float64Array(n), k2 = new Float64Array(n), k3 = new Float64Array(n), k4 = new Float64Array(n), size = new Float64Array(made), shown = new Set(stops);
  // the row with the greatest degree is heated, with so much that in the end every row has 1
  let hot = 0, sum = 0;
  const mass = (i) => (plain ? 1 : degree[i]);
  for (let i = 0; i < n; i++) { if (degree[i] > degree[hot]) hot = i; sum += mass(i); }
  u[hot] = sum / (mass(hot) || 1);
  for (let i = 0; i < n; i++) size[labels[i]]++;
  const means = () => { const s = new Float64Array(made); for (let i = 0; i < n; i++) s[labels[i]] += u[i] / size[labels[i]]; return s; };
  const at = timesOf({ dt, stops }), mean = [means()], own = labels[hot], share = labels.reduce((s, g, i) => s + (g === own ? mass(i) : 0), 0), high = 1.5 * (sum / (share || 1)), few = Math.min(made, 8), units = (v) => (v < 0.001 ? 'less than 0.001' : say(v)), unit = (v) => (units(v) === '1' ? 'unit' : 'units');
  const views = (more) => ({
    'plane:heat': { title: `Heat on the graph, full colour from ${say(high)} on`, points: { v: Float64Array.from(paint.rows, (r) => Math.min(high, u[r]) / high) }, ...more },
    series: { title: 'Mean heat of each group', x: at, lines: Array.from({ length: few }, (_, g) => ({ label: `Group ${g + 1}`, y: mean.map((m) => m[g]), tone: TONES[g] })) },
  });
  yield { phase: 'heat', eq: 'heat', put: { t: 0 }, say: `To see why it works: row ${hot + 1} gets all the heat, ${say(u[hot])} ${unit(u[hot])}, and the edges carry it on.`, views: views({ links: paint.links(Infinity) }) };
  for (let s = 1; s <= stops[stops.length - 1]; s++) {
    slope(u, k1); for (let i = 0; i < n; i++) z[i] = u[i] + (dt / 2) * k1[i];
    slope(z, k2); for (let i = 0; i < n; i++) z[i] = u[i] + (dt / 2) * k2[i];
    slope(z, k3); for (let i = 0; i < n; i++) z[i] = u[i] + dt * k3[i];
    slope(z, k4); for (let i = 0; i < n; i++) u[i] += (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    if (!shown.has(s)) continue;
    const m = means();
    let other = -1, low = Infinity, top = 0;
    for (let i = 0; i < n; i++) if (labels[i] === own) { if (u[i] < low) low = u[i]; if (u[i] > top) top = u[i]; }
    const warm = units(low) === units(top) ? `all rows of the heated group have ${units(top)}` : `the rows of the heated group have ${units(low)} to ${units(top)}`;
    for (let g = 0; g < made; g++) if (g !== own && (other < 0 || m[g] > m[other])) other = g;
    mean.push(m);
    yield {
      phase: 'heat', eq: 'heat', put: { t: say(s * dt) }, views: views(),
      say: other < 0 ? `At time ${say(s * dt)} ${units(low) === units(top) ? `all rows have ${units(top)}` : `the rows have ${units(low)} to ${units(top)}`} ${unit(top)} of heat.` : `At time ${say(s * dt)} ${warm} ${unit(top)}. The ${made > 2 ? 'warmest other group' : 'other group'} has ${units(m[other])} on average.`,
    };
  }
}

/* ── the slope of the Rayleigh quotient, for the test: it vanishes at the eigenvectors ── */
function quotient(W, n, u, grad) {
  let up = 0, down = 0;
  const g = new Float64Array(n);
  for (let i = 0; i < n; i++) { down += u[i] * u[i]; for (let j = 0; j < n; j++) { const v = W[i * n + j] * (u[i] - u[j]); g[i] += v; up += 0.5 * v * (u[i] - u[j]); } }
  if (grad) for (let i = 0; i < n; i++) grad[i] = (2 * (g[i] - (up / down) * u[i])) / down;
  return up / down;
}

export default {
  slug: 'spectral-clustering',
  task: 'clustering',
  needs: { y: 'none', rows: [3, 5000], features: [1, 500] },
  params: [
    { id: 'k', label: 'Groups', sign: 'k', kind: 'whole', min: 1, max: 12, step: 1, def: 2, say: 'How many groups are looked for, and how many eigenvectors make the map.' },
    { id: 'gap', label: 'Let the eigenvalues choose', kind: 'switch', def: false, say: 'The number of groups is taken where the next eigenvalue is the most times greater. The number above is not used then.' },
    { id: 'graph', label: 'Which rows are joined', kind: 'choice', def: 'nearest', choices: [['nearest', 'Each with its nearest rows'], ['all', 'All, by distance']], say: 'Nearest rows give a light graph. All pairs need more time and a good width.' },
    { id: 'neighbours', label: 'Neighbours', sign: 'K', kind: 'whole', min: 1, max: 50, step: 1, def: 10, say: 'With how many of its nearest rows each row is joined. Too few tear groups apart, too many join them.' },
    { id: 'width', label: 'Width', sign: 'σ', kind: 'number', min: 0.03, max: 3, step: 0.01, def: 0.3, log: true, say: 'Only when all pairs are joined: at this distance the weight has fallen to 0.61.' },
    { id: 'starts', label: 'Starts of k-means', kind: 'whole', min: 1, max: 20, step: 1, def: 8, say: 'The search for groups in the map is repeated from other starts, and the best result is kept.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it the column with the greatest numbers decides which rows are near.' },
  ],
  ways: [
    { id: 'walk', label: 'Random walk', say: 'Every row counts by its degree. Few steps of a walk on the graph lead out of a group.' },
    { id: 'symmetric', label: 'Symmetric', say: 'The same eigenvalues, and every point of the map is brought to length 1.' },
    { id: 'plain', label: 'Plain', say: 'Degrees minus weights. Groups of few rows with weak edges are split off more easily.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    // measured with all pairs joined: a small width beside the distances between the rows leaves many eigenvalues close to 0, and the search then goes up to its limit of 3,000 rounds
    const near = params.graph === 'nearest', edges = near ? 1.5 * n * Math.min(params.neighbours, n - 1) : n * n, pairs = (n * n) / 2, thin = Math.min(1, d / 8) * (Math.sqrt(d) / params.width) ** 3;
    const steps = near ? Math.min(n, 400) : way === 'plain' ? Math.min(3000, 200 + 30 * thin) : Math.min(1200, 100 + 2 * thin);
    const ops = pairs * (1.3 * d + (near ? 6 : 14)) + steps * (edges * (near ? 2.5 : 1) + Math.min(n, 60) * n * 5) + params.starts * 12 * n * params.k * (params.k + 4) * 1.5 + n * d * 20;
    return { ops: ops * (near ? 1.5 : 0.75) * (look ? 2 : 1) + (look ? 72 * 54 * n * (d + 2) + 2e8 : 0) + 3e5, bytes: (near ? 40 * n * Math.min(params.neighbours, n - 1) : 4 * n * n) + 8 * 90 * n + 24 * n * d + 3e6 + (look ? 3e7 : 0) };
  },
  grads: ({ X, n, d, rng }) => {
    const m = Math.min(n, 12), W = new Float64Array(m * m);
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { let s = 0; for (let c = 0; c < d; c++) s += (X[i * d + c] - X[j * d + c]) ** 2; if (i !== j) W[i * m + j] = Math.exp(-0.5 * s); }
    return [{ name: 'Rayleigh quotient, by the vector', start: Float64Array.from({ length: m }, () => rng.normal()), f: (u, grad) => quotient(W, m, u, grad) }];
  },
  train,
  predict,
  space: ({ mean, scale, d }, X, n) => apply(X, n, d, { mean, scale }),
  score: ({ cut }) => ({ cut }),
  scoreNames: { cut: { label: 'Cut of the groups, by weight', better: 'down', form: 'number' } },
  save: ({ Z, labels, n, d, mean, scale, values, cut, bound }) => ({ rows: Array.from({ length: n }, (_, i) => Array.from(Z.subarray(i * d, i * d + d))), labels: Array.from(labels), mean: Array.from(mean), scale: Array.from(scale), values: Array.from(values), cut, bound }),
  load: ({ rows, labels, mean, scale, values, cut, bound }) => ({ Z: Float64Array.from(rows.flat()), labels: Int32Array.from(labels), n: rows.length, d: mean.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale), values, cut, bound }),
};
