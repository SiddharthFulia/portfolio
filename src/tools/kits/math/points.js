// Two points, and vectors.
import { splitNumbers } from "../../parts/numbers.js";
import { circle, fitted, graph, line, path, picture, poly, text } from "./draw.js";
import { parseQ, toNumber } from "./rational.js";
import { fixed, need, noted, problem, show } from "./say.js";

const deg = (a) => (a * 180) / Math.PI;
export const distanceAndSlope = {
  kind: "form",
  fields: [["x1", "First point, x", "1"], ["y1", "First point, y", "2"], ["x2", "Second point, x", "5"], ["y2", "Second point, y", "5"]].map(([id, label, d]) => ({ id, label, type: "number", default: d, min: -1 })),
  compute(v) {
    const [a, b, c, d] = ["x1", "y1", "x2", "y2"].map((k) => need(v[k], "Write all four numbers, for example 1, 2, 5 and 5.", { min: -1e9, max: 1e9 })), dx = c - a, dy = d - b, far = Math.hypot(dx, dy);
    if (!far) problem("Both points are the same. Move one of them.");
    const m = dy / dx, up = dx === 0, k = b - m * a, half = Math.max(Math.abs(dx), Math.abs(dy)) * 0.8, mx = (a + c) / 2, my = (b + d) / 2;
    const line2 = up ? `x = ${show(a)}` : `y = ${m === 0 ? "" : m === 1 ? "x" : m === -1 ? "-x" : `${show(m, 8)}x`}${m === 0 ? show(k, 8) : Math.abs(k) < 1e-12 ? "" : ` ${k < 0 ? "-" : "+"} ${show(Math.abs(k), 8)}`}`;
    return {
      big: { label: "Distance", value: show(far), note: noted(`the root of ${show(dx, 6)}² + ${show(dy, 6)}²`, far) },
      picture: graph({ label: `A line through (${show(a, 4)}, ${show(b, 4)}) and (${show(c, 4)}, ${show(d, 4)})`, height: 300, equal: true, x: [mx - half * 1.35, mx + half * 1.35], y: [my - half * 0.95, my + half * 0.95], series: up ? [] : [{ f: (x) => m * x + k }, { data: [[a, b], [c, b], [c, d]], dash: true, hue: "var(--cat-eng)" }], lines: up ? [{ x: a, hue: "var(--accent)" }] : [], marks: [{ x: a, y: b, label: `(${show(a, 4)}, ${show(b, 4)})` }, { x: c, y: d, label: `(${show(c, 4)}, ${show(d, 4)})`, side: "left" }], read: !up }),
      rows: [["Slope", up ? "straight up" : show(m), up ? "a vertical line has no slope" : `${show(dy, 6)} up for ${show(dx, 6)} across, ${fixed(m * 100, 2)}%`], ["Angle", `${fixed(deg(Math.atan2(dy, dx)), 4)}°`], ["Point in the middle", `(${show(mx)}, ${show(my)})`], ["The line", line2]],
    };
  },
};

const vector = (t, which) => {
  const p = splitNumbers(String(t).replace(/[()[\]<>]/g, " ")).map((s) => { const q = parseQ(s); return q ? toNumber(q) : NaN; });
  if (p.length < 2 || p.length > 3 || p.some((x) => !(Math.abs(x) <= 1e9))) problem(`Write the ${which} vector as two or three numbers, for example 3, 4 or 1, 0, 2.`);
  return p;
};
const say = (v) => `(${v.map((x) => show(Math.abs(x) < 1e-13 ? 0 : x, 8)).join(", ")})`;
export const vectorCalculator = {
  kind: "form",
  fields: [
    { id: "a", label: "Vector a", type: "text", default: "4, 1", hint: "Two numbers in the plane, three in space" },
    { id: "b", label: "Vector b", type: "text", default: "1, 3" },
    { id: "s", label: "Stretch a by", type: "number", default: "1", min: -1 },
    { id: "t", label: "Stretch b by", type: "number", default: "1", min: -1 },
  ],
  compute(v) {
    const [s, t] = [v.s, v.t].map((x) => need(x, "Write how much to stretch, for example 2 or -1.", { min: -1e6, max: 1e6 })), a = vector(v.a, "first").map((x) => x * s), b = vector(v.b, "second").map((x) => x * t);
    if (a.length !== b.length) problem("One vector lies in the plane and one in space. Give both two numbers, or both three.");
    const sum = a.map((x, i) => x + b[i]), diff = a.map((x, i) => x - b[i]), dot = a.reduce((n, x, i) => n + x * b[i], 0), A = Math.hypot(...a), B = Math.hypot(...b), three = a.length === 3;
    const cross = three ? [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] : null, flat = three ? Math.hypot(...cross) : a[0] * b[1] - a[1] * b[0], angle = A && B ? deg(Math.atan2(Math.abs(flat), dot)) : null;
    return {
      big: { label: "a + b", value: say(sum) },
      picture: arrows(a, b, sum, three),
      rows: [["a - b", say(diff)], ["Dot product", show(dot), dot === 0 && A && B ? "zero: they stand at a right angle" : undefined], three ? ["Cross product", say(cross)] : ["Cross product", show(flat), "the area of the shape between them, with its sign"], ["Angle between them", angle == null ? "none, one has no length" : `${fixed(angle, 4)}°`], ["Length of a", show(A)], ["Length of b", show(B)], ["Length of a + b", show(Math.hypot(...sum))], ...(A ? [["a with length 1", say(a.map((x) => x / A))]] : []), ...(B ? [["Shadow of a on b", say(b.map((x) => (x * dot) / (B * B)))]] : [])],
    };
  },
};
function arrows(a, b, sum, three) {
  // space is drawn from the side: x to the lower left, y to the right, z up
  const flat = (v) => (three ? [v[1] - v[0] * 0.5, v[2] - v[0] * 0.4] : v), pts = [[0, 0], a, b, sum].map((p, i) => (i ? flat(p) : p));
  return picture(`Arrows for a ${say(a)}, b ${say(b)} and their sum ${say(sum)}`, 290, (w, tall) => {
    const size = Math.max(...pts.flat().map(Math.abs)) || 1, ends = three ? [[size * 0.9, 0, 0], [0, size * 0.9, 0], [0, 0, size * 0.9]].map(flat) : [], at = fitted([...pts, ...ends], w, tall, 40), O = at([0, 0]);
    const arrow = (p, words, hue, from = [0, 0]) => { const [x, y] = at(p), [ox, oy] = at(from), l = Math.hypot(x - ox, y - oy); if (l < 3) return null; const u = [(x - ox) / l, (y - oy) / l]; return [line(ox, oy, x - u[0] * 8, y - u[1] * 8, "ink", { style: { stroke: hue } }), path(`M${x} ${y}L${x - u[0] * 14 - u[1] * 6} ${y - u[1] * 14 + u[0] * 6}L${x - u[0] * 14 + u[1] * 6} ${y - u[1] * 14 - u[0] * 6}Z`, "fill", { style: { fill: hue } }), words && text(Math.max(20, Math.min(w - 26, x + u[0] * 18)), Math.max(10, Math.min(tall - 10, y + u[1] * 18)), words, { cls: "tb" })]; };
    return [three ? ends.map((p, i) => [line(...O, ...at(p), "axis"), text(...at(p.map((q) => q * 1.08)), "xyz"[i], { cls: "t2" })]) : [line(0, O[1], w, O[1], "axis"), line(O[0], 0, O[0], tall, "axis")], poly([[0, 0], pts[1], pts[3], pts[2]].map(at), "tint"), line(...at(pts[1]), ...at(pts[3]), "dash"), line(...at(pts[2]), ...at(pts[3]), "dash"), arrow(pts[1], "a", "var(--cat-eng)"), arrow(pts[2], "b", "var(--cat-sim)"), arrow(pts[3], "a + b", "var(--accent)"), circle(...O, 4, "dot")];
  });
}
