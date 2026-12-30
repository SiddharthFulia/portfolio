// Tables as text: CSV with any separator, or a JSON list, into
// { head: [names], rows: [[cells as text]], sep }. Every cell stays the text it was.
import { problem } from "../../problem.js";
import { checkJson, readTree, writeTree } from "./json-text.js";
import { tooLong } from "./slow.js";

export const SEPS = [[",", "Comma"], [";", "Semicolon"], ["\t", "Tab"], ["|", "Line |"]];
export const sepName = (s) => ({ ",": "comma", ";": "semicolon", "\t": "tab", "|": "line |" })[s] ?? s;

/** Rows of cells. A cell in quotes may hold separators, quotes ("") and line breaks. */
export function parseCsv(text, sep = ",") {
  const rows = [];
  let row = [], i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const n = text.length, S = sep.charCodeAt(0);
  // where the next separator and the next line breaks are, each looked up only once
  let nextSep = -2, nextN = -2, nextR = -2;
  const near = (a, b) => (a < 0 ? b : b < 0 ? a : Math.min(a, b));
  while (i <= n) {
    let cell;
    if (text.charCodeAt(i) === 34) {
      let from = i + 1, s = "", end = -1;
      for (let k = from; ;) {
        k = text.indexOf('"', k);
        if (k < 0) break;
        if (text.charCodeAt(k + 1) === 34) { s += text.slice(from, k + 1); from = k = k + 2; continue; }
        s += text.slice(from, k); end = k + 1; break;
      }
      if (end >= 0) {
        // something behind the closing quote still belongs to the cell
        let k = end;
        while (k < n) { const c = text.charCodeAt(k); if (c === S || c === 10 || c === 13) break; k++; }
        cell = s + text.slice(end, k); i = k;
      }
    }
    if (cell === undefined) {
      if (nextSep !== -1 && nextSep < i) nextSep = text.indexOf(sep, i);
      if (nextN !== -1 && nextN < i) nextN = text.indexOf("\n", i);
      if (nextR !== -1 && nextR < i) nextR = text.indexOf("\r", i);
      const stop = near(nextSep, near(nextN, nextR)), end = stop < 0 ? n : stop;
      cell = text.slice(i, end); i = end;
    }
    row.push(cell);
    if (i >= n) break;
    if (text.charCodeAt(i) === S) { i++; if (i === n) row.push(""); if (i >= n) break; continue; }
    if (text.charCodeAt(i) === 13 && text.charCodeAt(i + 1) === 10) i++;
    i++;
    rows.push(row); row = [];
    if (i >= n) break;
  }
  if (row.length) rows.push(row);
  return rows;
}

/** The separator that cuts the first lines into the same number of cells. */
export function guessSep(text) {
  const part = text.slice(0, 60_000);
  const cut = text.length > part.length ? part.slice(0, part.lastIndexOf("\n") + 1) || part : part;
  let best = [",", 0];
  for (const [sep] of SEPS) {
    if (!cut.includes(sep)) continue;
    const rows = parseCsv(cut, sep).slice(0, 60).filter((r) => r.length > 1 || r[0].trim());
    const wide = rows.map((r) => r.length), most = [...wide].sort((a, b) => a - b)[wide.length >> 1];
    if (most < 2) { if (best[1] === 0) best = [sep, 0.01]; continue; }
    // a cell with half a pair of quotes was cut in the wrong place
    const torn = rows.some((r) => r.some((c) => (c.split('"').length - 1) % 2));
    const score = (wide.filter((w) => w === most).length / wide.length) * (1 + Math.min(most, 12) / 24) * (torn ? 0.4 : 1);
    if (score > best[1]) best = [sep, score];
  }
  return best[0];
}

const plainName = (cell) => cell.replace(/\s+/g, " ").trim();
/** Names for all columns: none empty, none twice. */
export function names(cells, wide) {
  const seen = new Map();
  return Array.from({ length: Math.max(wide, cells.length) }, (_, i) => {
    const name = plainName(cells[i] ?? "") || `Column ${i + 1}`;
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    return n > 1 ? `${name} (${n})` : name;
  });
}

const cellOf = (v) => (typeof v === "string" ? (v[0] === '"' ? JSON.parse(v) : v === "null" ? "" : v) : writeTree(v, ""));
/** A list in JSON as a table: one row for each entry, address.city for what is nested. */
export function tableOfTree(root, lists = "join") {
  let list = root.a, inside = null;
  if (root.o) {
    // { "users": [ … ] }: the list is what people mean
    const inner = root.o.filter(([, v]) => v.a?.some((e) => e.o));
    if (inner.length === 1) { list = inner[0][1].a; inside = JSON.parse(inner[0][0]); } else list = [root];
  }
  if (!list) problem("A table needs a list, for example [{\"name\": \"Ada\"}, {\"name\": \"Alan\"}].");
  if (!list.length) problem("The list is empty, so there is no table to make.");
  if (list.every((e) => e.a)) {
    const rows = list.map((e) => e.a.map(cellOf));
    return { head: names(rows[0], Math.max(...rows.map((r) => r.length))), rows: rows.slice(1), sep: ",", inside };
  }
  const at = new Map(), rows = [];
  for (const entry of list) {
    const row = [];
    const put = (path, v) => { let i = at.get(path); if (i === undefined) at.set(path, (i = at.size)); row[i] = v; };
    const walk = (path, v) => {
      if (v.o?.length) for (const [k, x] of v.o) walk(path ? `${path}.${JSON.parse(k)}` : JSON.parse(k), x);
      else if (v.a?.length && lists === "join" && v.a.every((x) => typeof x === "string")) put(path || "value", v.a.map(cellOf).join(", "));
      else put(path || "value", v.o || v.a ? ((v.o ?? v.a).length ? writeTree(v, "") : "") : cellOf(v));
    };
    walk("", entry);
    rows.push(row);
  }
  const head = [...at.keys()];
  return { head, rows: rows.map((r) => Array.from(head, (_, i) => r[i] ?? "")), sep: ",", inside };
}

/** The table in a text, whatever it is written in. */
export function readTable(text, { sep = "auto", head = true, keepEmpty = false, lists } = {}) {
  tooLong(text);
  if (/^\s*[[{]/.test(text.slice(0, 200)) && /[\]}]\s*$/.test(text.slice(-200))) {
    let tree = null;
    try { checkJson(text); tree = readTree(text); } catch (e) {
      // one object on every line is fine as well
      const lines = text.split("\n").filter((l) => l.trim());
      if (/^\s*\{/.test(text) && lines.length > 1) { try { lines.forEach(checkJson); tree = { a: lines.map(readTree) }; } catch { /* a mistake in the JSON, say it */ } }
      if (!tree && /^\s*(\{|\[\s*[{["])/.test(text)) throw e;
    }
    if (tree) return { ...tableOfTree(tree, lists), json: true };
  }
  let from = 0;
  const said = /^\ufeff?sep=(.)\r?\n/i.exec(text); // the hint Excel writes
  if (said) from = said[0].length;
  const body = from ? text.slice(from) : text;
  const s = sep !== "auto" ? sep : said ? said[1] : guessSep(body);
  let all = parseCsv(body, s), at = null;
  if (!keepEmpty) { const kept = [], where = []; all.forEach((r, i) => { if (r.length > 1 || r[0].trim()) { kept.push(r); where.push(i + 1); } }); if (kept.length < all.length) { all = kept; at = where.slice(head ? 1 : 0); } }
  if (!all.length) problem("There is no table in this text yet.");
  let wide = 0;
  for (const r of all) if (r.length > wide) wide = r.length;
  const first = head ? all[0] : [];
  const rows = head ? all.slice(1) : all;
  for (const r of rows) while (r.length < wide) r.push("");
  return { head: names(first, wide), rows, sep: s, at };
}
/** How many rows somebody typed: 1000, 1,000 and 1.000 are the same. */
export const rowsOf = (v) => { const s = String(v).trim(); return /^\d{1,3}([\s,.']\d{3})+$/.test(s) ? Number(s.replace(/\D/g, "")) : /^\d+$/.test(s) ? Number(s) : NaN; };
/** The number a spreadsheet shows in front of a row: the names are row 1, and empty rows count as well. */
export const rowNumber = (t, k) => (t.at ? t.at[k] : k + (t.json ? 1 : 2));

/** A cell, in quotes only where it needs them. */
export function csvCell(v, sep = ",", always = false) {
  const s = v == null ? "" : String(v);
  return always || s.includes(sep) || s.includes('"') || s.includes("\n") || s.includes("\r") || (s !== s.trim()) ? `"${s.replaceAll('"', '""')}"` : s;
}
export const writeCsv = (head, rows, { sep = ",", always = false, end = "\n" } = {}) => (head ? [head, ...rows] : rows).map((r) => { const l = r.map((c) => csvCell(c, sep, always)).join(sep); return l === "" ? '""' : l; }).join(end);

// ── What is in a column ────────────────────────────────────────
const NUMBER = /^[-+]?(?:\d{1,3}(?:[ \u00a0\u202f',.]\d{3})+|\d+)?(?:[.,]\d+)?(?:e[-+]?\d+)?$/i;
const CASH = /^([-+]?)\s*(?:[$€£₹¥]|USD|EUR|GBP|INR|CHF|Rs\.?)?\s*([-+]?[\d][\d ,.'\u00a0\u202f]*|[-+]?[.,]\d+)(e[-+]?\d+)?\s*(?:%|[$€£₹¥]|USD|EUR|GBP|INR|CHF)?$/i;
/** Whether the numbers of a column write 1,5 (true) or 1.5. */
export function commaIsPoint(cells) {
  for (const c of cells) {
    const comma = c.lastIndexOf(","), dot = c.lastIndexOf(".");
    if (comma < 0 && dot < 0) continue;
    if (comma >= 0 && dot >= 0) return comma > dot;
    if (comma >= 0 && !/^[^\d]*\d{1,3}(,\d{3})+[^\d,.]*$/.test(c)) return true;
    if (dot >= 0 && (c.match(/\./g).length > 1)) return true;
    if (dot >= 0) return false;
  }
  return false;
}
// 1,234,567 and 12,34,567; 1.234.567; 1 234 567 and 1'234'567
const GROUPS = { ",": /^\d{1,3}(,\d{3})+$|^\d{1,2}(,\d{2})+,\d{3}$/, ".": /^\d{1,3}(\.\d{3})+$/, " ": /^\d{1,3}([ '\u00a0\u202f]\d{3})+$/ };
/** The number in a cell, or NaN. Money signs, spaces and % are left out; a date or 1.2.3 is no number. */
export function numberOf(cell, comma = false) {
  const m = CASH.exec(cell.trim());
  if (!m || (m[1] && /^[-+]/.test(m[2]))) return NaN;
  const sign = m[1] || (/^[-+]/.exec(m[2])?.[0] ?? ""), body = m[2].replace(/^[-+]/, "").trim(), at = body.lastIndexOf(comma ? "," : ".");
  let whole = at < 0 ? body : body.slice(0, at);
  const part = at < 0 ? "" : body.slice(at + 1), group = comma ? "." : ",";
  if (part && !/^\d+$/.test(part)) return NaN;
  if (whole.includes(group) ? !GROUPS[group].test(whole) : /\D/.test(whole) && !GROUPS[" "].test(whole)) return NaN;
  whole = whole.replace(/\D/g, "");
  return whole || part ? Number(`${sign}${whole || 0}.${part || 0}${m[3] ?? ""}`) : NaN;
}
/** A code and not an amount: 00123, or more digits than a number can hold. */
export const isCode = (cell) => /^[-+]?0\d/.test(cell) || /\d{16,}/.test(cell.replace(/[.,]/g, "")) || /^\+\d{7,}$/.test(cell);
const DAY = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[-+]\d{2}:?\d{2})?)?$/;
export const isDay = (c) => { const m = DAY.exec(c); return !!m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate(); };

/** What a column holds: number, date, yes or no, text or nothing; with its numbers. */
export function lookAt(cells) {
  const full = cells.filter((c) => c.trim() !== "").map((c) => c.trim());
  if (!full.length) return { type: "empty", numbers: [] };
  if (full.every(isDay)) return { type: "date", numbers: [] };
  if (full.every((c) => /^(true|false|yes|no)$/i.test(c))) return { type: "yes or no", numbers: [] };
  const comma = commaIsPoint(full);
  if (!full.some(isCode)) {
    const numbers = [];
    for (const c of full) { const n = numberOf(c, comma); if (Number.isNaN(n)) return { type: "text", numbers: [], comma }; numbers.push(n); }
    return { type: "number", numbers, comma, whole: numbers.every(Number.isInteger) };
  }
  return { type: "text", numbers: [], comma };
}
export const isPlainNumber = (c) => NUMBER.test(c) && !isCode(c);

/** The index of a named column. `given` is what the visitor picked. */
export function columnAt(head, given, fallback = 0) {
  if (given === "" || given == null) return fallback;
  const i = head.indexOf(given);
  return i >= 0 ? i : fallback;
}
/** Names of the columns for a list to choose from, read from the beginning of the text only. */
export function columnsIn(text) {
  if (typeof text !== "string" || !text.trim()) return [];
  try {
    if (/^\s*[[{]/.test(text)) return text.length > 300_000 ? [] : readTable(text).head;
    const part = text.slice(0, 40_000);
    return readTable(part.length < text.length ? part.slice(0, part.lastIndexOf("\n") + 1) || part : part).head;
  } catch { return []; }
}
/** A field to pick one of the columns. */
export const columnField = (id, label, text, auto = "The first one", more = {}) => ({ id, label, type: "choice", list: true, options: [["", auto], ...columnsIn(text).slice(0, 300).map((h) => [h, h])], ...more });
