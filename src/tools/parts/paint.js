// Code in colours, for results and editors: paint(code, "css") gives [[kind, text], …].
// Kinds: k keyword, s string, n number, c comment, f function, t tag or type,
// a attribute or key, o sign, d added, r removed, "" anything else.
const w = (s) => s.trim().split(/\s+/).join("|");
const JS = w(`as async await break case catch class const continue debugger default delete do else enum export extends false finally for from function get if implements import in instanceof
  interface let new null of private public readonly return satisfies set static super switch this throw true try type typeof undefined var void while yield`);
const PY = w(`and as assert async await break class continue def del elif else except False finally for from global if import in is lambda match None nonlocal not or pass raise return True try while with yield self`);
const SQL = w(`add all alter and any as asc auto_increment autoincrement begin between by cascade case check column commit constraint create cross current database default delete desc distinct drop else end except
  exists false fetch first following foreign from full function grant group having if ilike in index inner insert intersect into is join key last lateral left like limit materialized merge natural next no not null nulls offset on only or order outer
  over partition preceding primary procedure range recursive references replace returning revoke right rollback row rows select set table temporary then to trigger true truncate unbounded union unique update using values view when where window with`);
const SH = w(`if then else elif fi for while do done case esac in function export local return sudo alias unset source exit`);
const GO = w(`break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var nil true false iota`);
const RUST = w(`as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while`);
const PHP = w(`abstract and array as break case catch class const continue declare default do echo else elseif empty extends false final finally fn for foreach function global if implements include instanceof interface isset match namespace
  new null or print private protected public readonly require require_once return static switch throw trait true try use var while yield`);
const C = w(`abstract auto base bool boolean break byte case catch char class const continue default delete do double else enum explicit export extends extern false final finally float for foreach goto if implements import in include inline int interface
  internal is long namespace new null nullptr object operator out override package params private protected public readonly record ref return sealed short signed sizeof static string struct super switch template this throw throws true try typedef typename
  union unsigned using var virtual void volatile where while yield`);

const NUMBER = [/\b(?:0[xX][\da-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|\d[\d_]*(?:\.\d+)?(?:[eE][-+]?\d+)?n?)\b/y, "n"];
const STRINGS = [/"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?/y, "s"];
const SLASHES = [/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, "c"];
const HASH = [/#[^\n]*/y, "c"];
const CALL = [/[A-Za-z_$][\w$]*(?=\s*\()/y, "f"];
const TYPE = [/\b[A-Z][\w$]*/y, "t"];
const WORD = [/[\w$]+/y, ""];
const SIGN = [/[-+*/%=<>!&|^~?:;,.(){}[\]@]+/y, "o"];
const words = (list, flags = "y") => [new RegExp(`\\b(?:${list})\\b`, flags), "k"];
const RULES = {
  js: [SLASHES, [/`(?:\\[\s\S]|[^`\\])*`?/y, "s"], STRINGS, NUMBER, words(JS), [/@[A-Za-z]\w*/y, "f"], CALL, TYPE, WORD, SIGN],
  json: [[/"(?:\\.|[^"\\\n])*"(?=\s*:)/y, "a"], [/"(?:\\.|[^"\\\n])*"?/y, "s"], [/-?\b\d+(?:\.\d+)?(?:[eE][-+]?\d+)?\b/y, "n"], words("true|false|null"), SIGN],
  python: [HASH, [/[rbfuRBFU]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$))/y, "s"], [/[rbfuRBFU]{0,2}(?:"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)/y, "s"], NUMBER, words(PY), [/@[\w.]+/y, "f"], CALL, TYPE, WORD, SIGN],
  sql: [[/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, "c"], [/'(?:''|[^'])*'?/y, "s"], [/"[^"]*"?|`[^`]*`?/y, "a"], NUMBER, words(SQL, "iy"), CALL, WORD, SIGN],
  shell: [[/#(?=[\s!])[^\n]*/y, "c"], [/"(?:\\[\s\S]|[^"\\])*"?|\$?'[^']*'?/y, "s"], [/\$\{[^}\n]*\}?|\$\w+/y, "n"], [/--?[A-Za-z][\w-]*/y, "a"], words(SH), [/[\w./:@~%-]+/y, ""], SIGN],
  yaml: [HASH, [/"(?:\\.|[^"\\\n])*"?|'(?:''|[^'\n])*'?/y, "s"], [/[\w.$/-]+(?=:(?:\s|$))/y, "a"], [/\b(?:true|false|null|yes|no)\b/y, "k"], NUMBER, [/[\w./$@-]+/y, ""], SIGN],
  conf: [HASH, [/"(?:\\.|[^"\\\n])*"?|'[^'\n]*'?/y, "s"], [/^\[[^\]\n]*\]/my, "t"], [/^[ \t]*[A-Za-z_][\w.-]*/my, "k"], [/\$\w+/y, "n"], NUMBER, [/[\w./~@-]+/y, ""], SIGN],
  go: [SLASHES, [/`[^`]*`?/y, "s"], STRINGS, NUMBER, words(GO), [/\b(?:string|int\d*|uint\d*|float\d+|bool|byte|rune|error|any)\b/y, "t"], CALL, TYPE, WORD, SIGN],
  rust: [SLASHES, [/"(?:\\[\s\S]|[^"\\])*"?|'(?:\\.|[^'\\\n])'/y, "s"], NUMBER, words(RUST), [/#!?\[[^\]]*\]/y, "f"], [/\b(?:[iu](?:8|16|32|64|128|size)|f32|f64|bool|char|str)\b/y, "t"], [/\w+!?(?=\s*[(!])/y, "f"], TYPE, WORD, SIGN],
  php: [[/#(?!\[)[^\n]*/y, "c"], SLASHES, STRINGS, [/\$\w+/y, "n"], [/<\?php|\?>/y, "k"], words(PHP), NUMBER, CALL, TYPE, WORD, SIGN],
  c: [SLASHES, STRINGS, [/^[ \t]*#\s*\w+/my, "k"], NUMBER, words(C), [/@\w+/y, "f"], CALL, TYPE, WORD, SIGN],
  markdown: [[/^#{1,6} [^\n]*/my, "k"], [/^```[\s\S]*?(?:^```|$(?![\s\S]))/my, "s"], [/`[^`\n]+`/y, "s"], [/\*\*[^*\n]+\*\*/y, "t"], [/!?\[[^\]\n]*\]\([^)\n]*\)/y, "a"], [/^\s*(?:[-*+]|\d+\.) /my, "o"], [/^> [^\n]*/my, "c"], [/\w+/y, ""]],
  http: [[/^[A-Z]+ \S+(?: HTTP\/[\d.]+)?$/my, "k"], [/^HTTP\/[^\n]*/my, "k"], [/^[A-Za-z][\w-]*(?=:)/my, "a"], [/[^\n]+/y, ""]],
  diff: [[/^(?:diff|index|---|\+\+\+)[^\n]*/my, "c"], [/^@@[^\n]*/my, "t"], [/^\+[^\n]*/my, "d"], [/^-[^\n]*/my, "r"], [/[^\n]+/y, ""]],
};
Object.assign(RULES, { ts: RULES.js, jsx: RULES.js, java: RULES.c, csharp: RULES.c, cpp: RULES.c, kotlin: RULES.c, docker: [HASH, [/^\s*(?:FROM|RUN|CMD|LABEL|EXPOSE|ENV|ADD|COPY|ENTRYPOINT|VOLUME|USER|WORKDIR|ARG|HEALTHCHECK|SHELL)\b/my, "k"], [/\bAS\b/y, "k"], ...RULES.shell] });
const CSS = [[/\/\*[\s\S]*?(?:\*\/|$)/y, "c"], STRINGS, [/@[\w-]+/y, "k"], [/--[\w-]+/y, "n"], [/!important\b/y, "k"], [/#[\da-fA-F]{3,8}\b(?![^{};]*\{)/y, "n"], [/[-\w]+(?=\s*:[^{}]*[;}])/y, "a"], [/-?(?:\d*\.)?\d+(?:%|[a-z]+)?/y, "n"], [/[-\w]+(?=\()/y, "f"], [/[.#][-\w]+/y, "t"], [/[-\w]+/y, ""], [/[{}();:,>~+*=[\]|/&]+/y, "o"]];

function read(code, rules, out) {
  for (let i = 0; i < code.length;) {
    let hit = null;
    for (const [re, kind] of rules) { re.lastIndex = i; const m = re.exec(code); if (m?.[0]) { hit = [kind, m[0]]; break; } }
    hit ??= ["", code[i]];
    out.push(hit);
    i += hit[1].length;
  }
  return out;
}

const TAG = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<[!?][^>]*>?|<\/?[A-Za-z][^\s/>]*(?:"[^"]*"|'[^']*'|\{[^{}]*\}|[^'">{])*>?/g;
const IN_TAG = [[/"[^"]*"?|'[^']*'?/y, "s"], [/[^\s=/>"'{}]+(?=\s*=)/y, "a"], [/\{[^}]*\}?/y, "n"], [/[=/>]+/y, "o"], [/[^\s=/>"'{}]+/y, "a"]];
function markup(code, out) {
  let at = 0;
  for (const m of code.matchAll(TAG)) {
    if (m.index < at) continue;
    if (m.index > at) out.push(["", code.slice(at, m.index)]);
    at = m.index + m[0].length;
    if (/^<!\[/.test(m[0])) { out.push(["s", m[0]]); continue; }
    if (/^<[!?]/.test(m[0])) { out.push(["c", m[0]]); continue; }
    const name = /^<\/?[^\s/>]+/.exec(m[0])[0];
    out.push(["t", name]);
    read(m[0].slice(name.length), IN_TAG, out);
    const raw = /^<(script|style)$/i.exec(name)?.[1];
    if (raw && !m[0].endsWith("/>")) {
      const end = code.slice(at).search(new RegExp(`</${raw}`, "i")), inside = end < 0 ? code.slice(at) : code.slice(at, at + end);
      read(inside, raw.toLowerCase() === "style" ? CSS : RULES.js, out);
      at += inside.length;
    }
  }
  if (at < code.length) out.push(["", code.slice(at)]);
  return out;
}

export function paint(code, lang) {
  const raw = lang === "html" || lang === "xml" || lang === "svg" ? markup(code, []) : lang === "css" ? read(code, CSS, []) : RULES[lang] ? read(code, RULES[lang], []) : [["", code]];
  const out = [];
  for (const [kind, text] of raw) if (out.length && out.at(-1)[0] === kind) out.at(-1)[1] += text; else out.push([kind, text]);
  return out;
}
/** The same, one list for each line. */
export function paintLines(code, lang) {
  const lines = [[]];
  for (const [kind, text] of paint(code, lang)) text.split("\n").forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1).push([kind, part]); });
  return lines;
}
