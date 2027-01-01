// K-means for the last step, in the map of the eigenvectors: a spread start (far points are picked more often), then rounds until nothing moves.

/**
 * A generator over P (n points of m numbers): it yields { go, round, loss, near, size } after every round of every try, and returns the best
 * { near, k, loss, go }. With fewer different points than k there are fewer groups.
 */
export function* groupsOf(P, n, m, k, { starts, rounds = 300, rng }) {
  let best = null, total = 0;
  const mean = new Float64Array(m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) mean[j] += P[i * m + j] / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) total += (P[i * m + j] - mean[j]) ** 2;
  for (let go = 1; go <= starts; go++) {
    const C = new Float64Array(k * m), far = new Float64Array(n).fill(Infinity), near = new Int32Array(n), size = new Float64Array(k);
    let made = 0, loss = Infinity;
    for (let c = 0; c < k; c++) {
      if (c) { let s = 0; for (let i = 0; i < n; i++) s += far[i]; if (!(s > 1e-20 * total)) break; }
      const row = c ? rng.weighted(far) : rng.int(n);
      C.set(P.subarray(row * m, row * m + m), c * m); made++;
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < m; j++) { const v = P[i * m + j] - C[c * m + j]; s += v * v; } if (s < far[i]) { far[i] = s; near[i] = c; } }
    }
    for (let round = 1; round <= rounds; round++) {
      let sum = 0, changed = round === 1 ? n : 0;
      for (let i = 0; i < n; i++) {
        let low = Infinity, who = 0;
        for (let c = 0; c < made; c++) { let s = 0; for (let j = 0; j < m; j++) { const v = P[i * m + j] - C[c * m + j]; s += v * v; } if (s < low) { low = s; who = c; } }
        if (who !== near[i]) { near[i] = who; changed++; }
        far[i] = low; sum += low;
      }
      loss = sum / n;
      size.fill(0); C.fill(0);
      for (let i = 0; i < n; i++) { size[near[i]]++; for (let j = 0; j < m; j++) C[near[i] * m + j] += P[i * m + j]; }
      for (let c = 0; c < made; c++) {
        if (size[c]) { for (let j = 0; j < m; j++) C[c * m + j] /= size[c]; continue; }
        let row = 0;                                      // an empty one goes to the point that is farthest from its own
        for (let i = 1; i < n; i++) if (far[i] > far[row]) row = i;
        far[row] = 0; C.set(P.subarray(row * m, row * m + m), c * m);
      }
      if (yield { go, round, loss, near, size, changed }) return best ?? { near, k: made, loss, go };
      if (!changed) break;
    }
    if (!best || loss < best.loss - 1e-9 * best.loss) best = { near, k: made, loss, go };
  }
  return best;
}
/** Numbers the groups by their first row, without empty ones: { labels, k }. */
export function inOrder(near) {
  const name = new Map(), labels = Int32Array.from(near, (c) => { if (!name.has(c)) name.set(c, name.size); return name.get(c); });
  return { labels, k: name.size };
}
