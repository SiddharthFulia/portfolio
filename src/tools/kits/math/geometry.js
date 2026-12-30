// Triangles and circles.
import { arc, circle, fitted, h, line, path, picture, poly, text } from "./draw.js";
import { fixed, need, noted, problem, show } from "./say.js";

const RAD = Math.PI / 180, deg = (a) => a / RAD;
const mid = ([a, b], [c, d]) => [(a + c) / 2, (b + d) / 2];

/** Letters at the corners, lengths beside the sides, angles inside. */
function drawTriangle({ a, b, c, A, B, C }, label, given = {}) {
  const pts = [[0, 0], [c, 0], [b * Math.cos(A * RAD), b * Math.sin(A * RAD)]];
  return picture(label, (w) => Math.min(300, w * 0.85), (w, tall) => {
    const at = fitted(pts, w, tall, 46), p = pts.map(at), m = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
    const out = ([x, y], far) => { const l = Math.hypot(x - m[0], y - m[1]) || 1; return [x + ((x - m[0]) / l) * far, y + ((y - m[1]) / l) * far]; };
    const beside = (i, j, words) => { const [x, y] = mid(p[i], p[j]); let nx = p[j][1] - p[i][1], ny = p[i][0] - p[j][0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if ((m[0] - x) * nx + (m[1] - y) * ny > 0) { nx = -nx; ny = -ny; } return text(x + nx * 20 + nx * words.length * 2.2, y + ny * 18, words, words[0] in given ? undefined : { style: { fill: "var(--accent)" } }); };
    const corner = (i, words, size) => {
      const [j, k] = [0, 1, 2].filter((v) => v !== i), l = Math.min(30, Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]) / 3, Math.hypot(p[k][0] - p[i][0], p[k][1] - p[i][1]) / 3), u = [j, k].map((v) => { const s = Math.hypot(p[v][0] - p[i][0], p[v][1] - p[i][1]) || 1; return [(p[v][0] - p[i][0]) / s, (p[v][1] - p[i][1]) / s]; });
      const [x, y] = out(p[i], 17), q = u.map(([ux, uy]) => [p[i][0] + ux * l, p[i][1] + uy * l]), turn = u[0][0] * u[1][1] - u[0][1] * u[1][0] > 0 ? 1 : 0;
      const right = Math.abs(size - 90) < 1e-9, c2 = Math.min(13, l * 0.6), mark = right ? path(`M${p[i][0] + u[0][0] * c2} ${p[i][1] + u[0][1] * c2}L${p[i][0] + (u[0][0] + u[1][0]) * c2} ${p[i][1] + (u[0][1] + u[1][1]) * c2}L${p[i][0] + u[1][0] * c2} ${p[i][1] + u[1][1] * c2}`, "thin") : path(`M${q[0]}A${l} ${l} 0 0 ${turn} ${q[1]}`, "thin");
      return [mark, text(x, y, words, { cls: "tb" })];
    };
    return [poly(p), corner(0, "A", A), corner(1, "B", B), corner(2, "C", C), beside(1, 2, `a = ${show(a, 5)}`), beside(0, 2, `b = ${show(b, 5)}`), beside(0, 1, `c = ${show(c, 5)}`)];
  });
}

/** Every triangle that fits the given sides and angles (degrees): none, one or two. */
export function triangles(k) {
  const S = ["a", "b", "c"], W = { a: "A", b: "B", c: "C" }, sides = S.filter((s) => k[s] != null), angles = S.filter((s) => k[W[s]] != null).map((s) => W[s]);
  const full = (a, b, c) => { const cos = (x, y, z) => deg(Math.acos(Math.max(-1, Math.min(1, (y * y + z * z - x * x) / (2 * y * z))))), A = cos(a, b, c), B = cos(b, a, c); return { a, b, c, A, B, C: 180 - A - B }; };
  if (sides.length === 3) return k.a + k.b > k.c && k.a + k.c > k.b && k.b + k.c > k.a ? [full(k.a, k.b, k.c)] : [];
  if (angles.length === 2) {
    const g = { ...k }, last = ["A", "B", "C"].find((x) => g[x] == null); g[last] = 180 - angles.reduce((s, x) => s + g[x], 0);
    if (g[last] <= 0) return [];
    const s = sides[0], r = g[s] / Math.sin(g[W[s]] * RAD);
    for (const x of S) g[x] = r * Math.sin(g[W[x]] * RAD);
    return [g];
  }
  const w = angles[0], opp = w.toLowerCase(), t = k[w] * RAD;
  if (!sides.includes(opp)) { const [p, q] = sides, o = Math.sqrt(k[p] ** 2 + k[q] ** 2 - 2 * k[p] * k[q] * Math.cos(t)), g = { [p]: k[p], [q]: k[q], [opp]: o }; const f = full(g.a, g.b, g.c); f[w] = k[w]; return [f]; }
  const other = sides.find((s) => s !== opp), third = S.find((s) => s !== opp && s !== other), sin = (k[other] * Math.sin(t)) / k[opp];
  if (sin > 1 + 1e-12) return [];
  const first = deg(Math.asin(Math.min(1, sin))), out = [];
  for (const v of Math.abs(first - 90) < 1e-5 ? [90] : [first, 180 - first]) {
    const last = 180 - v - k[w];
    if (last > 1e-9) out.push({ [opp]: k[opp], [other]: k[other], [w]: k[w], [W[other]]: v, [W[third]]: last, [third]: (k[opp] / Math.sin(t)) * Math.sin(last * RAD) });
  }
  return out;
}

const side = (id, d) => ({ id, label: `Side ${id}`, type: "number", default: d, placeholder: "empty" }), angle = (id, d) => ({ id: `angle${id}`, label: `Angle ${id}`, type: "number", default: d, unit: "°", placeholder: "empty" });
export const triangleCalculator = {
  kind: "form",
  about: "Side a lies across from angle A, side b from angle B, and side c from angle C.",
  fields: [side("a", "7"), angle("A", ""), side("b", "5"), angle("B", ""), side("c", ""), angle("C", "60")],
  compute(v) {
    const k = {};
    for (const s of ["a", "b", "c"]) if (String(v[s]).trim()) k[s] = need(v[s], `Side ${s} has to be a length above zero, or empty.`, { above: 0 });
    for (const s of ["A", "B", "C"]) if (String(v[`angle${s}`]).trim()) k[s] = need(String(v[`angle${s}`]).replace("°", ""), `Angle ${s} has to be between 0 and 180 degrees, or empty.`, { above: 0, below: 180 });
    const n = Object.keys(k).length;
    if (n < 3) problem(`Fill in three of the six fields. ${n ? `${n === 1 ? "Two" : "One"} more ${n === 1 ? "are" : "is"} missing.` : ""}`.trim());
    if (n > 3) problem(`Three values are enough, and more can contradict each other. Empty ${n === 4 ? "one" : `${n - 3} of them`}.`);
    if (!("a" in k || "b" in k || "c" in k)) problem("Three angles only give the shape, not the size. Empty one and write a side.");
    const found = triangles(k).filter((t) => Object.values(t).every((x) => x > 0 && Number.isFinite(x)));
    if (!found.length) problem("a" in k && "b" in k && "c" in k ? "These sides don't meet: the two shorter ones together have to be longer than the longest." : "No triangle has these values. Check whether each angle lies across from its side.");
    const t = found[0], per = t.a + t.b + t.c, area = 0.5 * t.b * t.c * Math.sin(t.A * RAD);
    const most = Math.max(t.A, t.B, t.C), kind = [Math.abs(t.a - t.b) < 1e-9 * t.a && Math.abs(t.b - t.c) < 1e-9 * t.b ? "all sides equal" : [[t.a, t.b], [t.b, t.c], [t.a, t.c]].some(([x, y]) => Math.abs(x - y) < 1e-9 * x) ? "two sides equal" : "", Math.abs(most - 90) < 1e-7 ? "a right angle" : most > 90 ? "one wide angle" : "all angles sharp"].filter(Boolean).join(", ");
    const say = (x) => `${fixed(x, 4)}°`, about = (x) => `Triangle with the sides ${["a", "b", "c"].map((s) => show(x[s], 5)).join(", ")} and the angles ${["A", "B", "C"].map((s) => say(x[s])).join(", ")}`;
    return {
      big: { label: found[1] ? "Area, the first of two triangles" : "Area", value: show(area, 8), note: noted(kind, area, 8)?.replace(/rounded$/, "numbers rounded") },
      picture: drawTriangle(t, about(t), k),
      // only what was not known before
      rows: [...["a", "b", "c"].filter((s) => !(s in k)).map((s) => [`Side ${s}`, show(t[s], 8)]), ...["A", "B", "C"].filter((s) => !(s in k)).map((s) => [`Angle ${s}`, say(t[s])]), ["All around", show(per, 8)], ["Height on c", show((2 * area) / t.c, 8)], ["Circle inside, radius", show((2 * area) / per, 8)], ["Circle around, radius", show((t.a * t.b * t.c) / (4 * area), 8)]],
      node: found[1] && h("div", null, h("p", { className: "tl-label" }, "A second triangle fits too"), drawTriangle(found[1], about(found[1]), k), h("p", { className: "tl-hint" }, `Sides ${["a", "b", "c"].map((s) => show(found[1][s], 6)).join(", ")}. Angles ${["A", "B", "C"].map((s) => say(found[1][s])).join(", ")}. Area ${show(0.5 * found[1].b * found[1].c * Math.sin(found[1].A * RAD), 8)}.`)),
    };
  },
};

export const pythagorasCalculator = {
  kind: "form",
  fields: [
    { id: "a", label: "Short side a", type: "number", default: "3", placeholder: "empty" },
    { id: "b", label: "Short side b", type: "number", default: "4", placeholder: "empty" },
    { id: "c", label: "Longest side c", type: "number", default: "", placeholder: "empty", hint: "Leave the side you look for empty." },
  ],
  compute(v) {
    const k = Object.fromEntries(["a", "b", "c"].filter((s) => String(v[s]).trim()).map((s) => [s, need(v[s], `Side ${s} has to be a length above zero.`, { above: 0 })])), n = Object.keys(k).length;
    if (n < 2) problem("Write two sides and leave the one you look for empty.");
    if (n === 3) {
      const l = k.a ** 2 + k.b ** 2, r = k.c ** 2, ok = Math.abs(l - r) <= 1e-9 * r;
      return { big: { label: "Is it a right triangle?", value: ok ? "Yes" : "No", note: `a² + b² is ${show(l)}, c² is ${show(r)}` }, picture: ok ? squares(k) : undefined, note: ok ? undefined : l > r ? "The angle across from c is smaller than 90°." : "The angle across from c is larger than 90°." };
    }
    const find = ["a", "b", "c"].find((s) => !(s in k));
    if (find !== "c" && Math.max(k.a ?? 0, k.b ?? 0) >= k.c) problem("Side c is the longest one, across from the right angle. It has to be longer than the other.");
    const other = find === "a" ? "b" : "a"; k[find] = find === "c" ? Math.hypot(k.a, k.b) : Math.sqrt((k.c - k[other]) * (k.c + k[other]));
    return {
      big: { label: `Side ${find}`, value: show(k[find]), note: noted(find === "c" ? `the root of ${show(k.a, 6)}² + ${show(k.b, 6)}²` : `the root of ${show(k.c, 6)}² - ${show(k[other], 6)}²`, k[find]) },
      picture: squares(k),
      rows: [["Angle across from a", `${fixed(deg(Math.atan2(k.a, k.b)), 4)}°`], ["Angle across from b", `${fixed(deg(Math.atan2(k.b, k.a)), 4)}°`], ["Area", show((k.a * k.b) / 2)], ["All around", show(k.a + k.b + k.c)]],
    };
  },
};
/** The proof as a picture: a square on every side, and the two small ones make the large one. */
function squares({ a, b, c }) {
  const pts = { A: [0, 0], B: [a, 0], C: [0, b] };   // the right angle at A, a to the right, b up
  const on = [[[0, 0], [a, 0], [a, -a], [0, -a]], [[0, 0], [0, b], [-b, b], [-b, 0]], [[a, 0], [0, b], [b, b + a], [a + b, a]]], hue = ["var(--cat-eng)", "var(--cat-sim)", "var(--accent)"];
  return picture(`Right triangle with squares of ${show(a * a, 5)}, ${show(b * b, 5)} and ${show(c * c, 5)} on its sides`, (w) => Math.min(340, w), (w, tall) => {
    const at = fitted(on.flat(), w, tall, 12);
    return [on.map((s, i) => { const p = s.map(at), m = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], big = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); return [poly(p, "shape", { style: { stroke: hue[i], fill: `color-mix(in srgb, ${hue[i]} 16%, transparent)` } }), big > 26 && text(m[0], m[1], show([a * a, b * b, c * c][i], 5), { cls: big > 60 ? "tb" : "t" })]; }), poly(Object.values(pts).map(at), "soft", { style: { fill: "var(--text-1)", opacity: 0.85 } })];
  });
}

export const circleCalculator = {
  kind: "form",
  fields: [
    { id: "know", label: "What do you know?", type: "choice", wide: true, options: [["r", "Radius"], ["d", "Diameter"], ["u", "Around"], ["a", "Area"]] },
    { id: "x", label: "Its size", type: "number", default: "5" },
    { id: "angle", label: "A slice of it", type: "slider", min: 1, max: 360, default: 60, unit: "°" },
  ],
  compute({ know, x, angle: w }) {
    const v = need(x, "Write a size above zero, for example 5.", { above: 0 }), r = { r: v, d: v / 2, u: v / (2 * Math.PI), a: Math.sqrt(v / Math.PI) }[know], t = w * RAD, whole = w === 360;
    return {
      big: know === "a" ? { label: "Radius", value: show(r), note: noted("the root of area / π", r) } : { label: "Area", value: show(Math.PI * r * r), note: noted("π × radius × radius", Math.PI * r * r) },
      picture: picture(`Circle with the radius ${show(r, 5)} and a slice of ${w} degrees`, (s) => Math.min(280, s * 0.8), (s, tall) => {
        const R = tall / 2 - 16, cx = s / 2, cy = tall / 2, p = (a) => [cx + R * Math.cos(a), cy - R * Math.sin(a)], m = p(t / 2).map((q, i) => (i ? cy + (q - cy) * 0.62 : cx + (q - cx) * 0.62));
        return [circle(cx, cy, R, "soft"), whole ? circle(cx, cy, R, "tint") : path(`M${cx} ${cy}L${p(0)}A${R} ${R} 0 ${w > 180 ? 1 : 0} 0 ${p(t)}Z`, "shape"), circle(cx, cy, R, "thin"), !whole && path(arc(cx, cy, R, 0, t), "ink", { strokeWidth: 5 }), line(cx - R, cy, cx, cy, "dash"), text(cx - R / 2, cy - 14, `r = ${show(r, 5)}`), circle(cx, cy, 4, "dot"), w > 24 && text(m[0], m[1], `${w}°`)];
      }),
      rows: [["Radius", show(r)], ["Diameter", show(2 * r)], ["All around", show(2 * Math.PI * r)], ["Area", show(Math.PI * r * r)], [`Slice of ${w}°, area`, show((r * r * t) / 2)], ["Its curved edge", show(r * t)], ["Straight line across it", show(2 * r * Math.sin(t / 2))], ["Area between line and edge", show((r * r * (t - Math.sin(t))) / 2)]].filter((q, i) => i !== { a: 0, r: 3, d: 3, u: 3 }[know]).slice(0, whole ? 4 : 8),
    };
  },
};
