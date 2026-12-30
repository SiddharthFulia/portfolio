// New names for many files, from a pattern.
import { baseName } from "../../parts/files.js";
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { slow } from "./slow.js";

export const RULES = [
  { id: "pattern", label: "New name", type: "text", default: "{name}", wide: true, hint: "{name} the old one, {n} a number, {date} the day of the file, {ext} the ending" },
  { id: "find", label: "Replace", type: "text", default: "", placeholder: "IMG_" },
  { id: "put", label: "With", type: "text", default: "", placeholder: "Holiday " },
  { id: "regex", label: "Replace is a regular expression", type: "switch", default: false },
  { id: "letters", label: "Letters", type: "choice", options: [["keep", "Keep"], ["lower", "abc"], ["upper", "ABC"], ["title", "Abc"]] },
  { id: "gaps", label: "Spaces", type: "choice", options: [["keep", "Keep"], ["-", "a-b"], ["_", "a_b"], ["none", "ab"]] },
  { id: "plain", label: "Only plain letters", type: "switch", default: false, hint: "é becomes e, ß becomes ss. For web pages and old devices." },
  { id: "start", label: "Numbers begin at", type: "number", default: "1", when: (v) => /\{n\}/.test(v.pattern) },
  { id: "digits", label: "Digits", type: "slider", min: 1, max: 6, default: 3, when: (v) => /\{n\}/.test(v.pattern) },
];
const BAD = /^(con|prn|aux|nul|com\d|lpt\d)$/i;
const FOLD = { ß: "ss", æ: "ae", Æ: "AE", ø: "o", Ø: "O", œ: "oe", Œ: "OE", ł: "l", Ł: "L", đ: "d", Đ: "D", þ: "th", ð: "d", ı: "i" };

/** [{ name, date }] and the rules give [{ to, wrong }]. */
export function newNames(files, v) {
  let find = null;
  if (v.find) { try { find = v.regex ? new RegExp(v.find, "gu") : v.find; } catch { problem("This regular expression is not complete. Look for a bracket that is never closed."); } }
  const start = num(v.start || 1); if (!Number.isInteger(start) || start < 0) problem("The numbers have to begin at a whole number.");
  const unknown = /\{(?!(?:name|n|date|ext)\})[^}]*\}/.exec(v.pattern); if (unknown) problem(`I don't know ${unknown[0]}. There are {name}, {n}, {date} and {ext}.`);
  if (!v.pattern.trim()) problem("Type a new name, such as {name} or Holiday {n}.");
  const out = files.map((f, i) => {
    const ext = f.name.includes(".") && !f.name.startsWith(".") ? f.name.slice(f.name.lastIndexOf(".") + 1) : "", old = ext ? baseName(f.name) : f.name;
    const swapped = find ? (v.regex ? old.replace(find, v.put) : old.split(find).join(v.put)) : old, d = f.date ? new Date(f.date) : null, day = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "no-date";
    let to = v.pattern.replace(/\{(name|n|date|ext)\}/g, (_, k) => ({ name: swapped, n: String(start + i).padStart(v.digits, "0"), date: day, ext })[k]).trim();
    if (v.plain) to = to.replace(/[ßæÆøØœŒłŁđĐþðı]/g, (c) => FOLD[c]).normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^\x20-\x7e]+/g, "-");
    if (v.letters === "lower") to = to.toLowerCase(); else if (v.letters === "upper") to = to.toUpperCase(); else if (v.letters === "title") to = to.toLowerCase().replace(/(^|[\s_-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
    if (v.gaps !== "keep") to = to.replace(/\s+/g, v.gaps === "none" ? "" : v.gaps);
    to = to.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/[. ]+$/, "");
    const wrong = !to ? "nothing left" : BAD.test(to) ? "not allowed on Windows" : to.length > 200 ? "too long" : "";
    return { to: ext && to ? `${to}.${v.letters === "lower" ? ext.toLowerCase() : ext}` : to, wrong };
  });
  const seen = new Map(); out.forEach((o) => seen.set(o.to.toLowerCase(), (seen.get(o.to.toLowerCase()) ?? 0) + 1));
  return out.map((o) => (o.wrong || seen.get(o.to.toLowerCase()) === 1 ? o : { ...o, wrong: "twice" }));
}
// A pattern of the visitor can run for ever, so it is tried in the worker.
export const renameNames = { run: slow("renameNames", newNames, undefined, { always: true, limit: 4000 }) };
