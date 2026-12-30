// Text that was copied from somewhere and brought its mess along.
import { lines, many, plural } from "./units.js";
import { Marked, h } from "./view.js";

// ── Characters nobody sees ─────────────────────────────────────
const NAMES = {
  "\u00a0": ["No-break space", "space"], "\u202f": ["Narrow no-break space", "space"], "\u2007": ["Figure space", "space"], "\u2000": ["En quad", "space"], "\u2001": ["Em quad", "space"], "\u2002": ["En space", "space"], "\u2003": ["Em space", "space"], "\u2004": ["Third of an em space", "space"], "\u2005": ["Quarter of an em space", "space"], "\u2006": ["Sixth of an em space", "space"], "\u2008": ["Punctuation space", "space"], "\u2009": ["Thin space", "space"], "\u200a": ["Hair space", "space"], "\u205f": ["Mathematical space", "space"], "\u3000": ["Wide space", "space"], "\u1680": ["Ogham space", "space"],
  "\u200b": ["Zero width space", "gone"], "\u200c": ["Zero width non-joiner", "join"], "\u200d": ["Zero width joiner", "join"], "\u2060": ["Word joiner", "gone"], "\ufeff": ["Byte order mark", "gone"], "\u00ad": ["Soft hyphen", "gone"], "\u180e": ["Mongolian vowel separator", "gone"], "\u2800": ["Empty Braille pattern", "space"], "\u3164": ["Hangul filler", "gone"], "\u115f": ["Hangul filler", "gone"], "\u1160": ["Hangul filler", "gone"], "\uffa0": ["Hangul filler", "gone"], "\u034f": ["Grapheme joiner", "gone"],
  "\u200e": ["Left-to-right mark", "way"], "\u200f": ["Right-to-left mark", "way"], "\u061c": ["Arabic letter mark", "way"], "\u202a": ["Left-to-right embedding", "way"], "\u202b": ["Right-to-left embedding", "way"], "\u202c": ["End of a direction", "way"], "\u202d": ["Left-to-right override", "way"], "\u202e": ["Right-to-left override", "way"], "\u2066": ["Left-to-right isolate", "way"], "\u2067": ["Right-to-left isolate", "way"], "\u2068": ["First strong isolate", "way"], "\u2069": ["End of an isolate", "way"], "\u2028": ["Line separator", "line"], "\u2029": ["Paragraph separator", "line"], "\u0085": ["Next line", "line"],
};
const hex = (c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
const HIDDEN = new RegExp(`[${Object.keys(NAMES).map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`).join("")}\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f\\u{e0000}-\\u{e007f}]`, "gu");
const about = (c) => NAMES[c] ?? (c.codePointAt(0) >= 0xe0000 ? ["Tag character", "tag"] : ["Control character", "gone"]);
// Joiners hold emojis and the letters of Persian, Hindi and others together: those stay
const needed = (t, i, c) => {
  const kind = about(c)[1];
  if (kind === "join") { const a = [...t.slice(Math.max(0, i - 4), i)].at(-1) ?? "", b = String.fromCodePoint(t.codePointAt(i + 1) || 32); return (/[\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f]/u.test(a) && /\p{Extended_Pictographic}/u.test(b)) || (/[\p{L}\p{M}]/u.test(a) && /[\p{L}\p{M}]/u.test(b) && !/[a-z]/i.test(a)); }
  // flags of England, Scotland and Wales are spelled with tags
  if (kind === "tag") return /\u{1f3f4}[\u{e0020}-\u{e007f}]*$/u.test(t.slice(Math.max(0, i - 24), i));
  return false;
};

function sweep(text) {
  const n = new Map(), marks = [];
  let shown = "", from = 0, clean = "";
  for (const m of text.matchAll(HIDDEN)) {
    const c = m[0], [name, kind] = about(c);
    if (needed(text, m.index, c)) continue;
    n.set(c, [name, (n.get(c)?.[1] ?? 0) + 1]);
    const before = text.slice(from, m.index);
    clean += before + ({ space: " ", line: "\n" }[kind] ?? "");
    if (shown.length < 30_000) { shown += before; const tag = NAMES[c] ? name : `${name} ${hex(c)}`; marks.push([shown.length, shown.length + tag.length, "hidden"]); shown += tag; }
    from = m.index + c.length;
  }
  return { clean: clean + text.slice(from), n, marks, shown: shown + text.slice(from, from + 30_000) };
}

export const hiddenCharacters = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "This\u00a0line looks\u200b fine, but a search\u00ad for \u201cfine,\u201d finds\u2003nothing.\ufeff\nOrder number 4711\u202e and more." },
  output: { label: "Without them", file: "clean.txt" },
  run(text) {
    const { clean, n, marks, shown } = sweep(text), all = [...n.values()].reduce((s, [, k]) => s + k, 0);
    return {
      big: { value: many(all), label: all === 1 ? "Hidden character" : "Hidden characters", copy: all, note: all ? "Special spaces become normal ones, the rest is taken out." : "This text has only what you can see." },
      picture: all ? h(Marked, { text: shown, marks, title: "Where they are" }) : null,
      text: clean,
      rows: [...n].map(([c, [name, k]]) => [name, plural(k, "time"), hex(c)]),
      note: /[\u200c\u200d]/.test(clean) ? "Joiners inside emojis and between letters that need them were left in place." : null,
    };
  },
};

// ── Everything at once ─────────────────────────────────────────
const straight = (t) => t.replace(/[\u201c\u201d\u201e\u201f\u2033\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019\u201a\u201b\u2032\u2039\u203a]/g, "'");
export const cleanText = {
  kind: "text",
  input: { label: "The text you copied", demo: true, sample: "\u201cThe   plan\u201d\u00a0 is  simple :\u200b\n\n\n\n  \u2022 first \u2013 look\n  \u2022 then \u2014 jump \u2026   \n\nIt is done !" },
  fields: [
    { id: "hidden", label: "Take out hidden characters", type: "switch", default: true },
    { id: "spaces", label: "One space instead of many", type: "switch", default: true },
    { id: "empty", label: "At most one empty line", type: "switch", default: true },
    { id: "marks", label: "No space before . , ! ? : ;", type: "switch", default: true, hint: "French keeps it before ! ? : ;" },
    { id: "quotes", label: "Straight quotes and plain dashes", type: "switch" },
    { id: "bullets", label: "Bullets become hyphens", type: "switch" },
  ],
  output: { label: "Clean", file: "clean.txt" },
  run(text, { hidden, spaces, empty, marks, quotes, bullets }) {
    let t = text.replace(/\r\n?/g, "\n");
    const did = [], step = (name, next) => { if (next !== t) did.push(name); t = next; };
    if (hidden) step("hidden characters", sweep(t).clean);
    if (bullets) step("bullets", t.replace(/^([ \t]*)[\u2022\u25cf\u25cb\u25aa\u25ab\u25a0\u25a1\u2023\u2043\u25e6\u00b7\uf0b7][ \t]*/gm, "$1- "));
    if (quotes) step("quotes and dashes", straight(t).replace(/\s*\u2014\s*/g, " - ").replace(/[\u2010-\u2013\u2212]/g, "-").replace(/\u2026/g, "..."));
    if (spaces) step("spaces", t.replace(/[^\S\n]+/g, " ").replace(/^ | $/gm, ""));
    if (marks) step("spaces before signs", t.replace(/(?<=[\p{L}\p{N}"'\u201d)]) +([.,!?:;\u2026]+)(?=\s|$)/gmu, "$1"));
    if (empty) step("empty lines", t.replace(/\n(?:[^\S\n]*\n){2,}/g, "\n\n").replace(/^\n+|\n+$/g, ""));
    return { text: t, stats: [["Characters before", many(text.length)], ["Now", many(t.length)]], note: did.length ? `Changed: ${did.join(", ")}.` : "There was nothing to clean." };
  },
};

// Chinese and Japanese have no spaces between words, so a line that goes on needs none (Korean does)
const NO_GAP = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uff65]/u;
const touching = (a, b) => NO_GAP.test([...a.slice(-2)].at(-1) ?? "") && NO_GAP.test(String.fromCodePoint(b.codePointAt(0) ?? 32));
export const removeLineBreaks = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "This text was copied from\na PDF, so every line ends\nwhere the page did. Some words are bro-\nken in two.\n\nA new paragraph should\nstay a paragraph." },
  fields: [
    { id: "keep", label: "Keep paragraphs", type: "switch", default: true, hint: "An empty line starts a new one." },
    { id: "hyphen", label: "Join words that were split with a hyphen", type: "switch", default: true },
    { id: "glue", label: "Instead of a break", type: "choice", options: [[" ", "A space"], ["", "Nothing"], [", ", "A comma"]] },
  ],
  output: { label: "Without breaks", file: "text.txt" },
  run(text, { keep, hyphen, glue }) {
    const t = text.replace(/\r\n?|[\u2028\u0085]/g, "\n"), before = (t.match(/\n/g) ?? []).length;
    const join = (p) => {
      const list = p.split("\n").map((l) => l.trim()).filter(Boolean);
      let out = "";
      for (const l of list) {
        if (!out) out = l;
        else if (hyphen && /\p{L}[-\u00ad\u2010]$/u.test(out) && /^\p{Ll}/u.test(l)) out = out.slice(0, -1) + l;
        else out += (glue === " " && touching(out, l) ? "" : glue) + l;
      }
      return out;
    };
    const out = keep ? t.split(/\n[^\S\n]*(?:\n[^\S\n]*)+/).map(join).filter(Boolean).join("\n\n") : join(t);
    return { text: out, stats: [["Breaks before", many(before)], ["Now", many((out.match(/\n/g) ?? []).length)]] };
  },
};

export const removeExtraSpaces = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "  Too   many    spaces \n\tand a\t\ttab,  here  and there.   " },
  fields: [
    { id: "ends", label: "At the start and end of lines", type: "switch", default: true },
    { id: "tabs", label: "Tabs too", type: "switch", default: true },
    { id: "all", label: "Take out every space", type: "switch" },
  ],
  output: { label: "Without extra spaces", file: "text.txt" },
  run(text, { ends, tabs, all }) {
    const gap = tabs ? "[^\\S\\r\\n]" : "[^\\S\\r\\n\\t]";
    let t = all ? text.replace(new RegExp(gap, "g"), "") : text.replace(new RegExp(`${gap}+`, "g"), (s) => (s.length === 1 && s !== "\t" ? s : " "));
    if (ends && !all) t = t.replace(new RegExp(`^${gap}+|${gap}+$`, "gm"), "").replace(new RegExp(`${gap}+(?=\\r)`, "g"), "");
    return { text: t, stats: [["Characters before", many(text.length)], ["Now", many(t.length)], ["Gone", many(text.length - t.length)]] };
  },
};

export const removeEmptyLines = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "First line\n\n\nSecond line\n   \nThird line\n\n" },
  fields: [
    { id: "most", label: "Leave", type: "choice", options: [["0", "No empty line"], ["1", "At most one"], ["2", "At most two"]] },
    { id: "blank", label: "Lines with only spaces are empty too", type: "switch", default: true },
  ],
  output: { label: "Without them", file: "text.txt" },
  run(text, { most, blank }) {
    const list = lines(text), out = [];
    let run = 0;
    for (const l of list) { if (blank ? l.trim() : l) { run = 0; out.push(l); } else if (++run <= Number(most) && out.length) out.push(""); }
    while (out.length && !out.at(-1)) out.pop();
    return { text: out.join("\n"), stats: [["Lines before", many(list.length)], ["Now", many(out.length)], ["Taken out", many(list.length - out.length)]] };
  },
};

// ── Quotes ─────────────────────────────────────────────────────
/** The signs in the result, marked where they stand. */
const signsIn = (t, re) => { const marks = [...t.slice(0, 30_000).matchAll(re)].slice(0, 2000).map((m) => [m.index, m.index + m[0].length, "hit"]); return { picture: marks.length ? h(Marked, { text: t.slice(0, 30_000), marks, title: "How it looks now" }) : null, text: t, note: marks.length ? null : "There are no quotes or dashes in this text." }; };
const MARKS = { en: ["\u201c", "\u201d", "\u2018", "\u2019"], de: ["\u201e", "\u201c", "\u201a", "\u2018"], fr: ["\u00ab\u202f", "\u202f\u00bb", "\u2039\u202f", "\u202f\u203a"], es: ["\u00ab", "\u00bb", "\u201c", "\u201d"], pl: ["\u201e", "\u201d", "\u201a", "\u2019"] };
export const smartQuotes = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "\"It's done,\" she said, \"and it cost '90s money\" -- almost nothing... from 1990-1999." },
  fields: [
    { id: "to", label: "Make them", type: "choice", options: [["curly", "Curly, for print"], ["straight", "Straight, for code"]] },
    { id: "lang", label: "As in", type: "choice", options: [["en", "English"], ["de", "German"], ["fr", "French"], ["es", "Spanish"], ["pl", "Polish"]], wide: true, when: (v) => v.to === "curly" },
    { id: "dashes", label: "Dashes and dots too", type: "switch", default: true, hint: "Two hyphens become a dash, three dots one sign, or back." },
  ],
  output: { label: "Result", file: "quotes.txt" },
  run(text, { to, lang, dashes }) {
    if (to === "straight") {
      let t = straight(text.replace(/\u00ab[\s\u202f\u00a0]?|[\s\u202f\u00a0]?\u00bb/g, '"'));
      if (dashes) t = t.replace(/\u2014/g, "--").replace(/[\u2013\u2010\u2011\u2212]/g, "-").replace(/\u2026/g, "...");
      return signsIn(t, /["']|\.\.\.|--|(?<=\d)-(?=\d)/g);
    }
    const [a, b, c, d] = MARKS[lang];
    let t = straight(text);
    if (dashes) t = t.replace(/\.\.\./g, "\u2026").replace(/(?<!-)---?(?!-)/g, "\u2014").replace(/(?<=\d)-(?=\d)(?<!\d-\d+-)(?!\d+-)/g, "\u2013");
    t = t.replace(/(\d)'(\d{1,2})"/g, "$1\u2032$2\u2033")                                          // 6'2"
      .replace(/'(?=\d0s\b|\d\d\b(?!')|(?:tis|twas|em|til|cause|n)\b)/gi, "\u2019")                 // '90s, 'tis
      .replace(/(?<=[\p{L}\p{N}])'(?=\p{L})/gu, "\u2019")                                          // don't
      .replace(/(^|[\s([{\u2014\u2013/"\u00a0])'(?=\S)/gm, `$1${c}`).replace(/'/g, d === "\u2019" || lang !== "en" ? d : "\u2019")
      .replace(/(^|[\s([{\u2014\u2013/\u2018\u201a\u2039\u00a0\u202f])"(?=\S)/gm, `$1${a}`).replace(/"/g, b);
    return signsIn(t, /[\u201c\u201d\u201e\u2018\u2019\u201a\u00ab\u00bb\u2039\u203a\u2032\u2033\u2013\u2014\u2026]/g);
  },
};
