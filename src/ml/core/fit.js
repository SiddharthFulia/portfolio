// From numbers to pictures: ranges, fields, surfaces, and which steps are shown.

/** The box around points { x, y } (or a list of [x, y]) with some air: { x0, x1, y0, y1 }. Several sets: fitTo([a, b]). */
export function fitTo(points, { air = 0.08, square = false } = {}) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const see = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
  const read = (p) => { if (p.x) for (let i = 0; i < p.x.length; i++) see(p.x[i], p.y[i]); else for (const q of p) { if (q.x || Array.isArray(q[0])) read(q); else see(q[0], q[1]); } };
  read(points);
  if (!(x1 >= x0)) return { x0: -1, x1: 1, y0: -1, y1: 1 };
  let w = x1 - x0, h = y1 - y0;
  if (!(w > 1e-9 * Math.max(1, Math.abs(x0)))) { w = Math.max(1, Math.abs(x0)) * 0.1; x0 -= w / 2; x1 += w / 2; w = x1 - x0; }
  if (!(h > 1e-9 * Math.max(1, Math.abs(y0)))) { h = Math.max(1, Math.abs(y0)) * 0.1; y0 -= h / 2; y1 += h / 2; h = y1 - y0; }
  if (square) { const s = Math.max(w, h); x0 -= (s - w) / 2; x1 += (s - w) / 2; y0 -= (s - h) / 2; y1 += (s - h) / 2; w = h = s; }
  return { x0: x0 - w * air, x1: x1 + w * air, y0: y0 - h * air, y1: y1 + h * air };
}

/**
 * At most `most` row numbers, one out of each of as many equal stretches: what a picture shows of many rows. Never the same place in every stretch:
 * where the classes of a table take turns, even distances would give rows of one class only.
 */
export function someRows(n, most = 1200) {
  const k = Math.min(n, most);
  return Int32Array.from({ length: k }, (_, i) => {
    const from = Math.floor((i * n) / k), to = Math.floor(((i + 1) * n) / k);
    return from + Math.floor(((i * 0.6180339887498949) % 1) * (to - from));
  });
}

/** Columns i and j of X as the points of a plane: { x, y }. */
export function columnsOf(X, n, d, [i, j] = [0, 1]) {
  const x = new Float64Array(n), y = new Float64Array(n);
  for (let r = 0; r < n; r++) { x[r] = X[r * d + i]; y[r] = X[r * d + j]; }
  return { x, y };
}

/**
 * What a model answers all over a box: a field for the `plane` view, row 0 at the lowest y, values at the middle of the cells.
 * predict(X, n) → Float64Array, X has d columns: the two in `show` move over the box, all others stay at `base` (a row, for
 * example the means). classes: true gives `c` (class numbers), else `v` (numbers). proba(X, n) → n × k adds `p`, the greatest share.
 */
export function fieldOf(predict, box, w = 64, h = 48, { d = 2, show = [0, 1], base = null, classes = false, proba = null, k = 0 } = {}) {
  const n = w * h, X = new Float64Array(n * d);
  for (let r = 0, i = 0; r < h; r++) {
    for (let q = 0; q < w; q++, i++) {
      if (base) for (let j = 0; j < d; j++) X[i * d + j] = base[j];
      if (d > show[1] && show[1] !== show[0]) X[i * d + show[1]] = box.y0 + ((r + 0.5) / h) * (box.y1 - box.y0);
      X[i * d + show[0]] = box.x0 + ((q + 0.5) / w) * (box.x1 - box.x0);
    }
  }
  const answer = predict(X, n), field = { w, h, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1 };
  if (classes) field.c = Uint8Array.from(answer); else field.v = Float32Array.from(answer);
  if (proba) {
    const P = proba(X, n), size = k || P.length / n, p = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let c = 0; c < size; c++) if (P[i * size + c] > m) m = P[i * size + c]; p[i] = m; }
    field.p = p;
  }
  return field;
}

/** loss(a, b) over a grid whose outer lines are the ends of the ranges: { x, y, w, h, z } for the `surface` view. */
export function surfaceOf(loss, { x, y }, w = 41, h = 41) {
  const z = new Float32Array(w * h);
  for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) z[i] = loss(x[0] + (q / (w - 1)) * (x[1] - x[0]), y[0] + (r / (h - 1)) * (y[1] - y[0]));
  return { x: [...x], y: [...y], w, h, z };
}
/** slope(a, b) → [da, db] over a grid, as the arrows of the `flow` view (middle of the cells, row 0 lowest). */
export function flowOf(slope, { x, y }, w = 15, h = 11) {
  const dx = new Float32Array(w * h), dy = new Float32Array(w * h);
  for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) {
    const [a, b] = slope(x[0] + ((q + 0.5) / w) * (x[1] - x[0]), y[0] + ((r + 0.5) / h) * (y[1] - y[0]));
    dx[i] = a; dy[i] = b;
  }
  return { w, h, dx, dy };
}
/** Solves dz/dt = f(z, t, out) from `start` over time T with the classical Runge-Kutta method: a list of steps + 1 Float64Arrays. */
export function rk4(f, start, T, steps) {
  const n = start.length, h = T / steps, path = [Float64Array.from(start)];
  const k1 = new Float64Array(n), k2 = new Float64Array(n), k3 = new Float64Array(n), k4 = new Float64Array(n), z = new Float64Array(n);
  for (let s = 0; s < steps; s++) {
    const now = path[s], t = s * h, next = new Float64Array(n);
    f(now, t, k1);
    for (let i = 0; i < n; i++) z[i] = now[i] + (h / 2) * k1[i];
    f(z, t + h / 2, k2);
    for (let i = 0; i < n; i++) z[i] = now[i] + (h / 2) * k2[i];
    f(z, t + h / 2, k3);
    for (let i = 0; i < n; i++) z[i] = now[i] + h * k3[i];
    f(z, t + h, k4);
    for (let i = 0; i < n; i++) next[i] = now[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    path.push(next);
  }
  return path;
}

/**
 * Which steps are shown. thin(of, most) → (step) → true or false: the first 12, the last one, and the rest at even distances that grow, so that the
 * quick beginning is seen closely. thin(list, most) gives the shorter list. Never more than `most`.
 */
export function thin(of, most = 160) {
  if (typeof of !== 'number') { const keep = thin(of.length - 1, most); return of.filter((_, i) => keep(i)); }
  if (of < most) return () => true;
  const shown = new Set([0, of]), first = Math.min(12, most >> 2);
  for (let i = 0; i <= first; i++) shown.add(i);
  const left = most - shown.size - 1;
  for (let i = 1; i <= left; i++) shown.add(Math.round(first + (of - first) * (i / (left + 1)) ** 1.5));
  return (step) => shown.has(step);
}

/** The picture after a frame: old views with the changes of the new ones. `points` merges one level deeper, null removes a field. */
export function mergeViews(old = {}, now = {}) {
  const out = { ...old };
  for (const key in now) {
    if (now[key] === null) { delete out[key]; continue; }
    const before = out[key] ?? {}, view = { ...before, ...now[key] };
    if (before.points && now[key].points && !Array.isArray(now[key].points)) view.points = { ...before.points, ...now[key].points };
    for (const f in view) if (view[f] === null && f !== 'pass') delete view[f];
    if (view.points) for (const f in view.points) if (view.points[f] === null) { view.points = { ...view.points }; delete view.points[f]; }
    out[key] = view;
  }
  return out;
}
/**
 * Numbers in a text as a reader wants them: −5 with a real minus, and a comma in the thousands from 1,000 on. Words with a hyphen
 * and dates stay. years: 1700 to 2099 stay too, for texts that tell of them (pages do, runs never). For texts that are written by hand; say() does it by itself. Not for what a machine reads (files, code, fields).
 */
export const readable = (text, { years = false } = {}) => String(text)
  .replace(/(^|[^\w.)\]])-(?=\.?\d)/g, '$1−')
  .replace(/[\d.,]*\d/g, (n, at, all) => {
    if (!/^\d{4,}(\.\d+)?$/.test(n) || (years && /^(1[7-9]|20)\d\d$/.test(n))) return n;
    if (/[a-zA-Z_#]/.test(all[at - 1] ?? '') || /^-\d/.test(all.slice(at + n.length, at + n.length + 2))) return n; // row1164, 2027-01-01
    return n.replace(/^\d+/, (w) => w.replace(/\B(?=(\d{3})+$)/g, ','));
  })
  .replace(/(\d)[ \u00a0\u202f]%(?! ?[\d(])/g, '$1%');        // 56 % → 56%, but 7 % 3 is a remainder
/** A number for a sentence: 3 digits that count, no long tails. −0.0776 · 216,000 · 4.21·10⁻⁹. Only to be read, never to calculate with. */
export function say(v, digits = 3) {
  if (!Number.isFinite(v)) return v > 0 ? 'infinite' : v < 0 ? 'minus infinite' : 'not a number';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e6 || a < 1e-4) { const [m, e] = v.toExponential(digits - 1).split('e'); return `${readable(Number(m))}·10${Array.from(String(Number(e)), (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join('')}`; }
  return readable(a >= 10 ** digits ? Math.round(v) : Number(v.toPrecision(digits)));
}
/**
 * An old and a new number for a sentence, with the verb: `The loss ${sayPair(0.5, 0.25)}.` → “The loss goes from 0.5 to 0.25.”
 * It takes as many digits as are needed to see the difference, up to 5, and never shows a move more than twice the true one. Beyond that: “hardly moves any more, it is 1.73”. Equal: “stays at 1.73”.
 * show(number, digits) writes a number in your own way, for example with a unit. a and b may also be lists of numbers that show can write.
 */
export function sayPair(a, b, { verb = 'goes', show = say, most = 5 } = {}) {
  const round = (v, k) => (Math.abs(v) >= 10 ** k ? Math.round(v) : Number(v.toPrecision(k))), lists = typeof a === 'number' ? [[a, b]] : Array.from(a, (v, i) => [v, b[i]]);          // as say() does
  if (lists.every(([v, w]) => Object.is(v, w) || v === w)) return `stays at ${show(b, 3)}`;
  for (let k = 3; k <= most; k++) {
    const old = show(a, k), now = show(b, k);
    if (old !== now && !lists.some(([v, w]) => Math.abs(round(w, k) - round(v, k)) > 2 * Math.abs(w - v))) return `${verb} from ${old} to ${now}`; // else only a rounding edge lies between them
  }
  return `hardly moves any more, it is ${show(b, 3)}`;
}
