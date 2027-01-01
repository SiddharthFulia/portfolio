// Principal component analysis: the few directions along which the rows differ most. Each row is then told by its place along
// them. Four ways to the same directions: eigenvectors of the covariance, the SVD of the table, power iteration, and Oja's rule.
import { axpy, dot, eigSym, gather, gram, matVec, norm } from '../../core/linalg.js';
import { apply } from '../../core/data.js';
import { say, someRows, thin } from '../../core/fit.js';
import { TONES, centre, circleFlow, momentsOf, onShow, percent, pickRows, project, short, straighten } from '../_directions/directions.js';

/* ── The numbers ── */

/** Mean of |z − Wᵀ·W·z|² over the rows: what is lost when they are rebuilt from k numbers. Also the variance along each direction. */
function lostBy(W, k, d, Z, n) {
  const back = new Float64Array(d), along = new Float64Array(k);
  let lost = 0;
  for (let i = 0, p = 0; i < n; i++, p += d) {
    for (let j = 0; j < d; j++) back[j] = Z[p + j];
    for (let c = 0, q = 0; c < k; c++, q += d) {
      let y = 0;
      for (let j = 0; j < d; j++) y += W[q + j] * Z[p + j];
      along[c] += (y * y) / n;
      for (let j = 0; j < d; j++) back[j] -= y * W[q + j];
    }
    for (let j = 0; j < d; j++) lost += (back[j] * back[j]) / n;
  }
  return { lost, along };
}
/** J(w) = mean of |z − w(w·z)|² for one direction w of any length, and its slope −4Cw + 2|w|²Cw + 2(wᵀCw)w. */
function missed(Z, n, d, w, grad) {
  const size = dot(w, w), Cw = new Float64Array(d);
  let total = 0;
  for (let i = 0, p = 0; i < n; i++, p += d) {
    let y = 0;
    for (let j = 0; j < d; j++) { y += w[j] * Z[p + j]; total += (Z[p + j] * Z[p + j]) / n; }
    for (let j = 0; j < d; j++) Cw[j] += (y * Z[p + j]) / n;
  }
  const along = dot(w, Cw);
  for (let j = 0; j < d; j++) grad[j] = (2 * size - 4) * Cw[j] + 2 * along * w[j];
  return total - 2 * along + size * along;
}

/* ── The pictures ── */
function painter({ X, y, n, d, columns, classes, names, show, data }, { Z, total, mean, scale }, k) {
  const rows = someRows(n, 1000), m = rows.length, [u, v] = show, flat = d === 1, few = Math.min(d, 64), ahead = Math.min(k, 3);
  const x = Float64Array.from(rows, (r) => X[r * d + u]), h = flat ? new Float64Array(m) : Float64Array.from(rows, (r) => X[r * d + v]);
  const P = new Float64Array(m * d), colour = {};
  for (let i = 0; i < m; i++) P.set(Z.subarray(rows[i] * d, rows[i] * d + d), i * d);
  if (y && classes > 0) colour.c = Float64Array.from(rows, (r) => y[r]); else if (y) colour.v = Float64Array.from(rows, (r) => y[r]);
  // the covariance and its true directions: only for the pictures and for comparing, the ways below never look at them
  const C = gram(Z, n, d);
  for (let i = 0; i < C.length; i++) C[i] /= n;
  const E = eigSym(C, d), some = columns.slice(0, few).map(short), cut = (M, size = d) => { const out = new Float64Array(few * few); for (let a = 0; a < few; a++) for (let b = 0; b < few; b++) out[a * few + b] = M[a * size + b]; return out; };
  const [pw, ph] = data?.picture?.length === 2 && data.picture[0] * data.picture[1] === d ? data.picture : [0, 0], shown = Math.min(10, n), top = data?.most ?? 255;
  const sheet = pw ? pickRows(y && classes > 0 ? y : null, n, shown, classes) : null;
  const grey = (row, out, at) => { for (let j = 0; j < d; j++) out[at + j] = Math.min(255, Math.max(0, Math.round((255 * (row[j] * scale[j] + mean[j])) / top))); };
  const place = (w) => [dot(w, E.vectors.subarray(0, d)), d > 1 ? dot(w, E.vectors.subarray(d, 2 * d)) : 0];
  let circle = null;
  return {
    C, E, place, pictures: pw > 0,
    /** What lostBy() gives, out of the covariance: quicker for a picture. */
    lost(W) {
      const along = Float64Array.from({ length: k }, (_, c) => { const w = W.subarray(c * d, c * d + d); return dot(w, matVec(C, w, d, d)); });
      return { lost: shares(along, k, total).loss, along };
    },
    /** The columns as they came, the directions through their middle, and for two columns the ellipse of the covariance. */
    plane(W, along, count, whole = false) {
      const lines = [];
      for (let c = 0; c < Math.min(count, ahead); c++) {
        const r = 2 * Math.sqrt(Math.max(0, along[c])), a = W[c * d + u] * scale[u] * r, b = flat ? 0 : W[c * d + v] * scale[v] * r;
        lines.push({ points: [[mean[u] - a, (flat ? 0 : mean[v]) - b], [mean[u] + a, (flat ? 0 : mean[v]) + b]], tone: TONES[c], label: `direction ${c + 1}` });
      }
      const view = { lines };
      if (whole) Object.assign(view, { title: 'The columns as they came', points: { x, y: h, ...colour }, axes: { x: columns[u], y: flat ? 'all on one line' : columns[v] }, marks: [{ x: mean[u], y: flat ? 0 : mean[v], label: 'middle', tone: 'quiet' }] });
      return view;
    },
    /** For two columns the ellipse that holds the rows up to two deviations. */
    ring() {
      if (d !== 2 || total === 0) return null;
      const a = C[0] * scale[0] ** 2, b = C[1] * scale[0] * scale[1], c = C[3] * scale[1] ** 2, mid = (a + c) / 2, r = Math.hypot((a - c) / 2, b), swap = u > v;
      const angle = 0.5 * Math.atan2(2 * b, swap ? c - a : a - c);
      return [{ x: mean[u], y: mean[v], rx: 2 * Math.sqrt(mid + r), ry: 2 * Math.sqrt(Math.max(0, mid - r)), angle, tone: 'quiet' }];
    },
    /** Lines from each row to what is rebuilt from `count` directions. */
    links(W, count) {
      if (m > 300 || flat) return null;
      const Y = project(W, k, d, P, m);
      return Array.from({ length: m }, (_, i) => {
        let a = 0, b = 0;
        for (let c = 0; c < count; c++) { a += Y[i * k + c] * W[c * d + u]; b += Y[i * k + c] * W[c * d + v]; }
        return [x[i], h[i], a * scale[u] + mean[u], b * scale[v] + mean[v], 'quiet'];
      });
    },
    /** The rows told by their places along the first two directions. */
    map(W, count, whole = false) {
      const a = new Float32Array(m), b = new Float32Array(m);
      for (let i = 0; i < m; i++) {
        if (!W) { a[i] = P[i * d + u]; b[i] = flat ? 0 : P[i * d + v]; continue; }
        for (let j = 0; j < d; j++) { if (count > 0) a[i] += W[j] * P[i * d + j]; if (count > 1) b[i] += W[d + j] * P[i * d + j]; }
      }
      return { title: 'The map of the rows', points: { x: a, y: b, ...(whole ? colour : {}) }, axes: W ? { x: 'direction 1', y: count > 1 ? 'direction 2' : 'not used yet' } : { x: `${columns[u]}, centred`, y: flat ? 'all on one line' : `${columns[v]}, centred` } };
    },
    columnBars: () => ({ title: 'Share of the variance in each column', items: Array.from({ length: Math.min(d, 16) }, (_, j) => ({ label: columns[j], value: total ? C[j * d + j] / total : 0, tone: 'quiet' })) }),
    bars: (along, count) => ({ title: 'Share of the variance along each direction', items: Array.from({ length: Math.min(along.length, 16) }, (_, c) => ({ label: `direction ${c + 1}`, value: total ? along[c] / total : 0, tone: c < count ? TONES[c % 8] : 'quiet' })) }),
    matrix: (M, title) => ({ title: few < d ? `${title}, first ${few} columns` : title, rows: few, cols: few, values: cut(M), rowNames: some, colNames: some, tone: 'two-sided', numbers: few <= 7, lit: null }),
    /** Any small square matrix between directions. */
    square(M, size, title, lit = null) {
      const s = Math.min(size, 64), out = new Float64Array(s * s), label = Array.from({ length: s }, (_, i) => `${i + 1}`);
      for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) out[a * s + b] = M[a * size + b];
      return { title, rows: s, cols: s, values: out, rowNames: label, colNames: label, tone: 'two-sided', numbers: s <= 7, lit: lit && lit[0] < s && lit[1] < s ? [lit] : null };
    },
    weights(W) {
      const r = Math.min(k, 12), values = new Float64Array(r * few);
      if (W) for (let a = 0; a < r; a++) for (let b = 0; b < few; b++) values[a * few + b] = W[a * d + b];
      return { title: 'Weight of each column in each direction', rows: r, cols: few, values, rowNames: Array.from({ length: r }, (_, i) => `direction ${i + 1}`), colNames: some, tone: 'two-sided', numbers: few <= 7 };
    },
    /** Above the real pictures, below them rebuilt from `count` numbers each. */
    sheet(W, count) {
      const out = new Uint8Array(2 * shown * d), row = new Float64Array(d);
      for (let i = 0; i < shown; i++) {
        const z = Z.subarray(sheet[i] * d, sheet[i] * d + d);
        grey(z, out, i * d);
        row.fill(0);
        for (let c = 0; c < count; c++) { const w = W.subarray(c * d, c * d + d); axpy(dot(w, z), w, row); }
        grey(row, out, (shown + i) * d);
      }
      return { title: `Above ${shown} rows, below the same from ${count} ${count === 1 ? 'number' : 'numbers'} each`, w: pw, h: ph, count: 2 * shown, values: out, captions: Array.from({ length: 2 * shown }, (_, i) => (i < shown ? (y && classes > 0 ? names[y[sheet[i]]] : `row ${sheet[i] + 1}`) : `rebuilt from ${count}`)) };
    },
    /** The directions themselves as pictures: middle grey is weight 0. */
    parts(W, count) {
      const s = Math.min(k, 10), out = new Uint8Array((s + 1) * d).fill(128);
      grey(new Float64Array(d), out, 0);
      for (let c = 0; c < Math.min(s, count); c++) { let most = 1e-12; for (let j = 0; j < d; j++) most = Math.max(most, Math.abs(W[c * d + j])); for (let j = 0; j < d; j++) out[(c + 1) * d + j] = Math.round(127.5 + (127 * W[c * d + j]) / most); }
      return { title: 'The mean picture, then the directions', w: pw, h: ph, count: s + 1, values: out, captions: ['mean', ...Array.from({ length: s }, (_, c) => `direction ${c + 1}`)] };
    },
    /** The differential equation of the first direction, and where the run stands in it. */
    flow(w, whole = false) {
      if (whole) circle = circleFlow(E.values, Float64Array.from({ length: d }, (_, j) => dot(w, E.vectors.subarray(j * d, j * d + d))), { title: 'Where the first direction is pulled to', axes: { x: 'part along the true direction 1', y: d > 1 ? 'part along the true direction 2' : 'nothing here' } });
      circle.add(place(w));
      return circle.view(whole);
    },
    angle: (w) => (180 / Math.PI) * Math.acos(Math.min(1, Math.abs(place(w)[0]) / (norm(w) || 1))),
  };
}
/* ── The training ── */
function* train(input) {
  const { X, n, d, columns, params, way, rng, look } = input, k = Math.min(params.k, d), S = centre(X, n, d, params.scale), { Z, total } = S;
  const paint = look ? painter({ ...input, show: onShow(input) }, S, k) : null, road = ROADS[way](input, S, k, paint), views = k + 1, of = road.of + views;
  const pack = (W, variance) => ({ W, variance, total, k, d, mean: S.mean, scale: S.scale });
  const w0 = rng.fork('start'), first = new Float64Array(k * d);
  for (let i = 0; i < first.length; i++) first[i] = w0.normal();
  straighten(first, k, d);
  const values = { loss: total, kept: total ? 0 : 1 };
  let over = yield look
    ? {
      phase: 'centre', step: 0, of, values, eq: 'centre', put: { n },
      say: total ? `The middle of ${n} rows is taken away${input.params.scale ? ` and ${d === 1 ? 'the column' : 'every column'} divided by its spread` : ''}. ${d === 1 ? 'It has' : `All ${d} columns together have`} a variance of ${say(total)}.` : 'All rows are equal, so no direction is better than any other.',
      views: {
        plane: { ...paint.plane(first, [], 0, true), rings: null }, 'plane:map': paint.map(null, 0, true), bars: paint.columnBars(),
        matrix: paint.matrix(new Float64Array(d * d), 'Covariance of the columns'), 'matrix:weights': paint.weights(null), flow: paint.flow(first.subarray(0, d), true),
        ...(paint.pictures ? { pictures: paint.sheet(first, 0), 'pictures:parts': paint.parts(first, 0) } : {}),
      },
    }
    : { phase: 'centre', step: 0, of, values };
  if (over) { const { along } = lostBy(first, k, d, Z, n); return pack(first, along); }
  if (!total) {                                           // equal rows: no direction to look for, and no step that could say something true
    yield look ? { phase: 'rebuild', step: of, of, eq: 'rebuild', put: { k }, values, say: 'Every row already is the middle, so nothing is lost. Any direction would do, the columns themselves are taken.' } : { phase: 'rebuild', step: of, of, values };
    return pack(straighten(new Float64Array(k * d), k, d), new Float64Array(k));
  }

  const found = yield* road.walk(first, of);
  const { W, variance, step } = found, state = pack(W, variance);
  if (!look || found.over) { if (!found.over) yield { phase: 'rebuild', step: of, of, values: shares(variance, k, total) }; return state; }

  // with every direction more of each row comes back
  const keep = thin(k, 40), end = shares(variance, k, total), all = variance.length < d && k < d ? variance : paint.E.values;
  const turned = new Float64Array(d * d);
  for (let c = 0; c < d; c++) turned[c * d + c] = Math.max(0, paint.E.values[c]);
  for (let c = 0; c <= k; c++) {
    if (!keep(c)) continue;
    const now = shares(variance, c, total), more = c ? variance[c - 1] / (total || 1) : 0;
    over = yield {
      phase: 'rebuild', step: Math.min(of, step + 1 + c), of, eq: 'rebuild', put: { k: c, '\\sum_{c > k} \\lambda_c': say(now.loss) }, values: { ...end, left: now.loss },
      say: c === 0 ? `Rebuilt from no number at all, every row is the middle. The mean squared error is ${say(total)}.`
        : c < k ? `Direction ${c} keeps ${percent(more)} of the variance. With ${c} of ${d} numbers the rebuild error is ${say(now.loss)}.`
          : k === d ? `With ${d === 1 ? 'one number' : `all ${d} numbers`} for each row nothing is lost: the rows are only seen from another side.`
          : `${k} ${k === 1 ? 'number' : 'numbers'} for each row instead of ${d} ${d === 1 ? 'keeps' : 'keep'} ${percent(now.kept)} of the variance. The rebuild error is ${say(now.loss)}.`,
      views: {
        plane: { ...paint.plane(W, variance, c), links: paint.links(W, c), rings: paint.ring() }, 'plane:map': paint.map(W, c), bars: paint.bars(all, c),
        ...(c === 0 ? { 'matrix:weights': paint.weights(W), matrix: paint.square(turned, d, 'Covariance between the directions') } : {}),
        ...(paint.pictures ? { pictures: paint.sheet(W, c), 'pictures:parts': paint.parts(W, c) } : {}),
      },
    };
    if (over) break;
  }
  return state;
}
const shares = (variance, k, total) => { let s = 0; for (let c = 0; c < k; c++) s += variance[c]; return { loss: total - s > 1e-13 * total ? total - s : 0, kept: total ? Math.min(1, s / total) : 1 }; };

const piecesOf = ({ n, d, look }) => (look ? Math.min(12, n) : Math.ceil((n * d * d) / 1e8));
/** The covariance, piece after piece: gives { C, step, over }. */
function* covariance({ n, d, columns, look }, { Z, total }, paint, of) {
  const parts = piecesOf({ n, d, look }), size = Math.ceil(n / parts), C = new Float64Array(d * d);
  let over = false, step = 0;
  for (let from = 0; from < n && !over; from += size) {
    const rows = Math.min(size, n - from), seen = from + rows;
    axpy(1, gram(Z.subarray(from * d, seen * d), rows, d), C);
    step++;
    const frame = { phase: 'covariance', step, of, values: { loss: total, kept: total ? 0 : 1 } };
    if (look) {
      const now = Float64Array.from(C, (v) => v / seen);
      let a = 0, b = 0;
      for (let i = 0; i < Math.min(d, 64); i++) for (let j = i + 1; j < Math.min(d, 64); j++) if (a === b || Math.abs(now[i * d + j]) > Math.abs(now[a * d + b])) { a = i; b = j; }
      Object.assign(frame, {
        eq: 'covariance', put: { n: seen, 'C_{jl}': say(now[a * d + b]) }, say: `After ${seen} of ${n} rows: ${a === b ? `the variance of ${columns[a]}` : `the covariance of ${columns[a]} and ${columns[b]}`} is ${say(now[a * d + b])}.`.slice(0, 160),
        views: { matrix: { ...paint.matrix(now, 'Covariance of the columns'), lit: [[a, b], [b, a]] } },
      });
    }
    over = yield frame;
    if (over) for (let i = 0; i < C.length; i++) C[i] /= seen;
  }
  if (!over) for (let i = 0; i < C.length; i++) C[i] /= n;
  return { C, step, over };
}

// runs a search to its end when nobody watches and nobody can stop it
const drain = (walk) => { for (;;) { const { done, value } = walk.next(false); if (done) return value; } };
const inOrder = (W, variance, k, d) => {
  const list = Array.from(variance.keys()).sort((a, b) => variance[b] - variance[a] || a - b).slice(0, k), out = new Float64Array(k * d);
  list.forEach((from, c) => out.set(W.subarray(from * d, from * d + d), c * d));
  return { W: straighten(out, k, d), variance: Float64Array.from(list, (c) => variance[c]) };
};

/* ── The triangle R (RᵀR = ZᵀZ): its rows are turned two by two until all stand at right angles (Jacobi) ── */
function* turnRows(R, { n, d, k, total, look }, paint, of, step = 0) {
  const close = look && d <= 5, sizes = new Float64Array(d);
  const now = () => { for (let i = 0; i < d; i++) { const r = R.subarray(i * d, i * d + d); sizes[i] = dot(r, r) / n; } return inOrder(R, sizes, k, d); };
  const views = (lit) => {
    const { W, variance } = now(), few = Math.min(d, 64), G = new Float64Array(few * few);
    for (let a = 0; a < few; a++) for (let b = a; b < few; b++) { const s = Math.sqrt(sizes[a] * sizes[b]) * n; G[a * few + b] = G[b * few + a] = s > 0 ? Math.max(-1, Math.min(1, dot(R.subarray(a * d, a * d + d), R.subarray(b * d, b * d + d)) / s)) : a === b ? 1 : 0; }
    return { matrix: paint.square(G, few, 'Cosine between the rows of the triangle', lit), plane: { ...paint.plane(W, variance, k), rings: paint.ring() }, 'plane:map': paint.map(W, k), 'matrix:weights': paint.weights(W), bars: paint.bars(Float64Array.from(sizes).sort().reverse(), k), flow: paint.flow(W.subarray(0, d)) };
  };
  let over = false, work = 0, values = shares(now().variance, k, total);
  for (let sweep = 1, most = 1; sweep <= SWEEPS && most > 1e-15 && !over; sweep++) {
    let turns = 0;
    most = 0;
    for (let p = 0; p < d - 1 && !over; p++) for (let r = p + 1; r < d && !over; r++) {
      const a = p * d, b = r * d;
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < d; i++) { const e = R[a + i], f = R[b + i]; x += e * e; y += f * f; z += e * f; }
      work += 8 * d;
      const lean = x > 0 && y > 0 ? Math.abs(z) / (Math.sqrt(x) * Math.sqrt(y)) : 0;
      if (lean > 1e-15 && Math.abs(z) > 1e-30 * total * n) {
        if (lean > most) most = lean;
        const g = (y - x) / (2 * z), t = Math.sign(g || 1) / (Math.abs(g) + Math.sqrt(1 + g * g)), c = 1 / Math.sqrt(1 + t * t), s = c * t;
        for (let i = 0; i < d; i++) { const e = R[a + i], f = R[b + i]; R[a + i] = c * e - s * f; R[b + i] = s * e + c * f; }
        turns++;
        if (close && lean > 1e-4 && Math.min(x, y) > 1e-28 * total * n) {   // a row of nothing but rounding stands at no angle
          values = shares(now().variance, k, total);
          over = yield { phase: 'turn', step: ++step, of, eq: 'turn', put: { '\\cos\\varphi': say(lean) }, values: { ...values, lean }, say: `Rows ${p + 1} and ${r + 1} of the triangle stood at ${say((180 / Math.PI) * Math.acos(Math.min(1, lean)))}°. Mixed by a turn of ${say((180 / Math.PI) * Math.abs(Math.atan(t)))}° they stand at a right angle.`, views: views([p, r]) };
        }
      }
      if (!look && work > 3e7) { work = 0; over = yield { phase: 'turn', step: step + 1, of, values: { ...values, lean: most } }; }
    }
    if (over || (close && most > 1e-4)) continue;
    values = shares(now().variance, k, total); step++;
    over = yield look
      ? { phase: 'turn', step, of, eq: 'turn', put: { '\\cos\\varphi': say(most) }, values: { ...values, lean: most }, say: turns ? `Sweep ${sweep}: ${turns} ${turns === 1 ? 'pair' : 'pairs'} of rows turned. The greatest cosine between two rows was ${say(most)}.` : `Sweep ${sweep}: all rows stand at right angles. They are the directions, and their lengths give the variance.`, views: views(null) }
      : { phase: 'turn', step, of, values: { ...values, lean: most } };
  }
  return { ...now(), step, over };
}
const SWEEPS = 30;

/* ── One direction after the other: times C, back to length 1, again. Then it is taken out of C ── */
function* search(C, first, { d, k, total, steps, look }, paint, of, step = 0) {
  const W = Float64Array.from(first), variance = new Float64Array(k), next = new Float64Array(d), shown = look ? thin(steps, Math.max(5, Math.floor(230 / k))) : null;
  let over = false, work = 0;
  for (let c = 0; c < k && !over; c++) {
    const w = W.subarray(c * d, c * d + d), begin = step;
    straighten(W, c + 1, d);                              // the start of this direction stands at right angles to those found
    for (let go = 1, last = false; go <= steps && !last && !over; go++) {
      matVec(C, w, d, d, next);
      const length = norm(next);
      work += 2 * d * d;
      if (!(length > 1e-14 * total)) break;                // nothing is left in any direction
      let moved = 0;
      for (let j = 0; j < d; j++) { const v = next[j] / length; moved += (v - w[j]) ** 2; w[j] = v; }
      moved = Math.sqrt(moved); variance[c] = length; step = begin + go;
      last = moved < 1e-13 || go === steps;
      if (look ? !(shown(go) || last) : work < 3e7 && !last) continue;
      work = 0;
      const values = { ...shares(variance, c + 1, total), turned: moved };
      over = yield look ? {
        phase: 'step', step, of, eq: 'power', put: { t: go - 1, '\\lVert C w_t \\rVert': say(length) }, values,
        say: moved < 1e-13 ? `Direction ${c + 1} stands still after ${go} ${go === 1 ? 'round' : 'rounds'}. The covariance stretches it by ${say(length)}.` : `Direction ${c + 1}, round ${go}: times C, then back to length 1. It was stretched by ${say(length)} and moved by ${say(moved)}.`,
        views: { plane: { ...paint.plane(W, variance, c + 1), rings: paint.ring() }, 'plane:map': paint.map(W, Math.min(k, 2)), 'matrix:weights': paint.weights(W), ...(c ? {} : { flow: paint.flow(w) }) },
      } : { phase: 'step', step, of, values };
    }
    straighten(W, c + 1, d);
    variance[c] = Math.max(0, dot(w, matVec(C, w, d, d, next)));
    for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) C[a * d + b] -= variance[c] * w[a] * w[b];
    step++;
    if (!look || over) continue;
    const { loss } = shares(variance, c + 1, total);
    over = yield {
      phase: 'deflate', step, of, eq: 'deflate', put: { c: c + 1, lambda_c: say(variance[c]) }, values: { ...shares(variance, c + 1, total), turned: 0 },
      say: `Direction ${c + 1} holds ${percent(total ? variance[c] / total : 0)} of the variance. It is taken out of the covariance, ${say(loss)} is left.`,
      views: { matrix: paint.matrix(C, `Covariance without ${c ? `directions 1 to ${c + 1}` : 'direction 1'}`), bars: paint.bars(variance, c + 1) },
    };
  }
  straighten(W, k, d);
  return { ...inOrder(W, variance, k, d), step, over };
}

/** One row pulls all directions: w_j ← w_j + η·y_j·(z − Σ_{l≤j} y_l·w_l). Gives the squared length of what no direction could tell. */
function pull(W, k, d, Z, p, y, rest, rate) {
  let size = 0, left = 0;
  for (let j = 0; j < d; j++) { rest[j] = Z[p + j]; size += rest[j] * rest[j]; }
  const eta = Math.min(rate, 0.5 / (size || 1));           // a row far out can't throw a direction away
  for (let c = 0, q = 0; c < k; c++, q += d) {
    let s = 0;
    for (let j = 0; j < d; j++) s += W[q + j] * Z[p + j];
    y[c] = s;
    for (let j = 0; j < d; j++) { rest[j] -= s * W[q + j]; W[q + j] += eta * s * rest[j]; }
  }
  for (let j = 0; j < d; j++) left += rest[j] * rest[j];
  return left;
}

const ROADS = {
  /* All eigenvectors of the covariance at once. */
  eigen: (input, S, k, paint) => ({
    of: piecesOf(input) + 1,
    * walk(first, of) {
      const { d, look } = input, { C, step, over } = yield* covariance(input, S, paint, of), E = eigSym(C, d);
      const W = E.vectors.slice(0, k * d), variance = E.values.slice(0, k).map((v) => Math.max(0, v));
      if (!look || over) return { W, variance, step, over };
      const quit = yield {
        phase: 'solve', step: step + 1, of, eq: 'eigen', put: { c: 1, lambda_c: say(variance[0]) }, values: shares(variance, k, S.total),
        say: `The covariance only stretches its eigenvectors. Direction 1 is stretched by ${say(variance[0])}${d > 1 ? `, direction 2 by ${say(Math.max(0, E.values[1]))}` : ''}.`,
        views: { plane: { ...paint.plane(W, variance, k), rings: paint.ring() }, 'plane:map': paint.map(W, k), 'matrix:weights': paint.weights(W), bars: paint.bars(E.values, k), flow: paint.flow(W.subarray(0, d)) },
      };
      return { W, variance, step: step + 1, over: quit };
    },
  }),

  /* The singular vectors of the table: QR to a triangle, then Jacobi's turns. */
  svd: (input, S, k, paint) => {
    const { n, d, look } = input, size = Math.max(64, look ? Math.ceil(n / 8) : Math.min(8192, Math.ceil(4e7 / (d * d)))), parts = Math.ceil(n / size);
    return {
      of: parts + (look && d <= 5 ? SWEEPS * ((d * (d - 1)) / 2 + 1) : SWEEPS),
      * walk(first, of) {
        const q = gather(d), none = new Float64Array(size), R = new Float64Array(d * d), values = { loss: S.total, kept: S.total ? 0 : 1 }, root = Math.sqrt(n);
        let step = 0, over = false;
        const read = () => { const T = q.triangle(); for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) R[a * d + b] = T[a * (d + 1) + b]; };
        for (let from = 0; from < n && !over; from += size) {
          const rows = Math.min(size, n - from);
          q.add(S.Z, none, rows, from);
          const frame = { phase: 'triangle', step: ++step, of, values };
          if (look) { read(); Object.assign(frame, { eq: 'triangle', put: { Z: `${from + rows} × ${d}`, R: `${d} × ${d}` }, say: from ? `Rows ${from + 1} to ${from + rows} are turned into the same triangle. It still has only ${d} ${d === 1 ? 'row' : 'rows'}.` : `The first ${rows} rows are turned into a triangle of ${d} ${d === 1 ? 'row' : 'rows'}. Turning changes no length and no angle between columns.`, views: { matrix: paint.square(R.map((v) => v / root), d, 'The triangle R') } }); }
          over = yield frame;
        }
        read();
        return yield* turnRows(R, { n: q.rows, d, k, total: S.total, look: look && !over }, paint, of, step);
      },
    };
  },

  power: (input, S, k, paint) => ({
    of: piecesOf(input) + k * (input.params.steps + 1),
    * walk(first, of) {
      const { C, step, over } = yield* covariance(input, S, paint, of), set = { d: input.d, k, total: S.total, steps: input.params.steps, look: input.look };
      return over ? { ...drain(search(C, first, { ...set, steps: Math.min(set.steps, 50), look: false }, null, of, step)), over } : yield* search(C, first, set, paint, of, step);
    },
  }),

  /* Row by row, without a covariance: every row pulls the directions a little towards itself (Oja, for several directions Sanger). */
  oja: (input, S, k, paint) => {
    const { n, d, params, look, rng } = input;
    return {
      of: n * params.rounds,
      * walk(first, of) {
        const W = Float64Array.from(first), y = new Float64Array(k), rest = new Float64Array(d), { Z, total } = S;
        const unit = total ? params.rate / total : 0, shown = look ? thin(of, 200) : null, every = Math.max(1, Math.ceil(2e7 / (6 * k * d)));
        let t = 0, over = false, sum = 0, many = 0;
        for (let round = 0; round < params.rounds && !over; round++) {
          const order = rng.order(n);
          for (let i = 0; i < n && !over; i++) {
            const rate = params.fall ? unit / (1 + t / n) : unit;
            sum += pull(W, k, d, Z, order[i] * d, y, rest, rate); many++; t++;
            if (!look) {
              if (t % every === 0 || t === of) { const loss = sum / many; sum = 0; many = 0; over = yield { phase: 'rows', step: t, of, values: { loss, kept: total ? Math.max(0, 1 - loss / total) : 1 } }; }
              continue;
            }
            if (!shown(t)) continue;
            const V = straighten(Float64Array.from(W), k, d, false), now = paint.lost(V), w = W.subarray(0, d);
            over = yield {
              phase: 'rows', step: t, of, eq: 'oja', put: { eta_t: say(Math.min(rate, 0.5 / (norm(Z.subarray(order[i] * d, order[i] * d + d)) ** 2 || 1))), j: 1, y_j: say(y[0]) }, values: { loss: now.lost, kept: total ? Math.max(0, 1 - now.lost / total) : 1, length: norm(w) },
              say: `Row ${order[i] + 1} lies ${say(y[0])} along direction 1 and pulls it. Now ${say(paint.angle(w))}° from the true one, length ${say(norm(w))}.`,
              views: { plane: { ...paint.plane(V, now.along, k), rings: paint.ring(), lit: n <= 1000 ? [order[i]] : null }, 'plane:map': paint.map(W, Math.min(2, k)), 'matrix:weights': paint.weights(W), bars: paint.bars(now.along, k), flow: paint.flow(w) },
            };
          }
        }
        straighten(W, k, d);
        return { ...inOrder(W, lostBy(W, k, d, Z, n).along, k, d), step: t, over };
      },
    };
  },
};

/* ── Rows that come in pieces: the sums of the covariance or the triangle are all that is kept, so the answer is that of all rows at once ── */
const stream = {
  passes: ({ params, way }) => (way === 'oja' ? [1, 100, params.rounds] : [1, 1]),
  exact: ({ way }) => way !== 'oja',
  begin({ d, params, way, rng, stats, rows }) {
    const k = Math.min(params.k, d), mean = Float64Array.from(stats.mean), scale = params.scale ? Float64Array.from(stats.scale) : new Float64Array(d).fill(1), first = new Float64Array(k * d);
    for (let i = 0; i < first.length; i++) first[i] = rng.normal();
    const state = { way, d, k, params, mean, scale, first: straighten(first, k, d), rows, n: 0 };
    if (way === 'svd') state.q = gather(d + 1);
    else if (way === 'oja') {
      let total = 0;
      for (let j = 0; j < d; j++) total += params.scale ? (stats.min[j] < stats.max[j] ? 1 : 0) : stats.scale[j] ** 2;
      Object.assign(state, { W: Float64Array.from(state.first), total, along: new Float64Array(k), size: 0, many: 0 });
    } else state.sums = momentsOf(d, { mean, scale });
    return state;
  },
  first: ({ rows, d, k }, { look }) => ({ phase: 'centre', values: { rows: 0 }, ...(look ? { eq: 'centre', say: `The middle of each of the ${d} columns is known from a first look at the rows. Now ${k} ${k === 1 ? 'direction is' : 'directions are'} looked for in ${rows} rows.` } : {}) }),
  piece(state, { X, n }, { pass, passes, look, last }) {
    const { way, d, k, params } = state, out = { phase: way === 'oja' ? 'rows' : way === 'svd' ? 'triangle' : 'covariance' };
    if (way === 'svd') {
      const A = new Float64Array(n * (d + 1));             // a column of ones first: what stands below its row in the triangle is centred
      for (let i = 0; i < n; i++) { A[i * (d + 1)] = 1; for (let j = 0; j < d; j++) A[i * (d + 1) + j + 1] = (X[i * d + j] - state.mean[j]) / state.scale[j]; }
      state.q.add(A, new Float64Array(n), n);
    } else if (way === 'oja') {
      const Z = apply(X.subarray(0, n * d), n, d, state), y = new Float64Array(k), rest = new Float64Array(d), unit = state.total ? params.rate / state.total : 0;
      let sum = 0;
      if (pass === passes - 1 && !state.ending) { state.ending = true; state.along.fill(0); state.size = 0; state.many = 0; }
      for (let i = 0; i < n; i++) {
        sum += pull(state.W, k, d, Z, i * d, y, rest, params.fall ? unit / (1 + (state.n + i) / Math.max(1, state.rows)) : unit);
        for (let c = 0; c < k; c++) state.along[c] += y[c] * y[c];
      }
      state.size += dot(Z, Z); state.many += n;
      if (n) out.values = { loss: sum / n, kept: state.total ? Math.max(0, 1 - sum / n / state.total) : 1 };
    } else state.sums.add(X, n);
    state.n += n;
    const quick = d <= 64 && (look || last);
    if (way === 'oja' || !quick) { if (way !== 'oja') out.values = { rows: state.n }; if (!look) return out; }
    const now = way === 'oja' ? { W: straighten(Float64Array.from(state.W), k, d), variance: state.along.map((v) => v / (state.many || 1)), total: state.size / (state.many || 1) } : quick ? solved(state, 'eigen') : null;
    if (now) out.values = { ...shares(now.variance, k, now.total), rows: state.n };
    if (!look) return out;
    out.eq = { oja: 'oja', svd: 'triangle' }[way] ?? 'covariance';
    out.put = way === 'svd' ? { Z: `${state.n} × ${d}`, R: `${d} × ${d}` } : way === 'oja' ? { eta_t: say((state.total ? params.rate / state.total : 0) / (params.fall ? 1 + state.n / Math.max(1, state.rows) : 1)) } : { n: state.n };
    out.say = now ? `After ${state.n} rows direction 1 holds ${percent(now.total ? now.variance[0] / now.total : 0)} of the variance, all ${k} together ${percent(out.values.kept)}.` : `${state.n} rows are added up. The sums keep their size, however many rows follow.`;
    if (now) {
      const m = Math.min(n, 600), Y = project(now.W, k, d, apply(X.subarray(0, m * d), m, d, state), m), x = new Float32Array(m), y = new Float32Array(m);
      for (let i = 0; i < m; i++) { x[i] = Y[i * k]; if (k > 1) y[i] = Y[i * k + 1]; }
      out.views = {
        bars: { title: 'Share of the variance along each direction', items: Array.from({ length: Math.min(k, 16) }, (_, c) => ({ label: `direction ${c + 1}`, value: now.total ? now.variance[c] / now.total : 0, tone: TONES[c % 8] })) },
        'plane:map': { title: `The map of ${m} rows of this piece`, points: { x, y }, axes: { x: 'direction 1', y: k > 1 ? 'direction 2' : 'all on one line' } },
      };
    }
    return out;
  },
  end: (state) => (state.way === 'oja'
    ? { ...inOrder(straighten(state.W, state.k, state.d), state.along.map((v) => v / (state.many || 1)), state.k, state.d), total: state.size / (state.many || 1), k: state.k, d: state.d, mean: state.mean, scale: state.scale }
    : solved(state, state.way)),
  keep: ({ sums, q, ...rest }) => ({ ...rest, ...(sums ? { sums: sums.keep() } : {}), ...(q ? { q: { triangle: q.triangle(), rows: q.rows } } : {}) }),
  back: (kept) => ({ ...kept, ...(kept.sums ? { sums: momentsOf(kept.d, kept, kept.sums) } : {}), ...(kept.q ? { q: gather(kept.d + 1, kept.q) } : {}) }),
};
/** From what was added up to the directions. */
function solved({ sums, q, d, k, params, mean, scale, first }, way) {
  if (q) {
    const c = d + 2, T = q.triangle(), n = q.rows, R = new Float64Array(d * d), S = { mean: new Float64Array(d), scale: new Float64Array(d).fill(1) };
    for (let j = 0; j < d; j++) S.mean[j] = mean[j] + (scale[j] * T[j + 1]) / (T[0] || 1);
    let total = 0;
    for (let j = 0; j < d; j++) {
      let s = 0;
      for (let i = 0; i <= j; i++) { R[i * d + j] = T[(i + 1) * c + j + 1]; s += R[i * d + j] ** 2; }
      s = scale[j] * Math.sqrt(s / n);
      if (params.scale && s > 1e-12 * Math.max(1, Math.abs(S.mean[j]))) S.scale[j] = s;
      for (let i = 0; i <= j; i++) { R[i * d + j] *= scale[j] / S.scale[j]; total += R[i * d + j] ** 2 / n; }
    }
    const { W, variance } = way === 'eigen' ? fromTable(gram(R, d, d).map((v) => v / n), k, d) : drain(turnRows(R, { n, d, k, total, look: false }, null, 1));
    return { W, variance, total, k, d, ...S };
  }
  const { C, total, mean: m, scale: s } = sums.table(params.scale);
  const { W, variance } = way === 'power' ? drain(search(C, first, { d, k, total, steps: params.steps, look: false }, null, 1)) : fromTable(C, k, d);
  return { W, variance, total, k, d, mean: m, scale: s };
}
const fromTable = (C, k, d) => { const E = eigSym(C, d); return { W: E.vectors.slice(0, k * d), variance: E.values.slice(0, k).map((v) => Math.max(0, v)) }; };

const coordinates = ({ W, k, d, mean, scale }, X, n) => project(W, k, d, apply(X, n, d, { mean, scale }), n);

export default {
  slug: 'pca',
  task: 'reduction',
  needs: { y: 'none', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'k', label: 'Directions kept', sign: 'k', kind: 'whole', min: 1, max: 64, step: 1, def: 2, say: 'How many numbers each row is told by. Never more than there are columns.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it the column with the greatest numbers decides the first direction.' },
    { id: 'steps', label: 'Most rounds for a direction', sign: 'T', kind: 'whole', min: 1, max: 2000, step: 1, def: 300, ways: ['power'], say: 'The search for a direction ends here even if it still moves.' },
    { id: 'rounds', label: 'Rounds over all rows', sign: 'T', kind: 'whole', min: 1, max: 100, step: 1, def: 20, ways: ['oja'], say: 'How many times every row pulls once.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 2, step: 0.001, def: 0.1, log: true, ways: ['oja'], say: 'How hard one row pulls, measured against the variance of all columns.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, ways: ['oja'], say: 'Each round pulls a little less, so the directions come to rest.' },
  ],
  ways: [
    { id: 'eigen', label: 'Eigenvectors of the covariance', say: 'All directions at once from a small matrix.' },
    { id: 'svd', label: 'SVD of the table', say: 'Turns the rows until all directions stand at right angles.' },
    { id: 'power', label: 'Power iteration', say: 'Multiplies one direction again and again, then takes it out.' },
    { id: 'oja', label: "Oja's rule, row by row", say: 'Every row pulls the directions a little. No matrix is ever made.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const k = Math.min(params.k, d), base = 30 * n * d, sum = 1.5 * n * d * d, solve = 30 * d * d * d, held = 8 * n * d + 40 * d * d + 2e6;
    const work = { eigen: sum + solve, svd: 6 * n * d * d + 30 * d * d * d * 8, power: sum + k * params.steps * 2.5 * d * d, oja: params.rounds * n * (9 * k * d + 6 * d + 20) }[way];
    const pictures = look ? sum + solve + 300 * 1000 * d * (k + 4) + (way === 'oja' ? 200 * n * d * 5 * k : 0) + 3e7 : 0;
    return { ops: base + work + 6 * n * d * k + pictures + 1e5, bytes: held + 8 * 6 * d * d + 16 * k * d + (way === 'oja' ? 8 * n : 0) + (look ? 1.5e7 + 8000 * d + 60 * d * d : 0) };
  },
  grads: ({ X, n, d, rng }) => [{ name: 'rebuild error, by one direction of any length', start: Float64Array.from({ length: d }, () => rng.normal() / Math.sqrt(d)), f: (w, grad) => missed(centre(X, n, d, true).Z, n, d, w, grad) }],
  train,
  stream,
  predict: (state, X, n) => coordinates({ ...state, W: state.W.subarray(0, state.d), k: 1 }, X, n),
  space: coordinates,
  score(state, { X, n }) {
    if (!n) return {};
    const { W, k, d, mean, scale } = state, Z = apply(X, n, d, { mean, scale }), { lost } = lostBy(W, k, d, Z, n), all = dot(Z, Z) / n;
    return { kept: all > 0 ? 1 - lost / all : 1, rebuild: lost };
  },
  save: ({ W, variance, total, k, d, mean, scale }) => ({ components: Array.from({ length: k }, (_, c) => Array.from(W.subarray(c * d, c * d + d))), variance: Array.from(variance), total, mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ components, variance, total, mean, scale }) => ({ W: Float64Array.from(components.flat()), variance: Float64Array.from(variance), total, k: components.length, d: mean.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
