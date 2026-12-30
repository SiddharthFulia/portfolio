// Tables that come and go as files: several CSV into one, one into several,
// and Excel workbooks in both directions.
import { baseName } from "../../parts/files.js";
import { problem } from "../../problem.js";
import { readText } from "./encoding.js";
import { count, slowFiles } from "./slow.js";
import { SEPS, isPlainNumber, lookAt, names, numberOf, readTable, rowsOf, writeCsv } from "./table.js";
import { isBook, readXlsx, unsavedNote, writeXlsx } from "./xlsx.js";

const CSV = ".csv,.tsv,.txt,.json,text/csv,application/json";
const SEP = { id: "sep", label: "Separator", type: "choice", options: SEPS };
const csvBlob = (s, bom) => new Blob([bom ? "\ufeff" : "", s], { type: "text/csv" });
/** The table in a file, CSV or Excel. A mistake says which file it is in, `said` which sheet of several was read and what is missing in it. */
function tableIn({ name, bytes }) {
  if (isBook(bytes)) { const all = readXlsx(bytes, name).filter((x) => x.rows.length), s = all.find((x) => !x.hidden) ?? all[0]; if (!s) problem(`${name} is empty.`); return { head: names(s.rows[0], s.rows[0].length), rows: s.rows.slice(1), sep: ",", said: [all.length > 1 && `Only the sheet ${s.name} of ${name} was read, it has ${all.length} with something in them.`, unsavedNote([s], name)].filter(Boolean).join(" ") }; }
  try { return readTable(readText(bytes, "auto", name).text); } catch (e) { if (e.name === "Problem" && !e.message.startsWith(name)) problem(`${name}: ${e.message[0].toLowerCase()}${e.message.slice(1)}`); throw e; }
}
const preview = (head, rows) => ({ head, rows: rows.slice(0, 200), file: "preview.csv" });

export const mergeCsv = {
  kind: "files", accept: `${CSV},.xlsx`, many: true, order: true, least: 2, auto: true, title: "Drop your tables here", short: "Add one more table to put them together.",
  fields: [
    { id: "from", label: "Add a column with the name of the file", type: "switch" },
    { id: "cols", label: "Columns", type: "choice", options: [["all", "All of them"], ["shared", "Only the shared ones"]] },
    SEP,
  ],
  run: slowFiles("mergeCsv", (files, { from, cols, sep }) => {
    const tables = files.map((f) => ({ name: f.name, ...tableIn(f) }));
    // the same column, even when it is written a little differently
    const key = (h) => h.trim().toLowerCase().replace(/[\s_-]+/g, " ");
    // two columns of one table are never the same one: "First name" and "first_name" side by side both stay
    const keys = (head) => { const seen = new Set(); return head.map((h) => { const k = seen.has(key(h)) ? `${key(h)}\n${h}` : key(h); seen.add(k); return k; }); };
    const found = new Map();
    tables.forEach((t) => keys(t.head).forEach((k, i) => { const h = t.head[i], e = found.get(k) ?? { name: h, n: 0 }; e.n++; found.set(k, e); }));
    const keep = [...found].filter(([, e]) => cols === "all" || e.n === tables.length);
    if (!keep.length) problem("These tables share no column. Keep all of the columns instead.");
    const head = names([...keep.map(([, e]) => e.name), ...(from ? ["File"] : [])], 0), rows = [];
    for (const t of tables) { const at = new Map(keys(t.head).map((k, i) => [k, i])), pick = keep.map(([k]) => at.get(k)); for (const r of t.rows) rows.push([...pick.map((i) => (i === undefined ? "" : r[i])), ...(from ? [t.name] : [])]); }
    const partly = [...found.values()].filter((e) => e.n < tables.length).map((e) => e.name);
    return [
      { blob: csvBlob(writeCsv(head, rows, { sep })), name: "merged.csv", note: `${count(rows.length, "row")}, ${count(head.length, "column")}` },
      { table: preview(head, rows), note: [partly.length && `Not in every file: ${partly.slice(0, 12).join(", ")}${partly.length > 12 ? " and more" : ""}.`, ...tables.map((t) => t.said)].filter(Boolean).slice(0, 6).join(" ") || null },
    ];
  }),
};

export const splitCsv = {
  kind: "files", accept: `${CSV},.xlsx`, title: "Drop a large table here", auto: true,
  fields: [
    { id: "by", label: "Cut it by", type: "choice", options: [["rows", "Rows per file"], ["files", "Number of files"], ["column", "A column"]] },
    { id: "rows", label: "Rows in each file", type: "number", default: "1000", when: (v) => v.by === "rows" },
    { id: "files", label: "Files", type: "slider", min: 2, max: 50, default: 4, when: (v) => v.by === "files" },
    { id: "column", label: "Name of the column", type: "text", placeholder: "city", hint: "One file for each value in it. Empty takes the first column.", when: (v) => v.by === "column" },
    SEP,
  ],
  run: slowFiles("splitCsv", (list, { by, rows, files, column, sep }) => {
    const t = tableIn(list[0]), base = baseName(list[0].name), parts = [];
    if (!t.rows.length) problem("This table has only a line with names, so there is nothing to split.");
    if (by === "column") {
      const i = column.trim() ? t.head.findIndex((h) => h.toLowerCase() === column.trim().toLowerCase()) : 0;
      if (i < 0) problem(`There is no column ${column.trim()}. The columns are: ${t.head.slice(0, 20).join(", ")}.`);
      const groups = new Map();
      for (const r of t.rows) { const k = r[i].trim(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
      if (groups.size > 500) problem(`${t.head[i]} has ${count(groups.size)} different values. That would be too many files; 500 are the most.`);
      // a/b and a-b would be the same file name, and so would an empty cell and the word empty
      const used = new Set();
      groups.forEach((r, k) => { const name = k ? k.replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "part" : "empty"; let free = name; for (let n = 2; used.has(free.toLowerCase()); n++) free = `${name}-${n}`; used.add(free.toLowerCase()); parts.push([free, r]); });
    } else {
      const size = by === "files" ? Math.ceil(t.rows.length / files) : rowsOf(rows), many = by === "files" ? Math.min(files, t.rows.length) : Math.ceil(t.rows.length / size);
      if (!(size >= 1) || !Number.isInteger(size)) problem("Write how many rows each file should have, for example 1000.");
      if (many > 500) problem(`That would make ${count(many)} files; 500 are the most. Put more rows into each.`);
      const at = (k) => (by === "files" ? Math.floor((k * t.rows.length) / many) : k * size); // as many files as asked, and as even as it goes
      for (let k = 0; k < many; k++) parts.push([String(k + 1).padStart(String(many).length, "0"), t.rows.slice(at(k), at(k + 1))]);
    }
    const out = parts.map(([k, r]) => ({ blob: csvBlob(writeCsv(t.head, r, { sep })), name: `${base}-${k}.csv`, note: count(r.length, "row") }));
    const few = by === "files" && t.rows.length < files ? `This table has only ${count(t.rows.length, "row")}, so there can't be ${files} files.` : by !== "column" && parts.length === 1 ? `All ${count(t.rows.length, "row")} fit into one file. Take fewer rows for each to cut it.` : "";
    return [...out, ...[few, t.said].filter(Boolean).map((note) => ({ note }))];
  }),
};

export const excelToCsv = {
  kind: "files", accept: ".xlsx,.xlsm,.xls,.xlsb,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", title: "Drop an Excel file here", auto: true,
  fields: [SEP, { id: "hidden", label: "Hidden sheets too", type: "switch" }, { id: "bom", label: "For opening in Excel again", type: "switch", hint: "Adds the mark that makes Excel read ü and 漢 correctly." }],
  run: slowFiles("excelToCsv", ([file], { sep, hidden, bom }) => {
    const all = readXlsx(file.bytes, file.name), sheets = all.filter((s) => s.rows.length && (hidden || !s.hidden)), left = all.filter((s) => s.hidden).length;
    if (!sheets.length) problem(left && !hidden ? "The only sheets with something in them are hidden. Switch on “Hidden sheets too”." : `${file.name} has no filled cells.`);
    const base = baseName(file.name), first = sheets[0];
    return [
      ...sheets.map((s) => ({ blob: csvBlob(writeCsv(null, s.rows, { sep }), bom), name: `${sheets.length > 1 ? `${base}-${s.name.replace(/[\\/:*?"<>|]+/g, "-")}` : base}.csv`, note: `${count(s.rows.length, "row")}, ${count(s.rows[0].length, "column")}` })),
      { table: preview(names(first.rows[0], first.rows[0].length), first.rows.slice(1)), note: `${sheets.length > 1 ? `The table shows the sheet ${first.name}. ` : ""}Formulas come as the value they had when the file was saved.${left && !hidden ? ` ${count(left, "hidden sheet")} left out.` : ""} ${unsavedNote(sheets, file.name)}`.trim() },
    ];
  }),
};

/** Makes 1.234,50 and 1,234.50 the numbers Excel knows, and says in which columns it did so. */
function plainNumbers({ head, rows }) {
  const found = { point: [], comma: [], dot: [] };
  const has = (i, sign) => rows.some((r) => r[i].includes(sign) && isPlainNumber(r[i].trim()));
  const mend = (i, comma, kind) => { found[kind].push(head[i]); for (const r of rows) if (r[i].trim() && isPlainNumber(r[i].trim())) r[i] = String(numberOf(r[i], comma)); };
  const looks = head.map((_, i) => (has(i, ",") || has(i, ".") ? lookAt(rows.map((r) => r[i])) : {}));
  looks.forEach(({ type, comma }, i) => { if (type === "number" && has(i, ",")) mend(i, comma, comma ? "point" : "comma"); });
  // 1.200 beside 12,50 is one thousand two hundred
  if (found.point.length) looks.forEach(({ type }, i) => { if (type === "number" && !found.point.includes(head[i]) && has(i, ".") && rows.every((r) => !r[i].includes(".") || /^[-+]?\d{1,3}(\.\d{3})+$/.test(r[i].trim()))) mend(i, true, "dot"); });
  const say = (l, sign, what) => l.length > 0 && `The ${sign} in ${l.slice(0, 5).join(", ")}${l.length > 5 ? " and more" : ""} was read as ${what}.`;
  return [say(found.point, "comma", "the decimal point"), say(found.comma, "comma", "a mark between thousands"), say(found.dot, "dot", "a mark between thousands")].filter(Boolean).join(" ");
}

export const csvToExcel = {
  kind: "files", accept: CSV, many: true, order: true, auto: true, title: "Drop your CSV files here", note: "Several files become several sheets of one workbook.",
  fields: [
    { id: "typed", label: "Numbers and dates as real ones", type: "switch", default: true, hint: "Codes such as 00123 and very long numbers stay as they are." },
    { id: "header", label: "First line stays in view, with a filter", type: "switch", default: true },
  ],
  run: slowFiles("csvToExcel", (files, { typed, header }) => {
    const said = [], sheets = files.map((f) => { const t = tableIn(f), comma = typed && plainNumbers(t); if (comma) said.push(files.length > 1 ? `${f.name}: ${comma}` : comma); if (t.said) said.push(t.said); return { name: baseName(f.name), rows: [t.head.map((h) => (/^Column \d+$/.test(h) ? "" : h)), ...t.rows], t }; });
    const bytes = writeXlsx(sheets, { typed, header });
    return [
      { blob: new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name: `${files.length === 1 ? baseName(files[0].name) : "tables"}.xlsx`, note: `${count(sheets.length, "sheet")}, ${count(sheets.reduce((n, s) => n + s.t.rows.length, 0), "row")}` },
      { table: preview(sheets[0].t.head, sheets[0].t.rows), note: said.slice(0, 6).join(" ") || null },
    ];
  }),
};
