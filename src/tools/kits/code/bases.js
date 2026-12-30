// Whole numbers in every base, their bits, and what a computer keeps of 0.1.
import { problem } from "../../problem.js";
import { quoted, show } from "./common.js";

const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
const PREFIX = { "0x": 16, "0b": 2, "0o": 8, "#": 16 };
/** A whole number in a base, or in the one its own beginning names. BigInt. */
export function readWhole(text, base = 10) {
  let s = text.trim().toLowerCase().replace(/[\s_,']/g, ""), sign = 1n;
  if (!s) problem("Write a whole number, for example 202 or 0xCA.");
  if (/^[+-]/.test(s)) { if (s[0] === "-") sign = -1n; s = s.slice(1); }
  const own = Object.keys(PREFIX).find((p) => s.startsWith(p) && s.length > p.length && !(p === "0b" && base > 11));
  if (own) { base = PREFIX[own]; s = s.slice(own.length); } // eslint-disable-line no-param-reassign
  if (s.includes(".")) problem("Only whole numbers here. For 0.1 and its like there is the floating point tool.");
  if (s.length > 1200) problem("That is longer than 1,200 digits. Take a shorter one.");
  const bad = [...s].find((c) => { const v = DIGITS.indexOf(c); return v < 0 || v >= base; });
  if (bad) problem(`${quoted(bad)} is no digit in base ${base}${/[a-f]/.test(bad) && base === 10 ? ". For hex write 0x in front, or choose it" : ""}.`);
  if (!s) problem("Write a whole number, for example 202 or 0xCA.");
  if (base === 10) return sign * BigInt(s);
  if (base === 16 || base === 8 || base === 2) return sign * BigInt(`${{ 16: "0x", 8: "0o", 2: "0b" }[base]}${s}`);
  let n = 0n; for (const c of s) n = n * BigInt(base) + BigInt(DIGITS.indexOf(c));
  return sign * n;
}
export const inBase = (n, base) => n.toString(base);
export const grouped = (s, k) => { const m = s.startsWith("-") ? "-" : "", t = m ? s.slice(1) : s; return m + t.replace(new RegExp(`\\B(?=(?:.{${k}})+$)`, "g"), " "); };
export const unsigned = (n, w) => BigInt.asUintN(w, n);
export const signed = (n, w) => BigInt.asIntN(w, n);
export const bitsOf = (n, w) => unsigned(n, w).toString(2).padStart(w, "0");
export const fitsIn = (n, w) => n >= -(2n ** BigInt(w - 1)) && n < 2n ** BigInt(w);

// ── Two numbers, bit by bit ────────────────────────────────────
const OPS = { and: ["AND", "a & b", "1 where both have a 1"], or: ["OR", "a | b", "1 where at least one has a 1"], xor: ["XOR", "a ^ b", "1 where they differ"], nand: ["NAND", "~(a & b)", "0 only where both have a 1"], nor: ["NOR", "~(a | b)", "1 where neither has a 1"], not: ["NOT", "~a", "every bit turned round"], shl: ["Shift left", "a << b", "zeros come in on the right"], shr: ["Shift right, zeros in", "a >>> b", "zeros come in on the left"], sar: ["Shift right, sign in", "a >> b", "the first bit is repeated on the left"], rol: ["Rotate left", "", "what falls out comes in again on the right"], ror: ["Rotate right", "", "what falls out comes in again on the left"] };
const MOVES = ["shl", "shr", "sar", "rol", "ror"];
export function calc(op, a, b, w) {
  const W = BigInt(w), x = unsigned(a, w), y = MOVES.includes(op) ? b : unsigned(b, w), u = (n) => unsigned(n, w);
  switch (op) {
    case "and": return x & y; case "or": return x | y; case "xor": return x ^ y; case "nand": return u(~(x & y)); case "nor": return u(~(x | y)); case "not": return u(~x);
    case "shl": return u(x << y); case "shr": return x >> y; case "sar": return u(signed(x, w) >> y);
    default: { const k = y % W; return op === "rol" ? u((x << k) | (x >> (W - k))) : u((x >> k) | (x << (W - k))); }
  }
}
export const bitwise = {
  kind: "form",
  fields: [
    { id: "a", label: "First number", type: "text", default: "202", hint: "Also 0xCA, 0b11001010 or negative." },
    { id: "op", label: "What to do", type: "choice", options: Object.entries(OPS).map(([k, v]) => [k, v[0]]) },
    { id: "b", label: "Second number", type: "text", default: "0b1111", when: (v) => v.op !== "not" && !MOVES.includes(v.op) },
    { id: "by", label: "By how many bits", type: "number", default: "2", when: (v) => MOVES.includes(v.op) },
    { id: "w", label: "Bits", type: "choice", options: ["8", "16", "32", "64"].map((x) => [x, x]), default: "8" },
  ],
  compute({ a, op, b, by, w: width }) {
    const w = Number(width), move = MOVES.includes(op), x = readWhole(a), y = move ? BigInt(/^\s*\d+\s*$/.test(String(by)) ? String(by).trim() : problem("Write by how many bits, for example 2.")) : op === "not" ? 0n : readWhole(b);
    if (move && y >= BigInt(w)) problem(`Move by less than ${w} bits. In C the result of more is not defined.`);
    for (const n of [x, ...(move || op === "not" ? [] : [y])]) if (!fitsIn(n, w)) problem(`${n.toLocaleString("en-US").slice(0, 40)} needs more than ${w} bits. Choose a wider number.`);
    const r = calc(op, x, y, w), [name, code, words] = OPS[op];
    return {
      big: { label: code || name, value: r.toString(), note: words[0].toUpperCase() + words.slice(1) },
      node: show("BitRows", { rows: [["a", bitsOf(x, w)], ...(move || op === "not" ? [] : [["b", bitsOf(y, w)]]), ["=", bitsOf(r, w)]] }),
      rows: [["With a sign", signed(r, w).toString()], ["Hex", `0x${r.toString(16).toUpperCase().padStart(w / 4, "0")}`], ["Binary", grouped(bitsOf(r, w), 4)], ["Bits that are 1", String([...bitsOf(r, w)].filter((c) => c === "1").length)]],
      note: w === 64 && code ? "JavaScript counts bits only up to 32 in plain numbers. For 64 write the numbers with an n behind them." : undefined,
    };
  },
};

// ── Floating point, IEEE 754 ───────────────────────────────────
export const FORMATS = { 16: [5, 10, "half, float16"], 32: [8, 23, "single, float"], 64: [11, 52, "double, and every number in JavaScript"] };
/** The bits of a number, rounded to the nearest that fits, halves to even. */
export function toBits(x, size) {
  const v = new DataView(new ArrayBuffer(8));
  if (size === 64) { v.setFloat64(0, x); return v.getBigUint64(0); }
  if (size === 32) { v.setFloat32(0, x); return BigInt(v.getUint32(0)); }
  if (Number.isNaN(x)) return 0x7e00n;
  const s = x < 0 || Object.is(x, -0) ? 0x8000n : 0n, a = Math.abs(x);
  if (a >= 65520) return s | 0x7c00n;
  const e = Math.max(-14, a ? Math.floor(Math.log2(a)) : -14), even = (m) => { const f = Math.floor(m), d = m - f; return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f; };
  let exp = e; while (exp > -14 && a < 2 ** exp) exp -= 1; while (a >= 2 ** (exp + 1)) exp += 1;
  const m = even(a * 2 ** (10 - exp)); // 1024 to 2048, or less when it is that small
  return s | BigInt(m < 1024 ? m : (exp + 15 - 1) * 1024 + m);
}
/** Sign, exponent and fraction, and the exact value as text. */
export function fromBits(bits, size) {
  const [eb, fb] = FORMATS[size], F = BigInt(fb), max = (1 << eb) - 1, bias = max >> 1, neg = !!(bits >> BigInt(eb + fb)), e = Number((bits >> F) & BigInt(max)), f = bits & ((1n << F) - 1n);
  const kind = e === max ? (f ? "nan" : "infinite") : e ? "normal" : f ? "small" : "zero", power = (e || 1) - bias, m = e ? f | (1n << F) : f;
  let exact = null;
  if (e !== max) { const p = power - fb; if (p >= 0) exact = (m << BigInt(p)).toString(); else { const s = (m * 5n ** BigInt(-p)).toString().padStart(-p + 1, "0"), i = s.length + p; exact = `${s.slice(0, i)}.${s.slice(i)}`.replace(/\.?0+$/, ""); } if (neg) exact = `-${exact}`; }
  return { neg, e, f, kind, power, bias, exact: exact ?? (kind === "nan" ? "not a number" : `${neg ? "-" : ""}infinity`), value: numberOf(bits, size, { neg, e, f, max, power, fb }) };
}
const numberOf = (bits, size, { neg, e, f, max, power, fb }) => { const v = new DataView(new ArrayBuffer(8)); if (size === 64) { v.setBigUint64(0, bits); return v.getFloat64(0); } if (size === 32) { v.setUint32(0, Number(bits)); return v.getFloat32(0); } const a = e === max ? (f ? NaN : Infinity) : ((e ? 1024 : 0) + Number(f)) * 2 ** (power - fb); return neg ? -a : a; };
/** The shortest text that gives this number again in its own size. */
export function shortest(bits, size) {
  const { value, kind } = fromBits(bits, size);
  if (kind === "nan" || kind === "infinite") return value > 0 ? "Infinity" : value < 0 ? "-Infinity" : "NaN";
  if (Object.is(value, -0)) return "-0";
  if (size === 64) return String(value);
  for (let d = 1; d < 10; d++) { const t = value.toPrecision(d); if (toBits(Number(t), size) === bits) return String(Number(t)); }
  return String(value);
}
/** True when what was typed is exactly the number that is kept. */
export function isExact(typed, exact) {
  const s = typed.trim().replace(/[\s_]/g, "").replace(/^\+/, "").replace(/^(-?\d+),(\d+)$/, "$1.$2"), m = /^(-?)0*(\d*)\.?(\d*)$/.exec(s);
  if (!m) return String(readReal(typed)) === exact;
  const part = m[3].replace(/0+$/, ""), whole = m[2] || "0", bare = part ? `${whole}.${part}` : whole;
  return `${bare === "0" ? "" : m[1]}${bare}` === exact.replace(/^-0$/, "0");
}
export function readReal(t) {
  const s = t.trim().replace(/[\s_]/g, "").replace(/^(-?)(inf|infinity|∞)$/i, "$1Infinity").replace(/^(-?\d+),(\d+)$/, "$1.$2");
  if (/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) || /^-?Infinity$/.test(s)) return Number(s);
  if (/^nan$/i.test(s)) return NaN;
  const m = /^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s); if (m) return Number(m[1]) / Number(m[2]);
  return problem(s ? `${quoted(t.trim())} is no number. Write 0.1, 1e-7, 1/3 or infinity.` : "Write a number, for example 0.1.");
}
