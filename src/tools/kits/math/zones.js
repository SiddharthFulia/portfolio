// Clocks of the world, from the time zone data the browser has.
//   wall(zone, ms)          what the clocks there show: { y, m, d, h, min, s, week }
//   offset(zone, ms)        minutes ahead of UTC
//   moment(zone, y, m, d, minutes)   the instant when they show that
const made = new Map();
const reader = (zone) => { if (!made.has(zone)) made.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })); return made.get(zone); };
export function wall(zone, ms) {
  const p = Object.fromEntries(reader(zone).formatToParts(ms).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, h: p.hour % 24, min: p.minute, s: p.second, week: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() };
}
export function offset(zone, ms) { const w = wall(zone, ms), t = Math.floor(ms / 1000) * 1000; return Math.round((Date.UTC(w.y, w.m - 1, w.d, w.h, w.min, w.s) - t) / 60000); }
/** An hour that comes twice in autumn is the first of them; one that is skipped in spring has gone on already. */
export function moment(zone, y, m, d, minutes) {
  const flat = Date.UTC(y, m - 1, d) + minutes * 60000, before = offset(zone, flat - 864e5), after = offset(zone, flat + 864e5);
  const both = [...new Set([before, after])].map((o) => [flat - o * 60000, o]).filter(([t, o]) => offset(zone, t) === o).map(([t]) => t);
  return both.length ? Math.min(...both) : flat - before * 60000;
}
const next = (zone, y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d + 1)); return moment(zone, t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), 0); };
/** The minutes a day has there: 1380 or 1500 when the clocks change. */
export const dayLong = (zone, y, m, d) => Math.round((next(zone, y, m, d) - moment(zone, y, m, d, 0)) / 60000);
/** Whether the clocks there change between two moments: by how many minutes, and when. */
export function turn(zone, from, to) {
  const a = offset(zone, from), b = offset(zone, to); if (a === b) return null;
  let lo = from, hi = to; while (hi - lo > 60000) { const mid = lo + Math.max(1, Math.floor((hi - lo) / 120000)) * 60000; if (offset(zone, mid) === a) lo = mid; else hi = mid; }
  return { by: b - a, at: hi };
}
/** When the working hours of all of them overlap: [[from, to], …], on the clocks of the first place. */
export function together(list, y, m, d, from, to) {
  const { zone } = list[0], base = moment(zone, y, m, d, 0), long = dayLong(zone, y, m, d), ok = [], says = (t) => { const w = wall(zone, base + t * 60000); return w.h * 60 + w.min; };
  for (let t = 0; t < long; t += 15) if (list.every((p) => { const w = wall(p.zone, base + t * 60000), x = w.h * 60 + w.min; return x >= from * 60 && x < to * 60; })) { if (ok.at(-1)?.[1] === t) ok.at(-1)[1] = t + 15; else ok.push([t, t + 15]); }
  return ok.map(([a, b]) => [says(a), b >= long ? 1440 : says(b)]);
}
export const sign = (min) => { const a = Math.abs(min); return `${min < 0 ? "-" : "+"}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, "0")}` : ""}`; };
export const known = (zone) => { try { return !!reader(zone); } catch { return false; } };

const MORE = { "Asia/Kolkata": ["Delhi", "Mumbai", "Bengaluru", "Chennai", "Hyderabad", "Kolkata", "Pune", "Ahmedabad", "Jaipur", "Lucknow", "India"], "America/New_York": ["New York", "Washington", "Boston", "Miami", "Atlanta", "Philadelphia"], "America/Los_Angeles": ["San Francisco", "Los Angeles", "Seattle", "San Diego", "Las Vegas"], "America/Chicago": ["Chicago", "Houston", "Dallas", "Austin"], "America/Denver": ["Denver", "Salt Lake City"], "America/Phoenix": ["Phoenix"], "America/Toronto": ["Toronto", "Montreal", "Ottawa"], "Asia/Shanghai": ["Shanghai", "Beijing", "Shenzhen"], "Asia/Hong_Kong": ["Hong Kong"], "Asia/Dubai": ["Dubai", "Abu Dhabi"], "Asia/Tokyo": ["Tokyo", "Osaka"], "Asia/Karachi": ["Karachi", "Lahore", "Islamabad"], "Asia/Dhaka": ["Dhaka"], "Asia/Kathmandu": ["Kathmandu"], "Asia/Colombo": ["Colombo"], "Europe/London": ["London", "Edinburgh", "Manchester"], "Europe/Berlin": ["Berlin", "Munich", "Hamburg", "Frankfurt"], "Europe/Paris": ["Paris"], "Europe/Zurich": ["Zurich", "Geneva"], "Europe/Madrid": ["Madrid", "Barcelona"], "Europe/Rome": ["Rome", "Milan"], "Asia/Ho_Chi_Minh": ["Ho Chi Minh City", "Hanoi"], "Asia/Singapore": ["Singapore"], "Australia/Sydney": ["Sydney", "Canberra"], "Asia/Jerusalem": ["Tel Aviv", "Jerusalem"], "Asia/Riyadh": ["Riyadh", "Jeddah"], "America/Sao_Paulo": ["São Paulo", "Rio de Janeiro"], "Africa/Johannesburg": ["Johannesburg", "Cape Town"], "Europe/Kyiv": ["Kyiv"], "UTC": ["UTC"] };
/** Every place that can be chosen: [name, zone] */
export function places() {
  const named = Object.entries(MORE).flatMap(([zone, names]) => (known(zone) ? names.map((n) => [n, zone]) : [])), have = new Set(named.map((p) => p[0]));
  const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return [...named, ...all.filter((z) => /\//.test(z) && !/^(Etc|SystemV)\//.test(z)).map((z) => [z.split("/").at(-1).replaceAll("_", " "), z]).filter(([n]) => !have.has(n))].sort((a, b) => a[0].localeCompare(b[0]));
}
export const placeOf = (zone) => MORE[zone]?.[0] ?? zone.split("/").at(-1).replaceAll("_", " ");
export const here = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return z === "Asia/Calcutta" ? "Asia/Kolkata" : z || "UTC"; };
/** 14:05, or 2:05 pm */
export const clock = (h, min, half) => (half ? `${h % 12 || 12}:${String(min).padStart(2, "0")} ${h < 12 ? "am" : "pm"}` : `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`);
export const usesHalf = () => typeof navigator !== "undefined" && /^(en-(US|IN|AU|CA|PH|PK)|hi)/.test(navigator.language ?? "");
