// Money, without a currency: 12,34,567.00 or 1,234,567.00, lakh or million.
import { cents } from "./say.js";

export const usesLakh = () => typeof navigator !== "undefined" && /^(en-IN|hi|bn-IN|ta-IN|te|mr|gu|kn|ml|pa-IN)/.test(navigator.language ?? "");
/** Starting values that make sense: a flat in lakh here, in thousands there. */
export const local = (west, india) => (usesLakh() ? india : west);
export const DIGITS = { id: "digits", label: "Large numbers as", type: "choice", options: [["west", "1,234,567"], ["india", "12,34,567"]], default: usesLakh() ? "india" : "west", under: true };
export function coins(digits) {
  const india = digits === "india", place = india ? "en-IN" : "en-US";
  const cash = (v, n = 2) => { const s = (n === 2 ? cents(v) : v).toLocaleString(place, { minimumFractionDigits: n, maximumFractionDigits: n }); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s; };
  const few = (v, by, name) => `${(v / by).toLocaleString(place, { maximumSignificantDigits: 4 })} ${name}`;
  /** "12.35 lakh" or "1.235 million"; nothing for small sums */
  const words = (v) => { const a = Math.abs(v); return india ? (a >= 1e7 ? few(v, 1e7, "crore") : a >= 1e5 ? few(v, 1e5, "lakh") : "") : a >= 1e9 ? few(v, 1e9, "billion") : a >= 1e6 ? few(v, 1e6, "million") : ""; };
  /** short, for the side of a chart */
  const axis = (v) => { const a = Math.abs(v), f = (x, s) => `${Number(x.toPrecision(3))}${s}`; return india ? (a >= 1e7 ? f(v / 1e7, " Cr") : a >= 1e5 ? f(v / 1e5, " L") : a >= 1e4 ? f(v / 1e3, "K") : v.toLocaleString(place, { maximumFractionDigits: 2 })) : a >= 1e9 ? f(v / 1e9, "B") : a >= 1e6 ? f(v / 1e6, "M") : a >= 1e4 ? f(v / 1e3, "K") : v.toLocaleString(place, { maximumFractionDigits: 2 }); };
  return { cash, words, axis, whole: (v) => cash(v, 0), or: (v) => words(v) || cash(v, 0) };
}
