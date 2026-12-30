// The text of a PDF: as plain text, Markdown or a Word document, counted, searched.
import { baseName } from "../../parts/files.js";
import { openPdf, pagesOf } from "../../parts/pdf.js";
import { problem } from "../../problem.js";
import { blocksOf, likeOnPage, NO_TEXT, needText, readLines, tableText, withoutEdges } from "./lines.js";
import { small, SOME } from "./marks.js";

const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf", auto: small, title: "Drop a PDF here" };
const EDGES = { id: "edges", label: "Leave out page numbers and repeated headers", type: "switch", default: true };
const some = (v) => (n) => pagesOf(v.pages, n);
const WORD = /[\p{L}\p{N}]+(?:['\u2019-][\p{L}\p{N}]+)*/gu;
export const wordsIn = (text) => text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{L}\p{N}]+(?:['\u2019.,-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
const n = (x) => x.toLocaleString("en-US");
const plainOf = (b) => (b.kind === "table" ? tableText(b) : (b.mark ? `${b.mark} ` : "") + b.text);
const facts = (pages, text) => [["Pages", n(pages.length)], ["Words", n(wordsIn(text))], ["Characters", n([...text].length)]];

export const pdfToText = {
  ...PDF, verb: "Get the text",
  fields: [
    { id: "how", label: "Lines", type: "choice", options: [["flow", "Join to paragraphs"], ["lines", "Leave as they are"], ["page", "Like on the page"]], wide: true, hint: "Like on the page keeps columns and tables under each other." },
    { ...EDGES, when: (v) => v.how !== "page" }, { id: "marks", label: "A line with the number before each page", type: "switch" }, SOME,
  ],
  async run([file], v, { progress, signal }) {
    const all = await readLines(file, { list: some(v), progress, signal });
    if (!all) return null;
    needText(all);
    const pages = v.edges && v.how !== "page" ? withoutEdges(all) : all;
    const one = (p) => (v.how === "page" ? likeOnPage(p) : v.how === "lines" ? p.lines.map((l) => l.text).join("\n") : blocksOf([p]).map(plainOf).join("\n\n"));
    const text = v.how === "flow" && !v.marks ? blocksOf(pages).map((b, i, l) => `${i ? (b.mark && l[i - 1].kind === b.kind ? "\n" : "\n\n") : ""}${plainOf(b)}`).join("") : pages.map((p) => (v.marks ? `[Page ${p.no}]\n\n` : "") + one(p)).join("\n\n");
    return { text, label: "Text", file: `${baseName(file.name)}.txt`, mono: v.how === "page", stats: facts(all, text) };
  },
};

const safe = (s) => s.replace(/([\\`*_[\]<>])/g, "\\$1");
const styled = (runs) => runs.map((r) => { const m = /^(\s*)(.*?)(\s*)$/s.exec(r.text), k = (r.bold ? "**" : "") + (r.italic ? "*" : ""); return m[2] ? m[1] + k + safe(m[2]) + [...k].reverse().join("") + m[3] : r.text; }).join("");
export const pdfToMarkdown = {
  ...PDF, verb: "Convert", fields: [EDGES, SOME],
  async run([file], v, { progress, signal }) {
    const all = await readLines(file, { list: some(v), fonts: true, progress, signal });
    if (!all) return null;
    const blocks = blocksOf(v.edges ? withoutEdges(needText(all)) : needText(all));
    const cells = (r) => `| ${r.map((t) => safe(t).replace(/\|/g, "\\|")).join(" | ")} |`;
    const line = (b) => (b.kind === "table" ? [cells(b.rows[0]), `| ${b.right.map((x) => (x ? "---:" : "---")).join(" | ")} |`, ...b.rows.slice(1).map(cells)].join("\n") : b.kind === "h" ? `${"#".repeat(b.level)} ${safe(b.text)}` : b.kind === "li" ? `- ${styled(b.runs)}` : b.kind === "ol" ? `${/^\(?\d/.test(b.mark) ? `${/\d+/.exec(b.mark)[0]}.` : `- ${b.mark}`} ${styled(b.runs)}` : styled(b.runs).replace(/^(#|\d+[.)]|[+-])(?=\s)/, "\\$1"));
    const text = blocks.map((b, i) => (i ? (b.mark && blocks[i - 1].kind === b.kind ? "\n" : "\n\n") : "") + line(b)).join("") + "\n";
    return { text, label: "Markdown", file: `${baseName(file.name)}.md`, type: "text/markdown", mono: true, stats: [...facts(all, text), ["Headings", n(blocks.filter((b) => b.kind === "h").length)]], note: "Headings are found by the size of the letters, tables by their columns. Have a look at both. Pictures are left out." };
  },
};

const xml = (s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A Word document from blocks. Bullets and numbers are real lists. */
export async function docx(blocks, { title = "", W = 595.28, H = 841.89 } = {}) {
  const { strToU8, zipSync } = await import("fflate"), head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', w = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  let lists = 1; // a numbered list that starts again needs a list of its own
  const starts = [], runs = (b) => b.runs.map((r) => `<w:r>${r.bold || r.italic ? `<w:rPr>${r.bold ? "<w:b/>" : ""}${r.italic ? "<w:i/>" : ""}</w:rPr>` : ""}<w:t xml:space="preserve">${xml(r.text)}</w:t></w:r>`).join("");
  const line = '<w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map((k) => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>`).join("") + "</w:tblBorders>";
  const table = (b) => {
    const long = b.rows[0].map((_, c) => Math.min(40, Math.max(4, ...b.rows.map((r) => r[c].length)))), sum = long.reduce((x, y) => x + y, 0), wide = long.map((x) => Math.round(((W * 20 - 2268) * x) / sum));
    return `<w:tbl><w:tblPr><w:tblW w:w="${wide.reduce((x, y) => x + y, 0)}" w:type="dxa"/>${line}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${wide.map((x) => `<w:gridCol w:w="${x}"/>`).join("")}</w:tblGrid>${b.rows.map((r) => `<w:tr>${r.map((t, c) => `<w:tc><w:tcPr><w:tcW w:w="${wide[c]}" w:type="dxa"/></w:tcPr><w:p><w:pPr><w:spacing w:before="40" w:after="40"/>${b.right[c] ? '<w:jc w:val="right"/>' : ""}</w:pPr><w:r><w:t xml:space="preserve">${xml(t)}</w:t></w:r></w:p></w:tc>`).join("")}</w:tr>`).join("")}</w:tbl><w:p/>`;
  };
  const body = blocks.map((b, i) => {
    if (b.kind === "table") return table(b);
    let p = "";
    if (b.kind === "h") p = `<w:pStyle w:val="Heading${b.level}"/>`;
    if (b.kind === "li") p = '<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>';
    const no = b.kind === "ol" ? Number(/\d+/.exec(b.mark)?.[0]) : NaN;
    if (no) { if (blocks[i - 1]?.kind !== "ol" || no === 1) starts.push([++lists, no]); p = `<w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="${lists}"/></w:numPr>`; }
    const text = b.kind === "h" ? `<w:r><w:t xml:space="preserve">${xml(b.text)}</w:t></w:r>` : (b.kind === "ol" && !no ? `<w:r><w:t xml:space="preserve">${xml(b.mark)} </w:t></w:r>` : "") + runs(b);
    return `<w:p>${p ? `<w:pPr>${p}</w:pPr>` : ""}${text}</w:p>`;
  }).join("");
  const level = (fmt, text) => `<w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl>`;
  const style = (id, name, size, before, more = "") => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="80"/>${more}</w:pPr><w:rPr><w:b/><w:sz w:val="${size}"/></w:rPr></w:style>`;
  const files = {
    "[Content_Types].xml": `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    "word/_rels/document.xml.rels": `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${rel}/numbering" Target="numbering.xml"/></Relationships>`,
    "docProps/core.xml": `${head}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title></cp:coreProperties>`,
    "word/styles.xml": `${head}<w:styles ${w}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${style("Heading1", "heading 1", 36, 360, '<w:outlineLvl w:val="0"/>')}${style("Heading2", "heading 2", 28, 280, '<w:outlineLvl w:val="1"/>')}${style("Heading3", "heading 3", 24, 240, '<w:outlineLvl w:val="2"/>')}${style("Heading4", "heading 4", 22, 200, '<w:outlineLvl w:val="3"/>')}<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr></w:style></w:styles>`,
    "word/numbering.xml": `${head}<w:numbering ${w}><w:abstractNum w:abstractNumId="0">${level("bullet", "\u2022")}</w:abstractNum><w:abstractNum w:abstractNumId="1">${level("decimal", "%1.")}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${starts.map(([id, from]) => `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="${from}"/></w:lvlOverride></w:num>`).join("")}</w:numbering>`,
    "word/document.xml": `${head}<w:document ${w}><w:body>${body}<w:sectPr><w:pgSz w:w="${Math.round(W * 20)}" w:h="${Math.round(H * 20)}"${W > H ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
  return new Blob([zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
}
export const pdfToWord = {
  ...PDF, auto: false, verb: "Convert to Word", fields: [EDGES, SOME],
  async run([file], v, { progress, signal }) {
    const all = await readLines(file, { list: some(v), fonts: true, progress, signal });
    if (!all) return null;
    const blocks = blocksOf(v.edges ? withoutEdges(needText(all)) : needText(all)), text = blocks.map((b) => b.text).join("\n");
    const many = (kind, one, more) => { const k = blocks.filter((b) => b.kind === kind).length; return k ? `, ${n(k)} ${k === 1 ? one : more}` : ""; }, { docView } = await import("./views.jsx");
    return { blob: await docx(blocks, { title: baseName(file.name), W: all[0].W, H: all[0].H }), name: `${baseName(file.name)}.docx`, note: `${n(wordsIn(text))} words${many("h", "heading", "headings")}${many("table", "table", "tables")}. Pictures and the exact layout are not in it`, view: docView({ blocks }) };
  },
};

const DULL = new Set("the a an and or of to in on at for with from by is are was were be been it its this that these those as not no but if then than so we you he she they i his her their our your my me him them us has have had do does did can could will would should may might must there here what which who when where how all any each more most other some such only own same too very also into about after before between over under again out up down off one two der die das und ist ein eine nicht mit von zu den dem des im für auf sich als auch es an werden aus er hat dass sie nach wird bei".split(" "));
export const pdfWordCount = {
  ...PDF, many: true, title: "Drop your PDFs here", fields: [EDGES],
  async run(files, v, { progress, signal }) {
    const rows = [], use = new Map();
    let all = "", per = [], empty = 0;
    for (const [i, f] of files.entries()) {
      const pages = await readLines(f, { signal, progress: (x) => progress((i + x) / files.length) });
      if (!pages) return null;
      const list = (v.edges ? withoutEdges(pages) : pages).map((p) => blocksOf([p]).map((b) => b.text).join("\n")), text = list.join("\n");
      if (!text.trim()) empty += 1;
      rows.push([f.name, pages.length, wordsIn(text), [...text.replace(/\n/g, "")].length]);
      all += `${text}\n`; per = list.map(wordsIn);
    }
    if (empty === files.length) problem(NO_TEXT);
    for (const [w] of all.toLowerCase().matchAll(WORD)) if (w.length > 2 && !DULL.has(w) && !/^\d+$/.test(w)) use.set(w, (use.get(w) ?? 0) + 1);
    const words = wordsIn(all), minutes = words / 230, letters = [...all.replace(/\s/g, "")].length;
    return {
      big: { label: files.length > 1 ? `Words in ${files.length} files` : "Words", value: n(words), copy: words, note: minutes < 1 ? "less than a minute to read" : `about ${n(Math.round(minutes))} ${Math.round(minutes) === 1 ? "minute" : "minutes"} to read, ${n(Math.max(1, Math.round(words / 130)))} to read aloud` },
      stats: [["Characters", n(rows.reduce((s, r) => s + r[3], 0))], ["Without spaces", n(letters)], ["Pages", n(rows.reduce((s, r) => s + r[1], 0))]],
      chips: [...use].filter(([, k]) => k > 1).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 14).map(([w, k]) => [`${w} ${k}`, w]),
      table: files.length > 1 ? { head: ["File", "Pages", "Words", "Characters"], rows, file: "words.csv" } : per.length > 1 ? { head: ["Page", "Words"], rows: per.map((k, i) => [i + 1, k]), file: "words.csv" } : undefined,
      note: empty ? `${empty} of ${files.length} files have no text, only pictures of it.` : undefined,
    };
  },
};

export const searchPdfs = {
  ...PDF, many: true, title: "Drop the PDFs to search here", verb: "Search",
  fields: [{ id: "q", label: "Search for", type: "text", wide: true, placeholder: "a word or a phrase" }, { id: "whole", label: "Only whole words", type: "switch" }, { id: "exact", label: "Large and small letters matter", type: "switch" }],
  async run(files, { q, whole, exact }, { progress, signal }) {
    const want = q.trim().replace(/\s+/g, " ");
    if (!want) problem("Write what to look for.");
    const plain = (s) => (exact ? s : s.toLowerCase()), rows = [], hits = [], found = new Set(), silent = [];
    let more = 0;
    for (const [i, f] of files.entries()) {
      const pages = await readLines(f, { signal, progress: (x) => progress((i + x) / files.length) });
      if (!pages) return null;
      if (!pages.some((p) => p.lines.length)) silent.push(f.name);
      for (const p of pages) {
        const text = blocksOf([p]).map((b) => (b.mark ? `${b.mark} ` : "") + b.text).join(" ").replace(/\s+/g, " "), look = plain(text), key = plain(want);
        for (let at = look.indexOf(key); at >= 0; at = look.indexOf(key, at + key.length)) {
          if (whole && (/[\p{L}\p{N}]$/u.test(look.slice(0, at)) && /^[\p{L}\p{N}]/u.test(key) || /^[\p{L}\p{N}]/u.test(look.slice(at + key.length)) && /[\p{L}\p{N}]$/u.test(key))) continue;
          found.add(f.name);
          if (rows.length >= 2000) { more += 1; continue; }
          // some words around it, whole ones
          const end = at + key.length, left = text.lastIndexOf(" ", Math.max(0, at - 40)) + 1, right = text.indexOf(" ", end + 50), from = at - left < 70 ? left : at - 40, to = right > 0 && right - end < 80 ? right : Math.min(text.length, end + 50), before = `${from ? "…" : ""}${text.slice(from, at).trimStart()}`, after = `${text.slice(at + key.length, to).trimEnd()}${to < text.length ? "…" : ""}`;
          rows.push([f.name, p.no, before + text.slice(at, at + key.length) + after]);
          hits.push({ file: i, page: p.no, before, word: text.slice(at, at + key.length), after });
        }
      }
    }
    const total = rows.length + more, quiet = silent.length ? `No text could be read in ${silent.join(", ")}: ${silent.length === 1 ? "its" : "their"} pages are pictures.` : undefined;
    if (silent.length === files.length) problem(NO_TEXT);
    const sign = want.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+"), pattern = new RegExp(whole ? `(?<![\\p{L}\\p{N}])${sign}(?![\\p{L}\\p{N}])` : sign, exact ? "gu" : "giu");
    return { picture: total ? (await import("./views.jsx")).foundView({ hits, files, pattern, more, csv: [["File", "Page", "Text"], ...rows] }) : undefined, big: { label: `Found "${want.slice(0, 60)}"`, value: total ? `${n(total)} ${total === 1 ? "time" : "times"}` : "Not found", copy: false, note: total ? `in ${found.size} of ${files.length} ${files.length === 1 ? "file" : "files"}` : undefined }, note: quiet };
  },
};

const URL_IN = /\bhttps?:\/\/[^\s<>"')\]}]+[^\s<>"')\]}.,;:!?]/gi;
export const pdfLinks = {
  ...PDF, many: true, title: "Drop your PDFs here",
  fields: [{ id: "once", label: "Each address only once", type: "switch", default: true }],
  async run(files, { once }, { progress, signal }) {
    const { PDFArray, PDFDict, PDFName, PDFString, PDFHexString } = await import("@cantoo/pdf-lib"), N = (s) => PDFName.of(s), rows = [];
    let inside = 0;
    for (const [i, f] of files.entries()) {
      const doc = await openPdf(f), pages = await readLines(f, { signal, progress: (x) => progress((i + x) / files.length) });
      if (!pages) return null;
      doc.getPages().forEach((page, p) => {
        const list = page.node.Annots(), here = new Set();
        for (const r of list instanceof PDFArray ? list.asArray() : []) {
          const a = doc.context.lookup(r);
          if (!(a instanceof PDFDict) || a.lookup(N("Subtype")) !== N("Link")) continue;
          const act = a.lookup(N("A")), uri = act instanceof PDFDict ? act.lookup(N("URI")) : null;
          if (uri instanceof PDFString || uri instanceof PDFHexString) { const u = uri.decodeText(); here.add(u.replace(/\/$/, "")); rows.push([f.name, p + 1, u]); } else inside += 1;
        }
        const text = pages[p]?.lines.map((l) => l.text).join("\n") ?? "";
        for (const [u] of text.matchAll(URL_IN)) if (!here.has(u.replace(/\/$/, ""))) { here.add(u.replace(/\/$/, "")); rows.push([f.name, p + 1, u]); }
      });
    }
    const seen = new Set(), list = once ? rows.filter((r) => !seen.has(r[2]) && seen.add(r[2])) : rows, more = inside ? `${n(inside)} more ${inside === 1 ? "link leads" : "links lead"} to a page in the same file.` : "";
    if (!list.length) return { big: { label: "Web addresses", value: "None", copy: "0" }, note: more || "There is no link in it." };
    return { big: { label: "Web addresses", value: n(list.length), copy: list.map((r) => r[2]).join("\n") }, table: { head: files.length > 1 ? ["File", "Page", "Address"] : ["Page", "Address"], rows: files.length > 1 ? list : list.map((r) => r.slice(1)), file: "links.csv" }, note: more || undefined };
  },
};
