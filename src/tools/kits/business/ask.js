// Reading what somebody typed into a calculator, and writing amounts.
import { LAKH, num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

/** A number from a field, or a sentence that says what to write. */
export function ask(v, say, { least = -Infinity, most = Infinity, empty } = {}) {
  if (empty !== undefined && String(v ?? "").trim() === "") return empty;
  const n = num(v);
  if (!Number.isFinite(n) || n < least || n > most) problem(say);
  return n;
}
const STYLE = LAKH ? "en-IN" : "en-US"; // 1,00,000 or 100,000
export const cash = (n) => { const r = Math.round((n + Number.EPSILON * Math.sign(n) * Math.abs(n)) * 100) / 100; return (Object.is(r, -0) ? 0 : r).toLocaleString(STYLE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
export const pct = (n, places = 2) => `${(Math.round(n * 10 ** places) / 10 ** places || 0).toLocaleString(STYLE, { maximumFractionDigits: places })}%`;
export const whole = (n) => Math.round(n).toLocaleString(STYLE);
export const some = (n, one, many = `${one}s`) => `${n.toLocaleString(STYLE, { maximumFractionDigits: 1 })} ${n === 1 ? one : many}`;

cash.axis = (n) => (Math.abs(n) >= 1e4 ? new Intl.NumberFormat(STYLE, { notation: "compact", maximumFractionDigits: 1 }).format(n) : n.toLocaleString(STYLE, { maximumFractionDigits: 2 }));

/** "100: 8" on each line -> [[100, 8], …], sorted by the first. */
export function steps(text, example) {
  const out = String(text).split(/\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^(.+?)(?:\s*[:;=]\s*|\s+)([^:;=\s]+%?)$/.exec(l), a = m && num(m[1]), b = m && num(m[2]);
    if (!m || !(a >= 0) || !(b >= 0)) problem(`I can't read "${l.slice(0, 40)}". Write each step like ${example}.`);
    return [a, b];
  }).sort((a, b) => a[0] - b[0]);
  if (!out.length) problem(`Write at least one step, like ${example}.`);
  if (out.length > 50) problem("50 steps are the most.");
  if (new Set(out.map((x) => x[0])).size < out.length) problem("Two steps start at the same number. Leave one of them out.");
  return out;
}
export const isoDay = (s, say) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? ""); if (!m || Number(m[1]) < 1900) problem(say); return Date.UTC(m[1], m[2] - 1, m[3]); };
export const DAY = 864e5;
export const dayText = (t) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const todayIso = (add = 0) => { const d = new Date(); d.setDate(d.getDate() + add); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
