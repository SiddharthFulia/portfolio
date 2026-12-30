// Times as people write them: "90", "1:30", "1:02:03.5", "1m 30s".
import { problem } from "../../problem.js";

export function secondsIn(s) {
  const t = String(s ?? "").trim().toLowerCase().replace(",", ".");
  let m;
  if (/^\d+(\.\d+)?$/.test(t) || /^\.\d+$/.test(t)) return Number(t);
  if ((m = /^(?:(\d+):)?(\d{1,3}):(\d{1,2}(?:\.\d+)?)$/.exec(t)) && Number(m[3]) < 60 && (!m[1] || Number(m[2]) < 60)) return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  if (t && (m = /^(?:(\d+)\s*h\w*)?\s*(?:(\d+)\s*m\w*)?\s*(?:(\d+(?:\.\d+)?)\s*s?\w*)?$/.exec(t))) return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return NaN;
}
/** 62.5 -> "1:02.5". `places` digits behind the point, without useless zeros unless `full`. */
export function clockOf(sec, places = 1, full = false) {
  const k = 10 ** places, all = Math.round(Math.max(0, sec) * k), whole = Math.floor(all / k), h = Math.floor(whole / 3600), m = Math.floor(whole / 60) % 60, rest = String(all % k).padStart(places, "0").replace(full ? /$^/ : /0+$/, "");
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(whole % 60).padStart(2, "0")}${places && rest ? `.${rest}` : ""}`;
}
/** A time from a field, or a sentence. `empty` is given back for an empty field. */
export function askTime(s, what, empty) {
  if (!String(s ?? "").trim() && empty !== undefined) return empty;
  const n = secondsIn(s);
  if (!Number.isFinite(n)) problem(`I can't read the ${what} "${String(s).slice(0, 20)}". Write it like 1:30 or 90.`);
  return n;
}
/** Start and end of a part. The end can be left out. */
export function partOf({ from, to }) {
  const a = askTime(from, "start", 0), b = askTime(to, "end", null);
  if (b !== null && b <= a) problem("The end has to come after the start.");
  return [a, b];
}
export const lasting = (sec) => (sec < 60 ? `${sec.toLocaleString("en-US", { maximumFractionDigits: 1 })} seconds` : `${clockOf(sec, 0)} minutes`);
