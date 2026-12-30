// A loop without an end stops the whole page in some browsers, and nothing
// outside of it can help. So each loop asks before every round whether it may
// go on: while (a) becomes while (__round(3)&&(a)). Lines stay where they were.
const AFTER = /(?:^|[^\w$.])(?:return|typeof|case|in|of|delete|void|throw|new|else|do|yield|await|instanceof)$/;

/** Where a string, a comment, a template or a regex that starts at i ends, or i when there is none. */
function past(code, i, before) {
  const c = code[i], n = code[i + 1];
  if (c === '"' || c === "'") { let k = i + 1; while (k < code.length && code[k] !== c && code[k] !== "\n") k += code[k] === "\\" ? 2 : 1; return k + 1; }
  if (c === "`") { let k = i + 1; while (k < code.length && code[k] !== "`") { if (code[k] === "\\") k += 2; else if (code[k] === "$" && code[k + 1] === "{") k = closing(code, k + 1) + 1; else k += 1; } return k + 1; }
  if (c === "/" && n === "/") { const e = code.indexOf("\n", i); return e < 0 ? code.length : e; }
  if (c === "/" && n === "*") { const e = code.indexOf("*/", i + 2); return e < 0 ? code.length : e + 2; }
  if (c === "/" && (!before || /[=(,:;!&|?{}[+\-*%<>~^]$/.test(before) || AFTER.test(before))) { let k = i + 1, set = false; for (; k < code.length && code[k] !== "\n"; k++) { if (code[k] === "\\") k += 1; else if (code[k] === "[") set = true; else if (code[k] === "]") set = false; else if (code[k] === "/" && !set) return k + 1; } }
  return i;
}
/** The place of the bracket that closes the one at i. `each` sees every sign on the way at the first level. */
function closing(code, i, each) {
  let deep = 0, before = "";
  for (let k = i; k < code.length;) {
    const e = past(code, k, before.trimEnd()); if (e > k) { if (!/^\/[/*]/.test(code.slice(k, k + 2))) before = "x"; k = e; continue; }
    const c = code[k];
    if ("([{".includes(c)) deep += 1; else if (")]}".includes(c) && (deep -= 1) === 0) return k;
    if (deep === 1) each?.(c, k);
    before = (before + c).slice(-14); k += 1;
  }
  return code.length;
}
export function guardLoops(code, first = 1, of = "") {
  const put = []; let before = "", line = first;
  for (let i = 0; i < code.length;) {
    const e = past(code, i, before.trimEnd());
    if (e > i) { line += code.slice(i, e).split("\n").length - 1; if (!/^\/[/*]/.test(code.slice(i, i + 2))) before = "x"; i = e; continue; }
    const m = /[\w$]/.test(code[i]) && !/[\w$.]$/.test(before) ? /^(for|while)(\s*)\(/.exec(code.slice(i, i + 40)) : null;
    if (m) {
      const open = i + m[0].length - 1, marks = [], end = closing(code, open, (c, k) => { if (c === ";") marks.push(k); }), ask = `__round(${of ? JSON.stringify(line + of) : line})`;
      const from = m[1] === "while" ? open + 1 : marks.length === 2 ? marks[0] + 1 : -1, to = m[1] === "while" ? end : marks[1];
      if (from >= 0 && end < code.length) { if (code.slice(from, to).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "").trim()) put.push([from, `${ask}&&(`], [to, ")"]); else put.push([from, ask]); }
    }
    if (code[i] === "\n") line += 1;
    before = (before + code[i]).slice(-14); i += 1;
  }
  let out = "", at = 0;
  for (const [i, s] of put.sort((a, b) => a[0] - b[0])) { out += code.slice(at, i) + s; at = i; }
  return out + code.slice(at);
}

/** A page with each script in it changed: change(code, tag, place of the tag). Data and scripts from an address stay. */
export const withScripts = (html, change) => html.replace(/(<script\b(?![^>]*\bsrc\s*=)[^>]*>)([\s\S]*?)(<\/script>)/gi, (all, tag, code, end, i) =>
  (/\btype\s*=\s*["']?(?!module|(?:text|application)\/javascript)/i.test(tag) ? all : tag + change(code, tag, i) + end));

const ROUND = `<script>(() => {
  let on = false, over = false, t0 = 0, k = 0;
  window.__round = () => { if (!on) { on = true; t0 = performance.now(); setTimeout(() => { on = false; }, 0); } if (over || ((k = k + 1 & 15) === 0 && performance.now() - t0 > 1000)) { over = true; throw new Error("A loop without an end"); } return true; };
})()</script>`;
/** For a frame nobody listens to: after a second without a pause all loops of the page end. */
export const calmPage = (html) => ROUND + withScripts(html, (code) => guardLoops(code));
