// From a table to what a chart draws. Nothing from the page in here.
import { problem } from "../../problem.js";
import { count } from "./slow.js";
import { numberOf } from "./table.js";

/** Round numbers that cover from…to in about n steps. */
export function niceTicks(from, to, n = 5) {
  if (!(to > from)) { const d = Math.abs(from) || 1; from -= from === 0 ? 0 : d / 2; to += d / 2; }
  const raw = (to - from) / n, ten = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((k) => k * ten >= raw * 0.999) * ten;
  const out = [];
  for (let k = Math.floor(from / step + 1e-9); k * step < to + step * (1 - 1e-9); k++) out.push(Number((k * step).toPrecision(12)));
  return out;
}
export const shortNumber = (n) => (Math.abs(n) >= 1e4 ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n) : n.toLocaleString("en-US", { maximumFractionDigits: Math.abs(n) < 1 ? 4 : 2 }));

const timeOf = (c) => { const m = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2})(?:[T ](\d{1,2}):(\d\d)(?::(\d\d))?)?)?)?/.exec(c.trim()); return m ? Date.UTC(+m[1], (m[2] ?? 1) - 1, +(m[3] ?? 1), +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) : NaN; };

/** { xName, picked, slots, many, x: [{ label, at }], series: [{ name, slot, values }], scale, note } */
export function prepare(table, { kind, x: wantX, y: wantY, how }) {
  const { head, rows, kinds } = table;
  if (!rows.length) problem("The table has only a line with names. Add at least one row.");
  const numbers = head.map((_, i) => i).filter((i) => kinds[i].type === "number");
  const x = head.includes(wantX) ? head.indexOf(wantX) : kind === "points" && numbers.length > 1 ? numbers[0] : Math.max(0, head.findIndex((_, i) => kinds[i].type !== "number"));
  if (kind === "points" && kinds[x].type !== "number") problem("Points need a column with numbers along the bottom. Choose another one, or draw columns or lines.");
  const free = numbers.filter((i) => i !== x);
  if (!free.length && how !== "count") problem("There is no column with numbers to draw. Group the table and count its rows first, or open another one.");
  const asked = wantY.map((h) => head.indexOf(h)).filter((i) => free.includes(i)), picked = (asked.length ? asked : free.slice(0, 3)).slice(0, 6);
  const all = numbers.filter((i) => i !== x), slots = Object.fromEntries(picked.map((i, k) => [head[i], all.length <= 6 ? all.indexOf(i) : k]));
  const cell = (r, i) => (r[i].trim() ? numberOf(r[i], kinds[i].comma) : null);
  const names = new Set(rows.map((r) => r[x].trim())), many = kind !== "points" && names.size < rows.length;
  const scale = kinds[x].type === "number" ? "number" : rows.every((r) => !Number.isNaN(timeOf(r[x])) && /^\d{4}(-\d{1,2}){0,2}/.test(r[x].trim())) ? "time" : "names";

  let groups;
  if (kind === "points") groups = rows.filter((r) => cell(r, x) !== null).map((r) => [r[x], [r]]);
  else { const m = new Map(); for (const r of rows) { const k = r[x].trim() || "(empty)"; if (m.has(k)) m.get(k).push(r); else m.set(k, [r]); } groups = [...m]; }
  let at = groups.map(([k]) => (scale === "time" ? timeOf(k) : scale === "number" ? numberOf(k, kinds[x].comma) : 0));
  if (scale !== "names" && kind !== "points") { const order = at.map((_, i) => i).sort((a, b) => at[a] - at[b]); groups = order.map((i) => groups[i]); at = order.map((i) => at[i]); }
  const most = { columns: 80, bars: 80, lines: 5000, points: 5000 }[kind];
  const note = groups.length > most ? `Only the first ${count(most)} of ${count(groups.length)} are drawn. Group the table first to see all of it.` : null;
  groups = groups.slice(0, most);
  const work = (l) => { const v = l.filter((n) => n !== null); if (how === "count" && many) return v.length; if (!v.length) return null; const s = v.reduce((a, b) => a + b, 0); return Number((how === "mean" ? s / v.length : s).toPrecision(12)); };
  const series = picked.map((i) => ({ name: head[i], slot: slots[head[i]], values: groups.map(([, l]) => (l.length === 1 && !(how === "count" && many) ? cell(l[0], i) : work(l.map((r) => cell(r, i))))) }));
  return { xName: head[x], picked: picked.map((i) => head[i]), slots, many, scale, note, series, x: groups.map(([k], i) => ({ label: k, at: at[i] })) };
}
