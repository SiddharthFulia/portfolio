// Equations, systems of them, matrices and complex numbers.
import { latin, splitNumbers } from "../../parts/numbers.js";
import { circle, graph, h, line, path, picture, text } from "./draw.js";
import { P, names, parse, polynomial, run, zeroP } from "./expr.js";
import { steps } from "./fractions.js";
import { ONE, Q, ZERO, add, div, isZero, mul, neg, parseQ, str, sub, toNumber } from "./rational.js";
import { exactPair, solve, wholeCoefficients } from "./roots.js";
import { list, problem, raised, show } from "./say.js";

/** 2x² - 3x + 1, from [1, -3, 2] */
export function polyWords(c, name = "x") {
  const parts = c.map((q, i) => [q, i]).reverse().filter(([q]) => !isZero(q));
  if (!parts.length) return "0";
  return parts.map(([q, i], k) => {
    const minus = q.n < 0n, a = minus ? neg(q) : q, body = i && a.n === 1n && a.d === 1n ? "" : a.d === 1n ? str(a) : i ? `(${str(a)})` : str(a);
    return `${k ? (minus ? " - " : " + ") : minus ? "-" : ""}${body}${i ? name : ""}${i > 1 ? raised(i) : ""}`;
  }).join("");
}
const same = (t) => t.replaceAll("-", "\u2212").replaceAll("*", "×");

function answer(c, name, curves, extra = {}) {
  const degree = c.length - 1, found = solve(c), real = found.filter((r) => r.y === 0), whole = wholeCoefficients(c);
  const pair = degree === 2 && found.some((r) => !r.exact) ? exactPair(whole) : null;
  const told = real.map((r) => `${name} = ${r.text}`), xs = real.map((r) => r.x), peak = degree === 2 ? [toNumber(div(neg(c[1]), mul(Q(2n), c[2])))] : [];
  const near = [...xs, ...peak, ...(xs.length ? [] : [0])], mid = (Math.min(...near) + Math.max(...near)) / 2, half = Math.max((Math.max(...near) - Math.min(...near)) * 0.85, Math.abs(mid) * 0.25, 2.5), from = mid - half, to = mid + half;
  const marks = curves.marks ?? real.map((r) => ({ x: r.x, y: curves.series[0].f(r.x), label: r.text.length > 12 ? show(r.x, 5) : r.text }));
  return {
    big: { label: real.length ? (real.length > 1 ? `${real.length} solutions` : "Solution") : "Solution", value: told.length > 4 ? `${told.length} solutions` : told.join(", ") || "No real number", drawn: told.length > 1 && told.length <= 4 ? told.map((t, i) => h("span", { key: i, className: "ma-one" }, `${t}${i < told.length - 1 ? "," : ""}`)) : undefined, copy: found.map((r) => r.text).join(", "), note: pair ? `exactly ${name} = ${pair}${real.length ? ", here rounded" : ""}` : real.some((r) => r.times > 1) ? `${list(real.filter((r) => r.times > 1).map((r) => `${r.text} counts ${r.times === 2 ? "twice" : `${r.times} times`}`))}` : undefined },
    picture: graph({ label: `${curves.name}. ${told.length ? `Solved by ${told.join(" and ")}` : "The curves never meet"}`, height: 300, x: [from, to], series: curves.series, marks, xName: name, zero: true }),
    rows: found.length > 1 || found.some((r) => r.y) ? found.map((r, i) => [`${name}${"₁₂₃₄₅₆₇₈₉"[i] ?? `, ${i + 1}`}`, r.text, r.y ? "complex" : r.exact?.d > 1n ? `as a decimal ${show(r.x, 8)}` : undefined]) : undefined,
    ...extra,
  };
}

export const solveEquation = {
  kind: "form",
  fields: [{ id: "eq", label: "Equation", type: "text", default: "2x + 3 = x^2", wide: true, hint: "One letter and its whole powers, such as 3(x - 2) = 7 or x³ = 2x + 4" }],
  compute({ eq }) {
    const sides = String(eq).split("=");
    if (sides.length > 2) problem("Write only one equals sign.");
    const trees = [parse(sides[0]), parse(sides[1]?.trim() ? sides[1] : sides.length > 1 ? problem("Something is missing after the equals sign.") : "0")];
    const letters = [...new Set(trees.flatMap((t) => names(t)))];
    if (letters.length > 1) problem(`There are ${letters.length} letters in it: ${list(letters)}. For several unknowns use the page for systems of equations.`);
    if (!letters.length) problem("There is no unknown in it. Write a letter, for example 2x + 3 = 11.");
    const [l, r] = trees.map(polynomial), name = letters[0];
    if (!l || !r) problem("This page solves equations with whole powers of the unknown, such as x² or 4x. Roots, sines and x under a fraction line are more than it can do exactly.");
    let c = P.sub(l.c, r.c);
    if (c.length > 2 && c.at(-1).n < 0n) c = c.map(neg);
    if (c.length === 1) return { big: zeroP(c) ? { label: "Solution", value: "Every number", note: "both sides are always the same" } : { label: "Solution", value: "None", note: `it comes down to ${str(c[0])} = 0, and that is never true` } };
    if (c.length > 21) problem("Powers up to 20 are enough for this page.");
    const f = trees.map((t) => (x) => run(t, { [name]: x }));
    const flat = r.c.length === 1, curves = { name: `Left side and right side of ${eq}`, series: [{ f: f[0], label: "left side" }, { f: f[1], label: flat && zeroP(r.c) ? "zero" : "right side" }] };
    const way = c.length === 2
      ? [["Everything with the unknown to the left, the rest to the right:", `${polyWords([ZERO, c[1]], name)} = ${str(neg(c[0]))}`], !(c[1].n === 1n && c[1].d === 1n) && [`Divide by ${str(c[1])}:`, `${name} = ${str(div(neg(c[0]), c[1]))}`]]
      : [["Everything on one side:", `${polyWords(c, name)} = 0`], c.length === 3 && ["Under the root, b² - 4ac:", str(sub(mul(c[1], c[1]), mul(Q(4n), mul(c[2], c[0]))))]];
    return answer(c, name, curves, { node: steps(way.map((w) => w && [w[0], same(w[1])])) });
  },
};

const coefficient = (v, letter) => parseQ(v) ?? problem(`Write a number for ${letter}, for example 2 or 1/2.`);
export const quadraticEquation = {
  kind: "form",
  fields: [
    { id: "a", label: "a, before x²", type: "text", number: true, default: "1" },
    { id: "b", label: "b, before x", type: "text", number: true, default: "-3" },
    { id: "c", label: "c, alone", type: "text", number: true, default: "1" },
  ],
  compute(v) {
    const [a, b, c] = ["a", "b", "c"].map((k) => coefficient(v[k], k));
    if (isZero(a)) problem("With a = 0 there is no x² left and it is no quadratic equation. Write another a.");
    const D = sub(mul(b, b), mul(Q(4n), mul(a, c))), top = div(neg(b), mul(Q(2n), a)), low = sub(c, div(mul(b, b), mul(Q(4n), a))), poly = [c, b, a], [na, nb, nc, tx, ty] = [a, b, c, top, low].map(toNumber);
    if (![na, nb, nc, tx, ty].every((n) => Math.abs(n) < 1e12) || Math.abs(na) < 1e-9) problem("These numbers are too large or too small to draw. Use ones between a billionth and a billion.");
    const f = (x) => (na * x + nb) * x + nc, found = solve(poly), real = found.filter((r) => r.y === 0);
    const brackets = real.length && real.every((r) => r.exact) ? `${na === 1 ? "" : na === -1 ? "-" : a.d === 1n ? str(a) : `(${str(a)})`}${(real.length === 1 ? [real[0], real[0]] : real).map((r) => (r.exact.n === 0n ? "x" : `(x ${r.exact.n < 0n ? "+" : "-"} ${str(r.exact.n < 0n ? neg(r.exact) : r.exact)})`)).join(real.length === 1 ? "" : "")}`.replace(/^(.*)\((.+)\)\(\2\)$/, "$1($2)²").replace(/xx$/, "x²") : null;
    const out = answer(poly, "x", { name: `The curve of ${polyWords(poly)}`, series: [{ f }], marks: [...real.map((r) => ({ x: r.x, y: 0, label: r.text.length > 8 ? show(r.x, 4) : r.text })), { x: tx, y: ty, label: real.length === 1 ? undefined : `(${show(tx, 4)}, ${show(ty, 4)})`, hue: "var(--cat-eng)", below: toNumber(a) > 0 }] });
    return {
      ...out, big: { ...out.big, label: `${same(polyWords(poly))} = 0` },
      rows: [...(out.rows ?? []), ["Discriminant", str(D), toNumber(D) > 0 ? "above zero: two real solutions" : isZero(D) ? "zero: one solution that counts twice" : "below zero: no real solution"], [toNumber(a) > 0 ? "Lowest point" : "Highest point", `(${str(top)}, ${str(low)})`], ...(brackets ? [["As a product", brackets]] : [])],
    };
  },
};

// ── Systems ────────────────────────────────────────────────────
/** A tree as { letter: factor, … } and a number, or null when letters are multiplied. */
function linear(tree) {
  const go = (e) => {
    if (e.t === "num") return e.q ? { c: e.q, k: {} } : problem("Write plain numbers in the equations, without e or π.");
    if (e.t === "var") return { c: ZERO, k: { [e.n]: ONE } };
    const a = e.a && go(e.a), b = e.b && go(e.b);
    if (!a || (e.b && !b)) return null;
    const scale = (x, q) => ({ c: mul(x.c, q), k: Object.fromEntries(Object.entries(x.k).map(([n, v]) => [n, mul(v, q)])) }), flat = (x) => Object.values(x.k).every(isZero);
    if (e.t === "+" || e.t === "-") { const s = e.t === "+" ? b : scale(b, Q(-1n)), k = { ...a.k }; for (const [n, v] of Object.entries(s.k)) k[n] = add(k[n] ?? ZERO, v); return { c: add(a.c, s.c), k }; }
    if (e.t === "neg") return scale(a, Q(-1n));
    if (e.t === "*") return flat(b) ? scale(a, b.c) : flat(a) ? scale(b, a.c) : null;
    if (e.t === "/") return !flat(b) ? null : isZero(b.c) ? problem("One of the equations divides by zero.") : scale(a, div(ONE, b.c));
    if (e.t === "^" && flat(a) && flat(b)) { const p = polynomial(e); return p ? { c: p.c[0], k: {} } : null; }
    return null;
  };
  return go(tree);
}
/** Gauss and Jordan, exact. Gives back the reduced rows and the columns with a leading one. */
export function reduce(rows) {
  const m = rows.map((r) => [...r]), lead = [];
  let swaps = 0, det = ONE;
  for (let c = 0, r = 0; r < m.length && c < m[0].length; c++) {
    const p = m.findIndex((row, i) => i >= r && !isZero(row[c]));
    if (p < 0) continue;
    if (p !== r) { [m[p], m[r]] = [m[r], m[p]]; swaps++; }
    const v = m[r][c]; det = mul(det, v);
    m[r] = m[r].map((x) => div(x, v));
    m.forEach((row, i) => { if (i !== r && !isZero(row[c])) { const f = row[c]; m[i] = row.map((x, j) => sub(x, mul(f, m[r][j]))); } });
    lead.push(c); r++;
  }
  return { m, lead, det: swaps % 2 ? neg(det) : det };
}

export const systemOfEquations = {
  kind: "form",
  fields: [{ id: "eqs", label: "One equation in each line", type: "area", rows: 5, default: "2x + 3y = 7\nx - y = 1", hint: "Up to 8 unknowns, each a letter. 2(x + y) = 3z - 1 works too." }],
  compute({ eqs }) {
    const lines = String(eqs).split(/[\n;]/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) problem("Write one equation in each line, for example 2x + 3y = 7.");
    if (lines.length > 12) problem("Up to 12 equations, please.");
    const forms = lines.map((l, i) => {
      const s = l.split("=");
      if (s.length !== 2 || !s[0].trim() || !s[1].trim()) problem(`Line ${i + 1} needs one equals sign with something on both sides.`);
      const [a, b] = s.map((t) => linear(parse(t)));
      if (!a || !b) problem(`Line ${i + 1} multiplies or divides by an unknown. Only plain ones like 2x + 3y = 7 can be solved here.`);
      const k = { ...a.k }; for (const [n, v] of Object.entries(b.k)) k[n] = sub(k[n] ?? ZERO, v);
      return { k, c: sub(b.c, a.c) };
    });
    const vars = [...new Set(forms.flatMap((f) => Object.keys(f.k)))].sort();
    if (!vars.length) problem("There is no unknown in these equations. Write letters, for example x and y.");
    if (vars.length > 8) problem("Up to 8 different letters, please.");
    const { m, lead } = reduce(forms.map((f) => [...vars.map((n) => f.k[n] ?? ZERO), f.c])), n = vars.length;
    const drawn = n === 2 && forms.length <= 5;
    const lineOf = (f, i) => { const [a, b] = vars.map((v) => toNumber(f.k[v] ?? ZERO)), c = toNumber(f.c); return { a, b, c, label: lines[i].length < 24 ? lines[i] : `line ${i + 1}` }; };
    if (lead.includes(n)) return { big: { label: "Solution", value: "None", note: "the equations contradict each other" }, picture: drawn ? lineGraph(forms.map(lineOf), null, vars) : undefined };
    if (lead.length < n) {
      const free = vars.filter((_, i) => !lead.includes(i)), minus = (r) => vars.map((v, j) => (free.includes(v) && !isZero(m[r][j]) ? [neg(m[r][j]), v] : null)).filter(Boolean);
      return { big: { label: "Solution", value: "Endlessly many", note: `${list(free)} can be any number` }, picture: drawn ? lineGraph(forms.map(lineOf), null, vars) : undefined, rows: lead.map((c, r) => [vars[c], [isZero(m[r][n]) ? "" : str(m[r][n]), ...minus(r).map(([q, v]) => `${q.n < 0n ? "- " : "+ "}${str(q.n < 0n ? neg(q) : q).replace(/^1$/, "")}${v}`)].filter(Boolean).join(" ").replace(/^\+ /, "").replace(/^- /, "-") || "0"]) };
    }
    const xs = vars.map((_, i) => m[i][n]);
    return {
      big: { label: "Solution", value: n <= 4 ? vars.map((v, i) => `${v} = ${str(xs[i])}`).join(", ") : `${n} unknowns`, copy: vars.map((v, i) => `${v} = ${str(xs[i])}`).join(", ") },
      picture: drawn ? lineGraph(forms.map(lineOf), xs.map(toNumber), vars) : undefined,
      rows: vars.map((v, i) => [v, str(xs[i]), xs[i].d > 1n ? `as a decimal ${show(toNumber(xs[i]), 8)}` : undefined]),
    };
  },
};
function lineGraph(ls, at, [nx, ny]) {
  const [cx, cy] = at ?? [0, 0], half = Math.max(5, Math.abs(cx) * 0.6, Math.abs(cy) * 0.6, ...(at ? [] : ls.map((l) => Math.min(1e6, Math.abs(l.c / Math.hypot(l.a, l.b) || 0)) * 1.4)));
  const slopes = ls.filter((l) => l.b !== 0), upright = ls.filter((l) => l.b === 0 && l.a !== 0);
  if (!slopes.length) return undefined;
  return graph({ label: `${ls.map((l) => l.label).join(" and ")}${at ? `, crossing at ${nx} = ${show(cx, 5)}, ${ny} = ${show(cy, 5)}` : ""}`, height: 300, equal: true, x: [cx - half * 1.5, cx + half * 1.5], y: [cy - half, cy + half], xName: nx, series: slopes.map((l) => ({ label: l.label, f: (x) => (l.c - l.a * x) / l.b })), lines: upright.map((l) => ({ x: l.c / l.a, label: l.label })), marks: at ? [{ x: cx, y: cy, label: `(${show(cx, 4)}, ${show(cy, 4)})`, hue: "var(--rose)" }] : [] });
}

// ── Matrices ───────────────────────────────────────────────────
function readMatrix(t, name) {
  const rows = String(t).split(/[\n;]/).map((l) => l.replace(/[[\]()]/g, " ").trim()).filter(Boolean).map(splitNumbers);
  if (!rows.length) problem(`Matrix ${name} is empty. Write one row in each line, for example 1 2.`);
  if (rows.some((r) => r.length !== rows[0].length)) problem(`The rows of matrix ${name} don't all have the same length. Write 0 where nothing is.`);
  if (rows.length > 8 || rows[0].length > 8) problem("Matrices up to 8 by 8, please.");
  return rows.map((r) => r.map((s) => parseQ(s) ?? problem(`“${s.slice(0, 20)}” in matrix ${name} is not a number.`)));
}
const grid = (m, k) => h("span", { key: k, className: "ma-matrix", style: { gridTemplateColumns: `repeat(${m[0].length}, auto)` } }, m.flatMap((r, i) => r.map((q, j) => h("span", { key: `${i}.${j}` }, same(str(q))))));
const words = (m) => m.map((r) => r.map(str).join(" ")).join("\n");
const matrixOut = (label, R, picture, note) => {
  const broken = R.flat().some((q) => q.d > 1n);
  return { big: { label, value: words(R), brief: R.map((r) => r.map((q) => same(str(q))).join("  ")).join("  |  "), drawn: h("span", { className: "ma-matrix-big" }, grid(R, "r")), note: note ?? `${size(R)}` }, picture, rows: broken ? [["As decimals", R.map((r) => r.map((q) => show(toNumber(q), 6)).join(" ")).join("\n"), "rounded to six digits"]] : undefined };
};
const needsB = (v) => ["mul", "add", "sub"].includes(v.op), size = (m) => `${m.length} by ${m[0].length}`;
export const matrixCalculator = {
  kind: "form",
  fields: [
    { id: "op", label: "Do what?", type: "choice", wide: true, options: [["mul", "A × B"], ["add", "A + B"], ["sub", "A \u2212 B"], ["det", "Determinant of A"], ["inv", "Inverse of A"], ["turn", "Rows and columns of A swapped"], ["rref", "A in its reduced row form, and its rank"], ["eigen", "Eigenvalues of A"]] },
    { id: "a", label: "Matrix A", type: "area", rows: 4, least: 2, default: "2 1\n5 3", hint: "One row in each line, with spaces. 1/2 works too." },
    { id: "b", label: "Matrix B", type: "area", rows: 4, least: 2, default: "1 0\n-2 4", when: needsB },
  ],
  compute({ op, a, b }) {
    const A = readMatrix(a, "A"), n = A.length, square = () => { if (A[0].length !== n) problem(`This needs as many rows as columns. Matrix A is ${size(A)}.`); };
    const show2 = (parts, r) => h("div", { className: "ma-matrices" }, ...parts.map((p, i) => (typeof p === "string" ? h("b", { key: i }, p) : grid(p, i))), ...(r ? [h("b", { key: "=" }, "="), grid(r, "r")] : []));
    if (needsB({ op })) {
      const B = readMatrix(b, "B");
      if (op === "mul" ? A[0].length !== B.length : size(A) !== size(B)) problem(op === "mul" ? `A has ${A[0].length} columns and B has ${B.length} rows. For A × B both have to be the same.` : `A is ${size(A)} and B is ${size(B)}. Both have to be the same size.`);
      const R = op === "mul" ? A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => add(s, mul(x, B[k][j])), ZERO))) : A.map((r, i) => r.map((x, j) => (op === "add" ? add : sub)(x, B[i][j])));
      return matrixOut(op === "mul" ? "A × B" : op === "add" ? "A + B" : "A \u2212 B", R, show2([A, { mul: "×", add: "+", sub: "\u2212" }[op], B]));
    }
    if (op === "turn") { const R = A[0].map((_, j) => A.map((r) => r[j])); return matrixOut("Rows and columns swapped", R, show2([A])); }
    if (op === "rref") { const { m, lead } = reduce(A); return { big: { label: "Rank", value: String(lead.length), note: `of a matrix with ${n} rows and ${A[0].length} columns` }, picture: show2([A, "→", m]), rows: [["Reduced row form", words(m)]] }; }
    square();
    if (op === "det") { const { lead, det } = reduce(A), d = lead.length < n ? ZERO : det; return { big: { label: "Determinant", value: str(d), note: isZero(d) ? "zero: the matrix has no inverse" : d.d > 1n ? `about ${show(toNumber(d))}` : undefined }, picture: n === 2 ? area(A, d) : show2([A]) }; }
    if (op === "inv") {
      const { m, lead } = reduce(A.map((r, i) => [...r, ...r.map((_, j) => (i === j ? ONE : ZERO))]));
      if (lead.length < n || lead.some((c, i) => c !== i)) problem("This matrix has no inverse: its determinant is zero.");
      const R = m.map((r) => r.slice(n));
      return matrixOut("Inverse", R, show2([A]), "A times this is the matrix with ones from corner to corner");
    }
    // characteristic polynomial, exact (Faddeev and LeVerrier), then its roots
    let M = A.map((r) => r.map(() => ZERO)), last = ONE; const c = [ONE];
    for (let k = 1; k <= n; k++) {
      M = A.map((r, i) => r.map((_, j) => add(r.reduce((s, x, t) => add(s, mul(x, M[t][j])), ZERO), i === j ? last : ZERO)));
      const t = A.reduce((s, r, i) => add(s, r.reduce((u, x, j) => add(u, mul(x, M[j][i])), ZERO)), ZERO);
      last = div(neg(t), Q(BigInt(k))); c.unshift(last);
    }
    const found = solve(c), each = found.flatMap((r) => Array(r.times).fill(r));
    return { big: { label: "Eigenvalues", value: each.map((r) => (r.exact ? r.text : r.y ? r.text : show(r.x, 8))).join(", ") }, picture: show2([A]), rows: [["Characteristic polynomial", polyWords(c, "λ")], ["Their sum, the trace", str(neg(c[n - 1]))], ["Their product, the determinant", str(n % 2 ? neg(c[0]) : c[0])]] };
  },
};
/** The unit square and what the matrix makes of it: the determinant is the area. */
function area(A, d) {
  const [[a, b], [c, e]] = A.map((r) => r.map(toNumber)), pts = [[0, 0], [a, c], [a + b, c + e], [b, e]], all = [...pts, [1, 1], [0, 0]];
  if (!all.flat().every((v) => Math.abs(v) < 1e9)) return undefined;
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), X = Math.max(...xs) - x0, Y = Math.max(...ys) - y0;
  return picture(`The unit square becomes a shape with the area ${show(Math.abs(toNumber(d)), 6)}`, 250, (w, tall) => {
    const k = Math.min((w - 60) / X, (tall - 60) / Y), at = ([x, y]) => [(w - X * k) / 2 + (x - x0) * k, tall - (tall - Y * k) / 2 - (y - y0) * k], go = (p) => `M${p.map((q) => at(q).map((v) => v.toFixed(1)).join(" ")).join("L")}Z`, m = at([(a + b) / 2, (c + e) / 2]);
    return [path(go(pts), "shape"), path(go([[0, 0], [1, 0], [1, 1], [0, 1]]), "dash"), text(m[0], m[1], `area ${show(Math.abs(toNumber(d)), 5)}`), circle(...at([0, 0]), 4, "dot")];
  });
}

// ── Complex numbers ────────────────────────────────────────────
function readComplex(t, which) {
  const s = latin(t).toLowerCase().replace(/[\s*]/g, "").replace(/(\d),(?=\d)/g, "$1.").replace(/j/g, "i"), N = "(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?";
  const m = s.match(new RegExp(`^([-+]?${N})?(?:([-+]?)(${N})?i)?$`)) ?? (() => { const b = s.match(new RegExp(`^([-+]?)(${N})?i([-+]${N})$`)); return b && [b[0], b[3], b[1], b[2]]; })();
  const bad = () => problem(`Write the ${which} number like 3+4i, -2i or 5.`);
  if (!m || !s) return bad();
  if (m[1] && /i$/.test(s) && !m[2] && m[3] === undefined && !/^[-+]?[\d.]+i$/.test(s)) return bad();
  if (/^[-+]?[\d.e]+i$/.test(s)) return [0, Number(s.slice(0, -1))];
  const im = /i/.test(s) ? Number(`${m[2] || ""}${m[3] ?? 1}`) : 0, re = Number(m[1] ?? 0);
  return Math.abs(re) > 1e12 || Math.abs(im) > 1e12 ? problem("Numbers up to a trillion, please.") : [re, im];
}
const tidy = (v, by = 1) => (Math.abs(v) < 1e-14 * by ? 0 : v);
export const complexWords = ([x, y], n = 10) => { const s = Math.hypot(x, y) || 1, a = tidy(x, s), b = tidy(y, s); return b === 0 ? show(a, n) : `${a === 0 ? "" : `${show(a, n)} `}${b < 0 ? (a === 0 ? "-" : "- ") : a === 0 ? "" : "+ "}${Math.abs(b) === 1 ? "" : show(Math.abs(b), n)}i`; };
export const complexNumbers = {
  kind: "form",
  fields: [
    { id: "a", label: "First number", type: "text", default: "3+4i" },
    { id: "op", label: "Do what?", type: "choice", options: [["add", "+"], ["sub", "\u2212"], ["mul", "×"], ["div", "÷"], ["pow", "^"]] },
    { id: "b", label: "Second number", type: "text", default: "1-2i" },
  ],
  compute({ a: ta, op, b: tb }) {
    const a = readComplex(ta, "first"), b = readComplex(tb, "second"), [p, q] = a, [r, s] = b;
    let z;
    if (op === "add") z = [p + r, q + s]; else if (op === "sub") z = [p - r, q - s]; else if (op === "mul") z = [p * r - q * s, p * s + q * r];
    else if (op === "div") { const m = r * r + s * s; if (!m) problem("Nothing can be divided by zero. Write another second number."); z = [(p * r + q * s) / m, (q * r - p * s) / m]; } else if (s === 0 && Number.isInteger(r) && Math.abs(r) <= 200) {
      if (!p && !q && r < 0) problem("Zero has no negative power.");
      z = [1, 0]; for (let i = 0; i < Math.abs(r); i++) z = [z[0] * p - z[1] * q, z[0] * q + z[1] * p];
      if (r < 0) { const m = z[0] ** 2 + z[1] ** 2; z = [z[0] / m, -z[1] / m]; }
    } else { if (!p && !q) problem("Zero to a complex power has no clear value."); const l = Math.log(Math.hypot(p, q)), t = Math.atan2(q, p), e = Math.exp(r * l - s * t), w = s * l + r * t; z = [e * Math.cos(w), e * Math.sin(w)]; }
    if (!z.every((v) => Math.abs(v) < 1e100)) problem("The result is too large. Use smaller numbers.");
    const size = Math.hypot(...z), angle = Math.atan2(tidy(z[1], size), tidy(z[0], size)), root = [Math.sqrt((size + z[0]) / 2), Math.sign(z[1] || 1) * Math.sqrt(Math.max(0, (size - z[0]) / 2))];
    return {
      big: { label: `(${complexWords(a)}) ${{ add: "+", sub: "\u2212", mul: "×", div: "÷", pow: "^" }[op]} (${complexWords(b)})`, value: complexWords(z) },
      picture: plane([[a, complexWords(a, 4), "var(--cat-eng)"], [b, complexWords(b, 4), "var(--cat-sim)"], [z, complexWords(z, 4), "var(--accent)"]], op),
      rows: [["Distance from zero", show(size)], ["Angle", `${show((angle * 180) / Math.PI, 8)}°`, `${show(angle, 8)} in radians`], ["Mirrored, the conjugate", complexWords([z[0], -z[1]])], ["Square root", complexWords(root), "the other one has the opposite sign"]],
    };
  },
};
function plane(zs, op) {
  const far = Math.max(...zs.flatMap(([z]) => z.map(Math.abs)), 1e-9) * 1.25;
  return picture(`The plane with ${zs.map((z) => z[1]).join(", ")}`, (w) => Math.min(340, w), (w, tall) => {
    const k = Math.min(w, tall) / 2 / far, at = ([x, y]) => [w / 2 + x * k, tall / 2 - y * k], O = at([0, 0]), step = 10 ** Math.floor(Math.log10(far)) * (far / 10 ** Math.floor(Math.log10(far)) > 4 ? 2 : far / 10 ** Math.floor(Math.log10(far)) > 2 ? 1 : 0.5), out = [];
    for (let v = -Math.ceil(w / 2 / k / step) * step; v * k <= w / 2; v += step) out.push(line(w / 2 + v * k, 0, w / 2 + v * k, tall, "grid"));
    for (let v = -Math.ceil(far / step) * step; v * k <= tall / 2; v += step) out.push(line(0, tall / 2 - v * k, w, tall / 2 - v * k, "grid"));
    out.push(line(0, O[1], w, O[1], "axis"), line(O[0], 0, O[0], tall, "axis"), text(w - 6, O[1] - 12, "real", { cls: "t2", anchor: "end" }), text(O[0] + 8, 12, "imaginary", { cls: "t2", anchor: "start" }));
    if (op === "add") out.push(line(...at(zs[0][0]), ...at(zs[2][0]), "dash"), line(...at(zs[1][0]), ...at(zs[2][0]), "dash"));
    zs.forEach(([z, name, hue]) => { const [x, y] = at(z), long = Math.hypot(x - O[0], y - O[1]); if (long > 4) { const u = [(x - O[0]) / long, (y - O[1]) / long]; out.push(line(O[0], O[1], x, y, "ink", { style: { stroke: hue } }), path(`M${x} ${y}L${x - u[0] * 13 - u[1] * 6} ${y - u[1] * 13 + u[0] * 6}L${x - u[0] * 13 + u[1] * 6} ${y - u[1] * 13 - u[0] * 6}Z`, "fill", { style: { fill: hue } })); } out.push(text(Math.max(34, Math.min(w - 34, x)), Math.max(12, Math.min(tall - 12, y + (y > O[1] ? 17 : -15))), name)); });
    return out;
  });
}
