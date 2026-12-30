// The calendar as plain day numbers (1 January 1970 is 0), without time zones
// and without Date: 29 February 1900 can't slip through, nor can a clock change.
import { problem } from "../../problem.js";

export const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const monthDays = (y, m) => (m === 2 ? (isLeap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);
export function dayNumber(y, m, d) { const a = m <= 2 ? y - 1 : y, era = Math.floor(a / 400), yoe = a - era * 400, doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1; return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468; }
export function fromNumber(n) { const z = n + 719468, era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365), doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), m = mp < 10 ? mp + 3 : mp - 9; return { y: yoe + era * 400 + (m <= 2 ? 1 : 0), m, d: doy - Math.floor((153 * mp + 2) / 5) + 1 }; }
export const weekday = (n) => (((n + 4) % 7) + 7) % 7;
const two = (n) => String(n).padStart(2, "0");
export const iso = (n) => { const { y, m, d } = fromNumber(n); return `${String(y).padStart(4, "0")}-${two(m)}-${two(d)}`; };

/** "2026-12-30" as a day number, or the sentence. */
export function day(v, sentence = "Choose a date.") {
  const m = String(v ?? "").match(/^(\d{4,6})-(\d\d)-(\d\d)/);
  if (!m) problem(sentence);
  const [y, mo, d] = m.slice(1).map(Number);
  if (y < 1 || mo < 1 || mo > 12 || d < 1) problem(sentence);
  if (d > monthDays(y, mo)) problem(`${MONTHS[mo - 1]} ${y} has only ${monthDays(y, mo)} days.`);
  return dayNumber(y, mo, d);
}
export const say = (n) => { const { y, m, d } = fromNumber(n); return `${WEEK[weekday(n)]}, ${d} ${MONTHS[m - 1]} ${y}`; };
export const short = (n) => { const { y, m, d } = fromNumber(n); return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`; };
export const today = () => { const t = new Date(); return dayNumber(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
/** The same day some months later; the 31st becomes the last day of a shorter month. */
export function addMonths(n, k) { const { y, m, d } = fromNumber(n), t = y * 12 + m - 1 + k, a = Math.floor(t / 12), b = (((t % 12) + 12) % 12) + 1; return dayNumber(a, b, Math.min(d, monthDays(a, b))); }
/** Whole years, months and days from a to b (a <= b). */
export function between(a, b) { const f = fromNumber(a), t = fromNumber(b); let k = (t.y - f.y) * 12 + t.m - f.m; if (addMonths(a, k) > b) k--; return { years: Math.floor(k / 12), months: k % 12, days: b - addMonths(a, k), all: k }; }
/** From one moment to a later one as this clock counts: whole days of the calendar, then what is left. A day on which the clocks change is still one day. */
export function daysAndRest(a, b) {
  const from = new Date(a), to = new Date(b), then = (k) => { const t = new Date(a); t.setDate(from.getDate() + k); return t.getTime(); };
  let days = Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 864e5);
  if (days > 0 && then(days) > b) days--;
  return { days, rest: b - then(days) };
}
/** ISO week: weeks start on Monday, week 1 has the first Thursday. */
export function isoWeek(n) { const thursday = n - ((weekday(n) + 6) % 7) + 3, y = fromNumber(thursday).y; return { week: Math.floor((thursday - dayNumber(y, 1, 1)) / 7) + 1, year: y }; }
export const isoWeeks = (y) => isoWeek(dayNumber(y, 12, 28)).week;
