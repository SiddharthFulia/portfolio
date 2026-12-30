// Rounding, notation, powers, logarithms, counting and sequences.
import { latin, plainNumber } from "../../parts/numbers.js";
import { arc, circle, graph, h, line, path, picture, rect, text } from "./draw.js";
import { isPrime } from "./fractions.js";
import { decimal, parseQ, toNumber } from "./rational.js";
import { count, need, noted, num, problem, raised, show } from "./say.js";

const grouped = (s) => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const abs = (b) => (b < 0n ? -b : b);

// ── Rounding, on the digits themselves ─────────────────────────
/** q as a whole number of steps, by one of the usual rules. */
function roundTo(q, step, how) {
  const n = q.n * step.d, d = q.d * step.n, neg = n < 0n, a = abs(n), low = a / d, rest = a % d;
  if (rest === 0n) return neg ? -low : low;
  const twice = rest * 2n, up = { half: twice >= d, even: twice > d || (twice === d && low % 2n === 1n), up: !neg, down: neg, cut: false }[how];
  const v = up ? low + 1n : low;
  return neg ? -v : v;
}
const digitsOf = (q) => { let e = 0; const a = { n: abs(q.n), d: q.d }; if (!a.n) return 0; while (a.n >= 10n ** BigInt(e + 1) * a.d) e++; if (e === 0) while (a.n * 10n ** BigInt(-e) < a.d) e--; return e; };
const plainDecimal = (n, places) => { const s = String(abs(n)).padStart(places + 1, "0"); return `${n < 0n ? "-" : ""}${grouped(s.slice(0, s.length - places))}${places ? `.${s.slice(s.length - places)}` : ""}`; };

export const roundNumbers = {
  kind: "form",
  fields: [
    { id: "x", label: "Number", type: "number", default: "1234.5678", min: -1 },
    { id: "to", label: "Round to", type: "choice", options: [["places", "Decimals"], ["figures", "Significant digits"], ["step", "Nearest step"]] },
    { id: "places", label: "Decimals", type: "slider", min: 0, max: 12, default: 2, when: (v) => v.to === "places" },
    { id: "figures", label: "Significant digits", type: "slider", min: 1, max: 15, default: 3, when: (v) => v.to === "figures" },
    { id: "step", label: "Nearest", type: "number", default: "0.05", hint: "0.05 for cash, 5 for prices, 1000 for thousands", when: (v) => v.to === "step" },
    { id: "how", label: "Rule", type: "choice", wide: true, options: [["half", "Usual"], ["even", "To even"], ["up", "Up"], ["down", "Down"], ["cut", "Cut off"]] },
  ],
  compute({ x, to, places, figures, step: s, how }) {
    const q = parseQ(String(x).replace(/[\s_']/g, ""));
    if (!q) problem("Write the number to round, for example 1234.5678.");
    let step, tens;
    if (to === "step") { step = parseQ(s); if (!step || step.n <= 0n) problem("Write the step to round to, for example 0.05."); const d = decimal(step, 30); if (d.repeats || d.cut) problem("Write the step as a decimal, for example 0.05."); tens = (d.text.split(".")[1] ?? "").length; } else {
      tens = to === "places" ? places : figures - 1 - digitsOf(q);
      step = tens >= 0 ? { n: 1n, d: 10n ** BigInt(tens) } : { n: 10n ** BigInt(-tens), d: 1n };
    }
    const RULES = [["half", "Usual", "a half goes away from zero"], ["even", "To even", "a half goes to the even digit, as banks do"], ["up", "Up"], ["down", "Down"], ["cut", "Cut off"]];
    const say = (rule) => { const k = roundTo(q, step, rule), dec = Math.max(0, tens); return plainDecimal((k * step.n * 10n ** BigInt(dec)) / step.d, dec); };
    const value = say(how), stepWords = to === "step" ? decimal(step).text : tens >= 0 ? plainDecimal(1n, tens) : grouped(10n ** BigInt(-tens));
    const low = roundTo(q, step, "down"), at = toNumber(q) / toNumber(step) - Number(low), k = roundTo(q, step, how), exact = q.n * step.d % (q.d * step.n) === 0n;
    const word = (n) => plainDecimal((n * step.n * 10n ** BigInt(Math.max(0, tens))) / step.d, Math.max(0, tens));
    return {
      big: { label: "Rounded", value, note: exact ? "nothing to round, the number is exact already" : `to the nearest ${stepWords}` },
      picture: exact || value.length > 14 ? undefined : picture(`${x} lies between ${word(low)} and ${word(low + 1n)}`, 108, (w) => {
        const L = 46, R = w - 46, X = L + (R - L) * Math.max(0, Math.min(1, at)), up = k === low + 1n;
        return [line(L, 62, R, 62, "thin"), line((L + R) / 2, 54, (L + R) / 2, 70, "dash"), line(L, 52, L, 72, "thin"), line(R, 52, R, 72, "thin"), path(`M${X} 52Q${(X + (up ? R : L)) / 2} 16 ${up ? R - 3 : L + 3} 46`, "ink"), circle(X, 62, 6, "dot"), circle(up ? R : L, 62, 7, "fill"), text(L, 92, word(low), { cls: up ? "t2" : "t" }), text(R, 92, word(low + 1n), { cls: up ? "t" : "t2" }), text((L + R) / 2, 92, "half way", { cls: "t2" })];
      }),
      rows: RULES.map(([id, name, more]) => [name, say(id), more]),
    };
  },
};

// ── Very large and very small ──────────────────────────────────
const PREFIX = { 30: "quetta", 27: "ronna", 24: "yotta", 21: "zetta", 18: "exa", 15: "peta", 12: "tera", 9: "giga", 6: "mega", 3: "kilo", 0: "", "-3": "milli", "-6": "micro", "-9": "nano", "-12": "pico", "-15": "femto", "-18": "atto", "-21": "zepto", "-24": "yocto", "-27": "ronto", "-30": "quecto" };
const NAMES = ["thousand", "million", "billion", "trillion", "quadrillion", "quintillion", "sextillion", "septillion", "octillion", "nonillion", "decillion"];

export const scientificNotation = {
  kind: "form",
  fields: [{ id: "x", label: "Number", type: "text", number: true, default: "0.0000456", wide: true, hint: "Both ways: 299792458, 4.56e-5, 6.022 x 10^23 or 5 × 10³" }],
  compute({ x }) {
    const LOW = /[\u2070\u00b9\u00b2\u00b3\u2074-\u2079\u207b]+/g, down = (s) => [...s].map((c) => ({ "\u207b": "-", "\u00b9": 1, "\u00b2": 2, "\u00b3": 3 }[c] ?? c.charCodeAt(0) - 0x2070)).join("");
    const s = plainNumber(latin(x).trim().replace(/(?<=10)([\u2070\u00b9\u00b2\u00b3\u2074-\u2079\u207b]+)/, (m) => `^${m}`).replace(LOW, down).replace(/[\s_]/g, "").replace(/^([-+]?)10\^/, "$11x10^").replace(/[x\u00d7*\u00b7]10\^?\(?([-+]?\d+)\)?$/i, "e$1"));
    const m = s.match(/^([-+]?)(\d*)\.?(\d*)(?:e([-+]?\d{1,4}))?$/i);
    if (!m || (!m[2] && !m[3])) problem("Write a number, for example 0.0000456, 4.56e-5 or 6.022 x 10^23.");
    const all = `${m[2]}${m[3]}`, digits = all.replace(/^0+/, ""), sign = m[1] === "-" ? "-" : "";
    if (digits.length > 60) problem("Only up to 60 digits, please.");
    if (!digits) return { big: { label: "Scientific notation", value: "0" } };
    const e = Number(m[4] ?? 0) + m[2].length - (all.length - digits.length) - 1;
    if (Math.abs(e) > 400) problem("Powers of ten between -400 and 400 are enough for this page.");
    const kept = digits.replace(/0+$/, "") || "0", mant = (n) => { const t = kept.padEnd(n, "0"); return t.length > n ? `${t.slice(0, n)}.${t.slice(n)}` : t; };
    const eng = Math.floor(e / 3) * 3, plain = e >= 0 ? `${grouped(digits.slice(0, e + 1).padEnd(e + 1, "0"))}${digits.slice(e + 1).replace(/0+$/, "") ? `.${digits.slice(e + 1).replace(/0+$/, "")}` : ""}` : `0.${"0".repeat(-e - 1)}${kept}`;
    const name = e >= 3 && e < 36 ? `${sign}${mant(e % 3 + 1)} ${NAMES[Math.floor(e / 3) - 1]}` : null;
    return {
      big: { label: "Scientific notation", value: `${sign}${mant(1)} × 10${raised(e)}`, copy: `${sign}${mant(1)}e${e}`, note: `${e >= 0 ? "the point moves" : "the point moves back"} ${count(Math.abs(e), "place")}` },
      picture: picture(`10 to the power ${e} on a scale from 10 to the -30 to 10 to the 30`, 92, (w) => { const X = (v) => 22 + ((v + 30) / 60) * (w - 44), at = X(Math.max(-30, Math.min(30, e))), marks = w > 460 ? [-30, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30] : [-30, -15, 0, 15, 30]; return [line(X(-30), 48, X(30), 48, "thin"), Array.from({ length: 21 }, (_, i) => line(X(i * 3 - 30), 44, X(i * 3 - 30), 52, "thin")), marks.map((v) => text(X(v), 72, `10${raised(v)}`, { cls: "t2" })), line(X(0), 48, at, 48, "ink", { strokeWidth: 6 }), circle(at, 48, 8, "dot"), text(Math.max(40, Math.min(w - 40, at)), 20, PREFIX[eng] || (eng === 0 ? "ones" : `10${raised(e)}`))]; }),
      rows: [["As it is written out", `${sign}${plain}`], ["E notation", `${sign}${mant(1)}e${e}`], ["Engineering", `${sign}${mant(e - eng + 1)} × 10${raised(eng)}`, PREFIX[eng] ? `the prefix is ${PREFIX[eng]}` : undefined], name && ["In words", name]].filter(Boolean),
    };
  },
};

// ── Powers, roots, logarithms ──────────────────────────────────
export const powersAndRoots = {
  kind: "form",
  fields: [
    { id: "what", label: "What do you want?", type: "choice", wide: true, options: [["power", "Power"], ["root", "Root"]] },
    { id: "x", label: "Number", type: "number", default: "72", min: -1 },
    { id: "n", label: "Exponent or root", type: "number", default: "2", min: -1, hint: "2 for the square, 3 for the cube" },
  ],
  compute({ what, x: tx, n: tn }) {
    const q = parseQ(String(tx).replace(/[\s_']/g, "")), x = num(tx), n = need(tn, "Write the exponent, for example 2.", { min: -5000, max: 5000 });
    if (!q || Number.isNaN(x)) problem("Write the number, for example 72.");
    const nice = (v) => graph({ label: `The curve of x to the power ${show(v, 4)}`, height: 250, x: [x < 0 ? -Math.abs(x) * 1.4 : 0, Math.abs(x) * 1.4 || 2], zero: true, series: [{ f: (t) => t ** v }], marks: [{ x, y: x ** v, label: `${show(x, 5)} : ${show(x ** v, 6)}` }] });
    if (what === "power") {
      if (x === 0 && n < 0) problem("Zero has no negative power: that would divide by zero.");
      if (x < 0 && !Number.isInteger(n)) problem("A negative number has no real power with a broken exponent. Write a whole exponent.");
      const label = `${show(x)} to the power ${show(n)}`;
      if (Number.isInteger(n) && q.d === 1n && n >= 0) {
        const long = Math.log10(Math.abs(x) || 1) * n;
        if (long > 3000) problem(`The result has about ${show(Math.floor(long) + 1, 6)} digits. Up to 3,000 can be shown.`);
        const r = q.n ** BigInt(n), s = String(r);
        return { big: { label, value: s.length > 24 ? `${s.replace("-", "").length} digits` : grouped(s), copy: s, note: s.length > 24 ? `about ${show(x ** n, 8)}` : undefined }, text: s.length > 24 ? s : undefined, label: "All of it", picture: s.length < 14 && n >= 1 && Math.abs(x) >= 1 ? nice(n) : undefined };
      }
      const r = x ** n;
      if (!Number.isFinite(r) || (r === 0 && x !== 0)) problem("The result is too far from anything that can be written here. Use a smaller exponent.");
      return { big: { label, value: show(r, 14), note: noted("", r, 14) }, picture: Math.abs(n) <= 12 && Math.abs(x) >= 0.1 && Math.abs(x) <= 1e4 && n > 0 ? nice(n) : undefined };
    }
    if (n === 0) problem("There is no zeroth root. Write 2 for the square root.");
    if (x === 0 && n < 0) problem("Zero has no root with a negative number: that would divide by zero.");
    const odd = Number.isInteger(n) && Math.abs(n) % 2 === 1, name = n === 2 ? "Square root" : n === 3 ? "Cube root" : `Root ${show(n)}`;
    if (x < 0 && !odd) return { big: { label: `${name} of ${show(x)}`, value: "No real number", note: n === 2 ? `with imaginary numbers: ${show(Math.sqrt(-x), 12)}i` : "an even root of a negative number does not exist among the real numbers" } };
    let r = n === 2 ? Math.sqrt(x) : n === 3 ? Math.cbrt(x) : Math.sign(x) * Math.abs(x) ** (1 / n);
    const k = Math.round(r);
    if (Number.isInteger(n) && n > 0 && q.d === 1n && Math.abs(k) < 1e15 && n <= 200 && BigInt(k) ** BigInt(n) === q.n) r = k;
    const surd = Number.isInteger(n) && n > 1 && n <= 20 && q.d === 1n && Math.abs(x) < 1e12 && r !== k ? pullOut(abs(q.n), BigInt(n)) : null;
    const sign = n === 2 ? "√" : `${raised(n)}√`;
    return {
      big: { label: `${name} of ${show(x)}`, value: show(r, 14), note: r === k && Number.isInteger(n) ? "exactly" : surd && surd[0] > 1n ? `exactly ${x < 0 ? "-" : ""}${surd[0]}${sign}${surd[1]}` : noted("", r, 14) },
      picture: n > 0 && n <= 12 && x > 0 ? graph({ label: `The curve of root ${show(n)}`, height: 250, x: [0, x * 1.4], zero: true, series: [{ f: (t) => t ** (1 / n) }], marks: [{ x, y: r, below: true, label: `${show(x, 5)} : ${show(r, 6)}` }] }) : undefined,
      rows: [["Checked", `${show(r, 8)}${Number.isInteger(n) ? raised(n) : ` ^ ${show(n)}`} = ${show(r ** n, 10)}`]],
    };
  },
};
/** 72 -> 6 and 2: the largest square (or cube …) that can leave the root. */
function pullOut(x, n) {
  let out = 1n, rest = x;
  for (let p = 2n; p ** n <= rest && p < 20000n; p++) while (rest % p ** n === 0n) { rest /= p ** n; out *= p; }
  return [out, rest];
}

export const logarithmCalculator = {
  kind: "form",
  fields: [
    { id: "x", label: "Number", type: "number", default: "1000" },
    { id: "base", label: "Base", type: "choice", options: [["10", "10"], ["e", "e"], ["2", "2"], ["own", "Own"]] },
    { id: "own", label: "Your base", type: "number", default: "5", when: (v) => v.base === "own" },
  ],
  compute({ x: tx, base, own }) {
    const x = need(tx, "Only numbers above zero have a logarithm. Write one, for example 1000.", { above: 0 });
    const b = base === "own" ? need(own, "The base has to be above zero and not 1, for example 5.", { above: 0 }) : base === "e" ? Math.E : Number(base);
    if (b === 1) problem("The base can't be 1: every power of 1 is 1.");
    let v = b === 10 ? Math.log10(x) : b === 2 ? Math.log2(x) : Math.log(x) / Math.log(b);
    if (Math.abs(v - Math.round(v)) < 1e-12 && Math.abs(b ** Math.round(v) - x) <= x * 1e-12) v = Math.round(v);
    const name = base === "e" ? "e" : show(b);
    return {
      big: { label: base === "e" ? `Natural logarithm of ${show(x)}` : `Logarithm of ${show(x)} to the base ${name}`, value: show(v, 14), note: noted(`${name} to the power ${show(v, 6)} is ${show(x)}`, v, 14) },
      picture: graph({ label: `The curve of the logarithm to the base ${name}`, height: 250, x: [0, Math.max(x * 1.3, 2)], y: x > 1e-3 ? undefined : [v * 1.2, 1], series: [{ f: (t) => (t > 0 ? Math.log(t) / Math.log(b) : NaN) }], marks: [{ x, y: v, below: true, label: `${show(x, 5)} : ${show(v, 5)}` }] }),
      rows: [["Base 10, log", show(Math.log10(x), 12)], ["Base e, ln", show(Math.log(x), 12)], ["Base 2, lb", show(Math.log2(x), 12)]],
    };
  },
};

// ── How many ways ──────────────────────────────────────────────
const product = (from, to) => { let r = 1n; for (let i = from; i <= to; i++) r *= BigInt(i); return r; };
export const choose = (n, k) => { if (k < 0 || k > n) return 0n; k = Math.min(k, n - k); let r = 1n; for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i); return r; };

export const permutationsAndCombinations = {
  kind: "form",
  fields: [
    { id: "n", label: "Things there are", type: "number", default: "5" },
    { id: "k", label: "Things you take", type: "number", default: "3" },
    { id: "order", label: "The order matters", type: "switch", hint: "ABC and CBA count as two" },
    { id: "again", label: "The same thing may be taken again", type: "switch" },
  ],
  compute({ n: tn, k: tk, order, again }) {
    const whole = (v, s) => { const x = need(v, s, { min: 0, max: 2000 }); if (!Number.isInteger(x)) problem(s); return x; };
    const n = whole(tn, "Write how many things there are, a whole number up to 2,000."), k = whole(tk, "Write how many are taken, a whole number up to 2,000.");
    const ways = (o, a) => (o ? (a ? BigInt(n) ** BigInt(k) : k > n ? 0n : product(n - k + 1, n)) : a ? (n === 0 ? (k ? 0n : 1n) : choose(n + k - 1, k)) : choose(n, k));
    const r = ways(order, again), s = String(r), big = (v) => { const t = String(v); return t.length > 21 ? `${t[0]}.${t.slice(1, 6)}e${t.length - 1}` : grouped(t); };
    const formula = order ? (again ? `${n}${raised(k)}` : `${n}! / (${n} - ${k})!`) : again ? `(${n} + ${k} - 1)! / (${k}! × (${n} - 1)!)` : `${n}! / (${k}! × (${n} - ${k})!)`;
    const few = n <= 10 && k > 0 && k <= 6 && r > 0n && r <= 252n;
    return {
      big: { label: order ? "Arrangements" : "Selections", value: big(r), copy: s, note: k > n && !again ? undefined : formula },
      picture: r > 0n && k > 0 ? places(n, k, order, again, r) : undefined,
      rows: [["Order matters, no repeats", big(ways(true, false)), "permutations"], ["Order matters, repeats", big(ways(true, true)), "a code of digits"], ["Any order, no repeats", big(ways(false, false)), "combinations"], ["Any order, repeats", big(ways(false, true)), "scoops of ice cream"]],
      node: few ? h("div", null, h("p", { className: "tl-label" }, "All of them"), h("p", { className: "ma-nums", "data-mono": true }, every(n, k, order, again).join("  "))) : undefined,
      note: k > n && !again ? "You take more than there is, so without repeats there is no way to do it." : undefined,
    };
  },
};
/** A box for each thing taken, with the choices there are for it. In any order the orders of one hand are taken out again. */
function places(n, k, order, again, r) {
  const shown = Math.min(k, 6), cut = k > shown, m = again && !order ? n + k - 1 : n, value = (i) => (order && again ? n : m - i), at = (i) => (cut && i === shown - 1 ? k - 1 : i), short = (v) => { const t = String(v); return t.length > 15 ? `${t[0]}.${t.slice(1, 4)}e${t.length - 1}` : grouped(t); };
  const all = order ? r : product(m - k + 1, m), orders = product(1, k);
  return picture(`${Array.from({ length: shown }, (_, i) => value(at(i))).join(" times ")}${order ? "" : `, divided by ${orders}`} is ${r}`, order ? 116 : 150, (w) => {
    const gap = 26, one = Math.min(64, (w - gap * (shown - 1)) / shown), long = one * shown + gap * (shown - 1), L = (w - long) / 2, x = (i) => L + i * (one + gap);
    return [
      Array.from({ length: shown }, (_, i) => [rect(x(i), 24, one, 52, "tint", { rx: 12, style: { stroke: "var(--accent)", strokeWidth: 1.5 } }), text(x(i) + one / 2, 50.5, String(value(at(i))), { cls: one > 40 && String(m).length < 4 ? "tb" : "in" }), text(x(i) + one / 2, 10, `${at(i) + 1}.`, { cls: "t2" }), i < shown - 1 && text(x(i) + one + gap / 2, 50, cut && i === shown - 2 ? "…" : "×", { cls: "t" })]),
      order ? text(w / 2, 100, "choices for each place", { cls: "t2" }) : [text(w / 2, 100, `${short(all)} in a row, and each hand of ${k} comes ${orders === 1n ? "once" : `${short(orders)} times`}`.length * 6.6 > w ? `${short(all)} in a row, each hand ${short(orders)} times` : `${short(all)} in a row, and each hand of ${k} comes ${orders === 1n ? "once" : `${short(orders)} times`}`, { cls: "t2" }), text(w / 2, 130, `${short(all)} / ${short(orders)} = ${short(r)}`, { cls: "t" })],
    ];
  }, { max: 560 });
}
function every(n, k, order, again) {
  const out = [], go = (word, from, used) => {
    if (word.length === k) { out.push(word); return; }
    for (let i = order ? 0 : from; i < n; i++) if (again || !used.includes(i)) go(word + String.fromCharCode(65 + i), again ? i : i + 1, [...used, i]);
  };
  go("", 0, []);
  return out;
}

// ── Sequences ──────────────────────────────────────────────────
const SEQUENCES = {
  fibonacci: ["Fibonacci numbers", "each is the sum of the two before it", (n) => { const a = [0n, 1n]; while (a.length < n) a.push(a.at(-1) + a.at(-2)); return a.slice(0, n); }],
  primes: ["Prime numbers", "only 1 and the number itself divide them", (n) => { const a = []; for (let i = 2n; a.length < n; i++) if (isPrime(i)) a.push(i); return a; }],
  squares: ["Square numbers", "n × n", (n) => Array.from({ length: n }, (_, i) => BigInt(i + 1) ** 2n)],
  cubes: ["Cube numbers", "n × n × n", (n) => Array.from({ length: n }, (_, i) => BigInt(i + 1) ** 3n)],
  triangular: ["Triangular numbers", "1, 1 + 2, 1 + 2 + 3 and so on: n × (n + 1) / 2", (n) => Array.from({ length: n }, (_, i) => (BigInt(i + 1) * BigInt(i + 2)) / 2n)],
  factorials: ["Factorials", "1 × 2 × 3 and so on up to n", (n) => { let r = 1n; return Array.from({ length: n }, (_, i) => (r *= BigInt(i + 1))); }],
  two: ["Powers of two", "each is twice the one before", (n) => Array.from({ length: n }, (_, i) => 2n ** BigInt(i))],
};
export const numberSequences = {
  kind: "form",
  fields: [
    { id: "kind", label: "Sequence", type: "choice", wide: true, options: [...Object.entries(SEQUENCES).map(([k, v]) => [k, v[0]]), ["add", "Add the same number each time"], ["times", "Multiply by the same number each time"]] },
    { id: "start", label: "Starts with", type: "number", default: "3", min: -1, when: (v) => ["add", "times"].includes(v.kind) },
    { id: "step", label: "Step or factor", type: "number", default: "4", min: -1, when: (v) => ["add", "times"].includes(v.kind) },
    { id: "n", label: "How many", type: "slider", min: 2, max: 200, default: 12 },
  ],
  compute({ kind, start, step, n }) {
    let terms, words, name;
    if (kind === "add" || kind === "times") {
      const a = need(start, "Write the first number, for example 3."), d = need(step, "Write the step or the factor, for example 4.");
      terms = Array.from({ length: n }, (_, i) => (kind === "add" ? a + d * i : a * d ** i));
      if (terms.some((t) => !Number.isFinite(t))) problem("The numbers grow too large. Ask for fewer, or use a smaller factor.");
      words = kind === "add" ? `number n is ${show(a)} + (n - 1) × ${show(d)}` : `number n is ${show(a)} × ${show(d)} to the power n - 1`; name = "Sequence";
    } else [name, words, terms] = [SEQUENCES[kind][0], SEQUENCES[kind][1], SEQUENCES[kind][2](n)];
    const say = (t) => (typeof t === "bigint" ? grouped(t) : show(t)), sum = typeof terms[0] === "bigint" ? terms.reduce((a, b) => a + b, 0n) : terms.reduce((a, b) => a + b, 0), last = say(terms.at(-1)), plainList = terms.map((t) => (typeof t === "bigint" ? String(t) : show(t).replaceAll(",", "")));
    return {
      big: { label: `Number ${n} of the list`, value: last.length > 24 ? `${last[0]}.${last.replaceAll(",", "").slice(1, 6)}e${last.replaceAll(",", "").length - 1}` : last, copy: plainList.at(-1), note: kind === "fibonacci" ? `${words}. The list starts with 0, so this is F(${n - 1})` : words },
      picture: kind === "fibonacci" ? spiral() : bars(terms.slice(0, 40).map(Number), name),
      text: plainList.join(", "), label: `${name}, the first ${n}`, file: "sequence.txt",
      rows: [["Sum of them all", say(sum).length > 40 ? show(Number(sum)) : say(sum)]],
    };
  },
};
function bars(terms, name) {
  const top = Math.max(...terms.map(Math.abs), 1e-12), low = Math.min(0, ...terms), high = Math.max(0, ...terms), all = high - low || 1;
  return picture(`${name} as bars, up to ${show(top, 6)}`, 170, (w, tall) => { const one = w / terms.length, zero = 8 + (high / all) * (tall - 16); return [line(0, zero, w, zero, "grid"), terms.map((t, i) => { const long = (Math.abs(t) / all) * (tall - 16); return rect(i * one + 1.5, t < 0 ? zero : zero - long, one - 3, Math.max(1.5, long), "fill", { rx: Math.min(5, one / 4), style: { opacity: 0.45 + 0.55 * (i / terms.length) } }); })]; });
}
/** Squares with the Fibonacci numbers as sides and the spiral through them. */
function spiral() {
  const F = [1, 1, 2, 3, 5, 8, 13, 21];
  let box = [0, 0, 1, 1];
  const squares = [[0, 0, 1]];
  for (let i = 1; i < F.length; i++) {
    const [x, y, w, t] = box, s = F[i], side = (i - 1) % 4;
    if (side === 0) { squares.push([x + w, y, s]); box = [x, y, w + s, t]; } else if (side === 1) { squares.push([x, y - s, s]); box = [x, y - s, w, t + s]; } else if (side === 2) { squares.push([x - s, y, s]); box = [x - s, y, w + s, t]; } else { squares.push([x, y + t, s]); box = [x, y, w, t + s]; }
  }
  return picture("Squares with sides 1, 1, 2, 3, 5, 8, 13 and 21, and a spiral through them", (w) => Math.min(330, w * 0.62) + 4, (w, tall) => {
    const k = (tall - 4) / box[3], ox = (w - box[2] * k) / 2 - box[0] * k, oy = 2 - box[1] * k;
    // each quarter turn runs from one corner of its square to the one across
    return [squares.map(([x, y, s], i) => [rect(ox + x * k, oy + y * k, s * k, s * k, "tint", { style: { fillOpacity: 0.35 + i * 0.08, stroke: "var(--line-strong)" } }), s * k > 20 && text(ox + (x + s / 2) * k, oy + (y + s / 2) * k, String(s), { cls: "in" })]), squares.map(([x, y, s], i) => { const side = (i + 3) % 4, c = [[x, y], [x, y + s], [x + s, y + s], [x + s, y]][side], a = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][side]; return path(arc(ox + c[0] * k, oy + c[1] * k, s * k, a, a + Math.PI / 2), "ink", { key: `t${i}` }); })];
  }, { max: 560 });
}
