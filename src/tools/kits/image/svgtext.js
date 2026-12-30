// Shorter SVG text: numbers, paths and colours. Plain functions, no DOM.

/** 0.50 becomes .5 */
export function num(n, digits) {
  const s = String(Number(n.toFixed(digits))); if (s === "-0") return "0";
  return /e/.test(s) ? Number(n.toFixed(digits)).toFixed(digits).replace(/\.?0+$/, "") || "0" : s.replace(/^(-?)0\./, "$1.");
}
/** Numbers in a row with as few spaces as possible: "-" and a second "." need none. */
export function row(list, digits, before = "") {
  let out = "", last = before; const add = (s) => { const near = /[\d.]$/.test(last) && !(s[0] === "-" || (s[0] === "." && last.includes("."))); out += (near ? " " : "") + s; last = s; };
  for (const n of list) add(typeof n === "string" ? n : num(n, digits)); return out;
}

const NEEDS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
/** A path as [[letter, …numbers]], one entry for each piece. Throws on a mistake. */
export function readPath(d) {
  const out = []; let at = 0, letter = null; const skip = () => { while (at < d.length && /[\s,]/.test(d[at])) at++; };
  const number = (flag) => { skip(); if (flag) { const c = d[at]; if (c !== "0" && c !== "1") throw new Error("bad flag"); at++; return Number(c); } const m = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(d.slice(at, at + 48)); if (!m) throw new Error("bad number"); at += m[0].length; return Number(m[0]); };
  for (skip(); at < d.length; skip()) {
    if (/[a-z]/i.test(d[at])) { letter = d[at++]; if (!(letter.toLowerCase() in NEEDS)) throw new Error("bad letter"); } else if (!letter || /z/i.test(letter)) throw new Error("no letter"); else if (letter === "M") letter = "L"; else if (letter === "m") letter = "l";
    if (!out.length && !/m/i.test(letter)) throw new Error("no start"); const l = letter.toLowerCase(), v = []; for (let i = 0; i < NEEDS[l]; i++) v.push(number(l === "a" && (i === 3 || i === 4))); out.push([letter, ...v]);
  }
  return out;
}
/** The same path in fewer letters. Every point is rounded from its true place, so mistakes don't add up. */
export function shortPath(d, digits = 2) {
  const p = 10 ** digits, r = (n) => Math.round(n * p) / p; let x = 0, y = 0, X = 0, Y = 0, sx = 0, sy = 0, SX = 0, SY = 0, out = "", last = "", said = "", ctrl = null, real = null, kind = "";
  for (const [letter, ...v] of readPath(d)) {
    const rel = letter !== letter.toUpperCase(), a = rel ? [x, y] : [0, 0]; let l = letter.toUpperCase(), pts;
    if (l === "Z") { if (said !== "z") { out += "z"; said = "z"; last = "z"; } x = sx; y = sy; X = SX; Y = SY; ctrl = null; kind = "Z"; continue; }
    // the true places, then the rounded ones
    if (l === "H") pts = [v[0] + a[0], y]; else if (l === "V") pts = [x, v[0] + a[1]]; else if (l === "A") pts = [v[5] + a[0], v[6] + a[1]]; else pts = v.map((n, i) => n + a[i % 2]);
    // S and T lean on the piece before; here they get their own point back, so that nothing leans on a rounded one
    if (l === "S" || l === "T") { const k = l === "S" ? "C" : "Q"; pts.unshift(...(kind === k && real ? [2 * x - real[0], 2 * y - real[1]] : [x, y])); l = k; }
    real = l === "C" ? [pts[2], pts[3]] : l === "Q" ? [pts[0], pts[1]] : null;
    const q = pts.map(r), ex = q.at(-2), ey = q.at(-1); if (l === "H" || l === "V") l = "L";
    let args = q; if (l === "L" && kind !== "") { if (ey === Y) { l = "H"; args = [ex]; } else if (ex === X) { l = "V"; args = [ey]; } }
    const mirror = (k) => (kind === k && ctrl ? [r(2 * X - ctrl[0]), r(2 * Y - ctrl[1])] : [X, Y]);
    let c = null; if (l === "C") { const m = mirror("C"); c = [q[2], q[3]]; if (m[0] === q[0] && m[1] === q[1]) { l = "S"; args = q.slice(2); } } else if (l === "Q") { const m = mirror("Q"); c = [q[0], q[1]]; if (kind === "Q" && m[0] === q[0] && m[1] === q[1]) { l = "T"; args = q.slice(2); } }
    const from = l === "H" ? [X] : l === "V" ? [Y] : [X, Y], arc = l === "A" ? [Math.abs(v[0]), Math.abs(v[1])].map((n) => num(n, digits + 1)).concat(num(v[2], 2), String(v[3]), String(v[4])) : [];
    const write = (abs) => { const w = abs ? l : l.toLowerCase(), list = [...arc, ...args.map((n, i) => (abs ? n : r(n - from[i % 2])))], same = w === said && !/m/i.test(w), first = w === (said === "M" ? "L" : said === "m" ? "l" : ""), t = row(list, digits, same || first ? last : ""); return { t: same || first ? t : w + t, w, last: num1(list.at(-1), digits) }; };
    const A = write(true), B = write(false), best = B.t.length < A.t.length || (B.t.length === A.t.length && B.w === said) ? B : A;
    out += best.t; said = best.w; last = best.last; x = pts.at(-2); y = pts.at(-1); X = ex; Y = ey; if (l === "M") { sx = x; sy = y; SX = X; SY = Y; } ctrl = c; kind = /[CS]/.test(l) ? "C" : /[QT]/.test(l) ? "Q" : l;
  }
  return out;
}
const num1 = (n, digits) => (typeof n === "string" ? n : num(n, digits));

const NAMES = { black: "#000", white: "#fff", red: "red", blue: "#00f", yellow: "#ff0", lime: "#0f0", magenta: "#f0f", fuchsia: "#f0f", cyan: "#0ff", aqua: "#0ff" };
/** The shortest way to write a colour that stays the same. */
export function shortColor(s) {
  const t = s.trim(), low = t.toLowerCase(); if (NAMES[low]) return NAMES[low];
  const m = /^rgb\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)$/.exec(low); let h = m && m.slice(1).every((n) => n <= 255) ? `#${m.slice(1).map((n) => Number(n).toString(16).padStart(2, "0")).join("")}` : /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(low) ? low : null; if (!h) return t;
  if (h.length === 7 && h[1] === h[2] && h[3] === h[4] && h[5] === h[6]) h = `#${h[1]}${h[3]}${h[5]}`; return h === "#f00" ? "red" : h;
}
/** Moves and turns: places as fine as the paths, everything else finer, because it multiplies. */
export const shortTransform = (s, digits) => s.trim().replace(/\s*(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)[\s,]*/g, (_, name, list) => { const v = list.trim().split(/[\s,]+/).map(Number); if (v.some((n) => !Number.isFinite(n))) return `${name}(${list})`; const fine = digits + 3; return `${name}(${v.map((n, i) => num(n, name === "translate" || (name === "matrix" && i > 3) || (name === "rotate" && i > 0) ? digits + 1 : fine)).join(" ")})`; });
/** How far a transform enlarges at most. */
export function scaleOf(s = "") { let k = 1; for (const [, name, list] of s.matchAll(/(matrix|scale)\s*\(([^)]*)\)/g)) { const v = list.trim().split(/[\s,]+/).map(Number); k *= name === "scale" ? Math.max(Math.abs(v[0]), Math.abs(v[1] ?? v[0])) : Math.max(Math.hypot(v[0], v[1]), Math.hypot(v[2], v[3])); } return Number.isFinite(k) && k > 0 ? k : 1; }
/** The colours in it, the most used first. */
export function colorsIn(text) { const n = new Map(); for (const [, c] of text.matchAll(/(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*[=:]\s*["']?\s*(#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|[a-z]+)/gi)) { const low = c.toLowerCase(); if (!/^(none|inherit|currentcolor|transparent|url|context)/.test(low)) n.set(c, (n.get(c) ?? 0) + 1); } return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c); }
/** Another colour in place of one, wherever it is a colour and not a word or a name. */
export const recolor = (text, map) => text.replace(/((?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*[=:]\s*["']?\s*)(#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|[a-z]+)/gi, (all, head, c) => (map[c] ? head + map[c] : all));
