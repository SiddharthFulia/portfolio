// Nearest rows by plain distance, read row by row. For models that keep their rows: hierarchical and spectral clustering.

/** For n rows of P the number of the nearest row of Z (m × d). Equal distances go to the lower number. */
export function nearestOf(Z, m, d, P, n) {
  const out = new Int32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += d) {
    let best = Infinity, who = 0;
    for (let r = 0, q = 0; r < m; r++, q += d) {
      let s = 0;
      for (let j = 0; j < d; j++) { const v = P[p + j] - Z[q + j]; s += v * v; if (s >= best) break; }
      if (s < best) { best = s; who = r; if (s === 0) break; }
    }
    out[i] = who;
  }
  return out;
}

/**
 * The k nearest other rows of every row, nearest first: a generator, because n² pairs take a while. It yields the number of rows that are finished
 * after about `work` steps and returns { near (n × k row numbers), far (n × k squared distances) }.
 */
export function* neighboursOf(Z, n, d, k, work = 2e7) {
  const near = new Int32Array(n * k).fill(-1), far = new Float64Array(n * k).fill(Infinity), worst = new Float64Array(n).fill(Infinity);
  const put = (i, j, s) => {
    let a = i * k + k - 1;
    for (const low = i * k; a > low && far[a - 1] > s; a--) { far[a] = far[a - 1]; near[a] = near[a - 1]; }
    far[a] = s; near[a] = j; worst[i] = far[i * k + k - 1];
  };
  let spent = 0;
  for (let i = 0; i < n; i++) {
    const p = i * d;
    for (let j = i + 1, q = j * d; j < n; j++, q += d) {
      let s = 0;
      for (let c = 0; c < d; c++) { const v = Z[p + c] - Z[q + c]; s += v * v; }
      if (s < worst[i]) put(i, j, s);
      if (s < worst[j]) put(j, i, s);
    }
    spent += (n - i) * (d + 2);
    if (spent > work && i < n - 1) { spent = 0; if (yield i + 1) return { near, far }; }
  }
  return { near, far };
}
