// YAML and JSON. Read and written by js-yaml; big numbers and the order of
// names stay as they are, which plain JavaScript objects would not do.
import { CORE_SCHEMA, DUMP_SCHEMA, NOT_RESOLVED, defineScalarTag, dump, loadAll, mergeTag, realMapTag } from "js-yaml";
import { problem } from "../../problem.js";
import { checkJson, readTree, writeTree } from "./json-text.js";
import { count, slow, tooLong } from "./slow.js";

class Num { constructor(text) { this.text = text; } }
const DIGITS = ["-", "+", ".", ..."0123456789"];
const JSON_NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][-+]?\d+)?$/;
const lost = { infinite: false };
/** A number of YAML as JSON writes it, or null when it is none. */
function numberText(s) {
  if (/^[-+]?\d+$/.test(s)) return s.replace(/^\+/, "").replace(/^(-?)0+(?=\d)/, "$1");
  if (/^0o[0-7]+$|^0x[\da-f]+$/i.test(s)) return BigInt(s).toString();
  if (/^[-+]?(\.\d+|\d+(\.\d*)?)([eE][-+]?\d+)?$/.test(s)) { const t = s.replace(/^\+/, "").replace(/^(-?)\./, "$10.").replace(/\.(?=$|e)/i, "").replace(/^(-?)0+(?=\d)/, "$1"); return JSON_NUMBER.test(t) ? t : String(Number(t)); }
  return null;
}
// what older readers take for a number, 12:30:45 too, is written in quotes
const looksLike = (name) => (s) => DUMP_SCHEMA.lookupScalarTag(name).checkPattern(s);
const intTag = defineScalarTag("tag:yaml.org,2002:int", { implicit: true, checkPattern: looksLike("tag:yaml.org,2002:int"), implicitFirstChars: DIGITS, resolve: (s) => { const t = /[.e]/i.test(s) && !/^0x/i.test(s) ? null : numberText(s); return t === null ? NOT_RESOLVED : new Num(t); }, identify: (d) => d instanceof Num && !/[.e]/i.test(d.text), represent: (d) => d.text });
const floatTag = defineScalarTag("tag:yaml.org,2002:float", { implicit: true, checkPattern: looksLike("tag:yaml.org,2002:float"), implicitFirstChars: DIGITS, resolve: (s) => { if (/^([-+]?\.inf|\.nan)$/i.test(s)) { lost.infinite = true; return null; } const t = numberText(s); return t === null ? NOT_RESOLVED : new Num(t); }, identify: (d) => d instanceof Num, represent: (d) => (/\.|^-?\d+$/.test(d.text) ? d.text : d.text.replace(/e/i, ".0e")) });
// a number has to look like one for older YAML readers too: 1e3 is written 1.0e+3
const READ = CORE_SCHEMA.withTags(mergeTag, realMapTag, intTag, floatTag);
const WRITE = DUMP_SCHEMA.withTags(realMapTag, intTag, floatTag);

function toTree(v, depth = 0) {
  if (depth > 1500) problem("This is nested more than 1,500 levels deep.");
  if (v instanceof Num) return v.text;
  if (Array.isArray(v)) return { a: v.map((e) => toTree(e, depth + 1)) };
  if (v instanceof Map) return { o: [...v].map(([k, e]) => [JSON.stringify(k instanceof Num ? k.text : k !== null && typeof k === "object" ? writeTree(toTree(k), "") : String(k)), toTree(e, depth + 1)]) };
  return JSON.stringify(v ?? null);
}
const fromTree = (n) => (typeof n === "string" ? (n[0] === '"' || n === "true" || n === "false" || n === "null" ? JSON.parse(n) : new Num(n)) : n.a ? n.a.map(fromTree) : new Map(n.o.map(([k, v]) => [JSON.parse(k), fromTree(v)])));

const WORDS = [
  [/unexpected end of the stream/i, "the text ends, and something that was opened is not closed yet"],
  [/bad indentation of a mapping entry/i, "the spaces in front do not fit the lines above, or a value with a : in it needs quotes"],
  [/end of the stream or a document separator/i, "this line does not fit the ones above. A list and names can't stand on the same level"],
  [/bad indentation of a sequence entry/i, "the spaces in front of this list entry do not fit the lines above"],
  [/tab characters must not be used/i, "there is a tab in front. YAML wants spaces"],
  [/duplicated mapping key/i, "this name is there twice"],
  [/unidentified alias "?([^"]*)"?/i, (m) => `*${m[1]} is used, and there is no &${m[1]} above`],
  [/can not read a block mapping entry/i, "a name with a : was expected here"],
  [/unknown (?:scalar )?tag/i, "this ! tag is not known here"],
];
export function readYaml(text) {
  lost.infinite = false;
  try { return loadAll(text.replace(/^\ufeff/, ""), { schema: READ, maxAliases: 10_000 }).map((d) => toTree(d)); } catch (e) {
    if (e.name !== "YAMLException") throw e;
    if (!e.mark) problem(`This YAML can't be read: ${e.reason ?? e.message}.`);
    const { line, column, position } = e.mark, known = WORDS.map(([p, w]) => { const m = p.exec(e.reason); return m && (typeof w === "string" ? w : w(m)); }).find(Boolean);
    const start = text.lastIndexOf("\n", Math.max(0, position - 1)) + 1;
    return problem(`Line ${line + 1}, column ${column + 1}: ${known ?? e.reason}.`, [Math.min(start, text.length), Math.max(start + 1, Math.min(text.length, position + 1))]);
  }
}

export const yamlToJson = {
  kind: "text",
  input: { label: "Your YAML", mono: true, accept: ".yml,.yaml,.txt,text/*", placeholder: "Paste YAML here, or drop a file.", sample: "# a small server\nname: web\nreplicas: 3\nports: [80, 443]\nenv: &base\n  LOG: info\n  TOKEN: \"0123\"\ntest:\n  <<: *base\n  LOG: debug\nnotes: |\n  First line\n  Second line\n" },
  fields: [{ id: "step", label: "Indent", type: "choice", options: [["2", "2 spaces"], ["4", "4 spaces"], ["none", "One line"]] }],
  output: { label: "JSON", file: "data.json", mono: true, type: "application/json" },
  run: slow("yamlToJson", (text, { step }) => {
    tooLong(text);
    const docs = readYaml(text);
    if (!docs.length) problem("There is no YAML in this text yet.");
    const notes = [docs.length > 1 && `The ${docs.length} documents became one list.`, lost.infinite && "JSON has no endless number, so .inf and .nan became null.", /(^|\s)#/.test(text) && "Comments don't exist in JSON, so they are gone."].filter(Boolean);
    return { text: writeTree(docs.length > 1 ? { a: docs } : docs[0], { 2: "  ", 4: "    ", none: "" }[step], true), note: notes.join(" ") };
  }),
};

export const jsonToYaml = {
  kind: "text",
  input: { label: "Your JSON", mono: true, accept: ".json,.txt,application/json,text/*", placeholder: "Paste JSON here, or drop a file.", sample: '{\n  "name": "web",\n  "replicas": 3,\n  "ports": [80, 443],\n  "env": { "LOG": "info", "TOKEN": "0123", "DEBUG": "yes" },\n  "notes": "First line\\nSecond line\\n"\n}' },
  fields: [
    { id: "step", label: "Indent", type: "choice", options: [["2", "2 spaces"], ["4", "4 spaces"]] },
    { id: "flow", label: "Short lists on one line", type: "switch", default: true },
  ],
  output: { label: "YAML", file: "data.yaml", mono: true, type: "application/yaml" },
  run: slow("jsonToYaml", (text, { step, flow }) => {
    tooLong(text); checkJson(text);
    const tree = readTree(text);
    const value = fromTree(tree);
    let out = dump(value, { schema: WRITE, indent: Number(step), lineWidth: -1, noRefs: true, transform: flow ? (docs) => docs.forEach((d) => shorten(d.contents)) : () => {} });
    if (typeof value === "string" || value instanceof Num) out = out.trimEnd();
    return { text: out, stats: [["Lines", count(out.trimEnd().split("\n").length)]] };
  }),
};
function shorten(root) {
  const todo = [root];
  while (todo.length) {
    const n = todo.pop();
    if (!n?.items) continue;
    if (n.kind === "sequence" && n.items.length && n.items.length <= 12 && n.items.every((i) => i.kind === "scalar") && n.items.reduce((s, i) => s + i.value.length + 2, 0) < 60 && !n.items.some((i) => i.value.includes("\n"))) n.style = 2;
    n.items.forEach((i) => (i.key ? todo.push(i.key, i.value) : todo.push(i)));
  }
}
