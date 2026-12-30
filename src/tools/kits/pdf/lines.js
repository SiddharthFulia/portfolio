// The text of a PDF in an order that can be read. A PDF only knows letters at
// places; lines, paragraphs, headings and lists are found by looking at them.
import { readPdf } from "../../parts/pdf.js";
import { problem } from "../../problem.js";
import { wordsAt } from "./raster.js";

export const NO_TEXT = "There is no text in this PDF, its pages are probably pictures. The Vision page of this site can read text from pictures.";

/** The fonts of a page that are bold or slanted: name -> { bold, italic }. */
async function looksOf(pdf, i, names) {
  const page = await pdf.getPage(i + 1), out = {};
  await page.getOperatorList();
  for (const name of names) {
    // a font is there a moment after the page that uses it
    const f = await Promise.race([new Promise((ok) => page.commonObjs.get(name, ok)), new Promise((ok) => setTimeout(ok, 2000))]);
    out[name] = { bold: !!(f?.bold || f?.black || /bold|black|heavy|demi/i.test(f?.name)), italic: !!(f?.italic || /italic|oblique/i.test(f?.name)) };
  }
  return (name) => out[name] ?? {};
}

/** The lines of one page: { text, x, y, end, size, runs: [{ text, bold, italic }], cells: [{ text, x, end }] }. */
export async function linesOf(pdf, i, { fonts = false } = {}) {
  const items = await wordsAt(pdf, i), look = fonts ? await looksOf(pdf, i, new Set(items.filter((t) => t.str.trim()).map((t) => t.font))) : () => ({}), lines = [];
  let line = null;
  for (const t of items) {
    const jump = line && (Math.abs(t.y - line.y) > 0.45 * Math.max(t.size, line.size) || Math.abs(t.angle - line.angle) > 0.1 || (!t.rtl && t.x < line.end - 1.5 * line.size));
    if (t.str && (!line || line.done || jump)) { if (!t.str.trim()) { if (t.eol && line) line.done = true; continue; } line = { x: t.x, y: t.y, end: t.x, size: t.size, angle: t.angle, runs: [], cells: [] }; lines.push(line); }
    // a wide space is the gap between two columns
    if (t.str && !(t.str.trim() === "" && t.w > 1.6 * t.size)) {
      const gap = t.x - line.end, { bold = false, italic = false } = look(t.font), last = line.runs.at(-1), space = gap > 0.18 * t.size && last && !/\s$/.test(last.text) && !/^\s/.test(t.str) ? " " : "";
      if (!line.cells.length || gap > 1.6 * line.size) line.cells.push({ text: t.str, x: t.x, end: t.x + t.w }); else { const c = line.cells.at(-1); c.text += space + t.str; if (t.str.trim()) c.end = Math.max(c.end, t.x + t.w); }
      if (last && last.bold === bold && last.italic === italic) last.text += space + t.str; else line.runs.push({ text: space + t.str, bold, italic });
      line.end = Math.max(line.end, t.x + t.w);
      if (t.str.trim()) line.size = Math.max(line.size, t.size);
    }
    if (t.eol && line) line.done = true;
  }
  for (const l of lines) { l.text = l.runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim(); l.cells = l.cells.map((c) => ({ ...c, text: c.text.replace(/\s+/g, " ").trim() })).filter((c) => c.text); }
  return lines.filter((l) => l.text);
}

/** All pages of a file as lines; `list` are the pages from 0. */
export async function readLines(file, { list, fonts, progress, signal } = {}) {
  const pdf = await readPdf(file, undefined, { fontExtraProperties: !!fonts }), out = [];
  try {
    const pages = (list ?? ((n) => [...Array(n).keys()]))(pdf.numPages);
    for (const [k, i] of pages.entries()) {
      if (signal?.aborted) return null;
      const { height: H, width: W } = (await pdf.getPage(i + 1)).getViewport({ scale: 1 });
      out.push({ no: i + 1, W, H, lines: await linesOf(pdf, i, { fonts }) });
      progress?.((k + 1) / pages.length);
    }
  } finally { pdf.destroy(); }
  return out;
}
export const needText = (pages) => (pages.some((p) => p.lines.length) ? pages : problem(NO_TEXT));

/** Without the lines at the top and the bottom that come again on most pages, and page numbers. */
export function withoutEdges(pages) {
  const key = (l) => l.text.replace(/\d+/g, "#").replace(/\b[ivxl]+\b/gi, "#"), edge = (p, l) => l.y > p.H * 0.915 || l.y < p.H * 0.085, seen = new Map();
  for (const p of pages) for (const k of new Set(p.lines.filter((l) => edge(p, l)).map(key))) seen.set(k, (seen.get(k) ?? 0) + 1);
  const again = (l) => { const n = seen.get(key(l)) ?? 0; return pages.length >= 3 ? n >= Math.max(3, pages.length * 0.4) : /^\W*(page|seite)?\W*\d+(\W+(of|von)?\W*\d+)?\W*$/i.test(l.text); };
  return pages.map((p) => ({ ...p, lines: p.lines.filter((l) => !(edge(p, l) && again(l))) }));
}

const BULLET = /^[•●▪■◦○‣∙·*\u2013\u2014-]\s+/, NUMBERED = /^(\(?\d{1,3}[.)]|\(?[a-z][.)])\s+/;
/** Tables of a page: lines under each other whose parts stand in the same columns. Map from the first line to { rows, right, lines }. */
export function tablesOf(lines) {
  const found = new Map(), flat = (l) => Math.abs(l.angle) < 0.1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].cells.length < 2 || !flat(lines[i])) continue;
    let columns = [], rows = [], used = 0;
    for (let k = i; k < lines.length; k++) {
      const l = lines[k], last = lines[k - 1], gap = k > i ? last.y - l.y : 0;
      if (!flat(l) || (k > i && (gap <= 0 || gap > 3.4 * Math.max(l.size, last.size)))) break;
      // one part alone goes on with the cell above it
      if (l.cells.length < 2) {
        const c = l.cells[0], at = columns.findIndex((o) => c && c.x > o.x - l.size && c.end < o.end + 2 * l.size), next = columns[at + 1];
        if (at < 0 || !rows.at(-1)[at] || gap > 1.6 * l.size || (next && c.end > next.x) || (at === 0 && columns[0].end < c.end)) break;
        rows.at(-1)[at] += ` ${c.text}`; used += 1; continue;
      }
      // the columns with this line in them: what overlaps is one column
      const all = [...columns, ...l.cells.map((c) => ({ x: c.x, end: c.end }))].sort((a, b) => a.x - b.x), joined = [];
      for (const c of all) { const o = joined.at(-1); if (o && c.x < o.end + 0.3 * l.size) o.end = Math.max(o.end, c.end); else joined.push({ ...c }); }
      const spot = (cs, c) => cs.findIndex((o) => c.x < o.end && c.end > o.x), taken = l.cells.map((c) => spot(joined, c));
      if (new Set(taken).size < taken.length || (columns.length && new Set(columns.map((c) => spot(joined, c))).size < columns.length)) break;
      const move = columns.map((c) => spot(joined, c));
      rows = rows.map((r) => { const n = Array(joined.length).fill(""); r.forEach((t, m) => { n[move[m]] = t; }); return n; });
      const row = Array(joined.length).fill(""); l.cells.forEach((c, m) => { row[taken[m]] = c.text; });
      rows.push(row); columns = joined; used += 1;
    }
    const cells = rows.flat().filter(Boolean), long = cells.reduce((n, t) => n + t.length, 0) / Math.max(1, cells.length);
    // a list with its numbers, and text in two columns, are no tables
    if (rows.length < 2 || long > 48 || rows.every((r) => BULLET.test(`${r[0]} `) || NUMBERED.test(`${r[0]} `)) || cells.length < rows.length * columns.length * 0.55) continue;
    const number = /^[-+\u2212(]?\s*[\p{Sc}]?\s*\d[\d.,\s]*\s*[%\p{Sc})]?$/u;
    found.set(lines[i], { rows, lines: used, right: columns.map((_, c) => { const body = rows.slice(1).map((r) => r[c]).filter(Boolean); return body.length > 0 && body.filter((t) => number.test(t)).length > body.length * 0.6; }) });
    i += used - 1;
  }
  return found;
}

/** Paragraphs, headings, list items and tables: { kind: "h" | "p" | "li" | "ol" | "table", level, runs, page, mark, rows, right }. */
export function blocksOf(pages) {
  const weight = new Map();
  for (const p of pages) for (const l of p.lines) { const s = Math.round(l.size * 2) / 2; weight.set(s, (weight.get(s) ?? 0) + l.text.length); }
  const body = [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 11, large = [...weight.keys()].filter((s) => s > body * 1.12).sort((a, b) => b - a), out = [];
  for (const p of pages) {
    const right = Math.max(0, ...p.lines.map((l) => l.end));
    const tables = tablesOf(p.lines);
    let last = null, skip = 0;
    for (const l of p.lines) {
      if (skip) { skip -= 1; continue; }
      const table = tables.get(l);
      if (table) { out.push({ kind: "table", level: 0, runs: [], rows: table.rows, right: table.right, page: p.no, x: l.x }); skip = table.lines - 1; last = null; continue; }
      const size = Math.round(l.size * 2) / 2, bold = l.runs.every((r) => r.bold || !r.text.trim()), short = l.text.length < 120;
      const rank = short && size > body * 1.12 ? Math.min(3, large.indexOf(size) + 1) : short && bold && !/[.,;:]$/.test(l.text) && size >= body * 0.95 ? Math.min(4, Math.min(3, large.length) + 1) : 0;
      const mark = rank ? null : BULLET.exec(l.text)?.[0] ?? NUMBERED.exec(l.text)?.[0];
      const kind = rank ? "h" : mark ? (BULLET.test(l.text) ? "li" : "ol") : "p", gap = last ? last.y - l.y : 0, old = out.at(-1);
      const close = last && gap > 0 && gap < 1.75 * Math.max(l.size, last.size) && Math.abs(size - last.size) <= 0.6;
      // the line before went to the edge, so this one goes on with its sentence
      const full = last && last.end + (l.runs[0]?.text.trim().split(" ")[0].length ?? 0) * 0.5 * l.size > Math.min(right, Math.max(last.end, l.end)) - 0.5 * l.size;
      if (close && old && ((kind === "p" && ["p", "li", "ol"].includes(old.kind) && full && !(old.kind === "p" && l.x > old.x + l.size && l.x < old.x + 5 * l.size)) || (kind === "h" && old.kind === "h" && old.level === rank && full))) join(old.runs, l.runs);
      else out.push({ kind, level: rank, runs: mark ? cut(l.runs, mark.length) : l.runs.map((r) => ({ ...r })), mark: mark?.trim(), page: p.no, x: l.x });
      last = { y: l.y, end: l.end, size };
    }
  }
  for (const b of out) { if (b.rows) { b.text = b.rows.map((r) => r.join("  ").trim()).join("\n"); continue; } b.runs = b.runs.map((r) => ({ ...r, text: r.text.replace(/\s+/g, " ") })).filter((r) => r.text); if (b.runs.length) { b.runs[0].text = b.runs[0].text.trimStart(); b.runs.at(-1).text = b.runs.at(-1).text.trimEnd(); } b.text = b.runs.map((r) => r.text).join(""); }
  return out.filter((b) => b.text);
}
function join(a, b) {
  const last = a.at(-1), [first, ...more] = b.map((r) => ({ ...r }));
  const split = /\p{L}-\s*$/u.test(last.text) && /^\s*\p{Ll}/u.test(first.text);
  if (split) last.text = last.text.replace(/-\s*$/, "");
  first.text = (split ? "" : " ") + first.text.trimStart();
  if (last.bold === first.bold && last.italic === first.italic) last.text += first.text; else a.push(first);
  a.push(...more);
}
function cut(runs, n) {
  const out = runs.map((r) => ({ ...r })); out[0].text = out[0].text.trimStart();
  while (n > 0 && out.length) { const k = Math.min(n, out[0].text.length); out[0].text = out[0].text.slice(k); n -= k; if (!out[0].text) out.shift(); }
  return out;
}

/** The page with spaces, so that columns stay under each other. */
export function likeOnPage({ lines, W }) {
  const straight = lines.filter((l) => Math.abs(l.angle) < 0.1);
  if (!straight.length) return lines.map((l) => l.text).join("\n");
  const wide = straight.map((l) => (l.end - l.x) / Math.max(1, l.text.length)).sort((a, b) => a - b), step = Math.max(W / 220, wide[Math.floor(wide.length / 2)] || 5), left = Math.min(...straight.map((l) => l.x)), rows = [];
  for (const l of [...straight].sort((a, b) => b.y - a.y)) { const row = rows.at(-1); if (row && Math.abs(row.y - l.y) < 0.5 * l.size) row.cells.push(...l.cells); else rows.push({ y: l.y, size: l.size, cells: [...l.cells] }); }
  let y = null;
  return rows.map((r) => {
    let s = "";
    for (const c of r.cells.sort((a, b) => a.x - b.x)) s = (s ? s.padEnd(Math.max(s.length + 2, Math.round((c.x - left) / step))) : " ".repeat(Math.max(0, Math.round((c.x - left) / step)))) + c.text;
    const empty = y !== null ? Math.min(2, Math.max(0, Math.round((y - r.y) / (1.35 * r.size)) - 1)) : 0;
    y = r.y;
    return "\n".repeat(empty) + s;
  }).join("\n");
}

/** A table in letters of one width: every column as wide as its longest cell. */
export function tableText({ rows, right }) {
  const wide = rows[0].map((_, c) => Math.max(...rows.map((r) => r[c].length)));
  return rows.map((r) => r.map((t, c) => (right[c] ? t.padStart(wide[c]) : t.padEnd(wide[c]))).join("  ").trimEnd()).join("\n");
}
