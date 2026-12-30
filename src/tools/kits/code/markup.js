// Reads HTML into a tree without a browser. Every node remembers where it stood
// in the source, so that what must not change can be copied letter by letter.
import { problem } from "../../problem.js";
import { lineAt } from "./common.js";

const set = (s) => new Set(s.trim().split(/\s+/));
export const VOID = set("area base br col embed hr img input link meta param source track wbr");
const RAW = set("script style textarea title xmp iframe noembed noframes");
/** Elements that begin and end a line of their own: spaces next to them are never shown. */
export const BLOCK = set(`address article aside blockquote body center dd details dialog dir div dl dt fieldset figcaption figure footer form frameset h1 h2 h3 h4 h5 h6 head header hgroup hr html legend li listing
  main menu nav ol optgroup option p plaintext pre search section summary ul table caption colgroup col thead tbody tfoot tr td th base title`);
/** Show nothing themselves. */
export const SILENT = set("script style link meta template noscript");
const ENDS_P = set("address article aside blockquote center details dialog dir div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre search section table ul");
// an opening tag of the first kind closes an open one of the second, up to the third
const CLOSES = [[set("li"), set("li"), set("ul ol menu")], [set("dt dd"), set("dt dd"), set("dl")], [set("option optgroup"), set("option"), set("select datalist optgroup")], [set("optgroup"), set("option optgroup"), set("select")], [set("td th"), set("td th"), set("tr table")], [set("tr"), set("td th tr"), set("table tbody thead tfoot")], [set("tbody thead tfoot"), set("td th tr tbody thead tfoot caption colgroup"), set("table")], [ENDS_P, set("p"), set("table td th button caption object")]];
const OPTIONAL = set("li dt dd p option optgroup td th tr tbody thead tfoot colgroup caption body html head rt rp");
const SPACE = /[ \t\n\r\f]/;

export function parseMarkup(src) {
  const root = { tag: "#root", children: [], from: 0 }, stack = [root], notes = [];
  let i = 0;
  const top = () => stack.at(-1);
  const inSvg = () => stack.some((n) => n.tag === "svg" || n.tag === "math");
  const add = (node) => { top().children.push(node); return node; };
  const addText = (text, to) => { const last = top().children.at(-1); if (last?.tag === "#text" && !last.raw) { last.text += text; last.to = to; } else add({ tag: "#text", text, from: i, to }); };
  const pop = (to) => { const n = stack.pop(); n.to = to; n.inner ??= [n.openTo, to]; return n; };
  while (i < src.length) {
    const lt = src.indexOf("<", i);
    if (lt !== i) { const to = lt < 0 ? src.length : lt; addText(src.slice(i, to), to); i = to; continue; }
    if (src.startsWith("<!--", i)) { const end = src.indexOf("-->", i + 4), to = end < 0 ? src.length : end + 3; add({ tag: "#comment", text: src.slice(i, to), from: i, to }); i = to; continue; }
    if (src.startsWith("<![CDATA[", i) && inSvg()) { const end = src.indexOf("]]>", i), to = end < 0 ? src.length : end + 3; add({ tag: "#text", text: src.slice(i, to), from: i, to, raw: true }); i = to; continue; }
    if (/^<[!?]/.test(src.slice(i, i + 2))) { const end = src.indexOf(">", i), to = end < 0 ? src.length : end + 1; add({ tag: "#doctype", text: src.slice(i, to), from: i, to }); i = to; continue; }
    const close = /^<\/([a-zA-Z][^\s/>]*)[^>]*>/.exec(src.slice(i, i + 200));
    if (close) {
      const tag = close[1].toLowerCase(), to = i + close[0].length;
      let k = stack.length - 1;
      while (k > 0 && stack[k].tag !== tag) k--;
      if (k > 0) {
        while (stack.length - 1 > k) { const n = pop(i); if (!OPTIONAL.has(n.tag) && notes.length < 5) notes.push(`<${n.name}> in line ${lineAt(src, n.from)} is not closed before </${close[1]}> in line ${lineAt(src, i)}.`); }
        const n = pop(to); n.inner = [n.openTo, i]; n.closeRaw = close[0];
      } else { add({ tag: "#stray", text: close[0], from: i, to }); if (notes.length < 5) notes.push(`</${close[1]}> in line ${lineAt(src, i)} closes nothing.`); }
      i = to; continue;
    }
    if (!/^<[a-zA-Z]/.test(src.slice(i, i + 2))) { addText("<", i + 1); i += 1; continue; }
    // ── an opening tag, with its attributes
    const from = i;
    i += 1;
    let e = i; while (e < src.length && !SPACE.test(src[e]) && src[e] !== "/" && src[e] !== ">") e++;
    const name = src.slice(i, e), tag = name.toLowerCase(), attrs = [];
    i = e;
    let self = false, done = false;
    while (i < src.length && !done) {
      if (src[i] === ">") { i += 1; done = true; break; }
      if (SPACE.test(src[i])) { i += 1; continue; }
      if (src[i] === "/") { self = src[i + 1] === ">"; i += 1; continue; }
      const at = i;
      do i += 1; while (i < src.length && !SPACE.test(src[i]) && !"/>=".includes(src[i]));
      const key = src.slice(at, i);
      let k = i; while (k < src.length && SPACE.test(src[k])) k++;
      if (src[k] !== "=") { attrs.push([key, null, key]); continue; }
      k += 1; while (k < src.length && SPACE.test(src[k])) k++;
      const quote = src[k] === '"' || src[k] === "'" ? src[k] : "";
      let end = quote ? src.indexOf(quote, k + 1) : k;
      if (quote && end < 0) problem(`The quote after ${key}= in line ${lineAt(src, at)} never ends.`, [at, k + 1]);
      if (!quote) while (end < src.length && !SPACE.test(src[end]) && src[end] !== ">") end++;
      const value = src.slice(quote ? k + 1 : k, end);
      attrs.push([key, value, `${key}=${quote}${value}${quote}`]);
      i = quote ? end + 1 : end;
    }
    if (!done) problem(`The tag <${name.slice(0, 30)}> in line ${lineAt(src, from)} has no > at its end.`, [from, from + 1]);
    if (tag === "form" && notes.length < 5 && stack.some((n) => n.tag === "form")) notes.push(`<form> in line ${lineAt(src, from)} is inside another form. Browsers leave the inner one out.`);
    for (const [who, what, until] of CLOSES) {
      if (!who.has(tag) || inSvg()) continue;
      let k = stack.length - 1;
      while (k > 0 && !until.has(stack[k].tag) && !what.has(stack[k].tag)) k--;
      if (k > 0 && what.has(stack[k].tag)) { while (stack.length > k) { const n = pop(from); if (!OPTIONAL.has(n.tag) && notes.length < 5) notes.push(`<${n.name}> in line ${lineAt(src, n.from)} is not closed before <${name}> in line ${lineAt(src, from)}. Close it, or browsers move it.`); } if (what.size > 1) for (let again = true; again;) { again = what.has(top().tag) && !until.has(top().tag); if (again) pop(from); } }
    }
    if (/^h[1-6]$/.test(tag) && /^h[1-6]$/.test(top().tag)) { if (notes.length < 5) notes.push(`<${name}> in line ${lineAt(src, from)} is inside of another heading, which is not allowed.`); pop(from); }
    const svg = inSvg() || tag === "svg" || tag === "math";
    const node = add({ tag, name, attrs, from, openTo: i, svg, self, children: [] });
    if (stack.length > 400) problem("These tags are nested more than 400 deep, which no page needs.");
    if ((svg && self) || (!inSvg() && VOID.has(tag))) { node.to = i; node.void = true; continue; }
    if (self && !svg && notes.length < 5) notes.push(`<${name}/> in line ${lineAt(src, from)}: in HTML the slash does not close it.`);
    if (RAW.has(tag) && !(svg && tag === "title")) {
      const end = src.slice(i).search(new RegExp(`</${tag}[\\s/>]`, "i"));
      const to = end < 0 ? src.length : i + end;
      if (to > i) node.children.push({ tag: "#raw", text: src.slice(i, to), from: i, to });
      node.inner = [i, to];
      const shut = src.indexOf(">", to);
      node.closeRaw = end < 0 ? "" : src.slice(to, shut < 0 ? src.length : shut + 1);
      if (end < 0) problem(`<${name}> in line ${lineAt(src, from)} is never closed.`, [from, i]);
      node.to = i = shut < 0 ? src.length : shut + 1;
      continue;
    }
    stack.push(node);
  }
  while (stack.length > 1) { const n = pop(src.length); if (!OPTIONAL.has(n.tag) && notes.length < 5) notes.push(`<${n.name}> in line ${lineAt(src, n.from)} is never closed.`); }
  root.to = src.length;
  return { root, notes };
}

export const isText = (n) => n.tag === "#text";
export const blank = (s) => /^[ \t\n\r\f]*$/.test(s);
export const squeeze = (s) => s.replace(/[ \t\n\r\f]+/g, " ");
/** Whether spaces around an element can never be seen: a block, or an inline one that begins and ends with a block. */
export function standsAlone(n, parent) { if (!alone.has(n)) alone.set(n, asksAlone(n, parent)); return alone.get(n); }
const alone = new WeakMap(); // asked again by every element around it
/** Not there at all until a script shows it: a space beside it is still the space between its neighbours. */
export const unseen = (n) => !!n.attrs && (n.tag === "dialog" || n.attrs.some((a) => a[0].toLowerCase() === "hidden"));
function asksAlone(n, parent) {
  if (n.tag === "#doctype") return true;
  if (unseen(n)) return false;
  if (n.tag.startsWith("#")) return false;
  if (parent?.svg && !["text", "tspan", "textpath", "a"].includes(parent.tag) && n.svg) return true;
  if (["picture", "video", "audio", "object", "select", "datalist"].includes(parent?.tag) && ["source", "track", "param", "option", "optgroup"].includes(n.tag)) return true;
  if (BLOCK.has(n.tag) && !n.svg) return true;
  if (n.svg || n.void || ["button", "select", "textarea", "video", "audio", "picture", "object", "canvas", "iframe", "datalist"].includes(n.tag)) return false;
  const inside = n.children.filter((c) => !(isText(c) && blank(c.text)) && c.tag !== "#comment");
  return inside.length > 0 && standsAlone(inside[0], n) && standsAlone(inside.at(-1), n);
}
