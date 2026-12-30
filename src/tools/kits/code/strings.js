// A text as a string in source code, back again, and small things made of code.
import { problem } from "../../problem.js";
import { count, lines, show, utf8 } from "./common.js";

const hx = (n, w) => n.toString(16).padStart(w, "0");
/** Escapes with \n and so on. `other` writes the control characters without a name of their own. */
const slashes = (text, also, named, other) => text.replace(new RegExp(`[\\\\\\0-\\x1f\\x7f${also}]`, "g"), (c, i) => {
  if (named[c]) return `\\${named[c]}`;
  const n = c.charCodeAt(0);
  return n < 32 || n === 127 ? other(n, text[i + 1]) : `\\${c}`;
});
const BASIC = { "\n": "n", "\r": "r", "\t": "t" };
const MORE = { ...BASIC, "\b": "b", "\f": "f", "\v": "v" };
const x2 = (n) => `\\x${hx(n, 2)}`, u4 = (n) => `\\u${hx(n, 4)}`, ux = (n) => `\\u{${hx(n, 1)}}`;
const q = (quote) => (s) => `${quote}${s}${quote}`;

// language -> [name, how to write it, a sentence to know, colour]
const LANGUAGES = {
  json: ["JSON", (t) => JSON.stringify(t), "Fits YAML too.", "json"],
  js: ["JavaScript, TypeScript", (t, mark) => q(mark)(slashes(t, mark, MORE, x2).replace(/[\u2028\u2029]/g, (c) => u4(c.charCodeAt(0)))), "", "js"],
  python: ["Python", (t, mark) => q(mark)(slashes(t, mark, BASIC, x2)), "", "python"],
  java: ["Java", (t) => q('"')(slashes(t, '"', { ...BASIC, "\b": "b", "\f": "f" }, u4)), "", "java"],
  kotlin: ["Kotlin", (t) => q('"')(slashes(t, '"$', { ...BASIC, "\b": "b" }, u4)), "The dollar sign is escaped, or it would start a variable.", "kotlin"],
  csharp: ["C#", (t) => q('"')(slashes(t, '"', MORE, u4)), "", "csharp"],
  c: ["C and C++", (t) => q('"')(slashes(t, '"', MORE, (n) => `\\${n.toString(8).padStart(3, "0")}`).replace(/\?\?/g, "?\\?")), "Save the file as UTF-8 when there are letters beyond ASCII in it.", "c"],
  go: ["Go", (t) => q('"')(slashes(t, '"', MORE, x2).replaceAll("\ufeff", "\\ufeff")), "", "go"], // no byte order mark inside of a Go file
  rust: ["Rust", (t) => q('"')(slashes(t, '"', BASIC, ux)), "", "rust"],
  swift: ["Swift", (t) => q('"')(slashes(t, '"', BASIC, ux)), "", "c"],
  php: ["PHP", (t) => q('"')(slashes(t, '"$', { ...BASIC, "\f": "f", "\v": "v" }, x2)), "The dollar sign is escaped, or it would start a variable.", "php"],
  ruby: ["Ruby", (t) => q('"')(slashes(t, '"', MORE, x2).replace(/#(?=[{$@])/g, "\\#")), "", "shell"],
  sql: ["SQL", (t) => q("'")(t.replace(/'/g, "''")), "In a program, hand values over as parameters instead. MySQL also reads backslashes as escapes.", "sql"],
  sh: ["Shell (bash, zsh)", (t) => q("'")(t.replace(/'/g, "'\\''")), "", "shell"],
  ps: ["PowerShell", (t) => q("'")(t.replace(/['\u2018\u2019\u201a\u201b]/g, "$&$&")), "PowerShell takes curly quotes for quotes too, so they are doubled as well.", "shell"],
  csv: ["CSV", (t) => q('"')(t.replace(/"/g, '""')), "", ""],
  regex: ["Regular expression", (t) => t.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t"), "Matches exactly this text. Inside of [ ] a - has to be escaped by hand.", "js"],
};
export const stringEscape = {
  kind: "text", input: { demo: true, label: "Your text", sample: 'She said: "It\'s 5 o\'clock"\n\tC:\\new\\table costs $20', mono: true },
  fields: [
    { id: "to", label: "Language", type: "choice", options: Object.entries(LANGUAGES).map(([id, [name]]) => [id, name]) },
    { id: "mark", label: "Quotes", type: "choice", options: [['"', '"double"'], ["'", "'single'"]], when: (v) => v.to === "js" || v.to === "python" },
  ],
  output: { label: "As a string", file: "string.txt" },
  run(text, { to, mark }) {
    if (to === "sh" && text.includes("\0")) problem("A shell string can't hold a zero byte.");
    const [, write, note, lang] = LANGUAGES[to], out = write(text, mark);
    return { text: out, lang: lang || undefined, mono: true, note: note || undefined, stats: [["Characters", count([...text].length)], ["Written", count(out.length)]] };
  },
};

const NAMES = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", a: "\x07", e: "\x1b", "\n": "" };
const strip = (s) => { const t = s.trim(); return t.length > 1 && /^(["'`])[\s\S]*\1$/.test(t) ? [t.slice(1, -1), t[0]] : [s, ""]; };
const readShell = (s) => s.trim().replace(/'([^']*)'|"((?:\\[\s\S]|[^"\\])*)"|\\([\s\S])/g, (_, single, double, one) => single ?? double?.replace(/\\(["\\$`])/g, "$1").replace(/\\\n/g, "") ?? (one === "\n" ? "" : one));
export const stringUnescape = {
  kind: "text", input: { demo: true, label: "The string from the code", sample: '"{\\"name\\": \\"Zo\\u00eb\\",\\n \\"path\\": \\"C:\\\\\\\\temp\\"}"', mono: true },
  fields: [{ id: "how", label: "Written with", type: "choice", options: [["slash", "Backslashes: \\n \\\""], ["double", "Doubled quotes: ''"], ["shell", "Shell quotes"]] }],
  output: { label: "The text", file: "text.txt", mono: true },
  run(text, { how }) {
    if (how === "shell") return readShell(text);
    const [inside, mark] = strip(text);
    if (how === "double") return mark ? inside.replaceAll(mark + mark, mark) : inside.replace(/''|""/g, (m) => m[0]);
    if (/(?:^|[^\\])(?:\\\\)*\\$/.test(inside)) problem("The text ends with a single backslash, so the last escape is cut off.");
    const odd = new Set();
    const out = inside.replace(/\\(?:u\{([\da-fA-F]{1,6})\}|u([\da-fA-F]{4})|U([\da-fA-F]{8})|x([\da-fA-F]{2})|([0-7]{1,3})|(\r\n|[\s\S]))/g, (all, brace, u, big, x, oct, one) => {
      const n = brace ?? u ?? big ?? x;
      if (n != null) { const c = parseInt(n, 16); return c > 0x10ffff ? "\ufffd" : u ? String.fromCharCode(c) : String.fromCodePoint(c); }
      if (oct != null) return String.fromCharCode(parseInt(oct, 8) & 255);
      if (one === "\r\n") return "";
      if (one in NAMES) return NAMES[one];
      if (/[a-z0-9]/i.test(one)) odd.add(all);
      return one;
    }).toWellFormed();
    return { text: out, note: odd.size ? `No language knows ${[...odd].slice(0, 4).join(", ")}, so only the backslash went away.` : /\\["n\\]/.test(out) ? "There are still escapes in it. If it was escaped twice, put the result in once more." : undefined };
  },
};

// ── Snippets for an editor ─────────────────────────────────────
const xml = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const literal = (s) => s.replace(/[\\$]/g, "\\$&");
export const snippetMaker = {
  kind: "form",
  fields: [
    { id: "name", label: "Name", type: "text", default: "Log a value" },
    { id: "prefix", label: "What you type", type: "text", default: "clg" },
    { id: "body", label: "The code", type: "area", mono: true, rows: 7, default: "console.log('$1', ${1:value});\n$0" },
    { id: "holes", label: "$1 and ${1:name} are places to fill in", type: "switch", default: true, hint: "Off: every $ is an ordinary character." },
    { id: "scope", label: "Only in this language", type: "text", placeholder: "javascript", hint: "Empty: everywhere." },
    { id: "to", label: "Editor", type: "choice", options: [["code", "VS Code"], ["sublime", "Sublime Text"], ["idea", "JetBrains"]] },
  ],
  compute({ name, prefix, body, holes, scope, to }) {
    if (!prefix.trim()) problem("Write the letters you want to type for this snippet, for example clg.");
    if (/\s/.test(prefix.trim())) problem("What you type has to be one word, without spaces.");
    if (!body.trim()) problem("Paste the code the snippet should write.");
    const control = to !== "code" && /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.exec(`${name}${prefix}${scope}${body}`); // eslint-disable-line no-control-regex
    if (control) problem(`There is a control character in it (U+${control[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}). The files of this editor are XML and can't hold it.`);
    const text = holes ? body : literal(body);
    if (to === "sublime") return { text: `<snippet>\n  <content><![CDATA[\n${text.replaceAll("]]>", "]]]]><![CDATA[>")}\n]]></content>\n  <tabTrigger>${xml(prefix.trim())}</tabTrigger>\n${scope.trim() ? `  <scope>source.${xml(scope.trim())}</scope>\n` : ""}  <description>${xml(name)}</description>\n</snippet>\n`, lang: "xml", file: `${prefix.trim()}.sublime-snippet`, note: "Save it in Packages/User." };
    if (to === "idea") {
      const seen = new Map();
      const value = (holes ? body.replace(/\\([\\$}])|\$\{(\d+)(?::([^}]*))?\}|\$(\d+)|\$/g, (_, sign, a, word, b) => { const n = a ?? b; if (sign && sign !== "$") return sign; if (!n) return "$$"; if (n === "0") return "$END$"; if (!seen.has(n) || word) seen.set(n, word ?? seen.get(n) ?? ""); return `$V${n}$`; }) : body.replaceAll("$", "$$$$"));
      const attr = (s) => xml(s).replace(/[\t\n\r]/g, (c) => `&#${c.charCodeAt(0)};`);
      return { text: `<template name="${attr(prefix.trim())}" value="${attr(value)}" description="${attr(name)}" toReformat="false" toShortenFQNames="true">\n${[...seen].map(([n, word]) => `  <variable name="V${n}" expression="" defaultValue="${attr(word ? `"${word.replace(/["\\]/g, "\\$&")}"` : "")}" alwaysStopAt="true" />\n`).join("")}  <context>\n    <option name="OTHER" value="true" />\n  </context>\n</template>\n`, lang: "xml", file: `${prefix.trim()}.xml`, note: "Copy it, then paste it into a group under Settings, Editor, Live Templates." };
    }
    const one = { ...(scope.trim() && { scope: scope.trim() }), prefix: prefix.trim(), body: lines(text), description: name };
    return { text: JSON.stringify({ [name || prefix.trim()]: one }, null, 2), lang: "json", file: "snippets.code-snippets", note: "In VS Code: Snippets: Configure Snippets, then paste it into the file that opens." };
  },
  output: { label: "The snippet" },
};

export const bookmarkletMaker = {
  kind: "text", input: { demo: true, label: "JavaScript to run on a page", sample: "// Make every page editable\nconst on = document.designMode === 'on';\ndocument.designMode = on ? 'off' : 'on';", mono: true },
  fields: [{ id: "name", label: "Name in the bookmarks bar", type: "text", default: "Edit this page" }, { id: "wrap", label: "Keep its variables away from the page", type: "switch", default: true }],
  output: { label: "Address of the bookmark", file: "bookmarklet.txt", mono: true },
  run(text, { wrap, name }) {
    // a finished bookmarklet comes back as code first
    const code = text.trim().replace(/^javascript:([\s\S]*)$/i, (_, s) => { try { return decodeURIComponent(s); } catch { return s; } }).trim();
    if (!code) problem("Paste the JavaScript first.");
    if (/^\s*(import|export)\s/m.test(code)) problem("A bookmark can't hold import or export. Use import(\"…\") inside the code instead.");
    const out = `javascript:${encodeURIComponent((wrap ? `void (${/\bawait\b/.test(code) ? "async " : ""}() => {\n${code}\n})();` : `${code}\n;void 0;`).toWellFormed()).replace(/%(?:2C|3B|3D|3A|2F|40|2B|24)/g, (c) => decodeURIComponent(c)).replace(/'/g, "%27")}`;
    const size = utf8(out).length;
    return { text: out, picture: show("Drag", { href: out, name: name.trim() || "Bookmark" }), stats: [["Length", count(size)]], note: size > 65_000 ? "Some browsers cut bookmarks off after about 65,000 characters. Better load a file from it." : "Your code is not changed, only packed. Some sites forbid scripts from outside, and there a bookmark like this does nothing." };
  },
};
