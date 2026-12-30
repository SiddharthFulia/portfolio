// Tools that work on the lines of a text.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { letters, lines, many as count, numberIn, wordsAt } from "./units.js";

const SAMPLE = "pear\napple\nBanana\napple\n10 cherries\n2 plums\n\napple";
const input = { label: "Your lines", sample: SAMPLE, demo: true };

export const sortLines = {
  kind: "text",
  input,
  fields: [
    { id: "by", label: "Sort by", type: "choice", options: [["az", "A to Z"], ["num", "Number"], ["len", "Length"], ["mix", "Shuffle"]] },
    { id: "down", label: "Backwards", type: "switch", when: (v) => v.by !== "mix" },
    { id: "caps", label: "Capital letters first", type: "switch", when: (v) => v.by === "az" },
  ],
  output: { label: "Sorted", file: "sorted.txt" },
  run(text, { by, down, caps }) {
    const list = lines(text).filter((l) => l.trim());
    if (by === "mix") for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; }
    else {
      const words = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
      const of = new Map(list.map((l) => [l, by === "num" ? numberIn(l) ?? Infinity : by === "len" ? letters(l).length : 0])), by2 = (a, b) => (of.get(a) === of.get(b) ? 0 : of.get(a) - of.get(b)) || words.compare(a, b);
      list.sort(by === "az" ? (caps ? (a, b) => (a < b ? -1 : a > b ? 1 : 0) : words.compare) : by2);
      if (down) list.reverse();
      // lines without a number stay at the end, whichever way the numbers go
      if (down && by === "num") list.sort((a, b) => (of.get(a) === Infinity) - (of.get(b) === Infinity));
    }
    return { text: list.join("\n"), stats: [["Lines", count(list.length)], ["Empty ones left out", count(lines(text).length - list.length)]] };
  },
};

export const removeDuplicateLines = {
  kind: "text",
  input,
  fields: [
    { id: "caps", label: "Treat capitals as different", type: "switch" },
    { id: "keep", label: "Keep", type: "choice", options: [["first", "The first one"], ["once", "Only lines without a double"], ["twice", "Only the doubles"]] },
  ],
  output: { label: "Without doubles", file: "unique.txt" },
  run(text, { caps, keep }) {
    const key = (l) => (caps ? l : l.toLowerCase()).trim();
    const all = lines(text), n = new Map();
    for (const l of all) n.set(key(l), (n.get(key(l)) ?? 0) + 1);
    const seen = new Set();
    const list = all.filter((l) => {
      const k = key(l);
      if (keep === "once") return n.get(k) === 1;
      if (seen.has(k)) return false;
      seen.add(k);
      return keep === "first" || (n.get(k) > 1 && k);
    });
    return { text: list.join("\n"), stats: [["Before", count(all.length)], ["Now", count(list.length)], ["Gone", count(all.length - list.length)]] };
  },
};

// ── In front, behind, and in width ─────────────────────────────
const roman = (n) => [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, "");
const abc = (n) => { let s = ""; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(97 + ((n - 1) % 26)) + s; return s; };
const OLD_MARK = /^(\s*)(?:[-*+\u2022\u25cf\u25cb\u25aa\u2023\u2013]|\(?\d{1,6}(?:\.\d+)*[.):]|\(?[a-z][.)]|\[[ x]\])\s+/i;
export const listMarks = {
  kind: "text",
  input: { label: "Your lines", sample: "Boil the water\nAdd the tea\nWait four minutes\nPour and enjoy", demo: true },
  fields: [
    { id: "mark", label: "Start each line with", type: "choice", options: [["1", "Numbers: 1, 2, 3"], ["01", "Numbers of one width: 01, 02"], ["a", "Letters: a, b, c"], ["i", "Roman: i, ii, iii"], ["\u2022", "Bullets: \u2022"], ["-", "Hyphens: -"], ["[ ]", "Boxes to tick: [ ]"], ["off", "Nothing: take the marks off"]] },
    { id: "after", label: "Then", type: "choice", options: [[".", "Dot"], [")", "Bracket"], ["", "Only a space"]], when: (v) => ["1", "01", "a", "i"].includes(v.mark) },
    { id: "from", label: "Begin at", type: "number", default: "1", when: (v) => ["1", "01", "a", "i"].includes(v.mark) },
    { id: "old", label: "Take old numbers and bullets off first", type: "switch", default: true, when: (v) => v.mark !== "off" },
    { id: "empty", label: "Count empty lines too", type: "switch", when: (v) => v.mark !== "off" },
  ],
  output: { label: "Your list", file: "list.txt" },
  run(text, { mark, after, from, old, empty }) {
    const first = num(from), counts = ["1", "01", "a", "i"].includes(mark);
    if (counts && !(Number.isInteger(first) && first >= (mark === "a" || mark === "i" ? 1 : 0) && first <= 1e6)) problem("Write a whole number to begin at, for example 1.");
    const all = lines(text), used = all.filter((l) => empty || l.trim()).length, wide = String(first + used - 1).length;
    if (mark === "i" && first + used > 4000) problem("Roman numbers end at 3,999. Choose another kind for a list this long.");
    let n = first - 1;
    const out = all.map((l) => {
      if (!empty && !l.trim()) return l;
      if (mark === "off") return l.replace(OLD_MARK, "$1");
      const line = old ? l.replace(OLD_MARK, "$1") : l, lead = /^\s*/.exec(line)[0];
      n += 1;
      const m = { 1: String(n), "01": String(n).padStart(Math.max(2, wide), "0"), a: abc(n), i: roman(n) }[mark];
      return `${lead}${m === undefined ? mark : m + after} ${line.slice(lead.length)}`;
    });
    return { text: out.join("\n"), stats: [["Lines", count(used)]] };
  },
};

export const prefixSuffix = {
  kind: "text",
  input: { label: "Your lines", sample: "about\nprojects\ncontact", demo: true },
  fields: [
    { id: "before", label: "In front of each line", type: "text", default: "https://example.com/" },
    { id: "after", label: "Behind each line", type: "text", default: "" },
    { id: "skip", label: "Leave empty lines empty", type: "switch", default: true },
    { id: "off", label: "Take them off instead", type: "switch", hint: "Where a line starts or ends with them." },
  ],
  output: { label: "Result", file: "lines.txt" },
  run(text, { before, after, skip, off }) {
    let n = 0;
    const out = lines(text).map((l) => {
      if (skip && !l.trim()) return l;
      if (!off) { n += 1; return before + l + after; }
      let s = l;
      if (before && s.startsWith(before)) s = s.slice(before.length);
      if (after && s.endsWith(after)) s = s.slice(0, -after.length);
      if (s !== l) n += 1;
      return s;
    });
    return { text: out.join("\n"), stats: [["Lines changed", count(n)]], note: before || after ? null : "Write what to put in front or behind." };
  },
};

// Chinese, Japanese and Korean signs and emojis are two places wide in a fixed-width font
const WIDE = /^[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u;
export const widthOf = (s) => (/^[\x20-\x7e]*$/.test(s) ? s.length : letters(s).reduce((n, c) => n + (WIDE.test(c) ? 2 : /^[\u200b-\u200d\ufeff]$/.test(c) ? 0 : 1), 0));
export const wrapText = {
  kind: "text",
  input: { label: "Your text", mono: true, demo: true, sample: "A line that never ends is hard to read. In mails, notes in code and old terminals people break it after 72 or 80 signs, but never in the middle of a word.\n\nParagraphs stay apart." },
  fields: [
    { id: "at", label: "Longest line", type: "slider", min: 20, max: 160, default: 44, unit: " signs" },
    { id: "join", label: "Join short lines first", type: "switch", default: true, hint: "Paragraphs with an empty line between them stay apart." },
    { id: "cut", label: "Cut words that are too long", type: "switch" },
    { id: "lead", label: "In front of each line", type: "text", placeholder: "for example >" },
  ],
  output: { label: "Wrapped", file: "wrapped.txt", mono: true },
  run(text, { at, join, cut, lead }) {
    const front = lead ? (/\s$/.test(lead) ? lead : `${lead} `) : "", room = Math.max(8, at - widthOf(front));
    const src = join ? text.replace(/\r\n?/g, "\n").replace(/([^\n])\n(?=[^\n\s])(?![-*+\u2022] |\d+[.)] )/g, "$1 ") : text;
    const out = [];
    for (const l of lines(src)) {
      const indent = /^\s*/.exec(l)[0].slice(0, Math.floor(room / 2));
      let now = indent, wide = widthOf(indent), any = false;
      // Text without spaces may break between any two signs
      const bits = l.trim().split(/\s+/).flatMap((w) => (WIDE.test(w) && w.length > 1 ? letters(w).map((c, i) => [c, i > 0]) : [[w, false]]));
      for (let [w, glued] of bits) {
        let n = widthOf(w);
        const gap = any && !glued ? 1 : 0;
        if (any && wide + gap + n > room) { out.push(now); now = indent; wide = widthOf(indent); any = false; }
        while (cut && wide + n > room) { const c = letters(w); let k = 0, used = 0; while (k < c.length && wide + used + widthOf(c[k]) <= room) used += widthOf(c[k++]); if (!k) break; out.push(now + c.slice(0, k).join("")); w = c.slice(k).join(""); n = widthOf(w); now = indent; wide = widthOf(indent); }
        if (!w) continue;
        const space = any && !glued ? " " : "";
        now += space + w; wide += space.length + n; any = true;
      }
      out.push(now.trimEnd());
    }
    return { text: out.map((l) => (front + l).trimEnd()).join("\n"), stats: [["Lines", count(out.length)], ["Longest", `${count(out.reduce((n, l) => Math.max(n, widthOf(l)), 0) + widthOf(front))} signs`]] };
  },
};

export const reverseText = {
  kind: "text",
  input: { label: "Your text", sample: "Was it a car or a cat I saw?\nStressed desserts 👨\u200d👩\u200d👧", demo: true },
  fields: [
    { id: "what", label: "Turn around", type: "choice", options: [["letters", "Letters"], ["words", "Order of words"], ["lines", "Order of lines"], ["each", "Letters in each word"]], wide: true },
    { id: "whole", label: "The whole text at once, not line by line", type: "switch", when: (v) => ["letters", "words"].includes(v.what) },
  ],
  output: { label: "Turned around", file: "reversed.txt" },
  run(text, { what, whole }) {
    const flip = (s) => letters(s).reverse().join(""), turn = (s) => s.split(/(\s+)/).reverse().join("");
    const t = text.replace(/\r\n?/g, "\n");
    if (what === "lines") return lines(t).reverse().join("\n");
    if (what === "each") { let out = "", from = 0; for (const { word, at } of wordsAt(t)) { out += t.slice(from, at) + flip(word); from = at + word.length; } return out + t.slice(from); }
    const f = what === "letters" ? flip : turn;
    return whole ? f(t) : lines(t).map(f).join("\n");
  },
};

const MOST_REPEATED = 2_000_000;
export const repeatText = {
  kind: "text",
  input: { label: "Your text", sample: "I will test my code. ", demo: true },
  fields: [
    { id: "times", label: "Times", type: "number", default: "10" },
    { id: "between", label: "Between them", type: "choice", options: [["", "Nothing"], [" ", "A space"], ["\n", "A new line"], [", ", "A comma"]] },
    { id: "number", label: "Number each one", type: "switch" },
  ],
  output: { label: "Repeated", file: "repeated.txt" },
  run(text, { times, between, number }) {
    const n = num(times);
    if (!(Number.isInteger(n) && n > 0)) problem("Write how many times as a whole number, for example 10.");
    if ((text.length + between.length + (number ? 8 : 0)) * n > MOST_REPEATED) problem(`That would be more than two million characters. This text fits ${count(Math.max(1, Math.floor(MOST_REPEATED / (text.length + between.length + (number ? 8 : 0)))))} times.`);
    const out = Array.from({ length: n }, (_, i) => (number ? `${i + 1}. ${text}` : text)).join(between);
    return { text: out, stats: [["Times", count(n)], ["Characters", count(out.length)]] };
  },
};
