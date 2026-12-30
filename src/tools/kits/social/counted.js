// What the countdown and the poll count.
import { num } from "../../parts/numbers.js";
import { plainDigits } from "../text/units.js";

const DAY = 864e5, day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
/** Days from today to a date written as 2027-06-01. */
export function daysTo(date, today = new Date()) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date);
  return m ? Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - day(today)) / DAY) : NaN;
}

/** "Tea: 62" is an answer with its votes; the votes can be left out, and "At 10:30" has none. */
export function answersOf(text) {
  return text.split(/\r\n?|\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const d = plainDigits(l), m = !/\d:\d\d$/.test(d) && /^(.*?)\s*[:\uff1a;=\t]\s*([\d.,'\s]+%?)$/.exec(d); return m && m[1] ? [l.slice(0, m[1].length), num(m[2].replace("%", ""))] : [l, NaN]; });
}
/** Whole percentages that add up to 100. */
export function percents(list) {
  const sum = list.reduce((a, b) => a + b, 0);
  if (!sum) return list.map(() => 0);
  const raw = list.map((n) => (100 * n) / sum), out = raw.map(Math.floor);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, 100 - out.reduce((a, b) => a + b, 0)).forEach(([, i]) => { out[i] += 1; });
  return out;
}
