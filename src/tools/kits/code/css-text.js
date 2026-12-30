// CSS as rules and declarations, and back as text. Only spaces, line ends,
// comments and the last semicolon ever change.
import { problem } from "../../problem.js";
import { lineAt } from "./common.js";

// "\31 " is one sign: the space after the number belongs to it. #{…} comes from Sass.
const PART = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|url\(\s*(?!["'\s])(?:\\[\s\S]|[^\\)"'(])*\)|\\[\da-f]{1,6}(?:\r\n|[ \t\n\r\f])?|\\[\s\S]|[#@]\{[^{}]*\}|\s+|[{}();[\]:,>+~!]|(?:[#@](?!\{)|[^\s{}();[\]:,>+~!"'/\\#@])+|[\s\S]/giy;
function cut(src) {
  const list = [];
  PART.lastIndex = 0;
  for (let m; PART.lastIndex < src.length && (m = PART.exec(src));) {
    const at = m.index;
    let t = m[0];
    // not CSS, but often in it: such a line has to keep its end, or it swallows the next one
    if (t === "/" && src[at + 1] === "/" && /^$|[\s;{}]$/.test(src.slice(0, at).slice(-1))) { const end = src.indexOf("\n", at); t = `${src.slice(at, end < 0 ? src.length : end).trimEnd()}\n`; PART.lastIndex = end < 0 ? src.length : end + 1; }
    if (t === '"' || t === "'") problem(`A ${t} in line ${lineAt(src, at)} opens a text that never ends.`, [at, at + 1]);
    if (t === "/" && src[at + 1] === "*") problem(`The comment in line ${lineAt(src, at)} never ends.`, [at, at + 2]);
    list.push([t, at]);
  }
  return list;
}
const isSpace = (t) => /^\s+$/.test(t);
const isNote = (t) => t.startsWith("/*"), isSlash = (t) => t.startsWith("//");
/** What to say when somebody used // for a comment. */
export const slashes = (src) => { const m = /(?:^|[\s;{}])\/\/(?=[^\n]*(?:\n|$))/.exec(src.replace(/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|url\([^)]*\)/gi, (t) => t.replace(/[^\n]/g, " "))); return m && `Line ${lineAt(src, m.index + m[0].length - 1)} has a comment with //. CSS knows only /* */: a browser skips the rule after it.`; };

/** [{ kind: "rule", head, inside: [...] } | { kind: "line", parts } | { kind: "note", text }] */
export function parseCss(src) {
  if (/^\s*<\/?[a-z]/i.test(src)) problem("This starts with an HTML tag. Paste only the CSS between <style> and </style>.", [0, src.indexOf(">") + 1]);
  const list = cut(src);
  let i = 0;
  let level = 0;
  const block = (open) => {
    if (++level > 200) problem(`More than 200 { inside each other, in line ${lineAt(src, open)}.`, [open, open + 1]);
    const out = [];
    let head = [], depth = 0;
    const line = () => { if (head.some(([t]) => !isSpace(t))) out.push({ kind: "line", parts: head.map((h) => h[0]) }); head = []; };
    for (; i < list.length; i++) {
      const [t, at] = list[i];
      if ((isNote(t) || isSlash(t)) && !head.some(([x]) => !isSpace(x))) { head = []; out.push({ kind: "note", text: isSlash(t) ? t.trimEnd() : t }); continue; }
      if (t === "(" || t === "[") depth += 1;
      if (t === ")" || t === "]") depth = Math.max(0, depth - 1);
      const custom = /^--/.test(head.find(([x]) => !isSpace(x) && !isNote(x))?.[0] ?? "") && head.some(([x]) => x === ":");
      if (t === "{" && custom) { // a custom property can hold a whole block
        let deep = 0;
        for (; i < list.length; i++) { head.push(list[i]); if (list[i][0] === "{") deep += 1; if (list[i][0] === "}" && --deep === 0) break; }
        continue;
      }
      if (t === "{") {
        const h = head.map((x) => x[0]);
        head = []; depth = 0; i += 1;
        const inside = block(at);
        out.push({ kind: "rule", head: h, inside });
        continue;
      }
      if (t === "}") { if (open == null) problem(`There is one } too many in line ${lineAt(src, at)}.`, [at, at + 1]); line(); level -= 1; return out; }
      if (t === ";" && depth === 0) { line(); continue; }
      head.push(list[i]);
    }
    if (open != null) problem(`The { in line ${lineAt(src, open)} is never closed.`, [open, open + 1]);
    line();
    return out;
  };
  return block(null);
}

/** A selector or the words after an @. */
function head(parts, small) {
  const at = parts.find((t) => !isSpace(t) && !isNote(t))?.startsWith("@");
  let out = [];
  for (const t of parts) { if (isNote(t)) { if (!small) out.push(t); else if (at) out.push(" "); } else out.push(isSpace(t) ? " " : t); }
  out = out.filter((t, i) => t !== " " || out[i - 1] !== " ");
  const media = at && /^@media$/i.test(out.find((t) => t.startsWith("@")));
  let s = "";
  for (let i = 0; i < out.length; i++) {
    const t = out[i], prev = out[i - 1] === " " ? out[i - 2] : out[i - 1], next = out[i + 1];
    if (t !== " ") { s += t; continue; }
    if (i === 0 || i === out.length - 1) continue;
    if (prev === "," || next === ",") continue;
    if (!at && [">", "+", "~"].some((c) => c === prev || c === next)) continue;
    if (prev === "(" || next === ")" || prev === "[" || next === "]" || (small && media && prev === ":")) continue;
    s += " ";
  }
  return { text: s, parts: out, at, media };
}
/** Puts single spaces around > + ~ and after commas, for reading. */
function pretty(parts) {
  const { parts: list, at, media } = head(parts, false);
  const rows = [""];
  let deep = 0;
  for (let i = 0; i < list.length; i++) {
    const t = list[i], prev = list[i - 1] === " " ? list[i - 2] : list[i - 1], next = list[i + 1];
    if (t === "(" || t === "[") deep += 1;
    if (t === ")" || t === "]") deep -= 1;
    if (t === " ") { if (i && i < list.length - 1 && prev !== "," && next !== "," && prev !== "(" && next !== ")" && prev !== "[" && next !== "]" && !(!at && deep === 0 && (">+~".includes(prev) || ">+~".includes(next)))) rows[rows.length - 1] += " "; continue; }
    if (t === ",") { if (!at && deep === 0) { rows[rows.length - 1] += ","; rows.push(""); } else rows[rows.length - 1] += ", "; continue; }
    if (!at && deep === 0 && t.length === 1 && ">+~".includes(t)) { rows[rows.length - 1] = `${rows.at(-1).trimEnd()}${rows.at(-1) ? " " : ""}${t} `; continue; }
    rows[rows.length - 1] += t === ":" && media && deep && next !== " " ? ": " : t;
  }
  return rows.map((r) => r.trim());
}
/** Name and value of a declaration, or null for an at-rule such as @import. */
function declaration(parts) {
  const k = parts.indexOf(":"), first = parts.find((t) => !isSpace(t) && !isNote(t));
  if (k < 0 || first.startsWith("@")) return null;
  return [parts.slice(0, k).filter((t) => !isSpace(t) && !isNote(t)).join(""), parts.slice(k + 1)];
}
function value(name, parts, small) {
  if (name.startsWith("--")) return parts.join("").trim() || (small ? " " : "");
  const list = parts.map((t) => (isSpace(t) || (small && isNote(t)) ? " " : t)).filter((t, i, all) => t !== " " || all[i - 1] !== " ");
  let s = "";
  list.forEach((t, i) => {
    const prev = list[i - 1], next = list[i + 1];
    if (t === " ") { if (s && next !== undefined && prev !== "," && next !== "," && prev !== "(" && next !== ")" && next !== "!") s += " "; }
    else if (t === ",") s += small || next === undefined || next === ")" ? "," : ", ";
    else s += t === "!" && !small && s ? " !" : t;
  });
  return s.trimEnd();
}

export function writeCss(tree, { small = false, indent = "  ", stay = true } = {}) {
  const line = (n) => { const d = declaration(n.parts); return d ? `${d[0]}:${small || d[1].length === 0 ? "" : " "}${value(d[0], d[1], small)}` : head(n.parts, small).text; };
  if (small) {
    const go = (list) => { let s = ""; list.forEach((n, i) => { if (n.kind === "note") { if (isSlash(n.text)) s += `${n.text}\n`; else if (stay && n.text.startsWith("/*!")) s += n.text; } else if (n.kind === "rule") s += `${head(n.head, true).text}{${go(n.inside)}}`; else { const cut = isSlash(n.parts.findLast((t) => !isSpace(t)) ?? ""); s += line(n) + (cut ? "\n" : "") + (list.slice(i + 1).some((m) => m.kind !== "note") ? ";" : ""); } }); return s; };
    const end = tree.at(-1);
    return go(tree) + (end?.kind === "line" ? ";" : "");
  }
  const go = (list, deep) => list.map((n, i) => {
    const pad = indent.repeat(deep), gap = i && (n.kind === "rule" || (n.kind === "note" && list[i + 1]?.kind === "rule")) && list[i - 1].kind !== "note" ? "\n" : "";
    if (n.kind === "note") return `${gap}${pad}${n.text}\n`;
    if (n.kind === "line") { const cut = isSlash(n.parts.findLast((t) => !isSpace(t)) ?? ""); return `${pad}${line(n)}${!cut ? ";" : i < list.length - 1 ? `\n${pad};` : ""}\n`; }
    const h = pretty(n.head).map((r) => pad + r).join("\n");
    return n.inside.length ? `${gap}${h} {\n${go(n.inside, deep + 1)}${pad}}\n` : `${gap}${h} {}\n`;
  }).join("");
  return go(tree, 0);
}
