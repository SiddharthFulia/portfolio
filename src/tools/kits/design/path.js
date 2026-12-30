// SVG paths as a list of steps with absolute places: [{ c: "M", p: [x, y] }, …].
// c is one of M L H V C S Q T A Z; p holds the numbers as they are written.
import { problem } from "../../problem.js";

const TAKES = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
const NUMBER = /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/iy, FLAG = /[\s,]*([01])/y;
const HELP = "A path starts with M, like M10 10 L90 90.";

/** Finds the path in what was pasted: only the numbers, a <path> or a whole SVG. */
export function pathIn(text) {
  const all = [...text.matchAll(/<path\b[^>]*?\sd\s*=\s*(["'])([\s\S]*?)\1/gi)].map((m) => m[2]);
  if (all.length) return all.join(" ");
  if (/<\w/.test(text)) problem("There is no path in this SVG. Shapes like circle and rect are not paths.");
  return text.replace(/^[\s\S]*?\bd\s*=\s*["']([^"']*)["'][\s\S]*$/, "$1").trim();
}

export function parsePath(d) {
  const out = [];
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, c = null;
  const skip = () => { while (i < d.length && /[\s,]/.test(d[i])) i++; };
  const read = (flag) => { const re = flag ? FLAG : NUMBER; re.lastIndex = i; const m = re.exec(d); if (!m) problem(`This path is not complete after “${d.slice(Math.max(0, i - 14), i).trim() || d.slice(0, 14)}”. ${HELP}`); i = re.lastIndex; return Number(m[1]); };
  for (skip(); i < d.length; skip()) {
    if (/[a-z]/i.test(d[i])) { c = d[i++]; if (TAKES[c.toUpperCase()] == null) problem(`“${c}” is not a step of a path. ${HELP}`); }
    else if (!c || /z/i.test(c)) problem(HELP);
    if (!out.length && !/m/i.test(c)) problem(HELP);
    const up = c.toUpperCase(), rel = c !== up, p = [];
    if (up === "Z") { out.push({ c: "Z", p }); x = sx; y = sy; continue; }
    for (let k = 0; k < TAKES[up]; k++) p.push(read(up === "A" && (k === 3 || k === 4)));
    if (up === "H") { if (rel) p[0] += x; x = p[0]; }
    else if (up === "V") { if (rel) p[0] += y; y = p[0]; }
    else { if (rel) for (let k = up === "A" ? 5 : 0; k < p.length; k += 2) { p[k] += x; p[k + 1] += y; } [x, y] = p.slice(-2); }
    if (up === "M") { sx = x; sy = y; c = rel ? "l" : "L"; }
    out.push({ c: up, p });
    if (out.length > 20_000) problem("This path has more than 20,000 steps, too many to work on by hand.");
  }
  return out.length ? out : problem(HELP);
}

/** Every step with where it starts, and the handle a S or T takes over. */
export function walk(list) {
  let x = 0, y = 0, sx = 0, sy = 0, last = null;
  return list.map((s) => {
    const from = [x, y], own = s.c === "S" ? (last?.k === "c" ? [2 * x - last.at[0], 2 * y - last.at[1]] : [x, y]) : s.c === "T" ? (last?.k === "q" ? [2 * x - last.at[0], 2 * y - last.at[1]] : [x, y]) : null;
    if (s.c === "Z") { x = sx; y = sy; } else if (s.c === "H") x = s.p[0]; else if (s.c === "V") y = s.p[0]; else [x, y] = s.p.slice(-2);
    if (s.c === "M") { sx = x; sy = y; }
    last = s.c === "C" ? { k: "c", at: s.p.slice(2, 4) } : s.c === "S" ? { k: "c", at: s.p.slice(0, 2) } : s.c === "Q" ? { k: "q", at: s.p.slice(0, 2) } : s.c === "T" ? { k: "q", at: own } : null;
    return { ...s, from, to: [x, y], own };
  });
}

/** An arc as cubic curves, as the SVG specification derives it. */
function arcCubics([x1, y1], [rx, ry, turn, large, sweep, x2, y2]) {
  rx = Math.abs(rx); ry = Math.abs(ry);
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return x1 === x2 && y1 === y2 ? [] : [[x1, y1, x2, y2, x2, y2]];
  const f = (turn * Math.PI) / 180, cos = Math.cos(f), sin = Math.sin(f), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, a = cos * dx + sin * dy, b = -sin * dx + cos * dy;
  const grow = Math.sqrt((a * a) / (rx * rx) + (b * b) / (ry * ry)); if (grow > 1) { rx *= grow; ry *= grow; }
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))), u = (k * rx * b) / ry, w = (-k * ry * a) / rx, cx = cos * u - sin * w + (x1 + x2) / 2, cy = sin * u + cos * w + (y1 + y2) / 2;
  const t0 = Math.atan2((b - w) / ry, (a - u) / rx); let d = Math.atan2((-b - w) / ry, (-a - u) / rx) - t0;
  if (sweep && d < 0) d += 2 * Math.PI; if (!sweep && d > 0) d -= 2 * Math.PI;
  const n = Math.ceil(Math.abs(d) / (Math.PI / 2) - 1e-9), e = d / n, h = (4 / 3) * Math.tan(e / 4), at = (t, along) => { const X = rx * (Math.cos(t) - along * Math.sin(t)), Y = ry * (Math.sin(t) + along * Math.cos(t)); return [cos * X - sin * Y + cx, sin * X + cos * Y + cy]; };
  return Array.from({ length: n }, (_, i) => { const t = t0 + i * e; return [...at(t, h), ...at(t + e, -h), ...(i === n - 1 ? [x2, y2] : at(t + e, 0))]; });
}
/** The same picture with only M, L, C and Z. */
export function toCurves(list) {
  return walk(list).flatMap((s) => {
    const [x, y] = s.from;
    if (s.c === "H" || s.c === "V") return [{ c: "L", p: s.to }];
    if (s.c === "S") return [{ c: "C", p: [...s.own, ...s.p] }];
    if (s.c === "Q" || s.c === "T") { const [a, b] = s.c === "Q" ? s.p : s.own, [u, v] = s.to; return [{ c: "C", p: [x + (2 / 3) * (a - x), y + (2 / 3) * (b - y), u + (2 / 3) * (a - u), v + (2 / 3) * (b - v), u, v] }]; }
    if (s.c === "A") return arcCubics(s.from, s.p).map((p) => ({ c: "C", p }));
    return [{ c: s.c, p: s.p }];
  });
}

/** [x, y, width, height] of the drawn line. */
export function boundsOf(list) {
  const xs = [], ys = [], put = (x, y) => { xs.push(x); ys.push(y); };
  for (const s of walk(toCurves(list))) {
    if (s.c === "M") { put(...s.to); continue; }
    put(...s.to);
    if (s.c !== "C") continue;
    for (const axis of [0, 1]) {
      const [a, b, c, d] = [s.from[axis], s.p[axis], s.p[2 + axis], s.p[4 + axis]], A = -a + 3 * b - 3 * c + d, B = 2 * (a - 2 * b + c), C = b - a;
      const roots = Math.abs(A) < 1e-12 ? (Math.abs(B) < 1e-12 ? [] : [-C / B]) : (() => { const q = B * B - 4 * A * C; return q < 0 ? [] : [(-B + Math.sqrt(q)) / (2 * A), (-B - Math.sqrt(q)) / (2 * A)]; })();
      for (const t of roots) if (t > 0 && t < 1) { const m = 1 - t; (axis ? ys : xs).push(m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d); }
    }
  }
  const lo = (l) => l.reduce((a, b) => Math.min(a, b)), hi = (l) => l.reduce((a, b) => Math.max(a, b));
  return [lo(xs), lo(ys), hi(xs) - lo(xs), hi(ys) - lo(ys)];
}

/** Larger or smaller by k and moved; flip mirrors left and right. */
export const place = (list, k, dx = 0, dy = 0, flip = false) => list.map((s) => {
  const X = (v) => v * k * (flip ? -1 : 1) + dx, Y = (v) => v * k + dy;
  if (s.c === "H") return { c: "H", p: [X(s.p[0])] };
  if (s.c === "V") return { c: "V", p: [Y(s.p[0])] };
  if (s.c === "A") return { c: "A", p: [s.p[0] * k, s.p[1] * k, flip ? -s.p[2] : s.p[2], s.p[3], flip ? 1 - s.p[4] : s.p[4], X(s.p[5]), Y(s.p[6])] };
  return { c: s.c, p: s.p.map((v, i) => (i % 2 ? Y(v) : X(v))) };
});

/** One step in two halves that draw the same line. */
export function split(list, i) {
  const s = walk(list)[i];
  if (!s || s.c === "M" || s.c === "A") return list;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], put = (...parts) => [...list.slice(0, i), ...parts, ...list.slice(i + 1)];
  if (["L", "H", "V", "Z"].includes(s.c)) { const m = mid(s.from, s.to); return put({ c: "L", p: m }, s.c === "Z" ? { c: "Z", p: [] } : { c: "L", p: s.to }); }
  const [c] = toCurves(list.slice(0, i + 1)).slice(-1), P = [s.from, c.p.slice(0, 2), c.p.slice(2, 4), c.p.slice(4)], a = mid(P[0], P[1]), b = mid(P[1], P[2]), d = mid(P[2], P[3]), ab = mid(a, b), bd = mid(b, d), m = mid(ab, bd);
  // a step joined to this one gets the handle it had written out
  const next = list[i + 1], own = next && walk(list)[i + 1].own, rest = own ? [{ c: next.c === "S" ? "C" : "Q", p: [...own, ...next.p] }] : next ? [next] : [];
  return [...list.slice(0, i), { c: "C", p: [...a, ...ab, ...m] }, { c: "C", p: [...bd, ...d, ...P[3]] }, ...rest, ...list.slice(i + 2)];
}

/** As text: absolute with spaces, or as short as it gets. */
export function writePath(list, { digits = 2, short = false } = {}) {
  const k = 10 ** digits, r = (v) => Math.round(v * k) / k + 0;
  if (!short) return list.map((s) => `${s.c}${s.p.map(r).join(" ")}`).join(" ");
  // relative places add up from what was written, so rounding does not wander
  let x = 0, y = 0, sx = 0, sy = 0, out = "", was = "";
  const nums = (l) => l.reduce((t, v, i) => { const n = String(v).replace(/^(-?)0\./, "$1."); return t + (i && !(n[0] === "-" || (n[0] === "." && /\.\d*$/.test(t))) ? " " : "") + n; }, "");
  for (const s of list) {
    if (s.c === "Z") { out += "z"; was = "z"; x = sx; y = sy; continue; }
    const rel = s.p.map((v, i) => (s.c === "H" ? v - x : s.c === "V" ? v - y : s.c === "A" ? (i < 5 ? v : v - (i % 2 ? x : y)) : v - (i % 2 ? y : x))).map(r), abs = s.p.map(r);
    let c = s.c.toLowerCase(), p = rel;
    const [ex, ey] = s.c === "H" ? [x + rel[0], y] : s.c === "V" ? [x, y + rel[0]] : [x + rel.at(-2), y + rel.at(-1)];
    if (s.c === "L" && !rel[1]) { c = "h"; p = [rel[0]]; } else if (s.c === "L" && !rel[0]) { c = "v"; p = [rel[1]]; }
    const A = c === "h" ? [r(ex)] : c === "v" ? [r(ey)] : abs;
    if (nums(A).length < nums(p).length) { c = c.toUpperCase(); p = A; }
    const same = c === was || (was === "m" && c === "l") || (was === "M" && c === "L"), text = nums(p);
    out += (same ? (/^[-]/.test(text) || (text[0] === "." && /\.\d*$/.test(out)) ? "" : " ") : c) + text;
    was = c; x = r(ex); y = r(ey);
    if (s.c === "M") { sx = x; sy = y; }
  }
  return out;
}

/** A smooth line through points (Catmull-Rom as curves). `round` closes it. */
export function smooth(pts, { round = false, pull = 1 } = {}) {
  const n = pts.length, at = (i) => (round ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]), out = [{ c: "M", p: [...pts[0]] }];
  for (let i = 0; i < (round ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = pull / 6; out.push({ c: "C", p: [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]] }); }
  if (round) out.push({ c: "Z", p: [] });
  return out;
}
