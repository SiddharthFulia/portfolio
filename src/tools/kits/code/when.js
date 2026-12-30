// Moments in words. Seconds since 1970 in, English out.
const FULL = { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" };
/** "Tue, 22 Mar 2011, 18:43:00 UTC", or in the time zone given. */
export const dayOf = (sec, zone = "UTC") => { const d = new Date(sec * 1000); return Number.isNaN(d.getTime()) ? "outside of every calendar" : `${new Intl.DateTimeFormat("en-GB", { ...FULL, timeZone: zone }).format(d)}${zone === "UTC" ? " UTC" : ""}`; };
const STEPS = [[60, "second"], [60, "minute"], [24, "hour"], [30.4375, "day"], [12, "month"], [Infinity, "year"]];
/** "in 3 days" or "2 hours ago". */
export function fromNow(sec, now = Date.now() / 1000) {
  let n = sec - now;
  for (const [size, unit] of STEPS) { if (Math.abs(n) < size) { const k = Math.round(n); return k === 0 ? "just now" : new Intl.RelativeTimeFormat("en", { numeric: "always" }).format(k, unit); } n /= size; }
  return "";
}
/** 93784 seconds -> "1 day 2 hours 3 minutes 4 seconds" */
export function howLong(sec, most = 4) {
  const parts = [[86400 * 365.2425, "year"], [86400 * 30.436875, "month"], [86400, "day"], [3600, "hour"], [60, "minute"], [1, "second"]];
  let rest = Math.abs(sec);
  const out = [];
  for (const [size, unit] of parts) { const n = unit === "second" ? Math.round(rest * 1000) / 1000 : Math.floor(rest / size + 1e-9); if (n > 0) out.push(`${n.toLocaleString("en-US")} ${unit}${n === 1 ? "" : "s"}`); rest -= n * size; if (out.length >= most) break; }
  return out.join(" ") || "0 seconds";
}
/** A time somebody set, in the unit it was meant in: 31536000 -> "1 year", 604800 -> "7 days" */
export function lifeOf(sec) {
  const year = 86400 * 365;
  if (sec >= year && sec % year === 0) return `${sec / year} ${sec === year ? "year" : "years"}`;
  const out = [];
  let rest = Math.round(sec);
  for (const [size, unit] of [[86400, "day"], [3600, "hour"], [60, "minute"], [1, "second"]]) { const n = Math.floor(rest / size); if (n) out.push(`${n.toLocaleString("en-US")} ${unit}${n === 1 ? "" : "s"}`); rest -= n * size; }
  return out.slice(0, 2).join(" ") || "0 seconds";
}
