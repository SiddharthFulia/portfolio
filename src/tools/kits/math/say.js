// Numbers and words the calculators share: reading a field, saying a result.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

export { num, problem };

/** A field as a number, or the sentence that says what to write there. */
export function need(v, sentence, { min = -Infinity, max = Infinity, above, below } = {}) {
  const n = num(v);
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
