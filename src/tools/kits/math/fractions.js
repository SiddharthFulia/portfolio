// Fractions, common divisors and prime numbers, all exact.
import { circle, h, line, picture, rect, text } from "./draw.js";
import { plainNumber, splitNumbers } from "../../parts/numbers.js";
import { add, decimal, div, gcd, mixed, mul, parseQ, str, sub, toNumber } from "./rational.js";
import { count, list, problem, raised, show } from "./say.js";

/** Numbered steps: [title, formula]. */
export const steps = (rows) => h("ol", { className: "ma-steps" }, rows.filter(Boolean).map(([title, formula], i) => h("li", { key: i }, h("p", null, title && h("span", null, `${title} `), h("b", null, formula)))));

/** Bars cut into as many pieces as the lower number says. */
function pieces(rows) {
  const top = Math.max(1, ...rows.map(([, q]) => Math.ceil(Math.abs(toNumber(q)))));
  return picture(rows.map(([name, q]) => `${name} ${str(q)}`).join(", "), rows.length * 54 + 4, (w) => rows.map(([name, q, hue], k) => {
    const v = Math.abs(toNumber(q)), L = 74, one = (w - L - 2) / top, y = k * 54 + 6, d = Number(q.d), cut = d <= 60 && one / d > 3;
    return [
      text(0, y + 19, name, { anchor: "start" }),
      Array.from({ length: Math.max(1, Math.ceil(v)) }, (_, i) => rect(L + i * one + 1, y, one - 3, 38, "soft", { rx: 7 })),
      Array.from({ length: Math.ceil(v) }, (_, i) => rect(L + i * one + 1, y, (one - 3) * Math.min(1, v - i), 38, "fill", { rx: 7, style: { fill: hue } })),
      cut && Array.from({ length: Math.max(1, Math.ceil(v)) }, (_, i) => Array.from({ length: d - 1 }, (_, j) => line(L + i * one + 1 + ((one - 3) * (j + 1)) / d, y, L + i * one + 1 + ((one - 3) * (j + 1)) / d, y + 38, "thin", { style: { stroke: "var(--surface-1)", strokeWidth: 2 } }))),
    ];
  }));
}

const SIGN = { add: "+", sub: "\u2212", mul: "\u00d7", div: "\u00f7" }, DO = { add, sub, mul, div };
const HOW = "Write a fraction, for example 3/4, 1 1/2 or 0.125.";

export const fractionCalculator = {
  kind: "form",
  fields: [
    { id: "a", label: "First fraction", type: "text", number: true, default: "1 1/2", placeholder: "1 1/2", hint: "3/4, 1 1/2 and 0.125 all work" },
    { id: "op", label: "Do what?", type: "choice", options: [["add", "+"], ["sub", "\u2212"], ["mul", "\u00d7"], ["div", "\u00f7"]] },
    { id: "b", label: "Second fraction", type: "text", number: true, default: "2/3", placeholder: "2/3" },
  ],
  compute({ a: ta, op, b: tb }) {
    const a = parseQ(ta);
    if (!a) problem(HOW);
    const b = parseQ(tb);
    if (!b) problem(HOW);
    if (op === "div" && b.n === 0n) problem("Nothing can be divided by zero. Write another second fraction.");
    const r = DO[op](a, b), common = (a.d * b.d) / gcd(a.d, b.d), up = (q) => `${(q.n * common) / q.d}/${common}`, dec = decimal(r, 40);
    const way = op === "add" || op === "sub"
      ? [["As one fraction each:", `${str(a)} and ${str(b)}`], a.d !== b.d && ["With the same lower number:", `${up(a)} and ${up(b)}`], [op === "add" ? "Add the upper numbers:" : "Subtract the upper numbers:", `${(a.n * common) / a.d} ${SIGN[op]} ${(b.n * common) / b.d} = ${(a.n * common) / a.d + (op === "add" ? 1n : -1n) * ((b.n * common) / b.d)}, so ${(a.n * common) / a.d + (op === "add" ? 1n : -1n) * ((b.n * common) / b.d)}/${common}`]]
      : [["As one fraction each:", `${str(a)} and ${str(b)}`], op === "div" && ["Turn the second one over:", `${b.d}/${b.n}`], ["Upper times upper, lower times lower:", op === "div" ? `${a.n * b.d}/${a.d * b.n}` : `${a.n * b.n}/${a.d * b.d}`]];
    const few = [a, b, r].every((q) => Math.abs(toNumber(q)) <= 12);
    return {
      big: { label: `${mixed(a)} ${SIGN[op]} ${mixed(b)}`, value: mixed(r), note: `${str(r) === mixed(r) ? "" : `${str(r)}, `}as a decimal ${dec.text}${dec.cut ? "..." : ""}` },
      picture: few ? pieces([["First", a, "var(--cat-eng)"], ["Second", b, "var(--cat-sim)"], ["Result", r]]) : undefined,
      node: steps([...way, ["Made as simple as it gets:", mixed(r)]]),
    };
  },
};

export const decimalToFraction = {
  kind: "form",
  fields: [{ id: "a", label: "Decimal, percentage or fraction", type: "text", number: true, default: "0.375", wide: true, hint: "0.(3) means 0.3333 and so on. 18/24 is made as simple as it gets." }],
  compute: ({ a }) => oneFraction(parseQ(a) ?? problem("Write a number, for example 0.375, 0.(3), 37.5% or 18/24."), a),
};
function oneFraction(q, written) {
  const dec = decimal(q, 60);
  return {
    big: { label: `${String(written).trim()} is`, value: str(q), note: str(q) === mixed(q) ? "in its simplest form" : `or ${mixed(q)}` },
    picture: Math.abs(toNumber(q)) <= 12 ? pieces([["Size", q]]) : undefined,
    rows: [["Mixed number", mixed(q)], ["Decimal", `${dec.text}${dec.cut ? "..." : ""}`, dec.repeats ? "the digits in brackets repeat for ever" : undefined], ["Percent", `${show(toNumber(q) * 100)}%`]],
  };
}

export function factors(n) {
  const out = new Map(), put = (p) => out.set(p, (out.get(p) ?? 0) + 1);
  for (let p = 2n; p < 1000n && p * p <= n; p += p === 2n ? 1n : 2n) while (n % p === 0n) { put(p); n /= p; }
  const split = (m) => { if (m === 1n) return; if (isPrime(m)) { put(m); return; } const d = rho(m); split(d); split(m / d); };
  split(n);
  return [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}
const powMod = (b, e, m) => { let r = 1n; b %= m; while (e) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; };
const WITNESS = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
/** Certain, not probable, for everything this page lets in (these twelve are enough up to 3 x 10^24). */
export function isPrime(n) {
  if (n < 2n) return false;
  for (const p of WITNESS) if (n % p === 0n) return n === p;
  let d = n - 1n, s = 0;
  while (!(d & 1n)) { d >>= 1n; s++; }
  return WITNESS.every((a) => { let x = powMod(a, d, n); if (x === 1n || x === n - 1n) return true; for (let i = 1; i < s; i++) { x = (x * x) % n; if (x === n - 1n) return true; } return false; });
}
function rho(n) {
  for (let c = 1n; ; c++) {
    let x = 2n, y = 2n, d = 1n;
    const f = (v) => (v * v + c) % n;
    while (d === 1n) {
      let k = 1n; const [sx, sy] = [x, y];
      for (let i = 0; i < 64; i++) { x = f(x); y = f(f(y)); k = (k * (x > y ? x - y : y - x)) % n; }
      d = gcd(k, n);
      if (d === n) { x = sx; y = sy; d = 1n; while (d === 1n) { x = f(x); y = f(f(y)); d = gcd(x > y ? x - y : y - x, n); } }
    }
    if (d !== n) return d;
  }
}
export const factorWords = (list) => list.map(([p, k]) => (k > 1 ? `${p}${raised(k)}` : p)).join(" × ") || "1";

const grouped = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export function wholeNumber(text, sentence, digits = 20) {
  const s = plainNumber(text).replace(/\.0*$/, "");
  if (!/^\+?\d+$/.test(s) || s.replace(/^\+?0*/, "").length > digits) problem(sentence);
  return BigInt(s.replace("+", ""));
}

export const primeFactors = {
  kind: "form",
  fields: [{ id: "n", label: "Whole number", type: "number", default: "360", hint: "Up to 20 digits", wide: true }],
  compute({ n: typed }) {
    const n = wholeNumber(typed, "Write a whole number of at most 20 digits, for example 360.");
    if (n < 2n) return { big: { label: `${n}`, value: "Not prime", note: n ? "1 has only one divisor, a prime number has exactly two" : "0 can be divided by every number" }, rows: [["Next prime", "2"]] };
    const f = factors(n), prime = f.length === 1 && f[0][1] === 1;
    const divisors = f.reduce((d, [, k]) => d * (k + 1), 1), sum = f.reduce((s, [p, k]) => (s * (p ** BigInt(k + 1) - 1n)) / (p - 1n), 1n);
    let all = [1n];
    if (divisors <= 400) { for (const [p, k] of f) all = all.flatMap((d) => Array.from({ length: k + 1 }, (_, i) => d * p ** BigInt(i))); all.sort((a, b) => (a < b ? -1 : 1)); }
    let up = n + 1n, down = n - 1n;
    while (!isPrime(up)) up++;
    while (down > 1n && !isPrime(down)) down--;
    return {
      big: { label: `${grouped(n)} ${prime ? "is" : "is not prime. It is"}`, value: prime ? "A prime number" : factorWords(f), copy: prime ? `${n} is a prime number` : f.map(([p, k]) => (k > 1 ? `${p}^${k}` : p)).join(" * "), note: prime ? "only 1 and the number itself divide it" : `${count(divisors, "number divides", "numbers divide")} it without a rest` },
      picture: prime ? undefined : tree(n, f),
      rows: [["Sum of its divisors", grouped(sum)], ["Prime before", down > 1n ? grouped(down) : "none"], ["Prime after", grouped(up)]],
      node: divisors <= 400 ? h("div", null, h("p", { className: "tl-label" }, `All ${divisors} divisors`), h("p", { className: "ma-nums" }, all.map(grouped).join("  "))) : undefined,
    };
  },
};
/** The number, split again and again until only primes are left. */
function tree(n, f) {
  const primes = f.flatMap(([p, k]) => Array(k).fill(p)), deep = primes.length;
  if (deep > 14) return undefined;
  return picture(`${n} split into ${primes.join(", ")}`, deep * 46 + 16, (w) => {
    const stepX = Math.min(64, (w - 160) / Math.max(1, deep)), out = [];
    let rest = n, x = Math.max(70, w / 2 - ((deep - 1) * stepX) / 2), y = 22;
    primes.forEach((p, i) => {
      if (i === deep - 1) { out.push(circle(x, y, 17, "fill"), text(x, y, String(p), { cls: "on", key: `a${i}` })); if (String(p).length > 4) out.splice(-2, 2, text(x, y, String(p), { cls: "tb", style: { fill: "var(--accent)" } })); return; }
      const lx = x - Math.min(60, stepX), ly = y + 46, rx = x + stepX;
      out.push(line(x, y + 12, lx + 6, ly - 15, "thin"), line(x, y + 12, rx - 4, ly - 13, "thin"), text(x, y, grouped(rest)));
      out.push(...(String(p).length > 4 ? [text(lx, ly, String(p), { style: { fill: "var(--accent)" } })] : [circle(lx, ly, 17, "fill"), text(lx, ly, String(p), { cls: "on" })]));
      rest /= p; x = rx; y = ly;
    });
    return out;
  });
}

export const gcdAndLcm = {
  kind: "form",
  fields: [{ id: "list", label: "Whole numbers", type: "text", default: "84, 120", wide: true, hint: "Two or more, with a comma or a space between them" }],
  compute({ list: typed }) {
    const words = splitNumbers(typed);
    if (words.length < 2 || words.length > 20) problem("Write two or more whole numbers, for example 84, 120.");
    const ns = words.map((s) => wholeNumber(s, `“${s.slice(0, 30)}” is not a whole number above zero with at most 18 digits.`, 18));
    if (ns.includes(0n)) problem("Zero has no smallest common multiple with other numbers. Take it out of the list.");
    const g = ns.reduce(gcd), l = ns.reduce((a, b) => (a / gcd(a, b)) * b);
    if (String(l).length > 200) problem("The smallest common multiple has more than 200 digits. Use fewer or smaller numbers.");
    const fs = ns.map(factors);
    const way = [];
    if (ns.length === 2) { let [a, b] = ns[0] > ns[1] ? ns : [ns[1], ns[0]]; while (b && way.length < 60) { way.push([`${way.length ? "Then" : "Divide the larger by the smaller:"}`, `${grouped(a)} = ${a / b} × ${grouped(b)} + ${grouped(a % b)}`]); [a, b] = [b, a % b]; } way.push(["The last divisor is the answer:", grouped(g)]); }
    return {
      big: { label: "Greatest common divisor", value: grouped(g), note: `${g === 1n ? "they have no divisor in common except 1" : `the largest number that divides ${list(ns.length > 4 ? ["all of them"] : ns.map(grouped))}`}` },
      picture: ns.length === 2 ? venn(ns, fs, g) : undefined,
      rows: [["Smallest common multiple", grouped(l)], ...ns.slice(0, 20).map((n, i) => [grouped(n), factorWords(fs[i])])],
      node: way.length ? steps(way) : undefined,
    };
  },
};
/** Two circles with the prime factors; what both have lies in the middle. */
function venn(ns, fs, g) {
  const bag = (f) => f.flatMap(([p, k]) => Array(k).fill(p)), both = bag(factors(g)), take = (f) => { const rest = bag(f); both.forEach((p) => rest.splice(rest.indexOf(p), 1)); return rest; };
  const [a, b] = [take(fs[0]), take(fs[1])], cols = (l) => { const s = l.map(String); return s.length > 4 ? [s.slice(0, Math.ceil(s.length / 2)).join("  "), s.slice(Math.ceil(s.length / 2)).join("  ")] : [s.join("  ")]; };
  if ([a, b, both].some((l) => l.join("  ").length > 24)) return undefined;
  return picture(`Prime factors: only the first ${a.join(", ") || "none"}, both ${both.join(", ") || "none"}, only the second ${b.join(", ") || "none"}`, 210, (w) => {
    const r = Math.min(92, w / 3.6), cx = w / 2, off = r * 0.62, y = 112, put = (l, x) => cols(l).map((s, i, all) => text(x, y + (i - (all.length - 1) / 2) * 22, s || (l === both ? "1" : "")));
    return [circle(cx - off, y, r, "shape"), circle(cx + off, y, r, "shape", { style: { fill: "color-mix(in srgb, var(--cat-eng) 16%, transparent)", stroke: "var(--cat-eng)" } }), text(cx - off - r * 0.3, 10, grouped(ns[0]), { cls: "tb" }), text(cx + off + r * 0.3, 10, grouped(ns[1]), { cls: "tb" }), ...put(a, cx - off - r * 0.42), ...put(both, cx), ...put(b, cx + off + r * 0.42)];
  });
}
