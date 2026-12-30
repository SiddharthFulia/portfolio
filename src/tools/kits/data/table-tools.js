// Work on whole tables: clean, compare, join, count, group. A table in, a table out.
import { problem } from "../../problem.js";
import { count, show, slow } from "./slow.js";
import { TABLE_TYPES } from "./convert.js";
import { columnAt, columnField, lookAt, names, numberOf, readTable, rowNumber } from "./table.js";

const ORDERS = "order,customer,city,product,amount,day\n1001,Ada,London,Tea,12.50,2024-03-01\n1002,Alan,Paris,Coffee,9.80,2024-03-01\n1003,Ada,London,Coffee,19.60,2024-03-02\n1004,Grace,New York,Tea,25.00,2024-03-04\n1005,Alan,Paris,Tea,12.50,2024-03-05\n1006,Mary,London,Cups,48.00,2024-03-07\n1007,Grace,New York,Coffee,9.80,2024-03-08\n1008,Ada,London,Tea,12.50,2024-03-09";
const tableIn = (sample = ORDERS, more = {}) => ({ label: "Your table", mono: true, accept: TABLE_TYPES, sample, placeholder: "Paste a CSV, cells from a spreadsheet or a JSON list.", ...more });
const num6 = (n) => Number(n.toPrecision(12));
const compare = new Intl.Collator("en", { numeric: true, sensitivity: "base" }).compare;
const SMALL = (caps) => (s) => (caps ? s : s.trim().replace(/\s+/g, " ").toLowerCase());

// ── Clean ──────────────────────────────────────────────────────
const isoDay = (y, m, d) => { const t = new Date(Date.UTC(+y, m - 1, +d)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === +d ? t.toISOString().slice(0, 10) : null; };
/** Day and month of dates like 3/4/2024, read from the whole column: null when nothing says which is which. */
function daysOf(cells) {
  const all = cells.map((c) => /^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/.exec(c.trim())), full = all.filter(Boolean);
  if (!full.length || cells.some((c, i) => c.trim() && !all[i])) return null;
  const dayFirst = full.some((m) => m[2] === "." || +m[1] > 12), monthFirst = full.some((m) => m[2] !== "." && +m[3] > 12);
  if (dayFirst === monthFirst) return dayFirst ? null : "unclear";
  return all.map((m) => (m ? isoDay(m[4], dayFirst ? +m[3] : +m[1], dayFirst ? m[1] : m[3]) : ""));
}
export const csvClean = {
  kind: "text",
  input: tableIn(" First Name ,City,Amount (€),Day,\nAda ,London,\"1.234,50 €\",27.05.2024,\n Alan,  Paris,\"980,00 €\",3.6.2024,\n,,,,\nAda ,London,\"1.234,50 €\",27.05.2024,\nGrace,New   York,\"7,25 €\",14.06.2024,"),
  fields: [
    { id: "doubles", label: "Take out rows that are there twice", type: "switch", default: true },
    { id: "empty", label: "Take out empty rows and columns", type: "switch", default: true },
    { id: "numbers", label: "Write numbers plainly", type: "switch", default: true, hint: "1.234,50 € becomes 1234.50" },
    { id: "days", label: "Write dates as 2024-05-27", type: "switch", default: true },
    { id: "names", label: "Names of the columns", type: "choice", list: true, options: [["keep", "As they are"], ["snake", "first_name"], ["title", "First name"]] },
  ],
  run: slow("csvClean", (text, { doubles, empty, numbers, days, names: how }) => {
    const t = readTable(text, { keepEmpty: true });
    let changed = 0, gone = 0, twice = 0;
    const notes = [];
    let rows = t.rows.map((r) => r.map((c) => { const s = c.replace(/[\u200b\ufeff]/g, "").replace(/[ \t\u00a0\u202f]+/g, " ").trim(); if (s !== c) changed++; return s; }));
    let head = t.head;
    if (empty) {
      const before = rows.length;
      rows = rows.filter((r) => r.some(Boolean));
      gone = before - rows.length;
      const keep = head.map((h, i) => !/^Column \d+$/.test(h) || rows.some((r) => r[i]));
      const cut = keep.filter((k) => !k).length;
      if (cut) { head = head.filter((_, i) => keep[i]); rows = rows.map((r) => r.filter((_, i) => keep[i])); notes.push(`${count(cut, "empty column")} taken out.`); }
    }
    head.forEach((h, i) => {
      const cells = rows.map((r) => r[i]);
      const look = numbers && lookAt(cells);
      if (look?.type === "number") {
        cells.forEach((c, k) => {
          if (!c) return;
          const digits = c.replace(/[^\d.,]/g, ""), at = digits.lastIndexOf(look.comma ? "," : "."), places = at < 0 ? 0 : digits.length - at - 1, n = numberOf(c, look.comma);
          const s = /e/i.test(c) || Math.abs(n) >= 1e15 ? c : n.toFixed(Math.min(20, places));
          if (s !== c) { rows[k][i] = s; changed++; }
        });
        if (cells.some((c) => c.includes("%"))) notes.push(`${h} was in percent: 12 % is now 12.`);
        return;
      }
      if (!days) return;
      const d = daysOf(cells);
      if (d === "unclear") notes.push(`${h}: day and month can't be told apart, so these dates stay.`);
      else if (d) d.forEach((s, k) => { if (s && s !== rows[k][i]) { rows[k][i] = s; changed++; } });
    });
    if (doubles) { const seen = new Set(), before = rows.length; rows = rows.filter((r) => { const k = JSON.stringify(r); return !seen.has(k) && seen.add(k); }); twice = before - rows.length; }
    if (how !== "keep") head = names(head.map((h) => { const w = h.replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase(); return how === "snake" ? w.replaceAll(" ", "_") || "column" : `${w.slice(0, 1).toUpperCase()}${w.slice(1)}` || "Column"; }), 0);
    return { table: { head, rows, file: "clean.csv" }, stats: [["Rows now", count(rows.length)], ["Cells changed", count(changed)], ["Empty rows out", count(gone)], ["Doubles out", count(twice)]], note: notes.join(" ") || null };
  }),
};

// ── Doubles ────────────────────────────────────────────────────
export const csvDuplicates = {
  kind: "text",
  input: tableIn("name,email,city\nAda,ada@example.com,London\nAlan,alan@example.com,Paris\nada lovelace,ADA@example.com,London\nGrace,grace@example.com,New York\nMary,mary@example.com,London\nMary,mary@example.com,London\nA. Turing,alan@example.com ,Cambridge"),
  fields: (text) => [
    columnField("by", "Same in", text, "The whole row"),
    { id: "show", label: "Give me", type: "choice", options: [["groups", "The doubles"], ["first", "The table without them"]] },
    { id: "caps", label: "Capitals and spaces count", type: "switch" },
  ],
  run: slow("csvDuplicates", (text, { by, show: what, caps }) => {
    const t = readTable(text), i = columnAt(t.head, by, -1), plain = SMALL(caps), groups = new Map();
    t.rows.forEach((r, k) => { const key = i < 0 ? JSON.stringify(r.map(plain)) : plain(r[i]); if (i >= 0 && !key) return; const g = groups.get(key); if (g) g.push(k); else groups.set(key, [k]); });
    const many = [...groups.values()].filter((g) => g.length > 1), extra = many.reduce((n, g) => n + g.length - 1, 0);
    const stats = [["Rows", count(t.rows.length)], ["There more than once", count(many.length)], ["Rows too many", count(extra)]];
    if (what === "first") { const out = new Set(many.flatMap((g) => g.slice(1))); return { stats, table: { head: t.head, rows: t.rows.filter((_, k) => !out.has(k)), file: "without-doubles.csv" } }; }
    if (!many.length) return { big: { value: "No doubles", note: `${count(t.rows.length, "row")}, and every one is there once${i >= 0 ? ` in ${t.head[i]}` : ""}.` } };
    return { stats, table: { head: ["Row", "Group", ...t.head], rows: many.flatMap((g, n) => g.map((k) => [rowNumber(t, k), n + 1, ...t.rows[k]])), file: "doubles.csv" }, note: t.json ? "Row is the place in the list, the first entry is 1." : "Row is the number a spreadsheet shows, the names are row 1." };
  }),
};

// ── Join ───────────────────────────────────────────────────────
export const joinCsv = {
  kind: "text",
  input: tableIn(ORDERS, { label: "First table" }),
  second: tableIn("name,email,since\nAda,ada@example.com,2019\nAlan,alan@example.com,2021\nGrace,grace@example.com,2020\nEdith,edith@example.com,2024", { label: "Second table" }),
  fields: (text, second) => [
    columnField("left", "Match this column of the first", text, "Find out"),
    columnField("right", "With this one of the second", second, "Find out"),
    { id: "keep", label: "Keep", type: "choice", list: true, options: [["left", "All of the first"], ["inner", "Only matches"], ["full", "All of both"], ["alone", "First without match"]] },
    { id: "caps", label: "Capitals and spaces count", type: "switch" },
  ],
  nothing: "Put in both tables. They are joined where two columns say the same.",
  run: slow("joinCsv", (text, { left, right, keep, caps }, second) => {
    const a = readTable(text), b = readTable(second), plain = SMALL(caps);
    // without a choice: the same name in both, or the two columns that share most values
    let [x, y] = [a.head.indexOf(left), b.head.indexOf(right)];
    if (x < 0 || y < 0) {
      const sets = b.head.map((_, k) => new Set(b.rows.slice(0, 2000).map((r) => plain(r[k])).filter(Boolean)));
      let best = 0;
      a.head.forEach((h, i) => b.head.forEach((g, k) => {
        if ((x >= 0 && a.head.indexOf(left) !== i) || (y >= 0 && b.head.indexOf(right) !== k)) return;
        const mine = new Set(a.rows.slice(0, 2000).map((r) => plain(r[i])).filter(Boolean)); let hits = 0; for (const v of mine) if (sets[k].has(v)) hits++;
        const score = hits / Math.max(1, Math.min(mine.size, sets[k].size)) + (hits && plain(h) === plain(g) ? 0.5 : 0);
        if (score > best) { best = score; [x, y] = [i, k]; }
      }));
      if (!best) problem("I found no column with the same values in both tables. Choose the two columns to match.");
    }
    const at = new Map();
    b.rows.forEach((r, k) => { const key = plain(r[y]); if (!key) return; if (at.has(key)) at.get(key).push(k); else at.set(key, [k]); });
    const extra = b.head.map((_, k) => k).filter((k) => k !== y);
    const head = keep === "alone" ? a.head : names([...a.head, ...extra.map((k) => b.head[k])], 0);
    const rows = [], used = new Set();
    let hit = 0;
    for (const r of a.rows) {
      const found = at.get(plain(r[x]));
      if (found) { hit++; found.forEach((k) => used.add(k)); if (keep !== "alone") for (const k of found) rows.push([...r, ...extra.map((e) => b.rows[k][e])]); } else if (keep === "alone") rows.push(r); else if (keep !== "inner") rows.push([...r, ...extra.map(() => "")]);
      if (rows.length > 1_000_000) problem("The result would have more than a million rows, because many rows have the same value. Choose another column.");
    }
    if (keep === "full") b.rows.forEach((r, k) => { if (!used.has(k)) rows.push([...a.head.map((_, i) => (i === x ? r[y] : "")), ...extra.map((e) => r[e])]); });
    return {
      stats: [["Rows", count(rows.length)], ["First with a match", `${count(hit)} of ${count(a.rows.length)}`], ["Second not used", count(b.rows.length - used.size)]],
      table: { head, rows, file: "joined.csv" }, note: `Matched ${a.head[x]} of the first with ${b.head[y]} of the second.`,
    };
  }),
};

// ── Two versions of a table ────────────────────────────────────
export const csvCompare = {
  kind: "text",
  input: tableIn("id,name,price,stock\n1,Tea,4.50,120\n2,Coffee,9.80,40\n3,Cups,12.00,15\n4,Spoons,2.10,300", { label: "Before" }),
  second: tableIn("id,name,price,stock\n1,Tea,4.50,95\n2,Coffee beans,10.40,40\n4,Spoons,2.10,300\n5,Kettle,39.00,8", { label: "After" }),
  fields: (text) => [columnField("key", "Rows are the same when this is", text, "Find out"), { id: "caps", label: "Capitals and spaces count", type: "switch", default: true }],
  nothing: "Put in the old and the new table. New, gone and changed cells are listed here.",
  run: slow("csvCompare", (text, { key, caps }, second) => {
    const a = readTable(text), b = readTable(second), plain = SMALL(caps);
    const once = (t, i) => { const s = new Set(t.rows.map((r) => r[i])); return s.size === t.rows.length && !s.has(""); };
    const shared = a.head.filter((h) => b.head.includes(h));
    if (!shared.length) problem("The two tables have no column with the same name, so they can't be compared.");
    const name = a.head.includes(key) && b.head.includes(key) ? key : shared.find((h) => once(a, a.head.indexOf(h)) && once(b, b.head.indexOf(h)));
    if (key && name !== key) problem(`The second table has no column with the name ${key}.`);
    const keyed = name !== undefined;
    const index = (t) => { const i = t.head.indexOf(name), m = new Map(), n = new Map(); t.rows.forEach((r, k) => { const base = keyed ? plain(r[i]) : JSON.stringify(shared.map((h) => plain(r[t.head.indexOf(h)]))); const c = (n.get(base) ?? 0) + 1; n.set(base, c); m.set(c > 1 ? `${base}\u0000${c}` : base, k); }); return m; };
    const p = index(a), q = index(b), list = [], cells = shared.map((h) => [h, a.head.indexOf(h), b.head.indexOf(h)]);
    const label = (t, k) => (keyed ? `${name} ${t.rows[k][t.head.indexOf(name)]}` : `row ${rowNumber(t, k)}`), line = (t, k) => t.rows[k].filter(Boolean).join(", ");
    let changed = 0, same = 0;
    for (const [id, k] of p) {
      if (!q.has(id)) { list.push({ kind: "gone", path: label(a, k), before: line(a, k) }); continue; }
      const m = q.get(id), diff = cells.filter(([, x, y]) => plain(a.rows[k][x]) !== plain(b.rows[m][y]));
      if (diff.length) changed++; else same++;
      diff.forEach(([h, x, y]) => list.push({ kind: "changed", path: `${label(a, k)}, ${h}`, before: a.rows[k][x], after: b.rows[m][y] }));
    }
    for (const [id, k] of q) if (!p.has(id)) list.push({ kind: "new", path: label(b, k), after: line(b, k) });
    const moreCols = b.head.filter((h) => !a.head.includes(h)), lessCols = a.head.filter((h) => !b.head.includes(h));
    const notes = [keyed ? `Rows were matched by ${name}.` : "No column has a different value in every row, so only whole rows were compared.", moreCols.length && `New columns: ${moreCols.join(", ")}.`, lessCols.length && `Columns that are gone: ${lessCols.join(", ")}.`].filter(Boolean).join(" ");
    if (!list.length) return { big: { value: "The same", note: `${count(same, "row")} compared.` }, note: notes };
    const n = (kind) => list.filter((d) => d.kind === kind).length;
    return {
      list: list.slice(0, 300), note: notes, stats: [["Rows changed", count(changed)], ["New", count(n("new"))], ["Gone", count(n("gone"))], ["Same", count(same)]],
      table: { head: ["What", "Where", "Before", "After"], rows: list.map((d) => [d.kind, d.path, d.before ?? "", d.after ?? ""]), file: "changes.csv" },
    };
  }, async ({ list, stats, ...answer }) => (list && typeof document !== "undefined" ? { ...answer, picture: await show("Changes", { list, stats }) } : { ...answer, stats })),
};

// ── Rows and columns the other way round ───────────────────────
export const transposeTable = {
  kind: "text",
  input: tableIn("month,Tea,Coffee,Cups\nJanuary,120,95,14\nFebruary,98,101,9\nMarch,134,88,21"),
  run: slow("transposeTable", (text) => {
    const t = readTable(text);
    if (t.rows.length > 5000) problem(`Turned round, this table would have ${count(t.rows.length)} columns. Use at most 5,000 rows.`);
    const all = [t.head, ...t.rows], turned = t.head.map((_, i) => all.map((r) => r[i]));
    return { table: { head: names(turned[0], 0), rows: turned.slice(1), file: "turned.csv" }, stats: [["Rows", count(turned.length - 1)], ["Columns", count(all.length)]] };
  }),
};

// ── What is in the columns ─────────────────────────────────────
const middle = (l, q) => { const k = (l.length - 1) * q, i = Math.floor(k); return l[i] + (l[Math.min(l.length - 1, i + 1)] - l[i]) * (k - i); };
export function describe(cells) {
  const look = lookAt(cells), full = cells.map((c) => c.trim()).filter(Boolean), often = new Map();
  for (const c of full) often.set(c, (often.get(c) ?? 0) + 1);
  const top = [...often].sort((a, b) => b[1] - a[1] || compare(a[0], b[0])).slice(0, 6);
  const out = { type: look.type, filled: full.length, empty: cells.length - full.length, distinct: often.size, top };
  if (look.type === "number") {
    const l = Float64Array.from(look.numbers).sort(), sum = l.reduce((n, v) => n + v, 0), mean = sum / l.length;
    Object.assign(out, { min: l[0], max: l[l.length - 1], sum, mean, median: middle(l, 0.5), low: middle(l, 0.25), high: middle(l, 0.75), spread: l.length > 1 ? Math.sqrt(l.reduce((n, v) => n + (v - mean) ** 2, 0) / (l.length - 1)) : 0 });
    if (out.max > out.min) { const bins = Math.min(24, Math.max(4, Math.ceil(Math.sqrt(l.length)))), hist = Array(bins).fill(0); for (const v of l) hist[Math.min(bins - 1, Math.floor(((v - out.min) / (out.max - out.min)) * bins))]++; out.hist = hist; }
  } else if (look.type === "date") { const l = [...full].sort(); out.min = l[0]; out.max = l[l.length - 1]; }
  return out;
}
export const csvStats = {
  kind: "text", wide: true,
  input: tableIn(),
  run: slow("csvStats", (text) => {
    const t = readTable(text);
    if (!t.rows.length) problem("The table has only a line with names. Add at least one row.");
    const all = t.head.slice(0, 300).map((h, i) => ({ name: h, ...describe(t.rows.map((r) => r[i])) }));
    const n = (v) => (typeof v === "number" ? num6(v) : v ?? "");
    return {
      columns: all.slice(0, 60),
      stats: [["Rows", count(t.rows.length)], ["Columns", count(t.head.length)], ["Empty cells", count(all.reduce((s, c) => s + c.empty, 0))]],
      table: { head: ["Column", "Holds", "Filled", "Empty", "Different", "Smallest", "Largest", "Average", "Median", "Sum", "Spread", "Most often"], rows: all.map((c) => [c.name, c.type, c.filled, c.empty, c.distinct, n(c.min), n(c.max), n(c.mean), n(c.median), n(c.sum), n(c.spread), c.top[0]?.[1] > 1 ? `${c.top[0][0]} (${c.top[0][1]})` : ""]), file: "columns.csv" },
      note: "Spread is the standard deviation of a sample.",
    };
  }, async ({ columns, ...answer }) => ({ ...answer, picture: await show("ColumnCards", { columns }) })),
};

// ── Group and sum ──────────────────────────────────────────────
const HOW = [["sum", "Sum"], ["count", "Number of rows"], ["mean", "Average"], ["min", "Smallest"], ["max", "Largest"], ["median", "Median"], ["distinct", "Different values"]];
export const csvPivot = {
  kind: "text",
  input: tableIn(),
  fields: (text) => {
    const t = typeof text === "string" ? text : "";
    return [
      columnField("by", "Group by", t, "Find out"),
      columnField("across", "And across by", t, "Nothing"),
      { id: "how", label: "Work out", type: "choice", options: HOW },
      columnField("value", "Of", t, "Find out", { when: (v) => v.how !== "count" }),
      { id: "sort", label: "Order", type: "choice", options: [["value", "Largest first"], ["name", "By name"]] },
    ];
  },
  run: slow("csvPivot", (text, { by, across, how, value, sort }) => {
    const t = readTable(text);
    if (!t.rows.length) problem("The table has only a line with names. Add at least one row.");
    const looks = t.head.map((_, i) => lookAt(t.rows.map((r) => r[i])));
    const different = t.head.map((_, i) => new Set(t.rows.map((r) => r[i])).size);
    const texts = t.head.map((_, i) => i).filter((i) => looks[i].type !== "number" && different[i] > 1 && different[i] < t.rows.length);
    const g = columnAt(t.head, by, texts[0] ?? 0), c = across ? columnAt(t.head, across, -1) : -1;
    const numbers = t.head.map((_, i) => i).filter((i) => looks[i].type === "number" && i !== g && i !== c);
    const v = columnAt(t.head, value, numbers.find((i) => !looks[i].whole) ?? numbers[numbers.length - 1] ?? -1);
    const needs = !["count", "distinct"].includes(how);
    if (how !== "count" && v < 0) problem("There is no column with numbers in this table. Choose “Number of rows” instead.");
    if (needs && looks[v].type !== "number") problem(`${t.head[v]} holds more than numbers, so there is no ${HOW.find(([k]) => k === how)[1].toLowerCase()}. Choose another column, or count the rows.`);
    const cells = new Map(), rows = new Map(), cols = new Map();
    const add = (m, k, x) => { if (!m.has(k)) m.set(k, []); m.get(k).push(x); };
    for (const r of t.rows) {
      const a = r[g].trim() || "(empty)", b = c >= 0 ? r[c].trim() || "(empty)" : "";
      const x = how === "count" ? 1 : needs ? (r[v].trim() ? numberOf(r[v], looks[v].comma) : null) : r[v].trim();
      if (x === null) { add(rows, a, null); if (c >= 0) add(cols, b, null); continue; }
      add(rows, a, x); if (c >= 0) { add(cols, b, x); add(cells, `${a}\u0000${b}`, x); }
    }
    if (cols.size > 200) problem(`${t.head[c]} has ${count(cols.size)} different values, too many for columns. Choose another one.`);
    const work = (list) => {
      const l = (list ?? []).filter((x) => x !== null);
      if (!l.length) return ["sum", "count", "distinct"].includes(how) && list ? 0 : "";
      if (how === "count") return l.length;
      if (how === "distinct") return new Set(l.filter(Boolean)).size;
      if (how === "min" || how === "max") return l.reduce((a, b) => (how === "min" ? Math.min(a, b) : Math.max(a, b)));
      if (how === "median") return num6(middle(Float64Array.from(l).sort(), 0.5));
      const s = l.reduce((n, x) => n + x, 0);
      return num6(how === "sum" ? s : s / l.length);
    };
    const colNames = [...cols.keys()].sort(compare), all = [...rows.values()].flat();
    const list = [...rows.keys()].map((k) => [k, ...colNames.map((b) => work(cells.get(`${k}\u0000${b}`))), work(rows.get(k))]);
    const last = colNames.length + 1;
    list.sort((a, b) => (sort === "name" ? compare(a[0], b[0]) : (b[last] === "" ? -Infinity : b[last]) - (a[last] === "" ? -Infinity : a[last]) || compare(a[0], b[0])));
    const label = how === "count" ? "Rows" : `${HOW.find(([k]) => k === how)[1]}: ${t.head[v]}`;
    const total = [c >= 0 || list.length > 1 ? "All" : "", ...colNames.map((b) => work(cols.get(b))), work(all)];
    const chart = c < 0 && list.length > 1 && list.length <= 24 && list.every((r) => typeof r[1] === "number") ? { kind: "bars", data: list.map((r) => [r[0], r[1]]) } : null;
    return { chart, stats: [["Groups", count(list.length)], ["Rows", count(t.rows.length)]], table: { head: [t.head[g], ...colNames, c >= 0 ? "All" : label], rows: list.length > 1 ? [...list, total] : list, file: "groups.csv" }, note: c >= 0 && how !== "count" ? `${label}.` : null };
  }),
};
