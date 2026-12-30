// What a converted number looks like: a balance, two thermometers, a road, a
// ruler, bottles, a speedometer, a floor and machines. All of them are to scale.
import { circle, graph, group, h, line, path, picture, poly, rect, text, ticks } from "./draw.js";
import { fixed, show } from "./say.js";

const GIVEN = "var(--cat-eng)", GOT = "var(--accent)", INK = "#0b0b0f";
const within = (w, x, half) => Math.max(half, Math.min(w - half, x));

/** 70 as 50 and 20: three weights of 1, 2 or 5 at most, and one for what is left. */
export function weights(v) {
  const out = []; let rest = v;
  while (rest > v * 1e-4 && out.length < 3) { const near = rest * (1 + 1e-9), ten = 10 ** Math.floor(Math.log10(near)), k = [5, 2, 1].find((n) => n * ten <= near); out.push(k * ten); rest -= k * ten; }
  if (rest > v * 1e-4) out.push(rest);
  return out;
}
export const balance = (a, sa, b, sb) => picture(`Weights of ${show(a, 6)} ${sa} and ${show(b, 6)} ${sb} on a balance that stands level`, 236, (w) => {
  const mid = w / 2, arm = Math.min(176, mid / 2 + 6), half = Math.min(96, arm - 7, mid - arm), top = 26, pan = 156;
  const side = (x, v, sign, hue, ink) => {
    const all = weights(v), size = all.map((n) => Math.cbrt(n / all[0])), k = Math.min(48, (2 * half - 14 - 5 * all.length) / Math.max(1, size.reduce((n, s) => n + s, 0))), long = size.reduce((n, s) => n + s * k + 5, -5); let at = x - long / 2;
    return group(sign, line(x, top, x - half, pan, "thin"), line(x, top, x + half, pan, "thin"),
      all.map((n, i) => { const s = size[i] * k, c = at + s / 2; at += s + 5; return h("g", { key: i }, circle(c, pan - s * 1.02 - s * 0.13, s * 0.17, "fill", { style: { fill: hue } }), path(`M${c - s / 2} ${pan}l${s * 0.1} ${-s * 0.94}q${s * 0.02} ${-s * 0.08} ${s * 0.1} ${-s * 0.08}h${s * 0.56}q${s * 0.08} 0 ${s * 0.1} ${s * 0.08}l${s * 0.1} ${s * 0.94}z`, "fill", { style: { fill: hue } }), s > 23 && text(c, pan - s * 0.45, show(n, 3), { cls: "in", style: { fill: ink, fontSize: Math.min(15, s * 0.42) } })); }),
      path(`M${x - half} ${pan}q${half * 0.25} 17 ${half * 0.6} 17h${half * 0.8}q${half * 0.35} 0 ${half * 0.6} -17z`, "tint"), line(x - half, pan, x + half, pan, "ink", { style: { stroke: "var(--text-2)" } }), text(x, pan + 34, `${show(v, 6)} ${sign}`, { style: { fill: hue === GOT ? GOT : undefined } }));
  };
  return [line(mid, top - 8, mid, 214, "ink", { strokeWidth: 5, style: { stroke: "var(--text-2)" } }), rect(mid - 46, 212, 92, 9, "fill", { rx: 4, style: { fill: "var(--text-2)" } }), line(mid - arm, top, mid + arm, top, "ink", { strokeWidth: 5, style: { stroke: "var(--text-2)" } }), circle(mid, top, 7, "dot"), side(mid - arm, a, sa, GIVEN, INK), side(mid + arm, b, sb, GOT, "var(--accent-ink)")];
});

const WARM = [[-273.15, "absolute zero"], [-196, "liquid nitrogen"], [-78.5, "dry ice"], [-40, "same on both"], [-18, "a freezer"], [0, "water freezes"], [21, "a warm room"], [37, "the body"], [60, "hot tea"], [100, "water boils"], [180, "a cake bakes"], [660, "aluminium melts"], [1064, "gold melts"], [1538, "iron melts"], [5500, "face of the sun"]];
export const thermometers = (c, f) => picture(`Two thermometers side by side: ${show(c, 6)} °C and ${show(f, 6)} °F stand at the same height`, 330, (w, tall) => {
  const [lo, hi] = c >= -24 && c <= 50 ? [-30, 60] : c >= -34 && c <= 118 ? [-45, 130] : c < 0 ? [Math.max(-290, c * 1.25), 40] : c <= 300 ? [-20, 330] : [0, c * 1.2];
  const top = 34, end = tall - 42, Y = (v) => end - ((v - lo) / (hi - lo)) * (end - top), mid = w < 480 ? w - 112 : w / 2, y = Y(c), F = (v) => v * 1.8 + 32;
  const tube = (x, hue) => [rect(x - 9, top - 14, 18, end - top + 24, "soft", { rx: 9 }), circle(x, end + 18, 17, "soft"), circle(x, end + 18, 12.5, "fill", { style: { fill: hue } }), rect(x - 4.5, y, 9, end + 14 - y, "fill", { rx: 4, style: { fill: hue } })];
  const kept = []; [...WARM].filter(([v]) => v > lo && v < hi).sort((a, b) => Math.abs(a[0] - c) - Math.abs(b[0] - c)).forEach((p) => { if (kept.every((q) => Math.abs(Y(q[0]) - Y(p[0])) > 21)) kept.push(p); });
  const far = (v) => Math.abs(Y(v) - y) > 17;
  return [
    kept.map(([v, words]) => [line(4, Y(v), mid + 30, Y(v), "dash", { strokeWidth: 1, opacity: 0.7 }), text(0, Y(v), words, { cls: "t2", anchor: "start" })]),
    tube(mid - 30, GIVEN), tube(mid + 30, GOT), text(mid - 30, 9, "°C"), text(mid + 30, 9, "°F"),
    ticks(lo, hi, 7).filter((v) => v >= -273.15).map((v) => [line(mid - 46, Y(v), mid - 41, Y(v), "axis"), far(v) && text(mid - 50, Y(v), show(v, 6), { cls: "t2", anchor: "end" })]),
    ticks(F(lo), F(hi), 7).map((v) => [(v - 32) / 1.8, v]).filter(([v]) => v >= -273.15).map(([v, n]) => [line(mid + 41, Y(v), mid + 46, Y(v), "axis"), far(v) && text(mid + 50, Y(v), show(n, 6), { cls: "t2", anchor: "start" })]),
    line(mid - 46, y, mid + 46, y, "ink", { strokeWidth: 2, style: { stroke: "var(--text-1)" } }), text(mid - 50, y, show(c, 5), { anchor: "end" }), text(mid + 50, y, show(f, 5), { anchor: "start", style: { fill: GOT } }),
  ];
});

export const road = (km, mi) => picture(`A road of ${show(km, 6)} km with a post at every step in kilometres and in miles, ${show(mi, 6)} of them in miles`, 214, (w) => {
  const N = 300, P = Array.from({ length: N + 1 }, (_, i) => [26 + (i / N) * (w - 52), 104 - Math.sin((i / N) * Math.PI * (w < 460 ? 2 : 3)) * 40]), S = [0];
  for (let i = 1; i <= N; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const on = (t) => { const i = Math.min(N - 1, Math.max(0, S.findIndex((s) => s >= t * S[N]) - 1)), [a, b] = [P[i], P[i + 1]], k = (t * S[N] - S[i]) / (S[i + 1] - S[i] || 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[1] - a[1]) / d, -(b[0] - a[0]) / d]; };
  const d = P.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(""), most = Math.max(3, Math.floor(S[N] / 48));
  const posts = (all, up, hue) => (all > 0 ? ticks(0, all, all <= most ? all : most).filter((v) => v > 0 && v < all * 0.94) : []).map((v) => { const [x, y, nx, ny] = on(v / all), far = up ? 1 : -1; return h("g", { key: v }, line(x + nx * 10 * far, y + ny * 10 * far, x + nx * 17 * far, y + ny * 17 * far, "ink", { style: { stroke: hue } }), text(x + nx * 28 * far, y + ny * 28 * far, show(v, 5), { cls: "t2" })); });
  const [ex, ey] = P[N];
  return [path(d, "ink", { style: { stroke: "rgb(var(--ink-1-c) / 0.16)" }, strokeWidth: 18 }), path(d, "dash", { strokeDasharray: "9 9", style: { stroke: "var(--text-1)" }, opacity: 0.6 }), group("a", posts(km, true, GIVEN)), group("b", posts(mi, false, GOT)), circle(P[0][0], P[0][1], 7, "dot"), line(ex, ey, ex, ey - 34, "ink", { style: { stroke: "var(--text-1)" } }), path(`M${ex} ${ey - 34}h-20l5 6.5l-5 6.5h20z`, "fill"), circle(ex, ey, 5, "dot"),
    text(0, 10, `${show(km, 6)} km`, { anchor: "start", style: { fill: GIVEN } }), text(0, 202, `${show(mi, 6)} mi`, { anchor: "start", style: { fill: GOT } })];
});

/** A ruler close up, with sixteenths of an inch on one edge and millimetres on the other. */
export const closeRuler = (inch, sixteenth) => picture(`A ruler close up at ${show(inch, 6)} inches, ${show(inch * 2.54, 6)} centimetres`, 172, (w) => {
  const span = w < 460 ? 2.4 : 4.2, a = Math.max(-0.12, inch - span * 0.55), X = (v) => ((v - a) / span) * w, top = 32, low = 134, at = X(inch), out = [];
  for (let i = Math.ceil(a * 16); i <= (a + span) * 16; i++) if (i >= 0) { const long = i % 16 === 0 ? 36 : i % 8 === 0 ? 27 : i % 4 === 0 ? 20 : i % 2 === 0 ? 14 : 9, x = X(i / 16); out.push(line(x, top, x, top + long, "axis", { key: `i${i}`, strokeWidth: i % 16 ? 1 : 2 })); if (i % 16 === 0 && x > 12 && x < w - 22) out.push(text(x + 6, top + 33, show(i / 16, 7), { key: `n${i}`, anchor: "start" })); }
  for (let i = Math.ceil(a * 25.4); i <= (a + span) * 25.4; i++) if (i >= 0) { const x = X(i / 25.4); out.push(line(x, low, x, low - (i % 10 === 0 ? 28 : i % 5 === 0 ? 20 : 12), "axis", { key: `m${i}`, strokeWidth: i % 10 ? 1 : 2 })); if (i % 10 === 0 && x > 12 && x < w - 18) out.push(text(x, low - 37, show(i / 10, 7), { key: `c${i}`, cls: "t2" })); }
  return [rect(0.75, top, w - 1.5, low - top, "shape", { rx: 6, style: { strokeWidth: 1.5 } }), out, line(at, top - 8, at, low + 8, "ink", { strokeWidth: 3, style: { stroke: "var(--rose)" } }), text(within(w, at, 58), 13, sixteenth), text(within(w, at, 50), 155, `${show(inch * 2.54, 6)} cm`, { style: { fill: GOT } })];
});

const BOTTLE = "M4 0h4v4q0 2.5 2 4.5q2 1.8 2 4.5v14q0 3 -3 3h-6q-3 0 -3 -3v-14q0 -2.700 2 -4.500q2 -2 2 -4.500z", JUG = "M5 0h7v5h3q8 2 8 10v20q0 4 -4 4h-15q-4 0 -4 -4v-22q0 -5 5 -8zM16 12q-1 0 -1 1.500v7q0 1.500 1.500 1.500t1.500 -1.500v-5q0 -3.500 -2 -3.500z";
/** Litres as bottles, and the same as gallon jugs, American and British. */
export const bottles = (l, us, uk) => {
  const each = l <= 60 ? 1 : 10 ** Math.ceil(Math.log10(l / 60)), sets = [[l, "l", BOTTLE, 12, 30, GIVEN, 1], [us, "US gal", JUG, 23, 39, GOT, 1], [uk, "UK gal", JUG, 23, 39, "var(--cat-sim)", 1.063]].map(([v, sign, d, wide, high, hue, k]) => ({ v, sign, d, wide: wide * k, high: high * k, hue, k, n: v / each }));
  const plan = (w) => { let y = 0; return sets.map((s) => { const across = Math.max(1, Math.floor((w + 6) / (s.wide + 6))), rows = Math.max(1, Math.ceil(Math.ceil(s.n - 1e-9) / across)), here = y; y += 24 + rows * (s.high + 7) + 9; return { ...s, across, y: here, end: y }; }); };
  return picture(`${show(l, 6)} litres as bottles, ${show(us, 6)} American and ${show(uk, 6)} British gallons as jugs${each > 1 ? `, each for ${show(each)}` : ""}`, (w) => plan(w).at(-1).end, (w) => plan(w).map((s, k) => group(s.sign,
    h("text", { x: 0, y: s.y + 10, className: "ma-t", dominantBaseline: "central" }, `${show(s.v, 6)} ${s.sign}`, each > 1 && h("tspan", { className: "ma-t2", dx: 8 }, `each stands for ${show(each)}`)),
    Array.from({ length: Math.max(0, Math.ceil(s.n - 1e-9)) }, (_, i) => { const part = Math.min(1, s.n - i), id = `ma-pour-${k}`; return h("g", { key: i, transform: `translate(${(i % s.across) * (s.wide + 6)} ${s.y + 24 + Math.floor(i / s.across) * (s.high + 7)}) scale(${s.k})` }, part < 0.999 && h("clipPath", { id }, h("rect", { x: -1, y: (s.high / s.k) * (1 - part), width: 40, height: 60 })), h("path", { d: s.d, fillRule: "evenodd", className: "ma-soft" }), h("path", { d: s.d, fillRule: "evenodd", style: { fill: s.hue }, clipPath: part < 0.999 ? `url(#${id})` : undefined })); }))));
};

/** The needle of a car: km/h outside, mph inside. */
export const speedometer = (kmh, mph) => picture(`A speedometer at ${show(kmh, 6)} km/h, which is ${show(mph, 6)} mph`, (w) => Math.min(168, w / 2 - 4) * 1.5 + 34, (w) => {
  const R = Math.min(168, w / 2 - 4), x = w / 2, y = R + 6, top = kmh <= 0 ? 100 : [20, 40, 60, 120, 180, 240, 320, 400, 600, 1000].find((m) => m >= kmh * 1.12) ?? ticks(0, kmh * 1.4, 4).at(-1), A = (v) => ((210 - (240 * v) / top) * Math.PI) / 180, at = (r, a) => [x + r * Math.cos(a), y - r * Math.sin(a)];
  const ring = (r, from, to, cls, more) => { const [p, q] = [at(r, from), at(r, to)]; return path(`M${p}A${r} ${r} 0 ${from - to > Math.PI ? 1 : 0} 1 ${q}`, cls, more); };
  const scale = (r, unit, most, n, long, cls, room) => { const big = ticks(0, most, n), step = (big[1] - big[0]) / 5; return [Array.from({ length: Math.floor(most / step + 1e-9) + 1 }, (_, i) => { const a = A(i * step * unit); return line(...at(r, a), ...at(r - (i % 5 ? long / 2 : long), a), "axis", { key: i, strokeWidth: i % 5 ? 1 : 2 }); }), big.map((v) => text(...at(r - room, A(v * unit)), show(v, 5), { cls }))]; };
  const a = A(kmh), tip = at(R - 16, a), l = at(7, a + Math.PI / 2), r = at(7, a - Math.PI / 2), back = at(18, a + Math.PI);
  return [ring(R, A(0), A(top), "ink", { strokeWidth: 3, style: { stroke: "rgb(var(--ink-1-c) / 0.2)" } }), kmh > 0 && ring(R, A(0), a, "ink", { strokeWidth: 5, style: { stroke: GIVEN } }), scale(R - 5, 1, top, 6, 12, "t", 28), scale(R * 0.6, 1.609344, top / 1.609344, 5, 8, "t2", 20), kmh > 0 && ring(R * 0.6 + 3, A(0), a, "ink", { strokeWidth: 3 }),
    poly([l, tip, r, back], "fill", { style: { fill: "var(--rose)" } }), circle(x, y, 9, "dot", { style: { fill: "var(--text-1)" } }), text(x, y + R * 0.36, `${show(mph, 5)} mph`, { cls: "tb", style: { fill: GOT } }), text(x, y + R * 0.36 + 25, `${show(kmh, 5)} km/h`)];
});

const THINGS = [[2, 1.6, "a double bed"], [5, 2.5, "a place to park"], [23.77, 10.97, "a tennis court"], [105, 68, "a football pitch"]];
/** A floor of that size, four by three, with something known on it. */
export const floor = (m2, ft2) => (m2 < 0.5 || m2 > 2e6 ? undefined : picture(`A floor of ${show(m2, 6)} square metres, ${show(ft2, 6)} square feet, seen from above`, (w) => Math.min(300, (w - 8) * 0.75) + 40, (w, tall) => {
  const L = Math.sqrt((m2 * 4) / 3), B = L * 0.75, k = (tall - 40) / B, x0 = (w - L * k) / 2, y0 = 4, one = [1, 5, 10, 50, 100, 500].find((s) => L / s <= 24) ?? 1000, thing = THINGS.findLast(([a, b]) => a <= L * 0.62 && b <= B * 0.62), foot = 0.3048 * (one === 1 ? 1 : 0);
  const cell = (n) => Array.from({ length: Math.floor(n / one + 1e-9) }, (_, i) => (i + 1) * one).filter((v) => v < n - 1e-9);
  return [rect(x0, y0, L * k, B * k, "shape", { rx: 3 }), cell(L).map((v) => line(x0 + v * k, y0, x0 + v * k, y0 + B * k, "grid", { key: `x${v}` })), cell(B).map((v) => line(x0, y0 + v * k, x0 + L * k, y0 + v * k, "grid", { key: `y${v}` })),
    thing && [rect(x0 + (L * k - thing[0] * k) * 0.88, y0 + (B * k - thing[1] * k) * 0.82, thing[0] * k, thing[1] * k, "fill", { rx: 4, style: { opacity: 0.85 } }), text(within(w, x0 + (L * k - thing[0] * k) * 0.88 + (thing[0] * k) / 2, 58), y0 + (B * k - thing[1] * k) * 0.82 - 11, thing[2])],
    rect(x0, y0, one * k, one * k, "fill", { rx: 2, style: { fill: GIVEN, opacity: 0.85 } }), foot * k > 3 && rect(x0 + 0.5, y0 + 0.5, foot * k, foot * k, "fill", { style: { fill: GOT } }),
    text(x0 + one * k + 8, y0 + Math.max(11, Math.min(one * k * 0.5, 40)), `${show(one * one)} m²${foot * k > 3 ? ", with 1 ft² in its corner" : ""}`, { anchor: "start" }), text(w / 2, y0 + B * k + 18, `${show(L, 3)} m by ${show(B, 3)} m, or ${show(L / 0.3048, 3)} ft by ${show(B / 0.3048, 3)} ft`)];
}));

const MACHINES = [[0.1, "A cyclist"], [2, "A kettle"], [8, "A scooter"], [55, "A small car"], [110, "A family car"], [220, "A sports car"], [350, "A heavy lorry"], [750, "A racing car"], [6400, "A locomotive"], [80000, "A cruise ship"], [1400000, "A nuclear reactor"]];
/** That power between machines people know. */
export const machines = (kw, hp) => {
  if (!(kw > 0)) return undefined;
  const near = [...MACHINES.filter(([v]) => v < kw * 0.97).slice(-2), [kw, "Yours", true], ...MACHINES.filter(([v]) => v > kw * 1.03).slice(0, 2)], top = Math.max(...near.map((n) => n[0]));
  return picture(`${show(kw, 5)} kW, ${show(hp, 5)} hp, between ${near.filter((n) => !n[2]).map(([v, name]) => `${name.toLowerCase()} with about ${show(v)} kW`).join(", ")}`, near.length * 50, (w) => near.map(([v, name, mine], i) => { const y = i * 50, long = Math.max(5, (v / top) * w); return group(i, text(0, y + 10, name, { anchor: "start", cls: mine ? "t" : "t2" }), text(w, y + 10, mine ? `${show(kw, 5)} kW, ${show(hp, 5)} hp` : `about ${show(v, 3)} kW, ${show(v / 0.745699872, 2)} hp`, { anchor: "end", cls: mine ? "t" : "t2" }), rect(0, y + 22, w, 16, "soft", { rx: 8 }), rect(0, y + 22, long, 16, "fill", { rx: 8, style: mine ? undefined : { fill: "rgb(var(--ink-1-c) / 0.3)" } })); }));
};

/** Fuel use bends: from 10 to 20 mpg saves far more than from 40 to 50. */
export const fuelCurve = (mpg, l100, way) => {
  const back = way === "back", v = back ? l100 : mpg, most = back ? Math.max(20, Math.min(100, v * 1.3)) : Math.max(60, Math.min(400, v * 1.3)), least = most / 12;
  return graph({ label: `${show(mpg, 5)} miles per gallon on the curve are ${show(l100, 5)} litres for 100 km`, height: 250, x: [least, most], y: [0, Math.min(235.214583 / least, Math.max(back ? 80 : 30, (235.214583 / v) * 1.35))], series: [{ f: (x) => 235.214583 / x, area: true }], fx: (x) => `${fixed(x, 1)} ${back ? "l/100 km" : "mpg"} are`, fy: (y) => `${fixed(y, 1)} ${back ? "mpg" : "l/100 km"}`, xName: back ? "l/100 km" : "mpg (US)", marks: v >= least && v <= most ? [{ x: v, y: 235.214583 / v, label: `${show(235.214583 / v, 3)} ${back ? "mpg" : "l"}`, side: "right", below: false }] : [] });
};
