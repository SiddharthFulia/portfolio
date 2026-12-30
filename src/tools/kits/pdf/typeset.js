// Sets text on pages: headings, paragraphs, lists, code, quotes, tables, page
// numbers, and a bookmark for each heading.
//   blocks: { kind: "h", level, runs } { kind: "p", runs } { kind: "li", runs, mark, deep } { kind: "code", text }
//           { kind: "quote", runs } { kind: "hr" } { kind: "break" } { kind: "table", head, rows, align }
//   runs:   [{ text, bold, italic, mono, href, strike }]
import { problem } from "../../problem.js";
import { writeOutline } from "./assemble.js";
import { cleanText, painter } from "./paint.js";
import { MM, paperSize } from "./papers.js";

const MOST_PAGES = 1500;
const LARGER = [0, 1.9, 1.5, 1.22, 1.08, 1, 1];

export async function typeset(blocks, { paper = "a4", wide = false, margin = 20, font = "sans", size = 11, lead = 1.45, color = "#1a1a1a", accent = "#1a1a1a", numbers = false, title = "", marks = true, asis = false } = {}) {
  const { PDFDocument, PDFName, PDFString } = await import("@cantoo/pdf-lib"), doc = await PDFDocument.create({ updateMetadata: false }), ink = await painter(doc);
  const [W, H] = paperSize(paper, wide), m = margin * MM, room = W - 2 * m, foot = numbers ? Math.max(m, 14 * MM) : m, heads = [];
  if (room < size * 6 || H - m - foot < size * 6) problem("The margins leave no room for the text. Make them smaller.");
  const every = blocks.flatMap((b) => [b.text, ...(b.runs ?? []).map((r) => r.text), ...(b.head ?? []), ...(b.rows ?? []).flat()].filter(Boolean)).join("");
  await ink.learn(every, [{}, { bold: true }, { italic: true }, { bold: true, italic: true }].filter((o) => (!o.bold && !o.italic) || blocks.some((b) => b.kind === "h" || b.kind === "table" || b.runs?.some((r) => !!r.bold === !!o.bold && !!r.italic === !!o.italic))));
  let s = null, y = 0;
  const next = () => { if (doc.getPageCount() >= MOST_PAGES) problem(`That is more than ${MOST_PAGES.toLocaleString("en-US")} pages. Set a shorter text.`); s?.end(); s = ink.sheet(doc.addPage([W, H])); y = H - m; };
  const space = (h) => { if (y - h < foot) next(); };
  next();

  /** Lines of words, each with its own look. */
  function wrap(runs, sz, max, base = {}) {
    const lines = [[]];
    let w = 0, fresh = asis; // asis: a line keeps the spaces it was written with in front
    const put = (text, o, width) => { const l = lines.at(-1), last = l.at(-1); if (last && last.o === o) { last.text += text; last.w += width; } else l.push({ text, o, w: width }); w += width; };
    for (const r of runs) {
      const o = { font: r.mono ? "mono" : font, bold: base.bold || r.bold, italic: base.italic || r.italic, href: r.href, strike: r.strike, size: r.mono ? sz * 0.92 : sz };
      for (const [n, part] of r.text.split("\n").entries()) {
        if (n) { lines.push([]); w = 0; fresh = asis; }
        for (const word of cleanText(part).split(/(?<=\s)|(?<=[\u3000-\u9fff\uff00-\uffef])(?=\S)/u)) {
          if (!word || (!w && !fresh && !word.trim() && lines.length > 1)) continue;
          const bare = ink.width(word.trimEnd(), o.size, o);
          if (w && w + bare > max) { lines.push([]); w = 0; fresh = false; if (!word.trim()) continue; }
          if (bare > max) for (const ch of word) { const cw = ink.width(ch, o.size, o); if (w && w + cw > max) { lines.push([]); w = 0; } put(ch, o, cw); }
          else put(word, o, ink.width(word, o.size, o));
        }
      }
    }
    return lines;
  }
  const c = doc.context;
  function line(parts, x, base, sz, tint) {
    for (const p of parts) {
      s.text(p.text, x, base, { font: p.o.font, bold: p.o.bold, italic: p.o.italic, size: p.o.size, color: p.o.href ? "#1d5fbf" : tint });
      const bare = p.w - (p.text.length - p.text.trimEnd().length ? ink.width(" ", p.o.size, p.o) : 0);
      if (p.o.strike) s.line(x, base + sz * 0.28, x + bare, base + sz * 0.28, { stroke: tint, width: sz * 0.06 });
      if (p.o.href && /^(https?:|mailto:)/i.test(p.o.href)) { s.line(x, base - sz * 0.13, x + bare, base - sz * 0.13, { stroke: "#1d5fbf", width: sz * 0.045 }); s.page.node.addAnnot(c.register(c.obj({ Type: "Annot", Subtype: "Link", Rect: [x, base - sz * 0.25, x + bare, base + sz * 0.8], Border: [0, 0, 0], A: { S: "URI", URI: PDFString.of(encodeURI(decodeURISafe(p.o.href))) } }))); }
      x += p.w;
    }
  }
  function para(runs, { x = m, max = room, sz = size, step = sz * lead, tint = color, base = {}, first, side } = {}) {
    for (const [i, l] of wrap(runs, sz, max, base).entries()) { space(step); if (!i) first?.(y - step * 0.5 - sz * 0.35); side?.(y, step); line(l, x, y - step * 0.5 - sz * 0.35, sz, tint); y -= step; }
  }

  for (const [i, b] of blocks.entries()) {
    const gap = i && y < H - m ? size * 0.62 : 0;
    if (b.kind === "break") { next(); continue; }
    if (b.kind === "hr") { y -= gap; space(size); y -= size * 0.5; s.line(m, y, m + room, y, { stroke: "#b8b8b8", width: 0.7 }); y -= size * 0.5; continue; }
    if (b.kind === "h") {
      const sz = size * LARGER[b.level]; y -= y < H - m ? sz * 0.75 : 0;
      space(sz * 1.25 + size * lead * 2); // a heading is never alone at the bottom
      heads.push({ title: b.runs.map((r) => r.text).join("").trim() || "-", level: b.level, ref: s.page.ref, rest: [PDFName.of("XYZ"), c.obj(0), c.obj(Math.min(H, y + 8)), c.obj(0)] });
      para(b.runs, { sz, step: sz * 1.25, tint: accent, base: { bold: true } });
      continue;
    }
    if (b.kind === "li") {
      y -= blocks[i - 1]?.kind === "li" ? size * 0.12 : gap;
      const x = m + size * (1.7 + 1.6 * (b.deep ?? 0));
      para(b.runs, { x, max: W - m - x, first: (base) => (b.mark === "box" || b.mark === "done" ? (s.rect(x - size * 1.35, base - size * 0.08, size * 0.8, size * 0.8, { stroke: color, width: size * 0.07, radius: size * 0.12 }), b.mark === "done" && s.path([[x - size * 1.18, base + size * 0.32], [x - size, base + size * 0.12], [x - size * 0.7, base + size * 0.56]], { stroke: color, width: size * 0.11 })) : b.mark ? s.text(b.mark, x - size * 0.45, base, { size, font, color, align: "right" }) : s.ellipse(x - size * 0.85, base + size * 0.3, size * 0.13, size * 0.13, { fill: color })) });
      continue;
    }
    if (b.kind === "code") {
      y -= gap; const sz = size * 0.86, step = sz * 1.4, pad = size * 0.7;
      const lines = b.text.replace(/\n$/, "").split("\n").flatMap((l) => ink.wrap(l || " ", sz, room - 2 * pad, { font: "mono" }));
      for (let k = 0; k < lines.length;) {
        space(step + 2 * pad); const fits = Math.min(lines.length - k, Math.max(1, Math.floor((y - foot - 2 * pad) / step))), h = fits * step + 2 * pad;
        s.rect(m, y - h, room, h, { fill: "#f3f3f1", radius: 4 });
        lines.slice(k, k + fits).forEach((l, n) => s.text(l, m + pad, y - pad - n * step - step * 0.72, { font: "mono", size: sz, color: "#262626" }));
        y -= h; k += fits; if (k < lines.length) next();
      }
      continue;
    }
    if (b.kind === "quote") { y -= gap; para(b.runs, { x: m + size * 1.3, max: room - size * 1.3, tint: "#555555", base: { italic: true }, side: (top, step) => s.rect(m, top - step, size * 0.22, step, { fill: "#c9c9c9" }) }); continue; }
    if (b.kind === "table") { y -= gap; table(b); continue; }
    y -= gap; para(b.runs);
  }

  function table({ head, rows, align = [], sz = size * 0.92, stripes = true, grid = false }) {
    const cols = Math.max(head?.length ?? 0, ...rows.map((r) => r.length)), pad = sz * 0.55, step = sz * 1.32, all = [...(head ? [head] : []), ...rows];
    // each column gets what it needs, long texts share the rest
    const most = Array.from({ length: cols }, (_, k) => Math.max(sz * 1.5, ...all.slice(0, 400).map((r, n) => ink.width(String(r[k] ?? ""), sz, { font, bold: head && !n }))) + 2 * pad), sum = most.reduce((a, x) => a + x, 0);
    let widths = most;
    if (sum > room) { const least = most.map((x) => Math.min(x, room / cols)), left = room - least.reduce((a, x) => a + x, 0), want = most.map((x, k) => x - least[k]), wants = want.reduce((a, x) => a + x, 0); widths = least.map((x, k) => x + (wants ? (left * want[k]) / wants : 0)); }
    if (room / cols < sz * 2.2) problem(`${cols} columns don't fit on this paper. Turn it on its side, choose smaller letters or fewer columns.`);
    const total = widths.reduce((a, x) => a + x, 0), right = Array.from({ length: cols }, (_, k) => align[k] === "right" || (!align[k] && rows.length > 0 && rows.every((r) => /^\s*$|^[-+]?[\d.,\s]+\s*[%€$£₹]?$/.test(String(r[k] ?? ""))) && rows.some((r) => /\d/.test(String(r[k] ?? "")))));
    const draw = (r, top, isHead, odd) => {
      const cells = Array.from({ length: cols }, (_, k) => ink.wrap(String(r[k] ?? ""), sz, widths[k] - 2 * pad, { font, bold: isHead })), h = Math.min(Math.max(...cells.map((x) => x.length)) * step + 2 * pad * 0.8, H - m - foot - 3 * step);
      if (y - h < foot && !top) { next(); if (head) draw(head, true, true); }
      if (isHead) s.rect(m, y - h, total, h, { fill: "#ececea" }); else if (stripes && odd) s.rect(m, y - h, total, h, { fill: "#f7f7f6" });
      let x = m;
      cells.forEach((lines, k) => {
        lines.slice(0, Math.floor(h / step)).forEach((l, n) => s.text(l, right[k] ? x + widths[k] - pad : align[k] === "center" ? x + widths[k] / 2 : x + pad, y - pad * 0.8 - n * step - step * 0.74, { font, size: sz, bold: isHead, color, align: right[k] ? "right" : align[k] === "center" ? "center" : "left" }));
        if (grid) s.rect(x, y - h, widths[k], h, { stroke: "#b5b5b5", width: 0.4 });
        x += widths[k];
      });
      if (!grid) s.line(m, y - h, m + total, y - h, { stroke: isHead ? "#8a8a8a" : "#d9d9d9", width: isHead ? 0.8 : 0.4 });
      y -= h;
    };
    if (head) { space(step * 4); draw(head, true, true); }
    rows.forEach((r, k) => draw(r, false, false, k % 2 === 1));
  }
  s.end();
  if (numbers) { const all = doc.getPageCount(); doc.getPages().forEach((p, i) => { const f = ink.sheet(p); f.text(`${i + 1} / ${all}`, W / 2, foot * 0.5, { size: Math.min(9, size), font, color: "#777777", align: "center" }); f.end(); }); }
  if (marks && heads.length > 1) await writeOutline(doc, nest(heads));
  if (title) doc.setTitle(title, { showInWindowTitleBar: true });
  return doc;
}
const decodeURISafe = (u) => { try { return decodeURI(u); } catch { return u; } };
/** Headings one after the other as a tree. */
export function nest(list) {
  const root = { kids: [], level: 0 }, path = [root];
  for (const h of list) { while (path.at(-1).level >= h.level) path.pop(); const it = { ...h, open: true, kids: [] }; path.at(-1).kids.push(it); path.push(it); }
  return root.kids;
}

// ── Markdown as blocks ─────────────────────────────────────────
export async function markdownBlocks(source) {
  const { default: Markdown } = await import("react-markdown"), tables = [];
  const tree = (text) => { let got; Markdown({ children: text, remarkPlugins: [() => (t) => { got = structuredClone(t); return { type: "root", children: [] }; }] }); return got; };
  const inline = (nodes, o = {}) => (nodes ?? []).flatMap((n) => {
    if (n.type === "text") return n.value.split(/(~~[^~]+~~)/).filter(Boolean).map((t) => (/^~~.+~~$/.test(t) ? { ...o, text: t.slice(2, -2), strike: true } : { ...o, text: t.replace(/\s*\n\s*/g, " ") }));
    if (n.type === "strong") return inline(n.children, { ...o, bold: true });
    if (n.type === "emphasis") return inline(n.children, { ...o, italic: true });
    if (n.type === "inlineCode") return [{ ...o, text: n.value, mono: true }];
    if (n.type === "break") return [{ ...o, text: "\n" }];
    if (n.type === "link") return inline(n.children, { ...o, href: n.url });
    if (n.type === "image") return [{ ...o, text: `[${n.alt || "picture"}]`, italic: true }];
    return inline(n.children, o);
  });
  const cells = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  const plain = (text) => inline(tree(text).children.flatMap((n) => n.children ?? [])).map((r) => r.text).join("");
  // tables are an addition to Markdown the reader here doesn't know: they are taken out first
  const lines = source.replace(/\r\n?/g, "\n").split("\n"), kept = [];
  let fence = null;
  for (let i = 0; i < lines.length; i++) {
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (f) fence = fence ? (f[1][0] === fence[0] && f[1].length >= fence.length ? null : fence) : f[1];
    if (!fence && lines[i].includes("|") && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1] ?? "") && lines[i + 1].includes("-") && cells(lines[i]).length === cells(lines[i + 1]).length) {
      const head = cells(lines[i]).map(plain), align = cells(lines[i + 1]).map((c) => (/^:.*:$/.test(c) ? "center" : /:$/.test(c) ? "right" : "left")), rows = [];
      for (i += 2; i < lines.length && lines[i].includes("|") && lines[i].trim(); i++) rows.push(cells(lines[i]).slice(0, head.length).map(plain));
      i -= 1; tables.push({ kind: "table", head, rows, align }); kept.push("", `\ue000${tables.length - 1}\ue000`, "");
    } else kept.push(lines[i]);
  }
  const walk = (nodes, deep = 0, quote = false) => nodes.flatMap((n) => {
    if (n.type === "heading") return [{ kind: "h", level: n.depth, runs: inline(n.children) }];
    if (n.type === "paragraph") { const t = /^\ue000(\d+)\ue000$/.exec(n.children[0]?.value ?? ""); return t ? [tables[t[1]]] : [{ kind: quote ? "quote" : "p", runs: inline(n.children) }]; }
    if (n.type === "code") return [{ kind: "code", text: n.value }];
    if (n.type === "thematicBreak") return [{ kind: "hr" }];
    if (n.type === "blockquote") return walk(n.children, deep, true);
    if (n.type === "html") return n.value.trim().startsWith("<!--") ? [] : [{ kind: "code", text: n.value }];
    if (n.type === "list") return n.children.flatMap((li, i) => {
      const [first, ...more] = li.children, runs = first?.type === "paragraph" ? inline(first.children) : [{ text: "" }], box = /^\[([ xX])\]\s+/.exec(runs[0]?.text ?? "");
      if (box) runs[0].text = runs[0].text.slice(box[0].length);
      const mark = box ? (box[1] === " " ? "box" : "done") : n.ordered ? `${(n.start ?? 1) + i}.` : null;
      return [{ kind: "li", deep, mark, runs }, ...walk(first?.type === "paragraph" ? more : li.children, deep + 1)];
    });
    return [];
  });
  return walk(tree(kept.join("\n")).children);
}
