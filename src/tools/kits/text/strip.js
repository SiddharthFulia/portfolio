// Taking one kind of character out of a text.
import { BLOCK, HIDDEN, readHtml } from "./html.js";
import { letters, lines, many } from "./units.js";
import { Marked, h } from "./view.js";

const tidy = (t) => t.replace(/[^\S\n]{2,}/g, " ").replace(/^ | $/gm, "");
/** The text without what fits, with what was taken out marked in the old one. */
function takeOut(text, re, { put = "", close = true, name, each = false, shut = false }) {
  const n = new Map(), marks = [];
  let gone = 0;
  let out = text.replace(re, (...a) => { const at = a.findLast((x) => typeof x === "number"), s = a[0]; gone += each ? 1 : letters(s).length; n.set(s, (n.get(s) ?? 0) + 1); if (at < 30_000 && marks.length < 2000) marks.push([at, at + s.length, "gone"]); return shut ? "\ue000" : put; });
  // "pages 3, 4 and" leaves no space in front of the comma
  if (shut) out = out.replace(/[^\S\n]*\ue000+(?=[,.;!?)])/g, "").replace(/\ue000/g, "");
  if (close && gone) out = tidy(out);
  const kinds = [...n].sort((a, b) => b[1] - a[1]).slice(0, 24);
  return { text: out, stats: [[`${name} taken out`, many(gone)], ["Characters now", many(letters(out).length)]], node: gone ? h(Marked, { text: text.slice(0, 30_000), marks, title: "What was taken out" }) : null, chips: kinds.map(([s, k]) => [`${s}${k > 1 ? ` × ${many(k)}` : ""}`, s]), note: gone ? null : `There ${name === "Punctuation" ? "is" : "are"} no ${name.toLowerCase()} in this text.` };
}

const NOT_SPLIT = { ß: "ss", ẞ: "SS", æ: "ae", Æ: "AE", œ: "oe", Œ: "OE", ø: "o", Ø: "O", đ: "d", Đ: "D", ð: "d", Ð: "D", þ: "th", Þ: "Th", ł: "l", Ł: "L", ħ: "h", Ħ: "H", ı: "i", ŧ: "t", Ŧ: "T", ŋ: "ng", Ŋ: "Ng", ĸ: "k", ſ: "s", ŀ: "l", ŉ: "'n" };
const GERMAN = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue" };
export const removeAccents = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "Crème brûlée in São Paulo, a jalapeño from Łódź,\nand Søren drove to Zürich on Straße 5." },
  fields: [
    { id: "german", label: "Write ä, ö and ü as ae, oe and ue", type: "switch" },
    { id: "more", label: "Letters like ß, ø and æ too", type: "switch", default: true, hint: "They become ss, o and ae." },
    { id: "scripts", label: "Only in Latin letters", type: "switch", default: true, hint: "Marks in Hindi, Thai, Arabic or Greek belong to the word." },
  ],
  output: { label: "Without accents", file: "plain.txt" },
  run(text, { german, more, scripts }) {
    let t = text.normalize("NFC"), n = 0;
    const count = (to) => (c) => { n += 1; return to(c); };
    if (german) t = t.replace(/[äöüÄÖÜ]/g, count((c) => GERMAN[c])).replace(/(?<=\p{Lu})(Ae|Oe|Ue)(?=\p{Lu})|(?<=\p{Lu}{2})(Ae|Oe|Ue)\b/gu, (s) => s.toUpperCase());
    if (more) t = t.replace(/[ßẞæÆœŒøØđĐðÐþÞłŁħĦıŧŦŋŊĸſŀŉ]/g, count((c) => NOT_SPLIT[c]));
    t = t.replace(scripts ? /\p{Script=Latin}\p{M}*/gu : /\p{L}\p{M}*/gu, (c) => { const d = c.normalize("NFD").replace(/\p{M}/gu, ""); if (d !== c) n += 1; return d; });
    // the same steps for one letter at a time, to know where each change ended up
    const one = (c) => { let s = german ? c.replace(/^[äöüÄÖÜ]$/, (x) => GERMAN[x]) : c; if (more) s = NOT_SPLIT[s] ?? s; return s.replace(scripts ? /\p{Script=Latin}\p{M}*/gu : /\p{L}\p{M}*/gu, (x) => x.normalize("NFD").replace(/\p{M}/gu, "")); };
    const marks = [];
    let at = 0;
    if (n) for (const c of letters(text.normalize("NFC").slice(0, 30_000))) { const s = one(c); if (s !== c && marks.length < 2000) marks.push([at, at + s.length, "new"]); at += s.length; }
    return { picture: n ? h(Marked, { text: t.slice(0, at), marks, title: "What changed" }) : null, text: t, stats: [["Letters changed", many(n)]], note: n ? null : "There is no letter with an accent in this text." };
  },
};

export const removePunctuation = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "Well, \"that's\" a well-known fact (isn't it?): 3.5 of 10 people, or 35%, say so!" },
  fields: [
    { id: "keep", label: "Keep the ones inside words and numbers", type: "switch", default: true, hint: "As in don't, well-known and 3.5" },
    { id: "signs", label: "Signs like $, + and = too", type: "switch" },
    { id: "put", label: "In their place", type: "choice", options: [["", "Nothing"], [" ", "A space"]] },
  ],
  output: { label: "Without punctuation", file: "text.txt" },
  run(text, { keep, signs, put }) {
    const set = signs ? "(?!\\p{Emoji_Presentation})[\\p{P}\\p{S}]" : "\\p{P}";
    const inside = keep ? "(?!(?<=[\\p{L}\\p{M}]['\\u2019\\-\\u2010\\u2011])[\\p{L}])(?!(?<=\\d[.,:/])\\d)" : "";
    return takeOut(text, new RegExp(`${set}${inside}`, "gu"), { put, name: "Punctuation" });
  },
};

export const removeNumbers = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "1. Call Ada at 9:30\n2. Order 12 chairs for 1,499.50\n3. Read chapter 7b" },
  fields: [
    { id: "what", label: "Take out", type: "choice", options: [["numbers", "Whole numbers"], ["digits", "Every digit"], ["list", "Only list numbers"]], hint: "Whole numbers include times and dates like 30/12/2026, and leave 7b alone." },
  ],
  output: { label: "Without numbers", file: "text.txt" },
  run: (text, { what }) => takeOut(text, { digits: /\p{Nd}+/gu, numbers: /^[^\S\n]*\(?\p{Nd}+[.)][^\S\n]+|(?<![\p{L}\p{N}_])[-+\u2212]?\p{Nd}+(?:[.,:'\u2019/\u2013-]\p{Nd}+)*(?![\p{L}\p{N}_])/gmu, list: /^[^\S\n]*\(?\p{Nd}+(?:\.\p{Nd}+)*[.):]?[^\S\n]+/gmu }[what], { name: what === "digits" ? "Digits" : "Numbers", each: what !== "digits", shut: what === "numbers" }),
};

export const EMOJI = /(?:\p{RI}\p{RI}|[#*0-9]\ufe0f?\u20e3|\p{Emoji}(?:\p{EMod}|\ufe0f)?(?:[\u{e0020}-\u{e007e}]+\u{e007f})?(?:\u200d\p{Emoji}(?:\p{EMod}|\ufe0f)?)*)/gu;
/** Real pictures: not digits, and not signs like © that are text unless they ask to be a picture. */
export const isEmoji = (s) => /\p{Emoji_Presentation}|\ufe0f|\u20e3|\p{RI}/u.test(s);
export const removeEmojis = {
  kind: "text",
  input: { label: "Your text", demo: true, sample: "Launch day 🚀🚀 thanks to the whole team 👩🏽‍💻👨‍👩‍👧 from 🇮🇳 and 🇵🇹! Room 3 © 2027 ❤️" },
  fields: [
    { id: "put", label: "In their place", type: "choice", options: [["", "Nothing"], [" ", "A space"], ["only", "Keep only them"]] },
    { id: "signs", label: "Signs like ♥, ✓ and ★ too", type: "switch" },
  ],
  output: { label: "Result", file: "text.txt" },
  run(text, { put, signs }) {
    const old = /[\u2190-\u21ff\u2300-\u23ff\u2600-\u27bf\u2b00-\u2bff]/;
    const found = [];
    const t = text.replace(EMOJI, (s) => { if (!isEmoji(s) && !(signs && old.test(s))) return s; found.push(s); return "\ue000"; }).replace(signs ? /[\u2600-\u27bf\u2b00-\u2bff]/g : /$^/g, (s) => { found.push(s); return "\ue000"; });
    if (put === "only") return { text: found.join(""), stats: [["Emojis", many(found.length)]], note: found.length ? null : "There are no emojis in this text." };
    const out = found.length ? tidy(t.replace(/\ue000/g, put)).replace(/ +(?=[.,!?])/g, "") : text, n = new Map();
    for (const f of found) n.set(f, (n.get(f) ?? 0) + 1);
    return { text: out, stats: [["Emojis taken out", many(found.length)], ["Characters now", many(letters(out).length)]], chips: [...n].slice(0, 40).map(([s, k]) => [`${s}${k > 1 ? ` × ${k}` : ""}`, s]), note: found.length ? null : "There are no emojis in this text." };
  },
};

// ── HTML ───────────────────────────────────────────────────────
export function textOf(node, links) {
  const out = [];
  const walk = (el, pre, depth) => {
    for (const k of el.kids) {
      if (typeof k === "string") { out.push(pre ? k : k.replace(/[^\S\u00a0]+/g, " ")); continue; }
      if (HIDDEN.has(k.tag)) continue;
      if (k.tag === "br") { out.push("\n"); continue; }
      if (k.tag === "hr") { out.push("\ue002"); continue; }
      if (k.tag === "input") { if (k.at.type === "checkbox") out.push(k.at.checked === undefined ? "[ ]" : "[x]"); continue; }
      if (k.tag === "img") { if (k.at.alt) out.push(k.at.alt); continue; }
      const big = /^(p|h[1-6]|blockquote|pre|ul|ol|table|dl|figure)$/.test(k.tag) && !(depth && /^[uo]l$/.test(k.tag)), block = BLOCK.has(k.tag);
      if (block) out.push(big ? "\ue002" : "\ue001");
      if (k.tag === "li") { const i = el.kids.filter((x) => x.tag === "li").indexOf(k); out.push(`${"\u00a0\u00a0".repeat(Math.max(0, depth - 1))}${el.tag === "ol" ? `${(Number(el.at.start) || 1) + i}.` : "-"}\u00a0`); }
      if (/^t[dh]$/.test(k.tag) && el.kids.find((x) => /^t[dh]$/.test(x.tag)) !== k) { out.pop(); out.push("\ue003"); }
      walk(k, pre || k.tag === "pre", depth + (k.tag === "ul" || k.tag === "ol" ? 1 : 0));
      if (links && k.tag === "a" && /^(https?:|mailto:)/i.test(k.at.href ?? "")) out.push(` (${k.at.href})`);
      if (block && !/^t[dh]$/.test(k.tag)) out.push(big ? "\ue002" : "\ue001");
    }
  };
  walk(node, false, 0);
  // \ue001 asks for a break, \ue002 for an empty line; many of them side by side are one gap
  return out.join("").replace(/[ \n]*[\ue001\ue002][\ue001\ue002 \n]*/g, (s) => (s.includes("\ue002") ? "\n\n" : "\n")).replace(/ *\n */g, "\n").replace(/[ \n]*\ue003 */g, "\t").replace(/ {2,}/g, " ").replace(/\n{3,}/g, "\n\n").replace(/\u00a0/g, " ").replace(/^\n+|\s+$/g, "");
}
export const removeHtmlTags = {
  kind: "text",
  input: { label: "Your HTML", demo: true, mono: true, sample: "<h2>Opening hours</h2>\n<p>We are open <b>every day</b> &ndash; even on Sundays.</p>\n<ul><li>Shop: 9 to 18</li><li>Caf&eacute;: 8 to 20</li></ul>\n<p>See <a href=\"https://example.com/map\">the map</a>.</p>\n<script>track()</script>" },
  fields: [{ id: "links", label: "Write the address behind each link", type: "switch" }],
  output: { label: "Only the text", file: "text.txt" },
  run(text, { links }) {
    const out = textOf(readHtml(text), links);
    return { text: out, stats: [["Tags taken out", many((text.match(/<\/?[a-z][^>]*>/gi) ?? []).length)], ["Characters before", many(text.length)], ["Now", many(out.length)], ["Lines", many(lines(out).length)]] };
  },
};
