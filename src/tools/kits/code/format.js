// HTML, CSS, XML and SQL with clean lines, or as small as spaces allow. None of
// it renames, reorders or shortens anything: only what is never shown changes.
import { problem } from "../../problem.js";
import { count, lineAt, show, utf8 } from "./common.js";
import { parseCss, slashes, writeCss } from "./css-text.js";
import { SILENT, blank, isText, parseMarkup, squeeze, standsAlone, unseen } from "./markup.js";
import { tidySql } from "./sql-text.js";

// Servers send text compressed, so that is what a visitor saves
const zipped = async (s) => (await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()).byteLength;
async function smaller(a, b) {
  const list = [["The file", utf8(a).length, utf8(b).length]];
  if (typeof CompressionStream === "function") list.push(["Sent with gzip", await zipped(a), await zipped(b)]);
  return show("Shrink", { list });
}
const INDENT = { id: "indent", label: "Indent with", type: "choice", options: [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"]] };
const pad = (v) => (v === "tab" ? "\t" : " ".repeat(Number(v)));
const WIDTH = 100;
const GAP = "\0"; // a space that may become a line end

// ── HTML ───────────────────────────────────────────────────────
const openTag = (n) => `<${n.name}${n.attrs.map((a) => ` ${a[2]}`).join("")}${n.self ? (n.svg ? "/>" : " />") : ">"}`;
const kept = (n, small) => !small || n.tag !== "#comment" || /^<!--(\[if|<!|!|#)/i.test(n.text);

// Between two Chinese or Japanese characters, or beside a <wbr>, some browsers show
// a space but no line end. There the one never becomes the other.
const LINE = "\x01", WIDE = /[\u200b\u2e80-\u9fff\uf900-\ufaff\ufe30-\ufe4f\uff01-\uff60\uffe0-\uffe6\u{20000}-\u{3ffff}]/u;
const plain = (s) => s.replaceAll(GAP, " ").replaceAll(LINE, "\n");
const lastOf = (s) => { const t = s.replace(/[ \t\n\r\f]+$/, ""); return t ? [...t.slice(-2)].at(-1) : ""; };
const firstOf = (s) => String.fromCodePoint(s.trimStart().codePointAt(0) ?? 32).trim();
function beside(n, parent, way) {
  if (n.tag === "wbr") return "\u200b";
  if (isText(n)) return way < 0 ? lastOf(n.text) : firstOf(n.text);
  if (way && n.children) for (const c of way < 0 ? [...n.children].reverse() : n.children) { const got = beside(c, n, way); if (got) return got; }
  return "";
}
const places = new WeakMap();
function spaced(n, parent) {
  if (parent && !places.has(parent)) places.set(parent, new Map(parent.children.map((c, i) => [c, i])));
  const at = places.get(parent)?.get(n) ?? 0, near = [-1, 1].map((d) => parent?.children[at + d]).map((x) => (x && !standsAlone(x, parent) ? x : null));
  if (!WIDE.test(n.text) && !near.some((x) => x?.tag === "wbr")) return squeeze(n.text).replace(/ /g, GAP);
  const bits = n.text.split(/([ \t\n\r\f]+)/);
  return bits.map((bit, i) => {
    if (i % 2 === 0) return bit;
    const a = bits[i - 1] ? lastOf(bits[i - 1]) : near[0] ? beside(near[0], parent, -1) : "", b = bits[i + 1] ? firstOf(bits[i + 1]) : near[1] ? beside(near[1], parent, 1) : "";
    return a && b && (a === "\u200b" || b === "\u200b" || (WIDE.test(a) && WIDE.test(b))) ? (bit.includes("\n") ? LINE : " ") : GAP;
  }).join("");
}

/** Without the spaces at its end, or at its start. */
const cutEnd = (s) => (s.endsWith(GAP) ? s.replace(/\0+$/, "") : s), cutStart = (s) => (s.startsWith(GAP) ? s.replace(/^\0+/, "") : s);

function writer(src, { small, step, css }) {
  const known = new Map(); // an element is asked for its text by everything around it
  const inline = (n, parent) => { if (!known.has(n)) known.set(n, inlineOf(n, parent)); return known.get(n); };
  const inlineOf = (n, parent) => {
    if (isText(n)) return n.raw ? n.text : spaced(n, parent);
    if (n.tag.startsWith("#")) return kept(n, small) ? n.text : "";
    if (n.tag === "pre" || n.tag === "textarea") return openTag(n) + src.slice(...n.inner) + (n.closeRaw ?? "");
    const raw = n.children[0]?.tag === "#raw" ? n.children[0].text : null;
    if (raw != null) return openTag(n) + (small && css && n.tag === "style" ? css(raw) : raw) + (n.closeRaw ?? "");
    const loose = ["svg", "select", "button", "picture", "video", "audio"].includes(n.tag) || standsAlone(n, parent);
    let s = content(n);
    if (loose) s = cutStart(cutEnd(s));
    return openTag(n) + s + (n.closeRaw ?? "");
  };
  /** The children in one piece; spaces beside blocks are gone, the others are GAP. */
  const content = (n) => {
    const out = [];
    let edge = false, gap = false; // the last piece was a block; it ends with a space
    for (const c of n.children) {
      const alone = standsAlone(c, n);
      let part = inline(c, n);
      if (alone) { while (out.length) { const t = cutEnd(out.pop()); if (t) { out.push(t); break; } } gap = false; }
      if (gap || (edge && !alone)) part = cutStart(part);
      if (!part) continue;
      out.push(part);
      edge = alone;
      gap = part.endsWith(GAP);
    }
    return out.join("");
  };
  const fill = (s, before) => { // long lines end where a space was
    const rows = [];
    let row = "";
    for (const word of s.split(GAP).flatMap((w) => w.split(LINE).flatMap((x, i) => (i ? [LINE, x] : [x])))) {
      if (word === LINE) { if (row) rows.push(row); row = ""; continue; }
      if (row && before.length + row.length + 1 + word.split("\n")[0].length > WIDTH) { rows.push(row); row = word; } else row = row ? `${row} ${word}` : word; }
    if (row) rows.push(row);
    return rows.map((r) => before + r).join("\n");
  };
  const longTag = (n, before) => { const t = openTag(n); return before.length + t.length <= WIDTH || n.attrs.length < 3 ? t : `<${n.name}\n${n.attrs.map((a) => `${before}${step}${a[2]}`).join("\n")}\n${before}${n.self ? "/>" : ">"}`; };
  const HOLDS = new Set(["button", "select", "svg", "picture", "video", "audio"]); // boxes: spaces just inside them are not shown
  /** An element that may stand on lines of its own. */
  const block = (n, parent, before) => {
    if (n.tag.startsWith("#")) return before + n.text;
    const one = plain(n.closeRaw ? inline(n, parent) : cutEnd(inline(n, parent)));
    if (n.tag === "pre" || n.tag === "textarea" || n.children[0]?.tag === "#raw" || n.void) return before + (n.void ? longTag(n, before) : one);
    const deep = n.children.some((c) => standsAlone(c, n));
    if (!deep && before.length + one.length <= WIDTH && !one.includes("\n")) return before + one;
    if (deep && n.children.every((c) => (isText(c) && blank(c.text)) || c.tag.startsWith("#"))) return before + one;
    const flat = ["html"].includes(n.tag);
    const inside = lines(n, flat ? before : before + step);
    return `${before}${longTag(n, before)}${inside ? `\n${inside}\n${before}` : ""}${n.closeRaw ?? ""}`;
  };
  /** The children on lines: blocks each on their own, runs of the rest filled. */
  const lines = (n, before) => {
    const rows = [], open = (next) => !next || standsAlone(next, n) || (isText(next) && /^[ \t\n\r\f]/.test(next.text));
    let run = [], gap = true; // nothing yet, or it ends with a space
    const end = () => { const s = cutStart(cutEnd(run.join(""))); if (s) rows.push(fill(s, before)); run = []; gap = true; };
    n.children.forEach((c, i) => {
      if (standsAlone(c, n)) { end(); rows.push(block(c, n, before)); return; }
      const after = open(n.children[i + 1]);
      if (c.tag === "noscript" || unseen(c) ? gap && after : SILENT.has(c.tag) || c.tag === "#comment" ? gap || after : gap && after && HOLDS.has(c.tag) && inline(c, n).length + before.length > WIDTH) { end(); rows.push(block(c, n, before)); return; }
      const part = gap && run.length ? cutStart(inline(c, n)) : inline(c, n);
      if (part) { run.push(part); gap = part.endsWith(GAP); }
    });
    end();
    return rows.filter(Boolean).join("\n");
  };
  return { lines, content };
}
const SAMPLE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tea</title><link rel="stylesheet" href="tea.css"></head><body><header><h1>Tea <em>and</em> biscuits</h1><nav><ul><li><a href="/">Home</a><li><a href="/green">Green</a></ul></nav></header><!-- the list --><main><p>Water at 80 degrees, <b>three</b> minutes.</p><pre>1 cup
  2 spoons</pre></main></body></html>`;
const htmlInput = { demo: true, label: "HTML", sample: SAMPLE, mono: true };
export const formatHtml = {
  kind: "text", input: htmlInput, fields: [INDENT],
  output: { label: "Tidy", file: "page.html", lang: "html", type: "text/html" },
  run(text, { indent }) {
    const { root, notes } = parseMarkup(text);
    const out = writer(text, { step: pad(indent) }).lines(root, "");
    return { text: `${out}\n`, stats: [["Lines", count(out.split("\n").length)]], note: notes[0] ?? "Line ends are only added where a browser ignores them. Scripts, styles and pre stay as they are." };
  },
};
export const minifyHtml = {
  kind: "text", input: htmlInput, fields: [{ id: "css", label: "Styles inside the page too", type: "switch", default: true }],
  output: { label: "Smaller", file: "page.min.html", lang: "html", type: "text/html" },
  async run(text, { css }) {
    const { root, notes } = parseMarkup(text);
    const shrink = (s) => { try { return writeCss(parseCss(s), { small: true }); } catch { return s; } };
    const out = plain(writer(text, { small: true, css: css ? shrink : null }).content(root).replace(/^\0+|\0+$/g, ""));
    return { text: out, picture: await smaller(text, out), note: notes[0] ?? "Spaces and comments go, nothing else. If your CSS sets white-space: pre on an element, check that place." };
  },
};

// ── CSS ────────────────────────────────────────────────────────
const cssInput = { demo: true, label: "CSS", sample: "/* Buttons */\n.button,a.button:hover{color:#fff;background:linear-gradient(90deg,#f6b23c,#f43f5e);border-radius:12px;padding:.5rem 1rem}\n@media (min-width:640px){.button>svg{width:calc(1em + 2px)}.grid{display:grid;grid-template-columns:repeat(3,1fr)}}", mono: true, accept: ".css,text/css" };
export const formatCss = {
  kind: "text", input: cssInput, fields: [INDENT],
  output: { label: "Tidy", file: "style.css", lang: "css", type: "text/css" },
  run: (text, { indent }) => { const tree = parseCss(text); let rules = 0; const see = (l) => l.forEach((n) => { if (n.kind === "rule") { rules += 1; see(n.inside); } }); see(tree); return { text: writeCss(tree, { indent: pad(indent) }), stats: [["Rules", count(rules)], ["Size", `${count(utf8(text).length)} bytes`]], note: slashes(text) || undefined }; },
};
export const minifyCss = {
  kind: "text", input: cssInput, fields: [{ id: "stay", label: "Keep comments that start with /*!", type: "switch", default: true }],
  output: { label: "Smaller", file: "style.min.css", lang: "css", type: "text/css" },
  async run(text, { stay }) { const out = writeCss(parseCss(text), { small: true, stay }); return { text: out, picture: await smaller(text, out), note: slashes(text) || "Only spaces, comments and the last semicolons go. Colours, numbers and the order stay as you wrote them." }; },
};

// ── XML ────────────────────────────────────────────────────────
const XML = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE(?:[^[>"']|"[^"]*"|'[^']*'|\[[\s\S]*?\]\s*(?=>))*>|<\/?[^\s<>/!?=]+(?:\s+[^\s=<>/]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*\/?>|[^<]+|</g;
const XML_NAME = /^[\p{L}_:][\p{L}\p{N}\p{M}_:.\-·]*$/u;
const DECLARED = /^<\?xml\s+version\s*=\s*(["'])1\.\d\1(?:\s+encoding\s*=\s*(["'])[A-Za-z][\w.-]*\2)?(?:\s+standalone\s*=\s*(["'])(?:yes|no)\3)?\s*\?>$/;
export function parseXml(src) {
  const root = { name: "", inside: [] }, stack = [root];
  let at = 0, line = 1, end = src.indexOf("\n"); // the line of an element, counted along the way
  const lineHere = () => { while (end >= 0 && end < at) { line += 1; end = src.indexOf("\n", end + 1); } return line; };
  const wrong = (text, to = at + 1) => problem(`Line ${lineAt(src, at)}: ${text}`, [at, to]);
  const own = /<!ENTITY\s|<!DOCTYPE[^>[]*\b(?:SYSTEM|PUBLIC)\b/.test(src); // names of its own, which only a reader of that DTD knows
  const signs = (s) => {
    const amp = /&(?!(?:[\p{L}_:][\p{L}\p{N}_:.-]*|#\d+|#x[\da-fA-F]+);)/u.exec(s);
    if (amp) { at += amp.index; wrong("a & by itself. It is written &amp; in XML."); }
    const odd = own ? null : /&(?!(?:amp|lt|gt|quot|apos);)([^#;][^;]*);/.exec(s);
    if (odd) { at += odd.index; wrong(`XML does not know &${odd[1]};. It only has &amp; &lt; &gt; &quot; and &apos;. Write the letter itself, or its number such as &#233;.`, at + odd[0].length); }
    for (const n of s.matchAll(/&#(x[\da-fA-F]+|\d+);/g)) { const c = Number(n[1][0] === "x" ? `0${n[1]}` : n[1]); if (!(c === 9 || c === 10 || c === 13 || (c >= 32 && c < 0xd800) || (c >= 0xe000 && c < 0xfffe) || (c >= 0x10000 && c <= 0x10ffff))) { at += n.index; wrong(`${n[0]} is no character that XML allows.`, at + n[0].length); } }
    const zero = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.exec(s); // eslint-disable-line no-control-regex
    if (zero) { at += zero.index; wrong(`a control character (U+${zero[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}) that XML does not allow.`); }
  };
  for (const m of src.matchAll(XML)) {
    const t = m[0], here = stack.at(-1);
    at = m.index;
    if (t === "<") {
      const rest = src.slice(at, at + 40).split("\n")[0];
      if (rest.startsWith("<!--")) wrong("this comment is never closed with -->.");
      if (/^<[^\s<>/!?=]+(\s[^<>]*)?>?/.test(rest) && /=\s*[^"'\s]/.test(rest)) wrong("the values of attributes need quotes in XML.");
      wrong(`a < that starts no tag. As text it is written &lt;. It says ${rest.slice(0, 24)}`);
    }
    if (t[0] !== "<") {
      signs(t);
      const shut = t.indexOf("]]>"); if (shut >= 0) { at += shut; wrong("]]> only ends a CDATA block. As text it is written ]]&gt;.", at + 3); }
      if (stack.length === 1 && !blank(t.replace(/^\ufeff/, ""))) wrong("text outside of the root element.");
      here.inside.push({ text: t });
      continue;
    }
    if (/^<[!?]/.test(t)) { if (t.startsWith("<?xml ") && at > 0 && src.slice(0, at) !== "\ufeff") wrong("<?xml has to be the very first thing in the file, without a space or an empty line before it.");
      if (/^<\?xml\s/i.test(t) && !DECLARED.test(t)) wrong("this first line is not right. It is <?xml version=\"1.0\" encoding=\"UTF-8\"?>.", at + t.length);
      if (t.startsWith("<!--") && (/--/.test(t.slice(4, -3)) || t.endsWith("--->"))) wrong("a comment can't have -- in it.", at + t.length);
      if (t.startsWith("<!DOCTYPE") && !/^<!DOCTYPE\s+[\p{L}_:][\p{L}\p{N}_:.-]*\s*(?:$|[[>]|SYSTEM\s|PUBLIC\s)/u.test(t)) wrong("this DOCTYPE is not right. It is <!DOCTYPE and the name of the first element.", at + t.length);
      if (t.startsWith("<!DOCTYPE") && (stack.length > 1 || root.inside.some((n) => n.name || /^<!D/.test(n.mark ?? "")))) wrong("<!DOCTYPE …> stands once, before the first element.", at + t.length);
      if (t.startsWith("<?") && !XML_NAME.test(/^<\?([^\s?]*)/.exec(t)[1])) wrong("after <? comes a name.", at + t.length);
      here.inside.push({ mark: t, data: t.startsWith("<![CDATA[") }); if (t.startsWith("<![") && stack.length === 1) wrong("text outside of the root element."); continue; }
    if (t[1] === "/") {
      const name = t.slice(2, -1).trim();
      if (stack.length === 1) wrong(`</${name}> closes nothing.`, at + t.length);
      if (here.name !== name) wrong(`</${name}> comes while <${here.name}> of line ${here.line} is still open.`, at + t.length);
      stack.pop();
      continue;
    }
    const name = /^<([^\s/>]+)/.exec(t)[1], keys = [...t.matchAll(/\s([^\s=<>/]+)\s*=\s*("[^"]*"|'[^']*')/g)].map((a) => a[1]);
    const twice = keys.find((k, i) => keys.indexOf(k) !== i);
    if (twice) wrong(`<${name}> has the attribute ${twice} twice.`, at + t.length);
    const strange = keys.find((k) => !XML_NAME.test(k)); if (strange) wrong(`${strange} can't be the name of an attribute.`, at + t.length);
    const here0 = at; for (const a of t.matchAll(/=\s*("[^"]*"|'[^']*')/g)) { at = here0 + a.index; signs(a[0]); } at = here0;
    if (!XML_NAME.test(name)) wrong(`${name} can't be the name of an element. A name starts with a letter.`, at + t.length);
    if (stack.length === 1 && root.inside.some((n) => n.name)) wrong(`a second root element, <${name}>. XML has exactly one.`, at + t.length);
    const tag = t.replace(/\s+(?=\/?>$)/, ""), node = { name, line: lineHere(), tag: tag.replace(/\s+([^\s=]+)\s*=\s*("[^"]*"|'[^']*')/g, " $1=$2"), inside: [], keep: /xml:space\s*=\s*["']preserve/.test(t) };
    here.inside.push(node);
    if (!t.endsWith("/>")) stack.push(node); else node.self = true;
    if (stack.length > 1000) wrong("more than 1,000 elements inside each other.");
  }
  if (stack.length > 1) problem(`<${stack.at(-1).name}> of line ${stack.at(-1).line} is never closed.`);
  if (!root.inside.some((n) => n.name)) problem("There is no element in this text. XML starts with a tag such as <list>.");
  return root;
}
const whole = (n) => (n.text ?? n.mark ?? (n.self ? n.tag : `${n.tag}${n.inside.map(whole).join("")}</${n.name}>`));
const lostPrefix = (text) => { const known = new Set(["xml", "xmlns", ...[...text.matchAll(/\sxmlns:([^\s=]+)\s*=/g)].map((m) => m[1])]), bare = text.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, ""), one = [...bare.matchAll(/<([^\s<>/:!?]+):[^\s<>/]+/g)].map((m) => m[1]).find((p) => !known.has(p)); return one ? `It is well formed, but nothing says what ${one}: stands for. Browsers and many programs want xmlns:${one}="…" on an element around it.` : ""; };
export const formatXml = {
  kind: "text",
  input: { demo: true, label: "XML", sample: '<?xml version="1.0"?><menu day="Monday"><dish price="8.50"><name>Soup</name><with>bread &amp; butter</with></dish><dish price="12"><name>Pie</name><note>with <b>lots</b> of cream</note><empty/></dish></menu>', mono: true, accept: ".xml,.svg,.rss,.xsd,.xsl,.xhtml,.plist,text/xml" },
  fields: [{ id: "how", label: "Make it", type: "choice", options: [["tidy", "Easy to read"], ["small", "Small"]] }, { ...INDENT, when: (v) => v.how === "tidy" }],
  output: { label: "XML", file: "data.xml", lang: "xml", type: "application/xml" },
  async run(text, { how, indent }) {
    const root = parseXml(text), step = pad(indent), small = how === "small";
    let elements = 0, deepest = 0;
    const mixed = (n) => n.keep || n.inside.some((c) => (c.text != null && !blank(c.text)) || c.data) || !n.inside.some((c) => c.name);
    const go = (n, deep) => {
      if (n.name) { elements += 1; deepest = Math.max(deepest, deep + 1); }
      const before = small ? "" : step.repeat(deep), end = small ? "" : "\n";
      if (n.mark) return before + n.mark + end;
      if (n.self) return before + n.tag + end;
      if (!n.inside.length) return `${before}${n.tag}</${n.name}>${end}`;
      if (mixed(n)) { const see = (c, d) => { if (c.name) { elements += 1; deepest = Math.max(deepest, d); c.inside.forEach((x) => see(x, d + 1)); } }; n.inside.forEach((c) => see(c, deep + 2)); return before + whole(n) + end; }
      return `${before}${n.tag}${end}${n.inside.filter((c) => c.text == null).map((c) => go(c, deep + 1)).join("")}${before}</${n.name}>${end}`;
    };
    const out = root.inside.filter((c) => c.text == null).map((c) => go(c, 0)).join("");
    return { text: out, stats: [["Elements", count(elements)], ["Levels", count(deepest)]], picture: small ? await smaller(text, out) : undefined, note: lostPrefix(text) || "It is well formed. Text that is mixed with tags was not touched, since spaces count there." };
  },
};

// ── SQL ────────────────────────────────────────────────────────
export const formatSql = {
  kind: "text",
  input: { demo: true, label: "SQL", sample: "select c.name, count(*) as orders, sum(o.total) from customers c left join orders o on o.customer_id = c.id and o.paid = true where c.country in ('IN','DE') and (o.total > 100 or o.gift is not null) group by c.name having count(*) > 2 order by orders desc limit 10;", mono: true, accept: ".sql" },
  fields: [{ id: "caps", label: "Keywords", type: "choice", options: [["upper", "SELECT"], ["lower", "select"], ["keep", "As they are"]] }, INDENT],
  output: { label: "Tidy", file: "query.sql", lang: "sql" },
  run: (text, { caps, indent }) => tidySql(text, { caps, step: pad(indent) }),
};
