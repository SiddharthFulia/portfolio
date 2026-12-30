// JSONPath as RFC 9535 has it. Throws Slip (message, place) for a mistake in the
// path. No evaluation of code: the path is read into a small tree and walked.
import { exactJson, isMap, numberOf } from "./exact.js";

export class Slip extends Error { constructor(message, at) { super(message); this.at = at; } }

const NONE = Symbol("nothing");

export function readPath(src) {
  let i = 0;
  const wrong = (m, at = i) => { throw new Slip(m, at); };
  const space = () => { while (/[ \t\n\r]/.test(src[i] ?? "")) i += 1; };
  const eat = (s) => { if (src.startsWith(s, i)) { i += s.length; return true; } return false; };
  const NAME = /^[A-Za-z_\u0080-\uffff][\w\u0080-\uffff]*/;
  const string = () => {
    const q = src[i], from = i; i += 1;
    let out = "";
    for (;;) {
      if (i >= src.length) wrong(`The quote ${q} is never closed.`, from);
      const c = src[i++];
      if (c === q) return out;
      if (c < " ") wrong("A line end or a control character can't stand inside of quotes.");
      if (c !== "\\") { out += c; continue; }
      const e = src[i++];
      if (e === "u") { const h = /^[0-9a-f]{4}/i.exec(src.slice(i)); if (!h) wrong("After \\u there are four hex digits."); out += String.fromCharCode(parseInt(h[0], 16)); i += 4; } else if (e === q) out += q; else { const k = "bfnrt/\\".indexOf(e ?? ""); if (k < 0 || !e) wrong(`\\${e ?? ""} is not known inside of quotes.`); out += "\b\f\n\r\t/\\"[k]; }
    }
  };
  const integer = () => { const m = /^-?\d+/.exec(src.slice(i)); if (!m) return null; if (/^(-0|-?0\d)/.test(m[0])) wrong("Numbers in a path have no zeros in front."); i += m[0].length; if (!Number.isSafeInteger(Number(m[0]))) wrong("This number is too large."); return Number(m[0]); };

  const selector = () => {
    space();
    if (eat("*")) return { all: true };
    if (src[i] === "'" || src[i] === '"') return { name: string() };
    if (src[i] === "?") { i += 1; space(); return { test: or() }; }
    const a = integer(), back = i;
    space();
    if (eat(":")) { space(); const b = integer(); space(); let c = null; if (eat(":")) { space(); c = integer(); } return { slice: [a, b, c ?? 1] }; }
    i = back;
    if (a == null) wrong(NAME.test(src.slice(i)) ? "A name in [ ] needs quotes: ['name']." : src[i] === "(" ? "A script in ( ) is not part of the standard. Use [-1] for the last one, or [?@.price < 10] to choose." : i >= src.length ? "The [ is never closed." : "In [ ] there is a number, a name in quotes, *, a range like 0:3 or a test like ?@.price < 10.");
    return { index: a };
  };
  const segments = () => {
    const out = [];
    for (;;) {
      const back = i;
      space();
      if (eat("[")) out.push(brackets(false));
      else if (eat("..")) {
        if (eat("[")) out.push(brackets(true)); else if (eat("*")) out.push({ deep: true, pick: [{ all: true }] }); else { const m = NAME.exec(src.slice(i)); if (!m) wrong("After .. there is a name, * or [ ]."); i += m[0].length; out.push({ deep: true, pick: [{ name: m[0] }] }); }
      } else if (eat(".")) {
        if (eat("*")) out.push({ pick: [{ all: true }] }); else { const m = NAME.exec(src.slice(i)); if (!m) wrong(/^\s/.test(src[i] ?? "") ? "There is a space after the dot." : "After the dot there is a name or *. Names with other signs go into brackets: ['my-name']."); i += m[0].length; if (src[i] === "-") wrong(`A name with a - goes into brackets: ['${/^[\w-]+/.exec(src.slice(i - m[0].length))[0]}'].`); out.push({ pick: [{ name: m[0] }] }); }
      } else { i = back; return out; }
    }
  };
  const brackets = (deep) => { const from = i - 1, pick = [selector()]; for (;;) { space(); if (eat(",")) { pick.push(selector()); continue; } if (eat("]")) return { deep, pick }; wrong(i >= src.length ? "The [ is never closed." : `“${src[i]}” is not expected here. Is a , or a ] missing?`, i >= src.length ? from : i); } };

  // Tests: || && ! ( ) comparisons, functions
  function or() { const all = [and()]; for (space(); eat("||"); space()) all.push(and()); return all.length > 1 ? { or: all } : all[0]; }
  function and() { const all = [basic()]; for (space(); eat("&&"); space()) all.push(basic()); return all.length > 1 ? { and: all } : all[0]; }
  function basic() {
    space();
    if (src[i] === "!" && src[i + 1] !== "=") { i += 1; space(); if (eat("(")) return { not: group() }; const from = i, v = value(); if (!v.query && !(v.call && (v.call === "match" || v.call === "search"))) wrong("After ! there is a path or a test in ( ).", from); return { not: exists(v) }; }
    if (eat("(")) return group();
    const from = i, a = value();
    space();
    const m = /^(==|!=|<=|>=|<|>)/.exec(src.slice(i));
    if (!m) { if (/^=~/.test(src.slice(i))) wrong("=~ is not in the standard. Write match(@.name, 'pattern') or search(@.name, 'pattern')."); if (src[i] === "=") wrong("To compare, write == with two signs."); if (/^(and|or|in)\b/i.test(src.slice(i))) wrong("Write && for and, || for or."); if (!a.query && !["match", "search"].includes(a.call)) wrong("This value is not compared with anything.", from); return exists(a); }
    i += m[0].length; space();
    const at = i, b = value();
    for (const [x, p] of [[a, from], [b, at]]) { if (x.query && !x.one) wrong("Only a path to a single value can be compared, without *, .. or ranges.", p); if (x.call === "match" || x.call === "search") wrong(`${x.call}() says yes or no by itself and is not compared.`, p); }
    return { cmp: m[0], a, b };
  }
  const exists = (v) => (v.query ? { exists: v } : { yes: v });
  function group() { const from = i - 1, t = or(); space(); if (!eat(")")) wrong("The ( is never closed.", from); return t; }
  function value() {
    space();
    const c = src[i];
    if (c === "'" || c === '"') return { value: string() };
    if (c === "@" || c === "$") { i += 1; const list = segments(); return { query: c, list, one: list.every((s) => !s.deep && s.pick.length === 1 && (s.pick[0].name != null || s.pick[0].index != null)) }; }
    const n = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(src.slice(i));
    if (n) { i += n[0].length; return { value: Number(n[0]) }; }
    const w = /^[a-z][a-z0-9_]*/i.exec(src.slice(i));
    if (w) {
      if (["true", "false", "null"].includes(w[0])) { i += w[0].length; return { value: { true: true, false: false, null: null }[w[0]] }; }
      if (src[i + w[0].length] === "(") {
        const from = i, args = FUNCS[w[0]];
        if (!args) wrong(`There is no function ${w[0]}(). The standard has length, count, match, search and value.`);
        i += w[0].length + 1;
        const got = [value()]; for (space(); eat(","); space()) got.push(value());
        if (!eat(")")) wrong("The ( is never closed.", from + w[0].length);
        if (got.length !== args) wrong(`${w[0]}() takes ${args === 1 ? "one value" : "two values"}.`, from);
        if (["count", "value"].includes(w[0]) ? !got[0].query : got.some((g) => g.query && !g.one)) wrong(["count", "value"].includes(w[0]) ? `${w[0]}() takes a path, such as @.*.` : `${w[0]}() takes a path to a single value.`, from);
        return { call: w[0], args: got };
      }
      wrong(`“${w[0]}” has no meaning here. A text needs quotes, a path starts with @ or $.`);
    }
    return wrong(i >= src.length ? "The test ends too early." : `“${c}” is not expected here.`);
  }
  if (/^\s|\s$/.test(src)) src = src.trim();
  if (!eat("$")) wrong("A path starts with $, the whole document: $.store.book[0].", 0);
  const list = segments();
  if (i < src.length) wrong(`“${src[i]}” is not expected here.`);
  return list;
}
const FUNCS = { length: 1, count: 1, value: 1, match: 2, search: 2 };

export function runPath(list, root) {
  const plain = (v) => numberOf(v) ?? v; // 1.0 is the number 1 in a test
  const equal = (x, y) => { const a = plain(x), b = plain(y); if (a === b) return true; if (a === NONE || b === NONE || typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false; if (Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => Object.hasOwn(b, x) && equal(a[x], b[x])); };
  const less = (x, y) => { const a = plain(x), b = plain(y); return typeof a === typeof b && (typeof a === "number" || typeof a === "string") && (typeof a === "string" ? cp(a, b) < 0 : a < b); };
  const cp = (a, b) => { const x = [...a], y = [...b]; for (let k = 0; k < Math.min(x.length, y.length); k++) { const d = x[k].codePointAt(0) - y[k].codePointAt(0); if (d) return d; } return x.length - y.length; };
  const made = new Map();
  const regex = (p, whole) => { const key = `${whole}${p}`; if (!made.has(key)) { let re = null; try { const q = p.replace(/\\.|\[(?:\\.|[^\]\\])*\]|\./gs, (m) => (m === "." ? "[^\\n\\r]" : m)); re = new RegExp(whole ? `^(?:${q})$` : q, "u"); } catch { /* the standard: no match */ } made.set(key, re); } return made.get(key); };
  const read = (v, node) => {
    if (v.query) { const r = walk(v.list, v.query === "$" ? root : node); return r.length ? r[0][1] : NONE; }
    if (!v.call) return v.value;
    if (v.call === "count") return walk(v.args[0].list, v.args[0].query === "$" ? root : node).length;
    if (v.call === "value") { const r = walk(v.args[0].list, v.args[0].query === "$" ? root : node); return r.length === 1 ? r[0][1] : NONE; }
    const a = read(v.args[0], node);
    if (v.call === "length") return typeof a === "string" ? [...a].length : Array.isArray(a) ? a.length : isMap(a) ? Object.keys(a).length : NONE;
    const b = read(v.args[1], node);
    return typeof a === "string" && typeof b === "string" && !!regex(b, v.call === "match")?.test(a);
  };
  const test = (t, node) => {
    if (t.or) return t.or.some((x) => test(x, node));
    if (t.and) return t.and.every((x) => test(x, node));
    if (t.not) return !test(t.not, node);
    if (t.exists) return walk(t.exists.list, t.exists.query === "$" ? root : node).length > 0;
    if (t.yes) return read(t.yes, node) === true;
    const a = read(t.a, node), b = read(t.b, node);
    const eq = () => (a === NONE && b === NONE) || equal(a, b);
    return { "==": eq, "!=": () => !eq(), "<": () => less(a, b), ">": () => less(b, a), "<=": () => less(a, b) || eq(), ">=": () => less(b, a) || eq() }[t.cmp]();
  };
  const kids = (v) => (Array.isArray(v) ? v.map((x, k) => [k, x]) : isMap(v) ? Object.entries(v) : []);
  function pick(s, [path, v], out) {
    const add = (k, x) => out.push([[...path, k], x]);
    if (s.all) kids(v).forEach(([k, x]) => add(k, x));
    else if (s.name != null) { if (isMap(v) && Object.hasOwn(v, s.name)) add(s.name, v[s.name]); } else if (s.index != null) { if (Array.isArray(v)) { const k = s.index < 0 ? v.length + s.index : s.index; if (k >= 0 && k < v.length) add(k, v[k]); } } else if (s.test) kids(v).forEach(([k, x]) => { if (test(s.test, x)) add(k, x); });
    else if (s.slice && Array.isArray(v)) {
      const [a, b, by] = s.slice, n = v.length, at = (x) => (x >= 0 ? x : n + x);
      if (by === 0) return;
      const start = at(a ?? (by > 0 ? 0 : n - 1)), end = b == null ? (by > 0 ? n : -n - 1) : at(b);
      if (by > 0) for (let k = Math.min(Math.max(start, 0), n); k < Math.min(Math.max(end, 0), n); k += by) add(k, v[k]);
      else for (let k = Math.min(Math.max(start, -1), n - 1), low = b == null ? -1 : Math.min(Math.max(end, -1), n - 1); k > low; k += by) add(k, v[k]);
    }
  }
  function walk(segs, from) {
    let now = [[[], from]];
    for (const s of segs) {
      const next = [];
      const visit = (node) => { for (const p of s.pick) pick(p, node, next); if (s.deep) for (const [k, x] of kids(node[1])) if (Array.isArray(x) || isMap(x)) visit([[...node[0], k], x]); };
      now.forEach(visit);
      now = next;
      if (now.length > 500_000) throw new Slip("This path finds more than 500,000 values.", 0);
    }
    return now;
  }
  return walk(list, root);
}
/** A place as the standard writes it: $['store']['book'][0] */
export const placeOf = (path) => `$${path.map((k) => (typeof k === "number" ? `[${k}]` : `['${k.replace(/[\\']/g, "\\$&").replace(/[\b\f\n\r\t]/g, (c) => `\\${"bfnrt"["\b\f\n\r\t".indexOf(c)]}`).replace(/[\u0000-\u001f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`)}']`)).join("")}`; // eslint-disable-line no-control-regex

export function askJson(text, path) {
  let doc, list;
  try { list = readPath(path); } catch (e) { return { slip: e.message, at: e.at }; }
  try { doc = exactJson(text); } catch (e) { return { json: String(e.message) }; }
  try { const all = runPath(list, doc); return { count: all.length, places: all.slice(0, 300).map(([p, v]) => [placeOf(p), JSON.stringify(v)]), values: JSON.stringify(all.map((r) => r[1]), null, 2) }; } catch (e) { return { slip: e.message, at: e.at ?? 0 }; }
}
