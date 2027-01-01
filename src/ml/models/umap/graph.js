// The first half of UMAP: how strongly near rows hold together (the fuzzy graph), and a first map from the spectrum of that graph.
import { eigSym } from '../../core/linalg.js';

/**
 * ρ and σ of one row: ρ is the distance of the nearest row that is not at the very same place, σ makes Σ exp(−max(0, d − ρ)/σ) = log₂ k.
 * dist: m = k − 1 distances, the nearest first. Fills w with the strengths. tell(σ, sum) hears of every try. Newton's method on 1/σ from 0
 * upwards: the sum is convex in 1/σ, so it comes nearer with every step and never goes too far.
 */
export function closeness(dist, o, m, k, w, tell = null) {
  const goal = Math.log2(k);
  let rho = 0, mean = 0, s = 0, sum = 0;
  for (let j = 0; j < m; j++) { if (rho === 0 && dist[o + j] > 0) rho = dist[o + j]; mean += dist[o + j] / m; }
  const most = mean > 0 ? 1000 / mean : 1;               // σ stays above a thousandth of the mean distance
  for (let round = 0; round < 100; round++) {
    let slope = 0;
    sum = 0;
    for (let j = 0; j < m; j++) { const e = Math.max(0, dist[o + j] - rho), v = Math.exp(-s * e); w[j] = v; sum += v; slope += e * v; }
    if (round) tell?.(1 / s, sum);
    if (Math.abs(sum - goal) < 1e-12 || !(slope > 1e-300) || sum < goal) break;
    if (s >= most) break;
    s = Math.min(most, s + (sum - goal) / slope);
  }
  return { rho, sigma: s > 0 ? 1 / s : mean || 1, sum };
}

/** The fuzzy graph: near from nearest() with k − 1 rows each. { start, to, w } pairs i < j, degree, rho, sigma, watch }. A generator: yields the share done. */
export function* fuzzy({ at, far }, n, k, one) {
  const m = k - 1, dist = new Float64Array(m), w = new Float64Array(m), each = new Float64Array(n * m), rho = new Float64Array(n), sigma = new Float64Array(n), tries = [], part = Math.max(1, Math.floor(2e6 / m));
  let own = null;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) dist[j] = Math.sqrt(far[i * m + j]);
    const c = closeness(dist, 0, m, k, w, i === one ? (s, sum) => tries.push([s, sum]) : null);
    rho[i] = c.rho; sigma[i] = c.sigma; each.set(w, i * m);
    if (i === one) own = { at: at.slice(i * m, i * m + m), dist: Float64Array.from(dist), w: Float64Array.from(w), tries };
    if (i % part === part - 1) yield (i + 1) / n;
  }
  // both directions come together at the lower row: w = a + b − a·b
  const start = new Int32Array(n + 1), degree = new Float64Array(n);
  for (let i = 0; i < n; i++) for (let q = i * m; q < i * m + m; q++) start[Math.min(i, at[q]) + 1]++;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const fill = Int32Array.from(start), to = new Int32Array(n * m), W = new Float64Array(n * m), place = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) for (let q = i * m; q < i * m + m; q++) { const j = at[q], f = fill[Math.min(i, j)]++; to[f] = Math.max(i, j); W[f] = each[q]; }
  let out = 0;
  for (let i = 0; i < n; i++) {
    const low = start[i], high = start[i + 1], from = out;
    start[i] = out;
    for (let q = low; q < high; q++) { const j = to[q], p = place[j]; if (p >= from) W[p] = W[p] + W[q] - W[p] * W[q]; else { place[j] = out; to[out] = j; W[out++] = W[q]; } }
    for (let q = from + 1; q < out; q++) { const j = to[q], v = W[q]; let p = q; while (p > from && to[p - 1] > j) { to[p] = to[p - 1]; W[p] = W[p - 1]; p--; } to[p] = j; W[p] = v; }   // in the order of the rows
    for (let q = from; q < out; q++) { degree[i] += W[q]; degree[to[q]] += W[q]; }
  }
  start[n] = out;
  return { n, start, to: to.slice(0, out), w: W.slice(0, out), degree, rho, sigma, watch: own };
}

/**
 * a and b so that 1/(1 + a·x^(2b)) comes as near as it can (least squares on 300 places from 0 to 3·spread) to the wanted curve: 1 up to
 * `least`, then exp(−(x − least)/spread). Gauss and Newton's steps, made shorter when they do not help. Gives { a, b, gap, tries }.
 */
export function curveOf(least, spread = 1) {
  const x = Float64Array.from({ length: 300 }, (_, i) => (i * 3 * spread) / 299), y = x.map((v) => (v <= least ? 1 : Math.exp(-(v - least) / spread)));
  const gapAt = (a, b) => { let s = 0; for (let i = 0; i < 300; i++) s += (y[i] - 1 / (1 + a * x[i] ** (2 * b))) ** 2; return s; };
  let a = 1, b = 1, gap = gapAt(1, 1), damp = 1e-3;
  const tries = [[a, b, gap]];
  for (let round = 0; round < 200; round++) {
    let aa = 0, ab = 0, bb = 0, ra = 0, rb = 0;
    for (let i = 1; i < 300; i++) { const p = x[i] ** (2 * b), f = 1 / (1 + a * p), u = -p * f * f, v = -2 * a * Math.log(x[i]) * p * f * f, r = y[i] - f; aa += u * u; ab += u * v; bb += v * v; ra += u * r; rb += v * r; }
    let better = false;
    for (let t = 0; t < 40 && !better; t++) {
      const p = aa * (1 + damp), q = bb * (1 + damp), det = p * q - ab * ab, da = (q * ra - ab * rb) / det, db = (p * rb - ab * ra) / det, na = a + da, nb = b + db, g = na > 0 && nb > 0 ? gapAt(na, nb) : Infinity;
      if (g < gap) { better = true; const small = Math.abs(da) < 1e-13 * a && Math.abs(db) < 1e-13 * b; a = na; b = nb; gap = g; damp /= 10; tries.push([a, b, gap]); if (small) return { a, b, gap, tries }; } else damp = Math.max(damp, 1e-12) * 10;
    }
    if (!better) break;
  }
  return { a, b, gap, tries };
}

/* ── The first map from the spectrum ── */
/** Which part of the graph each row belongs to, where no thread leads from part to part: { of, size }. */
export function partsOf({ n, start, to }) {
  const up = Int32Array.from({ length: n }, (_, i) => i), top = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let i = 0; i < n; i++) for (let q = start[i]; q < start[i + 1]; q++) { const a = top(i), b = top(to[q]); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); }
  const of = new Int32Array(n), name = new Map(), size = [];
  for (let i = 0; i < n; i++) { const t = top(i); if (!name.has(t)) { name.set(t, size.length); size.push(0); } of[i] = name.get(t); size[of[i]]++; }
  return { of, size };
}
/**
 * The two slowest waves of a connected part: eigenvectors 2 and 3 of the smallest of L = I − D^(−1/2)·W·D^(−1/2), with Lanczos' method and
 * full care for right angles. rows: the rows of the part. Gives { places (m × 2), values: [λ₂, λ₃] }.
 */
export function* waves(graph, rows, seat, rng) {
  const { start, to, w, degree } = graph, m = rows.length, root = Float64Array.from(rows, (i) => Math.sqrt(degree[i])), flat = new Float64Array(m), want = Math.min(2, m - 1);
  let all = 0;
  for (let i = 0; i < m; i++) all += root[i] * root[i];
  for (let i = 0; i < m; i++) flat[i] = root[i] / Math.sqrt(all);                              // the wave with λ = 0
  const times = (v, out) => {                            // (I + D^(−1/2)·W·D^(−1/2))/2 · v, all its values lie between 0 and 1
    for (let i = 0; i < m; i++) out[i] = 0.5 * v[i];
    for (let i = 0; i < m; i++) { const r = rows[i], f = v[i] / root[i]; let s = 0; for (let q = start[r]; q < start[r + 1]; q++) { const j = seat[to[q]], g = 0.5 * w[q]; s += (g * v[j]) / root[j]; out[j] += (g * f) / root[j]; } out[i] += s / root[i]; }
  };
  const K = Math.min(m - 1, m > 20000 ? 40 : 90), basis = Array.from({ length: K }, () => new Float64Array(m)), next = new Float64Array(m), v = Float64Array.from({ length: m }, () => rng.normal()), loose = (x, y) => { let s = 0; for (let i = 0; i < m; i++) s += x[i] * y[i]; for (let i = 0; i < m; i++) x[i] -= s * y[i]; return s; };
  const places = new Float64Array(2 * m), values = [0, 0];
  for (let again = 0; again < 8; again++) {
    const T = new Float64Array(K * K);
    let used = 0, last = 0;
    loose(v, flat);
    for (let c = 0; c < K; c++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += v[i] * v[i];
      s = Math.sqrt(s);
      if (!(s > 1e-10)) break;
      if (c) { T[c * K + c - 1] = T[(c - 1) * K + c] = s; }
      const b = basis[c];
      for (let i = 0; i < m; i++) b[i] = v[i] / s;
      used = c + 1;
      times(b, next);
      loose(next, flat);
      T[c * K + c] = 0;
      for (let round = 0; round < 2; round++) for (let e = c; e >= 0; e--) { const g = loose(next, basis[e]); if (e === c) T[c * K + c] += g; }
      v.set(next);
      last = 0;
      for (let i = 0; i < m; i++) last += v[i] * v[i];
      last = Math.sqrt(last);
      if (m > 4000 && c % 8 === 7) yield (again + c / K) / 8;
    }
    if (!used) break;
    const S = new Float64Array(used * used);
    for (let a = 0; a < used; a++) for (let b = 0; b < used; b++) S[a * used + b] = T[a * K + b];
    const { values: e, vectors: V } = eigSym(S, used);
    places.fill(0);
    for (let c = 0; c < Math.min(want, used); c++) { values[c] = 2 * (1 - e[c]); for (let b = 0; b < used; b++) { const f = V[c * used + b], x = basis[b]; for (let i = 0; i < m; i++) places[2 * i + c] += f * x[i]; } }
    let off = 0;
    for (let c = 0; c < Math.min(want, used); c++) off = Math.max(off, Math.abs(last * V[c * used + used - 1]));
    if (off < 1e-7 || used < K) break;
    for (let i = 0; i < m; i++) v[i] = places[2 * i] + 0.7 * places[2 * i + 1];
  }
  for (let c = 0; c < 2; c++) { let top = 0; for (let i = 0; i < m; i++) if (Math.abs(places[2 * i + c]) > Math.abs(top) * (1 + 1e-9)) top = places[2 * i + c]; if (top < 0) for (let i = 0; i < m; i++) places[2 * i + c] *= -1; }
  return { places, values };
}
/**
 * The first map, 10 wide. One part: its two slowest waves, each stretched to a width of 10. Several parts: each gets its own waves, put down
 * where its middle lies in the two widest directions of the table, as large as the distance to the next part allows.
 */
export function* firstMap(graph, wide, rng) {
  const { n } = graph, { of, size } = partsOf(graph), Y = new Float64Array(2 * n), seat = new Int32Array(n), parts = size.length, rowsOf = size.map((m) => new Int32Array(m)), fill = new Int32Array(parts), values = [];
  for (let i = 0; i < n; i++) { seat[i] = fill[of[i]]; rowsOf[of[i]][fill[of[i]]++] = i; }
  const mid = new Float64Array(2 * parts), room = new Float64Array(parts).fill(5);
  if (parts > 1) {
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) mid[2 * of[i] + c] += wide[2 * i + c] / size[of[i]];
    let most = 0;
    for (let i = 0; i < 2 * parts; i++) most = Math.max(most, Math.abs(mid[i]));
    for (let i = 0; i < 2 * parts; i++) mid[i] *= most > 0 ? 5 / most : 0;
    if (parts <= 400) for (let a = 0; a < parts; a++) { for (let b = 0; b < parts; b++) if (b !== a) room[a] = Math.min(room[a], Math.hypot(mid[2 * a] - mid[2 * b], mid[2 * a + 1] - mid[2 * b + 1]) / 2); } else room.fill(5 / Math.sqrt(parts));
  }
  for (let p = 0; p < parts; p++) {
    const rows = rowsOf[p], m = rows.length, half = Math.max(0.5, room[p]), { places, values: v } = m > 1 ? yield* waves(graph, rows, seat, rng) : { places: new Float64Array(2), values: [0, 0] };
    if (!p || m > rowsOf[0].length) values.splice(0, 2, ...v);
    for (let c = 0; c < 2; c++) {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < m; i++) { const x = places[2 * i + c]; if (x < low) low = x; if (x > high) high = x; }
      const s = high - low > 1e-9 ? (2 * half) / (high - low) : 0;
      for (let i = 0; i < m; i++) Y[2 * rows[i] + c] = mid[2 * p + c] + (s ? (places[2 * i + c] - (low + high) / 2) * s : 0) + 1e-4 * rng.normal();
    }
  }
  return { Y, parts, size, values };
}
