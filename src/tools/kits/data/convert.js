// Tables into other formats and back: JSON, SQL, Markdown, HTML.
import { problem } from "../../problem.js";
import { checkJson, writeTree } from "./json-text.js";
import { count, show, slow, tooLong } from "./slow.js";
import { SEPS, isCode, lookAt, readTable, sepName, writeCsv } from "./table.js";

export const TABLE = "name,city,born,score\nAda Lovelace,London,1815-12-10,98.5\nAlan Turing,London,1912-06-23,97\nGrace Hopper,New York,1906-12-09,99.25\nKatherine Johnson,Hampton,1918-08-26,98";
export const TABLE_TYPES = ".csv,.tsv,.txt,.json,text/*,application/json";
const tableIn = { label: "Your table", mono: true, accept: TABLE_TYPES, sample: TABLE, placeholder: "Paste a CSV, cells from a spreadsheet or a JSON list." };
const size = ({ head, rows }) => [["Rows", count(rows.length)], ["Columns", count(head.length)]];
const SEP_FIELD = { id: "sep", label: "Separator", type: "choice", options: SEPS };

// ── JSON to CSV and back ───────────────────────────────────────
export const jsonToCsv = {
  kind: "text",
  input: { label: "Your JSON", mono: true, accept: ".json,.jsonl,.ndjson,.txt,application/json,text/*", placeholder: "A list of objects, for example [{\"name\": \"Ada\"}]",
    sample: '[\n  { "name": "Ada", "address": { "city": "London" }, "tags": ["maths", "poetry"] },\n  { "name": "Alan", "address": { "city": "London", "zip": "SW1" }, "tags": [] },\n  { "name": "Grace, Rear Admiral", "address": { "city": "New York" }, "age": 85 }\n]' },
  fields: [SEP_FIELD,
    { id: "lists", label: "Lists inside a row", type: "choice", options: [["join", "a, b, c"], ["json", "As JSON"]] },
    { id: "bom", label: "For Excel", type: "switch", hint: "Adds the mark that makes Excel read ü and 漢 correctly." }],
  output: { label: "CSV", file: "table.csv", mono: true, type: "text/csv" },
  run: slow("jsonToCsv", (text, { sep, lists, bom }) => {
    tooLong(text);
    if (!/^\ufeff?\s*[[{][^]*[\]}]\s*$/.test(text)) checkJson(text);
    const t = readTable(text, { lists });
    return { text: `${bom ? "\ufeff" : ""}${writeCsv(t.head, t.rows, { sep })}`, stats: size(t), note: t.inside && `I took the list with the name “${t.inside}”.` };
  }),
};

const JSON_NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?$/;
const jsonOf = (cell, kind, typed) => {
  const c = cell.trim();
  if (typed && kind === "number" && !isCode(c) && c) return JSON_NUMBER.test(c) ? c : JSON.stringify(cell);
  if (typed && kind === "yes or no" && /^(true|false)$/i.test(c)) return c.toLowerCase();
  return JSON.stringify(cell);
};
export const csvToJson = {
  kind: "text", input: tableIn,
  fields: [
    { id: "shape", label: "Each row as", type: "choice", options: [["objects", "Object"], ["lists", "List"], ["named", "By first column"]] },
    { id: "empty", label: "Empty cells", type: "choice", options: [["text", 'As ""'], ["null", "As null"], ["out", "Leave out"]], when: (v) => v.shape !== "lists" },
    { id: "typed", label: "Numbers and true or false without quotes", type: "switch", default: true, hint: "Codes such as 00123 stay texts." },
    { id: "nested", label: "Nest names with dots", type: "switch", hint: "address.city becomes an object.", when: (v) => v.shape !== "lists" },
  ],
  output: { label: "JSON", file: "table.json", mono: true, type: "application/json" },
  run: slow("csvToJson", (text, { shape, empty, typed, nested }) => {
    const t = readTable(text);
    const kinds = t.head.map((_, i) => lookAt(t.rows.map((r) => r[i])).type);
    const cell = (c, i) => (c === "" && shape !== "lists" ? (empty === "null" ? "null" : '""') : jsonOf(c, kinds[i], typed));
    const names = t.head.map((h) => JSON.stringify(h));
    const object = (row, from = 0) => {
      const o = [];
      row.forEach((c, i) => {
        if (i < from || (c === "" && empty === "out")) return;
        const value = cell(c, i);
        if (!nested || !t.head[i].includes(".")) { o.push([names[i], value]); return; }
        const path = t.head[i].split(".");
        let at = o;
        path.slice(0, -1).forEach((p) => { const k = JSON.stringify(p); let e = at.find(([n]) => n === k); if (!e || !e[1].o) { e = [k, { o: [] }]; at.push(e); } at = e[1].o; });
        at.push([JSON.stringify(path[path.length - 1]), value]);
      });
      return { o };
    };
    if (shape === "named" && t.head.length < 2) problem("For this shape the table needs at least two columns.");
    let twice = 0;
    let root;
    if (shape === "lists") root = { a: [{ a: names }, ...t.rows.map((r) => ({ a: r.map(cell) }))] };
    else if (shape === "named") { const at = new Map(); for (const r of t.rows) { if (at.has(r[0])) twice++; at.set(r[0], t.head.length === 2 ? cell(r[1], 1) : object(r, 1)); } root = { o: [...at].map(([k, v]) => [JSON.stringify(k), v]) }; }
    else root = { a: t.rows.map((r) => object(r)) };
    return { text: writeTree(root, "  ", true), stats: size(t), note: twice ? `${count(twice, "row")} had a name in the first column that was there before. The last one counts.` : null };
  }),
};

// ── SQL ────────────────────────────────────────────────────────
const SQL = {
  postgres: { q: ['"', '"'], text: "text", number: "numeric", whole: "bigint", date: "date", time: "timestamp", bool: "boolean" },
  mysql: { q: ["`", "`"], text: "text", number: "decimal(18,6)", whole: "bigint", date: "date", time: "datetime", bool: "boolean", slash: true },
  sqlite: { q: ['"', '"'], text: "text", number: "real", whole: "integer", date: "text", time: "text", bool: "integer", bits: true },
  mssql: { q: ["[", "]"], text: "nvarchar(max)", number: "decimal(18,6)", whole: "bigint", date: "date", time: "datetime2", bool: "bit", bits: true, n: "N" },
};
const PER_INSERT = { mssql: 1000 };
export const csvToSql = {
  kind: "text", input: tableIn,
  fields: [
    { id: "table", label: "Name of the table", type: "text", default: "people" },
    { id: "db", label: "Database", type: "choice", list: true, options: [["postgres", "PostgreSQL"], ["mysql", "MySQL"], ["sqlite", "SQLite"], ["mssql", "SQL Server"]] },
    { id: "create", label: "Create the table first", type: "switch", default: true },
    { id: "empty", label: "Empty cells are NULL", type: "switch", default: true },
  ],
  output: { label: "SQL", file: "table.sql", mono: true, type: "application/sql" },
  run: slow("csvToSql", (text, { table, db, create, empty }) => {
    const t = readTable(text), d = SQL[db];
    if (!table.trim()) problem("Give the table a name, for example people.");
    if (!t.rows.length) problem("The table has only a line with names. Add at least one row.");
    const name = (s) => `${d.q[0]}${s.replaceAll(d.q[1], d.q[1] + d.q[1])}${d.q[1]}`;
    const string = (s) => `${d.n && /[^\u0000-\u007f]/.test(s) ? d.n : ""}'${(d.slash ? s.replaceAll("\\", "\\\\") : s).replaceAll("'", "''")}'`;
    const cols = t.head.map((_, i) => {
      const cells = t.rows.map((r) => r[i]), look = lookAt(cells);
      // only what a database reads as it stands counts as a number
      const plain = look.type === "number" && cells.every((c) => !c.trim() || /^-?\d+(\.\d+)?$/.test(c.trim()));
      if (plain) {
        // decimal(18,6) would round 51.50735091 without a word
        let left = 1, right = 0;
        for (const c of cells) { const [a, b = ""] = c.trim().replace("-", "").split("."); left = Math.max(left, a.length); right = Math.max(right, b.length); }
        const type = !right && left < 19 ? d.whole : !d.number.includes("(") || (left <= 12 && right <= 6) ? d.number : left + right <= 38 && right <= 30 ? `decimal(${left + right},${right})` : null;
        if (type) return { type, raw: (c) => c.trim() };
      }
      if (look.type === "date" && cells.every((c) => !c.trim() || /^\d{4}-\d\d-\d\d/.test(c.trim()))) { const time = cells.some((c) => /[T ]/.test(c.trim())); return { type: time ? d.time : d.date, raw: (c) => string(c.trim()) }; }
      if (look.type === "yes or no" && cells.every((c) => !c.trim() || /^(true|false)$/i.test(c.trim()))) return { type: d.bool, raw: (c) => (d.bits ? (/true/i.test(c) ? "1" : "0") : c.trim().toUpperCase()) };
      return { type: d.text, raw: string, text: true };
    });
    const out = [], full = table.trim().split(".").map(name).join(".");
    if (create) out.push(`CREATE TABLE ${full} (\n${t.head.map((h, i) => `  ${name(h)} ${cols[i].type}`).join(",\n")}\n);\n`);
    const step = PER_INSERT[db] ?? 500, into = `INSERT INTO ${full} (${t.head.map(name).join(", ")}) VALUES\n`;
    for (let i = 0; i < t.rows.length; i += step) out.push(`${into}${t.rows.slice(i, i + step).map((r) => `  (${r.map((c, k) => (c.trim() === "" && (empty || !cols[k].text) ? "NULL" : cols[k].raw(c))).join(", ")})`).join(",\n")};\n`);
    return { text: out.join("\n"), stats: size(t) };
  }),
};

// ── Markdown and HTML ──────────────────────────────────────────
const wide = (s) => [...s].reduce((n, c) => n + (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/.test(c) ? 2 : 1), 0);
export const csvToMarkdown = {
  kind: "text", input: tableIn,
  fields: [{ id: "even", label: "Columns of the same width", type: "switch", default: true, hint: "Easier to read as text, a little longer." }, { id: "right", label: "Numbers to the right", type: "switch", default: true }],
  output: { label: "Markdown", file: "table.md", mono: true, nowrap: true, type: "text/markdown" },
  run: slow("csvToMarkdown", (text, { even, right }) => {
    const t = readTable(text);
    const clean = (c) => c.trim().replace(/\\(?=\|)/g, "\\\\").replaceAll("|", "\\|").replace(/\r\n?|\n/g, "<br>");
    const head = t.head.map(clean), rows = t.rows.map((r) => r.map(clean));
    const num = t.head.map((_, i) => right && lookAt(t.rows.map((r) => r[i])).type === "number");
    const w = head.map((h, i) => (even ? Math.min(60, rows.reduce((n, r) => Math.max(n, wide(r[i])), Math.max(3, wide(h)))) : 0));
    const cell = (c, i) => { const gap = " ".repeat(Math.max(0, w[i] - wide(c))); return num[i] ? gap + c : c + gap; };
    const line = (r) => `| ${r.map(cell).join(" | ")} |`;
    const rule = `| ${head.map((_, i) => { const n = even ? w[i] : 3; return num[i] ? `${"-".repeat(n - 1)}:` : "-".repeat(n); }).join(" | ")} |`;
    return { text: [line(head), rule, ...rows.map(line)].join("\n"), stats: size(t) };
  }),
};

export const escapeHtml = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const STYLE = "table { border-collapse: collapse; font: 16px/1.45 system-ui, sans-serif; }\nth, td { padding: 0.55em 0.9em; text-align: left; border-bottom: 1px solid #d5d5dc; }\nth { font-weight: 600; background: #f2f2f6; }\ntd.number, th.number { text-align: right; font-variant-numeric: tabular-nums; }";
export const csvToHtml = {
  kind: "text", input: tableIn,
  fields: [
    { id: "caption", label: "Title above the table", type: "text", placeholder: "Leave empty for none" },
    { id: "style", label: "With a simple look", type: "switch", default: true, hint: "Adds a few lines of CSS in front." },
  ],
  output: { label: "HTML", file: "table.html", mono: true, type: "text/html" },
  run: slow("csvToHtml", (text, { caption, style }) => {
    const t = readTable(text), num = t.head.map((_, i) => lookAt(t.rows.map((r) => r[i])).type === "number");
    const cls = (i) => (num[i] && style ? ' class="number"' : ""), inner = (c) => escapeHtml(c).replace(/\r\n?|\n/g, "<br>");
    const html = [
      "<table>", ...(caption.trim() ? [`  <caption>${escapeHtml(caption.trim())}</caption>`] : []),
      "  <thead>", `    <tr>${t.head.map((h, i) => `<th scope="col"${cls(i)}>${inner(h)}</th>`).join("")}</tr>`, "  </thead>",
      "  <tbody>", ...t.rows.map((r) => `    <tr>${r.map((c, i) => `<td${cls(i)}>${inner(c)}</td>`).join("")}</tr>`), "  </tbody>", "</table>",
    ].join("\n");
    return { text: style ? `<style>\n${STYLE}\n</style>\n${html}` : html, stats: size(t) };
  }, async (answer) => ({ ...answer, node: await show("Preview", { html: answer.text.slice(0, 200_000), title: "The table in a page" }) })),
};

// ── A table out of a web page ──────────────────────────────────
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "\u2013", mdash: "\u2014", hellip: "…", euro: "€", pound: "£", yen: "¥", copy: "©", reg: "®", trade: "™", deg: "°", times: "×", divide: "÷", plusmn: "±", minus: "−", middot: "·", bull: "•", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", thinsp: " ", ensp: " ", emsp: " ", zwnj: "", zwj: "", shy: "", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", aacute: "á", acirc: "â", ccedil: "ç", ntilde: "ñ", oacute: "ó", iacute: "í", uacute: "ú", aring: "å", oslash: "ø", aelig: "æ", rarr: "→", larr: "←", frac12: "½", frac14: "¼", sup2: "²", sup3: "³" };
export const plainText = (s) => s.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|\w{1,20});/gi, (all, e) => { if (e[0] !== "#") return NAMED[e] ?? all; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : ""; });
const words = (html) => plainText(html.replace(/<br\b[^>]*>/gi, "\n").replace(/<\/(p|div|li|h\d)\s*>/gi, "\n").replace(/<[^>]*>/g, "").replace(/[ \t\r\f]+/g, " ")).split("\n").map((l) => l.trim()).filter(Boolean).join("\n");

/** Every table of a page as rows of cells, with colspan and rowspan filled in. */
export function tablesIn(source) {
  const html = source.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, "");
  const tag = /<(\/?)(table|tr|td|th|caption)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  const done = [], open = [];
  let m;
  const closeCell = (at) => { const t = open[open.length - 1]; if (t?.cell) { t.cell.text = words(t.inner ? t.cell.text : html.slice(t.cell.from, at)); t.cell = null; } if (t) t.inner = false; };
  while ((m = tag.exec(html))) {
    const [, end, name, attrs] = m, what = name.toLowerCase(), t = open[open.length - 1];
    if (what === "table" && !end) open.push({ rows: [], cell: null, title: "" });
    else if (!t) continue;
    else if (what === "table") { closeCell(m.index); open.pop(); if (t.rows.some((r) => r.length)) done.push(t); const outer = open[open.length - 1]; if (outer?.cell) outer.cell.from = tag.lastIndex; }
    else if (what === "caption") { if (!end) t.titleFrom = tag.lastIndex; else if (t.titleFrom) t.title = words(html.slice(t.titleFrom, m.index)); }
    else if (what === "tr") { closeCell(m.index); if (!end) t.rows.push([]); }
    else if (end) closeCell(m.index);
    else {
      closeCell(m.index);
      if (!t.rows.length) t.rows.push([]);
      const span = (k) => Math.min(500, Math.max(1, Number(new RegExp(`\\b${k}\\s*=\\s*["']?(\\d+)`, "i").exec(attrs)?.[1] ?? 1)));
      t.cell = { from: tag.lastIndex, th: what === "th", col: span("colspan"), row: span("rowspan"), text: "" };
      t.rows[t.rows.length - 1].push(t.cell);
    }
  }
  while (open.length) { closeCell(html.length); const t = open.pop(); if (t.rows.some((r) => r.length)) done.push(t); }
  return done.map((t) => {
    const grid = t.rows.map(() => []);
    t.rows.forEach((row, y) => {
      let x = 0;
      for (const c of row) {
        while (grid[y][x] !== undefined) x++;
        for (let r = 0; r < c.row && y + r < grid.length; r++) for (let k = 0; k < c.col; k++) grid[y + r][x + k] = c.text;
        x += c.col;
      }
    });
    const n = Math.max(...grid.map((r) => r.length));
    return { title: t.title, rows: grid.filter((r) => r.length).map((r) => Array.from({ length: n }, (_, i) => r[i] ?? "")) };
  });
}
export const htmlTableToCsv = {
  kind: "text",
  input: { label: "The HTML with the table", mono: true, accept: ".html,.htm,.txt,text/*", placeholder: "Open the page, choose View source or Inspect, and paste the part with the <table>.", sample: '<table>\n  <caption>Highest mountains</caption>\n  <tr><th>Mountain</th><th>Height (m)</th><th>Country</th></tr>\n  <tr><td>Mount Everest</td><td>8,849</td><td>Nepal, China</td></tr>\n  <tr><td>K2</td><td>8,611</td><td rowspan="2">Pakistan</td></tr>\n  <tr><td>Nanga Parbat</td><td>8,126</td></tr>\n</table>' },
  fields: (html) => {
    const all = typeof html === "string" && html.length < 3e6 ? tablesIn(html) : [];
    return [{ id: "which", label: "Which table", type: "choice", options: [["", "The largest"], ...all.slice(0, 60).map((t, i) => [String(i), `${i + 1}: ${(t.title || t.rows[0].filter(Boolean).join(", ") || "no title").slice(0, 40)}`])], when: () => all.length > 1 }, SEP_FIELD];
  },
  run: slow("htmlTableToCsv", (text, { which, sep }) => {
    tooLong(text);
    const all = tablesIn(text);
    if (!all.length) problem(/<\w/.test(text) ? "There is no <table> in this HTML. The page may build its table from other parts, which can't be told apart safely." : "This is not HTML. Paste the source of the page, with the <table> in it.");
    const t = all[Number(which)] && which !== "" ? all[Number(which)] : all.reduce((a, b) => (b.rows.length * b.rows[0].length > a.rows.length * a.rows[0].length ? b : a));
    return { text: writeCsv(null, t.rows, { sep }), label: t.title || "CSV", file: "table.csv", mono: true, type: "text/csv", stats: [["Rows", count(t.rows.length)], ["Columns", count(t.rows[0].length)], ["Tables in the HTML", count(all.length)]] };
  }),
};

// ── Another separator ──────────────────────────────────────────
export const csvDelimiter = {
  kind: "text", input: tableIn,
  fields: [
    { id: "from", label: "It is now cut by", type: "choice", list: true, options: [["auto", "Find out"], ...SEPS] },
    { id: "sep", label: "Cut it by", type: "choice", list: true, options: [[";", "Semicolon"], [",", "Comma"], ["\t", "Tab"], ["|", "Line |"]] },
    { id: "always", label: "Quotes around every cell", type: "switch" },
    { id: "end", label: "Line ends for Windows", type: "switch" },
    { id: "comma", label: "Turn 1.5 into 1,5", type: "switch", hint: "For spreadsheets that expect a comma in numbers." },
  ],
  output: { label: "With the new separator", file: "table.csv", mono: true, type: "text/csv" },
  run: slow("csvDelimiter", (text, { from, sep, always, end, comma }) => {
    const t = readTable(text, { sep: from, head: false, keepEmpty: true });
    const rows = comma ? t.rows.map((r) => r.map((c) => (/^-?\d+\.\d+$/.test(c) ? c.replace(".", ",") : c))) : t.rows;
    return { text: writeCsv(null, rows, { sep, always, end: end ? "\r\n" : "\n" }), stats: [["Rows", count(rows.length)], ["Columns", count(rows[0].length)], ["Was cut by", sepName(t.sep)]] };
  }),
};
