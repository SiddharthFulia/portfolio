// Finding words, changing them, and keeping only the lines that have them.
import { problem } from "../../problem.js";
import { plain, runPattern } from "./pattern.js";
import { letters, lines, many, plural } from "./units.js";
import { Marked, h } from "./view.js";

const EDGE = "[\\p{L}\\p{M}\\p{N}_]";
const whole = (s) => `(?<!${EDGE})(?:${s})(?!${EDGE})`;
/** What to look for, found in both ways a letter like é can be stored. */
const either = (s) => letters(s.normalize("NFC")).map((c) => { const d = c.normalize("NFD"); return d === c ? plain(c) : `(?:${plain(c)}|${plain(d)})`; }).join("");
const unescape = (s) => s.replace(/\\(n|t|r|\\)/g, (_, c) => ({ n: "\n", t: "\t", r: "\r", "\\": "\\" })[c]);
const SHOWN = 30_000;

export const findReplace = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "Dear Anna,\nthe color of the new colour chart is wrong. Anna, could you check the color on page 4?" },
  fields: [
    { id: "how", label: "Find", type: "choice", wide: true, options: [["words", "Words"], ["many", "Several at once"], ["pattern", "A pattern"]] },
    { id: "find", label: "Look for", type: "text", default: "color", when: (v) => v.how === "words" },
    { id: "pattern", label: "Pattern", type: "text", default: "colou?r", hint: "A regular expression, as in JavaScript.", when: (v) => v.how === "pattern" },
    { id: "to", label: "Put in its place", type: "text", default: "shade", placeholder: "Nothing: take it out", when: (v) => v.how !== "many" },
    { id: "pairs", label: "Pairs, one per line", type: "area", rows: 4, default: "color => shade\nAnna => Maria", hint: "Old => new. All are changed in one go, so two words can also trade places.", when: (v) => v.how === "many" },
    { id: "caps", label: "Only with the same capitals", type: "switch" },
    { id: "alone", label: "Only whole words", type: "switch", when: (v) => v.how !== "pattern" },
  ],
  output: { label: "Changed text", file: "replaced.txt" },
  async run(text, { how, find, pattern, to, pairs, caps, alone }) {
    let source, swap = to, map = null;
    if (how === "words") { if (!find) problem("Write what to look for."); source = either(find); }
    else if (how === "pattern") { if (!pattern) problem("Write a pattern, for example \\d+ for every number."); source = pattern; swap = unescape(to); }
    else {
      map = new Map();
      for (const l of lines(pairs)) { if (!l.trim()) continue; const m = /^(.*?)\s*(?:=>|->|\u2192|\t)\s*(.*)$/.exec(l); if (!m || !m[1].trim()) problem(`"${l.trim().slice(0, 40)}" has no arrow. Write each pair as old => new.`); map.set((caps ? m[1].trim() : m[1].trim().toLowerCase()).normalize("NFC"), m[2]); }
      if (!map.size) problem("Write at least one pair, for example color => shade.");
      if (map.size > 2000) problem("Up to 2,000 pairs work at once.");
      source = [...map.keys()].sort((a, b) => b.length - a.length).map(either).join("|");
    }
    if (alone && how !== "pattern") source = whole(source);
    // Not every pattern people write is fine with the strict "u" rules
    let flags = `g${caps ? "" : "i"}m`;
    if (how !== "pattern") flags += "u"; else { try { new RegExp(source, `${flags}u`); flags += "u"; } catch { /* runs without */ } }
    if (how === "words") swap = to.replaceAll("$", "$$$$");
    if (map) {
      let out = "", from = 0, n = 0;
      const marks = [];
      for (const m of text.matchAll(new RegExp(source, flags))) { const s = map.get((caps ? m[0] : m[0].toLowerCase()).normalize("NFC")) ?? m[0]; out += text.slice(from, m.index); if (marks.length < 2000) marks.push([out.length, out.length + s.length, "new"]); out += s; from = m.index + m[0].length; n += 1; }
      return answer(out + text.slice(from), n, marks);
    }
    const r = await runPattern({ source, flags, text, swap });
    return answer(r.text, r.n, r.found.map(([, , a, b]) => [a, b, "new"]));
  },
};
const answer = (text, n, marks) => ({ text, stats: [["Changed", plural(n, "place")]], node: n ? h(Marked, { text: text.slice(0, SHOWN), marks, title: "What is new" }) : null, note: n ? null : "Nothing was found, so the text is as it was." });

export const filterLines = {
  kind: "text",
  input: { label: "Your lines", demo: true, sample: "INFO server started\nWARN disk is 91% full\nINFO user logged in\nERROR could not save file\nINFO user logged out\nERROR disk is full", placeholder: undefined },
  fields: [
    { id: "keep", label: "What to do with the lines", type: "choice", options: [["yes", "Keep them"], ["no", "Take them out"]] },
    { id: "how", label: "that", type: "choice", wide: true, options: [["has", "Contain"], ["starts", "Start with"], ["ends", "End with"], ["is", "Are exactly"], ["pattern", "Fit a pattern"]] },
    { id: "words", label: "Words, separated by commas", type: "text", default: "error, warn", when: (v) => v.how !== "pattern" },
    { id: "pattern", label: "Pattern", type: "text", default: "\\d+%", when: (v) => v.how === "pattern", hint: "A regular expression, as in JavaScript." },
    { id: "all", label: "Only when all the words are there", type: "switch", when: (v) => v.how === "has" },
    { id: "caps", label: "Only with the same capitals", type: "switch" },
  ],
  output: { label: "What is left", file: "lines.txt" },
  async run(text, { keep, how, words, pattern, all, caps }) {
    const list = lines(text), f = (s) => (caps ? s : s.toLowerCase());
    let hits;
    if (how === "pattern") { if (!pattern) problem("Write a pattern, for example \\d+ for lines with a number."); hits = await runPattern({ source: pattern, flags: caps ? "" : "i", list }); }
    else {
      const w = words.split(",").map((x) => f(x.trim())).filter(Boolean);
      if (!w.length) problem("Write one or more words to look for, for example error, warn.");
      const test = { has: (l) => (all ? w.every((x) => l.includes(x)) : w.some((x) => l.includes(x))), starts: (l) => w.some((x) => l.trimStart().startsWith(x)), ends: (l) => w.some((x) => l.trimEnd().endsWith(x)), is: (l) => w.includes(l.trim()) }[how];
      hits = list.map((l) => test(f(l)));
    }
    const out = list.filter((_, i) => hits[i] === (keep === "yes")), n = hits.filter(Boolean).length;
    return { text: out.join("\n"), stats: [["Lines before", many(list.length)], ["That fit", many(n)], ["Left now", many(out.length)]], note: out.length ? null : keep === "yes" ? "No line fits, so nothing is left." : "Every line fits, so nothing is left." };
  },
};
