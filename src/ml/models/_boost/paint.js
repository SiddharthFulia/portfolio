// The pictures of a sum of trees. The sum is kept on a grid as well, so that a new tree only has to be added there and not everything asked again.
//   one column and a number   the curve of the sum over the points
//   one column and classes    a strip of colours under the points
//   more columns              the plane of the two shown columns, all others at their mean
import { spread } from '../../core/data.js';
import { columnsOf, fitTo, someRows } from '../../core/fit.js';
import { answersOf } from '../_trees/grow.js';

const W = 64, H = 48, FINE = 301;

export function painter({ X, y, n, d, classes, columns, target, show, outs }) {
  const rows = someRows(n, 1000), flat = d === 1 || show[0] === show[1], curve = flat && !classes, [u, v] = show;
  const all = columnsOf(X, n, d, show), x = Float64Array.from(rows, (r) => all.x[r]), real = Float64Array.from(rows, (r) => y[r]), up = flat ? real : Float64Array.from(rows, (r) => all.y[r]);
  const box = flat && classes ? { ...fitTo({ x, y: real }), y0: -0.5, y1: classes - 0.5 } : fitTo({ x, y: up }, { air: curve ? 0.05 : 0.08 });
  const base = spread(X, n, d).mean, w = curve ? FINE : W, h = flat ? 1 : H, m = w * h, G = new Float64Array(m * d);
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < d; j++) G[i * d + j] = base[j];
    if (!flat) G[i * d + v] = box.y0 + ((Math.floor(i / w) + 0.5) / h) * (box.y1 - box.y0);
    G[i * d + u] = box.x0 + (curve ? (i % w) / (w - 1) : ((i % w) + 0.5) / w) * (box.x1 - box.x0);
  }
  const S = new Float64Array(m * outs), axes = { x: columns[u], y: flat ? target : columns[v] }, edge = { w, h, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1 };
  const pick = (list) => Float64Array.from(rows, (r) => list[r]);
  const line = (values, by = 1) => Array.from({ length: m }, (_, i) => [G[i * d + u], values[i] * by]);
  return {
    rows, curve, flat, axes, box,
    /** the sum on the grid, score after score as in loss.js */
    sum: S,
    begin(start) { for (let k = 0; k < outs; k++) S.fill(start[k], k * m, (k + 1) * m); },
    add(tree, k, factor) { const a = answersOf(tree, G, m), t = tree.width; for (let c = 0; c < t; c++) for (let i = 0; i < m; i++) S[(k + c) * m + i] += factor * a[i * t + c]; },
    points: () => (classes ? { x, y: up, c: real } : curve ? { x, y: real } : { x, y: up, v: real }),
    /** what the sum so far answers */
    sumView(loss, F = S) {
      if (curve) return { lines: [{ points: line(F), tone: 'main', label: 'the sum so far' }] };
      const field = { ...edge };
      if (classes) { field.c = Uint8Array.from(loss.predict(F, m)); const P = loss.proba(F, m), k = P.length / m; field.p = Float32Array.from({ length: m }, (_, i) => { let t = 0; for (let c = 0; c < k; c++) if (P[i * k + c] > t) t = P[i * k + c]; return t; }); } else field.v = Float32Array.from(F.subarray(0, m));
      return { field };
    },
    /** the errors that the new tree learns (values: one for each row), and what this tree answers alone */
    treeView(tree, values, { title, label = 'the new tree', by = 1, height = 'error so far' }) {
      const shown = pick(values), a = tree ? answersOf(tree, G, m) : new Float64Array(m);
      if (curve) return { title, points: { x, y: shown }, axes: { x: columns[u], y: height }, lines: tree ? [{ points: line(a, by), tone: 'd', label }] : null };
      return { title, points: { x, y: up, v: shown }, axes, field: { ...edge, v: Float32Array.from(a, (q) => q * by) } };
    },
    answers: (tree) => answersOf(tree, G, m),
    edge, pick, line, m,
  };
}
