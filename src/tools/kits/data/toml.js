// TOML and JSON, by the standard: toml.io, version 1.0, and the looser inline
// tables of 1.1 when reading. A table here is { o, at, how }: `how` says who
// made it, because a table may be opened only once.
import { problem } from "../../problem.js";
import { checkJson, placeOf, readTree, writeTree } from "./json-text.js";
import { slow, tooLong } from "./slow.js";

const table = (how) => ({ o: [], at: new Map(), how });
const put = (t, name, value) => { t.at.set(name, value); t.o.push([JSON.stringify(name), value]); };
const isTable = (v) => v?.at instanceof Map;

export function readToml(source) {
  const text = source.replace(/^\ufeff/, "").replace(/\r\n/g, "\n");
  let i = 0;
  const lost = { odd: false };
  const fail = (words, at = i) => { const p = placeOf(text, at); problem(`Line ${p.line}, column ${p.column}: ${words}`, text.length === source.length ? [at, at + 1] : undefined); };
  const gap = () => { while (text[i] === " " || text[i] === "\t") i++; };
  const comment = () => { if (text[i] !== "#") return; const e = text.indexOf("\n", i), line = text.slice(i, e < 0 ? text.length : e); const bad = line.search(/[\u0000-\u0008\u000b-\u001f\u007f]/); if (bad >= 0) fail("a control character may not stand in a comment.", i + bad); i += line.length; };
  const blank = () => { for (;;) { gap(); comment(); if (text[i] === "\n") i++; else break; } };
  const lineEnd = () => { gap(); comment(); if (i < text.length && text[i] !== "\n") fail(`the line should end here, and ${JSON.stringify(text.slice(i, i + 12).split("\n")[0])} follows.`); i++; };

  const ESC = { b: "\b", t: "\t", n: "\n", f: "\f", r: "\r", e: "\u001b", '"': '"', "\\": "\\" };
  const string = (many = true) => {
    const from = i, q = text[i], long = many && text.startsWith(q.repeat(3), i), raw = q === "'";
    i += long ? 3 : 1;
    if (long && text[i] === "\n") i++;
    let s = "";
    for (;;) {
      const c = text[i];
      if (c === undefined || (c === "\n" && !long)) fail(`this text has no ${long ? q.repeat(3) : q} at its end.`, from);
      if (c === q) {
        if (!long) { i++; return s; }
        const n = /^["']+/.exec(text.slice(i, i + 6))[0].split("").findIndex((x) => x !== q), run = n < 0 ? /^["']+/.exec(text.slice(i, i + 6))[0].length : n;
        if (run >= 3) { if (run > 5) fail("there are too many quotes."); s += q.repeat(run - 3); i += run; return s; }
        s += q.repeat(run); i += run; continue;
      }
      if (c === "\\" && !raw) {
        const n = text[i + 1];
        if (n in ESC) { s += ESC[n]; i += 2; continue; }
        const hex = { x: 2, u: 4, U: 8 }[n];
        if (hex) { const h = text.slice(i + 2, i + 2 + hex), code = parseInt(h, 16); if (h.length < hex || /[^\da-f]/i.test(h) || code > 0x10ffff || (code >= 0xd800 && code < 0xe000)) fail(`\\${n}${h} is not a sign.`); s += String.fromCodePoint(code); i += 2 + hex; continue; }
        const skip = long && /^\\[ \t]*\n[ \t\n]*/.exec(text.slice(i));
        if (skip) { i += skip[0].length; continue; }
        fail(`\\${n ?? ""} is not known here. Write \\\\ for a single \\, or put the text in '…'.`);
      }
      if ((c < " " && c !== "\t" && !(long && c === "\n")) || c === "\u007f") fail("a control character has to be written with \\u.");
      s += c; i++;
    }
  };
  const name = () => {
    if (text[i] === '"' || text[i] === "'") return string(false);
    const w = /^[\w-]+/.exec(text.slice(i, i + 500))?.[0];
    if (!w) fail(text[i] === "=" ? "a name is missing in front of =." : i >= text.length || text[i] === "\n" ? "a name is missing here." : `${JSON.stringify(text[i])} can't be part of a name. Put the name in quotes.`);
    i += w.length;
    return w;
  };
  const names = () => { const out = [name()]; for (;;) { gap(); if (text[i] !== ".") return out; i++; gap(); out.push(name()); } };

  const DATE = /^(\d{4})-(\d\d)-(\d\d)(?:([Tt ])(\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?([Zz]|[-+]\d\d:\d\d)?)?/, TIME = /^(\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?/;
  const scalar = () => {
    const from = i, rest = text.slice(i, i + 80);
    const clock = (h, m, s) => { if (+h > 23 || +m > 59 || +(s ?? 0) > 60) fail("there is no such time.", from); };
    let m = DATE.exec(rest);
    if (m) {
      if (+m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > new Date(Date.UTC(2000 + (+m[1] % 400), +m[2], 0)).getUTCDate()) fail(`there is no day ${m[1]}-${m[2]}-${m[3]}.`, from);
      if (m[5]) clock(m[5], m[6], m[7]);
      if (m[9]?.length > 1 && (+m[9].slice(1, 3) > 23 || +m[9].slice(4) > 59)) fail("there is no such time zone.", from);
      i += m[0].length;
      if (/[\w+:-]/.test(text[i] ?? " ")) fail("this date is not written the way TOML wants: 1979-05-27T07:32:00Z.", from);
      return JSON.stringify(m[4] === " " ? m[0].replace(" ", "T") : m[0]);
    }
    if ((m = TIME.exec(rest))) { clock(m[1], m[2], m[3]); i += m[0].length; return JSON.stringify(m[0]); }
    const w = /^[^\s,\]}#=]*/.exec(text.slice(i, i + 2000))[0];
    i += w.length;
    if (w === "true" || w === "false") return w;
    if (/^[-+]?(inf|nan)$/.test(w)) { lost.odd = true; return JSON.stringify(w.replace("+", "")); }
    if (/^0x[\da-fA-F]+(_[\da-fA-F]+)*$|^0o[0-7]+(_[0-7]+)*$|^0b[01]+(_[01]+)*$/.test(w)) return BigInt(w.replaceAll("_", "")).toString();
    if (/^[-+]?(0|[1-9](_?\d)*)$/.test(w)) return w.replaceAll("_", "").replace("+", "").replace(/^-0$/, "0");
    if (/^[-+]?(0|[1-9](_?\d)*)((\.\d(_?\d)*)([eE][-+]?\d(_?\d)*)?|[eE][-+]?\d(_?\d)*)$/.test(w)) return w.replaceAll("_", "").replace(/^\+/, "");
    if (!w) fail("a value is missing here.", from);
    if (/^[-+]?0\d/.test(w)) fail(`${w} begins with a 0. Take it away, or put it in quotes.`, from);
    if (/^(True|False|yes|no|on|off)$/i.test(w)) fail(`${w} is not known. TOML writes true or false.`, from);
    if (/^(null|none|nil)$/i.test(w)) fail(`TOML has no ${w}. Leave the line out.`, from);
    return fail(`${JSON.stringify(w.slice(0, 40))} needs quotes, or it is not a number.`, from);
  };
  let depth = 0;
  const value = () => {
    const c = text[i];
    if (c === '"' || c === "'") return JSON.stringify(string());
    if (c !== "[" && c !== "{") return scalar();
    if (++depth > 500) fail("this is nested more than 500 levels deep.");
    const from = i++;
    let out;
    if (c === "[") {
      out = { a: [], fixed: true };
      for (;;) { blank(); if (text[i] === "]") break; if (i >= text.length) fail("this list is never closed. A ] is missing.", from); out.a.push(value()); blank(); if (text[i] === ",") i++; else if (text[i] !== "]") fail(i >= text.length ? "this list is never closed. A ] is missing." : "a comma is missing here.", i >= text.length ? from : i); }
    } else {
      out = table("inline");
      for (;;) { blank(); if (text[i] === "}") break; if (i >= text.length) fail("this { is never closed.", from); pair(out); blank(); if (text[i] === ",") i++; else if (text[i] !== "}") fail(i >= text.length ? "this { is never closed." : "a comma is missing here.", i >= text.length ? from : i); }
      const close = (t) => { t.how = "closed"; t.at.forEach((v) => isTable(v) && close(v)); };
      close(out);
    }
    i++; depth--;
    return out;
  };
  const pair = (into) => {
    const from = i, path = names();
    if (text[i] !== "=") fail(`after the name ${JSON.stringify(path.join("."))} a = is missing.`);
    i++; gap();
    if (text[i] === "\n" || i >= text.length) fail(`the name ${JSON.stringify(path.join("."))} has no value.`, from);
    const v = value();
    let t = into;
    for (const k of path.slice(0, -1)) {
      let n = t.at.get(k);
      if (n === undefined) { n = table("dotted"); put(t, k, n); } else if (!isTable(n) || (n.how !== "dotted" && n.how !== "inline")) fail(`${JSON.stringify(k)} is already there, so nothing can be added to it.`, from);
      t = n;
    }
    const last = path[path.length - 1];
    if (t.at.has(last)) fail(`the name ${JSON.stringify(path.join("."))} is there twice.`, from);
    put(t, last, v);
  };

  const root = table("opened");
  let now = root;
  for (;;) {
    blank();
    if (i >= text.length) break;
    if (text[i] !== "[") { pair(now); lineEnd(); continue; }
    const from = i, list = text[i + 1] === "[";
    i += list ? 2 : 1; gap();
    const path = names();
    if (!text.startsWith(list ? "]]" : "]", i)) fail(`${list ? "]]" : "]"} is missing at the end of this heading.`);
    i += list ? 2 : 1;
    lineEnd();
    let t = root;
    path.forEach((k, n) => {
      const last = n === path.length - 1;
      let next = t.at.get(k);
      const twice = () => fail(`[${path.join(".")}] can't be opened here: ${JSON.stringify(k)} already has another content.`, from);
      if (last && list) {
        if (next === undefined) { next = { a: [] }; put(t, k, next); } else if (!next.a || next.fixed) twice();
        now = table("opened"); next.a.push(now);
        return;
      }
      if (next === undefined) { next = table(last ? "opened" : "above"); put(t, k, next); } else if (last) { if (!isTable(next) || next.how !== "above") { if (isTable(next) && next.how === "opened") fail(`[${path.join(".")}] is there twice.`, from); twice(); } next.how = "opened"; } else if (next.a && !next.fixed) next = next.a[next.a.length - 1];
      else if (!isTable(next) || next.how === "closed") twice();
      t = next;
      if (last) now = next;
    });
  }
  return { tree: root, lost };
}

export const tomlToJson = {
  kind: "text",
  input: { label: "Your TOML", mono: true, accept: ".toml,.txt,text/*", placeholder: "Paste TOML here, or drop a file.", sample: '# settings of a small program\ntitle = "Weather"\nlimit = 1_000\n\n[server]\nhost = "localhost"\nports = [8000, 8001]\nstarted = 2024-05-27T07:32:00Z\n\n[[user]]\nname = "Ada"\nadmin = true\n\n[[user]]\nname = "Alan"\nmail.daily = false\n' },
  fields: [{ id: "step", label: "Indent", type: "choice", options: [["2", "2 spaces"], ["4", "4 spaces"], ["none", "One line"]] }],
  output: { label: "JSON", file: "data.json", mono: true, type: "application/json" },
  run: slow("tomlToJson", (text, { step }) => {
    tooLong(text);
    const { tree, lost } = readToml(text);
    return { text: writeTree(tree, { 2: "  ", 4: "    ", none: "" }[step], true), note: lost.odd ? "JSON has no inf and no nan, so they became texts." : /^\s*#/m.test(text) ? "Comments don't exist in JSON, so they are gone." : null };
  }),
};

// ── Writing ────────────────────────────────────────────────────
const nameOf = (k) => { const s = JSON.parse(k); return /^[A-Za-z0-9_-]+$/.test(s) ? s : tomlString(s); };
const tomlString = (s) => `"${s.replace(/[\u0000-\u001f\u007f"\\]/g, (c) => ({ "\b": "\\b", "\t": "\\t", "\n": "\\n", "\f": "\\f", "\r": "\\r", '"': '\\"', "\\": "\\\\" })[c] ?? `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`)}"`;
const DATED = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[-+]\d\d:\d\d)?)?$/;
export function writeToml(root, dates) {
  let gone = 0, big = 0;
  const scalar = (n) => {
    if (n[0] !== '"') { if (/^-?\d+$/.test(n)) { const b = BigInt(n); if (b >= 2n ** 63n || b < -(2n ** 63n)) { big++; return tomlString(n); } return n; } return n; }
    const s = JSON.parse(n);
    if (dates && DATED.test(s) && !Number.isNaN(Date.parse(s)) && new Date(`${s.slice(0, 10)}T00:00:00Z`).toISOString().slice(0, 10) === s.slice(0, 10)) return s;
    if (/\n/.test(s) && !/[\u0000-\u0008\u000b-\u001f\u007f\\]|"""|"$/.test(s)) return `"""\n${s}"""`;
    return tomlString(s);
  };
  const inline = (n) => {
    if (typeof n === "string") return scalar(n).replace(/^"""\n([\s\S]*)"""$/, (_, s) => tomlString(s));
    if (n.a) { const l = n.a.filter((e) => e !== "null" || !++gone).map(inline); const one = `[${l.join(", ")}]`; return one.length <= 80 || l.length < 2 ? one : `[\n${l.map((e) => `  ${e},`).join("\n")}\n]`; }
    const l = n.o.filter(([, v]) => v !== "null" || !++gone).map(([k, v]) => `${nameOf(k)} = ${inline(v).replace(/\n\s*/g, " ").replace(/, \]/g, "]")}`);
    return l.length ? `{ ${l.join(", ")} }` : "{}";
  };
  const isMany = (v) => v.a?.length > 0 && v.a.every((e) => e.o);
  const blocks = [];
  const walk = (n, path, title) => {
    const own = n.o.filter(([, v]) => typeof v === "string" || (v.a && !isMany(v))), below = n.o.filter(([, v]) => v.o || isMany(v));
    const lines = own.filter(([, v]) => v !== "null" || !++gone).map(([k, v]) => `${nameOf(k)} = ${typeof v === "string" ? scalar(v) : inline(v)}`);
    if (title && (lines.length || !below.length || title[1] === "[")) lines.unshift(title);
    if (lines.length) blocks.push(lines.join("\n"));
    for (const [k, v] of below) { const p = [...path, nameOf(k)]; if (v.o) walk(v, p, `[${p.join(".")}]`); else v.a.forEach((e) => walk(e, p, `[[${p.join(".")}]]`)); }
  };
  walk(root, [], "");
  return { text: `${blocks.join("\n\n")}\n`, gone, big };
}

export const jsonToToml = {
  kind: "text",
  input: { label: "Your JSON", mono: true, accept: ".json,.txt,application/json,text/*", placeholder: "A JSON object: TOML has names on the outside.", sample: '{\n  "title": "Weather",\n  "limit": 1000,\n  "server": { "host": "localhost", "ports": [8000, 8001], "started": "2024-05-27T07:32:00Z" },\n  "user": [{ "name": "Ada", "admin": true }, { "name": "Alan", "mail": { "daily": false } }]\n}' },
  fields: [{ id: "dates", label: "Write dates as dates", type: "switch", default: true, hint: "2024-05-27 without quotes, which TOML knows and JSON doesn't." }],
  output: { label: "TOML", file: "data.toml", mono: true, type: "application/toml" },
  run: slow("jsonToToml", (text, { dates }) => {
    tooLong(text); checkJson(text);
    const root = readTree(text);
    if (!root.o) problem('TOML needs names on the outside. Put your JSON into an object, for example {"items": [ … ]}.');
    const { text: out, gone, big } = writeToml(root, dates);
    return { text: out, note: [gone && `TOML has no null, so ${gone === 1 ? "one value was" : `${gone} values were`} left out.`, big && "A number too large for TOML became a text."].filter(Boolean).join(" ") };
  }),
};
