// Exact fractions with whole numbers of any length: { n, d }, d > 0, in lowest terms.
import { problem } from "../../problem.js";

const abs = (b) => (b < 0n ? -b : b);
export function gcd(a, b) { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; }
export function Q(n, d = 1n) {
  n = BigInt(n); d = BigInt(d);
  if (d === 0n) problem("This divides by zero, and that has no answer.");
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
}
export const ZERO = Q(0n), ONE = Q(1n);
export const add = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => Q(a.n * b.n, a.d * b.d);
export const div = (a, b) => Q(a.n * b.d, a.d * b.n);
export const neg = (a) => ({ n: -a.n, d: a.d });
export const isZero = (a) => a.n === 0n;
export const less = (a, b) => a.n * b.d < b.n * a.d;
export const powQ = (a, k) => (k < 0 ? Q(a.d ** BigInt(-k), a.n ** BigInt(-k)) : { n: a.n ** BigInt(k), d: a.d ** BigInt(k) });

/** As near as a floating number gets, also when both halves are huge. */
export function toNumber({ n, d }) {
  const a = Number(n), b = Number(d);
  if (Number.isFinite(a) && Number.isFinite(b)) return a / b;
  const cut = BigInt(Math.max(0, Math.max(n.toString(2).length, d.toString(2).length) - 1000));
  return Number(n >> cut) / Number(d >> cut);
}

/** "3/4", "1 1/2", "-0.125", "2.5e3", "0.(3)", "1½", "50%". null when it is none of these. */
export function parseQ(text) {
  let s = String(text ?? "").trim().replace(/[\u2212\u2013]/g, "-").replace(/\u2044/g, "/").replace(/(\d)?([\u00bc-\u00be\u2150-\u215e])/g, (_, a, c) => `${a ? `${a} ` : ""}${c.normalize("NFKD").replace("\u2044", "/")}`);
  if (!s || s.length > 120) return null;
  let by = 1n;
  if (s.endsWith("%")) { by = 100n; s = s.slice(0, -1).trim(); }
  const sign = s.startsWith("-") ? -1n : 1n;
  s = s.replace(/^[-+]\s*/, "");
  let m = s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  if (m) return BigInt(m[3]) === 0n ? null : Q(sign * (BigInt(m[1] ?? 0) * BigInt(m[3]) + BigInt(m[2])), BigInt(m[3]) * by);
  m = s.match(/^([\d.,]+)\s*\/\s*([\d.,]+)$/);
  if (m) { const a = parseQ(m[1]), b = parseQ(m[2]); return a && b && b.n ? Q(sign * a.n * b.d, a.d * b.n * by) : null; }
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replaceAll(",", "");
  s = s.replace(",", ".");
  m = s.match(/^(\d*)\.(\d*)\((\d+)\)$/);
  if (m) { const k = 10n ** BigInt(m[2].length), nines = 10n ** BigInt(m[3].length) - 1n; return Q(sign * (BigInt(`${m[1] || 0}${m[2]}`) * nines + BigInt(m[3])), k * nines * by); }
  m = s.match(/^(\d*)\.?(\d*)(?:e([-+]?\d{1,3}))?$/i);
  if (!m || (!m[1] && !m[2])) return null;
  if (Math.abs(Number(m[3] ?? 0)) > 100) return null;
  const e = Number(m[3] ?? 0) - m[2].length, n = sign * BigInt(`${m[1]}${m[2]}`);
  return e >= 0 ? Q(n * 10n ** BigInt(e), by) : Q(n, 10n ** BigInt(-e) * by);
}

export const str = (q) => (q.d === 1n ? String(q.n) : `${q.n}/${q.d}`);
export function mixed(q) {
  const a = abs(q.n), whole = a / q.d, rest = a % q.d;
  return `${q.n < 0n ? "-" : ""}${rest === 0n ? whole : whole === 0n ? `${rest}/${q.d}` : `${whole} ${rest}/${q.d}`}`;
}
/** As a decimal: { text, repeats } with the repeating digits in brackets, or cut after `most`. */
export function decimal(q, most = 60) {
  let rest = abs(q.n) % q.d, digits = "";
  const seen = new Map(), head = `${q.n < 0n ? "-" : ""}${abs(q.n) / q.d}`;
  while (rest && digits.length < most) {
    if (seen.has(rest)) { const at = seen.get(rest); return { text: `${head}.${digits.slice(0, at)}(${digits.slice(at)})`, repeats: digits.length - at }; }
    seen.set(rest, digits.length);
    rest *= 10n; digits += rest / q.d; rest %= q.d;
  }
  if (rest && seen.has(rest)) { const at = seen.get(rest); return { text: `${head}.${digits.slice(0, at)}(${digits.slice(at)})`, repeats: digits.length - at }; }
  return { text: digits ? `${head}.${digits}` : head, repeats: 0, cut: rest !== 0n };
}
