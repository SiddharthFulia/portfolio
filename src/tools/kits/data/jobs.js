// What the pages with tables ask for, here or in the worker.
import { readText } from "./encoding.js";
import { checkJson, readTree } from "./json-text.js";
import { linesFor, readLog } from "./logs.js";
import { aside, slow, tooLong } from "./slow.js";
import { lookAt, names, readTable, writeCsv } from "./table.js";
import { readXlsx } from "./xlsx.js";

/** The table in a text, with what each column holds. */
export const openTable = { run: slow("openTable", (text) => { const t = readTable(text); return { ...t, kinds: t.head.map((_, i) => { const { type, comma } = lookAt(t.rows.map((r) => r[i])); return { type, comma: !!comma }; }) }; }) };

/** A file as text: CSV as it is, the first filled sheet of an Excel workbook as CSV. */
export const fileText = { run: { work: ({ name, bytes }) => {
  if (bytes[0] !== 0x50 && bytes[0] !== 0xd0) return readText(bytes, "auto", name).text;
  const sheet = readXlsx(bytes, name).find((s) => s.rows.length && !s.hidden);
  return sheet ? writeCsv(names(sheet.rows[0], sheet.rows[0].length), sheet.rows.slice(1)) : "";
} } };
export const textOfFile = async (file) => aside("fileText", [{ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }]);

/** A JSON as a tree, checked first. */
export const openJson = { run: slow("openJson", (text) => { tooLong(text); checkJson(text); return { tree: readTree(text) }; }) };

/** The lines of a log that fit a pattern of the visitor, stopped when it takes too long. */
export const filterLog = { run: slow("filterLog", (text, how) => linesFor(readLog(text), how), undefined, { always: true, limit: 8000 }) };
