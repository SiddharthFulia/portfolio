// The graph between the rows: who is joined with whom, and how strongly. Sparse when only the nearest rows are joined, a full table when all are.

/** Every row with its k nearest ones. Weight 1 when both chose each other, ½ when only one did: W = (A + Aᵀ) / 2. near: n × k row numbers. */
export function joined(near, n, k) {
  const size = new Int32Array(n + 1), mutual = new Uint8Array(n * k);
  for (let i = 0; i < n; i++) for (let a = i * k; a < i * k + k; a++) {
    const j = near[a];
    let both = 0;
    for (let b = j * k; b < j * k + k; b++) if (near[b] === i) { both = 1; break; }
    mutual[a] = both; size[i + 1]++;
    if (!both) size[j + 1]++;
  }
  for (let i = 0; i < n; i++) size[i + 1] += size[i];
  const at = size.slice(0, n), to = new Int32Array(size[n]), w = new Float64Array(size[n]);
  for (let i = 0; i < n; i++) for (let a = i * k; a < i * k + k; a++) {
    const j = near[a], v = mutual[a] ? 1 : 0.5;
    to[at[i]] = j; w[at[i]++] = v;
    if (!mutual[a]) { to[at[j]] = i; w[at[j]++] = v; }
  }
  return {
    n, count: w.length, degree: degrees(n, (see) => { for (let i = 0; i < n; i++) for (let e = size[i]; e < size[i + 1]; e++) see(i, w[e]); }),
    times(x, out) { for (let i = 0; i < n; i++) { let s = 0; for (let e = size[i]; e < size[i + 1]; e++) s += w[e] * x[to[e]]; out[i] = s; } },
    /** Every pair once: see(i, j, weight) with i < j. */
    pairs(see) { for (let i = 0; i < n; i++) for (let e = size[i]; e < size[i + 1]; e++) if (to[e] > i) see(i, to[e], w[e]); },
  };
}

/** All pairs, with the weight exp(−d² / 2σ²). A generator: it yields the number of rows that are finished after about `work` steps. */
export function* warm(Z, n, d, width, work = 2e7) {
  const P = new Float64Array((n * (n - 1)) / 2), f = -0.5 / (width * width);
  let spent = 0;
  for (let i = 0, o = 0; i < n; i++) {
    const p = i * d;
    for (let j = i + 1, q = j * d; j < n; j++, q += d, o++) {
      let s = 0;
      for (let c = 0; c < d; c++) { const v = Z[p + c] - Z[q + c]; s += v * v; }
      P[o] = Math.exp(f * s);
    }
    spent += (n - i) * (d + 12);
    if (spent > work && i < n - 1) { spent = 0; if (yield i + 1) return null; }
  }
  return {
    n, count: 2 * P.length, degree: degrees(n, (see) => { for (let i = 0, o = 0; i < n; i++) for (let j = i + 1; j < n; j++, o++) { see(i, P[o]); see(j, P[o]); } }),
    times(x, out) {
      out.fill(0);
      for (let i = 0, o = 0; i < n; i++) {
        const v = x[i];
        let s = 0;
        for (let j = i + 1; j < n; j++, o++) { const e = P[o]; s += e * x[j]; out[j] += e * v; }
        out[i] += s;
      }
    },
    pairs(see) { for (let i = 0, o = 0; i < n; i++) for (let j = i + 1; j < n; j++, o++) see(i, j, P[o]); },
  };
}
function degrees(n, each) { const out = new Float64Array(n); each((i, w) => { out[i] += w; }); return out; }

/** The separate parts of the graph, numbered by their first row: { part, count }. Weights that are lost beside 1 do not join. */
export function partsOf(graph) {
  const { n } = graph, up = Int32Array.from({ length: n }, (_, i) => i), part = new Int32Array(n).fill(-1);
  const top = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  graph.pairs((i, j, w) => { if (w > 1e-13) { const a = top(i), b = top(j); if (a !== b) up[Math.max(a, b)] = Math.min(a, b); } });
  let count = 0;
  for (let i = 0; i < n; i++) { const t = top(i); if (part[t] < 0) part[t] = count++; part[i] = part[t]; }
  return { part, count };
}

/** What the groups cut: the weight that leaves each group over the degrees in it, or over its rows (plain), summed up. */
export function cutOf(graph, labels, k, plain) {
  const out = new Float64Array(k), size = new Float64Array(k);
  for (let i = 0; i < graph.n; i++) size[labels[i]] += plain ? 1 : graph.degree[i];
  graph.pairs((i, j, w) => { if (labels[i] !== labels[j]) { out[labels[i]] += w; out[labels[j]] += w; } });
  let sum = 0;
  for (let g = 0; g < k; g++) if (size[g] > 0) sum += out[g] / size[g];
  return sum;
}
