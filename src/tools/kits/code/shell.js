// Words of a command line, cut as a POSIX shell cuts them, and written back. No
// variables are filled in: they stay as text and are named in `vars`.
import { problem } from "../../problem.js";

const ANSI = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", e: "\x1b", f: "\f", v: "\v", "\\": "\\", "'": "'", '"': '"', "?": "?" };
export function splitShell(text) {
  const words = [], vars = new Set();
  let now = null;
  const add = (s) => { now = (now ?? "") + s; };
  const seen = (i) => { const m = /^\$(?:\{(\w+)[^}]*\}|(\w+)|\()/.exec(text.slice(i)); if (m) vars.add(m[1] ?? m[2] ?? "$( )"); };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") { const n = text[i + 1]; if (n === "\r" && text[i + 2] === "\n") { i += 2; continue; } if (n === "\n") { i += 1; continue; } if (n == null) { add("\\"); break; } add(n); i += 1; continue; }
    if (c === "'") { const e = text.indexOf("'", i + 1); if (e < 0) problem("A ' is never closed. The end of the command may be missing."); add(text.slice(i + 1, e)); i = e; continue; }
    if (c === "$" && text[i + 1] === "'") {
      let s = "", k = i + 2;
      for (; k < text.length && text[k] !== "'"; k++) { if (text[k] !== "\\") { s += text[k]; continue; } k += 1; const m = /^(?:x([0-9a-f]{1,2})|u([0-9a-f]{1,4})|([0-7]{1,3}))/i.exec(text.slice(k, k + 5)); if (m) { s += String.fromCharCode(parseInt(m[1] ?? m[2] ?? m[3], m[3] ? 8 : 16)); k += m[0].length - 1; } else s += ANSI[text[k]] ?? `\\${text[k] ?? ""}`; }
      if (k >= text.length) problem("A $' is never closed. The end of the command may be missing.");
      add(s); i = k; continue;
    }
    if (c === '"') { let k = i + 1, s = ""; for (; k < text.length && text[k] !== '"'; k++) { if (text[k] === "\\" && /["\\$`\n]/.test(text[k + 1] ?? "")) { k += 1; if (text[k] !== "\n") s += text[k]; } else { if (text[k] === "$") seen(k); s += text[k]; } } if (k >= text.length) problem('A " is never closed. The end of the command may be missing.'); add(s); i = k; continue; }
    if (/\s/.test(c)) { if (now != null) words.push(now); now = null; if (c === "\n" && words.length) { if (text.slice(i).trim()) words.push({ end: "\n" }); } continue; }
    if (c === "#" && now == null) { const e = text.indexOf("\n", i); i = e < 0 ? text.length : e - 1; continue; }
    if (/[|;&<>]/.test(c)) { if (now != null) words.push(now); now = null; let s = c; while (/[|&<>]/.test(text[i + 1] ?? "")) { s += text[i + 1]; i += 1; } words.push({ end: s }); continue; }
    if (c === "$") seen(i);
    if (c === "$" && text[i + 1] === "(") { let deep = 0, k = i + 1; for (; k < text.length; k++) { if (text[k] === "(") deep += 1; else if (text[k] === ")" && (deep -= 1) === 0) break; } if (deep) problem("A $( is never closed. The end of the command may be missing."); add(text.slice(i, k + 1)); i = k; continue; }
    add(c);
  }
  if (now != null) words.push(now);
  return { words, vars: [...vars] };
}
/** The first command as plain words; `rest` says what came after it. */
export function firstCommand(text) {
  const { words, vars } = splitShell(text.trim().replace(/^\$\s+/, ""));
  const end = words.findIndex((w) => typeof w !== "string");
  return { words: end < 0 ? words : words.slice(0, end), vars, rest: end < 0 ? null : words[end].end };
}
export const shellQuote = (s) => (s === "" ? "''" : /^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`);

const PLAIN = /^(?:[A-Za-z_./](?:[\w ./@+=-]|:(?=[^\s:]))*(?<! )|[1-9]\d*(?:ms|s|m|h|g|k))$/, SPECIAL = /^(y|yes|n|no|true|false|on|off|null|~|\.inf|\.nan)$/i;
const scalar = (v) => (typeof v !== "string" ? String(v) : PLAIN.test(v) && !SPECIAL.test(v) && !/^\.\d/.test(v) ? v : JSON.stringify(v));
/** Plain objects, lists and values as YAML. Texts with signs of their own get quotes. */
export function toYaml(v, pad = "") {
  const one = (x) => (x && typeof x === "object" ? (Array.isArray(x) ? "[]" : "{}") : scalar(x));
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" && Object.keys(x).length ? `${pad}- ${toYaml(x, `${pad}  `).trimStart()}` : `${pad}- ${one(x)}\n`)).join("");
  return Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => { const key = `${pad}${scalar(k)}:`; if (x === null) return `${key}\n`; if (Array.isArray(x)) return x.length ? `${key}\n${toYaml(x, `${pad}  `)}` : `${key} []\n`; if (typeof x === "object") return Object.keys(x).length ? `${key}\n${toYaml(x, `${pad}  `)}` : `${key} {}\n`; return `${key} ${scalar(x)}\n`; }).join("");
}
