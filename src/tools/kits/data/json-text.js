// JSON as text: read with sentences that help, written in another shape, mended.
// Numbers and the order of names stay exactly as they were written: nothing goes
// through JavaScript numbers, which would round 12345678901234567890.
import { sizeOf } from "../../parts/files.js";
import { problem } from "../../problem.js";
import { count, slow, tooLong } from "./slow.js";

const SPACE = /[ \t\n\r]/;
export const placeOf = (text, i) => { const before = text.slice(0, i); const line = before.split("\n").length; return { line, column: i - before.lastIndexOf("\n") }; };
const quoted = (s) => (s.length > 40 ? `${s.slice(0, 38)}…` : s);

/** Where the string that begins at i ends (after its quote), or -1. */
function endOfString(text, i) {
  for (let k = i + 1; ;) {
    k = text.indexOf('"', k);
    if (k < 0) return -1;
    let slashes = 0;
    while (text[k - 1 - slashes] === "\\") slashes++;
    if (slashes % 2 === 0) return k + 1;
    k++;
  }
}

/** Reads JSON strictly and stops at the first mistake with a sentence about it. */
export function checkJson(text) {
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const fail = (at, words, to = at + 1) => { const p = placeOf(text, at); problem(`Line ${p.line}, column ${p.column}: ${words}`, [at, to]); };
  const skip = () => {
    while (i < text.length && SPACE.test(text[i])) i++;
    if (text[i] === "/" && /[/*]/.test(text[i + 1] ?? "")) fail(i, "JSON has no comments. Take it away, or use the tool that repairs JSON.", i + 2);
    if (text[i] === "#") fail(i, "JSON has no comments. Take it away, or use the tool that repairs JSON.");
  };
  const open = []; // [bracket, where]
  let names = 0, values = 0, deepest = 0, wants = "value";

  const string = () => {
    const from = i, end = endOfString(text, i);
    const body = end < 0 ? text.slice(i + 1) : text.slice(i + 1, end - 1);
    const line = body.search(/[\n\r]/);
    if (line >= 0) fail(from, `this text has no " at the end of its line.`, from + 1 + line);
    if (end < 0) fail(from, `this text is never closed. A " is missing at its end.`, text.length);
    const raw = body.search(/[\u0000-\u001f]/);
    if (raw >= 0) fail(from + 1 + raw, `a ${body[raw] === "\t" ? "tab" : "control character"} inside a text has to be written as ${body[raw] === "\t" ? "\\t" : `\\u${body.charCodeAt(raw).toString(16).padStart(4, "0")}`}.`);
    for (let k = body.indexOf("\\"); k >= 0; k = body.indexOf("\\", k)) {
      const ok = /^\\(?:["\\/bfnrt]|u[\da-fA-F]{4})/.exec(body.slice(k, k + 6));
      if (!ok) fail(from + 1 + k, `${quoted(body.slice(k, k + 2))} is not a sign JSON knows. A single \\ has to be written as \\\\.`, from + 3 + k);
      k += ok[0].length;
    }
    i = end;
  };
  const word = () => {
    const from = i;
    while (i < text.length && !/[\s,:{}[\]"]/.test(text[i])) i++;
    const w = text.slice(from, i);
    if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?$/.test(w) || ["true", "false", "null"].includes(w)) return;
    if (/^['`‘’“”]/.test(w)) fail(from, `${w[0]} is not the right quote. Texts in JSON begin and end with ".`);
    if (/^(True|False|None|TRUE|FALSE|NULL|Null)$/.test(w)) fail(from, `${w} has to be written as ${{ t: "true", f: "false", n: "null" }[w[0].toLowerCase()]}.`, i);
    if (/^(-?Infinity|NaN|undefined)$/.test(w)) fail(from, `JSON has no ${w}. Use null, or a text.`, i);
    if (/^[-+.]?[\d.]/.test(w)) fail(from, w[0] === "+" ? "a number may not begin with +." : /^-?0\d/.test(w) ? `${quoted(w)} begins with a 0. Take it away, or write the number as a text.` : /^-?\./.test(w) ? "a number may not begin with a point. Write 0 in front." : /\.$|\.[eE]/.test(w) ? "digits are missing after the point." : `${quoted(w)} is not a number.`, i);
    fail(from, `${quoted(w) || quoted(text[from])} needs a " in front and behind, or it does not belong here.`, Math.max(i, from + 1));
  };

  skip();
  if (i >= text.length) problem("There is no JSON in this text yet.");
  for (;;) {
    skip();
    const c = text[i], top = open[open.length - 1];
    if (c === undefined) {
      if (wants === "end") break;
      fail(top[1], `the ${top[0]} from here is never closed. A ${top[0] === "{" ? "}" : "]"} is missing at the end.`);
    }
    if (wants === "end") fail(i, /^\s*[{[]/.test(text.slice(i, i + 50)) ? "the JSON is already complete, and here a second one begins. For one JSON per line use the tool for JSON Lines." : `the JSON is already complete, so ${quoted(text.slice(i, i + 12).split("\n")[0])} does not belong here.`);
    if (wants === "value" || wants === "first") {
      if (c === "]" && wants === "first" && top?.[0] === "[") { i++; open.pop(); wants = open.length ? "next" : "end"; continue; }
      if (c === "," ) fail(i, wants === "first" ? "a value is missing in front of this comma." : "there is a comma too many.");
      if ((c === "]" || c === "}") && top) { const back = text.lastIndexOf(",", i); fail(back >= 0 && !text.slice(back + 1, i).trim() ? back : i, back >= 0 && !text.slice(back + 1, i).trim() ? `there is a comma after the last entry. Take it away.` : "a value is missing here."); }
      if (c === "}" || c === "]") fail(i, `this ${c} closes nothing.`);
      if (c === ":") fail(i, "a : does not belong here.");
      values++;
      if (c === "{" || c === "[") { open.push([c, i]); deepest = Math.max(deepest, open.length); i++; wants = c === "{" ? "firstName" : "first"; continue; }
      if (c === '"') string(); else word();
      wants = open.length ? "next" : "end";
      continue;
    }
    if (wants === "firstName" || wants === "name") {
      if (c === "}" && wants === "firstName") { i++; open.pop(); wants = open.length ? "next" : "end"; continue; }
      if (c === "}") fail(text.lastIndexOf(",", i), "there is a comma after the last entry. Take it away.");
      if (c === ",") fail(i, "there is a comma too many.");
      if (c !== '"') {
        const w = /^['‘“`]/.test(c) ? null : /^[^\s:,{}[\]]+/.exec(text.slice(i, i + 80))?.[0];
        fail(i, w ? `the name ${quoted(w)} needs a " in front and behind.` : /['‘“`]/.test(c) ? `${c} is not the right quote. Names in JSON begin and end with ".` : `a name in " is missing in front of ${c}.`, i + (w?.length ?? 1));
      }
      const from = i;
      string(); names++;
      const after = i;
      skip();
      if (text[i] !== ":") fail(after - 1, `after the name ${quoted(text.slice(from, after))} a : is missing.`, after);
      i++; wants = "value";
      skip();
      if (text[i] === "," || text[i] === "}") fail(from, `the name ${quoted(text.slice(from, after))} has no value.`, after);
      continue;
    }
    // wants === "next"
    if (c === ",") { i++; wants = top[0] === "{" ? "name" : "value"; continue; }
    if (c === "}" || c === "]") {
      if ((c === "}") !== (top[0] === "{")) { const p = placeOf(text, top[1]); fail(i, `this ${c} does not fit: the ${top[0]} from line ${p.line} is still open.`); }
      i++; open.pop(); wants = open.length ? "next" : "end";
      continue;
    }
    if (c === ":") fail(i, "a : does not belong here.");
    let last = i; while (SPACE.test(text[last - 1])) last--;
    fail(last - 1, `a comma is missing after this, in front of ${quoted(/^("[^"\n]*"|[^\s,:{}[\]]+|.)/.exec(text.slice(i, i + 60))[0])}.`, i + 1);
  }
  return { names, values, depth: deepest };
}

/** Calls back for every token of correct JSON: brackets, commas, colons, and [from, to] of the rest. */
function eachToken(text, on) {
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length;) {
    const c = text.charCodeAt(i);
    if (c === 32 || c === 10 || c === 13 || c === 9) { i++; continue; }
    if (c === 34) { const end = endOfString(text, i); on('"', i, end); i = end; continue; }
    if (c === 123 || c === 125 || c === 91 || c === 93 || c === 44 || c === 58) { on(text[i], i, i + 1); i++; continue; }
    let end = i + 1;
    for (; end < text.length; end++) { const d = text.charCodeAt(end); if (d === 44 || d === 125 || d === 93 || d <= 32) break; }
    on("v", i, end); i = end;
  }
}

/** The same JSON as a tree of plain arrays, every number still as text. */
export function readTree(text) {
  const stack = []; let root = null, name = null, isName = false;
  const put = (node) => { const top = stack[stack.length - 1]; if (!top) root = node; else if (top.o) { top.o.push([name, node]); } else top.a.push(node); };
  eachToken(text, (kind, from, to) => {
    if (kind === "{" || kind === "[") { const node = kind === "{" ? { o: [] } : { a: [] }; put(node); stack.push(node); isName = kind === "{"; }
    else if (kind === "}" || kind === "]") { stack.pop(); isName = false; }
    else if (kind === ",") isName = !!stack[stack.length - 1].o;
    else if (kind === ":") isName = false;
    else if (isName) name = text.slice(from, to);
    else put(text.slice(from, to));
  });
  return root;
}

/** A name that is twice in the same object: most programs then keep only the last value. */
function doubleName(root) {
  const todo = [root];
  while (todo.length) {
    const n = todo.pop();
    if (typeof n === "string") continue;
    if (n.a) { for (const e of n.a) if (typeof e !== "string") todo.push(e); continue; }
    const seen = new Set();
    for (const [k, v] of n.o) { if (seen.has(k)) return k; seen.add(k); if (typeof v !== "string") todo.push(v); }
  }
  return null;
}

const byName = (a, b) => { const [x, y] = [a[0], b[0]].map((s) => JSON.parse(s)); return x < y ? -1 : x > y ? 1 : 0; };
function sortTree(node) {
  const todo = [node];
  while (todo.length) { const n = todo.pop(); if (n.o) { n.o.sort(byName); n.o.forEach((e) => typeof e[1] !== "string" && todo.push(e[1])); } else if (n.a) n.a.forEach((e) => typeof e !== "string" && todo.push(e)); }
}
/** Writes a tree. With `short`, a list or an object of plain values that fits into 80 signs stays on one line. */
export function writeTree(root, step, short) {
  const out = [];
  const line = step === "" ? "" : "\n", colon = step === "" ? ":" : ": ";
  const oneLine = (n, room) => {
    const parts = n.o ? n.o.map(([k, v]) => (typeof v === "string" ? `${k}: ${v}` : null)) : n.a.map((v) => (typeof v === "string" ? v : null));
    if (parts.includes(null) || parts.length > 40) return null;
    const s = n.o ? `{ ${parts.join(", ")} }` : `[${parts.join(", ")}]`;
    return s.length <= room ? s : null;
  };
  const todo = [[root, 0, "", "", short && step]]; // [node or text, depth, in front, behind, may be one line]
  while (todo.length) {
    const [n, depth, front, behind, may] = todo.pop();
    const pad = step.repeat(depth);
    if (typeof n === "string") { out.push(pad, front, n, behind, line); continue; }
    const list = n.o ?? n.a, [a, b] = n.o ? "{}" : "[]";
    if (!list.length) { out.push(pad, front, a, b, behind, line); continue; }
    const small = may ? oneLine(n, 80 - pad.length - front.length) : null;
    if (small) { out.push(pad, front, small, behind, line); continue; }
    out.push(pad, front, a, line);
    todo.push([b, depth, "", behind]);
    // the entries of a list look alike: all on one line, or none
    const alike = short && step && (n.o || !list.some((e) => typeof e !== "string" && (e.o ?? e.a).length && !oneLine(e, 78 - pad.length)));
    for (let i = list.length - 1; i >= 0; i--) todo.push(n.o ? [list[i][1], depth + 1, `${list[i][0]}${colon}`, i < list.length - 1 ? "," : "", alike] : [list[i], depth + 1, "", i < list.length - 1 ? "," : "", alike]);
  }
  const s = out.join("");
  return step === "" ? s : s.slice(0, -1);
}

const SAMPLE = `{"id":7,"name":"Ada Lovelace","born":"1815-12-10","skills":["maths","poetry","letters"],"address":{"city":"London","geo":[51.5074,-0.1278]},"notes":null,"active":true}`;
const input = { label: "Your JSON", sample: SAMPLE, placeholder: "Paste JSON here, or drop a file.", mono: true, accept: ".json,.jsonl,.txt,application/json,text/*" };
const STEP = { 2: "  ", 4: "    ", tab: "\t", none: "" };

export const jsonFormatter = {
  kind: "text", input,
  fields: [
    { id: "step", label: "Indent", type: "choice", options: [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"], ["none", "One line"]] },
    { id: "sort", label: "Sort the names", type: "switch" },
    { id: "short", label: "Keep short lists on one line", type: "switch", when: (v) => v.step !== "none" },
  ],
  output: { label: "Correct JSON", file: "formatted.json", mono: true, type: "application/json" },
  run: slow("jsonFormatter", (text, { step, sort, short }) => {
    tooLong(text);
    const about = checkJson(text);
    const tree = readTree(text);
    if (sort && typeof tree !== "string") sortTree(tree);
    const out = writeTree(tree, STEP[step], short);
    const bytes = (s) => new TextEncoder().encode(s).length;
    const twice = doubleName(tree);
    return { text: out, note: twice && `The name ${quoted(twice)} is there twice in the same object. Most programs keep only the last one.`, stats: [["Before", sizeOf(bytes(text))], ["Now", sizeOf(bytes(out))], ["Values", count(about.values)], ["Levels", count(about.depth)]] };
  }),
};

/** The same tool, with an example that has something to take out */
export const jsonMinify = { ...jsonFormatter, input: { ...input, sample: JSON.stringify(JSON.parse(SAMPLE), null, 2) } };

// ── Mending ────────────────────────────────────────────────────
/** Reads almost anything that wants to be JSON. Gives the tree and what had to be changed. */
export function mendJson(source) {
  const did = new Map(); // what -> lines
  let text = source.replace(/^\ufeff/, ""), i = 0, starts = null, off = 0;
  const lineAt = (at) => {
    if (!starts) { starts = [0]; for (let k = text.indexOf("\n"); k >= 0; k = text.indexOf("\n", k + 1)) starts.push(k + 1); }
    let lo = 0, hi = starts.length;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (starts[m] <= at) lo = m; else hi = m; }
    return lo + 1 + off;
  };
  const mend = (what, at = i) => { const l = lineAt(at); if (!did.has(what)) did.set(what, new Set()); did.get(what).add(l); };

  const fence = /^\s*```[a-z0-9]*[ \t]*\n([\s\S]*?)\n?\s*```/i.exec(text) ?? /```(?:json|js|javascript)?[ \t]*\n([\s\S]*?)\n\s*```/i.exec(text);
  if (fence) { mend("Code fence taken away", fence.index); off = source.slice(0, source.indexOf(fence[1], fence.index)).split("\n").length - 1; text = fence[1]; starts = null; }

  const blank = /[\s\u00a0\u200b\ufeff]/;
  const skip = () => {
    for (;;) {
      while (i < text.length && blank.test(text[i])) i++;
      const two = text.slice(i, i + 2);
      if (two === "//" || text[i] === "#") { mend("Comment taken away"); const e = text.indexOf("\n", i); i = e < 0 ? text.length : e; }
      else if (two === "/*") { mend("Comment taken away"); const e = text.indexOf("*/", i + 2); i = e < 0 ? text.length : e + 2; }
      else if (text.startsWith("...", i) && !/[\w"]/.test(text[i + 3] ?? "")) { mend("Dots taken away"); i += 3; }
      else return text[i];
    }
  };
  const CLOSE = { '"': '"', "'": "'", "`": "`", "“": "”", "”": "”", "„": "”", "‘": "’", "’": "’", "«": "»" };
  const JS = { "'": "'", "`": "`", "0": "\0", v: "\v", "\n": "" };

  const string = (name) => {
    const from = i, q = text[i], close = CLOSE[q];
    let s = "", k = i + 1, bad = q !== '"';
    for (;; k++) {
      const c = text[k];
      if (c === undefined) { mend("Text closed", from); break; }
      if (c === "\\") {
        const n = text[k + 1];
        if (n === "u" && /^[\da-f]{4}$/i.test(text.slice(k + 2, k + 6))) { s += String.fromCharCode(parseInt(text.slice(k + 2, k + 6), 16)); k += 5; }
        else if (n === "x" && /^[\da-f]{2}$/i.test(text.slice(k + 2, k + 4))) { s += String.fromCharCode(parseInt(text.slice(k + 2, k + 4), 16)); k += 3; mend("Escape rewritten", k); }
        else if ('"\\/bfnrt'.includes(n ?? "?")) { s += JSON.parse(`"\\${n}"`); k++; }
        else if (n in JS) { s += JS[n]; k++; if (n !== "'" || q === '"') mend("Escape rewritten", k); }
        else { s += "\\"; mend("Single \\ doubled", k); }
        continue;
      }
      if (c === close || (close === "”" && c === '"')) {
        // a quote inside the text is followed by more words, the last one by , : } ] or the end of the line
        const rest = /^[ \t]*/.exec(text.slice(k + 1, k + 40))[0].length, next = text[k + 1 + rest];
        const more = next !== undefined && !/[,:}\]\n\r+;)/#]/.test(next) && !(rest && /["'“{[\-\d]/.test(next)) && !(name && /["']/.test(next));
        if (more && text.slice(k + 1).split("\n", 1)[0].includes(close)) { s += c; mend("Quote inside a text escaped", k); continue; }
        k++; break;
      }
      if (c === "\n") {
        const rest = text.slice(k + 1, k + 200);
        if (/^\s*(["'\w$]+["']?\s*:|[}\]])/.test(rest) || !text.includes(close, k)) { mend("Text closed", from); if (/,\s*$/.test(s)) { s = s.replace(/,\s*$/, ""); k = text.lastIndexOf(",", k); } break; }
        mend("Line break inside a text written as \\n", k);
      }
      s += c;
    }
    i = k;
    if (bad) mend("Quotes made right", from);
    // "a" + "b"
    const at = i;
    if (skip() === "+") { i++; const c = skip(); if (c in CLOSE) { mend("Joined texts with +", at); return s + string(); } }
    i = at;
    return s;
  };

  const WORDS = { true: "true", false: "false", null: "null", True: "true", False: "false", None: "null", TRUE: "true", FALSE: "false", NULL: "null", nil: "null", undefined: "null", NaN: "null", Infinity: "null", "-Infinity": "null" };
  const scalar = () => {
    const from = i;
    const call = /^(?:new\s+)?([A-Za-z_$][\w$.]*)\s*\(/.exec(text.slice(i, i + 80));
    if (call) {
      i += call[0].length;
      const v = skip() === ")" ? "null" : value();
      skip(); if (text[i] === ",") { while (i < text.length && text[i] !== ")") i++; }
      if (text[i] === ")") i++;
      mend(`${call[1]}(…) unwrapped`, from);
      return v;
    }
    const whole = /^(?:[a-z][\w+.-]*:\/\/[^\s,}\]"']+|\d{4}-\d\d-\d\d[T ]?[\d:.]*(?:Z|[-+]\d\d:?\d\d)?|-?\d[\d.eE+-]*(?=\s+-?\d))/i.exec(text.slice(i, i + 2000));
    if (whole && !/^-?\d+(\.\d+)?$/.test(whole[0])) { i += whole[0].length; mend("Quotes put around a word", from); return JSON.stringify(whole[0].trim()); }
    if (whole) { i += whole[0].length; return whole[0]; }
    while (i < text.length && !/[,:{}[\]"\n]/.test(text[i]) && !(text[i] === "/" && /[/*]/.test(text[i + 1] ?? ""))) i++;
    let w = text.slice(from, i).trim();
    if (/^[^\s;]+;$/.test(w)) w = w.slice(0, -1);
    if (w in WORDS) { if (WORDS[w] !== w) mend(`${w} written as ${WORDS[w]}`, from); return WORDS[w]; }
    if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?$/.test(w)) return w;
    const n = /^([-+]?)(\d[\d_]*)?(\.\d*)?([eE][-+]?\d+)?n?$/.exec(w);
    if (n && (n[2] || n[3]?.length > 1)) {
      if (/^0\d+$/.test(n[2] ?? "") && !n[3] && !n[4]) { mend("Number with a leading 0 made a text", from); return JSON.stringify(w); }
      mend("Number written properly", from);
      const digits = (n[2] ?? "0").replaceAll("_", "").replace(/^0+(?=\d)/, "");
      return `${n[1] === "-" ? "-" : ""}${digits}${n[3]?.length > 1 ? n[3] : ""}${n[4] ?? ""}`;
    }
    if (/^[-+]?0x[\da-f]+$/i.test(w)) { mend("Number written properly", from); return String(Number(w)); }
    if (!w) { i = Math.max(i, from + 1); return null; }
    mend("Quotes put around a word", from);
    return JSON.stringify(w);
  };

  let depth = 0;
  function value() {
    const c = skip();
    if (c === undefined) return null;
    if (c in CLOSE) return JSON.stringify(string());
    if (c === "[" || c === "{") {
      if (++depth > 2000) problem("This is nested more than 2,000 levels deep, that is too much to mend.");
      const v = c === "[" ? list() : object();
      depth--;
      return v;
    }
    return scalar();
  }
  function list() {
    const a = [];
    let comma = true, behind = i;
    i++;
    for (;;) {
      const c = skip();
      if (c === undefined) { mend("Missing ] added", Math.min(i, text.trimEnd().length - 1)); break; }
      if (c === "]") { if (a.length && comma) mend("Comma too many taken away"); i++; break; }
      if (c === "}" ) { mend("Missing ] added", Math.min(i, text.trimEnd().length - 1)); break; }
      if (c === "," || c === ";") { if (comma) mend("Comma too many taken away"); comma = true; i++; continue; }
      if (c === ":") { i++; mend("Sign that does not belong taken away"); continue; }
      if (a.length && !comma) mend("Missing comma added", behind);
      const at = i, v = value();
      if (v !== null) { a.push(v); comma = false; behind = i - 1; } else if (i === at) i++;
    }
    return { a };
  }
  function object() {
    const o = [];
    let comma = true, behind = i;
    i++;
    for (;;) {
      const c = skip();
      if (c === undefined) { mend("Missing } added", Math.min(i, text.trimEnd().length - 1)); break; }
      if (c === "}") { if (o.length && comma) mend("Comma too many taken away"); i++; break; }
      if (c === "]") { mend("Missing } added", Math.min(i, text.trimEnd().length - 1)); break; }
      if (c === "," || c === ";") { if (comma) mend("Comma too many taken away"); comma = true; i++; continue; }
      if (o.length && !comma) mend("Missing comma added", behind);
      let name;
      if (c in CLOSE) name = string(true);
      else {
        const w = /^[^\s:,{}[\]"=]+/.exec(text.slice(i, i + 300))?.[0];
        if (!w) { i++; mend("Sign that does not belong taken away"); continue; }
        mend("Quotes put around a name"); i += w.length; name = w;
      }
      const sep = skip();
      if (sep === ":" || sep === "=") { if (sep === "=") mend("= written as :"); i++; if (text[i] === ">") i++; }
      else if (sep === "," || sep === "}" || sep === undefined) { o.push([JSON.stringify(name), "null"]); mend("Name without a value set to null"); comma = false; continue; }
      else mend("Missing : added");
      const next = skip();
      if (next === "," || next === "}" || next === undefined) { o.push([JSON.stringify(name), "null"]); mend("Name without a value set to null"); comma = false; continue; }
      const v = value();
      o.push([JSON.stringify(name), v ?? "null"]); comma = false; behind = i - 1;
    }
    return { o };
  }

  // const data = {…};   callback({…});
  const lead = /^\s*(?:(?:export\s+default|(?:var|let|const)\s+[\w$]+\s*=|[\w$.]+\s*=(?!=)|return)\s*)(?=[{["'])/.exec(text);
  if (lead) { mend("Code in front taken away", 0); i = lead[0].length; }
  const roots = [];
  for (;;) {
    const c = skip();
    if (c === undefined) break;
    if (/[,;)}\]]/.test(c)) { if (c !== ";" && c !== ",") mend("Bracket too many taken away"); i++; continue; }
    const at = i, v = value();
    if (v !== null) roots.push(v);
    if (i === at) i++;
  }
  if (!roots.length) problem("There is nothing in this text that looks like JSON.");
  let root = roots[0];
  if (roots.length > 1) {
    const real = roots.filter((r) => typeof r !== "string");
    // words around one JSON are an answer that somebody copied; several JSONs are a list
    if (real.length === 1) { root = real[0]; mend("Words around the JSON taken away", 0); }
    else { root = { a: real.length ? real : roots }; mend("Several JSONs put into one list", 0); }
  }
  // JSON that was itself written as a text
  if (typeof root === "string" && /^"\s*[{[]/.test(root)) {
    try { const inner = JSON.parse(root); JSON.parse(inner); root = readTree(inner); mend("JSON taken out of a text", 0); } catch { /* it was a text after all */ }
  }
  return { root, did: [...did].map(([what, where]) => [what, [...where].sort((a, b) => a - b)]) };
}

const BROKEN = `// copied from a script\n{\n  name: 'Ada Lovelace',\n  "born": 1815,\n  "city": "London"\n  "skills": ["maths", "poetry",],\n  "active": True,\n  "note": "she said "hello" to me",\n  "links": [1, 2, 3`;
const places = (l) => `${l.length === 1 ? "Line" : "Lines"} ${l.length > 8 ? `${l.slice(0, 8).join(", ")} and ${l.length - 8} more` : l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : l[0]}`;
export const jsonRepair = {
  kind: "text", input: { ...input, label: "Broken JSON", sample: BROKEN, placeholder: "Paste JSON that does not work: from a log, a chat, a script or Python." },
  fields: [{ id: "step", label: "Indent", type: "choice", options: [["2", "2 spaces"], ["4", "4 spaces"], ["none", "One line"]] }],
  output: { label: "Mended", file: "mended.json", mono: true, type: "application/json" },
  run: slow("jsonRepair", (text, { step }) => {
    tooLong(text);
    const { root, did } = mendJson(text);
    return {
      text: writeTree(root, STEP[step], true),
      rows: did.map(([what, l]) => [what, places(l)]),
      note: did.length ? "Read it once more: where something was missing, this is my best guess." : "Nothing was wrong with it.",
    };
  }),
};
