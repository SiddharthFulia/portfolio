// The curves behind statistics: normal, t and what they need.
const R2 = Math.SQRT2, SP = Math.sqrt(Math.PI);

/** The part of the bell curve beyond x (complementary error function), good to about 15 digits. */
export function erfc(x) {
  if (x < 0) return 2 - erfc(-x);
  if (x < 2.5) { let t = x, s = x; for (let n = 1; n < 200; n++) { t *= (2 * x * x) / (2 * n + 1); s += t; if (t < s * 1e-17) break; } return 1 - (2 / SP) * Math.exp(-x * x) * s; }
  if (x > 27) return 0;
  let f = x; for (let k = 160; k > 0; k--) f = x + k / 2 / f;
  return Math.exp(-x * x) / (SP * f);
}
export const below = (z) => erfc(-z / R2) / 2;
export const bell = (z) => Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
const bisect = (f, p, a, b) => { for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (m === a || m === b) break; if (f(m) < p) a = m; else b = m; } return (a + b) / 2; };
/** The z with the share p below it. */
export const zOf = (p) => (p > 0.5 ? -zOf(1 - p) : bisect(below, p, -40, 0));

const L = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lnGamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lnGamma(1 - x);
  let a = 0.99999999999980993; const t = x + 6.5;
  for (let i = 0; i < 8; i++) a += L[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x - 0.5) * Math.log(t) - t + Math.log(a);
}
/** The regularised incomplete beta function, by its continued fraction. */
export function beta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a);
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log1p(-x)) / a, tiny = 1e-300;
  let c = 1, d = 1 / (1 - ((a + b) * x) / (a + 1) || tiny), f = d;
  for (let m = 1; m < 5000; m++) {
    let k = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny; f *= d * c;
    k = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / (1 + k * d || tiny); c = 1 + k / c || tiny;
    const g = d * c; f *= g;
    if (Math.abs(g - 1) < 1e-16) break;
  }
  return front * f;
}
/** Share of Student's t beyond |t| on both sides. */
export const tBeyond = (t, df) => beta(df / (df + t * t), df / 2, 0.5);
/** The t that leaves 1 - level outside. */
export const tFor = (level, df) => bisect((t) => 1 - tBeyond(t, df), level, 0, 1e7);

/** ln of n over k, and the chance of exactly k in n. */
export const lnChoose = (n, k) => lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
export const exactly = (k, n, p) => (p <= 0 ? +(k === 0) : p >= 1 ? +(k === n) : Math.exp(lnChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p)));
