// Trees of random cuts: growing one, walking down, and the path length that is expected without any strays.

const EULER = 0.5772156649015329;
/** Mean path length in a tree of random cuts over n rows: 2·H(n − 1) − 2(n − 1)/n, with H(m) ≈ ln m + 0.5772, as in the paper and in scikit-learn. */
export const expected = (n) => (n > 2 ? 2 * (Math.log(n - 1) + EULER) - (2 * (n - 1)) / n : n === 2 ? 1 : 0);
/** A number with fewer digits, so that saved trees stay small, as long as it still lies in [low, high). */
const short = (v, low, high) => { const s = Number(v.toPrecision(7)); return s >= low && s < high ? s : v < high ? v : low; };

/**
 * One tree over the given rows of Z. Node 0 is the root, the left child of node t is t + 1, the right one is right[t].
 *   col    the columns of a cut, `mix` for each node, −1: no column. A leaf has −1 at its first place
 *   w      their weights (slanted cuts), null when every cut looks at one column: a row goes left when Σ w·z <= cut
 *   many   rows in each node · depth · add: what a row that ends here gets as its path length
 * given: { feature, threshold } from elsewhere instead of chance, for the tests.
 */
export function growTree(Z, rows, d, { deepest, mix, slanted, rng, given = null }) {
  const order = Int32Array.from(rows), names = Int32Array.from({ length: d }, (_, j) => j), v = new Float64Array(order.length);
  const col = [], w = slanted ? [] : null, cut = [], right = [], depth = [], many = [], stack = [[0, order.length, 0, -1]];
  let low = 0, high = 0;
  const draw = (a) => { const b = a + rng.int(d - a), j = names[b]; names[b] = names[a]; names[a] = j; return j; };
  const look = (from, to, cols, weights) => {
    low = Infinity; high = -Infinity;
    for (let i = from; i < to; i++) {
      const p = order[i] * d;
      let s = 0;
      if (weights) for (let a = 0; a < cols.length; a++) s += weights[a] * Z[p + cols[a]]; else s = Z[p + cols[0]];
      v[i] = s; if (s < low) low = s; if (s > high) high = s;
    }
    return high > low;
  };
  const choose = (from, to, t) => {
    if (given) { const j = given.feature[t]; if (!(j >= 0)) return null; look(from, to, [j]); return { cols: [j], at: given.threshold[t] }; }
    if (slanted) {
      // a direction by chance; when all rows lie at the same place along it (columns without spread) another one
      for (let go = 0; go < 6; go++) {
        const cols = Array.from({ length: mix }, (_, a) => draw(a)), weights = cols.map(() => Number(rng.normal().toPrecision(4)) || 1);
        if (look(from, to, cols, weights)) return { cols, weights, at: short(low + rng.next() * (high - low), low, high) };
      }
    }
    for (let a = 0; a < d; a++) { const j = draw(a); if (look(from, to, [j], slanted ? [1] : null)) return { cols: [j], weights: [1], at: short(low + rng.next() * (high - low), low, high) }; }
    return null;                                          // all rows are equal
  };
  while (stack.length) {
    const [from, to, deep, parent] = stack.pop(), t = many.length;
    if (parent >= 0) right[parent] = t;
    many.push(to - from); depth.push(deep); right.push(0);
    const found = to - from > 1 && deep < deepest ? choose(from, to, t) : null;
    for (let a = 0; a < mix; a++) { col.push(found?.cols[a] ?? -1); w?.push(found?.weights[a] ?? 0); }
    cut.push(found?.at ?? 0);
    if (!found) continue;
    let a = from, b = to - 1;
    while (a <= b) { if (v[a] <= found.at) a++; else { const r = order[a], s = v[a]; order[a] = order[b]; v[a] = v[b]; order[b] = r; v[b] = s; b--; } }
    stack.push([a, to, deep + 1, t], [from, a, deep + 1, -1]);      // the left one is taken next
  }
  return finish({ col: Int32Array.from(col), w: w && Float64Array.from(w), cut: Float64Array.from(cut), right: Int32Array.from(right), depth: Int32Array.from(depth), many: Int32Array.from(many), mix });
}
const finish = (tree) => ({ ...tree, size: tree.many.length, add: Float64Array.from(tree.many, (m, t) => tree.depth[t] + expected(m)) });

/** The leaf of the row that begins at Z[p]. */
export function endOf({ col, w, cut, right, mix }, Z, p) {
  let t = 0;
  if (!w) { for (let c = col[0]; c >= 0; c = col[t]) t = Z[p + c] <= cut[t] ? t + 1 : right[t]; return t; }
  for (let q = 0; col[q] >= 0; q = t * mix) {
    let s = 0;
    for (let a = q; a < q + mix && col[a] >= 0; a++) s += w[a] * Z[p + col[a]];
    t = s <= cut[t] ? t + 1 : right[t];
  }
  return t;
}
/** All nodes on the way of a row, from the root to its leaf. */
export function wayOf(tree, Z, p) {
  const { depth, right } = tree, end = endOf(tree, Z, p), way = [0];
  while (way[way.length - 1] !== end) { const t = way[way.length - 1]; way.push(depth[t] >= 0 && end >= right[t] ? right[t] : t + 1); }
  return way;
}
/** Adds the path lengths of n rows in one tree to sum. */
export function addPaths(tree, Z, d, n, sum, from = 0, to = n) { const { add } = tree; for (let i = from; i < to; i++) sum[i] += add[endOf(tree, Z, i * d)]; }

/** As few numbers as possible: `at` has the column of each cut (all of them for slanted cuts) and −rows for a leaf, in the order in which the nodes were made. */
export function packTree({ col, w, cut, many, mix, size }) {
  const at = [], cuts = [], weights = w ? [] : undefined;
  for (let t = 0; t < size; t++) {
    if (col[t * mix] < 0) { at.push(-many[t]); continue; }
    cuts.push(cut[t]);
    if (!w) { at.push(col[t]); continue; }
    const q = Array.from(col.subarray(t * mix, t * mix + mix)).filter((c) => c >= 0);
    at.push(q); weights.push(Array.from(w.subarray(t * mix, t * mix + q.length)));
  }
  return w ? { at, cut: cuts, w: weights } : { at, cut: cuts };
}
export function openTree({ at, cut, w }, mix) {
  const size = at.length, slanted = w !== undefined, tree = { col: new Int32Array(size * mix).fill(-1), w: slanted ? new Float64Array(size * mix) : null, cut: new Float64Array(size), right: new Int32Array(size), depth: new Int32Array(size), many: new Int32Array(size), mix };
  const open = [];                                        // cuts whose right side is still to come
  let c = 0;
  for (let t = 0; t < size; t++) {
    const leaf = typeof at[t] === 'number' && at[t] < 0;
    if (leaf) {
      tree.many[t] = -at[t];
      if (open.length) { const p = open.pop(); tree.right[p] = t + 1; if (t + 1 < size) tree.depth[t + 1] = tree.depth[p] + 1; }
      continue;
    }
    const cols = slanted ? at[t] : [at[t]];
    cols.forEach((j, a) => { tree.col[t * mix + a] = j; if (slanted) tree.w[t * mix + a] = w[c][a]; });
    tree.cut[t] = cut[c++]; open.push(t); tree.depth[t + 1] = tree.depth[t] + 1;
  }
  for (let t = size - 1; t >= 0; t--) if (tree.col[t * mix] >= 0) tree.many[t] = tree.many[t + 1] + tree.many[tree.right[t]];
  return finish(tree);
}
