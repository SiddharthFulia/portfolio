// The pictures that t-SNE and UMAP share: the map itself, one watched row and the force on it, neighbours kept, and widths of groups.
import { fitTo, flowOf, say, someRows } from '../../core/fit.js';
import { allSame, judgeMap, keeping, widest } from './numbers.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/** Groups of rows for comparing widths: the classes, else quarters of y, else quarters along the widest direction: { of, names, tones }. */
export function groupsOf({ Z, n, d, y, classes, names, target }) {
  if (y && classes > 1) {
    const size = new Float64Array(classes);
    for (let i = 0; i < n; i++) size[y[i]]++;
    const kept = Array.from(size.keys()).filter((c) => size[c] > 1).sort((a, b) => size[b] - size[a] || a - b).slice(0, 10).sort((a, b) => a - b);
    if (kept.length > 1) { const at = new Map(kept.map((c, g) => [c, g])); return { of: Int32Array.from({ length: n }, (_, i) => at.get(y[i]) ?? -1), names: kept.map((c) => names[c] ?? `class ${c + 1}`), tones: kept.map((c) => TONES[c % 8]) }; }
  }
  const way = y && !(classes > 0) ? y : widest(Z, n, d, 1).places, order = Int32Array.from({ length: n }, (_, i) => i).sort((a, b) => way[a] - way[b] || a - b), of = new Int32Array(n);
  for (let p = 0; p < n; p++) of[order[p]] = Math.min(3, Math.floor((4 * p) / n));
  return { of, names: ['lowest', 'second', 'third', 'highest'].map((w) => `${w} quarter${y ? ` of ${target}` : ''}`), tones: TONES.slice(0, 4) };
}
/** Root of the mean squared distance of the rows of each group from their middle. */
export function widthsOf(Z, n, d, { of, names }) {
  const k = names.length, mid = new Float64Array(k * d), size = new Float64Array(k), out = new Float64Array(k);
  for (let i = 0; i < n; i++) if (of[i] >= 0) { size[of[i]]++; for (let j = 0; j < d; j++) mid[of[i] * d + j] += Z[i * d + j]; }
  for (let g = 0; g < k; g++) for (let j = 0; j < d; j++) mid[g * d + j] /= size[g] || 1;
  for (let i = 0; i < n; i++) if (of[i] >= 0) for (let j = 0; j < d; j++) out[of[i]] += (Z[i * d + j] - mid[of[i] * d + j]) ** 2;
  return out.map((v, g) => Math.sqrt(v / (size[g] || 1)));
}

/** The painter of one run. one: the row that is watched. */
export function mapPainter(input, Z, one, start) {
  const { n, d, y, classes } = input, rows = someRows(n, 1800), m = rows.length, seat = rows.reduce((best, r, i) => (Math.abs(r - one) < Math.abs(rows[best] - one) ? i : best), 0);
  rows[seat] = one;                                      // the watched row is always on the picture
  const groups = groupsOf({ ...input, Z }), real = widthsOf(Z, n, d, groups), path = [], same = allSame(Z, n, d);
  let kept = null, first = null;
  const places = (Y) => { const x = new Float32Array(m), v = new Float32Array(m); for (let i = 0; i < m; i++) { x[i] = Y[2 * rows[i]]; v[i] = Y[2 * rows[i] + 1]; } return { x, y: v }; };
  return {
    groups, real,
    /** The first sentence when all rows are the same, otherwise null. */
    same: same ? `All ${n} rows are the same, so there are no neighbours to find. The map is still drawn, but its places mean nothing.` : null,
    plane(Y, whole = false, links = null) {
      const points = places(Y);
      if (whole && y) { if (classes > 0) points.c = Uint8Array.from(rows, (r) => y[r]); else points.v = Float32Array.from(rows, (r) => y[r]); }
      return { points, ...(whole ? { axes: { x: 'map, across', y: 'map, up' }, lit: [seat] } : {}), ...(links ? { links: links.map(([j, tone]) => [Y[2 * one], Y[2 * one + 1], Y[2 * j], Y[2 * j + 1], tone]) } : {}) };
    },
    /** Arrows of force(x, y) → [dx, dy] over the map, and the way the watched row has gone. */
    flow(Y, force) {
      path.push([Y[2 * one], Y[2 * one + 1]]);
      const few = someRows(n, 1500), x = Float64Array.from(few, (i) => Y[2 * i]), v = Float64Array.from(few, (i) => Y[2 * i + 1]), box = fitTo([{ x, y: v }, path.slice(-1)], { air: 0.08, square: true });
      const across = [box.x0, box.x1], up = [box.y0, box.y1], [w, h] = n > 6000 ? [9, 7] : [15, 11];
      const inside = (p) => [Math.min(box.x1, Math.max(box.x0, p[0])), Math.min(box.y1, Math.max(box.y0, p[1]))];
      return { title: `Where row ${one + 1} is pulled`, x: across, y: up, arrows: force ? flowOf(force, { x: across, y: up }, w, h) : { w, h, dx: new Float32Array(w * h), dy: new Float32Array(w * h) }, axes: { x: 'map, across', y: 'map, up' }, at: inside(path[path.length - 1]), paths: [{ points: path.map(inside), tone: 'main', label: `row ${one + 1}` }] };
    },
    /** The last sentence: how many near rows the map keeps, counted like the score. */
    told(Y) { if (same) return 'All rows are the same, so the places on the map mean nothing.'; const q = Math.min(10, Math.floor((n - 1) / 2)); return `Of the ${q} nearest rows in the table ${say(100 * judgeMap(Z, n, d, Y).near)} % are among the ${q} nearest on the map.`; },
    /** How many near rows are kept: costs some time, so it is asked for only now and then. */
    kept(Y) {
      kept ??= keeping(Z, n, d, { rows: n > 4000 ? 60 : 160, most: 60 });
      first ??= kept.of(start);
      const now = kept.of(Y), x = Array.from({ length: kept.most }, (_, i) => i + 1);
      return { title: 'Near rows that stay near', x, lines: [{ label: 'on this map', y: now, tone: 'main' }, { label: 'at the start', y: first, tone: 'quiet' }, { label: 'by chance', y: kept.chance, tone: 'quiet', dash: true }], axes: { x: 'rows that are looked at', y: 'share that stays' } };
    },
    /** Width of each group in the table and on the map, each as a share of the widest. */
    widths(Y) {
      const now = widthsOf(Y, n, 2, groups), a = Math.max(...real) || 1, b = Math.max(...now) || 1;
      return { title: 'Width of each group, the widest is 1', items: groups.names.flatMap((name, g) => [{ label: `${name}, in the table`, value: real[g] / a, tone: 'quiet' }, { label: `${name}, on the map`, value: now[g] / b, tone: groups.tones[g] }]), limit: 1 };
    },
    widthsNow: (Y) => widthsOf(Y, n, 2, groups),
  };
}
