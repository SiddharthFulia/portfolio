// Numbers and words the calculators share: reading a field, saying a result.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

export { num, problem };

/** The digits of other scripts as 0 to 9, a real minus sign as "-". A copy until parts/numbers.js gives it. */
export const latin = (v) => String(v ?? "").replace(/[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, (c) => c.charCodeAt(0) & 15)
  .replace(/[\u0966-\u096f\u09e6-\u09ef\u0a66-\u0a6f\u0ae6-\u0aef\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g, (c) => (c.charCodeAt(0) & 127) - 102).replace(/[\u2212\u2013]/g, "-");

export const FRACTIONS = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅕": 1 / 5, "⅖": 2 / 5, "⅗": 3 / 5, "⅘": 4 / 5, "⅙": 1 / 6, "⅚": 5 / 6, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8 };
/** "1 1/2", "3/4", "5½" as a number, NaN for everything else. */
export function mixed(v) {
  const m = latin(v).trim().match(/^(-?)(?:(\d+)(?:\s+|(?=[^\d\s/])))?(?:(\d+)\s*\/\s*(\d+)|([½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]))$/);
  if (!m || m[4] === "0") return NaN;
  return (m[1] ? -1 : 1) * (Number(m[2] ?? 0) + (m[5] ? FRACTIONS[m[5]] : Number(m[3]) / Number(m[4])));
}
/** A height as inches, from a field for feet and one for inches. Who writes 5'9 or 5 ft 9 1/2 in into the first one has said it all. */
export function inches(ft, inch, limits) {
  const m = latin(ft).trim().match(/^(\d+)\s*(?:['’′]|ft\.?|feet|foot)\s*(?:([\d.,\s/½¼¾⅛⅜⅝⅞]+?)\s*(?:["”″]|''|in\.?|inch(?:es)?)?)?$/i), one = (v, words) => need(String(v ?? "").trim() || "0", words, { min: 0, ...limits });
  return m ? Number(m[1]) * 12 + one(m[2], "Write the height as 5'9 or 5 ft 9 in.") : one(ft, "Write the feet, for example 5.") * 12 + one(inch, "Write the inches, for example 9.");
}

/** A field as a number, or the sentence that says what to write there. 1 1/2 is a number too. */
export function need(v, sentence, { min = -Infinity, max = Infinity, above, below } = {}) {
  let n = num(v); if (Number.isNaN(n)) n = num(latin(v)); if (Number.isNaN(n)) n = mixed(v);
  if (Number.isNaN(n) || n < min || n > max || (above != null && !(n > above)) || (below != null && !(n < below))) problem(sentence);
  return n;
}
/** The same for a field that may stay empty. */
export const maybe = (v, sentence, limits, empty = 0) => (String(v ?? "").trim() === "" ? empty : need(v, sentence, limits));

/** A result: up to `digits` that count, thousands apart, 1.2e21 when it is far away. */
export function show(v, digits = 10) {
  if (v === 0 || Object.is(v, -0)) return "0";
  const a = Math.abs(v);
  if (a >= 1e15 || a < 1e-7) return v.toExponential(Math.min(digits, 8) - 1).replace(/\.?0+e/, "e").replace("e+", "e");
  return v.toLocaleString("en-US", { maximumSignificantDigits: digits, useGrouping: true });
}
/** The line under a result. It ends in "rounded" when show() could not write every digit: a third, but not 0.1 + 0.2. */
export const noted = (note, v, digits = 10) => {
  const a = Math.abs(v), cut = Number(v.toPrecision(a >= 1e15 || (a < 1e-7 && a > 0) ? Math.min(digits, 8) : digits));
  return [note, Math.abs(v - cut) > a * 1e-13 && "rounded"].filter(Boolean).join(", ") || undefined;
};
/** With at most n decimals. */
export const fixed = (v, n = 2) => { const s = v.toLocaleString("en-US", { maximumFractionDigits: n }); return s === "-0" ? "0" : s; };
/** With exactly n decimals: money. */
export const cash = (v, n = 2) => { const s = v.toLocaleString("en-US", { minimumFractionDigits: n, maximumFractionDigits: n }); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; };
export const whole = (v) => cash(v, 0);
export const percent = (v, n = 2) => `${fixed(v, n)}%`;
/** Half a cent up, without 1.005 becoming 1.00. */
export const cents = (v) => Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-7) / 100;

export const count = (n, one, many = `${one}s`) => `${typeof n === "number" ? fixed(n, 2) : n} ${n === 1 ? one : many}`;
export const list = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const HIGH = { "-": "\u207b", 0: "\u2070", 1: "\u00b9", 2: "\u00b2", 3: "\u00b3", 4: "\u2074", 5: "\u2075", 6: "\u2076", 7: "\u2077", 8: "\u2078", 9: "\u2079" };
/** 12 as a small raised number. */
export const raised = (n) => String(n).replace(/[-\d]/g, (c) => HIGH[c]);
export const minutes = (m) => { const s = Math.round(m), a = Math.abs(s); return `${s < 0 ? "-" : ""}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`; };
