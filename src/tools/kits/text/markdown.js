// Markdown into a tree of blocks, and the tree into HTML: CommonMark, with the
// tables, crossed-out words, ticked boxes and bare links people know from GitHub.
import { decodeEntities, escapeHtml } from "./entities.js";

const HR = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))??(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^( {0,3})(`{3,}(?!.*`)|~{3,})[ \t]*(.*?)[ \t]*$/;
const QUOTE = /^ {0,3}> ?/;
const ITEM = /^( {0,3})([-+*]|(\d{1,9})([.)]))( +|$)/;
const HTML_BLOCK = /^ {0,3}<(?:!--|!\[CDATA\[|[?!]|\/?(?:address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul|pre|script|style|textarea)(?=[\s/>]|$))/i;
const TAG = /^ {0,3}<\/?[a-z][a-z0-9-]*(?:\s+[a-z_:][\w:.-]*(?:\s*=\s*(?:[^\s"'=<>`]+|"[^"]*"|'[^']*'))?)*\s*\/?>\s*$/i;
const blank = (l) => !l.trim();
const tabs = (l) => { if (!l.includes("\t")) return l; let out = ""; for (let i = 0; i < l.length; i++) { if (l[i] === "\t") out += " ".repeat(4 - (out.length % 4)); else if (l[i] === " ") out += " "; else return out + l.slice(i); } return out; };
const cellsOf = (l) => { const s = l.trim().replace(/^\|/, ""), out = [""]; for (let i = 0; i < s.length; i++) { if (s[i] === "\\" && s[i + 1] === "|") { out[out.length - 1] += "|"; i++; } else if (s[i] === "|") { if (i < s.length - 1) out.push(""); } else out[out.length - 1] += s[i]; } return out.map((c) => c.trim()); };
const RULE = /^ {0,3}\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

/** Does this line end a paragraph and begin something else? */
const begins = (l) => {
  if (HR.test(l) || ATX.test(l) || FENCE.test(l) || QUOTE.test(l) || HTML_BLOCK.test(l)) return true;
  const m = ITEM.exec(l);
  return !!m && l.slice(m[0].length).trim() !== "" && (!m[3] || m[3] === "1");
};

function blocks(src, refs, from = 0) {
  const out = [];
  for (let i = 0; i < src.length;) {
    const l = src[i], line = from + i;
    if (blank(l)) { i += 1; continue; }
    if (/^ {4}/.test(l)) {
      const code = [];
      while (i < src.length && (blank(src[i]) || /^ {4}/.test(src[i]))) code.push(src[i++].slice(4));
      while (code.length && blank(code.at(-1))) code.pop();
      out.push({ t: "code", lang: "", text: code.join("\n"), line });
      continue;
    }
    let m;
    if ((m = FENCE.exec(l))) {
      const code = [], end = new RegExp(`^ {0,3}${m[2][0] === "`" ? "`" : "~"}{${m[2].length},}[ \\t]*$`);
      for (i += 1; i < src.length && !end.test(src[i]); i++) code.push(src[i].replace(new RegExp(`^ {0,${m[1].length}}`), ""));
      i += 1;
      out.push({ t: "code", lang: plainOf(m[3]).split(/\s/)[0], text: code.join("\n"), line });
      continue;
    }
    if ((m = ATX.exec(l))) { out.push({ t: "h", level: m[1].length, text: (m[2] ?? "").trim(), line }); i += 1; continue; }
    if (HR.test(l)) { out.push({ t: "hr", line }); i += 1; continue; }
    if (QUOTE.test(l)) {
      const kids = []; let fence = null;
      for (; i < src.length; i++) {
        if (QUOTE.test(src[i])) { const s = src[i].replace(QUOTE, ""); kids.push(s); const f = FENCE.exec(s); if (fence) { if (f && f[2][0] === fence) fence = null; } else if (f) fence = f[2][0]; } else if (!blank(src[i]) && kids.length && !blank(kids.at(-1)) && !fence && !begins(src[i]) && !/^ {4}|^ {0,3}#/.test(kids.at(-1)) && !HR.test(kids.at(-1))) kids.push(src[i].trimStart()); else break;
      }
      out.push({ t: "quote", kids: blocks(kids, refs, line), line });
      continue;
    }
    if ((m = ITEM.exec(l))) { i = list(src, i, m, out, refs, from); continue; }
    if (HTML_BLOCK.test(l) || TAG.test(l)) {
      const raw = [], own = /^ {0,3}<(?:(!--)|(script|pre|style|textarea)(?=[\s>]|$)|(\?)|(!\[CDATA\[)|(![a-z]))/i.exec(l);
      const end = !own ? null : own[1] ? /-->/ : own[2] ? /<\/(?:script|pre|style|textarea)>/i : own[3] ? /\?>/ : own[4] ? /\]\]>/ : />/;
      for (; i < src.length; i++) { if (!end && blank(src[i])) break; raw.push(src[i]); if (end?.test(src[i])) { i += 1; break; } }
      out.push({ t: "html", text: raw.join("\n"), line });
      continue;
    }
    if (l.includes("|") && src[i + 1] !== undefined && RULE.test(src[i + 1]) && /[|:]|-{2}/.test(src[i + 1]) && cellsOf(l).length === cellsOf(src[i + 1]).length) {
      const head = cellsOf(l), align = cellsOf(src[i + 1]).map((c) => (/^:-*:$/.test(c) ? "center" : c.startsWith(":") ? "left" : c.endsWith(":") ? "right" : "")), rows = [];
      for (i += 2; i < src.length && !blank(src[i]) && !begins(src[i]); i++) { const c = cellsOf(src[i]); rows.push(head.map((_, k) => c[k] ?? "")); }
      out.push({ t: "table", head, align, rows, line });
      continue;
    }
    // ── a paragraph, a heading with a line under it, or the address of a link
    const p = [l.trimStart()];
    let done = false;
    for (i += 1; i < src.length && !blank(src[i]); i++) {
      const u = /^ {0,3}(=+|-+)[ \t]*$/.exec(src[i]);
      if (u) { const left = defs(p.join("\n"), refs); if (left.trim()) { out.push({ t: "h", level: u[1][0] === "=" ? 1 : 2, text: left.trim(), line }); done = true; i += 1; break; } }
      if (begins(src[i])) break;
      if (src[i].includes("|") && src[i + 1] !== undefined && RULE.test(src[i + 1]) && src[i + 1].includes("|") && cellsOf(src[i]).length === cellsOf(src[i + 1]).length) break;
      p.push(src[i].trimStart());
    }
    if (done) continue;
    const left = defs(p.join("\n"), refs);
    if (left.trim()) out.push({ t: "p", text: left.trimEnd(), line });
  }
  return out;
}

function list(src, i, m, out, refs, from) {
  const kind = m[4] ?? m[2], node = { t: "list", ordered: !!m[3], start: m[3] ? Number(m[3]) : 1, items: [], loose: false, line: from + i };
  let gap = false;
  while (i < src.length) {
    const h = ITEM.exec(src[i]);
    if (!h || (h[4] ?? h[2]) !== kind || HR.test(src[i])) break;
    if (gap) node.loose = true;
    const rest = src[i].slice(h[0].length), wide = !rest.trim() ? h[1].length + h[2].length + 1 : h[5].length > 4 ? h[1].length + h[2].length + 1 : h[0].length;
    const lines = [src[i].slice(wide)], at = from + i;
    let fence = FENCE.exec(lines[0])?.[2][0] ?? null, inner = false;
    gap = false;
    for (i += 1; i < src.length; i++) {
      const s = src[i];
      if (blank(s)) { if (lines.length === 1 && blank(lines[0])) { gap = true; i += 1; break; } gap = true; lines.push(""); continue; }
      if (/^ */.exec(s)[0].length >= wide) { if (gap) inner = true; gap = false; const c = s.slice(wide); const f = FENCE.exec(c); if (fence) { if (f && f[2][0] === fence) fence = null; } else if (f) fence = f[2][0]; lines.push(c); continue; }
      if (!gap && !fence && !begins(s) && !ITEM.test(s) && !blank(lines.at(-1)) && !/^ {0,3}#/.test(lines.at(-1)) && !HR.test(lines.at(-1))) { lines.push(s.trimStart()); continue; }
      break;
    }
    while (lines.length && blank(lines.at(-1))) lines.pop();
    const task = /^\[([ xX])\][ \t]+(?=\S)/.exec(lines[0] ?? "");
    if (task) lines[0] = lines[0].slice(task[0].length);
    const kids = blocks(lines, refs, at);
    // an empty line between two blocks of an item makes the list wide; one inside a nested list does not
    if (inner && kids.length > 1) { const ends = lines.map((x, k) => (blank(x) ? k : -1)).filter((k) => k >= 0); if (kids.slice(1).some((k) => ends.includes(k.line - at - 1))) node.loose = true; }
    node.items.push({ kids, task: task ? task[1] !== " " : null });
    while (i < src.length && blank(src[i])) { gap = true; i += 1; }
  }
  out.push(node);
  return i;
}

const key = (s) => s.trim().replace(/\s+/g, " ").toLowerCase().toUpperCase();
function defs(text, refs) {
  let t = text;
  for (let m; (m = /^\[((?:[^[\]\\]|\\.)+)\]:[ \t]*\n?[ \t]*(<[^<>\n]*>|[^\s<]\S*)(?:(?:[ \t]+|[ \t]*\n[ \t]*)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^()\\]|\\.)*\)))?[ \t]*(?:\n|$)/.exec(t));) {
    if (!m[1].trim()) break;
    refs[`\0${key(m[1])}`] ??= { href: plainOf(m[2].replace(/^<(.*)>$/, "$1")), title: m[3] ? plainOf(m[3].slice(1, -1)) : null };
    t = t.slice(m[0].length);
  }
  return t;
}

export function readMarkdown(text) {
  const refs = {};
  const src = text.replace(/^---\n[\s\S]*?\n---(?:\n|$)/, "").replace(/\r\n?/g, "\n").replace(/\0/g, "\ufffd").split("\n").map(tabs);
  return { kids: blocks(src, refs), refs };
}

// ── Inside a line ──────────────────────────────────────────────
const SIGNS = /\\([!-/:-@[-`{-~])/g;
const plainOf = (s) => decodeEntities(s.replace(SIGNS, (_, c) => `&#${c.charCodeAt(0)};`));
const address = (s) => { try { return encodeURI(s).replace(/%25(?=[0-9a-f]{2})/gi, "%"); } catch { return s; } };
const PUNCT = /[\p{P}\p{S}]/u;

/** Inline Markdown as a list of { k: "text" | "em" | "strong" | "del" | "code" | "a" | "img" | "html" | "br", … } */
export function inline(src, refs = {}, inLink = false) {
  const out = [], marks = [], opens = [];
  let broken = false; // the line before ended with two spaces
  const text = (s) => { const l = out.at(-1); if (l?.k === "text" && !l.mark) l.v += s; else out.push({ k: "text", v: s }); };
  for (let i = 0; i < src.length;) {
    const c = src[i], rest = src.slice(i, i + 2200);
    let m;
    if (c === "\\") { if (src[i + 1] === "\n") { out.push({ k: "br" }); i += 2; while (src[i] === " ") i += 1; } else if (/[!-/:-@[-`{-~]/.test(src[i + 1] ?? "")) { text(src[i + 1]); i += 2; } else { text("\\"); i += 1; } continue; }
    if (c === "`") {
      const run = /^`+/.exec(src.slice(i))[0], re = /`+/g; re.lastIndex = i + run.length;
      let e; while ((e = re.exec(src)) && e[0].length !== run.length);
      if (e) { let v = src.slice(i + run.length, e.index).replace(/\n/g, " "); if (/^ .* $/.test(v) && v.trim()) v = v.slice(1, -1); out.push({ k: "code", v }); i = e.index + run.length; } else { text(run); i += run.length; }
      continue;
    }
    if (c === "<") {
      if ((m = /^<([a-z][a-z0-9+.-]{1,31}:[^\s<>]*)>/i.exec(rest))) { out.push({ k: "a", href: m[1], kids: [{ k: "text", v: m[1] }] }); i += m[0].length; continue; }
      if ((m = /^<([\w.!#$%&'*+/=?^`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*)>/i.exec(rest))) { out.push({ k: "a", href: `mailto:${m[1]}`, kids: [{ k: "text", v: m[1] }] }); i += m[0].length; continue; }
      if ((m = /^<(?:[a-z][a-z0-9-]*(?:\s+[a-z_:][\w:.-]*(?:\s*=\s*(?:[^\s"'=<>`]+|"[^"]*"|'[^']*'))?)*\s*\/?|\/[a-z][a-z0-9-]*\s*|!--(?:(?!-->)[\s\S])*--|\?(?:(?!\?>)[\s\S])*\?|![a-z][^>]*)>/i.exec(rest))) { out.push({ k: "html", v: m[0] }); i += m[0].length; continue; }
      text("<"); i += 1; continue;
    }
    if (c === "&") { m = /^&(?:#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,31});/i.exec(rest); if (m) { text(decodeEntities(m[0])); i += m[0].length; } else { text("&"); i += 1; } continue; }
    if (c === "\n") { if (broken) out.push({ k: "br" }); else text("\n"); broken = false; i += 1; while (src[i] === " ") i += 1; continue; }
    if (c === "*" || c === "_" || (c === "~" && /^~{1,2}(?!~)/.test(rest) && src[i - 1] !== "~")) {
      let n = 1; while (src[i + n] === c) n += 1;
      const before = i ? String.fromCodePoint(src.codePointAt(i - (/[\udc00-\udfff]/.test(src[i - 1]) ? 2 : 1))) : " ", after = i + n < src.length ? String.fromCodePoint(src.codePointAt(i + n)) : " ";
      const left = !/\s/.test(after) && (!PUNCT.test(after) || /\s/.test(before) || PUNCT.test(before)), right = !/\s/.test(before) && (!PUNCT.test(before) || /\s/.test(after) || PUNCT.test(after));
      const node = { k: "text", v: c.repeat(n), mark: c, n, was: n, open: c === "_" ? left && (!right || PUNCT.test(before)) : left, close: c === "_" ? right && (!left || PUNCT.test(after)) : right };
      out.push(node); marks.push(node); i += n; continue;
    }
    if (c === "!" && src[i + 1] === "[") { const node = { k: "text", v: "![", mark: "[" }; out.push(node); opens.push({ node, img: true, at: i + 2, marks: marks.length }); i += 2; continue; }
    if (c === "[") { const node = { k: "text", v: "[", mark: "[" }; out.push(node); opens.push({ node, at: i + 1, marks: marks.length }); i += 1; continue; }
    if (c === "]") {
      const o = opens.pop();
      if (!o || o.off) { text("]"); i += 1; continue; }
      let to = null, end = i + 1;
      if ((m = /^\([ \t\n]*(?:<((?:[^<>\n\\]|\\.)*)>|((?:[^\s()\\\x00-\x1f]|\\.|\((?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))*\))*))(?:[ \t\n]+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\((?:[^()\\]|\\.)*\)))?[ \t\n]*\)/.exec(src.slice(i + 1, i + 4000))) && !(m[1] === undefined && m[2].startsWith("<"))) { to = { href: plainOf(m[1] ?? m[2] ?? ""), title: m[3] ? plainOf(m[3].slice(1, -1)) : null }; end += m[0].length; }
      else {
        const label = /^\[((?:[^[\]\\]|\\.)*)\]/.exec(src.slice(i + 1, i + 1100));
        to = refs[`\0${key(label && label[1].trim() ? label[1] : src.slice(o.at, i))}`] ?? null;
        if (to && label) end += label[0].length;
      }
      if (!to) { text("]"); i += 1; continue; }
      const at = out.indexOf(o.node), kids = out.splice(at + 1);
      out.pop();
      pair(marks.splice(o.marks), kids);
      out.push(o.img ? { k: "img", src: to.href, title: to.title, alt: kids } : { k: "a", href: to.href, title: to.title, kids });
      if (!o.img) for (const x of opens) if (!x.img) x.off = true; // no link inside a link
      i = end; continue;
    }
    if (!inLink && !opens.length && (c === "h" || c === "w") && !/[\p{L}\p{N}_/]/u.test(src[i - 1] ?? " ") && (m = /^(?:https?:\/\/|www\.)[^\s<]+/.exec(rest))) {
      let s = m[0];
      for (;;) { if (/[?!.,:*_~'"]$/.test(s) || (s.endsWith(")") && s.split(")").length > s.split("(").length)) s = s.slice(0, -1); else break; }
      if (/^(?:https?:\/\/)?[^/?#]*\w\.\w|^https?:\/\/localhost/.test(s)) { out.push({ k: "a", href: s.startsWith("w") ? `http://${s}` : s, kids: [{ k: "text", v: s }] }); i += s.length; continue; }
    }
    const plain = /^[^\\`<&\n*_~![\]hw]+|^[\s\S]/u.exec(rest)[0];
    i += plain.length;
    // Looked at here, in the last piece of a line. Looking at the text so far gets slow in a long paragraph.
    if (src[i] === "\n") { const end = plain.replace(/ +$/, ""); broken = plain.length - end.length > 1; text(broken ? end.trimEnd() : end); } else text(plain);
  }
  pair(marks, out);
  return out.filter((x) => x.k !== "text" || x.v);
}

/** Pairs of * _ ~ become emphasis, by the rules of CommonMark. */
function pair(marks, out) {
  let from = 0; // everything before this place is done
  for (let c = 0; c < marks.length; c++) {
    const close = marks[c];
    while (close.close && close.n > 0) {
      let o = c - 1;
      for (; o >= 0; o--) {
        const x = marks[o];
        if (!x.n || !x.open || x.mark !== close.mark) continue;
        if (x.mark === "~" ? x.was === close.was : !((x.close || close.open) && (x.was + close.was) % 3 === 0 && (x.was % 3 || close.was % 3))) break;
      }
      if (o < 0) break;
      const open = marks[o], n = open.mark === "~" ? open.n : open.n >= 2 && close.n >= 2 ? 2 : 1;
      for (let k = o + 1; k < c; k++) marks[k].n = 0;
      const b = out.indexOf(close, from), a = out.lastIndexOf(open, b);
      from = a;
      out.splice(a + 1, b - a - 1, { k: open.mark === "~" ? "del" : n === 2 ? "strong" : "em", kids: out.slice(a + 1, b) });
      for (const x of [open, close]) { x.n -= n; x.v = x.v.slice(n); }
    }
  }
}

export const wordsOf = (list) => list.map((x) => (x.k === "br" ? "\n" : x.k === "html" ? "" : x.k === "img" ? wordsOf(x.alt) : x.kids ? wordsOf(x.kids) : x.v)).join("");
const attr = escapeHtml;
const spanHtml = (list) => list.map((x) => ({
  text: () => escapeHtml(x.v), code: () => `<code>${escapeHtml(x.v)}</code>`, em: () => `<em>${spanHtml(x.kids)}</em>`, strong: () => `<strong>${spanHtml(x.kids)}</strong>`, del: () => `<del>${spanHtml(x.kids)}</del>`, br: () => "<br>\n", html: () => x.v,
  a: () => `<a href="${attr(address(x.href))}"${x.title != null ? ` title="${attr(x.title)}"` : ""}>${spanHtml(x.kids)}</a>`,
  img: () => `<img src="${attr(address(x.src))}" alt="${attr(wordsOf(x.alt))}"${x.title != null ? ` title="${attr(x.title)}"` : ""}>`,
})[x.k]()).join("");

/** An address that runs code or brings a whole page along when it is pressed. Browsers skip the spaces and line ends in it. */
export const runs = (href) => /^(?:javascript|vbscript|data):/i.test(href.replace(/[\u0000-\u0020\u007f-\u009f]+/g, ""));
/** Without such links: their words stay. `seen` counts them and says whether code came along as HTML. */
const tame = (list, seen) => list.flatMap((x) => {
  if (x.k === "html" && CODE.test(x.v)) seen.code = true;
  if (x.k === "a" && runs(x.href)) { seen.links++; return tame(x.kids, seen); }
  if (x.k === "img" && runs(x.src) && !/^\s*data:image\//i.test(x.src)) { seen.links++; return [{ k: "text", v: wordsOf(x.alt) }]; }
  return x.kids ? [{ ...x, kids: tame(x.kids, seen) }] : [x];
});
const CODE = /<(?:script|iframe|object|embed)\b|\son\w+\s*=|(?:java|vb)script:/i;

/** The name of a heading in an address, as GitHub makes it. */
export function anchors() {
  const seen = new Map();
  return (words) => {
    const s = words.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "").replace(/ /g, "-"), n = seen.get(s) ?? 0;
    seen.set(s, n + 1);
    return n ? `${s}-${n}` : s;
  };
}

/** `at` puts a mark before that block, for the preview. `seen` is told what was taken out. */
export function markdownToHtmlText(text, { ids = false, at = -1, seen = {} } = {}) {
  Object.assign(seen, { links: 0, code: false });
  const { kids, refs } = readMarkdown(text), name = anchors(), say = (s) => spanHtml(tame(inline(s, refs), seen));
  const all = (list, tight) => list.map((b) => one(b, tight)).join("\n");
  const one = (b, tight) => ({
    p: () => (tight ? say(b.text) : `<p>${say(b.text)}</p>`), h: () => `<h${b.level}${ids ? ` id="${attr(name(wordsOf(inline(b.text, refs))))}"` : ""}>${say(b.text)}</h${b.level}>`, hr: () => "<hr>", html: () => { if (CODE.test(b.text)) seen.code = true; return b.text; },
    code: () => `<pre><code${b.lang ? ` class="language-${attr(b.lang)}"` : ""}>${escapeHtml(b.text)}${b.text ? "\n" : ""}</code></pre>`,
    quote: () => `<blockquote>\n${all(b.kids)}${b.kids.length ? "\n" : ""}</blockquote>`,
    list: () => { const tag = b.ordered ? "ol" : "ul"; return `<${tag}${b.ordered && b.start !== 1 ? ` start="${b.start}"` : ""}>\n${b.items.map((it) => { const box = it.task === null ? "" : `<input type="checkbox" disabled${it.task ? " checked" : ""}> `, tightNow = !b.loose; let inner = all(it.kids, tightNow); if (box) inner = inner.startsWith("<p>") ? inner.replace("<p>", `<p>${box}`) : box + inner; const wide = it.kids.length && !(tightNow && it.kids[0].t === "p"); return `<li>${wide ? "\n" : ""}${inner}${it.kids.length && !(tightNow && it.kids.at(-1).t === "p") ? "\n" : ""}</li>`; }).join("\n")}\n</${tag}>`; },
    table: () => { const cell = (tag, c, k) => `<${tag}${b.align[k] ? ` align="${b.align[k]}"` : ""}>${say(c)}</${tag}>`, row = (tag, r) => `<tr>\n${r.map((c, k) => cell(tag, c, k)).join("\n")}\n</tr>`; return `<table>\n<thead>\n${row("th", b.head)}\n</thead>${b.rows.length ? `\n<tbody>\n${b.rows.map((r) => row("td", r)).join("\n")}\n</tbody>` : ""}\n</table>`; },
  })[b.t]();
  return at < 0 ? all(kids) : kids.map((b, i) => (i === at ? '<i class="here"></i>' : "") + one(b)).join("\n");
}
