// The roots of polynomials with exact coefficients [c0, c1, …].
import { P, zeroP } from "./expr.js";
import { Q, ZERO, add, gcd, isZero, mul, str, toNumber } from "./rational.js";
import { show } from "./say.js";

const abs = (b) => (b < 0n ? -b : b);
/** The same polynomial with whole numbers that have nothing in common. */
export function wholeCoefficients(c) {
  const d = c.reduce((m, q) => (m * q.d) / gcd(m, q.d), 1n), n = c.map((q) => (q.n * d) / q.d), g = n.reduce(gcd, 0n) || 1n;
  return n.map((v) => v / g);
}
const common = (a, b) => { while (!zeroP(b)) [a, b] = [b, P.divmod(a, b)[1]]; return P.monic(a); };
/** Apart by how often a root comes: [[polynomial without double roots, times], …]. */
export function layers(c) {
  const out = [];
  let a = common(c, P.slope(c)), b = P.divmod(c, a)[0], i = 1;
  while (b.length > 1) { const y = common(b, a), z = P.divmod(b, y)[0]; if (z.length > 1) out.push([z, i]); b = y; a = P.divmod(a, y)[0]; i++; }
  return out;
}
/** All roots of a polynomial without double roots, as [real, imaginary] (Aberth's method). */
function numeric(c) {
  const v = P.monic(c).map(toNumber), n = v.length - 1, R = 1 + Math.max(...v.slice(0, -1).map(Math.abs));
  const at = ([x, y]) => { let a = 0, b = 0, p = 0, q = 0; for (let i = n; i >= 0; i--) { [p, q] = [p * x - q * y + a, p * y + q * x + b]; [a, b] = [a * x - b * y + v[i], a * y + b * x]; } return [a, b, p, q]; };
  const over = (a, b, c2, d) => { const m = c2 * c2 + d * d; return m ? [(a * c2 + b * d) / m, (b * c2 - a * d) / m] : [0, 0]; };
  const r0 = Math.min(R, Math.max(...v.slice(0, -1).map((x, i) => (x ? 2 * Math.abs(x) ** (1 / (n - i)) : 0)), 1e-6));
  const z = Array.from({ length: n }, (_, k) => { const a = (2 * Math.PI * k) / n + 0.4; return [r0 * 0.8 * Math.cos(a), r0 * 0.8 * Math.sin(a)]; });
  for (let step = 0; step < 400; step++) {
    let most = 0;
    for (let i = 0; i < n; i++) {
      const [a, b, p, q] = at(z[i]);
      if (a === 0 && b === 0) continue;
      const [x, y] = over(a, b, p, q);
      let sx = 0, sy = 0;
      for (let j = 0; j < n; j++) if (j !== i) { const [u, w] = over(1, 0, z[i][0] - z[j][0], z[i][1] - z[j][1]); sx += u; sy += w; }
      const [dx, dy] = over(x, y, 1 - (x * sx - y * sy), -(x * sy + y * sx));
      z[i] = [z[i][0] - dx, z[i][1] - dy];
      most = Math.max(most, Math.hypot(dx, dy) / (Math.hypot(...z[i]) || 1));
    }
    if (most < 1e-16) break;
  }
  return z.map(([x, y]) => [Math.abs(x) < 1e-13 * Math.hypot(x, y) ? 0 : x, Math.abs(y) < 1e-11 * (Math.hypot(x, y) || 1) ? 0 : y]);
}
/** A fraction with a small lower number that is exactly the root near x. Of 1 and 1.3 both begin with 1, so it must lie nearer to x than to any other root. */
function fractionRoot(c, x, all) {
  const mine = (v) => all.every(([a, b]) => Math.hypot(a - v, b) >= Math.abs(x - v));
  let [h0, k0, h1, k1, v] = [0n, 1n, 1n, 0n, x];
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(v);
    if (!Number.isFinite(a) || Math.abs(a) > 1e15) return null;
    [h0, k0, h1, k1] = [h1, k1, BigInt(a) * h1 + h0, BigInt(a) * k1 + k0];
    const q = Q(h1, k1);
    if (mine(toNumber(q)) && isZero(c.reduceRight((s, k) => add(mul(s, q), k), ZERO))) return q;
    if (v === a || k1 > 10n ** 9n) return null;
    v = 1 / (v - a);
  }
  return null;
}
/** b and r with √n = b√r, r without squares in it (as far as a look at small factors tells). */
export function surd(n) { let out = 1n, rest = n; for (let p = 2n; p * p <= rest && p < 5000n; p++) while (rest % (p * p) === 0n) { rest /= p * p; out *= p; } const s = BigInt(Math.round(Math.sqrt(Number(rest)))); return rest > 1n && s * s === rest ? [out * s, 1n] : [out, rest]; }

/** The two roots of a quadratic with whole coefficients in one exact line. */
export function exactPair([c, b, a]) {
  if (a < 0n) [a, b, c] = [-a, -b, -c];
  const D = b * b - 4n * a * c, [s, r] = surd(abs(D));
  let [p, q, m] = [-b, s, 2n * a];
  const g = gcd(gcd(p, q), m); p /= g; q /= g; m /= g;
  const unit = `${q === 1n && r !== 1n ? "" : q === 1n && D < 0n ? "" : q}${r === 1n ? "" : `√${r}`}${D < 0n ? "i" : ""}` || "1";
  const top = p === 0n ? `±${unit}` : `${p} ± ${unit}`;
  return m === 1n ? top : p === 0n ? `±${unit}/${m}` : `(${top}) / ${m}`;
}

/** Every root: { x, y, times, text }, real ones first, from small to large. */
export function solve(c) {
  const out = [];
  for (const [p, times] of layers(c)) for (const [x, y, , all] of numeric(p).map((z, i, zs) => [...z, i, zs])) {
    const q = y === 0 ? fractionRoot(p, x, all) : null, v = q ? toNumber(q) : x;
    out.push({ x: v, y, times, exact: q, text: q ? str(q) : y === 0 ? show(v, 10) : `${x === 0 ? "" : `${show(x, 8)} `}${y < 0 ? "- " : x === 0 ? "" : "+ "}${Math.abs(Math.abs(y) - 1) < 1e-13 ? "" : show(Math.abs(y), 8)}i`.replace(/^- /, "-") });
  }
  return out.sort((a, b) => !!a.y - !!b.y || a.x - b.x || b.y - a.y);
}
