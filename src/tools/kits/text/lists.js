// Lists into lines and back, columns, and long texts into parts.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { duration, letters, lines, many, paragraphs, sentences, words, wordsAt } from "./units.js";

export const listToCommas = {
  kind: "text",
  input: { label: "Your list, one item per line", sample: "Lisbon\nPorto\nFaro\nPorto\nBraga", demo: true },
  fields: [
    { id: "glue", label: "Between the items", type: "choice", options: [[", ", "Comma and space"], [",", "Comma"], ["; ", "Semicolon"], [" ", "Space"], [" | ", "Upright line"], ["own", "Something else"]] },
    { id: "own", label: "Your own", type: "text", default: " + ", when: (v) => v.glue === "own" },
    { id: "around", label: "Around each", type: "choice", options: [["", "None"], ["'", "'one'"], ['"', '"two"'], ["`", "`tick`"]] },
    { id: "end", label: "Before the last one", type: "choice", options: [["", "None"], ["and", "and"], ["or", "or"]], when: (v) => v.glue === ", " },
    { id: "wrap", label: "Around all", type: "choice", options: [["", "None"], ["()", "( )"], ["[]", "[ ]"], ["{}", "{ }"]] },
    { id: "once", label: "Keep each item once", type: "switch", default: true },
    { id: "sort", label: "Sort them", type: "switch" },
  ],
  output: { label: "In one line", file: "list.txt" },
  run(text, { glue, own, around, end, wrap, once, sort }) {
    let list = lines(text).map((l) => l.trim().replace(/,$/, "")).filter(Boolean);
    const before = list.length;
    if (once) list = [...new Set(list)];
    if (sort) list.sort(new Intl.Collator("en", { numeric: true }).compare);
    // a quote inside a quoted item is doubled, as SQL and spreadsheets want it
    const items = list.map((l) => (around ? around + l.replaceAll(around, around + around) + around : l)), g = glue === "own" ? own : glue;
    let out = items.join(g);
    if (glue === ", " && end && items.length > 1) out = items.length === 2 ? items.join(` ${end} `) : `${items.slice(0, -1).join(g)}, ${end} ${items.at(-1)}`;
    return { text: `${wrap[0] ?? ""}${out}${wrap[1] ?? ""}`, stats: [["Items", many(list.length)], ...(before > list.length ? [["Doubles left out", many(before - list.length)]] : [])] };
  },
};

export const commasToList = {
  kind: "text",
  input: { label: "Your items in one line", sample: "apples, \"pears, ripe\", plums; 'figs' , apples", demo: true },
  fields: [
    { id: "at", label: "Split at", type: "choice", options: [["auto", "Commas and semicolons"], [",", "Commas"], [";", "Semicolons"], ["|", "Upright lines"], ["space", "Spaces"], ["tab", "Tabs"], ["own", "Something else"]] },
    { id: "own", label: "Your own", type: "text", default: "/", when: (v) => v.at === "own" },
    { id: "quotes", label: "Take quotes off", type: "switch", default: true, hint: "What is inside quotes is never split." },
    { id: "once", label: "Keep each item once", type: "switch" },
  ],
  output: { label: "One item per line", file: "list.txt" },
  run(text, { at, own, quotes, once }) {
    if (at === "own" && !own) problem("Write the sign to split at, for example /.");
    const sign = { auto: /[,;\uff0c\u3001\uff1b\u060c\u061b]/y, space: /[^\S\n]+/y, tab: /\t/y }[at], s = at === "own" ? own : at;
    let out = [], now = "", quote = "";
    const push = () => { out.push(now.trim()); now = ""; };
    const src = text.replace(/\r\n?/g, "\n");
    for (let i = 0; i < src.length;) {
      const c = src[i];
      if (quote) { now += c; if (c === quote) { if (src[i + 1] === quote) { now += quote; i += 1; } else quote = ""; } i += 1; continue; }
      if ((c === '"' || c === "'") && !now.trim() && src.indexOf(c, i + 1) > 0) { quote = c; now += c; i += 1; continue; }
      if (c === "\n") { push(); i += 1; continue; }
      let step = 0;
      if (sign) { sign.lastIndex = i; step = sign.exec(src)?.[0].length ?? 0; } else if (src.startsWith(s, i)) step = s.length;
      if (step) { push(); i += step; } else { now += c; i += 1; }
    }
    push();
    if (quotes) out = out.map((x) => (/^(["'])[\s\S]*\1$/.test(x) && x.length > 1 ? x.slice(1, -1).replaceAll(x[0] + x[0], x[0]).trim() : x));
    out = out.filter(Boolean);
    if (once) out = [...new Set(out)];
    return { text: out.join("\n"), stats: [["Items", many(out.length)]] };
  },
};

const SPLITS = { spaces: /\s{2,}|\t/, space: /\s+/, tab: /\t/, comma: /,/, semi: /;/, pipe: /\s*\|\s*/, colon: /:\s*/ };
export const textToColumns = {
  kind: "text", wide: true,
  input: { label: "Your lines", mono: true, demo: true, sample: "2027-01-05  08:14  Ada    ordered 3 books\n2027-01-05  09:02  Ben    asked for a refund\n2027-01-06  11:40  Cleo   ordered 1 lamp" },
  fields: [
    { id: "at", label: "A new column starts at", type: "choice", options: [["spaces", "Two spaces or a tab"], ["space", "Any space"], ["tab", "A tab"], ["comma", "A comma"], ["semi", "A semicolon"], ["pipe", "An upright line"], ["colon", "A colon"]] },
    { id: "pick", label: "Only these columns", type: "text", placeholder: "all, or 3, 1", hint: "In the order you want them." },
    { id: "head", label: "The first line has the names", type: "switch" },
  ],
  run(text, { at, pick, head }) {
    const rows = lines(text).filter((l) => l.trim()).map((l) => l.trim().split(SPLITS[at]).map((c) => c.trim()));
    const most = rows.reduce((n, r) => Math.max(n, r.length), 0);
    if (!most) return { note: "There are only empty lines." };
    const wanted = pick.trim() ? pick.split(/[,;\s]+/).filter(Boolean).map((p) => { const n = Number(p); if (!Number.isInteger(n) || n < 1) problem(`"${p.slice(0, 20)}" is no column. Write numbers, for example 3, 1.`); if (n > most) problem(`There ${most === 1 ? "is only 1 column" : `are only ${most} columns`}, so column ${n} does not exist.`); return n - 1; }) : [...Array(Math.min(most, 60)).keys()];
    const cut = rows.map((r) => wanted.map((i) => r[i] ?? ""));
    const names = head ? cut.shift().map((c, i) => c || `Column ${wanted[i] + 1}`) : wanted.map((i) => `Column ${i + 1}`);
    if (!cut.length) return { note: "There is only the line with the names." };
    return { table: { head: names, rows: cut, file: "columns.csv" }, stats: [["Rows", many(cut.length)], ["Columns", many(wanted.length)]], rows: wanted.length === 1 && cut.length <= 200 ? [["The column in one piece", cut.map((r) => r[0]).join(", ")]] : null };
  },
};

export const splitText = {
  kind: "text",
  input: { label: "Your long text", demo: true, sample: "The first chapter was easy. The second one took a year. By the third she had learned to write in trains, in queues and once in a lift. The fourth chapter wrote itself. The fifth is this one, and it ends here." },
  fields: [
    { id: "by", label: "Each part has at most", type: "choice", options: [["letters", "Characters"], ["words", "Words"], ["parts", "Equal parts"], ["sentence", "One sentence"], ["paragraph", "One paragraph"]], wide: true },
    { id: "n", label: "How many", type: "number", default: "80", when: (v) => ["letters", "words"].includes(v.by) },
    { id: "k", label: "How many parts", type: "number", default: "3", when: (v) => v.by === "parts" },
    { id: "mark", label: "Write 1/3 in front of each", type: "switch" },
  ],
  output: { file: "parts.txt" },
  run(text, { by, n, k, mark }) {
    const size = num(by === "parts" ? k : n);
    const t = text.replace(/\r\n?/g, "\n").trim();
    if (!t) problem("There is nothing to split yet.");
    let parts, few = 0;
    if (by === "sentence") parts = sentences(t).map((s) => s.text.trim());
    else if (by === "paragraph") parts = paragraphs(t).map((p) => p.trim());
    else {
      if (!(Number.isInteger(size) && size >= (by === "letters" ? 10 : 1) && size <= 1e6)) problem(by === "letters" ? "Write how many characters a part may have, 10 or more." : "Write a whole number, for example 3.");
      const w = wordsAt(t);
      if (by === "letters") {
        parts = splitAt(t, () => size);
        // the 1/3 in front takes some of the room; how much depends on how many parts there are
        for (let i = 0; mark && i < 6; i += 1) { const all = parts.length, next = splitAt(t, (j) => size - `${j + 1}/${all} `.length); parts = next; if (String(next.length).length === String(all).length) break; }
      } else {
        // equal parts: with 10 words in 4 parts, two of them get a third word
        const p = by === "parts" ? Math.min(size, w.length) : Math.ceil(w.length / size), from = (i) => (by === "parts" ? Math.floor((i * w.length) / p) : i * size);
        if (by === "parts" && p < size) few = p;
        parts = Array.from({ length: p }, (_, i) => t.slice(i ? w[from(i)].at : 0, i + 1 < p ? w[from(i + 1)].at : t.length).trim());
        if (!w.length) parts = [t];
      }
    }
    if (!parts.length) parts = [t];
    const all = parts.length, named = parts.map((p, i) => (mark ? `${i + 1}/${all} ${p}` : p));
    return { stats: [["Parts", many(all)], ["Longest", `${many(named.reduce((m, p) => Math.max(m, letters(p).length), 0))} characters`]], rows: named.slice(0, 200).map((p, i) => [`Part ${i + 1}`, p, `${many(letters(p).length)} characters, ${duration((words(p).length / 240) * 60)} to read`]), text: all > 1 ? named.join("\n\n---\n\n") : named[0], label: "All of them", note: few ? `There are only ${many(few)} words, so there can't be more parts.` : all > 200 ? "The first 200 parts can be copied one by one, the rest from the field." : null };
  },
};

/** Cuts a text at the end of sentences, or of words, or inside a word when it has to. `room(i)` is the size of part i, `size` how much a word counts. */
export function splitAt(text, room, size = (s) => letters(s).length) {
  const weigh = (b) => { const core = b.trimEnd(), n = size(core); return { b, core: n, full: n + b.length - core.length }; };
  const bits = (text.match(/\S+\s*/g) ?? []).map(weigh), out = [];
  let from = 0, i = 0, used = 0, good = -1, goodUsed = 0;
  const close = (end) => { out.push(bits.slice(from, end).map((x) => x.b).join("").trim()); from = i = end; used = 0; good = -1; };
  while (i < bits.length) {
    const most = Math.max(1, room(out.length)), { b, core, full } = bits[i];
    if (used + core <= most) {
      used += full; i += 1;
      // the end of a sentence or of a line is a good place to stop
      if (/[.!?\u2026\u3002\uff01\uff1f]["'\u201d\u2019)]*\s*$|\n\s*$/.test(b)) { good = i; goodUsed = used; }
    } else if (i > from) close(good > from && good < i && goodUsed >= most * 0.5 ? good : i);
    else { // one word longer than a whole part
      const c = letters(b.trimEnd());
      let k = 0, n = 0;
      while (k < c.length && n + size(c[k]) <= most) n += size(c[k++]);
      k = Math.max(1, k);
      out.push(c.slice(0, k).join(""));
      const rest = c.slice(k).join("") + b.slice(b.trimEnd().length);
      if (rest.trim()) bits[i] = weigh(rest); else from = i += 1;
    }
  }
  if (i > from) close(i);
  return out;
}
