// Boosting of second order, the method behind XGBoost, LightGBM and their like: each row brings the slope and the curvature of its loss, a
// leaf answers −G / (H + λ), and a cut is made only where this pays. Ways: every cut, histograms, or always the leaf that gains most.
import { say, thin } from '../../core/fit.js';
import { boost, costOf, load, predict, proba, save } from '../_boost/boost.js';
import { lossOf } from '../_boost/loss.js';

const LAMBDAS = [0, 1, 10, 100], AXIS = { x: 'answer of the leaf', y: 'loss of its rows' };

// the loss of the rows of one leaf when their score k moves by w, and the parabola that second order puts in its place
function leafCurve({ loss, y, F, n, K, k, rows, G, H, lambda, at }) {
  const m = rows.length, part = new Float64Array(K * m), yy = Float64Array.from(rows, (i) => y[i]), none = new Float64Array(K * m);
  for (let c = 0; c < K; c++) for (let r = 0; r < m; r++) part[c * m + r] = none[c * m + r] = F[c * n + rows[r]];
  const start = loss.mean(yy, part, m) * m, far = Math.max(1e-6, Math.abs(at) * 2.2), x = Float64Array.from({ length: 61 }, (_, i) => (at < 0 ? -far : -far / 3) + (i / 60) * (far * 4) / 3);
  const real = x.map((w) => { for (let r = 0; r < m; r++) part[k * m + r] = none[k * m + r] + w; return loss.mean(yy, part, m) * m - start + (lambda * w * w) / 2; });
  return { title: 'One leaf', x, lines: [{ label: 'the parabola', y: x.map((w) => G * w + ((H + lambda) * w * w) / 2), tone: 'main' }, { label: 'the loss itself', y: real, tone: 'quiet', dash: true }], at, axes: AXIS };
}

const scenesFor = ({ lambda, gamma }, bins) => {
  const gainView = (column, list, best) => {
    const keep = list.length > 240 ? thin(list.length - 1, 240) : () => true, some = list.filter((c, i) => keep(i) || c.at === best);
    return { title: 'Gain of every cut', x: Float64Array.from(some, (c) => c.at), lines: [{ label: 'gain', y: Float64Array.from(some, (c) => c.gain / 2 - gamma), tone: 'main' }], at: best, axes: { x: column, y: 'gain' } };
  };
  const binView = (column, sums) => ({ title: `Slopes by bin: ${column}`, items: sums.slice(0, 200).map(([from, , G]) => ({ label: `from ${say(from)}`, value: G, tone: G < 0 ? 'b' : 'a' })) });
  return {
    first: ({ columns }) => ({
      'series:gain': { title: 'Gain of every cut', x: Float64Array.of(0, 1), lines: [{ label: 'gain', y: Float64Array.of(0, 0), tone: 'main' }], axes: { x: columns[0], y: 'gain' } },
      'series:leaf': { title: 'One leaf', x: Float64Array.of(-1, 1), lines: [{ label: 'the parabola', y: Float64Array.of(0, 0), tone: 'main' }], axes: AXIS },
      ...(bins ? { 'bars:bins': { title: 'Slopes by bin', items: [{ label: 'no bins yet', value: 0 }] } } : {}),
    }),
    round({ n, K, columns, names, y, F, g, h, w, loss, table, c, numbers, target, classes }) {
      const at = (i) => c * n + i, name = classes ? names[K === 1 ? 1 : c] : '', later = {};
      let i = 0, G0 = 0, H0 = 0, cuts = null, best = null, sums = null, column = 0, leafSaid = null;
      for (let r = 0; r < n; r++) { if (Math.abs(g[at(r)]) > Math.abs(g[at(i)])) i = r; if (!w || w[r] > 0) { G0 += g[at(r)]; H0 += h[at(r)]; } }
      return {
        later,
        slopes: {
          phase: 'slopes', eq: 'taylor', views: {}, put: { g_i: say(g[at(i)]), h_i: say(h[at(i)]) },
          say: classes ? `Row ${numbers[i] + 1}, a row of ${names[y[i]]}, has the slope ${say(g[at(i)])} and the curvature ${say(h[at(i)])} for ${name}.` : `Row ${numbers[i] + 1} has ${target} ${say(y[i])} and gets ${say(F[i])}. Its slope is ${say(g[i])}, its curvature is 1.`,
        },
        watch(grow) {
          const all = [];
          best = grow.try(0, (j, a, b, gain) => { (all[j] ??= []).push({ at: a / 2 + b / 2, gain }); });
          if (!best) return;
          column = best.feature; cuts = all[column].sort((p, q) => p.at - q.at);
          let top = cuts[0];
          for (const q of cuts) if (q.gain > top.gain) top = q;
          later['series:gain'] = gainView(columns[column], cuts, top.at);
          best = { ...best, cut: top.at };
          if (bins) {
            const count = table.count[column], low = table.low.subarray(column * table.bins), high = table.high.subarray(column * table.bins);
            sums = Array.from({ length: count }, (_, b) => [low[b], high[b], 0, 0]);
            for (let r = 0; r < n; r++) if (!w || w[r] > 0) { const s = sums[table.code[column * n + r]]; s[2] += g[at(r)]; s[3] += h[at(r)]; }
            later['bars:bins'] = binView(columns[column], sums);
          }
        },
        // before the tree is added: the leaf whose step lowers the loss the most
        grown(tree, leaf) {
          const G = new Float64Array(tree.size), H = new Float64Array(tree.size);
          for (let r = 0; r < n; r++) if (!w || w[r] > 0) { G[leaf[r]] += g[at(r)]; H[leaf[r]] += h[at(r)]; }
          let top = 0, most = -1;
          for (let t = 0; t < tree.size; t++) if (tree.feature[t] < 0 && H[t] + lambda > 0 && G[t] ** 2 / (H[t] + lambda) > most) { most = G[t] ** 2 / (H[t] + lambda); top = t; }
          const rows = [];
          for (let r = 0; r < n; r++) if (leaf[r] === top && (!w || w[r] > 0)) rows.push(r);
          const to = H[top] + lambda > 0 ? -G[top] / (H[top] + lambda) : 0;
          leafSaid = { top, G: G[top], H: H[top], to, n: rows.length };
          if (rows.length) later['series:leaf'] = leafCurve({ loss, y, F, n, K, k: c, rows, G: G[top], H: H[top], lambda, at: to });
        },
        frames(tree) {
          const out = [], col = columns[column], L = leafSaid;
          if (bins && sums) out.push({ phase: 'bins', eq: 'histogram', put: { G_b: say(sums[0][2]), H_b: say(sums[0][3]) }, say: `${col} has ${sums.length} bins, which leaves ${sums.length === 2 ? 'one cut' : `${sums.length - 1} cuts`} to try. Slopes and curvatures are added up in each, in the first to ${say(sums[0][2])} and ${say(sums[0][3])}.`, views: { 'bars:bins': later['bars:bins'] } });
          if (tree.size === 1) out.push({ phase: 'cut', tree: true, eq: 'gain', put: { G: say(G0), H: say(H0) }, say: gamma > 0 ? `No cut gains more than its price of ${say(gamma)}, so the tree stays a single leaf.` : 'No cut gains anything, so the tree stays a single leaf.', views: {} });
          else out.push({ phase: 'cut', tree: true, eq: 'gain', put: { G: say(G0), H: say(H0), '\\text{gain}': say(tree.gain[0] / 2 - gamma) }, say: `The best first cut is ${columns[tree.feature[0]]} at ${say(tree.cut[0])}, with a gain of ${say(tree.gain[0] / 2 - gamma)}. The tree ends with ${tree.feature.filter((f) => f < 0).length} leaves.`, views: { 'series:gain': later['series:gain'] ?? null } });
          out.push({ phase: 'leaf', tree: true, eq: 'leaf', put: { G_j: say(L.G), H_j: say(L.H), '\\lambda': lambda, 'w_j^*': say(L.to) }, say: `The leaf that helps most has ${L.n} ${L.n === 1 ? 'row' : 'rows'} with G = ${say(L.G)} and H = ${say(L.H)}. It answers ${say(L.to)}.`, views: { ...(later['series:leaf'] ? { 'series:leaf': later['series:leaf'] } : {}), tree: { lit: [L.top] } } });
          return out;
        },
      };
    },
  };
};

function how({ rate, rounds, depth, leaves, lambda, gamma, child, share, columns, bins, hold, best }, way) {
  const own = LAMBDAS.includes(lambda), list = own ? LAMBDAS : [lambda, ...LAMBDAS.slice(1)];
  const grown = { weight: child, lambda, gain: 2 * gamma + 1e-12 }, options = way === 'leafwise' ? { ...grown, leaves, order: 'best' } : { ...grown, depth };
  return {
    second: true, options, bins: way === 'exact' ? 0 : bins, share, columns, rate, rounds, hold, best, loss: 'squares', scenes: scenesFor({ lambda, gamma }, way !== 'exact'),
    compare: { title: 'Other λ', name: 'λ =', short: 'λ', eq: 'leaf', sign: '\\lambda', values: list.map((l) => ({ label: String(l), own: l === lambda, how: { options: { ...options, lambda: l } } })) },
  };
}

export default {
  slug: 'second-order-boosting',
  task: 'classification',
  needs: { y: 'either', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'rate', label: 'Learning rate', sign: '\\nu', kind: 'number', min: 0.01, max: 1, step: 0.01, def: 0.3, log: true, say: 'The part of each tree that is added, also called shrinkage.' },
    { id: 'rounds', label: 'Rounds', sign: 'M', kind: 'whole', min: 1, max: 500, step: 1, def: 60, say: 'How many times new trees are added.' },
    { id: 'depth', label: 'Depth of each tree', kind: 'whole', min: 1, max: 10, step: 1, def: 3, ways: ['bins', 'exact'], say: 'How many questions one row is asked at most in each tree.' },
    { id: 'leaves', label: 'Leaves of each tree', sign: 'T', kind: 'whole', min: 2, max: 64, step: 1, def: 8, ways: ['leafwise'], say: 'The tree grows where it gains most, until it has this many leaves.' },
    { id: 'lambda', label: 'Pull towards zero', sign: '\\lambda', kind: 'number', min: 0, max: 100, step: 0.1, def: 1, say: 'Makes every leaf more careful, leaves with few rows the most.' },
    { id: 'gamma', label: 'Price of a leaf', sign: '\\gamma', kind: 'number', min: 0, max: 10, step: 0.05, def: 0, say: 'A cut that gains less than this is not made.' },
    { id: 'child', label: 'Least curvature in a leaf', kind: 'number', min: 0.001, max: 20, step: 0.001, def: 1, log: true, say: 'The curvatures of the rows in a leaf must add up to this. For numbers it is the number of rows.' },
    { id: 'bins', label: 'Bins', sign: 'B', kind: 'whole', min: 4, max: 255, step: 1, def: 32, ways: ['bins', 'leafwise'], say: 'Each column is cut into at most this many pieces before the first tree.' },
    { id: 'share', label: 'Rows for each tree', kind: 'number', min: 0.1, max: 1, step: 0.05, def: 1, say: 'Below 1 every round sees another random part of the rows.' },
    { id: 'columns', label: 'Columns for each tree', kind: 'number', min: 0.1, max: 1, step: 0.05, def: 1, say: 'Below 1 every tree may use only another random part of the columns.' },
    { id: 'hold', label: 'Share held out', kind: 'number', min: 0, max: 0.4, step: 0.05, def: 0.2, say: 'These rows are kept away from the trees and only show which round was best.' },
    { id: 'best', label: 'Keep the best rounds only', kind: 'switch', def: true, say: 'Trees after the round with the lowest held-out loss are dropped.' },
  ],
  ways: [
    { id: 'bins', label: 'Histograms', say: 'The rows are added up in bins, and only the borders of bins are tried as cuts.' },
    { id: 'exact', label: 'Every cut', say: 'Each place between two neighbours is tried as a cut.' },
    { id: 'leafwise', label: 'Best leaf first', say: 'Histograms too, but the tree always grows at the leaf that gains most.' },
  ],
  where: ['browser', 'server'],
  cost: (c) => { const { rounds, depth, leaves, bins, hold } = c.params, leaf = c.way === 'leafwise'; return costOf(c, { rounds, depth: leaf ? Math.min(leaves, 12) * 0.7 + 1 : depth, leaves: leaf ? leaves : 2 ** depth, bins: c.way === 'exact' ? 0 : bins, hold: hold > 0, tries: 4, each: 1.5 }); },
  /** The slopes by every score, the curvatures as slopes of the slopes, and the loss of one leaf by its answer. */
  grads({ y, n, classes, params }) {
    const L = lossOf(classes ? 'classes' : 'squares', classes), K = L.outs, at = Float64Array.from({ length: K * n }, (_, i) => Math.sin(3 * i + 1)), g = new Float64Array(K * n), h = new Float64Array(K * n);
    return [
      { name: 'the loss by every score', start: at, f(F, grad) { L.slopes(y, F, n, grad, h); for (let i = 0; i < K * n; i++) grad[i] /= n; return L.mean(y, F, n); } },
      { name: 'the slope of row 1 by its own score', start: Float64Array.of(0.4), f(w, grad) { const F = Float64Array.from(at); F[0] += w[0]; L.slopes(y, F, n, g, h); grad[0] = h[0]; return g[0]; } },
      { name: 'one leaf with its penalty, by its answer', start: Float64Array.of(0.3), f(w, grad) { const F = Float64Array.from(at); let s = params.lambda * w[0]; for (let i = 0; i < n; i++) F[i] += w[0]; L.slopes(y, F, n, g, h); for (let i = 0; i < n; i++) s += g[i]; grad[0] = s; return L.mean(y, F, n) * n + (params.lambda * w[0] * w[0]) / 2; } },
    ];
  },
  * train(input) { return yield* boost(input, how(input.params, input.way)); },
  predict, proba, save, load,
};
