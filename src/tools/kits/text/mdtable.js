// Tables in and out of Markdown; also read from CSV and from a spreadsheet.
import { widthOf } from "./lines.js";

const splitRow = (l) => l.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|").replace(/<br\s*\/?>/gi, " "));
const RULE = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

/** Cells of a text with quotes, as CSV and spreadsheets write them. */
function separated(text, sign) {
  const rows = [[]]; let cell = "", quoted = false, i = 0;
  const end = () => { rows.at(-1).push(cell.replace(/\s*\n\s*/g, " ").trim()); cell = ""; };
  for (; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i += 1; } else quoted = false; } else cell += c; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === sign) end();
    else if (c === "\n") { end(); rows.push([]); }
    else cell += c;
  }
  end();
  return rows;
}
export function tableFrom(text) {
  const t = text.replace(/\r\n?/g, "\n").replace(/^\n+|\s+$/g, ""), l = t.split("\n"), rule = l.findIndex((x, i) => i < 3 && x.includes("-") && (x.includes("|") || !l[0].includes("|")) && RULE.test(x));
  let cells, align = [];
  if (rule > 0 && l[rule - 1].includes("|")) {
    cells = l.filter((x, i) => i !== rule && x.trim()).map(splitRow);
    align = splitRow(l[rule]).map((x) => (/^:-+:$/.test(x) ? "center" : /-:$/.test(x) ? "right" : ""));
  } else {
    const count = (s) => (l[0].split(s).length - 1), sign = ["\t", ";", ",", "|"].map((s) => [count(s), s]).reduce((a, b) => (b[0] > a[0] ? b : a));
    cells = sign[1] === "|" && sign[0] ? l.map(splitRow) : separated(t, sign[0] ? sign[1] : "\t");
    cells = cells.filter((r) => r.some(Boolean));
  }
  const w = cells.reduce((m, r) => Math.max(m, r.length), 0);
  return { cells: cells.map((r) => Array.from({ length: w }, (_, i) => r[i] ?? "")), align: Array.from({ length: w }, (_, i) => align[i] ?? "") };
}

/** Columns of equal width, so that it can be read before it is a table. */
export function tableOut(cells, align) {
  const safe = cells.map((r) => r.map((c) => c.trim().replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|")));
  const wide = align.map((_, i) => Math.min(60, Math.max(3, ...safe.map((r) => widthOf(r[i])))));
  const pad = (c, i) => { const n = Math.max(0, wide[i] - widthOf(c)); if (align[i] === "right") return " ".repeat(n) + c; if (align[i] === "center") return " ".repeat(Math.floor(n / 2)) + c + " ".repeat(Math.ceil(n / 2)); return c + " ".repeat(n); };
  const row = (r) => `| ${r.map(pad).join(" | ")} |`;
  return [row(safe[0]), `| ${align.map((a, i) => (a === "center" ? `:${"-".repeat(wide[i] - 2)}:` : a === "right" ? `${"-".repeat(wide[i] - 1)}:` : "-".repeat(wide[i]))).join(" | ")} |`, ...safe.slice(1).map(row)].join("\n");
}
