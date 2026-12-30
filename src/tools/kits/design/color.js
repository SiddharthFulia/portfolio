// The maths behind every colour tool. A colour is { r, g, b, a }: sRGB from 0 to
// 1, which may lie outside when it came from a wider space (toGamut mends that).
// Spaces and matrices as in CSS Color 4; contrast as in WCAG 2 and APCA 0.1.9.
import { problem } from "../../problem.js";
import { NAMES } from "./colorNames.js";

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mul = (m, [x, y, z]) => m.map((r) => r[0] * x + r[1] * y + r[2] * z);
const rad = Math.PI / 180;

// ── Between the spaces ─────────────────────────────────────────
export const toLinear = (v) => (Math.abs(v) <= 0.04045 ? v / 12.92 : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4);
export const toGamma = (v) => (Math.abs(v) <= 0.0031308 ? v * 12.92 : Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055));
const RGB_XYZ = [[506752 / 1228815, 87881 / 245763, 12673 / 70218], [87098 / 409605, 175762 / 245763, 12673 / 175545], [7918 / 409605, 87881 / 737289, 1001167 / 1053270]];
const XYZ_RGB = [[12831 / 3959, -329 / 214, -1974 / 3959], [-851781 / 878810, 1648619 / 878810, 36519 / 878810], [705 / 12673, -2585 / 12673, 705 / 667]];
const P3_XYZ = [[608311 / 1250200, 189793 / 714400, 198249 / 1000160], [35783 / 156275, 247089 / 357200, 198249 / 2500400], [0, 32229 / 714400, 5220557 / 5000800]];
const XYZ_P3 = [[446124 / 178915, -333277 / 357830, -72051 / 178915], [-14852 / 17905, 63121 / 35810, 423 / 17905], [11844 / 330415, -50337 / 660830, 316169 / 330415]];
const D65_D50 = [[1.0479297925449969, 0.022946870601609652, -0.05019226628920524], [0.02962780877005599, 0.9904344267538799, -0.017073799063418826], [-0.009243040646204504, 0.015055191490298152, 0.7518742814281371]];
const D50_D65 = [[0.955473421488075, -0.02309845494876471, 0.06325924320057072], [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323], [0.012314014864481998, -0.020507649298898964, 1.330365926242124]];
const LMS = [[0.4122214694707629, 0.5363325372617349, 0.0514459932675022], [0.2119034958178251, 0.6806995506452344, 0.1073969535369405], [0.0883024591900564, 0.2817188391361215, 0.6299787016738222]];
const LAB = [[0.210454268309314, 0.7936177747023054, -0.0040720430116193], [1.9779985324311684, -2.4285922420485799, 0.450593709617411], [0.0259040424655478, 0.7827717124575296, -0.8086757549230774]];
const UNLAB = [[1, 0.3963377773761749, 0.2158037573099136], [1, -0.1055613458156586, -0.0638541728258133], [1, -0.0894841775298119, -1.2914855480194092]];
const UNLMS = [[4.0767416360759574, -3.3077115392580616, 0.2309699031821044], [-1.2684379732850317, 2.6097573492876887, -0.3413193760026573], [-0.0041960761386756, -0.7034186179359362, 1.7076146940746117]];
const D50 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585], E = 216 / 24389, K = 24389 / 27;

const linear = (c) => [toLinear(c.r), toLinear(c.g), toLinear(c.b)];
const fromLinear = ([r, g, b], a = 1) => ({ r: toGamma(r), g: toGamma(g), b: toGamma(b), a });
const polar = ([l, a, b]) => { const c = Math.hypot(a, b); return [l, c, c < 1e-4 ? 0 : (Math.atan2(b, a) / rad + 360) % 360]; };
const flat = ([l, c, h]) => [l, c * Math.cos(h * rad), c * Math.sin(h * rad)];

export const toXyz = (c) => mul(RGB_XYZ, linear(c));
export const toOklab = (c) => mul(LAB, mul(LMS, linear(c)).map(Math.cbrt));
export const fromOklab = (lab, a) => fromLinear(mul(UNLMS, mul(UNLAB, lab).map((v) => v ** 3)), a);
export const toOklch = (c) => polar(toOklab(c));
export const fromOklch = (lch, a) => fromOklab(flat(lch), a);
/** CIE Lab with the white of D50, as CSS and Photoshop mean it. */
export function toLab(c) {
  const [x, y, z] = mul(D65_D50, toXyz(c)).map((v, i) => { const t = v / D50[i]; return t > E ? Math.cbrt(t) : (K * t + 16) / 116; });
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function fromLab([l, a, b], alpha) {
  const y = (l + 16) / 116, x = a / 500 + y, z = y - b / 200;
  const xyz = [x ** 3 > E ? x ** 3 : (116 * x - 16) / K, l > K * E ? y ** 3 : l / K, z ** 3 > E ? z ** 3 : (116 * z - 16) / K].map((v, i) => v * D50[i]);
  return fromLinear(mul(XYZ_RGB, mul(D50_D65, xyz)), alpha);
}
export const toLch = (c) => { const [l, a, b] = toLab(c), k = Math.hypot(a, b); return [l, k, k < 0.015 ? 0 : (Math.atan2(b, a) / rad + 360) % 360]; };
export const fromLch = (lch, a) => fromLab(flat(lch), a);
export const toP3 = (c) => mul(XYZ_P3, toXyz(c)).map(toGamma);
export const fromP3 = (v, a) => fromLinear(mul(XYZ_RGB, mul(P3_XYZ, v.map(toLinear))), a);

function hue({ r, g, b }) {
  const hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
  if (d < 1e-9) return 0;
  return (60 * (hi === r ? (g - b) / d : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) + 360) % 360;
}
export function toHsl(c) {
  const hi = Math.max(c.r, c.g, c.b), lo = Math.min(c.r, c.g, c.b), l = (hi + lo) / 2, d = hi - lo;
  return [hue(c), d < 1e-9 ? 0 : (100 * d) / (1 - Math.abs(2 * l - 1)), l * 100];
}
export function fromHsl([h, s, l], a = 1) {
  const k = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n) => { const t = (n + h / 30 + 1200) % 12; return l / 100 - k * Math.max(-1, Math.min(t - 3, 9 - t, 1)); };
  return { r: f(0), g: f(8), b: f(4), a };
}
export function toHsv(c) { const hi = Math.max(c.r, c.g, c.b), lo = Math.min(c.r, c.g, c.b); return [hue(c), hi < 1e-9 ? 0 : (100 * (hi - lo)) / hi, hi * 100]; }
export function fromHsv([h, s, v], a = 1) {
  const f = (n) => { const t = (n + h / 60 + 600) % 6; return (v / 100) * (1 - (s / 100) * Math.max(0, Math.min(t, 4 - t, 1))); };
  return { r: f(5), g: f(3), b: f(1), a };
}
export const toHwb = (c) => [hue(c), Math.min(c.r, c.g, c.b) * 100, (1 - Math.max(c.r, c.g, c.b)) * 100];
export function fromHwb([h, w, k], a) {
  const sum = w + k;
  if (sum >= 100) return { r: w / sum, g: w / sum, b: w / sum, a: a ?? 1 };
  const p = fromHsl([h, 100, 50]), f = (v) => v * (1 - sum / 100) + w / 100;
  return { r: f(p.r), g: f(p.g), b: f(p.b), a: a ?? 1 };
}
/** The simple sum, without the profile of a printer. */
export function toCmyk({ r, g, b }) { const k = 1 - Math.max(r, g, b); return k > 1 - 1e-9 ? [0, 0, 0, 100] : [...[r, g, b].map((v) => (100 * (1 - v - k)) / (1 - k)), 100 * k]; }
export const fromCmyk = ([c, m, y, k], a = 1) => { const f = (v) => (1 - v / 100) * (1 - k / 100); return { r: f(c), g: f(m), b: f(y), a }; };

// ── What a screen can show ─────────────────────────────────────
export const inGamut = (c, e = 0.0005) => [c.r, c.g, c.b].every((v) => v >= -e && v <= 1 + e);
export const clip = (c) => ({ r: clamp(c.r), g: clamp(c.g), b: clamp(c.b), a: c.a ?? 1 });
const apart = (a, b) => { const p = toOklab(a), q = toOklab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
/** The nearest colour a normal screen can show: less chroma until nobody sees the step (CSS Color 4). */
export function toGamut(c) {
  if (inGamut(c)) return clip(c);
  const [l, ch, h] = toOklch(c), a = c.a ?? 1;
  if (l >= 1) return { r: 1, g: 1, b: 1, a };
  if (l <= 0) return { r: 0, g: 0, b: 0, a };
  let best = clip(c), lo = 0, hi = ch, inside = true;
  if (apart(best, c) < 0.02) return best;
  while (hi - lo > 1e-4) {
    const m = (lo + hi) / 2, now = fromOklch([l, m, h], a);
    if (inside && inGamut(now, 1e-5)) { lo = m; best = clip(now); continue; }
    best = clip(now);
    const e = apart(best, now);
    if (e >= 0.02) hi = m; else { if (0.02 - e < 1e-4) return best; inside = false; lo = m; }
  }
  return best;
}
export const oklch = (l, c, h, a = 1) => toGamut(fromOklch([l, c, h], a));
/** The most chroma a screen has for a lightness and a hue. */
export function mostChroma(l, h) { let lo = 0, hi = 0.4; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (inGamut(fromOklch([l, m, h]), 1e-5)) lo = m; else hi = m; } return lo; }

// ── Writing ────────────────────────────────────────────────────
const byte = (v) => Math.round(clamp(v) * 255);
const two = (n) => n.toString(16).padStart(2, "0");
const n = (v, d = 2) => { const s = Number(v.toFixed(d)); return String(Object.is(s, -0) ? 0 : s); };
const alpha = (a) => ((a ?? 1) < 1 ? ` / ${n(a, 3)}` : "");
export const hex = (c) => { const s = toGamut(c); return `#${two(byte(s.r))}${two(byte(s.g))}${two(byte(s.b))}${(s.a ?? 1) < 1 ? two(byte(s.a)) : ""}`; };
export const rgbText = (c) => { const s = toGamut(c); return `rgb(${byte(s.r)} ${byte(s.g)} ${byte(s.b)}${alpha(s.a)})`; };
const written = {
  hex, rgb: rgbText,
  hsl: (c) => { const [h, s, l] = toHsl(toGamut(c)); return `hsl(${n(h, 1)} ${n(s, 1)}% ${n(l, 1)}%${alpha(c.a)})`; },
  hwb: (c) => { const [h, w, b] = toHwb(toGamut(c)); return `hwb(${n(h, 1)} ${n(w, 1)}% ${n(b, 1)}%${alpha(c.a)})`; },
  oklch: (c) => { const [l, k, h] = toOklch(c); return `oklch(${n(l * 100, 2)}% ${n(k, 4)} ${n(h, 2)}${alpha(c.a)})`; },
  oklab: (c) => { const [l, a, b] = toOklab(c); return `oklab(${n(l * 100, 2)}% ${n(a, 4)} ${n(b, 4)}${alpha(c.a)})`; },
  lab: (c) => { const [l, a, b] = toLab(c); return `lab(${n(l, 2)}% ${n(a, 2)} ${n(b, 2)}${alpha(c.a)})`; },
  lch: (c) => { const [l, k, h] = toLch(c); return `lch(${n(l, 2)}% ${n(k, 2)} ${n(h, 2)}${alpha(c.a)})`; },
  p3: (c) => `color(display-p3 ${toP3(c).map((v) => n(v, 4)).join(" ")}${alpha(c.a)})`,
  cmyk: (c) => `${toCmyk(toGamut(c)).map((v) => `${Math.round(v)}%`).join(" ")}`,
  hsv: (c) => { const [h, s, v] = toHsv(toGamut(c)); return `${Math.round(h)}° ${Math.round(s)}% ${Math.round(v)}%`; },
};
export const write = (c, as = "hex") => written[as](c);

// ── Reading ────────────────────────────────────────────────────
const NAMED = new Map(NAMES);
const amount = (s, whole) => (s === "none" ? 0 : s.endsWith("%") ? (parseFloat(s) / 100) * whole : parseFloat(s));
const angle = (s) => { const v = parseFloat(s); return s === "none" ? 0 : ((/rad$/.test(s) && !/grad$/.test(s) ? v / rad : /grad$/.test(s) ? v * 0.9 : /turn$/.test(s) ? v * 360 : v) % 360 + 360) % 360; };
const READ = {
  rgb: (v, a) => { const [r, g, b] = v.map((x) => clamp(amount(x, 255) / 255)); return { r, g, b, a }; },
  hsl: ([h, s, l], a) => fromHsl([angle(h), clamp(amount(s, 100), 0, 100), clamp(amount(l, 100), 0, 100)], a),
  hsv: ([h, s, v], a) => fromHsv([angle(h), clamp(amount(s, 100), 0, 100), clamp(amount(v, 100), 0, 100)], a),
  hwb: ([h, w, b], a) => fromHwb([angle(h), clamp(amount(w, 100), 0, 100), clamp(amount(b, 100), 0, 100)], a),
  oklch: ([l, c, h], a) => fromOklch([clamp(amount(l, 1)), Math.max(0, amount(c, 0.4)), angle(h)], a),
  oklab: ([l, x, y], a) => fromOklab([clamp(amount(l, 1)), amount(x, 0.4), amount(y, 0.4)], a),
  lab: ([l, x, y], a) => fromLab([clamp(amount(l, 100), 0, 100), amount(x, 125), amount(y, 125)], a),
  lch: ([l, c, h], a) => fromLch([clamp(amount(l, 100), 0, 100), Math.max(0, amount(c, 150)), angle(h)], a),
  cmyk: (v, a) => fromCmyk(v.map((x) => clamp(amount(x, 100), 0, 100)), a),
};
const NUMBER = /^(none|[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?(%|deg|rad|grad|turn|°)?)$/i;

/** Any way people write a colour, or null. */
export function readColor(text) {
  const s = String(text ?? "").trim().toLowerCase().replace(/;$/, "");
  if (NAMED.has(s)) return readColor(NAMED.get(s));
  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const h = /^(?:#|0x)?([0-9a-f]{3,8})$/.exec(s)?.[1];
  if (h && [3, 4, 6, 8].includes(h.length)) {
    const v = (h.length < 6 ? [...h].map((x) => x + x) : h.match(/../g)).map((x) => parseInt(x, 16) / 255);
    return { r: v[0], g: v[1], b: v[2], a: v[3] ?? 1 };
  }
  const m = /^(?:color\(\s*(srgb|display-p3)\s+([^)]*)\)|([a-z]+)\(([^)]*)\)|([\d.%\s,]+))$/.exec(s);
  if (!m) return null;
  const parts = (m[2] ?? m[4] ?? m[5]).replace(/°/g, "").split(/[\s,/]+/).filter(Boolean);
  if (parts.some((p) => !NUMBER.test(p))) return null;
  const name = m[1] ?? (m[5] ? "rgb" : m[3].replace(/^(rgb|hsl)a$/, "$1").replace("hsb", "hsv")), want = name === "cmyk" ? 4 : 3;
  if (parts.length !== want && parts.length !== want + 1) return null;
  const a = parts[want] == null ? 1 : clamp(amount(parts[want], 1)), v = parts.slice(0, want);
  if (m[1]) { const w = v.map((x) => amount(x, 1)); return m[1] === "srgb" ? { r: w[0], g: w[1], b: w[2], a } : fromP3(w, a); }
  const c = READ[name]?.(v, a);
  return c && [c.r, c.g, c.b].every(Number.isFinite) ? c : null;
}
export const colorIn = (text, what = "colour") => readColor(text) ?? problem(`“${String(text).slice(0, 40)}” is not a ${what} I know. Write it like #ff8800, rgb(255 136 0), oklch(75% 0.17 60) or orange.`);
/** A colour the page can be painted with, whatever is typed at the moment. */
export const safe = (text, other = "#808080") => { const c = readColor(text); return c ? hex(c) : other; };

// ── Contrast ───────────────────────────────────────────────────
export const luminance = (c) => { const [r, g, b] = linear(clip(c)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** A see-through colour on a solid one, as a browser paints it. */
export const over = (top, back) => { const a = top.a ?? 1, f = (k) => top[k] * a + back[k] * (1 - a); return { r: f("r"), g: f("g"), b: f("b"), a: 1 }; };
/** APCA: the contrast of the coming guidelines, from -108 to 106. */
export function apca(text, back) {
  const y = (c) => { const s = clip(c), v = 0.2126729 * s.r ** 2.4 + 0.7151522 * s.g ** 2.4 + 0.072175 * s.b ** 2.4; return v > 0.022 ? v : v + (0.022 - v) ** 1.414; };
  const t = y(text), b = y(back);
  if (Math.abs(b - t) < 0.0005) return 0;
  const s = b > t ? (b ** 0.56 - t ** 0.57) * 1.14 : (b ** 0.65 - t ** 0.62) * 1.14;
  return Math.abs(s) < 0.1 ? 0 : (s > 0 ? s - 0.027 : s + 0.027) * 100;
}
export const inkOn = (c) => (contrast(c, { r: 0.05, g: 0.05, b: 0.06 }) > contrast(c, { r: 1, g: 1, b: 1 }) ? "#0e0e12" : "#ffffff");

// ── Differences ────────────────────────────────────────────────
export const delta76 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export function delta94(p, q) {
  const c1 = Math.hypot(p[1], p[2]), c2 = Math.hypot(q[1], q[2]), dc = c1 - c2, dh2 = Math.max(0, (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 - dc * dc);
  return Math.sqrt((p[0] - q[0]) ** 2 + (dc / (1 + 0.045 * c1)) ** 2 + dh2 / (1 + 0.015 * c1) ** 2);
}
export function delta2000([l1, a1, b1], [l2, a2, b2]) {
  const cm = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7, g = 0.5 * (1 - Math.sqrt(cm / (cm + 25 ** 7)));
  const p1 = a1 * (1 + g), p2 = a2 * (1 + g), c1 = Math.hypot(p1, b1), c2 = Math.hypot(p2, b2);
  const at = (a, b) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360), h1 = at(p1, b1), h2 = at(p2, b2);
  let dh = c1 * c2 === 0 ? 0 : h2 - h1;
  if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * rad), l = (l1 + l2) / 2, c = (c1 + c2) / 2;
  const h = c1 * c2 === 0 ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2;
  const t = 1 - 0.17 * Math.cos((h - 30) * rad) + 0.24 * Math.cos(2 * h * rad) + 0.32 * Math.cos((3 * h + 6) * rad) - 0.2 * Math.cos((4 * h - 63) * rad);
  const sl = 1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2), sc = 1 + 0.045 * c, sh = 1 + 0.015 * c * t;
  const rt = -Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * rad) * 2 * Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7));
  return Math.sqrt(((l2 - l1) / sl) ** 2 + ((c2 - c1) / sc) ** 2 + (dH / sh) ** 2 + rt * ((c2 - c1) / sc) * (dH / sh));
}
export const difference = (a, b) => delta2000(toLab(a), toLab(b));

let labs;
/** The named colours of CSS that look most like it: [[name, hex, difference], …]. */
export function nearestNames(c, many = 5) {
  labs ??= NAMES.filter(([k], i) => NAMES.findIndex(([, v]) => v === NAMES[i][1]) === i || k === "gray").map(([k, v]) => [k, v, toLab(readColor(v))]);
  const lab = toLab(toGamut(c));
  return labs.map(([k, v, l]) => [k, v, delta2000(lab, l)]).sort((a, b) => a[2] - b[2]).slice(0, many);
}

// ── Mixing ─────────────────────────────────────────────────────
const SPACES = {
  srgb: [(c) => [c.r, c.g, c.b], ([r, g, b], a) => ({ r, g, b, a })],
  linear: [linear, fromLinear],
  oklab: [toOklab, fromOklab], lab: [toLab, fromLab],
  oklch: [toOklch, fromOklch, 2, 1, 0.002], lch: [toLch, fromLch, 2, 1, 0.5], hsl: [toHsl, fromHsl, 0, 1, 0.1],
};
/** Part t of the way from a to b, as color-mix() does it (alpha is weighed in). */
export function mix(a, b, t, space = "oklab", way = "shorter") {
  const [to, from, hueAt, chromaAt, grey] = SPACES[space], p = to(a), q = to(b);
  const alpha = (a.a ?? 1) * (1 - t) + (b.a ?? 1) * t, weigh = (v, w, i) => (alpha === 0 ? 0 : i === hueAt ? 0 : (v * (a.a ?? 1) * (1 - t) + w * (b.a ?? 1) * t) / alpha);
  const out = p.map((v, i) => weigh(v, q[i], i));
  if (hueAt != null) {
    let h1 = p[hueAt], h2 = q[hueAt];
    if (p[chromaAt] < grey) h1 = h2; else if (q[chromaAt] < grey) h2 = h1;
    const d = h2 - h1;
    if (way === "shorter") { if (d > 180) h1 += 360; else if (d < -180) h2 += 360; } else if (d > 0 && d < 180) h1 += 360; else if (d > -180 && d <= 0) h2 += 360;
    out[hueAt] = (h1 + (h2 - h1) * t + 720) % 360;
  }
  return from(out, alpha);
}

// ── Other eyes ─────────────────────────────────────────────────
// Machado, Oliveira and Fernandes, 2009, for linear RGB: weak (0.5) and missing (1).
export const EYES = {
  protan: { label: "Red weak or missing", weak: [[0.458064, 0.679578, -0.137642], [0.092785, 0.846313, 0.060902], [-0.007494, -0.016807, 1.024301]], none: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]] },
  deutan: { label: "Green weak or missing", weak: [[0.547494, 0.607765, -0.155259], [0.181692, 0.781742, 0.036566], [-0.01041, 0.027275, 0.983136]], none: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]] },
  tritan: { label: "Blue weak or missing", weak: [[1.017277, 0.027029, -0.044306], [-0.006113, 0.958479, 0.047634], [0.006379, 0.248708, 0.744913]], none: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]] },
  achroma: { label: "No colours at all", none: [[0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722], [0.2126, 0.7152, 0.0722]] },
};
export const seenBy = (c, eye, much = "none") => { const m = EYES[eye]?.[much] ?? EYES[eye]?.none; return m ? clip(fromLinear(mul(m, linear(c)), c.a)) : c; };

// ── Scales ─────────────────────────────────────────────────────
/** Steps from light to dark that keep the hue; the colour itself is one of them. */
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHT = [0.977, 0.945, 0.891, 0.82, 0.74, 0.655, 0.565, 0.482, 0.405, 0.338, 0.25];
const FULL = [0.14, 0.28, 0.5, 0.74, 0.93, 1, 0.97, 0.88, 0.75, 0.62, 0.46];
export function shades(color, { exact = true, shift = 0, chroma = 100 } = {}) {
  const [l, c, h] = toOklch(toGamut(color));
  const at = LIGHT.reduce((best, v, i) => (Math.abs(v - l) < Math.abs(LIGHT[best] - l) ? i : best), 0);
  // the curve bends so that it goes through the colour, and stays in order
  const top = Math.min(0.99, Math.max(LIGHT[0], l + 0.01)), end = Math.min(LIGHT.at(-1), l - 0.02), part = (v, from, to) => (v - from) / (to - from || 1);
  const lights = LIGHT.map((v, i) => (!exact ? v : i === at ? l : i < at ? l + part(v, LIGHT[at], LIGHT[0]) * (top - l) : l + part(v, LIGHT[at], LIGHT.at(-1)) * (end - l)));
  const most = c / FULL[at];
  return STEPS.map((step, i) => {
    if (exact && i === at) return { step, color: toGamut(color), own: true };
    const turn = shift * ((i - at) / 10);
    return { step, color: oklch(clamp(lights[i], 0.05, 0.995), Math.max(0, most * FULL[i] * (chroma / 100)), (h + turn + 360) % 360) };
  });
}
