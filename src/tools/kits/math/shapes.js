// Areas and volumes, each with its own drawing.
import { circle, fitted, h, line, path, picture, poly, rect, text } from "./draw.js";
import { fixed, need, noted, problem, show } from "./say.js";

const PI = Math.PI, len = (id, label, d, shapes) => ({ id, label, type: "number", default: d, when: (v) => shapes.includes(v.shape) });
const UNITS = [["", "no unit"], ["mm", "mm"], ["cm", "cm"], ["m", "m"], ["in", "inches"], ["ft", "feet"]];
const read = (v, id, name) => need(v[id], `Write the ${name}, a number above zero.`, { above: 0, max: 1e9 });
const with2 = (v, unit, p) => `${show(v)}${unit ? ` ${unit}${p}` : ""}`;

// ── Flat shapes: what they need, their area, the way around, the drawing as points
const poly2 = (pts, marks) => (w, tall) => { const at = fitted(pts, w, tall, 44), p = pts.map(at); return [poly(p), ...marks.map(([a, b, words, off, dash]) => { const [x1, y1] = at(a), [x2, y2] = at(b), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (y2 - y1) / l, ny = -(x2 - x1) / l; return [dash && line(x1, y1, x2, y2, "dash"), text((x1 + x2) / 2 + nx * off * (1 + words.length * 0.05), (y1 + y2) / 2 + ny * off, words)]; })]; };
const FLAT = {
  rectangle: ["Rectangle", ([a, b]) => ({ area: a * b, around: 2 * (a + b), more: [["Diagonal", Math.hypot(a, b)]], f: "a × b", draw: poly2([[0, 0], [a, 0], [a, b], [0, b]], [[[0, 0], [a, 0], `a ${show(a, 4)}`, -18], [[a, 0], [a, b], `b ${show(b, 4)}`, -24]]) }), ["a", "b"]],
  triangle: ["Triangle", ([a, , , , ht]) => ({ area: (a * ht) / 2, f: "side × height / 2", draw: poly2([[0, 0], [a, 0], [a * 0.36, ht]], [[[0, 0], [a, 0], `a ${show(a, 4)}`, -18], [[a * 0.36, 0], [a * 0.36, ht], `h ${show(ht, 4)}`, -20, true]]) }), ["a", "ht"]],
  parallelogram: ["Parallelogram", ([a, , , , ht]) => ({ area: a * ht, f: "side × height", draw: poly2([[0, 0], [a, 0], [a + ht * 0.45, ht], [ht * 0.45, ht]], [[[0, 0], [a, 0], `a ${show(a, 4)}`, -18], [[ht * 0.45, 0], [ht * 0.45, ht], `h ${show(ht, 4)}`, -20, true]]) }), ["a", "ht"]],
  trapezoid: ["Trapezoid", ([a, , c, , ht]) => ({ area: ((a + c) / 2) * ht, f: "(a + c) / 2 × height", draw: poly2([[0, 0], [a, 0], [(a - c) * 0.4 + c, ht], [(a - c) * 0.4, ht]], [[[0, 0], [a, 0], `a ${show(a, 4)}`, -18], [[(a - c) * 0.4, ht], [(a - c) * 0.4 + c, ht], `c ${show(c, 4)}`, 18], [[Math.max((a - c) * 0.4, 0) + Math.min(a, c) * 0.2, 0], [Math.max((a - c) * 0.4, 0) + Math.min(a, c) * 0.2, ht], `h ${show(ht, 4)}`, -20, true]]) }), ["a", "c", "ht"]],
  rhombus: ["Rhombus or kite", ([, , , , , d1, d2]) => ({ area: (d1 * d2) / 2, more: [["Side of the rhombus", Math.hypot(d1, d2) / 2]], f: "diagonal × diagonal / 2", draw: poly2([[0, d2 / 2], [d1 / 2, 0], [d1, d2 / 2], [d1 / 2, d2]], [[[0, d2 / 2], [d1, d2 / 2], show(d1, 4), 14, true], [[d1 / 2, 0], [d1 / 2, d2], show(d2, 4), -18, true]]) }), ["d1", "d2"]],
  ellipse: ["Ellipse", ([a, b]) => { const e = ((a - b) / (a + b)) ** 2; return { area: (PI * a * b) / 4, around: (PI * (a + b)) / 2 * (1 + (3 * e) / (10 + Math.sqrt(4 - 3 * e))), f: "π / 4 × width × height", draw: (w, tall) => { const at = fitted([[0, 0], [a, b]], w, tall, 30), [x0, y0] = at([0, 0]), [x1, y1] = at([a, b]), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; return [h("ellipse", { key: 1, cx, cy, rx: (x1 - x0) / 2, ry: (y0 - y1) / 2, className: "ma-shape" }), line(x0, cy, x1, cy, "dash"), line(cx, y0, cx, y1, "dash"), text((x0 + cx) / 2, cy - 14, show(a, 4)), text(cx + 26, (y1 + cy) / 2, show(b, 4))]; } }; }, ["a", "b"]],
  ring: ["Ring", ([, , , , , d1, d2]) => { if (d2 >= d1) problem("The hole has to be smaller than the ring around it."); return { area: (PI * (d1 * d1 - d2 * d2)) / 4, around: PI * (d1 + d2), f: "π / 4 × (outside² - inside²)", draw: (w, tall) => { const R = tall / 2 - 12, r = (R * d2) / d1, cx = w / 2, cy = tall / 2; return [h("path", { key: 1, className: "ma-shape", fillRule: "evenodd", d: `M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0ZM${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` }), line(cx - r, cy, cx + r, cy, "dash"), text(cx, cy - 13, show(d2, 4)), text(cx, cy - (R + r) / 2, show(d1, 4))]; } }; }, ["d1", "d2"]],
  polygon: ["Regular polygon", ([a], { n }) => ({ area: (n * a * a) / (4 * Math.tan(PI / n)), around: n * a, more: [["Radius to a corner", a / (2 * Math.sin(PI / n))], ["Angle in each corner", 180 - 360 / n, "°"]], f: "n × side² / (4 × tan(180° / n))", draw: (w, tall) => { const R = tall / 2 - 26, p = Array.from({ length: n }, (_, i) => { const t = -PI / 2 + PI / n + (2 * PI * i) / n; return [w / 2 + R * Math.cos(t), tall / 2 - R * Math.sin(t)]; }), b = p.at(-1); return [poly(p), text((p[0][0] + b[0]) / 2, p[0][1] + 16, `a ${show(a, 4)}`), text(w / 2, tall / 2, `${n} corners`, { cls: "t2" })]; } }), ["a"]],
};
const NAMES = { a: "Side a", b: "Side b", c: "Side c", ht: "Height", d1: "First length", d2: "Second length" };
const wants = (id) => Object.keys(FLAT).filter((k) => FLAT[k][2].includes(id));
export const areaCalculator = {
  kind: "form",
  fields: [
    { id: "shape", label: "Shape", type: "choice", wide: true, options: Object.entries(FLAT).map(([k, v]) => [k, v[0]]) },
    len("a", "Side a, or width", "8", wants("a")), len("b", "Side b, or height", "5", wants("b")), len("c", "Side c, across from a", "5", wants("c")), len("ht", "Height", "4", wants("ht")),
    len("d1", "Long diagonal, or outside diameter", "8", wants("d1")), len("d2", "Other diagonal, or hole", "5", wants("d2")),
    { id: "n", label: "Corners", type: "slider", min: 3, max: 20, default: 6, when: (v) => v.shape === "polygon" },
    { id: "unit", label: "Measured in", type: "choice", options: UNITS },
  ],
  compute(v) {
    const [name, make, ids] = FLAT[v.shape], got = ["a", "b", "c", "", "ht", "d1", "d2"].map((id) => (ids.includes(id) ? read(v, id, NAMES[id].toLowerCase()) : undefined)), s = make(got, v), per = { mm: 1e-3, cm: 1e-2, m: 1, in: 0.0254, ft: 0.3048 }[v.unit];
    return {
      big: { label: `Area of the ${name.toLowerCase()}`, value: with2(s.area, v.unit, "²"), note: noted(s.f, s.area) },
      picture: picture(`${name}, area ${with2(s.area, v.unit, "²")}`, (w) => Math.min(270, w * 0.8), s.draw),
      rows: [s.around != null && ["All around", with2(s.around, v.unit, ""), v.shape === "ellipse" && got[0] !== got[1] ? "nearly exact, there is no short formula for it" : undefined], ...(s.more ?? []).map(([k, x, u]) => [k, u ? `${fixed(x, 4)}${u}` : with2(x, v.unit, "")]), per && ["In square metres", `${show(s.area * per * per)} m²`], per && ["In square feet", `${show((s.area * per * per) / 0.09290304)} ft²`]].filter(Boolean),
    };
  },
};

// ── Bodies ─────────────────────────────────────────────────────
const oval = (cx, cy, rx, ry, cls, more) => h("ellipse", { cx, cy, rx, ry, className: `ma-${cls}`, ...more });
const half = (cx, cy, rx, ry, front) => `M${cx - rx} ${cy}A${rx} ${ry} 0 0 ${front ? 0 : 1} ${cx + rx} ${cy}`;
/** Scales a width and a height into the box, leaves room for the numbers. */
const room = (w, tall, W, H, side = 70, top = 34) => Math.min((w - 2 * side) / W, (tall - 2 * top) / H);
const BODY = {
  box: ["Box", ["a", "b", "ht"], ([a, b, ht]) => ({ v: a * b * ht, s: 2 * (a * b + a * ht + b * ht), f: "length × width × height", more: [["Longest line inside", Math.hypot(a, b, ht)]], draw: (w, tall) => { const o = 0.42, k = room(w, tall, a + b * o, ht + b * o), [A, B, H] = [a * k, b * k * o, ht * k], x = (w - A - B) / 2, y = (tall + H + B) / 2, F = [[x, y], [x + A, y], [x + A, y - H], [x, y - H]], G = F.map(([p, q]) => [p + B, q - B]); return [line(...F[0], ...G[0], "dash"), line(...G[0], ...G[1], "dash"), line(...G[0], ...G[3], "dash"), poly([F[3], F[2], G[2], G[3]], "shape"), poly([F[1], G[1], G[2], F[2]], "shape", { style: { fill: "rgb(var(--accent-c) / 0.24)" } }), poly(F, "shape"), text(x + A / 2, y + 17, show(a, 4)), text(x + A + B / 2 + 22, y - B / 2 + 8, show(b, 4)), text(x - 28, y - H / 2, show(ht, 4))]; } })],
  cylinder: ["Cylinder", ["d", "ht"], ([d, ht]) => ({ v: (PI * d * d * ht) / 4, s: PI * d * ht + (PI * d * d) / 2, f: "π / 4 × diameter² × height", draw: (w, tall) => { const k = room(w, tall, d, ht + d * 0.3), R = (d * k) / 2, r = R * 0.3, H = ht * k, cx = w / 2, y = (tall + H) / 2; return [path(`M${cx - R} ${y - H}V${y}A${R} ${r} 0 0 0 ${cx + R} ${y}V${y - H}`, "shape"), path(half(cx, y, R, r, false), "dash"), oval(cx, y - H, R, r, "shape", { key: "t" }), line(cx - R, y - H, cx + R, y - H, "dash"), text(cx, y - H - r - 13, show(d, 4)), text(cx + R + 30, y - H / 2, show(ht, 4))]; } })],
  cone: ["Cone", ["d", "ht"], ([d, ht]) => { const s = Math.hypot(d / 2, ht); return { v: (PI * d * d * ht) / 12, s: (PI * d * s) / 2 + (PI * d * d) / 4, f: "π / 12 × diameter² × height", more: [["Side from the tip to the edge", s]], draw: (w, tall) => { const k = room(w, tall, d, ht + d * 0.15), R = (d * k) / 2, r = R * 0.3, H = ht * k, cx = w / 2, y = (tall + H) / 2 - r / 2; return [path(`M${cx - R} ${y}A${R} ${r} 0 0 0 ${cx + R} ${y}L${cx} ${y - H}Z`, "shape"), path(half(cx, y, R, r, false), "dash"), line(cx, y, cx, y - H, "dash"), text(cx + 6, y - H * 0.42, show(ht, 4), { anchor: "start" }), text(cx, y + r + 16, show(d, 4))]; } }; }],
  sphere: ["Ball", ["d"], ([d]) => ({ v: (PI * d ** 3) / 6, s: PI * d * d, f: "π / 6 × diameter³", draw: (w, tall) => { const R = tall / 2 - 16, cx = w / 2, cy = tall / 2; return [circle(cx, cy, R, "shape"), path(half(cx, cy, R, R * 0.28, true), "thin"), path(half(cx, cy, R, R * 0.28, false), "dash"), line(cx - R, cy, cx + R, cy, "ink"), text(cx, cy - 14, show(d, 4))]; } })],
  pyramid: ["Pyramid", ["a", "b", "ht"], ([a, b, ht]) => ({ v: (a * b * ht) / 3, s: a * b + a * Math.hypot(ht, b / 2) + b * Math.hypot(ht, a / 2), f: "length × width × height / 3", draw: (w, tall) => { const o = 0.42, k = room(w, tall, a + b * o, ht + b * o * 0.5), [A, B, H] = [a * k, b * k * o, ht * k], x = (w - A - B) / 2, y = (tall + H) / 2 + B / 4, P = [[x, y], [x + A, y], [x + A + B, y - B], [x + B, y - B]], T = [x + (A + B) / 2, y - B / 2 - H]; return [line(...P[0], ...P[3], "dash"), line(...P[3], ...P[2], "dash"), line(...P[3], ...T, "dash"), line(T[0], T[1], T[0], y - B / 2, "thin"), poly([P[1], P[2], T], "shape", { style: { fill: "rgb(var(--accent-c) / 0.24)" } }), poly([P[0], P[1], T], "shape"), text(x + A / 2, y + 17, show(a, 4)), text(x + A + B / 2 + 24, y - B / 2 + 6, show(b, 4)), text(T[0] - 8, y - B / 2 - H * 0.35, show(ht, 4), { anchor: "end" })]; } })],
  prism: ["Prism with a triangle", ["a", "b", "ht"], ([a, b, ht]) => ({ v: (a * ht * b) / 2, s: a * ht + b * (a + 2 * Math.hypot(a / 2, ht)), f: "side × height / 2 × length", draw: (w, tall) => { const o = 0.42, k = room(w, tall, a + b * o, ht + b * o), [A, B, H] = [a * k, b * k * o, ht * k], x = (w - A - B) / 2, y = (tall + H + B) / 2, F = [[x, y], [x + A, y], [x + A / 2, y - H]], G = F.map(([p, q]) => [p + B, q - B]); return [line(...F[0], ...G[0], "dash"), line(...G[0], ...G[1], "dash"), line(...G[0], ...G[2], "dash"), poly([F[1], G[1], G[2], F[2]], "shape", { style: { fill: "rgb(var(--accent-c) / 0.24)" } }), poly(F, "shape"), line(x + A / 2, y, x + A / 2, y - H, "dash"), text(x + A / 2, y + 17, show(a, 4)), text(x + A + B / 2 + 22, y - B / 2 + 8, show(b, 4)), text(x + A / 2 + 6, y - H * 0.35, show(ht, 4), { anchor: "start" })]; }, note: "Counted with two equal sloping sides." })],
  capsule: ["Capsule", ["d", "ht"], ([d, ht]) => { if (ht < d) problem("The whole length of a capsule is at least as long as its diameter."); const m = ht - d; return { v: (PI * d * d * m) / 4 + (PI * d ** 3) / 6, s: PI * d * ht, f: "a cylinder with half a ball at each end", draw: (w, tall) => { const k = Math.min((w - 40) / ht, (tall - 70) / d), R = (d * k) / 2, L = ht * k, x = (w - L) / 2, cy = tall / 2; return [rect(x, cy - R, L, 2 * R, "shape", { rx: R }), path(`M${x + R} ${cy - R}A${R * 0.3} ${R} 0 0 0 ${x + R} ${cy + R}M${x + L - R} ${cy - R}A${R * 0.3} ${R} 0 0 0 ${x + L - R} ${cy + R}`, "thin"), text(w / 2, cy, show(d, 4)), text(w / 2, cy + R + 17, `whole length ${show(ht, 4)}`)]; } }; }],
  torus: ["Torus", ["d", "t"], ([d, t]) => { if (t * 2 > d) problem("The tube is too thick: twice its thickness has to fit into the outside diameter."); const R = (d - t) / 2, r = t / 2; return { v: 2 * PI * PI * R * r * r, s: 4 * PI * PI * R * r, f: "2 × π² × ring radius × tube radius²", draw: (w, tall) => { const k = Math.min((w - 30) / d, (tall - 30) / (d * 0.62 + t * 0.4)), A = (d / 2) * k, T = t * k, cx = w / 2, cy = tall / 2, H = A * 0.62; return [h("path", { key: 1, className: "ma-shape", fillRule: "evenodd", d: `M${cx - A} ${cy}a${A} ${H} 0 1 0 ${2 * A} 0a${A} ${H} 0 1 0 ${-2 * A} 0ZM${cx - A + T} ${cy - T * 0.1}a${A - T} ${Math.max(1, H - T * 0.62)} 0 1 0 ${2 * (A - T)} 0a${A - T} ${Math.max(1, H - T * 0.62)} 0 1 0 ${-2 * (A - T)} 0Z` }), text(cx - A + T / 2, cy, show(t, 4)), text(cx, cy, `outside ${show(d, 4)}`)]; } }; }],
};
const needs = (id) => Object.keys(BODY).filter((k) => BODY[k][1].includes(id));
export const volumeCalculator = {
  kind: "form",
  fields: [
    { id: "shape", label: "Shape", type: "choice", wide: true, options: Object.entries(BODY).map(([k, v]) => [k, v[0]]) },
    len("a", "Length", "40", needs("a")), len("b", "Width", "25", needs("b")), len("d", "Diameter", "20", needs("d")), len("t", "Thickness of the tube", "5", needs("t")), len("ht", "Height, or whole length", "30", needs("ht")),
    { id: "unit", label: "Measured in", type: "choice", options: UNITS, default: "cm" },
  ],
  compute(v) {
    const [name, ids, make] = BODY[v.shape], s = make(ids.map((id) => read(v, id, { a: "length", b: "width", d: "diameter", t: "thickness", ht: "height" }[id]))), l = { mm: 1e-6, cm: 1e-3, m: 1000, in: 0.016387064, ft: 28.316846592 }[v.unit];
    return {
      big: { label: "Volume", value: with2(s.v, v.unit, "³"), note: noted(s.f, s.v) },
      picture: picture(`${name} with a volume of ${with2(s.v, v.unit, "³")}`, (w) => Math.min(290, w * 0.85), s.draw),
      rows: [l && ["Litres", show(s.v * l)], l && ["US gallons", show((s.v * l) / 3.785411784)], ["Surface", with2(s.s, v.unit, "²")], ...(s.more ?? []).map(([k, x]) => [k, with2(x, v.unit, "")])].filter(Boolean),
      note: s.note,
    };
  },
};
