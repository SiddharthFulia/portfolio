// The yardstick for a model of language: how often did each sign follow the last j signs? After Kneser and Ney (1995): a part of every count
// is taken away and given to the answer of j − 1 signs, and a shorter run is counted by how many different signs stood before it.
const PARTS = [0.5, 0.6, 0.7, 0.8, 0.9, 0.95];

/** Counts of all runs of up to `most` signs and the sign that follows them. ids[i] is a sign below V, next[i] the one that comes after it. */
export class Counts {
  constructor(ids, next, n, V, K, { most = 6, order, less = 0.9 } = {}) {
    this.V = V; this.K = K; this.less = less;
    this.most = Math.max(0, Math.min(most, Math.floor(52 / Math.log2(Math.max(2, V, K))) - 1));
    this.order = Math.min(order ?? this.most, this.most);
    const table = () => ({ total: new Map(), kinds: new Map(), pair: new Map() });
    const put = ({ total, kinds, pair }, run, s) => { const key = run * K + s, c = pair.get(key) ?? 0; pair.set(key, c + 1); total.set(run, (total.get(run) ?? 0) + 1); if (!c) kinds.set(run, (kinds.get(run) ?? 0) + 1); return !c; };
    this.often = Array.from({ length: this.most + 1 }, table);       // how often a sign followed a run
    this.before = Array.from({ length: this.most }, table);          // how many different signs stood before run and sign together
    for (let i = 0; i < n; i++) for (let j = 0, run = 0, base = 1; j <= this.most && j <= i + 1; j++) {
      const shorter = run;
      if (j) { run += ids[i - j + 1] * base; base *= V; }
      if (put(this.often[j], run, next[i]) && j) put(this.before[j - 1], shorter, next[i]);
    }
  }
  /** One step of the mixture: the counts after a run, and the answer of the shorter run for the part that was taken away. */
  #mix({ total, kinds, pair }, run, s, lower) {
    const all = total.get(run);
    return all ? (Math.max(0, (pair.get(run * this.K + s) ?? 0) - this.less) + this.less * kinds.get(run) * lower) / all : lower;
  }
  /** The chance of sign s after ids[… i], for every length up to the longest: out[j] uses the last j signs. */
  each(ids, i, s, out) {
    let p = 1 / this.K, run = 0, base = 1;
    for (let j = 0; j <= this.most; j++) {
      if (j && i - j + 1 < 0) { out[j] = out[j - 1]; continue; }
      if (j) { run += ids[i - j + 1] * base; base *= this.V; }
      out[j] = this.#mix(this.often[j], run, s, p);
      if (j < this.most) p = this.#mix(this.before[j], run, s, p);
    }
    return out;
  }
  /** Mean of −log chance on other rows, for every length. */
  losses(ids, next, n) {
    const sum = new Float64Array(this.most + 1), out = new Float64Array(this.most + 1);
    for (let i = 0; i < n; i++) { this.each(ids, i, next[i], out); for (let j = 0; j <= this.most; j++) sum[j] -= Math.log(out[j]) / n; }
    return sum;
  }
  /** Takes the length and the part that do best on rows that were not counted. Gives their loss. */
  choose(ids, next, n) {
    let best = Infinity, part = this.less;
    for (const less of PARTS) { this.less = less; this.losses(ids, next, n).forEach((v, j) => { if (v < best) { best = v; part = less; this.order = j; } }); }
    this.less = part;
    return best;
  }
  /** The chances of all signs after ids[… i], with the chosen length. */
  chances(ids, i) { const out = new Float64Array(this.most + 1); return Float64Array.from({ length: this.K }, (_, s) => this.each(ids, i, s, out)[this.order]); }
}
