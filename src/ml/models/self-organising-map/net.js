// The net of a self-organising map: places of its nodes, who touches whom, and the numbers that say how well it lies in the data.

/** Nodes of a net, w across and h up: { x, y, K, gap (K × K, squared distances on the net), links [[a, b]], near (lists of touching nodes) }. */
export function makeNet(w, h, shape) {
  const K = w * h, hex = shape === 'hex', x = new Float64Array(K), y = new Float64Array(K), gap = new Float64Array(K * K), links = [], near = Array.from({ length: K }, () => []);
  for (let k = 0; k < K; k++) { const r = Math.floor(k / w); x[k] = (k % w) + (hex && r % 2 ? 0.5 : 0); y[k] = hex ? r * Math.sqrt(0.75) : r; }
  for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
    const s = gap[a * K + b] = (x[a] - x[b]) ** 2 + (y[a] - y[b]) ** 2;
    if (b > a && s < 1.01) links.push([a, b]);           // joined by a thread of the net
    if (b !== a && s < (hex ? 1.01 : 2.01)) near[a].push(b);   // they touch: six around a node, on the square net eight
  }
  return { w, h, K, hex, x, y, gap, links, near };
}
/** The nearest node of the row at place p of Z, and its squared distance in `found`. Equal distances: the lower number. */
export let found = 0, second = -1;
export function nearestNode(Z, p, M, K, d) {
  let best = 0, least = Infinity;
  for (let k = 0, o = 0; k < K; k++, o += d) {
    let s = 0, j = 0;
    for (; j + 4 <= d; j += 4) { const a = Z[p + j] - M[o + j], b = Z[p + j + 1] - M[o + j + 1], c = Z[p + j + 2] - M[o + j + 2], e = Z[p + j + 3] - M[o + j + 3]; s += a * a + b * b + (c * c + e * e); if (s >= least) break; }
    if (s >= least) continue;
    for (; j < d; j++) { const a = Z[p + j] - M[o + j]; s += a * a; }
    if (s < least) { least = s; best = k; }
  }
  found = least;
  return best;
}
/** The two nearest nodes: gives the first, `second` is the other one. */
export function twoNearest(Z, p, M, K, d) {
  let one = 0, two = -1, a = Infinity, b = Infinity;
  for (let k = 0, o = 0; k < K; k++, o += d) {
    let s = 0;
    for (let j = 0; j < d && s < b; j++) { const e = Z[p + j] - M[o + j]; s += e * e; }
    if (s < a) { b = a; two = one; a = s; one = k; } else if (s < b) { b = s; two = k; }
  }
  found = a; second = K > 1 ? two : -1;
  return one;
}
/** Mean squared distance of a row to its node, and the share of rows whose two nearest nodes do not touch. rows: which ones, or null for all. */
export function judgeNet(Z, n, d, M, net, rows = null) {
  const m = rows ? rows.length : n, { K, near } = net;
  let error = 0, apart = 0;
  for (let q = 0; q < m; q++) { const k = twoNearest(Z, (rows ? rows[q] : q) * d, M, K, d); error += found; if (second >= 0 && !near[k].includes(second)) apart++; }
  return { error: error / m, fold: apart / m };
}
/** How far each node lies from the nodes it is joined to, on average: the heights between the valleys of the map. */
export function heights(M, d, net) {
  const sum = new Float64Array(net.K), count = new Float64Array(net.K);
  for (const [a, b] of net.links) { let s = 0; for (let j = 0; j < d; j++) s += (M[a * d + j] - M[b * d + j]) ** 2; s = Math.sqrt(s); sum[a] += s; sum[b] += s; count[a]++; count[b]++; }
  return sum.map((v, k) => v / (count[k] || 1));
}
