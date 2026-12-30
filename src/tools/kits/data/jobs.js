// What the pages with tables ask for, here or in the worker.
import { problem } from "../../problem.js";
import { readText } from "./encoding.js";
import { checkJson, readTree } from "./json-text.js";
import { linesFor, readLog } from "./logs.js";
import { aside, slow, tooLong } from "./slow.js";
import { lookAt, names, readTable, writeCsv } from "./table.js";
import { isBook, readXlsx, unsavedNote } from "./xlsx.js";

/** The table in a text, with what each column holds. */
export const openTable = { run: slow("openTable", (text) => { const t = readTable(text); return { ...t, kinds: t.head.map((_, i) => { const { type, comma } = lookAt(t.rows.map((r) => r[i])); return { type, comma: !!comma }; }) }; }) };

/** A file as { text }: CSV as it is, one sheet of an Excel workbook as CSV, with { sheet, sheets } to say which and a { note }. */
export const fileText = { run: { work: ({ name, bytes, sheet }) => {
  if (!isBook(bytes)) return { text: readText(bytes, "auto", name).text };
  const all = readXlsx(bytes, name).filter((s) => s.rows.length), seen = all.filter((s) => !s.hidden), list = seen.length ? seen : all;
  if (!list.length) problem(`${name} has no filled cells.`);
  const it = list.find((s) => s.name === sheet) ?? list[0];
  return { text: writeCsv(names(it.rows[0], it.rows[0].length), it.rows.slice(1)), sheet: it.name, sheets: list.map((s) => s.name), note: unsavedNote([it], name) };
} } };
export const textOfFile = async (file, sheet) => aside("fileText", [{ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()), sheet }]);

/** A JSON as a tree, checked first. */
export const openJson = { run: slow("openJson", (text) => { tooLong(text); checkJson(text); return { tree: readTree(text) }; }) };

/** The lines of a log that fit a pattern of the visitor, stopped when it takes too long. */
export const filterLog = { run: slow("filterLog", (text, how) => linesFor(readLog(text), how), undefined, { always: true, limit: 8000 }) };
