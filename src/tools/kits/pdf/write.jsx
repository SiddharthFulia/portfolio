// Text, Markdown and tables as a PDF.
import { savePdf } from "../../parts/pdf";
import { problem } from "../../problem";
import Maker from "./Maker";
import { count } from "./marks";
import { paperChoice } from "./papers";
import { markdownBlocks, typeset } from "./typeset";

const WAY = { id: "way", label: "Direction", type: "choice", options: [["tall", "Upright"], ["wide", "On its side"]] };
const FONT = { id: "font", label: "Letters", type: "choice", options: [["sans", "Plain"], ["serif", "With serifs"], ["mono", "Typewriter"]] };
const SIZE = { id: "size", label: "Size of the letters", type: "slider", min: 6, max: 24, step: 0.5, default: 11, unit: " pt" };
const LEAD = { id: "lead", label: "Space between lines", type: "slider", min: 1.1, max: 2.2, step: 0.05, default: 1.45 };
const MARGIN = { id: "margin", label: "Margin", type: "slider", min: 5, max: 50, default: 22, unit: " mm" };
const NUMBERS = { id: "numbers", label: "Page numbers", type: "switch", default: true };
const looks = (v) => ({ paper: v.paper, wide: v.way === "wide", font: v.font, size: v.size, lead: v.lead, margin: v.margin, numbers: v.numbers, color: v.color });
const fileOf = (s) => s.trim().split("\n")[0].replace(/[#*_`\\/:?"<>|]+/g, "").trim().slice(0, 60) || "text";
const done = async (doc, name) => ({ blob: await savePdf(doc), name: `${name}.pdf`, note: count(doc.getPageCount()) });
const TOO_LONG = (s) => s.length > 2e6 && problem("That text is too long for one PDF here. Two million letters are the most.");

export const textToPdf = {
  kind: "page", Page: Maker, start: { input: "" },
  text: { label: "Your text", placeholder: "Type or paste here, or drop a text file.", spell: true, sample: "Notes from the garden\n\nThe beans came up on Tuesday, two days before the peas. It rained in the night, not much, but enough to make the soil dark.\n\nTo do this week: tie up the tomatoes, sow the second row of carrots, and find out what is eating the lettuce.\n\nA good year so far." },
  fields: [FONT, SIZE, LEAD, MARGIN, paperChoice(), WAY, { id: "head", label: "The first line is a heading", type: "switch" }, NUMBERS, { id: "color", label: "Colour", type: "color", default: "#1a1a1a" }],
  async make(input, v) {
    TOO_LONG(input);
    const text = input.replace(/\r\n?/g, "\n").replace(/\s+$/, ""), lines = text.split("\n"), first = v.head ? lines.findIndex((l) => l.trim()) : -1, blocks = [];
    if (first >= 0) blocks.push({ kind: "h", level: 1, runs: [{ text: lines[first].trim() }] });
    // lines stay as they were written, an empty line starts a paragraph, a form feed a page
    lines.slice(first + 1).join("\n").split("\f").forEach((page, i) => { if (i) blocks.push({ kind: "break" }); page.split(/\n[ \t]*\n+/).filter((p) => p.trim()).forEach((p) => blocks.push({ kind: "p", runs: [{ text: p.replace(/^\n+|\n+$/g, "") }] })); });
    return done(await typeset(blocks, { ...looks(v), title: v.head ? lines[first]?.trim() : "", marks: false, asis: true }), fileOf(text));
  },
};

export const markdownToPdf = {
  kind: "page", Page: Maker, start: { input: "" },
  text: { label: "Your Markdown", mono: true, accept: ".md,.markdown,.txt,text/*", placeholder: "# A heading\n\nSome **bold** text.", sample: "# A week in Lisbon\n\nA short plan for **four people** with *good shoes*. More on the [city's website](https://www.lisboa.pt).\n\n## Before we go\n\n- [x] Book the flat\n- [ ] Buy tram tickets\n- [ ] Tell the neighbours\n\n## Costs\n\n| What | Each | All |\n| --- | ---: | ---: |\n| Flat | 120 | 480 |\n| Trams | 28 | 112 |\n| Food | 150 | 600 |\n\n> Take the 28 early in the morning, before it fills up.\n\n1. Arrive on Monday\n2. Walk down to the river\n3. Eat something with egg and sugar\n\n```\nmeet = station + 10 minutes\n```\n" },
  fields: [FONT, SIZE, LEAD, MARGIN, paperChoice(), WAY, NUMBERS, { id: "accent", label: "Colour of the headings", type: "color", default: "#1a1a1a" }],
  async make(input, v) {
    TOO_LONG(input);
    const blocks = await markdownBlocks(input);
    if (!blocks.length) problem("There is nothing in this Markdown that can be shown.");
    const h = blocks.find((b) => b.kind === "h"), title = h?.runs.map((r) => r.text).join("") ?? "";
    return done(await typeset(blocks, { ...looks(v), color: "#1a1a1a", accent: v.accent, title }), fileOf(title || "text"));
  },
};

/** Rows of a table in text: commas, semicolons, tabs or bars, with quotes. */
export function rowsOf(text) {
  const src = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n"), head = src.split("\n").slice(0, 5).join("\n").replace(/"[^"]*"/g, "");
  const sign = ["\t", ";", ",", "|"].map((s) => [s, head.split(s).length]).sort((a, b) => b[1] - a[1])[0][0], rows = [[""]];
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i], row = rows.at(-1);
    if (quoted) { if (ch === '"') { if (src[i + 1] === '"') { row[row.length - 1] += '"'; i++; } else quoted = false; } else row[row.length - 1] += ch; }
    else if (ch === '"' && row.at(-1) === "") quoted = true;
    else if (ch === sign) row.push("");
    else if (ch === "\n") rows.push([""]);
    else row[row.length - 1] += ch;
  }
  if (quoted) problem("A quotation mark is opened in this table and never closed.");
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}
export const csvToPdf = {
  kind: "page", Page: Maker, start: { input: "" },
  text: { label: "Your table", mono: true, accept: ".csv,.tsv,.txt,text/*", placeholder: "name,city\nAda,London", sample: "Item,Pieces,Price,Sum\nChairs,12,45.00,540.00\n\"Tables, round\",3,180.00,540.00\nLamps,8,24.50,196.00\nCarpet,1,310.00,310.00\nShelves,5,79.90,399.50" },
  fields: [{ id: "title", label: "Title above it", type: "text", wide: true }, { id: "head", label: "The first row has the names", type: "switch", default: true }, { id: "lines", label: "Lines around every cell", type: "switch" }, { ...SIZE, default: 10 }, FONT, paperChoice(), WAY, { ...MARGIN, default: 15 }, NUMBERS],
  async make(input, v) {
    TOO_LONG(input);
    const rows = rowsOf(input), title = v.title.trim();
    if (!rows.length) problem("There is no table in this text.");
    if (v.head && rows.length < 2) problem("There is only one row, and that has the names. Switch \"The first row has the names\" off to show it.");
    const blocks = [...(title ? [{ kind: "h", level: 2, runs: [{ text: title }] }] : []), { kind: "table", head: v.head ? rows[0] : null, rows: v.head ? rows.slice(1) : rows, sz: v.size, grid: v.lines, stripes: !v.lines }];
    const r = await done(await typeset(blocks, { ...looks({ ...v, lead: 1.4, color: "#1a1a1a" }), title, marks: false }), title ? fileOf(title) : "table");
    return { ...r, note: `${r.note}, ${(rows.length - (v.head ? 1 : 0)).toLocaleString("en-US")} rows` };
  },
};
