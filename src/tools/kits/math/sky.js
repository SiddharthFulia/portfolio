// The sun and the moon on one day.
import { MONTHS, WEEK, day, dayNumber, fromNumber, iso, monthDays, say, short, today, weekday } from "./days.js";
import { circle, h, line, path, picture, text } from "./draw.js";
import { lastNewMoon, moonAt, nextPhases, phaseName } from "./moon.js";
import { fixed, need } from "./say.js";
import { CITIES, crossings, height, highest } from "./sun.js";
import { clock, here, moment, usesHalf, wall } from "./zones.js";

const NOW = { type: "date", now: true, default: () => iso(today()) }, HORIZON = -0.8333;
const nearest = () => { const z = here(); return z === "Asia/Kolkata" ? "Delhi" : (CITIES.find((c) => c[3] === z) ?? CITIES.find((c) => c[0] === "London"))[0]; };
const long = (min) => `${Math.floor(Math.round(min) / 60)} h ${Math.round(min) % 60} min`;

function sunDay(n, lat, lon, zone) {
  const { y, m, d } = fromNumber(n), next = fromNumber(n + 1), a = moment(zone, y, m, d, 0), b = moment(zone, next.y, next.m, next.d, 0);
  const at = (level) => crossings(a, b, lat, lon, level), edge = at(HORIZON), noon = highest(a, b, lat, lon), up = height((a + b) / 2, lat, lon) > HORIZON;
  // minutes of daylight: from midnight to midnight, or from one edge to the next
  let light = 0, t = a, on = height(a, lat, lon) > HORIZON;
  for (const e of [...edge, { at: b, up: !on }]) { if (on) light += e.at - t; t = e.at; on = e.up; }
  return { a, b, edge, noon, light: light / 60000, rise: edge.find((e) => e.up)?.at, set: edge.find((e) => !e.up)?.at, always: !edge.length ? (up || height(noon, lat, lon) > HORIZON ? "up" : "down") : null, dawn: at(-6).find((e) => e.up)?.at, dusk: at(-6).findLast((e) => !e.up)?.at, gold: at(6).filter((e) => e) };
}
export const sunriseSunset = {
  kind: "form",
  fields: [
    { id: "city", label: "Place", type: "choice", wide: true, options: [...CITIES.map((c) => [c[0], c[0]]).sort((a, b) => a[1].localeCompare(b[1])), ["own", "Another place, by its coordinates"]], default: nearest() },
    { id: "lat", label: "Latitude", type: "number", default: "28.61", unit: "°", min: -1, hint: "Minus is south", when: (v) => v.city === "own" }, { id: "lon", label: "Longitude", type: "number", default: "77.21", unit: "°", min: -1, hint: "Minus is west", when: (v) => v.city === "own" },
    { id: "date", label: "Date", ...NOW }, { id: "half", label: "Show am and pm", type: "switch", default: usesHalf(), under: true },
  ],
  compute({ city, lat: tl, lon: tn, date, half }) {
    const own = city === "own", c = CITIES.find((x) => x[0] === city), lat = own ? need(tl, "Write the latitude, from -90 to 90. Maps show it when you press on a place.", { min: -90, max: 90 }) : c[1], lon = own ? need(tn, "Write the longitude, from -180 to 180.", { min: -180, max: 180 }) : c[2], zone = own ? here() : c[3];
    const n = day(date), s = sunDay(n, lat, lon, zone), y = sunDay(n - 1, lat, lon, zone), t = (ms) => { if (!ms) return "none"; const w = wall(zone, ms + 30000); return clock(w.h, w.min, half); }, diff = Math.round((s.light - y.light) * 60);
    const { y: year } = fromNumber(n), name = own ? "there" : `in ${city}`;
    return {
      big: s.always ? { label: `${say(n)} ${name}`, value: s.always === "up" ? "The sun doesn't set" : "The sun doesn't rise", copy: false } : { label: `Sunrise and sunset ${name}`, value: `${t(s.rise)} to ${t(s.set)}`, note: `${long(s.light)} of daylight on ${say(n)}` },
      picture: arcOfDay(s, lat, lon, zone, t),
      rows: [s.dawn && ["First light", t(s.dawn), "civil dawn: enough to read outside"], s.rise && ["Sunrise", t(s.rise)], ["Highest point", t(s.noon), `${fixed(height(s.noon, lat, lon), 1)}° over the horizon`], s.set && ["Sunset", t(s.set)], s.dusk && ["Last light", t(s.dusk), "civil dusk"], s.rise && s.set && s.gold.length > 1 && ["Golden hour", `${t(s.gold.at(-1).at)} to ${t(s.set)}`, "the soft light of the evening"], ["Against the day before", diff ? `${Math.floor(Math.abs(diff) / 60) ? `${Math.floor(Math.abs(diff) / 60)} min ` : ""}${Math.abs(diff) % 60} s ${diff > 0 ? "longer" : "shorter"}` : "the same"]].filter(Boolean),
      table: { head: ["Month", "Sunrise on the 15th", "Sunset", "Daylight"], rows: MONTHS.map((mo, i) => { const q = sunDay(dayNumber(year, i + 1, 15), lat, lon, zone); return [mo, q.always ? (q.always === "up" ? "always up" : "never up") : t(q.rise), q.always ? "" : t(q.set), long(q.light)]; }), file: "sunrise.csv" },
      note: own ? "Times are in the time zone of your device. Hills and houses on the horizon make the sun rise later and set earlier." : "For a flat horizon. Hills and houses make the sun rise later and set earlier.",
    };
  },
};
function arcOfDay(s, lat, lon, zone, t) {
  return picture(s.always ? `The sun is always ${s.always} that day` : `The way of the sun from ${t(s.rise)} to ${t(s.set)}`, 200, (w, tall) => {
    const X = (ms) => 10 + ((ms - s.a) / (s.b - s.a)) * (w - 20), N = 96, all = Array.from({ length: N + 1 }, (_, i) => { const ms = s.a + ((s.b - s.a) * i) / N; return [ms, height(ms, lat, lon)]; }), hi = Math.max(20, ...all.map((p) => p[1])), lo = Math.min(-15, ...all.map((p) => p[1]));
    const Y = (v) => 16 + ((hi - v) / (hi - lo)) * (tall - 46), curve = all.map(([ms, v], i) => `${i ? "L" : "M"}${X(ms).toFixed(1)} ${Y(v).toFixed(1)}`).join(""), top = Math.max(18, Y(all.reduce((a, p) => (Math.abs(p[0] - s.noon) < Math.abs(a[0] - s.noon) ? p : a))[1])), id = `sun${Math.round(lat * 100)}`;
    return [
      h("defs", { key: "d" }, h("clipPath", { id }, h("rect", { x: 0, y: 0, width: w, height: Y(0) }))), path(`${curve}L${X(s.b)} ${Y(0)}L${X(s.a)} ${Y(0)}Z`, "tint", { clipPath: `url(#${id})`, stroke: "none" }), path(curve, "dash"), path(curve, "ink", { clipPath: `url(#${id})`, strokeWidth: 2.5, style: { stroke: "var(--accent)" } }), line(0, Y(0), w, Y(0), "axis"),
      s.always !== "down" && circle(X(s.noon), top, 9, "fill"), ...s.edge.map((e) => [circle(X(e.at), Y(0), 5, "dot"), text(Math.max(34, Math.min(w - 34, X(e.at))), Y(0) + 18, t(e.at))]),
      [0, 6, 12, 18, 24].map((k) => text(Math.max(12, Math.min(w - 12, 10 + (k / 24) * (w - 20))), tall - 8, String(k), { cls: "t2" })),
    ];
  });
}

// ── Moon ───────────────────────────────────────────────────────
/** The lit part as a path: angle 0 new, 90 first quarter, 180 full. */
export function moonPath(cx, cy, r, angle, south) {
  const right = angle < 180 !== !!south, k = Math.cos((angle * Math.PI) / 180), edge = Math.abs(k) * r;
  return `M${cx} ${cy - r}A${r} ${r} 0 0 ${right ? 1 : 0} ${cx} ${cy + r}A${edge.toFixed(2)} ${r} 0 0 ${k > 0 === right ? 0 : 1} ${cx} ${cy - r}Z`;
}
const face = (cx, cy, r, angle, south) => [circle(cx, cy, r, "night"), path(moonPath(cx, cy, r, angle, south), "moon")];
export const moonPhase = {
  kind: "form",
  fields: [
    { id: "date", label: "Date", ...NOW },
    { id: "side", label: "Seen from", type: "choice", options: [["north", "North of the equator"], ["south", "South of it"]] }, { id: "half", label: "Show am and pm", type: "switch", default: usesHalf(), under: true },
  ],
  compute({ date, side, half }) {
    const n = day(date), zone = here(), { y, m, d } = fromNumber(n), at = moment(zone, y, m, d, 21 * 60), moon = moonAt(at), south = side === "south", next = nextPhases(moment(zone, y, m, d, 0), 5), age = (at - lastNewMoon(at)) / 864e5;
    const when = (ms) => { const w = wall(zone, ms + 30000); return [say(dayNumber(w.y, w.m, w.d)), clock(w.h, w.min, half)]; }, own = next.find((p) => { const w = wall(zone, p.at); return w.y === y && w.m === m && w.d === d; }), first = dayNumber(y, m, 1), lead = (weekday(first) + 6) % 7, days = monthDays(y, m), rows = Math.ceil((lead + days) / 7), lit = Math.round(moon.lit * 100);
    return {
      big: { label: `The moon in the evening of ${short(n)}`, value: own ? own.name : phaseName(moon.angle) in { "New moon": 1, "Full moon": 1 } ? `${moon.angle < 180 ? (moon.angle < 90 ? "Almost new, waxing" : "Almost full") : moon.angle > 270 ? "Almost new" : "Just past full"}` : phaseName(moon.angle), note: `${lit}% lit, ${fixed(age, 1)} days after new moon` },
      picture: h("div", null,
        picture(`The moon, ${lit}% lit`, 210, (w) => [circle(w / 2, 105, 96, "glow", { style: { opacity: moon.lit * 0.5 } }), ...face(w / 2, 105, 84, moon.angle, south), ...[[-28, -22, 17], [18, -34, 11], [30, 14, 19], [-12, 34, 13], [-44, 16, 9], [2, -4, 7]].map(([a, b, r]) => circle(w / 2 + (south ? -a : a), 105 + (south ? -b : b), r, "crater"))]),
        picture(`The moon on every evening of ${MONTHS[m - 1]} ${y}`, 34 + rows * 52, (w) => { const one = w / 7; return [WEEK.map((_, i) => text((i + 0.5) * one, 10, WEEK[(i + 1) % 7].slice(0, 2), { cls: "t2" })), Array.from({ length: days }, (_, i) => { const k = lead + i, cx = ((k % 7) + 0.5) * one, cy = 40 + Math.floor(k / 7) * 52, a = moonAt(moment(zone, y, m, i + 1, 1260)).angle; return [...face(cx, cy, 13, a, south), first + i === n && circle(cx, cy, 17, "ink", { style: { stroke: "var(--accent)" } }), text(cx, cy + 24, String(i + 1), { cls: "t2" })]; })]; })),
      rows: next.slice(0, 5).map((p) => { const [a, b] = when(p.at); return [p.name, a, `at ${b}`]; }),
      note: "The lit part is the same everywhere on earth. Times are in the time zone of your device.",
    };
  },
};
