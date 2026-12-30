// Sums as people write them, read without eval: 2x² + 3 sin(x), 5!, 200 + 10%, √2.
//
//   parse("2x + 1")            a small tree, or problem("…") with what is wrong
//   run(tree, { x: 3 }, deg)   its value
//   polynomial(tree)           { name, c: [c0, c1, …] } with exact fractions, or null
import { latin, plainNumber } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { ONE, ZERO, add, div, isZero, mul, neg, parseQ, powQ, sub } from "./rational.js";
import { choose } from "./numbers.js";

const FN = {
  sin: 1, cos: 1, tan: 1, cot: 1, sec: 1, csc: 1, asin: 1, acos: 1, atan: 1, sinh: 1, cosh: 1, tanh: 1, asinh: 1, acosh: 1, atanh: 1,
  ln: 1, log: 2, lg: 1, lb: 1, exp: 1, sqrt: 1, cbrt: 1, root: 2, abs: 1, sign: 1, floor: 1, ceil: 1, round: 1, frac: 1, min: 9, max: 9, mod: 2, ncr: 2, npr: 2, hypot: 2,
};
const ALSO = { arcsin: "asin", arccos: "acos", arctan: "atan", log10: "lg", log2: "lb", "√": "sqrt", "∛": "cbrt", int: "floor" };
const CONST = { pi: Math.PI, "π": Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2, "φ": (1 + Math.sqrt(5)) / 2, tau: 2 * Math.PI, "τ": 2 * Math.PI };
const WORDS = [...Object.keys(FN), ...Object.keys(ALSO), ...Object.keys(CONST), "ans"].filter((w) => w !== "e").sort((a, b) => b.length - a.length);
const SUP = { "⁰": 0, "¹": 1, "²": 2, "³": 3, "⁴": 4, "⁵": 5, "⁶": 6, "⁷": 7, "⁸": 8, "⁹": 9, "⁻": "-" };

function read(text) {
  let s = latin(text).replace(/[\u00d7\u00b7\u22c5]/g, "*").replace(/[\u00f7:]/g, "/").replace(/\*\*/g, "^").replace(/\s+/g, " ").trim();
  if (s.length > 2000) problem("This is longer than 2,000 signs. Split it into smaller parts.");
  // in max(1,200) the comma stands between two numbers, everywhere else 1,5 and 1,200 are one
  const out = [], open = [];
  while (s) {
    let m;
    if (s[0] === " ") { s = s.slice(1); continue; }
    if ((m = s.match(/^(\d+\.?\d*|\.\d+)(e[-+]?\d+(?![\w(]))?/i))) {
      const long = !open.at(-1) && s.match(/^\d[\d.,]*\d(e[-+]?\d+(?![\w(]))?/i), typed = long && plainNumber(long[0]) ? long : m;
      out.push({ t: "num", s: typed === long ? plainNumber(long[0]) : m[0], q0: true }); s = s.slice(typed[0].length); continue;
    }
    if ((m = s.match(/^[⁰¹²³⁴-⁹⁻]+/))) { out.push({ t: "^" }, { t: "num", s: [...m[0]].map((c) => SUP[c]).join(""), high: true }); s = s.slice(m[0].length); continue; }
    if ("+-*/^!%(),=[]{}|".includes(s[0])) {
      if ("([{".includes(s[0])) open.push(FN[out.at(-1)?.n] > 1); else if (")]}".includes(s[0])) open.pop();
      out.push({ t: { "[": "(", "{": "(", "]": ")", "}": ")" }[s[0]] ?? s[0] }); s = s.slice(1); continue;
    }
    if ((m = s.match(/^[\p{L}√∛]+\d{0,2}/u))) {
      const word = m[0].toLowerCase(), hit = WORDS.find((k) => word.startsWith(k));
      if (hit) {
        const rest = s.slice(hit.length);
        out.push(hit === "ans" ? { t: "var", n: "ans" } : CONST[hit] != null ? { t: "num", v: CONST[hit], s: hit } : hit === "mod" && !/^\s*\(/.test(rest) ? { t: "mod" } : { t: "fn", n: ALSO[hit] ?? hit });
        s = rest; continue;
      }
      // xsin(x) is x times the sine; a longer word that is none of ours is a mistake
      const letters = m[0].match(/^\p{L}+/u)[0].toLowerCase();
      if (letters.length > 3 && !WORDS.some((k) => k.length > 1 && [1, 2, 3].some((n) => letters.startsWith(k, n)))) problem(`I don't know the word “${letters.slice(0, 30)}”.`);
      out.push(word[0] === "e" ? { t: "num", v: Math.E, s: "e" } : { t: "var", n: word[0] }); s = s.slice(m[0][0].length); continue;
    }
    problem(`I can't read the sign “${s[0]}” here.`);
  }
  return out;
}

export function parse(text) {
  const all = read(text);
  let i = 0;
  const is = (t) => all[i]?.t === t, take = (t) => is(t) && ++i;
  const starts = () => all[i] && ["num", "var", "fn", "("].includes(all[i].t) && !all[i].high;
  let inBars = 0, deep = 0;
  const sum = () => {
    if (++deep > 200) problem("There are too many brackets inside each other.");
    let a = term();
    while (is("+") || is("-")) { const o = all[i++].t, b = term(); a = b.t === "pct" && a.t !== "pct" ? { t: "more", o, a, b: b.a } : { t: o, a, b }; }
    deep--;
    return a;
  };
  const term = () => {
    let a = unary();
    for (;;) {
      if (is("*") || is("/")) { const o = all[i++].t; a = { t: o, a, b: unary() }; } else if (take("mod")) a = { t: "fn", n: "mod", args: [a, unary()] }; else if (starts() || (is("|") && !inBars)) { if (all[i].q0 && all[i - 1].q0) problem(`Between ${all[i - 1].s} and ${all[i].s} a sign is missing, such as + or ×.`); a = { t: "*", a, b: power() }; } else return a;
    }
  };
  const unary = () => { if (take("-")) return { t: "neg", a: unary() }; if (take("+")) return unary(); return power(); };
  const power = () => { const a = after(); return take("^") ? { t: "^", a, b: unary() } : a; };
  const after = () => { let a = atom(); for (;;) { if (take("!")) a = { t: "!", a }; else if (take("%")) a = { t: "pct", a }; else return a; } };
  const atom = () => {
    const k = all[i];
    if (!k) problem("Something is missing at the end.");
    if (k.t === "num") { i++; if (k.v != null) return { t: "num", v: k.v, s: k.s }; return { t: "num", v: Number(k.s), q: parseQ(k.s) }; }
    if (k.t === "var") { i++; return k; }
    if (k.t === "(") { i++; const bars = inBars; inBars = 0; const a = sum(); inBars = bars; if (!take(")")) problem("A bracket is opened and not closed."); return a; }
    if (k.t === "|" && !inBars) { i++; inBars = 1; const a = sum(); inBars = 0; if (!take("|")) problem("The second | is missing."); return { t: "fn", n: "abs", args: [a] }; }
    if (k.t === "fn") {
      i++;
      let pow = null;
      if (is("^") && /^(sin|cos|tan|cot|sec|csc|ln|log|lg|lb|sinh|cosh|tanh)$/.test(k.n)) { i++; pow = atom(); }
      let args;
      if (take("(")) { const bars = inBars; inBars = 0; args = [sum()]; while (take(",")) args.push(sum()); inBars = bars; if (!take(")")) problem("A bracket is opened and not closed."); } else if (starts() || is("-")) args = [is("-") ? unary() : ["sqrt", "cbrt"].includes(k.n) ? power() : tight()]; else problem(`Write what “${k.n}” is taken of, for example ${k.n}(2).`);
      if (args.length > FN[k.n] || (["root", "mod", "ncr", "npr", "hypot"].includes(k.n) && args.length !== 2)) problem(`“${k.n}” takes ${FN[k.n] === 1 ? "one number" : "two numbers with a comma between them"}.`);
      const f = { t: "fn", n: k.n, args };
      return pow ? { t: "^", a: f, b: pow } : f;
    }
    problem({ ")": "There is a closing bracket too many.", "=": "Write only one side here, without an equals sign.", ",": "There is a comma where a number should be." }[k.t] ?? `There is nothing before “${k.t}”.`);
  };
  // sin 2x means sin(2x), √2 + 1 only takes the 2
  const tight = () => { let a = power(); while (starts() && all[i].t !== "fn" && all[i].t !== "(") a = { t: "*", a, b: power() }; return a; };
  if (!all.length) problem("Write something to work out, for example 2 + 3 × 4.");
  const tree = sum();
  if (i < all.length) problem({ ")": "There is a closing bracket too many.", "=": "Write only one side here, without an equals sign." }[all[i].t] ?? `I don't understand what comes after “${all[i].t}” here.`);
  return tree;
}

// ── Values ─────────────────────────────────────────────────────
const G = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
/** n! for whole numbers, and the gamma function in between. */
export function factorial(n) {
  if (Number.isInteger(n)) { if (n < 0) return NaN; if (n > 170) return Infinity; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  if (n < -0.5) return Math.PI / (Math.sin(Math.PI * (n + 1)) * factorial(-n - 1));
  let a = G[0]; const t = n + 7.5;
  for (let i = 1; i < 9; i++) a += G[i] / (n + i);
  return Math.sqrt(2 * Math.PI) * t ** (n + 0.5) * Math.exp(-t) * a;
}
// In degrees the corners are exact: sin 180° is 0 and cos 60° is a half
function turn(f, x, deg) {
  if (deg) { const d = ((x % 360) + 360) % 360, half = { sin: { 0: 0, 30: 0.5, 90: 1, 150: 0.5, 180: 0, 210: -0.5, 270: -1, 330: -0.5 }, cos: { 0: 1, 60: 0.5, 90: 0, 120: -0.5, 180: -1, 240: -0.5, 270: 0, 300: 0.5 }, tan: { 0: 0, 45: 1, 90: NaN, 135: -1, 180: 0, 225: 1, 270: NaN, 315: -1 } }[f][d]; if (half !== undefined) return half; x = (d * Math.PI) / 180; }
  const v = Math[f](x);
  return Math.abs(v) < 4e-16 * Math.max(1, Math.abs(x)) ? 0 : f === "tan" && Math.abs(v) > 1e15 ? NaN : v;
}
export function run(a, vars = {}, deg = false) {
  const go = (e) => {
    switch (e.t) {
      case "num": return e.v;
      case "var": if (!(e.n in vars)) problem(e.n === "ans" ? "There is no earlier answer yet." : `What is “${e.n}”? Write a number instead.`); return vars[e.n];
      case "+": return go(e.a) + go(e.b);
      case "-": return go(e.a) - go(e.b);
      case "*": return go(e.a) * go(e.b);
      case "/": { const d = go(e.b); return d === 0 ? NaN : go(e.a) / d; }
      case "neg": return -go(e.a);
      case "pct": return go(e.a) / 100;
      case "more": { const x = go(e.a), p = (x * go(e.b)) / 100; return e.o === "+" ? x + p : x - p; }
      case "!": return factorial(go(e.a));
      case "^": { const x = go(e.a); if (x < 0 && (e.b.t === "/" || (e.b.t === "neg" && e.b.a.t === "/"))) { const b = e.b.t === "/" ? e.b : e.b.a, q = go(b.b), p = go(b.a) * (e.b.t === "neg" ? -1 : 1); if (Number.isInteger(p) && Number.isInteger(q) && q % 2) return (p % 2 ? -1 : 1) * Math.abs(x) ** (p / q); } const y = go(e.b); return Number.isNaN(x) || (x === 0 && y < 0) ? NaN : x ** y; }
      default: return call(e.n, e.args.map(go), deg);
    }
  };
  return go(a);
}
function call(n, [x, y, ...more], deg) {
  const back = (v) => (deg ? (v * 180) / Math.PI : v), clean = (v) => (Math.abs(v - Math.round(v)) < 1e-13 * Math.max(1, Math.abs(v)) ? Math.round(v) : v);
  switch (n) {
    case "sin": case "cos": case "tan": return turn(n, x, deg);
    case "cot": { const s = turn("sin", x, deg); return s === 0 ? NaN : turn("cos", x, deg) / s; }
    case "sec": { const c = turn("cos", x, deg); return c === 0 ? NaN : 1 / c; }
    case "csc": { const s = turn("sin", x, deg); return s === 0 ? NaN : 1 / s; }
    case "asin": case "acos": case "atan": return deg ? clean(back(Math[n](x))) : Math[n](x);
    case "ln": return x > 0 ? Math.log(x) : NaN;
    case "lg": return x > 0 ? Math.log10(x) : NaN;
    case "lb": return x > 0 ? Math.log2(x) : NaN;
    case "log": return x > 0 && (y === undefined || (y > 0 && y !== 1)) ? (y === undefined ? Math.log10(x) : clean(Math.log(x) / Math.log(y))) : NaN;
    case "root": return y < 0 && x % 2 ? -(Math.abs(y) ** (1 / x)) : clean(y ** (1 / x));
    case "frac": return x - Math.trunc(x);
    case "mod": return y === 0 ? NaN : x - y * Math.floor(x / y);
    case "ncr": return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x <= 5000 ? Number(choose(x, y)) : NaN;
    case "npr": { if (!Number.isInteger(x) || !Number.isInteger(y) || y < 0 || x > 5000) return NaN; let r = x < y ? 0 : 1; for (let i = 0; i < Math.min(y, 5000); i++) r *= x - i; return r; }
    case "min": case "max": return Math[n](...[x, y, ...more].filter((v) => v !== undefined));
    case "round": return Math.sign(x) * Math.round(Math.abs(x));
    case "hypot": return Math.hypot(x, y);
    default: return Math[n](x);
  }
}

/** The names that are used and are no constants. */
export function names(tree, out = new Set()) {
  if (tree.t === "var") out.add(tree.n);
  for (const k of [tree.a, tree.b, ...(tree.args ?? [])]) if (k) names(k, out);
  return [...out];
}

// ── Exact polynomials in one letter ────────────────────────────
const trim = (c) => { const o = [...c]; while (o.length > 1 && isZero(o.at(-1))) o.pop(); return o; };
export const P = {
  add: (a, b) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => add(a[i] ?? ZERO, b[i] ?? ZERO))),
  sub: (a, b) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => sub(a[i] ?? ZERO, b[i] ?? ZERO))),
  mul: (a, b) => { const o = Array(a.length + b.length - 1).fill(ZERO); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] = add(o[i + j], mul(x, y)); })); return trim(o); },
  divmod: (a, b) => { let r = [...a]; const q = Array(Math.max(1, a.length - b.length + 1)).fill(ZERO); while (r.length >= b.length && !(r.length === 1 && isZero(r[0]))) { const k = r.length - b.length, f = div(r.at(-1), b.at(-1)); q[k] = f; r = r.map((x, i) => (i >= k ? sub(x, mul(f, b[i - k])) : x)); r.pop(); r = r.length ? trim(r) : [ZERO]; } return [trim(q), r]; },
  monic: (a) => a.map((x) => div(x, a.at(-1))),
  slope: (a) => (a.length === 1 ? [ZERO] : trim(a.slice(1).map((x, i) => mul(x, { n: BigInt(i + 1), d: 1n })))),
};
export const zeroP = (c) => c.length === 1 && isZero(c[0]);
export function polynomial(tree) {
  const used = names(tree);
  if (used.length > 1) return null;
  const go = (e) => {
    if (e.t === "num") return e.q ? [e.q] : null;
    if (e.t === "var") return [ZERO, ONE];
    const a = e.a && go(e.a), b = e.b && go(e.b);
    if (!a || (e.b && !b)) return null;
    switch (e.t) {
      case "+": return P.add(a, b);
      case "-": return P.sub(a, b);
      case "neg": return a.map(neg);
      case "pct": return a.map((x) => div(x, parseQ("100")));
      case "*": return a.length + b.length > 60 ? null : P.mul(a, b);
      case "/": if (b.length > 1) return null; if (isZero(b[0])) problem("This divides by zero, and that has no answer."); return a.map((x) => div(x, b[0]));
      case "^": { if (b.length > 1 || b[0].d !== 1n) return null; const k = Number(b[0].n); if (k < 0) return a.length === 1 && !isZero(a[0]) && k > -40 ? [powQ(a[0], k)] : null; if (k > 40 || (a.length - 1) * k > 40) return null; let r = [ONE]; for (let i = 0; i < k; i++) r = P.mul(r, a); return r; }
      default: return null;
    }
  };
  const c = go(tree);
  return c && { name: used[0] ?? "x", c };
}
