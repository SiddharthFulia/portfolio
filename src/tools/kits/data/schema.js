// JSON Schema: made from an example, and checked against one. The checker knows
// the vocabulary of draft 2020-12 and what older drafts wrote differently. It
// never fetches anything: a $ref can only point into the schema itself.
import { problem } from "../../problem.js";
import { checkJson, placeOf } from "./json-text.js";
import { count, slow, tooLong } from "./slow.js";

const parse = (text, which) => { tooLong(text); try { checkJson(text); } catch (e) { problem(which ? `In the ${which}: ${e.message[0].toLowerCase()}${e.message.slice(1)}` : e.message, which === "schema" ? undefined : e.at); } return JSON.parse(text); };
const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v === "number" ? (Number.isInteger(v) ? "integer" : "number") : typeof v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ── Formats ────────────────────────────────────────────────────
const day = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); return !!m && +m[2] > 0 && +m[2] < 13 && +m[3] > 0 && +m[3] <= new Date(Date.UTC(2000 + (+m[1] % 400), +m[2], 0)).getUTCDate(); };
const time = (s) => { const m = /^(\d\d):(\d\d):(\d\d)(\.\d+)?(z|[-+](\d\d):(\d\d))$/i.exec(s); return !!m && +m[1] < 24 && +m[2] < 60 && +m[3] <= 60 && +(m[6] ?? 0) < 24 && +(m[7] ?? 0) < 60; };
const v4 = (s) => /^((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(?!$)|$)){4}$/.test(s);
const v6 = (s) => { if (!/^[\da-f:.]+$/i.test(s) || s.split("::").length > 2 || /:::/.test(s)) return false; const tail = /(?:^|:)(\d+\.\d+\.\d+\.\d+)$/.exec(s); if (s.includes(".") && !(tail && v4(tail[1]))) return false; const parts = (tail ? s.slice(0, -tail[1].length) + "0:0" : s).split("::").map((p) => (p ? p.split(":") : [])); const n = parts.flat().length; return parts.flat().every((p) => /^[\da-f]{1,4}$/i.test(p)) && (parts.length === 2 ? n < 8 : n === 8); };
const FORMATS = {
  date: day, time, "date-time": (s) => /^.{10}[t]/i.test(s) && day(s.slice(0, 10)) && time(s.slice(11)),
  email: (s) => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*$/.test(s), hostname: (s) => s.length < 254 && /^(?!-)[a-z\d-]{1,63}(?<!-)(\.(?!-)[a-z\d-]{1,63}(?<!-))*$/i.test(s),
  uri: (s) => /^[a-z][a-z\d+.-]*:[^\s<>"{}|\\^`]*$/i.test(s), uuid: (s) => /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(s), ipv4: v4, ipv6: v6,
  regex: (s) => { try { new RegExp(s, "u"); return true; } catch { return false; } }, "json-pointer": (s) => /^(\/([^~/]|~[01])*)*$/.test(s),
};

// ── Making one ─────────────────────────────────────────────────
const GUESS = ["date-time", "date", "email", "uuid", "ipv4", "uri"];
function shapeOf(values, opts) {
  const out = {}, types = new Set(values.map(typeOf));
  if (types.has("number")) types.delete("integer");
  const list = [...types];
  out.type = list.length === 1 ? list[0] : list;
  const texts = values.filter((v) => typeof v === "string"), objects = values.filter((v) => typeOf(v) === "object"), lists = values.filter(Array.isArray);
  if (texts.length) { const f = GUESS.find((k) => texts.every((t) => t && (k !== "uri" || /^(https?|ftp|mailto):/i.test(t)) && FORMATS[k](t))); if (f) out.format = f; }
  if (objects.length) {
    const names = new Map();
    for (const o of objects) for (const k of Object.keys(o)) { if (!names.has(k)) names.set(k, []); names.get(k).push(o[k]); }
    out.properties = Object.fromEntries([...names].map(([k, v]) => [k, shapeOf(v, opts)]));
    const always = [...names].filter(([, v]) => v.length === objects.length).map(([k]) => k);
    if (opts.required && always.length) out.required = always;
    if (opts.strict) out.additionalProperties = false;
  }
  if (lists.length) { const inside = lists.flat(1); if (inside.length) out.items = shapeOf(inside, opts); }
  return out;
}
export const jsonSchemaMaker = {
  kind: "text",
  input: { label: "An example", mono: true, accept: ".json,.txt,application/json,text/*", placeholder: "JSON as it should look. A list of several entries gives a better schema.", sample: '[\n  { "id": 1, "name": "Ada", "email": "ada@example.com", "born": "1815-12-10", "tags": ["maths"] },\n  { "id": 2, "name": "Alan", "born": "1912-06-23", "tags": [], "score": 9.5 }\n]' },
  fields: [
    { id: "required", label: "What is always there is required", type: "switch", default: true },
    { id: "strict", label: "Forbid other names", type: "switch" },
  ],
  output: { label: "JSON Schema", file: "schema.json", mono: true, type: "application/schema+json" },
  run: slow("jsonSchemaMaker", (text, opts) => {
    const v = parse(text);
    return { text: JSON.stringify({ $schema: "https://json-schema.org/draft/2020-12/schema", ...shapeOf([v], opts) }, null, 2), note: "It is as good as the example: look over the types, and what is required." };
  }),
};

// ── Checking ───────────────────────────────────────────────────
const NAMES = { string: "a text", number: "a number", integer: "a whole number", boolean: "true or false", null: "null", array: "a list", object: "an object" };
const or = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} or ${l[l.length - 1]}`);
const show = (v) => { const s = JSON.stringify(v); return s.length > 60 ? `${s.slice(0, 57)}…` : s; };
const same = (a, b) => { if (a === b) return true; if (typeOf(a) !== typeOf(b) || typeof a !== "object" || !a) return false; if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i])); const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => has(b, x) && same(a[x], b[x])); };
const esc = (k) => String(k).replaceAll("~", "~0").replaceAll("/", "~1");

/** All mistakes: [{ at: "/pointer", words }]. */
export function checkSchema(data, schema) {
  if (typeof schema !== "boolean" && typeOf(schema) !== "object") problem("A schema is an object, for example {\"type\": \"object\"}.");
  const patterns = new Map(), anchors = new Map();
  const pattern = (p) => { if (!patterns.has(p)) { let r; try { r = new RegExp(p, "u"); } catch { try { r = new RegExp(p); } catch { problem(`The pattern ${show(p)} in the schema is not a regular expression.`); } } patterns.set(p, r); } return patterns.get(p); };
  const walk = (s, base) => { if (!s || typeof s !== "object") return; if (typeof s.$id === "string") { base = s.$id; anchors.set(base.replace(/#$/, ""), s); } for (const k of ["$anchor", "$dynamicAnchor"]) if (typeof s[k] === "string") { anchors.set(`#${s[k]}`, s); anchors.set(`${base}#${s[k]}`, s); } for (const v of Object.values(s)) walk(v, base); };
  walk(schema, "");
  const resolve = (ref) => {
    if (typeof ref !== "string") problem("A $ref in the schema is not a text.");
    if (anchors.has(ref)) return anchors.get(ref);
    const [file, part = ""] = ref.split("#");
    const root = !file ? schema : anchors.get(file) ?? [...anchors].find(([k]) => k && !k.startsWith("#") && k.endsWith(`/${file}`))?.[1];
    if (root === undefined) problem(`The schema points to ${show(ref)}, which is not inside it. This tool does not fetch other files.`);
    let s = root;
    for (const p of decodeURIComponent(part.replace(/%(?![\da-f]{2})/gi, "%25")).split("/").slice(1)) { const k = p.replaceAll("~1", "/").replaceAll("~0", "~"); if (s === null || typeof s !== "object" || !has(s, k)) problem(`The schema points to ${show(ref)}, and there is nothing at that place.`); s = s[k]; }
    if (part && part[0] !== "/") problem(`The schema points to ${show(ref)}, and nothing has that name.`);
    return s;
  };
  let steps = 0;
  /** { bad, props, items }: what is wrong, and which names and places a part of the schema has spoken for. */
  const check = (v, s, at, depth) => {
    const bad = [], props = new Set();
    let items = 0;
    if (++steps > 5e6) problem("Checking this takes too many steps. Is there a circle in the schema?");
    if (depth > 400) problem("The schema points to itself without end.");
    if (s === true) return { bad, props, items };
    if (s === false) return { bad: [{ at, words: "is not allowed here" }], props, items };
    if (typeOf(s) !== "object") problem(`A part of the schema is ${show(s)}. It should be an object, true or false.`);
    const no = (words, where = at) => bad.push({ at: where, words });
    const take = (r) => { r.props.forEach((p) => props.add(p)); items = Math.max(items, r.items); };
    const within = (sub, x = v, where = at) => check(x, sub, where, depth + 1);
    const all = (r) => { bad.push(...r.bad); take(r); };
    const type = typeOf(v);
    if (has(s, "$ref")) all(within(resolve(s.$ref)));
    if (has(s, "$dynamicRef")) all(within(resolve(s.$dynamicRef)));
    if (has(s, "type")) { const t = [s.type].flat(); const unknown = t.find((x) => !NAMES[x]); if (unknown !== undefined) problem(`The schema names the type ${show(unknown)}. There are ${or(Object.keys(NAMES))}.`); if (!t.some((x) => x === type || (x === "number" && type === "integer"))) no(`should be ${or(t.map((x) => NAMES[x]))}, and is ${NAMES[type]}`); }
    if (has(s, "enum") && Array.isArray(s.enum) && !s.enum.some((e) => same(e, v))) no(`should be ${s.enum.length > 8 ? "one of the allowed values" : or(s.enum.map(show))}, and is ${show(v)}`);
    if (has(s, "const") && !same(s.const, v)) no(`should be ${show(s.const)}, and is ${show(v)}`);
    if (typeof v === "number") {
      const lowOpen = s.exclusiveMinimum === true, highOpen = s.exclusiveMaximum === true;
      if (typeof s.minimum === "number" && (lowOpen ? v <= s.minimum : v < s.minimum)) no(`should be ${lowOpen ? "more than" : "at least"} ${s.minimum}, and is ${v}`);
      if (typeof s.maximum === "number" && (highOpen ? v >= s.maximum : v > s.maximum)) no(`should be ${highOpen ? "less than" : "at most"} ${s.maximum}, and is ${v}`);
      if (typeof s.exclusiveMinimum === "number" && v <= s.exclusiveMinimum) no(`should be more than ${s.exclusiveMinimum}, and is ${v}`);
      if (typeof s.exclusiveMaximum === "number" && v >= s.exclusiveMaximum) no(`should be less than ${s.exclusiveMaximum}, and is ${v}`);
      if (s.multipleOf > 0) { const q = v / s.multipleOf; if (!Number.isInteger(q) && Math.abs(q - Math.round(q)) > 1e-9 * Math.max(1, Math.abs(q))) no(`should be a multiple of ${s.multipleOf}, and is ${v}`); }
    }
    if (typeof v === "string") {
      const n = /[\ud800-\udfff]/.test(v) ? [...v].length : v.length;
      if (n < s.minLength) no(`should have at least ${count(s.minLength, "sign")}, and has ${n}`);
      if (n > s.maxLength) no(`should have at most ${count(s.maxLength, "sign")}, and has ${n}`);
      if (typeof s.pattern === "string" && !pattern(s.pattern).test(v)) no(`${show(v)} does not fit the pattern ${s.pattern}`);
      if (typeof s.format === "string" && FORMATS[s.format] && !FORMATS[s.format](v)) no(`${show(v)} is not written as ${/^[aeiou]/.test(s.format) ? "an" : "a"} ${s.format}`);
    }
    if (Array.isArray(v)) {
      if (v.length < s.minItems) no(`should have at least ${count(s.minItems, "entry", "entries")}, and has ${v.length}`);
      if (v.length > s.maxItems) no(`should have at most ${count(s.maxItems, "entry", "entries")}, and has ${v.length}`);
      if (s.uniqueItems === true) { const seen = new Map(); v.some((x, i) => { const k = typeof x === "object" && x ? "o" : typeof x + String(x); const l = seen.get(k) ?? []; if (l.some((e) => same(e, x))) { no(`is there twice: ${show(x)}`, `${at}/${i}`); return true; } l.push(x); seen.set(k, l); return false; }); }
      const first = Array.isArray(s.prefixItems) ? s.prefixItems : Array.isArray(s.items) ? s.items : [];
      first.slice(0, v.length).forEach((sub, i) => bad.push(...within(sub, v[i], `${at}/${i}`).bad));
      items = Math.max(items, Math.min(first.length, v.length));
      const rest = Array.isArray(s.items) ? s.additionalItems : s.items;
      if (rest !== undefined) { for (let i = first.length; i < v.length; i++) { if (rest === false) no(first.length ? `is one entry too many, only ${first.length} are allowed` : "is not allowed, the list should be empty", `${at}/${i}`); else bad.push(...within(rest, v[i], `${at}/${i}`).bad); } items = v.length; }
      if (has(s, "contains")) { const fit = v.map((x, i) => !within(s.contains, x, `${at}/${i}`).bad.length), n = fit.filter(Boolean).length, min = s.minContains ?? 1; if (n < min) no(`should have at least ${count(min, "entry", "entries")} of a certain kind, and has ${n}`); if (n > s.maxContains) no(`should have at most ${s.maxContains} entries of a certain kind, and has ${n}`); s.unevaluatedItems !== undefined && fit.forEach((f, i) => { if (f && i === items) items++; }); }
    }
    if (type === "object") {
      const names = Object.keys(v);
      if (Array.isArray(s.required)) for (const k of s.required) if (!has(v, k)) no(`the name ${show(k)} is missing`);
      if (names.length < s.minProperties) no(`should have at least ${count(s.minProperties, "name")}, and has ${names.length}`);
      if (names.length > s.maxProperties) no(`should have at most ${count(s.maxProperties, "name")}, and has ${names.length}`);
      for (const [k, list] of Object.entries(s.dependentRequired ?? {})) if (has(v, k)) for (const n of list) if (!has(v, n)) no(`the name ${show(n)} is missing, it is needed together with ${show(k)}`);
      for (const [k, sub] of Object.entries({ ...s.dependencies, ...s.dependentSchemas })) if (has(v, k)) { if (Array.isArray(sub)) { for (const n of sub) if (!has(v, n)) no(`the name ${show(n)} is missing, it is needed together with ${show(k)}`); } else all(within(sub)); }
      const mine = new Set(), patternList = Object.entries(s.patternProperties ?? {}).map(([p, sub]) => [pattern(p), sub]);
      for (const k of names) {
        if (has(s, "propertyNames")) within(s.propertyNames, k, `${at}/${esc(k)}`).bad.forEach((b) => no(`the name itself ${b.words}`, `${at}/${esc(k)}`));
        const where = `${at}/${esc(k)}`;
        if (s.properties && has(s.properties, k)) { mine.add(k); bad.push(...within(s.properties[k], v[k], where).bad); }
        for (const [p, sub] of patternList) if (p.test(k)) { mine.add(k); bad.push(...within(sub, v[k], where).bad); }
        if (!mine.has(k) && has(s, "additionalProperties")) { mine.add(k); if (s.additionalProperties === false) no(`the name ${show(k)} is not allowed`, where); else bad.push(...within(s.additionalProperties, v[k], where).bad); }
      }
      mine.forEach((k) => props.add(k));
    }
    if (Array.isArray(s.allOf)) s.allOf.forEach((sub) => all(within(sub)));
    if (Array.isArray(s.anyOf)) { const r = s.anyOf.map((sub) => within(sub)), good = r.filter((x) => !x.bad.length); if (good.length) good.forEach(take); else nearest(r, no); }
    if (Array.isArray(s.oneOf)) { const r = s.oneOf.map((sub) => within(sub)), good = r.filter((x) => !x.bad.length); if (good.length === 1) take(good[0]); else if (good.length) no(`fits ${good.length} of the allowed shapes, and should fit only one`); else nearest(r, no); }
    if (has(s, "not") && !within(s.not).bad.length) no("has the one shape that is not allowed here");
    if (has(s, "if")) { const r = within(s.if); if (!r.bad.length) { take(r); if (has(s, "then")) all(within(s.then)); } else if (has(s, "else")) all(within(s.else)); }
    if (type === "object" && has(s, "unevaluatedProperties")) for (const k of Object.keys(v)) if (!props.has(k)) { if (s.unevaluatedProperties === false) no(`the name ${show(k)} is not allowed`, `${at}/${esc(k)}`); else bad.push(...within(s.unevaluatedProperties, v[k], `${at}/${esc(k)}`).bad); props.add(k); }
    if (Array.isArray(v) && has(s, "unevaluatedItems")) { for (let i = items; i < v.length; i++) if (s.unevaluatedItems === false) no("is one entry too many", `${at}/${i}`); else bad.push(...within(s.unevaluatedItems, v[i], `${at}/${i}`).bad); items = v.length; }
    return { bad, props, items };
  };
  const nearest = (r, no) => {
    const best = r.reduce((a, b) => (b.bad.length < a.bad.length ? b : a), r[0]);
    if (!best) return no("fits none of the allowed shapes");
    if (r.length === 1 || best.bad.length < 3) return best.bad.forEach((b) => no(r.length === 1 ? b.words : `${b.words} (in the shape that fits best)`, b.at));
    return no(`fits none of the ${r.length} allowed shapes`);
  };
  const seen = new Set();
  return check(data, schema, "", 0).bad.filter((b) => { const k = `${b.at}\n${b.words}`; return !seen.has(k) && seen.add(k); });
}

/** Where the values of some pointers stand in the text: Map of pointer -> index. */
export function whereIs(text, pointers) {
  const want = new Set(pointers), out = new Map(), stack = [];
  let i = 0, path = "", name = null;
  const start = () => { const top = stack[stack.length - 1]; if (!top) return ""; return top.list ? `${top.path}/${top.n++}` : `${top.path}/${esc(name)}`; };
  const string = () => { const from = i++; while (i < text.length && text[i] !== '"') i += text[i] === "\\" ? 2 : 1; i++; return text.slice(from, i); };
  while (i < text.length && out.size < want.size) {
    const c = text[i];
    if (/[\s,:\ufeff]/.test(c)) { i++; continue; }
    if (c === "}" || c === "]") { stack.pop(); i++; continue; }
    const top = stack[stack.length - 1];
    if (c === '"' && top && !top.list && !top.value) { name = JSON.parse(string()); top.value = true; continue; }
    path = start();
    if (top) top.value = false;
    if (want.has(path) && !out.has(path)) out.set(path, i);
    if (c === "{" || c === "[") { stack.push({ list: c === "[", n: 0, path, value: false }); i++; } else if (c === '"') string(); else while (i < text.length && !/[\s,:}\]]/.test(text[i])) i++;
  }
  return out;
}

export const jsonSchemaCheck = {
  kind: "text",
  input: { label: "Your JSON", mono: true, accept: ".json,.txt,application/json,text/*", sample: '{\n  "name": "Ada",\n  "age": -3,\n  "email": "ada at example.com",\n  "tags": ["maths", 7]\n}' },
  second: { label: "The schema", mono: true, accept: ".json,.txt,application/json,text/*", sample: '{\n  "type": "object",\n  "required": ["name", "email", "city"],\n  "properties": {\n    "name": { "type": "string", "minLength": 1 },\n    "age": { "type": "integer", "minimum": 0 },\n    "email": { "type": "string", "format": "email" },\n    "tags": { "type": "array", "items": { "type": "string" } }\n  }\n}' },
  nothing: "Put in the JSON and its schema. What does not fit is listed here.",
  run: slow("jsonSchemaCheck", (text, _, second) => {
    const data = parse(text, "JSON"), schema = parse(second, "schema");
    const bad = checkSchema(data, schema);
    if (!bad.length) return { big: { value: "It fits", note: "The JSON follows the schema." } };
    const at = whereIs(text, new Set(bad.map((b) => b.at)));
    const rows = bad.slice(0, 5000).map((b) => [at.has(b.at) ? placeOf(text, at.get(b.at)).line : "", b.at || "everything", b.words]).sort((a, b) => a[0] - b[0]);
    const big = { value: count(bad.length, "mistake") };
    if (rows.length <= 100) return { big, rows: rows.map(([line, where, words]) => [line ? `Line ${line}` : "Somewhere", words, where]) };
    return { big, table: { head: ["Line", "Where", "What is wrong"], rows, file: "mistakes.csv" } };
  }, undefined, { always: true, limit: 8000 }),
};
