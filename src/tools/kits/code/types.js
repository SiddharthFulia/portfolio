// Types out of an example in JSON. First the shape is worked out for every place,
// then it is written in one language.
import { problem } from "../../problem.js";
import { count, lineAt, plural } from "./common.js";

const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:?\d\d)$/;
/** { kinds: Set of "text" "date" "whole" "real" "yes" , nil, list, object: Map of [name, { shape, seen }], seen } */
class Real { constructor(v) { this.v = v; } } // 4.0 is no whole number, although JavaScript thinks so
const empty = () => ({ kinds: new Set(), nil: false, list: null, object: null, seen: 0 });
function learn(shape, v) {
  if (v === null) { shape.nil = true; return shape; }
  if (v instanceof Real) { shape.kinds.add("real"); return shape; }
  if (Array.isArray(v)) { shape.list ??= empty(); v.forEach((x) => learn(shape.list, x)); return shape; }
  if (typeof v === "object") { shape.object ??= new Map(); shape.seen += 1; for (const [k, x] of Object.entries(v)) { if (!shape.object.has(k)) shape.object.set(k, { shape: empty(), seen: 0 }); const f = shape.object.get(k); f.seen += 1; learn(f.shape, x); } return shape; }
  shape.kinds.add(typeof v === "string" ? (DATE.test(v) ? "date" : "text") : typeof v === "boolean" ? "yes" : Number.isInteger(v) ? "whole" : "real");
  return shape;
}
const words = (s) => s.replace(/([a-z\d])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").normalize("NFKD").replace(/[^A-Za-z\d]+/g, " ").trim().split(/\s+/).filter(Boolean);
export const pascal = (s) => { const w = words(s).map((x) => x[0].toUpperCase() + x.slice(1).toLowerCase()).join(""); return /^[A-Za-z]/.test(w) ? w : w ? `N${w}` : "Item"; };
const camel = (s) => { const p = pascal(s); return p[0].toLowerCase() + p.slice(1); };
const snake = (s) => { const w = words(s).join("_").toLowerCase(); return /^[a-z]/.test(w) ? w : w ? `n${w}` : "item"; };
const single = (s) => (/(?:s|x|z|ch|sh)es$/i.test(s) && !/(?:ases|uses|oses)$/i.test(s) ? s.slice(0, -2) : /[^aeiou]ies$/i.test(s) ? `${s.slice(0, -3)}y` : /[^su]s$/i.test(s) ? s.slice(0, -1) : s);

/** Shapes as a tree of plain types, with a name for each object; equal objects share one. */
function plan(shape, root) {
  const types = [], used = new Set(["String", "Date", "Object", "List", "Any", "Option", "Vec", "Record", "Array", "Number", "Boolean", "Map", "Set", "Error", "Function", "Symbol", "Promise", "BaseModel", "Optional", "JsonElement", "Double", "Long", "Int", "Box", "Result", "Some", "None", "Self", "Type", "Task", "Action", "Field"]), same = new Map();
  const free = (want) => { let n = want, i = 2; while (used.has(n)) { n = `${want}${i}`; i += 1; } used.add(n); return n; };
  const of = (s, name) => {
    const all = [];
    if (s.kinds.has("text") || s.kinds.has("date")) all.push({ is: s.kinds.has("text") ? "text" : "date" });
    if (s.kinds.has("real")) all.push({ is: "real" }); else if (s.kinds.has("whole")) all.push({ is: "whole" });
    if (s.kinds.has("yes")) all.push({ is: "yes" });
    if (s.list) all.push({ is: "list", of: of(s.list, single(name)) });
    if (s.object) all.push(objectOf(s, name));
    const t = all.length === 0 ? { is: "any" } : all.length === 1 ? all[0] : { is: "either", all };
    return s.nil ? { ...t, nil: true } : t;
  };
  const objectOf = (s, name) => {
    const label = free(pascal(name)), fields = [...s.object].map(([key, f]) => ({ key, type: of(f.shape, key), maybe: f.seen < s.seen }));
    const print = JSON.stringify(fields), twin = same.get(print);
    if (twin && fields.length) { used.delete(label); return { is: "object", name: twin }; }
    same.set(print, label); types.push({ name: label, fields }); return { is: "object", name: label };
  };
  const top = of(shape, root); return { top, types }; // what is needed comes before what needs it
}
const kw = (s) => new Set(s.split(" "));
const PY = kw("and as assert async await break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return True False try while with yield"), RS = kw("as break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self static struct super trait true type unsafe use where while async await dyn abstract become box do final macro override priv typeof unsized virtual yield try"), KT = kw("as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while"), CS = kw("abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while");
/** Names in one object, each only once. */
const names = (fields, make, bad) => { const used = new Set(); return fields.map((f) => { let n = make(f.key); if (bad?.has(n)) n += "_"; const base = n; for (let i = 2; used.has(n); i++) n = `${base}${i}`; used.add(n); return n; }); };
const q = (s) => JSON.stringify(s), isName = (s) => /^[A-Za-z_$][\w$]*$/.test(s);

const WRITE = {
  ts({ top, types }) {
    const t = (x) => { const s = { text: "string", date: "string", whole: "number", real: "number", yes: "boolean", any: "unknown" }[x.is] ?? (x.is === "object" ? x.name : x.is === "either" ? x.all.map(t).join(" | ") : ((i) => (/[ |]/.test(i) ? `(${i})[]` : `${i}[]`))(t(x.of))); return x.nil && x.is !== "any" ? `${s} | null` : s; };
    const out = types.map((y) => (y.fields.length ? `export interface ${y.name} {\n${y.fields.map((f) => `  ${isName(f.key) ? f.key : q(f.key)}${f.maybe ? "?" : ""}: ${t(f.type)};${hasDate(f.type) ? " // date and time" : ""}`).join("\n")}\n}` : `export type ${y.name} = Record<string, never>;`));
    return `${top.is === "object" && !top.nil ? "" : `export type ${rootName(top)} = ${t(top)};\n\n`}${out.join("\n\n")}\n`;
  },
  zod({ top, types }) {
    const v = (n) => `${n[0].toLowerCase()}${n.slice(1)}Schema`, t = (x) => { const s = { text: "z.string()", date: "z.iso.datetime({ offset: true })", whole: "z.number().int()", real: "z.number()", yes: "z.boolean()", any: "z.unknown()" }[x.is] ?? (x.is === "object" ? v(x.name) : x.is === "either" ? `z.union([${x.all.map(t).join(", ")}])` : `z.array(${t(x.of)})`); return x.nil && x.is !== "any" ? `${s}.nullable()` : s; };
    const out = types.map((y) => `export const ${v(y.name)} = z.object({\n${y.fields.map((f) => `  ${isName(f.key) && f.key !== "__proto__" ? f.key : q(f.key)}: ${t(f.type)}${f.maybe ? ".optional()" : ""},`).join("\n")}\n});\nexport type ${y.name} = z.infer<typeof ${v(y.name)}>;`);
    return `import { z } from "zod";\n\n${out.join("\n\n")}\n${top.is === "object" && !top.nil ? "" : `\nexport const ${v(rootName(top))} = ${t(top)};\nexport type ${rootName(top)} = z.infer<typeof ${v(rootName(top))}>;\n`}`;
  },
  go({ top, types }) {
    let time = false; const t = (x, star) => { const s = { text: "string", whole: "int64", real: "float64", yes: "bool", any: "any", either: "any" }[x.is] ?? (x.is === "date" ? ((time = true), "time.Time") : x.is === "object" ? x.name : `[]${t(x.of)}`); return (x.nil || star) && !/^(any|\[\])/.test(s) ? `*${s}` : s; };
    const out = types.map((y) => { const n = names(y.fields, goName), rows = y.fields.map((f, i) => [n[i], t(f.type, f.maybe), /[",`\\]/.test(f.key) ? "// its name does not fit into a tag" : `\`json:"${f.key}${f.maybe ? ",omitempty" : ""}"\``]), a = Math.max(0, ...rows.map((r) => r[0].length)), b = Math.max(0, ...rows.map((r) => r[1].length)); return `type ${y.name} struct {\n${rows.map((r) => `\t${r[0].padEnd(a)} ${r[1].padEnd(b)} ${r[2]}`).join("\n")}\n}`; });
    const head = top.is === "object" ? "" : `type ${rootName(top)} ${t(top)}\n\n`; return `package main\n\n${time ? 'import "time"\n\n' : ""}${head}${out.join("\n\n")}\n`;
  },
  python({ top, types }) {
    const uses = new Set(), t = (x) => { const s = { text: "str", whole: "int", real: "float", yes: "bool" }[x.is] ?? (x.is === "date" ? (uses.add("d"), "datetime") : x.is === "any" ? (uses.add("a"), "Any") : x.is === "object" ? x.name : x.is === "either" ? x.all.map(t).join(" | ") : `list[${t(x.of)}]`); return x.nil && x.is !== "any" ? `${s} | None` : s; };
    const out = types.map((y) => { const n = names(y.fields, snake, PY); return `class ${y.name}(BaseModel):\n${y.fields.map((f, i) => { const alias = n[i] !== f.key, s = t(f.type); if (alias) uses.add("f"); return `    ${n[i]}: ${f.maybe && !/None$/.test(s) ? `${s} | None` : s}${alias ? ` = Field(${f.maybe ? "default=None, " : ""}alias=${q(f.key)})` : f.maybe ? " = None" : ""}`; }).join("\n") || "    pass"}`; });
    const last = top.is === "object" && !top.nil ? "" : `\n\n${rootName(top)} = ${t(top)}`;
    return `${uses.has("d") ? "from datetime import datetime\n" : ""}${uses.has("a") ? "from typing import Any\n" : ""}${uses.has("d") || uses.has("a") ? "\n" : ""}from pydantic import BaseModel${uses.has("f") ? ", Field" : ""}\n\n\n${out.join("\n\n\n")}${last}\n`;
  },
  rust({ top, types }) {
    const t = (x, maybe) => { const s = { text: "String", date: "String", whole: "i64", real: "f64", yes: "bool", any: "serde_json::Value", either: "serde_json::Value" }[x.is] ?? (x.is === "object" ? x.name : `Vec<${t(x.of)}>`); return x.nil || maybe ? `Option<${s}>` : s; };
    const out = types.map((y) => { const n = names(y.fields, snake, RS); return `#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct ${y.name} {\n${y.fields.map((f, i) => `${n[i] !== f.key ? `    #[serde(rename = ${q(f.key)})]\n` : ""}${f.maybe ? '    #[serde(default, skip_serializing_if = "Option::is_none")]\n' : ""}    pub ${n[i]}: ${t(f.type, f.maybe)},`).join("\n")}\n}`; });
    return `use serde::{Deserialize, Serialize};\n\n${top.is === "object" ? "" : `pub type ${rootName(top)} = ${t(top)};\n\n`}${out.join("\n\n")}\n`;
  },
  cs({ top, types }) {
    const t = (x, maybe) => { const s = { text: "string", date: "DateTimeOffset", whole: "long", real: "double", yes: "bool", any: "JsonElement", either: "JsonElement" }[x.is] ?? (x.is === "object" ? x.name : `List<${t(x.of)}>`); return x.nil || maybe ? `${s}?` : s; };
    const out = types.map((y) => { const n = names(y.fields, (k) => { const p = pascal(k); return p === y.name ? `${p}Value` : p; }, CS); return `public record ${y.name}(\n${y.fields.map((f, i) => `    [property: JsonPropertyName(${q(f.key)})] ${t(f.type, f.maybe)} ${n[i]}${f.maybe && y.fields.slice(i).every((g) => g.maybe) ? " = null" : ""}`).join(",\n")}\n);`; });
    const body = out.join("\n\n"); return `using System;\nusing System.Collections.Generic;\nusing System.Text.Json;\nusing System.Text.Json.Serialization;\n\n${top.is === "object" ? "" : `// The whole is a ${t(top)}\n\n`}${body}\n`;
  },
  kotlin({ top, types }) {
    const t = (x, maybe) => { const s = { text: "String", date: "String", whole: "Long", real: "Double", yes: "Boolean", any: "JsonElement", either: "JsonElement" }[x.is] ?? (x.is === "object" ? x.name : `List<${t(x.of)}>`); return x.nil || maybe ? `${s}?` : s; };
    const out = types.map((y) => { const n = names(y.fields, camel, KT); return `@Serializable\n${y.fields.length ? "data " : ""}class ${y.name}${y.fields.length ? `(\n${y.fields.map((f, i) => `    ${n[i] !== f.key ? `@SerialName(${q(f.key).replace(/\$/g, "\\$")}) ` : ""}val ${n[i]}: ${t(f.type, f.maybe)}${f.maybe ? " = null" : ""},`).join("\n")}\n)` : ""}`; });
    const body = out.join("\n\n"); return `import kotlinx.serialization.*\n${/JsonElement/.test(body) ? "import kotlinx.serialization.json.JsonElement\n" : ""}\n${top.is === "object" ? "" : `typealias ${rootName(top)} = ${t(top)}\n\n`}${body}\n`;
  },
};
const goName = (k) => pascal(k).replace(/(Id|Url|Api|Http|Json|Html|Uuid|Ip)(?=$|[A-Z])/g, (m) => m.toUpperCase());
const hasDate = (x) => x.is === "date" || (x.is === "list" && hasDate(x.of)), rootName = (top) => (top.name ? `${top.name}OrNull` : top.root);
const LANGS = { ts: ["TypeScript", "ts", "types.ts"], zod: ["Zod, with checks", "ts", "schema.ts"], python: ["Python, Pydantic", "python", "models.py"], go: ["Go", "go", "types.go"], rust: ["Rust, serde", "rust", "types.rs"], cs: ["C#", "csharp", "Types.cs"], kotlin: ["Kotlin", "kotlin", "Types.kt"] };
export const jsonToTypes = {
  kind: "text",
  input: { label: "An example in JSON", demo: true, mono: true, sample: '{\n  "id": 42,\n  "guest": { "name": "Ada", "email": null },\n  "createdAt": "2026-12-30T09:15:00Z",\n  "items": [\n    { "tea": "Assam", "price": 4.5, "gift": true },\n    { "tea": "Sencha", "price": 6, "note": "extra hot" }\n  ]\n}' },
  fields: [{ id: "to", label: "Language", type: "choice", options: Object.entries(LANGS).map(([k, v]) => [k, v[0]]) }, { id: "name", label: "Name of the whole", type: "text", default: "Order" }],
  output: { label: "Types" },
  run(text, { to, name }) {
    let v; try { v = JSON.parse(text, (k, x, at) => (typeof x === "number" && /[.eE]/.test(at?.source ?? "") ? new Real(x) : x)); } catch (e) { const at = /position (\d+)/.exec(e.message); problem(`This is not JSON yet${at ? `: something is wrong in line ${lineAt(text, Number(at[1]))}` : ""}. The JSON repair tool on the data shelf can help.`); }
    if (v === null || typeof v !== "object" || v instanceof Real) problem("Paste an object { … } or a list [ … ], so that there is something to describe.");
    const root = pascal(name || "Root"), tree = plan(learn(empty(), v), Array.isArray(v) && single(root) !== root ? single(root) : root), [label, lang, file] = LANGS[to];
    if (to !== "zod" && to !== "python") tree.types.reverse();
    if (tree.types.length > 400) problem("That gives more than 400 types. Take a smaller example.");
    if (Array.isArray(v)) tree.top.root = tree.types.some((x) => x.name === root) ? `${root}List` : root;
    const maybe = tree.types.reduce((n, x) => n + x.fields.filter((f) => f.maybe).length, 0), all = JSON.stringify(tree), notes = [];
    if (maybe) notes.push(`${plural(maybe, "field is", "fields are")} not in every entry, so ${maybe === 1 ? "it is" : "they are"} optional.`);
    if (/"is":"any"/.test(all)) notes.push("Empty lists and null do not tell what belongs there. Put a full example in to know.");
    return { text: `${WRITE[to](tree).trimEnd()}\n`, label, lang, file, stats: [["Types", count(tree.types.length)], ["Fields", count(tree.types.reduce((n, x) => n + x.fields.length, 0))]], note: notes.join(" ") || undefined };
  },
};
