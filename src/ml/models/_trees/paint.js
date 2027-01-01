// What is drawn of a tree: the tree itself, the areas it makes in the plane, and the gain of every cut of a column.
import { fitTo, say, someRows } from '../../core/fit.js';
import { spread } from '../../core/data.js';
import { addAnswers } from './grow.js';

export const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], toneOf = (c) => TONES[c % 8];
/** A name that fits into a sentence. */
export const short = (name, most = 26) => { const t = String(name).trim() || 'this column'; return t.length > most ? `${t.slice(0, most - 1).trim()}…` : t; };
/** The place of the greatest of k values, the lowest place when equal. */
export const top = (V, at, k) => { let b = 0; for (let c = 1; c < k; c++) if (V[at + c] > V[at + b]) b = c; return b; };

/** The `tree` view. With more than `most` nodes only the upper levels are shown, a node with something below it then says so. */
export function treeView(tree, { names = null, columns, most = 300 }) {
  const { size, feature, cut, left, right, parent, depth, n, value, width } = tree;
  let deep = Infinity;
  if (size > most) { const level = []; for (let t = 0; t < size; t++) level[depth[t]] = (level[depth[t]] ?? 0) + 1; let sum = 0; deep = 0; while (deep < level.length && sum + level[deep] <= most) sum += level[deep++]; deep = Math.max(1, deep - 1); }
  const nodes = [], all = [0];
  for (let k = 0; k < all.length; k++) {
    const t = all[k], node = { id: t, n: n[t] };
    if (t) node.parent = parent[t];
    if (names) { const b = top(value, t * width, width); node.label = short(names[b]); node.share = Array.from({ length: width }, (_, c) => value[t * width + c]); node.tone = toneOf(b); } else { node.label = say(value[t]); node.value = value[t]; }
    if (feature[t] >= 0) { node.split = `${short(columns[feature[t]])} ≤ ${say(cut[t], 4)}`; if (depth[t] < deep) all.push(left[t], right[t]); }
    nodes.push(node);
  }
  return { nodes };
}

/**
 * The borders between the leaves as lines in the plane of two columns. Cuts of other columns are not seen there: the walk goes to the side on which `base` lies.
 * node: the cut that is marked. wall: true when the plane has the answer upwards (one column only): every cut is an upright line.
 * With more than 20 of them only the marked one is left, because they would hide the points, and the steps show where the others are.
 */
export function borders(tree, [i, j], box, base, { node = -1, wall = false } = {}) {
  const lines = [], rest = [[0, box.x0, box.x1, box.y0, box.y1]];
  while (rest.length && lines.length < 400) {
    const [t, x0, x1, y0, y1] = rest.pop(), f = tree.feature[t], c = tree.cut[t];
    if (f < 0) continue;
    const l = tree.left[t], r = tree.right[t], tone = t === node ? 'main' : 'quiet';
    if (f === i) {
      if (c > x0 && c < x1) lines.push({ points: [[c, y0], [c, y1]], tone });
      if (c > x0) rest.push([l, x0, Math.min(x1, c), y0, y1]);
      if (c < x1) rest.push([r, Math.max(x0, c), x1, y0, y1]);
    } else if (f === j && !wall) {
      if (c > y0 && c < y1) lines.push({ points: [[x0, c], [x1, c]], tone });
      if (c > y0) rest.push([l, x0, x1, y0, Math.min(y1, c)]);
      if (c < y1) rest.push([r, x0, x1, Math.max(y0, c), y1]);
    } else rest.push([base[f] <= c ? l : r, x0, x1, y0, y1]);
  }
  return wall && lines.length > 20 ? lines.filter((l) => l.tone === 'main') : lines;
}

/** The plane of two columns (or one column and the answer) for trees: whole() for the first frame, now(answer, lines) for the others. */
export function planeOf({ X, y, n, d, classes, columns, target, show, w = 112, h = 84 }) {
  const rows = someRows(n, 1200), m = rows.length, { mean } = spread(X, n, d), [i, j] = [show[0], d > 1 ? show[1] : 0], one = d === 1 || i === j, sorts = classes > 0;
  const x = Float64Array.from(rows, (r) => X[r * d + i]), real = Float64Array.from(rows, (r) => y[r]);
  // one column and classes: every class gets a lane of its own, and the points are spread a little inside it
  const up = one ? (sorts ? Float64Array.from(rows, (r, k) => y[r] + (((k * 0.618034) % 1) - 0.5) * 0.5) : real) : Float64Array.from(rows, (r) => X[r * d + j]);
  const box = fitTo({ x, y: up }, { air: 0.05 }), place = new Int32Array(n).fill(-1), all = w * h, grid = new Float64Array(all * d), wall = one && !sorts;
  if (one && sorts) { box.y0 = -0.5; box.y1 = classes - 0.5; }
  rows.forEach((r, k) => { place[r] = k; });
  for (let r = 0, k = 0; r < h; r++) for (let q = 0; q < w; q++, k++) { grid.set(mean, k * d); if (!one) grid[k * d + j] = box.y0 + ((r + 0.5) / h) * (box.y1 - box.y0); grid[k * d + i] = box.x0 + ((q + 0.5) / w) * (box.x1 - box.x0); }
  const axes = { x: String(columns[i]), y: one ? (sorts ? 'class' : String(target)) : String(columns[j]) };
  const line = wall ? Float64Array.from({ length: 400 * d }, (_, k) => (k % d === i ? box.x0 + ((Math.floor(k / d) + 0.5) / 400) * (box.x1 - box.x0) : mean[k % d])) : null;
  return {
    box, base: mean, axes, wall, show: [i, j], grid, cells: all, rows,
    first: { points: sorts ? { x, y: up, c: Uint8Array.from(real) } : wall ? { x, y: up } : { x, y: up, v: real }, axes, ...(wall ? {} : { box: [box.x0, box.x1, box.y0, box.y1] }) },
    /** the field of answers: V holds `classes` shares (or one number) for each cell */
    field(V) {
      const f = { w, h, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1 };
      if (sorts) { f.c = new Uint8Array(all); f.p = new Float32Array(all); for (let k = 0; k < all; k++) { const c = top(V, k * classes, classes); f.c[k] = c; f.p[k] = Math.min(1, V[k * classes + c]); } } else f.v = Float32Array.from(V);
      return f;
    },
    /** what a tree (or a list of trees, the mean of them) answers everywhere */
    answer(trees) { const list = Array.isArray(trees) ? trees : [trees], out = new Float64Array((wall ? 400 : all) * list[0].width); for (const t of list) addAnswers(t, wall ? line : grid, wall ? 400 : all, out, 1 / list.length); return out; },
    /** the steps of a tree over one column as a line */
    stairs(V, label = 'the tree', tone = 'main') { const points = []; for (let k = 0; k < 400; k++) { const q = line[k * d + i]; if (!k || V[k] !== V[k - 1]) { if (k) { const mid = (q + line[(k - 1) * d + i]) / 2; points.push([mid, V[k - 1]], [mid, V[k]]); } else points.push([box.x0, V[k]]); } } points.push([box.x1, V[399]]); return { points, tone, label }; },
    /** which of the shown points belong to these rows */
    lit: (list) => { if (list.length >= n) return null; const out = []; for (const r of list) if (place[r] >= 0) out.push(place[r]); return out.length > 400 ? out.filter((_, k) => k % Math.ceil(out.length / 400) === 0) : out; },
  };
}

/** Every cut of every column of a node: [{ column, x, y, cut, gain, count }] by gain, y is the gain of each cut divided by `weight`. */
export function trials(g, id, weight, most = 240) {
  const all = new Map();
  g.try(id, (column, low, high, gain) => { let e = all.get(column); if (!e) all.set(column, (e = { column, x: [], y: [] })); e.x.push(low / 2 + high / 2); e.y.push(Math.max(0, gain) / weight); });
  const out = [...all.values()];
  for (const e of out) {
    let b = 0;
    for (let k = 1; k < e.y.length; k++) if (e.y[k] > e.y[b] * (1 + 1e-10) + 1e-15) b = k;
    Object.assign(e, { cut: e.x[b], gain: e.y[b], count: e.x.length });
    if (e.x.length > most) { const step = e.x.length / most, pick = new Set([b, e.x.length - 1]); for (let k = 0; k < most; k++) pick.add(Math.floor(k * step)); const list = [...pick].sort((p, q) => p - q); e.x = list.map((k) => e.x[k]); e.y = list.map((k) => e.y[k]); }
  }
  return out.sort((p, q) => q.gain - p.gain || p.column - q.column);
}
/** One column on trial as the `series` view. */
export const gainView = (e, columns, title = 'Gain of each cut') => ({ title, x: e.x, lines: [{ label: `gain when cut at ${short(columns[e.column], 40)}`, y: e.y, tone: 'a' }], at: e.cut, axes: { x: String(columns[e.column]), y: 'gain' } });
/** The best gain of each column, or its share of all gains so far. */
export function columnBars(items, columns, title, best = -1) {
  const list = [...items].sort((p, q) => q.value - p.value || p.column - q.column).slice(0, 14);
  return { title, items: (list.length ? list : [{ column: 0, value: 0 }]).map((e) => ({ label: String(columns[e.column]), value: e.value, tone: e.column === best ? 'main' : 'a' })) };
}
