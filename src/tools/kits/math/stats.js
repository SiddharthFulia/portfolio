// Averages, spread, the normal curve and how sure a sample is.
import { circle, graph, line, picture, rect, text } from "./draw.js";
import { below, bell, tBeyond, tFor, zOf } from "./special.js";
import { fixed, need, num, problem, show } from "./say.js";

/** Numbers from a text: lines, spaces, semicolons or commas between them. */
export function numbersIn(input, example = "4, 8, 15, 16, 23, 42") {
  const s = String(input).trim(), spaced = /[\s;]/.test(s.replace(/,\s+/g, ",")) || /,\s/.test(s);
  const parts = s.split(/[;\n\t]+|\s+/).flatMap((t) => { const c = t.replace(/^,+|,+$/g, ""); return !c.includes(",") || /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(c) || (spaced && /^-?\d+,\d+$/.test(c)) ? [c] : c.split(","); }).filter(Boolean);
  if (!parts.length) problem(`Write some numbers, for example ${example}.`);
  if (parts.length > 100_000) problem("Up to 100,000 numbers, please.");
  return parts.map((p) => { const n = num(p); if (Number.isNaN(n)) problem(`“${p.slice(0, 30)}” is not a number I can use. Take it out or correct it.`); return n; });
}
const quantile = (a, p) => { const i = (a.length - 1) * p, k = Math.floor(i); return a[k] + (i - k) * ((a[k + 1] ?? a[k]) - a[k]); };
function describe(list) {
  const a = [...list].sort((x, y) => x - y), n = a.length, sum = list.reduce((s, x) => s + x, 0), mean = a[0] + a.reduce((s, x) => s + (x - a[0]), 0) / n, square = a.reduce((s, x) => s + (x - mean) ** 2, 0);
  const seen = new Map(); a.forEach((x) => seen.set(x, (seen.get(x) ?? 0) + 1));
  const most = Math.max(...seen.values());
  return { a, n, sum, mean, square, median: quantile(a, 0.5), q1: quantile(a, 0.25), q3: quantile(a, 0.75), modes: most > 1 ? [...seen].filter(([, k]) => k === most).map(([x]) => x) : [], most, low: a[0], high: a.at(-1) };
}

/** Every number as a dot (or bars when there are many) with the marks above. */
function dots(d, marks, band) {
  const bins = 24, many = d.n > 80, lo = Math.min(d.low, band?.[0] ?? d.low), hi = Math.max(d.high, band?.[1] ?? d.high), span = hi - lo || 1;
  const slot = (x) => Math.min(bins - 1, Math.floor(((x - d.low) / (d.high - d.low || 1)) * bins)), heap = Array(bins).fill(0);
  if (many) d.a.forEach((x) => { heap[slot(x)]++; });
  const tops = Math.max(1, ...heap);
  return picture(`${d.n} numbers from ${show(d.low, 6)} to ${show(d.high, 6)}. ${marks.map(([name, x]) => `${name} ${show(x, 6)}`).join(", ")}`, 210, (w) => {
    const X = (x) => 24 + ((x - lo) / span) * (w - 48), base = 158, used = new Map(), r = Math.max(4, Math.min(8, (w / d.n) * 0.7));
    return [
      band && rect(X(band[0]), 44, X(band[1]) - X(band[0]), base - 44, "tint", { rx: 8 }), line(12, base, w - 12, base, "axis"),
      many ? heap.map((k, i) => rect(X(d.low + ((d.high - d.low) * i) / bins) + 1, base - (k / tops) * 104, ((d.high - d.low) / span) * ((w - 48) / bins) - 2, (k / tops) * 104, "fill", { rx: 3, style: { opacity: 0.75 } }))
        : d.a.map((x) => { const at = Math.round(X(x) / (r * 1.7)), k = used.get(at) ?? 0; used.set(at, k + 1); return circle(X(x), base - r - 2 - k * r * 2.05, r, "fill", { style: { opacity: 0.8 } }); }),
      text(X(d.low), 178, show(d.low, 6), { cls: "t2" }), d.high > d.low && text(X(d.high), 178, show(d.high, 6), { cls: "t2" }),
      marks.map(([name, x, hue], i) => { const px = X(x), end = px > 90 && (px > w - 90 || marks.some((m) => m[1] > x && X(m[1]) - px < 110)), start = !end; return [line(px, 24 + i * 19, px, base, "ink", { style: { stroke: hue } }), text(end ? px - 6 : start ? px + 6 : px + 6, 15 + i * 19, `${name} ${show(x, 6)}`, { anchor: end ? "end" : "start" })]; }),
    ];
  });
}

export const averageCalculator = {
  kind: "form",
  fields: [{ id: "list", label: "Your numbers", type: "area", rows: 6, default: "4, 8, 15, 16, 23, 42, 8", hint: "With commas, spaces or one in each line" }],
  compute({ list }) {
    const d = describe(numbersIn(list)), positive = d.low > 0;
    return {
      big: { label: "Average (mean)", value: show(d.mean), note: `${show(d.sum)} shared by ${d.n.toLocaleString("en-US")}` },
      picture: dots(d, [["mean", d.mean, "var(--accent)"], ["median", d.median, "var(--cat-eng)"]]),
      rows: [["Median, the one in the middle", show(d.median)], ["Mode, the most common", d.modes.length ? (d.modes.length > 6 ? `${d.modes.length} of them` : d.modes.map((x) => show(x)).join(", ")) : "none", d.modes.length ? `${d.most} times` : "every number is there once"], ["Smallest and largest", `${show(d.low)} and ${show(d.high)}`], ["Range between them", show(d.high - d.low)], ["Lower and upper quarter", `${show(d.q1)} and ${show(d.q3)}`, "as spreadsheets count them"], ["Sum", show(d.sum)], positive && ["Geometric mean", show(Math.exp(d.a.reduce((s, x) => s + Math.log(x), 0) / d.n)), "for growth rates"]].filter(Boolean),
    };
  },
};

export const standardDeviation = {
  kind: "form",
  fields: [
    { id: "list", label: "Your numbers", type: "area", rows: 6, default: "2, 4, 4, 4, 5, 5, 7, 9" },
    { id: "of", label: "These numbers are", type: "choice", options: [["sample", "A sample"], ["all", "Everybody"]], hint: "A sample stands for a larger group, then n - 1 is used." },
  ],
  compute({ list, of }) {
    const d = describe(numbersIn(list, "2, 4, 4, 5, 9")), k = of === "sample" ? d.n - 1 : d.n;
    if (k < 1) problem("A sample needs at least two numbers.");
    const v = d.square / k, s = Math.sqrt(v), inside = d.a.filter((x) => Math.abs(x - d.mean) <= s).length;
    return {
      big: { label: "Standard deviation", value: show(s), note: `the numbers lie about ${show(s, 3)} from their mean` },
      picture: dots(d, [["mean", d.mean, "var(--accent)"]], [d.mean - s, d.mean + s]),
      rows: [["Mean", show(d.mean)], ["Sum of the squares", show(d.square), "of the distances from the mean"], ["Variance", show(v), `divided by ${k}`], ["Standard error of the mean", show(s / Math.sqrt(d.n))], ...(d.mean ? [["Relative to the mean", `${show((100 * s) / Math.abs(d.mean), 5)}%`]] : []), ["Within one deviation", `${inside} of ${d.n}`, "the shaded band"]],
      table: d.n <= 200 ? { head: ["Number", "Distance from the mean", "Squared"], rows: d.a.map((x) => [x, Number((x - d.mean).toPrecision(8)), Number(((x - d.mean) ** 2).toPrecision(8))]), file: "deviation.csv" } : undefined,
    };
  },
};

const LEVELS = [["80", "80%"], ["90", "90%"], ["95", "95%"], ["99", "99%"], ["99.9", "99.9%"]];
const share = (p) => (p > 0 && p < 1e-12 ? "almost 0%" : p < 1 && p > 1 - 1e-12 ? "almost 100%" : `${show(p * 100, p > 0.99 ? 10 : 7)}%`);
export const normalDistribution = {
  kind: "form",
  fields: [
    { id: "mean", label: "Mean", type: "number", default: "100", min: -1 },
    { id: "sd", label: "Standard deviation", type: "number", default: "15" },
    { id: "ask", label: "How many are", type: "choice", wide: true, options: [["below", "Below"], ["above", "Above"], ["between", "Between"], ["value", "Find a value"]] },
    { id: "a", label: "Value", type: "number", default: "115", min: -1, when: (v) => v.ask !== "value" },
    { id: "b", label: "Second value", type: "number", default: "130", min: -1, when: (v) => v.ask === "between" },
    { id: "p", label: "Percent below the value", type: "number", default: "95", unit: "%", when: (v) => v.ask === "value" },
  ],
  compute({ mean, sd, ask, a, b, p }) {
    const m = need(mean, "Write the mean, for example 100."), s = need(sd, "The standard deviation has to be above zero, for example 15.", { above: 0 }), f = (x) => bell((x - m) / s) / s, z = (x) => (x - m) / s;
    const draw = (from, to, marks) => graph({ label: `The bell curve around ${show(m, 6)} with a shaded part`, height: 260, x: [m - 4 * s, m + 4 * s], y: [0, f(m) * 1.12], series: [{ f }], shades: [{ from, to }], lines: marks.map((x, i) => ({ x, label: show(x, 6), row: i })), ay: () => "", fy: (v) => `height ${show(v, 3)}`, fx: (v) => show(v, 4) });
    if (ask === "value") {
      const q = need(p, "Write a percentage between 0 and 100, for example 95.", { above: 0, below: 100 }), t = zOf(q / 100), x = m + t * s;
      return { big: { label: `${show(q)}% are below`, value: show(x, 8), note: `z = ${show(t, 7)}` }, picture: draw(-Infinity, x, [x]) };
    }
    const x = need(a, "Write the value, for example 115."), y = ask === "between" ? need(b, "Write the second value, for example 130.") : null, [lo, hi] = ask === "below" ? [-Infinity, x] : ask === "above" ? [x, Infinity] : [Math.min(x, y), Math.max(x, y)];
    const r = ask === "below" ? below(z(x)) : ask === "above" ? below(-z(x)) : z(lo) > 0 ? below(-z(lo)) - below(-z(hi)) : below(z(hi)) - below(z(lo));
    return {
      big: { label: ask === "below" ? `Below ${show(x)}` : ask === "above" ? `Above ${show(x)}` : `Between ${show(lo)} and ${show(hi)}`, value: share(r), note: r > 0 && r < 0.5 ? `about 1 in ${show(1 / r, 3)}` : undefined },
      picture: draw(lo, hi, ask === "between" ? [lo, hi] : [x]),
      rows: [["z of the value", show(z(x), 8), "distance from the mean in deviations"], y != null && ["z of the second value", show(z(y), 8)], ["All the others", share(ask === "between" ? 1 - r : ask === "below" ? below(-z(x)) : below(z(x)))]].filter(Boolean),
      note: "Within one deviation of the mean lie 68.27%, within two 95.45% and within three 99.73%.",
    };
  },
};

export const confidenceInterval = {
  kind: "form",
  fields: [
    { id: "of", label: "Of what?", type: "choice", wide: true, options: [["mean", "An average"], ["share", "A percentage"]] },
    { id: "x", label: "Average of your sample", type: "number", default: "52.3", min: -1, when: (v) => v.of === "mean" },
    { id: "s", label: "Its standard deviation", type: "number", default: "8.4", when: (v) => v.of === "mean" },
    { id: "k", label: "How many said yes", type: "number", default: "42", when: (v) => v.of === "share" },
    { id: "n", label: "Size of the sample", type: "number", default: "60" },
    { id: "level", label: "Confidence", type: "choice", wide: true, options: LEVELS, default: "95" },
  ],
  compute({ of, x, s, k, n: tn, level }) {
    const n = need(tn, "Write how many were asked or measured, a whole number from 2.", { min: of === "mean" ? 2 : 1 }), L = Number(level) / 100;
    if (!Number.isInteger(n)) problem("The size of the sample has to be a whole number.");
    let lo, hi, mid, by, unit = "";
    if (of === "mean") { mid = need(x, "Write the average of your sample, for example 52.3."); const d = need(s, "Write the standard deviation, zero or more.", { min: 0 }); by = tFor(L, n - 1); const e = (by * d) / Math.sqrt(n); lo = mid - e; hi = mid + e; } else {
      const y = need(k, `Write how many said yes, from 0 to ${n}.`, { min: 0, max: n }), z = zOf((1 + L) / 2), p = y / n, c = 1 + (z * z) / n, m = (p + (z * z) / (2 * n)) / c, e = (z / c) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
      by = z; mid = p * 100; lo = Math.max(0, m - e) * 100; hi = Math.min(1, m + e) * 100; unit = "%";
    }
    const say = (v) => `${show(v, 6)}${unit}`;
    return {
      big: { label: `With ${level}% confidence between`, value: `${say(lo)} and ${say(hi)}`, note: of === "mean" ? `${say(mid)}, give or take ${say(hi - mid)}` : `${say(mid)} in the sample` },
      picture: picture(`The range from ${say(lo)} to ${say(hi)} around ${say(mid)}`, 104, (w) => { const span = hi - lo || 1, a = unit ? 0 : lo - span * 0.6, b = unit ? 100 : hi + span * 0.6, X = (v) => 26 + ((v - a) / (b - a)) * (w - 52); return [line(14, 56, w - 14, 56, "axis"), rect(X(lo), 42, X(hi) - X(lo), 28, "tint", { rx: 8, style: { stroke: "var(--accent)", strokeWidth: 2 } }), circle(X(mid), 56, 7, "dot"), text(X(mid), 22, say(mid)), text(X(lo), 90, say(lo), { cls: "t2" }), hi - lo > (b - a) * 0.16 && text(X(hi), 90, say(hi), { cls: "t2" })]; }),
      rows: [["Method", of === "mean" ? "Student's t" : "Wilson's interval", of === "mean" ? `t = ${show(by, 6)} for ${n - 1} degrees of freedom` : `z = ${show(by, 6)}, right for small samples too`]],
      note: `Of 100 samples taken this way, about ${fixed(Number(level), 1)} give a range that holds the true value.`,
    };
  },
};

export const sampleSize = {
  kind: "form",
  fields: [
    { id: "margin", label: "Margin of error", type: "slider", min: 1, max: 20, default: 5, unit: "%", show: (v) => `± ${v}%` },
    { id: "level", label: "Confidence", type: "choice", wide: true, options: LEVELS, default: "95" },
    { id: "p", label: "Expected share of yes", type: "slider", min: 1, max: 99, default: 50, unit: "%", hint: "Keep 50% when you don't know: it is the safest." },
    { id: "all", label: "Size of the whole group", type: "number", default: "", placeholder: "very large", hint: "Leave it empty for a city or a country." },
  ],
  compute({ margin, level, p, all }) {
    const z = zOf((1 + Number(level) / 100) / 2), N = String(all).trim() ? need(all, "Write how many people there are altogether, or leave it empty.", { min: 1 }) : Infinity;
    const size = (e) => { const n = (z * z * p * (100 - p)) / (e * e); return Math.min(N, Math.ceil((N === Infinity ? n : n / (1 + (n - 1) / N)) - 1e-9)); }, n = size(margin);
    return {
      big: { label: "Ask at least", value: `${n.toLocaleString("en-US")} people`, copy: String(n), note: N === Infinity ? undefined : `${show((n / N) * 100, 3)}% of everybody` },
      picture: graph({ label: `People needed for each margin of error, ${n} at ${margin}%`, height: 240, x: [1, 20], series: [{ data: Array.from({ length: 191 }, (_, i) => [Number((1 + i / 10).toFixed(1)), size(1 + i / 10)]), area: true }], zero: true, marks: [{ x: margin, y: n, label: `${margin}% : ${n.toLocaleString("en-US")}` }], xName: "margin in %", fy: (v) => `${v.toLocaleString("en-US")} people`, fx: (v) => `${v}%:` }),
      note: "Half the margin needs four times as many people. It counts for people picked at random, and for answers, not for invitations.",
    };
  },
};

export const correlationAndRegression = {
  kind: "form",
  fields: [
    { id: "pairs", label: "Pairs, x and y in each line", type: "area", rows: 8, default: "1 2.1\n2 3.9\n3 6.2\n4 7.8\n5 10.1\n6 11.7", hint: "Two columns copied from a spreadsheet work too." },
    { id: "at", label: "Read the line at x =", type: "number", default: "8", min: -1 },
  ],
  compute({ pairs, at }) {
    const rows = String(pairs).split(/\n/).map((l) => l.trim()).filter(Boolean), pts = rows.map((l, i) => { const p = l.split(/[\t;]|\s+|,\s+|(?<=\.\d+),|,(?=\d+$)/).filter(Boolean).map(num); if (p.length !== 2 || p.some(Number.isNaN)) problem(`Line ${i + 1} needs two numbers with a space between them, for example 3 6.2.`); return p; });
    if (pts.length < 3) problem("Write at least three lines with an x and a y each.");
    if (pts.length > 5000) problem("Up to 5,000 pairs, please.");
    const n = pts.length, mean = (k) => pts.reduce((s, p) => s + p[k], 0) / n, [mx, my] = [mean(0), mean(1)], S = (i, j) => pts.reduce((s, p) => s + (p[i] - [mx, my][i]) * (p[j] - [mx, my][j]), 0), xx = S(0, 0), yy = S(1, 1), xy = S(0, 1);
    if (!xx) problem("All x are the same, so there is no line to draw through them.");
    const b = xy / xx, a = my - b * mx, r = yy ? xy / Math.sqrt(xx * yy) : 0, t = Math.abs(r) < 1 ? r * Math.sqrt((n - 2) / (1 - r * r)) : Infinity, p = t === Infinity ? 0 : tBeyond(t, n - 2), at2 = String(at).trim() ? need(at, "Write the x to read the line at, for example 8.") : null;
    const xs = pts.map((q) => q[0]).concat(at2 ?? []), x0 = Math.min(...xs), x1 = Math.max(...xs), pad = (x1 - x0) * 0.06, how = Math.abs(r), eq = `y = ${show(b, 6)}x ${a < 0 ? "-" : "+"} ${show(Math.abs(a), 6)}`;
    return {
      big: { label: "Correlation, r", value: show(r, 6), note: `${how > 0.9 ? "very strong" : how > 0.7 ? "strong" : how > 0.4 ? "middling" : how > 0.2 ? "weak" : "hardly any"}${how > 0.2 ? `, ${r > 0 ? "both grow together" : "one falls when the other grows"}` : ""}` },
      picture: graph({ label: `${n} points and the line ${eq}`, height: 290, x: [x0 - pad, x1 + pad], series: [{ f: (x) => a + b * x }], marks: [...pts.slice(0, 1500).map(([x, y]) => ({ x, y, hue: "var(--cat-eng)" })), ...(at2 != null ? [{ x: at2, y: a + b * at2, label: show(a + b * at2, 6) }] : [])] }),
      rows: [["The line", eq], ["r², what the line explains", `${show(r * r * 100, 6)}%`], at2 != null && [`At x = ${show(at2)}`, show(a + b * at2, 8), at2 < Math.min(...pts.map((q) => q[0])) || at2 > Math.max(...pts.map((q) => q[0])) ? "outside your points, so take it with care" : undefined], ["Chance that it is luck (p)", p < 1e-12 ? "almost 0" : show(p, 4), "two-sided t test"]].filter(Boolean),
      note: "Two things that move together need not cause each other.",
    };
  },
};
