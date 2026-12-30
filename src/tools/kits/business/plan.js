// Tasks with days that wait for each other.
import { problem } from "../../problem.js";
import { DAY } from "./ask.js";

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const free = (t) => [0, 6].includes(new Date(t).getUTCDay());
function dateIn(s) {
  let y, m, d, k;
  if ((k = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) [y, m, d] = [k[1], k[2], k[3]];
  else if ((k = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(s))) [d, m, y] = [k[1], k[2], k[3]];
  else if ((k = /^(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})$/i.exec(s))) [d, m, y] = [k[1], MONTHS.findIndex((x) => x.toLowerCase() === k[2].toLowerCase()) + 1, k[3]];
  else return null;
  const t = Date.UTC(y, m - 1, d);
  return new Date(t).getUTCDate() === Number(d) && Number(m) > 0 ? t : null;
}
/** The tasks with their first and last day. */
export function planOf(text, work) {
  const rows = [], known = new Map();
  const step = (t, n) => { let at = t; while (work && free(at)) at += DAY; for (let i = 0; i < n;) { at += DAY; if (!work || !free(at)) i += 1; } return at; };
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [name, when, long, done] = line.split(/\s*;\s*/);
    if (when === undefined) { rows.push({ head: name }); continue; }
    let start = dateIn(when);
    const after = /^after\s+(.+)$/i.exec(when);
    if (after) {
      const names = after[1].split(/\s*,\s*/).map((n) => { const x = known.get(n.toLowerCase()); if (!x) problem(`"${name.slice(0, 40)}" waits for "${n.slice(0, 40)}", but no task above it has this name.`); return x; });
      start = Math.max(...names.map((x) => (x.days ? step(x.end, 1) : x.end)));
    }
    if (start === null) problem(`I can't read the start of "${name.slice(0, 40)}". Write a date like 2026-01-31, or after and the name of a task.`);
    const end = long ? dateIn(long) : null, days = end === null ? Number((long ?? "1").replace(/\s*(days?|d)$/i, "").replace(",", ".")) : null;
    if (end === null && (!Number.isInteger(days) || days < 0 || days > 3000)) problem(`I can't read how long "${name.slice(0, 40)}" takes. Write whole days like 10, or a last day like 2026-02-14. 0 makes a milestone.`);
    if (end !== null && end < start) problem(`"${name.slice(0, 40)}" ends before it starts.`);
    const first = step(start, 0), last = end ?? (days ? step(first, days - 1) : first), part = done ? Number(done.replace("%", "").replace(",", ".")) : 0;
    if (!(part >= 0 && part <= 100)) problem(`How much of "${name.slice(0, 40)}" is done? Write a number from 0 to 100.`);
    const row = { name, start: first, end: last, days: end === null ? days : 1, done: part / 100, wait: after ? after[1].split(/\s*,\s*/).map((n) => known.get(n.toLowerCase())) : [] };
    rows.push(row); known.set(name.toLowerCase(), row);
  }
  const tasks = rows.filter((r) => r.name);
  if (!tasks.length) problem("Write at least one task, like Design ; 2026-01-12 ; 10.");
  if (rows.length > 60) problem("60 lines are the most for one page.");
  return { rows, tasks, from: Math.min(...tasks.map((t) => t.start)), to: Math.max(...tasks.map((t) => t.end)) };
}
