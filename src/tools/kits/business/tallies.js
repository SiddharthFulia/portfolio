// The sums behind the time sheet and the decision table.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

/** "9:05", "9.05", "905", "9", "5pm" -> minutes since midnight. Null when it is no time. */
export function timeOf(s) {
  const m = /^(\d{1,2})(?:[:.h]?(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(String(s ?? "").trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[3].toLowerCase() === "p" ? 12 : 0); }
  return h > 24 || min > 59 || (h === 24 && min) ? null : h * 60 + min;
}
export const hm = (min) => `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, "0")}`;
/** The rows of a time sheet with their minutes, the sum and the pay. */
export function hoursOf(rows, { rate = "", step = 0 } = {}) {
  const out = rows.map((r, i) => {
    if (![r.from, r.to].some((x) => String(x).trim())) return { ...r, min: 0 };
    const a = timeOf(r.from), b = timeOf(r.to), pause = String(r.pause ?? "").trim() ? num(r.pause) : 0;
    if (a === null || b === null) return { ...r, min: 0, wrong: `Line ${i + 1}: write times like 9:00 and 17:30.` };
    if (!(pause >= 0)) return { ...r, min: 0, wrong: `Line ${i + 1}: write the break in minutes.` };
    let min = b - a + (b < a ? 1440 : 0); // work past midnight
    if (pause > min) return { ...r, min: 0, wrong: `Line ${i + 1}: the break is longer than the work.` };
    min -= pause;
    return { ...r, min: step ? Math.round(min / step) * step : min, night: b < a };
  });
  const total = out.reduce((s, r) => s + r.min, 0), per = String(rate).trim() ? num(rate) : 0;
  if (!(per >= 0)) problem("Write what an hour costs as a number, or leave it empty.");
  return { rows: out, total, pay: Math.round((total * per * 100) / 60 + 1e-7) / 100, per, wrong: out.find((r) => r.wrong)?.wrong };
}

/** Points of every option: weights times marks, as a part of the most that is possible. */
export function decide(options, criteria, marks) {
  const w = criteria.map((c) => Math.max(0, Number(c.weight) || 0)), sum = w.reduce((a, b) => a + b, 0);
  const at = (weights) => { const all = weights.reduce((a, b) => a + b, 0); return options.map((_, o) => (all ? (100 * criteria.reduce((s, _c, c) => s + weights[c] * (marks[c]?.[o] ?? 0), 0)) / (10 * all) : 0)); };
  const points = at(w), best = Math.max(...points), first = points.map((p, i) => [p, i]).filter(([p]) => Math.abs(p - best) < 1e-9).map(([, i]) => i);
  // would somebody else win if one of the criteria did not count?
  const turns = first.length === 1 ? criteria.map((c, k) => { const rest = w.map((x, i) => (i === k ? 0 : x)); if (!w[k] || !rest.some(Boolean)) return null; const p = at(rest), top = Math.max(...p), i = p.indexOf(top); return i !== first[0] && top - p[first[0]] > 1e-9 ? [c.name, options[i]] : null; }).filter(Boolean) : [];
  return { points, first, turns, sum };
}
