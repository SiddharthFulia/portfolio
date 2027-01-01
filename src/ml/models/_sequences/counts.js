// The yardstick for a model of language: how often did each sign follow the last j signs? All lengths j are mixed (Witten and Bell, 1991).

/** Counts of all runs of up to `most` signs and the sign that follows them. ids[i] is a sign below V, next[i] the one that comes after it. */
export class Counts {
  constructor(ids, next, n, V, K, most = 6) {
    this.V = V; this.K = K;
    this.most = Math.max(0, Math.min(most, Math.floor(52 / Math.log2(Math.max(2, V, K))) - 1));
    this.order = this.most;
    this.tables = Array.from({ length: this.most + 1 }, () => ({ total: new Map(), kinds: new Map(), pair: new Map() }));
    for (let i = 0; i < n; i++) for (let j = 0, run = 0, base = 1; j <= this.most && j <= i + 1; j++) {
      if (j) { run += ids[i - j + 1] * base; base *= V; }
      const { total, kinds, pair } = this.tables[j], key = run * K + next[i], c = pair.get(key) ?? 0;
      pair.set(key, c + 1); total.set(run, (total.get(run) ?? 0) + 1);
      if (!c) kinds.set(run, (kinds.get(run) ?? 0) + 1);
    }
  }
  /** The chance of sign s after ids[… i], for every length up to the longest: out[j] uses the last j signs. */
  each(ids, i, s, out) {
    let p = 1 / this.K, run = 0, base = 1;
    for (let j = 0; j <= this.most; j++) {
      if (j && i - j + 1 >= 0) { run += ids[i - j + 1] * base; base *= this.V; }
      if (!j || i - j + 1 >= 0) { const { total, kinds, pair } = this.tables[j], all = total.get(run); if (all) { const k = kinds.get(run); p = ((pair.get(run * this.K + s) ?? 0) + k * p) / (all + k); } }
      out[j] = p;
    }
    return out;
  }
  /** Mean of −log chance on other rows, for every length. */
  losses(ids, next, n) {
    const sum = new Float64Array(this.most + 1), out = new Float64Array(this.most + 1);
    for (let i = 0; i < n; i++) { this.each(ids, i, next[i], out); for (let j = 0; j <= this.most; j++) sum[j] -= Math.log(out[j]) / n; }
    return sum;
  }
  /** The chances of all signs after ids[… i], with the chosen length `order`. */
  chances(ids, i) { const out = new Float64Array(this.most + 1); return Float64Array.from({ length: this.K }, (_, s) => this.each(ids, i, s, out)[this.order]); }
}
