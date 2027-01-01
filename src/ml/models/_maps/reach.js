// How wide each row looks: the width of a bell curve that makes a wanted number of neighbours count.
let entropy = 0, bend = 0;                               // what shares() found last: the entropy, and −dH/d(log β)
/** p[j] = exp(−β·D[j]) / Σ for m squared distances from place o on. */
function shares(D, o, m, beta, p) {
  let least = Infinity, sum = 0, one = 0, two = 0;
  for (let j = 0; j < m; j++) if (D[o + j] < least) least = D[o + j];
  for (let j = 0; j < m; j++) { const e = D[o + j] - least, v = Math.exp(-beta * e); p[j] = v; sum += v; one += v * e; two += v * e * e; }
  one /= sum; two /= sum;
  for (let j = 0; j < m; j++) p[j] /= sum;
  entropy = Math.log(sum) + beta * one;
  bend = beta * beta * Math.max(0, two - one * one);
}
/**
 * The β = 1/(2σ²) at which the shares p have the entropy log u: Newton's method on log β, kept between two bounds.
 * seen(β, H) is told of every try. Rows whose neighbours all have the same distance keep equal shares.
 */
export function reach(D, o, m, u, p, seen = null) {
  const goal = Math.log(u);
  let mean = 0, least = Infinity, low = -Infinity, high = Infinity;
  for (let j = 0; j < m; j++) { mean += D[o + j] / m; if (D[o + j] < least) least = D[o + j]; }
  if (!(mean - least > 1e-14 * mean)) { shares(D, o, m, 1, p); seen?.(1, entropy); return 1; }
  let t = -Math.log(mean - least), best = t;
  const first = t;
  for (let round = 0; round < 80; round++) {
    shares(D, o, m, Math.exp(t), p);
    seen?.(Math.exp(t), entropy);
    best = t;
    const off = entropy - goal;
    if (Math.abs(off) < 1e-11) break;
    if (off > 0) low = t; else high = t;
    if (t - first > 60) break;                           // too many rows at the very same place: the entropy cannot fall further
    let next = t + off / bend;
    if (!(bend > 1e-12)) next = off > 0 ? t + 2 : t - 2;
    next = Math.min(t + 2.5, Math.max(t - 2.5, next));
    if (!(next > low)) next = (low + t) / 2; else if (!(next < high)) next = (high + t) / 2;
    if (next === t) break;
    t = next;
  }
  return Math.exp(best);
}
