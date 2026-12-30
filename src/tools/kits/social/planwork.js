// The dates behind the posting plan: a month as weeks, series of posts, and files
// for calendars and spreadsheets. Dates are "2027-01-05", times "09:30", both local.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

const two = (n) => String(n).padStart(2, "0");
export const dayKey = (d) => `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`;
const utc = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d ?? 1)); };
export const plus = (key, days) => { const d = utc(key); d.setUTCDate(d.getUTCDate() + days); return dayKey(d); };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
export const weekday = (key) => (utc(key).getUTCDay() + 6) % 7; // Monday is 0
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const monthName = (ym) => utc(`${ym}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const dayName = (key) => utc(key).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const nextMonth = (ym, by) => { const d = utc(`${ym}-01`); d.setUTCMonth(d.getUTCMonth() + by); return dayKey(d).slice(0, 7); };
/** Whole weeks from Monday that hold a month. */
export function monthDays(ym) {
  const first = `${ym}-01`, start = plus(first, -weekday(first)), out = [];
  for (let i = 0; i < 42; i++) { const k = plus(start, i); if (i >= 28 && i % 7 === 0 && k.slice(0, 7) !== ym) break; out.push(k); }
  return out;
}
/** One post for each chosen weekday, the ideas in turn. */
export function series({ from, weeks, days, time, net, ideas }) {
  const n = num(weeks), list = ideas.split(/\r\n?|\n/).map((s) => s.trim()).filter(Boolean), out = [];
  if (!days.length) problem("Choose at least one day of the week.");
  if (!(Number.isInteger(n) && n >= 1 && n <= 52)) problem("Write for how many weeks, from 1 to 52.");
  for (let i = 0; i < n * 7; i++) { const date = plus(from, i); if (days.includes(weekday(date))) out.push({ date, time, net, text: list.length ? list[out.length % list.length] : "" }); }
  return out;
}
export const inOrder = (posts) => [...posts].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

const cell = (s) => (/^[=+\-@\t]/.test(s) ? `'${s}` : s), quoted = (s) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export const csvOf = (posts) => [["Date", "Day", "Time", "Network", "Text", "Done"], ...inOrder(posts).map((p) => [p.date, DAYS[weekday(p.date)], p.time, p.net, cell(p.text), p.done ? "yes" : ""])].map((r) => r.map((c) => quoted(String(c))).join(",")).join("\r\n") + "\r\n";

const safe = (s) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
/** Lines of a calendar file end after 75 bytes and go on after a space. */
export function fold(line) {
  const out = []; let now = "", size = 0;
  for (const c of line) { const n = new TextEncoder().encode(c).length; if (size + n > (out.length ? 74 : 75)) { out.push(now); now = ""; size = 0; } now += c; size += n; }
  return [...out, now].join("\r\n ");
}
export function icsOf(posts, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Posting plan//EN", "CALSCALE:GREGORIAN", ...inOrder(posts).flatMap((p) => ["BEGIN:VEVENT", `UID:${p.id}@posting-plan`, `DTSTAMP:${stamp}`, `DTSTART:${p.date.replace(/-/g, "")}T${(p.time || "09:00").replace(":", "")}00`, "DURATION:PT15M", `SUMMARY:${safe(`${p.net}: ${[...p.text.split("\n")[0]].slice(0, 70).join("") || "post"}`)}`, ...(p.text ? [`DESCRIPTION:${safe(p.text)}`] : []), "END:VEVENT"]), "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
