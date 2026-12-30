// Markdown into HTML and back, into plain text, and its table of contents.
import { problem } from "../../problem.js";
import { BLOCK, HIDDEN, readHtml } from "./html.js";
import { anchors, inline, markdownToHtmlText, readMarkdown, runs, wordsOf } from "./markdown.js";
import { many, words } from "./units.js";
import { textOf } from "./strip.js";

export const SAMPLE = "# Lemon cake\n\nA cake for **eight people**. It keeps for *three days*, if nobody finds it.\n\n## You need\n\n| What | How much |\n| :--- | ---: |\n| Flour | 250 g |\n| Lemons | 2 |\n\n## How to\n\n1. Mix everything\n2. Bake at `180 °C` for 40 minutes\n\n- [x] Buy lemons\n- [ ] Wash up\n\n> Tastes best on the [second day](https://example.com/why).\n";
const SHELL = (title, body) => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width">\n<title>${title.replace(/[<&]/g, "")}</title>\n</head>\n<body>\n${body}\n</body>\n</html>`;
const titleOf = (md) => { const h = readMarkdown(md).kids.find((b) => b.t === "h"); return h ? wordsOf(inline(h.text)) : "Document"; };

/** What became of links that run code, for `seen` of markdownToHtmlText. */
export const linksGone = ({ links: n }) => (n ? `${n === 1 ? "One link" : `${many(n)} links`} that would run code when pressed ${n === 1 ? "is" : "are"} now plain text.` : "");

export const markdownToHtml = {
  kind: "text",
  input: { label: "Your Markdown", sample: SAMPLE, demo: true, mono: true },
  fields: [
    { id: "ids", label: "Give headings an id, so that links can jump to them", type: "switch" },
    { id: "whole", label: "A whole page with head and body", type: "switch" },
  ],
  output: { label: "HTML", file: "page.html", mono: true, type: "text/html" },
  run(text, { ids, whole }) {
    const seen = {}, html = markdownToHtmlText(text, { ids, seen });
    const note = [linksGone(seen), seen.code && "Your Markdown has HTML in it that can run code. It stays as it was written, so look at it before you put it on a site."].filter(Boolean).join(" ");
    return { text: whole ? SHELL(titleOf(text), html) : html, note: note || null };
  },
};

export const markdownToText = {
  kind: "text",
  input: { label: "Your Markdown", sample: SAMPLE, demo: true, mono: true },
  fields: [{ id: "links", label: "Write the address behind each link", type: "switch" }],
  output: { label: "Plain text", file: "text.txt" },
  run: (text, { links }) => ({ text: textOf(readHtml(markdownToHtmlText(text)), links) }),
};

export const markdownContents = {
  kind: "text",
  input: { label: "Your Markdown", demo: true, mono: true, sample: "# Handbook\n\n## Getting started\n\n### Install\n\n### First steps\n\n## Working together\n\n### Who does what?\n\n## Questions" },
  fields: [
    { id: "from", label: "From level", type: "choice", options: [["1", "1"], ["2", "2"], ["3", "3"]] },
    { id: "to", label: "Down to level", type: "choice", options: [["2", "2"], ["3", "3"], ["4", "4"], ["6", "6"]], default: "3" },
    { id: "mark", label: "Marks", type: "choice", options: [["-", "Bullets"], ["1.", "Numbers"]] },
    { id: "link", label: "Link to the headings", type: "switch", default: true },
  ],
  output: { label: "Table of contents", file: "contents.md", mono: true },
  run(text, { from, to, mark, link }) {
    const { kids, refs } = readMarkdown(text), name = anchors();
    const all = kids.filter((b) => b.t === "h").map((b) => { const w = wordsOf(inline(b.text, refs)).replace(/\s+/g, " ").trim(); return { level: b.level, w, id: name(w) }; });
    if (!all.length) problem("There are no headings yet. A heading is a line that starts with # and a space.");
    const use = all.filter((x) => x.level >= Number(from) && x.level <= Math.max(Number(from), Number(to)));
    if (!use.length) return { text: "", note: `There are ${many(all.length)} headings, but none on these levels.` };
    const top = use.reduce((n, x) => Math.min(n, x.level), 9), step = mark === "1." ? "   " : "  ", count = [];
    const out = use.map((x) => { const d = x.level - top; count.length = d + 1; count[d] = (count[d] ?? 0) + 1; const w = x.w.replace(/([[\]])/g, "\\$1"); return `${step.repeat(d)}${mark === "1." ? `${count[d]}.` : "-"} ${link ? `[${w}](#${encodeURI(x.id)})` : w}`; });
    return { text: out.join("\n"), stats: [["Headings", many(use.length)], ["In the text", many(all.length)]], note: link ? "The links work where headings get their names the way GitHub does it." : null };
  },
};

// ── HTML into Markdown ─────────────────────────────────────────
const quiet = (s) => s.replace(/\\/g, "\\\\").replace(/([*_`[\]])/g, "\\$1").replace(/</g, "\\<");
const lineStart = (s) => s.replace(/^(\s*)([-+>]|#{1,6})(?=\s)/, "$1\\$2").replace(/^(\s*\d{1,9})([.)])(?=\s)/, "$1\\$2");
export function toMarkdown(html) {
  const wrap = (s, a) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); return m[2] ? `${m[1]}${a}${m[2]}${a}${m[3]}` : s; };
  const spans = (kids, raw) => kids.map((k) => {
    if (typeof k === "string") return raw ? k : quiet(k.replace(/[^\S\u00a0]+/g, " ")).replace(/\u00a0/g, " ");
    if (HIDDEN.has(k.tag)) return "";
    const inner = () => spans(k.kids, raw);
    if (raw) return inner();
    if (k.tag === "br") return "  \n";
    if (k.tag === "strong" || k.tag === "b") return wrap(inner(), "**");
    if (k.tag === "em" || k.tag === "i") return wrap(inner(), "*");
    if (k.tag === "del" || k.tag === "s" || k.tag === "strike") return wrap(inner(), "~~");
    if (k.tag === "code" || k.tag === "kbd" || k.tag === "samp") { const c = spans(k.kids, true).replace(/\s+/g, " "), t = "`".repeat(((c.match(/`+/g) ?? []).reduce((n, x) => Math.max(n, x.length), 0) + 1)); return c.trim() ? (c.startsWith("`") || c.endsWith("`") ? `${t} ${c} ${t}` : t + c + t) : ""; }
    if (k.tag === "img") return k.at.src ? `![${quiet(k.at.alt ?? "")}](${place(k.at.src)}${k.at.title ? ` "${k.at.title.replace(/"/g, '\\"')}"` : ""})` : "";
    if (k.tag === "input") return k.at.type === "checkbox" ? (k.at.checked !== undefined ? "[x] " : "[ ] ") : "";
    if (k.tag === "a" && k.at.href !== undefined && !runs(k.at.href)) { const t = inner().trim(); return t ? (t === k.at.href ? `<${t}>` : `[${t}](${place(k.at.href)}${k.at.title ? ` "${k.at.title.replace(/"/g, '\\"')}"` : ""})`) : ""; }
    return inner();
  }).join("");
  const place = (s) => (/[\s()]/.test(s) ? `<${s.trim().replace(/[<>]/g, encodeURIComponent)}>` : s);
  const flow = (kids) => spans(kids).replace(/[ \t]*\n[ \t]*/g, (m) => (m.startsWith("  ") ? "  \n" : "\n")).replace(/(?<! ) {2,}(?!\n)/g, " ").trim();
  const isBlock = (k) => typeof k !== "string" && (BLOCK.has(k.tag) || k.tag === "div");
  const holds = (k) => typeof k !== "string" && (isBlock(k) || k.kids.some(holds));
  const blocks = (el) => {
    const out = []; let run = [];
    const flush = () => { const s = flow(run); if (s) out.push(lineStart(s)); run = []; };
    for (const k of el.kids) {
      if (!holds(k)) { run.push(k); continue; }
      flush();
      const made = block(k);
      if (made) out.push(made);
    }
    flush();
    return out;
  };
  const cells = (r) => r.kids.filter((c) => c.tag === "td" || c.tag === "th");
  const block = (k) => {
    const h = /^h([1-6])$/.exec(k.tag);
    if (h) { const s = flow(k.kids).replace(/\s*\n\s*/g, " "); return s ? `${"#".repeat(h[1])} ${s}` : ""; }
    if (k.tag === "hr") return "---";
    if (k.tag === "pre") { const code = k.kids.find((c) => c.tag === "code") ?? k, raw = spans(k.kids.map((c) => (c.tag === "br" ? "\n" : c)), true).replace(/^\n|\n+$/g, ""), lang = /(?:language|lang)-([\w+#-]+)/.exec(code.at.class ?? "")?.[1] ?? "", f = /^```/m.test(raw) ? "````" : "```"; return `${f}${lang}\n${raw}\n${f}`; }
    if (k.tag === "blockquote") return blocks(k).join("\n\n").replace(/^/gm, "> ").replace(/^> $/gm, ">");
    if (k.tag === "ul" || k.tag === "ol") {
      let n = (Number(k.at.start) || 1) - 1;
      const items = k.kids.filter((c) => typeof c !== "string" && c.tag === "li"), loose = items.some((c) => c.kids.some((x) => x.tag === "p"));
      return items.map((c) => { n += 1; const m = k.tag === "ol" ? `${n}. ` : "- ", parts = blocks(c), body = parts.reduce((s, p, i) => s + (i ? (loose || !/^(?:- |\d+\. )/.test(p) ? "\n\n" : "\n") : "") + p, ""); return m + body.replace(/\n(?=[^\n])/g, `\n${" ".repeat(m.length)}`); }).join(loose ? "\n\n" : "\n");
    }
    if (k.tag === "table") {
      const rows = []; const find = (e) => e.kids.forEach((c) => { if (c.tag === "tr") rows.push(c); else if (typeof c !== "string" && c.tag !== "table") find(c); });
      find(k);
      const all = rows.map((r) => cells(r).flatMap((c) => [flow([c]).replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|"), ...Array(Math.min(20, Math.max(0, (Number(c.at.colspan) || 1) - 1))).fill("")])).filter((r) => r.length);
      if (!all.length) return "";
      const w = all.reduce((m, r) => Math.max(m, r.length), 0), first = rows.find((r) => cells(r).length), headed = cells(first).some((c) => c.tag === "th") || rows[0] !== first;
      const head = headed ? all.shift() : Array(w).fill(""), ways = Array.from({ length: w }, (_, i) => { const c = cells(first)[i], a = c?.at.align ?? /text-align:\s*(\w+)/.exec(c?.at.style ?? "")?.[1]; return a === "right" ? "---:" : a === "center" ? ":---:" : a === "left" ? ":---" : "---"; });
      const row = (r) => `| ${Array.from({ length: w }, (_, i) => r[i] ?? "").join(" | ")} |`;
      return [row(head), row(ways), ...all.map(row)].join("\n");
    }
    if (k.tag === "dt") return `**${flow(k.kids)}**`;
    return blocks(k).join("\n\n");
  };
  return blocks(readHtml(html)).join("\n\n").replace(/\n{3,}/g, "\n\n");
}
export const htmlToMarkdown = {
  kind: "text",
  input: { label: "Your HTML", demo: true, mono: true, sample: "<h2>Opening hours</h2>\n<p>We are open <strong>every day</strong>, see <a href=\"https://example.com/map\">the map</a>.</p>\n<ul>\n  <li>Shop: 9 to 18</li>\n  <li>Caf&eacute;: <em>8 to 20</em></li>\n</ul>\n<table><tr><th>Day</th><th>Guests</th></tr><tr><td>Monday</td><td>41</td></tr></table>" },
  output: { label: "Markdown", file: "page.md", mono: true, type: "text/markdown" },
  run(text) { const out = toMarkdown(text); return { text: out, stats: [["Characters before", many(text.length)], ["Now", many(out.length)], ["Words", many(words(out).length)]] }; },
};
