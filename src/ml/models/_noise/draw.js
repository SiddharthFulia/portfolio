// The pictures of diffusion and flow matching: a cloud over the density it should have, the field as arrows with a few walks in it,
// the same cloud seen along one axis, and, for pictures, the pictures themselves.
import { eigSym, gram } from '../../core/linalg.js';
import { fitTo, flowOf, someRows } from '../../core/fit.js';

const W = 56, H = 42, ACROSS = 17, UP = 13, LINE = 72, SOFT = 0.13;       // SOFT: how much both sides of a comparison are smoothed, in parts of the spread
const WALKS = 7, TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

export function painter({ n, d, columns, classes, y, show }, { Z, mean, scale }, picture, count) {
  const rows = someRows(n, count), m = rows.length, known = classes > 0 && y ? Float64Array.from(rows, (r) => y[r]) : null;
  const clean = new Float64Array(m * d);
  rows.forEach((r, i) => clean.set(Z.subarray(r * d, r * d + d), i * d));
  const [i, j] = show[0] === show[1] ? [show[0], show[0] ? 0 : 1] : show;

  /* from a row to a place on the paper: two columns, or for pictures the two directions in which they differ most */
  let P = null;
  if (picture && d <= 400) { const few = someRows(n, 2000), A = new Float64Array(few.length * d); few.forEach((r, q) => A.set(Z.subarray(r * d, r * d + d), q * d)); P = eigSym(gram(A, few.length, d), d).vectors.slice(0, 2 * d); }
  const place = P ? (x, p, r) => { let v = 0; for (let q = 0; q < d; q++) v += P[r * d + q] * x[p + q]; return v; } : (x, p, r) => x[p + (r ? j : i)];
  const unit = P ? [1, 1] : [scale[i], scale[j]], zero = P ? [0, 0] : [mean[i], mean[j]];
  const lift = (u, v, out, p) => { if (P) for (let q = 0; q < d; q++) out[p + q] = u * P[q] + v * P[d + q]; else { out.fill(0, p, p + d); out[p + i] = u; out[p + j] = v; } };
  const few = someRows(m, 500), at = [0, 1].map((r) => Float64Array.from(few, (q) => place(clean, q * d, r)));
  const box = fitTo([{ x: at[0], y: at[1] }, [[-2.9, -2.9], [2.9, 2.9]]], { air: 0.03 });
  const real = { x0: box.x0 * unit[0] + zero[0], x1: box.x1 * unit[0] + zero[0], y0: box.y0 * unit[1] + zero[1], y1: box.y1 * unit[1] + zero[1] };
  const axes = P ? { x: 'first direction of the pictures', y: 'second direction' } : { x: columns[i], y: columns[j] };
  const points = (x, k) => { const a = new Float32Array(k), b = new Float32Array(k); for (let q = 0; q < k; q++) { a[q] = place(x, q * d, 0) * unit[0] + zero[0]; b[q] = place(x, q * d, 1) * unit[1] + zero[1]; } return { x: a, y: b }; };

  /* the density that the noisy rows have at a·z + s·ε, over the paper: a sum of round bells, so it is a product along both axes */
  function density(a, s) {
    const w = Math.sqrt(s * s + SOFT * SOFT), k = few.length, f = -0.5 / (w * w), v = new Float32Array(W * H), ex = new Float64Array(W);
    const ey = new Float64Array(H), dx = (box.x1 - box.x0) / W, dy = (box.y1 - box.y0) / H;
    for (let q = 0; q < k; q++) {
      for (let c = 0; c < W; c++) ex[c] = Math.exp(f * (box.x0 + (c + 0.5) * dx - a * at[0][q]) ** 2);
      for (let r = 0; r < H; r++) ey[r] = Math.exp(f * (box.y0 + (r + 0.5) * dy - a * at[1][q]) ** 2);
      for (let r = 0, o = 0; r < H; r++) { const h = ey[r]; if (h < 1e-5) { o += W; continue; } for (let c = 0; c < W; c++) v[o++] += h * ex[c]; }
    }
    const norm = 1 / (k * 2 * Math.PI * w * w);
    for (let o = 0; o < v.length; o++) v[o] = Math.sqrt(v[o] * norm);                                   // the root: thin places stay visible
    return { w: W, h: H, ...real, v };
  }
  const along = Float64Array.from({ length: LINE }, (_, q) => box.x0 + ((q + 0.5) / LINE) * (box.x1 - box.x0)), across = Float32Array.from(along, (v) => v * unit[0] + zero[0]);
  const profile = (list, a, w) => { const out = new Float32Array(LINE), f = -0.5 / (w * w), norm = 1 / (list.length * Math.sqrt(2 * Math.PI) * w * unit[0]); for (let q = 0; q < LINE; q++) { let sum = 0; for (const v of list) sum += Math.exp(f * (along[q] - a * v) ** 2); out[q] = sum * norm; } return out; };

  return {
    clean, known, count: m, walks: Math.min(WALKS, m),
    plane: (x, k, a, s, { title, c = null, whole = false } = {}) => ({ title, points: { ...points(x, k), c }, field: density(a, s), marks: null, links: null, lines: null, ...(whole ? { axes } : {}) }),
    /** Two curves that must lie on each other: the density after the equation, and the points that walked. */
    series(x, k, a, s, whole = false) {
      const walked = Float64Array.from({ length: k }, (_, q) => place(x, q * d, 0));
      return { ...(whole ? { title: `Density along ${axes.x}`, axes: { x: axes.x, y: 'density' } } : {}), x: across, lines: [{ label: 'rows with this much noise, exact', y: profile(at[0], a, Math.sqrt(s * s + SOFT * SOFT)), tone: 'b' }, { label: 'the points', y: profile(walked, 1, SOFT), tone: 'main', dash: true }] };
    },
    /** push(x, n, out): where the field pushes n rows. Arrows over the paper, the other columns at their mean. */
    flow(push, title, walks = [], now = null) {
      const k = ACROSS * UP, x = new Float64Array(k * d), out = new Float64Array(k * d), fx = [real.x0, real.x1], fy = [real.y0, real.y1];
      let q = 0;
      const grid = flowOf((u, v) => { lift((u - zero[0]) / unit[0], (v - zero[1]) / unit[1], x, q++ * d); return [0, 0]; }, { x: fx, y: fy }, ACROSS, UP);
      push(x, k, out);
      for (let r = 0; r < k; r++) { grid.dx[r] = place(out, r * d, 0) * unit[0]; grid.dy[r] = place(out, r * d, 1) * unit[1]; }
      return { title, x: fx, y: fy, arrows: grid, axes, paths: walks.map((p, r) => ({ points: p.slice(), tone: TONES[r], label: `row ${r + 1}` })), at: now };
    },
    /** The cloud as a strip of small pictures: above on the way into noise, below on the way back. put(x, k, place) fills one, place from 0 to 2. */
    film() {
      const side = 26, half = 12, values = new Uint8Array(2 * half * side * side), v = new Float64Array(side * side), ex = new Float64Array(side), ey = new Float64Array(side), w = 1.5 * SOFT, f = -0.5 / (w * w);
      return {
        put(x, k, spot) {
          const at = Math.min(2 * half - 1, Math.floor(spot * half)) * side * side;
          v.fill(0);
          for (let q = 0; q < k; q++) {
            const u = place(x, q * d, 0), up = place(x, q * d, 1);
            for (let c = 0; c < side; c++) { ex[c] = Math.exp(f * (box.x0 + ((c + 0.5) / side) * (box.x1 - box.x0) - u) ** 2); ey[c] = Math.exp(f * (box.y1 - ((c + 0.5) / side) * (box.y1 - box.y0) - up) ** 2); }
            for (let r = 0, o = 0; r < side; r++) for (let c = 0; c < side; c++) v[o++] += ey[r] * ex[c];
          }
          let top = 1e-9;
          for (const q of v) if (q > top) top = q;
          for (let o = 0; o < v.length; o++) values[at + o] = Math.round(255 * Math.sqrt(v[o] / top));
          return { title: 'Into noise, and back', w: side, h: side, count: 2 * half, cols: half, values: values.slice() };
        },
      };
    },
    spot: (x, q) => [place(x, q * d, 0) * unit[0] + zero[0], place(x, q * d, 1) * unit[1] + zero[1]],
    /** The first rows as pictures, grey from 0 to 255. */
    pictures(x, k, most) {
      const size = d, list = Math.min(k, 40), values = new Uint8Array(list * size);
      for (let o = 0; o < values.length; o++) { const v = (x[o] * scale[o % d] + mean[o % d]) / most; values[o] = Math.max(0, Math.min(255, Math.round(255 * v))); }
      return { w: picture[1], h: picture[0], count: list, cols: 10, values };
    },
  };
}

/** New rows of a trained model without its data: the cloud over two columns, or the pictures. settled(s, x, m) gives them in the units of the columns. */
export function sheet(s, x, m, settled) {
  const { d, columns, show: [i, j], picture, most } = s, X = settled(s, x, m);
  if (picture) return { pictures: { title: 'New rows', w: picture[1], h: picture[0], count: m, cols: 10, values: Uint8Array.from(X, (v) => Math.round((255 * v) / most)) } };
  const other = i === j ? (i ? 0 : 1) : j;
  return { plane: { title: 'New rows', points: { x: Float32Array.from({ length: m }, (_, r) => X[r * d + i]), y: Float32Array.from({ length: m }, (_, r) => X[r * d + other]) }, axes: { x: columns[i], y: columns[other] } } };
}
