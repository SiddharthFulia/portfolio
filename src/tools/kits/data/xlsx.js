// Excel workbooks (.xlsx): a ZIP with XML inside (ECMA-376). Reads the values of
// every sheet, writes tables with a header, numbers and dates.
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { problem } from "../../problem.js";
import { isCode, isDay } from "./table.js";

const plain = (s) => (s.includes("&") ? s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, x, d, n) => (n ? ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[n] ?? all : String.fromCodePoint(Math.min(0x10ffff, x ? parseInt(x, 16) : Number(d))))) : s);
const text = (s) => plain(s).replace(/_x([\dA-Fa-f]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const attr = (tag, name) => { const m = new RegExp(`(?:^|\\s)(?:[\\w.-]+:)?${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`).exec(tag); return m ? plain(m[1] ?? m[2]) : null; };
/** Every element with a name, whatever stands in front of it (x:row): [attributes, inside]. */
const each = (xml, name) => [...xml.matchAll(new RegExp(`<(?:[\\w.-]+:)?${name}(?=[\\s/>])([^>]*?)(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?${name}\\s*>)`, "g"))].map((m) => [m[1], m[2] ?? ""]);
const words = (xml) => each(xml.replace(/<(?:[\w.-]+:)?rPh[\s>][\s\S]*?<\/(?:[\w.-]+:)?rPh>/g, ""), "t").map(([, s]) => text(s.replace(/\r\n?/g, "\n"))).join("");

const DATES = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);
const BUILT_IN = { 18: "h:mm", 19: "h:mm:ss", 20: "h:mm", 21: "h:mm:ss", 22: "d/m/yy h:mm", 45: "mm:ss", 46: "[h]:mm:ss", 47: "mm:ss" };
/** What a number format shows: "date", "time", "both", "hours" (more than 24 of them) or null for a number. */
function kindOf(id, code) {
  if (!code && !DATES.has(id)) return null;
  const f = (code ?? BUILT_IN[id] ?? "d/m/yy").split(";")[0].replace(/"[^"]*"|\\.|_.|\*./g, "").toLowerCase();
  if (/\[h+\]|\[m+\]|\[s+\]/.test(f)) return "hours";
  const bare = f.replace(/\[[^\]]*\]/g, "").replace(/general/g, "");
  const day = /[yd]/.test(bare) || (/m/.test(bare) && !/[hs]/.test(bare)), time = /[hs]/.test(bare);
  return day && time ? "both" : day ? "date" : time ? "time" : null;
}
const pad = (n, l = 2) => String(n).padStart(l, "0");
/** A day number of Excel as 2024-05-27, 07:30:00 or both. Day 60 is 29 February 1900, which never was. */
export function dayOf(serial, kind, from1904) {
  const seconds = Math.round((serial % 1) * 86400), whole = Math.floor(serial) + (seconds === 86400 ? 1 : 0), s = seconds % 86400;
  const clock = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  if (kind === "hours") { const all = Math.round(serial * 86400); return `${pad(Math.floor(all / 3600))}:${pad(Math.floor(all / 60) % 60)}:${pad(all % 60)}`; }
  if (kind === "time") return whole > 0 && !from1904 && serial >= 1 ? `${dayOf(whole, "date", from1904)} ${clock}` : clock;
  if (whole === 60 && !from1904) return "1900-02-29";
  const base = from1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, whole < 60 ? 31 : 30), d = new Date(base + whole * 86400000);
  if (whole < 0 || Number.isNaN(d.getTime()) || d.getUTCFullYear() > 9999) return null;
  const date = d.toISOString().slice(0, 10);
  return kind === "both" ? `${date} ${clock}` : date;
}
const column = (ref) => { let n = 0; for (let i = 0; i < ref.length; i++) { const c = ref.charCodeAt(i) & 95; if (c < 65 || c > 90) break; n = n * 26 + c - 64; } return n - 1; };

/** Whether a file is a workbook by its first bytes: a ZIP, or the old format. A text can begin with P or \u041f as well. */
export const isBook = (b) => (b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4) || (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0);
/** [{ name, hidden, rows: [[text]] }] */
export function readXlsx(bytes, name = "This file") {
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) problem(`${name} is an old Excel file (.xls), or it is locked with a password. Open it in a spreadsheet and save it as .xlsx without a password.`);
  let files;
  try { files = unzipSync(bytes, { filter: (f) => /\.(xml|rels)$/i.test(f.name) && f.originalSize < 800e6 }); } catch { problem(`${name} is not an Excel workbook, or it is damaged.`); }
  const get = (path) => { const k = Object.keys(files).find((f) => f.toLowerCase() === path.replace(/^\//, "").toLowerCase()); return k ? strFromU8(files[k]) : null; };
  if (get("content.xml")) problem(`${name} is an OpenDocument file (.ods). Open it in a spreadsheet and save it as .xlsx.`);
  const main = each(get("_rels/.rels") ?? "", "Relationship").find(([a]) => /\/officeDocument$/.test(attr(a, "Type") ?? ""));
  const bookAt = (main && attr(main[0], "Target").replace(/^\//, "")) || "xl/workbook.xml", book = get(bookAt);
  if (!book) problem(/\.xlsb$/i.test(name) || files["xl/workbook.bin"] ? `${name} is a binary workbook (.xlsb). Save it as .xlsx first.` : `${name} is not an Excel workbook, or it is damaged.`);
  const dir = bookAt.includes("/") ? bookAt.slice(0, bookAt.lastIndexOf("/") + 1) : "";
  const links = new Map(each(get(`${dir}_rels/${bookAt.slice(dir.length)}.rels`) ?? "", "Relationship").map(([a]) => { const t = attr(a, "Target"); return [attr(a, "Id"), [t[0] === "/" ? t.slice(1) : new URL(t, `http://x/${dir}`).pathname.slice(1), attr(a, "Type")]]; }));
  const byType = (t) => [...links.values()].find(([, type]) => type?.endsWith(`/${t}`))?.[0];
  const shared = each(get(byType("sharedStrings") ?? `${dir}sharedStrings.xml`) ?? "", "si").map(([, s]) => words(s));
  const styles = get(byType("styles") ?? `${dir}styles.xml`) ?? "";
  const codes = new Map(each(styles, "numFmt").map(([a]) => [Number(attr(a, "numFmtId")), attr(a, "formatCode")]));
  const kinds = each(/<(?:[\w.-]+:)?cellXfs[\s>][\s\S]*?<\/(?:[\w.-]+:)?cellXfs>/.exec(styles)?.[0] ?? "", "xf").map(([a]) => { const id = Number(attr(a, "numFmtId") ?? 0); return kindOf(id, codes.get(id)); });
  const from1904 = /^(1|true)$/.test(attr(each(book, "workbookPr")[0]?.[0] ?? "", "date1904") ?? "");

  const cellTag = /<(?:[\w.-]+:)?(row|c)(?=[\s/>])([^>]*?)(\/?)>/g;
  return each(book, "sheet").map(([a]) => {
    const link = links.get(attr(a, "id")), xml = link && get(link[0]);
    if (!xml || !/worksheet$/.test(link[1] ?? "worksheet")) return null;
    const rows = [];
    let y = -1, x = -1, row = null, unsaved = 0, m;
    cellTag.lastIndex = Math.max(0, xml.search(/<(?:[\w.-]+:)?sheetData/));
    while ((m = cellTag.exec(xml))) {
      if (m[1] === "row") { const r = /\sr="(\d+)"/.exec(m[2]); y = r ? Number(r[1]) - 1 : y + 1; if (y > 1_048_575) break; x = -1; row = rows[y] = []; continue; }
      const ref = /\sr="([A-Za-z]+)\d*"/.exec(m[2]);
      x = ref ? column(ref[1]) : x + 1;
      if (m[3] || !row) continue;
      const from = cellTag.lastIndex, end = /<\/(?:[\w.-]+:)?c\s*>/g;
      end.lastIndex = from;
      const e = end.exec(xml);
      if (!e) break;
      const inside = xml.slice(from, e.index);
      cellTag.lastIndex = end.lastIndex;
      const type = /\st="(\w+)"/.exec(m[2])?.[1] ?? "n";
      if (type === "inlineStr") { row[x] = words(inside); continue; }
      const v = /<(?:[\w.-]+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:[\w.-]+:)?v>/.exec(inside)?.[1];
      if (type !== "str" && !v?.trim()) { if (/<(?:[\w.-]+:)?f[\s/>]/.test(inside)) unsaved++; continue; } // nothing is saved here, which is not a 0
      if (type === "s") row[x] = shared[Number(v)] ?? "";
      else if (type === "b") row[x] = v.trim() === "1" ? "TRUE" : "FALSE";
      else if (type === "n") { const kind = kinds[Number(/\ss="(\d+)"/.exec(m[2])?.[1] ?? 0)], n = Number(v); row[x] = (kind && Number.isFinite(n) && dayOf(n, kind, from1904)) || (Number.isFinite(n) ? String(Number(n.toPrecision(15))) : v); } else if (type === "d") row[x] = v.replace(/T00:00:00(\.0+)?Z?$/, "").replace("T", " ");
      else row[x] = text(v);
    }
    const wide = rows.reduce((n, r) => Math.max(n, r?.length ?? 0), 0);
    return { name: attr(a, "name") ?? "Sheet", hidden: /hidden/i.test(attr(a, "state") ?? ""), unsaved, rows: Array.from(rows, (r) => Array.from({ length: wide }, (_, i) => r?.[i] ?? "")) };
  }).filter(Boolean);
}

/** Some programs write a formula and leave its value to the next one that opens the file. */
export const unsavedNote = (sheets, name) => { const n = sheets.reduce((sum, s) => sum + s.unsaved, 0); return n ? `${n === 1 ? "1 formula" : `${n.toLocaleString("en-US")} formulas`} in ${name} ${n === 1 ? "has" : "have"} no saved value and ${n === 1 ? "is" : "are"} empty here. Open the file in a spreadsheet and save it once.` : ""; };

// ── Writing ────────────────────────────────────────────────────
const esc = (s) => s.replace(/_(?=x[\dA-Fa-f]{4}_)/g, "_x005F_").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000d\u000e-\u001f\ufffe\uffff]/g, (c) => `_x${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}_`).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "\ufffd");
const letters = (i) => { let s = ""; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PKG = "http://schemas.openxmlformats.org/package/2006";
export function sheetNames(list) {
  const seen = new Set();
  return list.map((n) => {
    const base = n.replace(/[[\]:*?/\\\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().replace(/^'+|'+$/g, "").slice(0, 31) || "Sheet";
    let name = /^history$/i.test(base) ? "History 1" : base;
    for (let k = 2; seen.has(name.toLowerCase()); k++) name = `${base.slice(0, 27)} ${k}`;
    seen.add(name.toLowerCase());
    return name;
  });
}
// 3E10 is more likely a code than a number, 1.5e-7 is one
const PLAIN_NUMBER = /^-?(\d+\.?\d*|\.\d+|\d+\.\d+e[-+]?\d+|\d+e[-+]\d+)$/i;
/** sheets: [{ name, rows: [[text]] }]. Numbers and dates become real ones with `typed`. */
export function writeXlsx(sheets, { typed = true, header = true } = {}) {
  const titles = sheetNames(sheets.map((s) => s.name));
  const cell = (c, x, y) => {
    if (c === "" || c == null) return "";
    const ref = `r="${letters(x)}${y + 1}"`, bold = header && y === 0;
    if (typed && !bold) {
      const s = c.trim();
      if (PLAIN_NUMBER.test(s) && !isCode(s) && s.length < 25) return `<c ${ref}><v>${Number(s)}</v></c>`;
      if (/^(true|false)$/i.test(s)) return `<c ${ref} t="b"><v>${/true/i.test(s) ? 1 : 0}</v></c>`;
      if (isDay(s) && s >= "1900-03-01") { const m = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d))?)?$/.exec(s); if (m) return `<c ${ref} s="${m[2] ? 3 : 2}"><v>${Date.parse(`${m[1]}T00:00:00Z`) / 86400000 + 25569 + (m[2] ? (+m[2] * 3600 + +m[3] * 60 + +(m[4] ?? 0)) / 86400 : 0)}</v></c>`; }
    }
    return `<c ${ref}${bold ? ' s="1"' : ""} t="inlineStr"><is><t xml:space="preserve">${esc(c.slice(0, 32767))}</t></is></c>`;
  };
  const files = {
    "[Content_Types].xml": `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels": `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${titles.map((t, i) => `<sheet name="${esc(t).replaceAll('"', "&quot;")}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>${header ? `<definedNames>${sheets.map((s, i) => (s.rows.length > 1 ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(titles[i]).replaceAll("'", "''")}'!$A$1:$${letters(s.rows[0].length - 1)}$${s.rows.length}</definedName>` : "")).join("")}</definedNames>`.replace("<definedNames></definedNames>", "") : ""}</workbook>`,
    "xl/_rels/workbook.xml.rels": `${HEAD}<Relationships xmlns="${PKG}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `${HEAD}<styleSheet xmlns="${NS}"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1EDE4"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  };
  sheets.forEach(({ rows }, i) => {
    const wide = rows.reduce((n, r) => Math.max(n, r.length), 1);
    if (rows.length > 1_048_576 || wide > 16_384) problem(`A sheet in Excel ends after 1,048,576 rows and 16,384 columns. ${titles[i]} has more.`);
    const width = Array.from({ length: wide }, (_, x) => { let n = 6; for (let y = 0; y < Math.min(rows.length, 400); y++) n = Math.max(n, Math.min(60, (rows[y][x] ?? "").split("\n")[0].length)); return n + 2.5; });
    const view = header && rows.length > 1 ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : "";
    files[`xl/worksheets/sheet${i + 1}.xml`] = [`${HEAD}<worksheet xmlns="${NS}">${view}<cols>${width.map((w, x) => `<col min="${x + 1}" max="${x + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>`, ...rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => cell(c, x, y)).join("")}</row>`), `</sheetData>${header && rows.length > 1 ? `<autoFilter ref="A1:${letters(wide - 1)}${rows.length}"/>` : ""}</worksheet>`].join("");
  });
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}
