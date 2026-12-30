// XML and JSON. A small reader of its own, so that it works in a worker and can
// say where a mistake is. An attribute gets an @ in front, text next to other
// things is "#text", and what is there twice becomes a list.
import { problem } from "../../problem.js";
import { checkJson, placeOf, readTree, writeTree } from "./json-text.js";
import { count, slow, tooLong } from "./slow.js";

const ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const NAME = /[\p{L}_:][\p{L}\p{N}\p{M}_:.\u00b7-]*/uy;

/** { name, attrs: [[name, value]], kids: [node or text] } of the outermost element. */
export function readXml(source) {
  const text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source, off = source.length - text.length;
  let i = 0;
  const fail = (words, at = i, to = at + 1) => { const p = placeOf(text, at); problem(`Line ${p.line}, column ${p.column}: ${words}`, [at + off, to + off]); };
  const decode = (t, at, s = t.includes("\r") ? t.replace(/\r\n?/g, "\n") : t) => (s.includes("&") ? s.replace(/&(?:(#x[\da-f]+|#\d+|[\w.-]+);)?/gi, (all, e, k) => {
    if (!e) fail("a single & has to be written as &amp;.", at + k);
    if (e[0] === "#") { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); if (!(n > 0 && n <= 0x10ffff) || (n >= 0xd800 && n < 0xe000)) fail(`${all} is not a sign.`, at + k); return String.fromCodePoint(n); }
    if (!(e in ENTITY)) fail(`${all} is not known in XML. Write the sign itself, or its number like &#160;.`, at + k, at + k + all.length);
    return ENTITY[e];
  }) : s);
  const name = (what) => { NAME.lastIndex = i; const m = NAME.exec(text); if (!m) fail(`${what} is missing here, or it begins with a sign that is not allowed.`); i += m[0].length; return m[0]; };
  const space = () => { const from = i; while (/\s/.test(text[i] ?? "")) i++; return i > from; };
  const jump = (end, words) => { const e = text.indexOf(end, i); if (e < 0) fail(words); i = e + end.length; };

  const top = { name: "", attrs: [], kids: [] }, open = [top];
  while (i < text.length) {
    const now = open[open.length - 1];
    if (text[i] !== "<") {
      const e = text.indexOf("<", i), end = e < 0 ? text.length : e, s = text.slice(i, end);
      if (now === top) { if (s.trim()) { i += s.search(/\S/); fail(top.kids.length ? "text behind the last element does not belong here." : "XML begins with an element in <…>, not with text."); } } else now.kids.push(decode(s, i));
      i = end;
      continue;
    }
    if (text.startsWith("<!--", i)) { if (/^-?>/.test(text.slice(i + 4, i + 6))) fail("this comment is not written properly. It begins with <!-- and ends with -->."); i += 4; jump("-->", "this comment is never closed."); continue; }
    if (text.startsWith("<![CDATA[", i)) { const from = i + 9; if (now === top) fail("text outside of an element does not belong here."); jump("]]>", "this CDATA is never closed."); now.kids.push({ raw: text.slice(from, i - 3) }); continue; }
    if (text.startsWith("<?", i)) { jump("?>", "this <? is never closed."); continue; }
    if (/^<!DOCTYPE/i.test(text.slice(i, i + 9))) {
      const from = i; let deep = 0;
      for (; i < text.length; i++) { const c = text[i]; if (c === '"' || c === "'") { const e = text.indexOf(c, i + 1); if (e < 0) fail("this DOCTYPE is never closed.", from); i = e; } else if (c === "[") deep++; else if (c === "]") deep--; else if (c === ">" && deep <= 0) break; }
      if (i++ >= text.length) fail("this DOCTYPE is never closed.", from);
      continue;
    }
    const from = i;
    if (text[i + 1] === "/") {
      i += 2;
      const n = name("the name of the element"); space();
      if (text[i] !== ">") fail(`a > is missing behind </${n}.`);
      i++;
      if (now === top) fail(`</${n}> closes nothing.`, from, i);
      if (n !== now.name) { const p = placeOf(text, now.from); fail(`</${n}> does not fit: <${now.name}> from line ${p.line} is still open.`, from, i); }
      open.pop();
      continue;
    }
    i++;
    if (/\s/.test(text[i] ?? " ")) fail("behind < the name has to follow at once. A < in a text has to be written as &lt;.", from);
    const el = { name: name("the name of the element"), attrs: [], kids: [], from };
    if (now === top && top.kids.length) fail(`XML has one outermost element, and <${el.name}> is a second one.`, from);
    for (;;) {
      const gap = space();
      if (text[i] === ">" || text.startsWith("/>", i)) break;
      if (i >= text.length || text[i] === "<") fail(`the element <${el.name} has no > at its end.`, from, Math.min(i, from + 60));
      if (!gap) fail("a space is missing in front of the next attribute.");
      const at = i, a = name("the name of an attribute");
      space();
      if (text[i] !== "=") fail(`the attribute ${a} has no value. Write ${a}="…".`, at, i);
      i++; space();
      const q = text[i];
      if (q !== '"' && q !== "'") fail(`the value of ${a} has to stand in quotes.`);
      const e = text.indexOf(q, i + 1);
      if (e < 0) fail(`the value of ${a} is never closed.`, at);
      const v = text.slice(i + 1, e);
      if (v.includes("<")) fail(`a < in the value of ${a} has to be written as &lt;. Or its closing ${q} is missing.`, i + 1 + v.indexOf("<"));
      if (el.attrs.some(([n]) => n === a)) fail(`the attribute ${a} is there twice.`, at, i);
      el.attrs.push([a, decode(v.replace(/[\t\n\r]/g, " "), i + 1)]);
      i = e + 1;
    }
    now.kids.push(el);
    if (text[i] === "/") i += 2; else { i++; open.push(el); if (open.length > 1000) fail("this is nested more than 1,000 levels deep."); }
  }
  if (open.length > 1) { const el = open[open.length - 1]; fail(`<${el.name}> is never closed. </${el.name}> is missing.`, el.from, el.from + el.name.length + 1); }
  if (!top.kids.length) problem("There is no XML in this text yet.");
  return top.kids[0];
}

const JSON_NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?$/;
const input = { label: "Your XML", mono: true, accept: ".xml,.rss,.svg,.xsd,.plist,.txt,text/*,application/xml", placeholder: "Paste XML here, or drop a file.", sample: '<?xml version="1.0"?>\n<library city="London">\n  <book id="1">\n    <title>Notes on the Engine</title>\n    <year>1843</year>\n  </book>\n  <book id="2">\n    <title>On Numbers &amp; Machines</title>\n    <year>1936</year>\n  </book>\n  <open/>\n</library>' };
export const xmlToJson = {
  kind: "text", input,
  fields: [
    { id: "attrs", label: "Attributes", type: "choice", options: [["at", "With @"], ["plain", "Like elements"], ["out", "Leave out"]] },
    { id: "typed", label: "Numbers and true or false without quotes", type: "switch", hint: "Codes such as 00123 stay texts." },
    { id: "root", label: "Without the outermost name", type: "switch" },
  ],
  output: { label: "JSON", file: "data.json", mono: true, type: "application/json" },
  run: slow("xmlToJson", (text, { attrs, typed, root }) => {
    tooLong(text);
    const top = readXml(text);
    let mixed = 0, n = 0;
    const plain = (s) => (typed && ((JSON_NUMBER.test(s) && s.replace(/\D/g, "").length < 16) || s === "true" || s === "false") ? s : JSON.stringify(s));
    const turn = (el) => {
      n++;
      const o = [], at = new Map();
      const put = (k, v) => { const e = at.get(k); if (!e) { const p = [JSON.stringify(k), v]; at.set(k, p); o.push(p); } else if (e.many) e[1].a.push(v); else { e[1] = { a: [e[1], v] }; e.many = true; } };
      if (attrs !== "out") for (const [k, v] of el.attrs) put(attrs === "at" ? `@${k}` : k, plain(v));
      const elements = el.kids.filter((k) => k.name), words = el.kids.filter((k) => !k.name);
      // spaces between elements are only there for the eye; text itself loses the ones at its ends
      const s = words.map((w) => (typeof w === "string" ? w : w.raw)).join("").trim();
      elements.forEach((k) => put(k.name, turn(k)));
      if (s && elements.length) mixed++;
      if (!o.length) return s ? plain(s) : "null";
      if (s) put("#text", plain(s));
      return { o };
    };
    const value = turn(top);
    return { text: writeTree(root ? value : { o: [[JSON.stringify(top.name), value]] }, "  ", true), stats: [["Elements", count(n)]], note: mixed ? "Where text and elements are mixed, the text is put together in #text and its place between them is lost." : null };
  }),
};

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/[^\t\n\r\u0020-\ud7ff\ud800-\udfff\ue000-\ufffd]/g, "");
const escAttr = (s) => esc(s).replaceAll('"', "&quot;").replace(/[\n\r\t]/g, (c) => `&#${c.charCodeAt(0)};`);
const goodName = (s) => { NAME.lastIndex = 0; const t = s.replace(/[^\p{L}\p{N}\p{M}_:.\u00b7-]/gu, "_"); return NAME.test(t) && NAME.lastIndex === t.length && !/^xml/i.test(t) ? t : `_${t}`; };
export const jsonToXml = {
  kind: "text",
  input: { label: "Your JSON", mono: true, accept: ".json,.txt,application/json,text/*", placeholder: "Paste JSON here, or drop a file.", sample: '{\n  "@city": "London",\n  "book": [\n    { "@id": 1, "title": "Notes on the Engine", "year": 1843 },\n    { "@id": 2, "title": "On Numbers & Machines", "year": 1936 }\n  ],\n  "open": null\n}' },
  fields: [
    { id: "root", label: "Name of the outermost element", type: "text", default: "root" },
    { id: "lists", label: "A list becomes", type: "choice", options: [["repeat", "Repeated elements"], ["wrap", "One with items inside"]] },
    { id: "head", label: "Begin with the XML line", type: "switch", default: true },
  ],
  output: { label: "XML", file: "data.xml", mono: true, type: "application/xml" },
  run: slow("jsonToXml", (text, { root, lists, head }) => {
    tooLong(text); checkJson(text);
    let tree = readTree(text), name = root.trim(), renamed = 0;
    if (!name) problem("Give the outermost element a name, for example root.");
    // { "library": { … } } already has its outermost element
    if (tree.o?.length === 1 && tree.o[0][1].o && name === "root" && !/^"[@#]/.test(tree.o[0][0])) { name = JSON.parse(tree.o[0][0]); tree = tree.o[0][1]; }
    const out = [], words = (n) => (n === "null" ? "" : n[0] === '"' ? JSON.parse(n) : n);
    const nameOf = (s) => { const g = goodName(s); if (g !== s) renamed++; return g; };
    const write = (n, tag, pad) => {
      if (typeof n === "string") { const w = esc(words(n)); out.push(w ? `${pad}<${tag}>${w}</${tag}>` : `${pad}<${tag}/>`); return; }
      if (n.a) { if (!n.a.length) { out.push(`${pad}<${tag}/>`); return; } out.push(`${pad}<${tag}>`); n.a.forEach((e) => write(e, "item", `${pad}  `)); out.push(`${pad}</${tag}>`); return; }
      const names = n.o.map(([k, v]) => [JSON.parse(k), v]);
      const own = names.filter(([k, v]) => /^@./.test(k) && typeof v === "string"), inner = names.filter((e) => !own.includes(e));
      const start = `${pad}<${tag}${own.map(([k, v]) => ` ${nameOf(k.slice(1))}="${escAttr(words(v))}"`).join("")}`;
      if (!inner.length) { out.push(`${start}/>`); return; }
      if (inner.length === 1 && inner[0][0] === "#text" && typeof inner[0][1] === "string") { out.push(`${start}>${esc(words(inner[0][1]))}</${tag}>`); return; }
      out.push(`${start}>`);
      for (const [k, v] of inner) {
        if (k === "#text" && typeof v === "string") out.push(`${pad}  ${esc(words(v))}`);
        else if (v.a && lists === "repeat" && v.a.length && !v.a.some((e) => e.a)) { const g = nameOf(k); v.a.forEach((e) => write(e, g, `${pad}  `)); } else write(v, nameOf(k), `${pad}  `);
      }
      out.push(`${pad}</${tag}>`);
    };
    write(tree, nameOf(name), "");
    return { text: `${head ? '<?xml version="1.0" encoding="UTF-8"?>\n' : ""}${out.join("\n")}`, note: renamed ? `${count(renamed, "name")} had signs that XML does not allow in names. They became _.` : null };
  }),
};
