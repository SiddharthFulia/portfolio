// Words for posts: how long they may be, and how they are cut, spaced and tagged.
import { problem } from "../../problem.js";
import { num } from "../../parts/numbers.js";
import { splitAt } from "../text/lists.js";
import { letters, lines, many, plural } from "../text/units.js";
import { LIMITS, limitOf, sms } from "./networks.js";
import { Bio, Caption, Gauges, Tags, Thread, h } from "./view.js";

const tidy = (t) => t.replace(/\r\n?/g, "\n").trim();

/** How much of each limit a text uses: [{ id, network, what, limit, n, left, hint }] */
export function against(text, group) {
  return LIMITS[group].map(([id, network, what, limit, size, hint]) => {
    if (id === "sms") { const m = sms(text), room = m.parts === 1 ? m.room : m.parts * m.more; return { id, network, what, limit: room, n: m.n, left: room - m.n, hint: m.parts > 1 ? `Sent as ${m.parts} messages of ${m.more}.${m.plain ? "" : ` Because of ${m.odd.slice(0, 3).join(" ")} each holds less.`}` : m.plain ? "One message." : `One message. Because of ${m.odd.slice(0, 3).join(" ")} it holds 70, not 160.`, parts: m.parts }; }
    const n = size(text);
    return { id, network, what, limit, n, left: limit - n, hint };
  });
}
export const postCounter = {
  kind: "text",
  input: { label: "Your post", demo: true, spell: true, sample: "The ferry leaves at 6:40, and so do we. Three days, one bay, no phones \u26f5\n\nWho is coming along? All the details: https://example.com/summer/ferry-trip-2027" },
  fields: [{ id: "where", label: "Check it for", type: "choice", options: [["posts", "Posts"], ["titles", "Titles and descriptions"], ["messages", "Messages"], ["profiles", "Profiles"]], wide: true }],
  run(text, { where }) {
    const all = against(tidy(text), where), over = all.filter((a) => a.left < 0 && a.id !== "sms");
    return {
      big: { label: over.length ? "Too long for" : "Fits", value: over.length ? over.map((o) => (all.filter((a) => a.network === o.network).length > 1 ? `${o.network} ${o.what}` : o.network)).join(", ") : "Everywhere", note: over.length ? over.map((o) => `${o.network} ${o.what}: ${many(-o.left)} too many`).join(". ") + "." : `${plural(letters(tidy(text)).length, "character")} as a reader counts them`, copy: tidy(text) },
      picture: h(Gauges, { all }),
      note: "The limits of December 2026. Each network counts in its own way, and so does this.",
    };
  },
};

const NETS = ["x", "bluesky", "threads", "mastodon"];
/** Cuts a text into posts that fit, with the numbers already counted in. */
export function threadOf(text, { limit, size, how, first = "" }) {
  let count = 1;
  for (let turn = 0; turn < 6; turn++) {
    const tag = (i, n) => (how === "none" ? "" : how === "end" ? ` ${i + 1}/${n}` : how === "dot" ? `${i + 1}/ ` : `${i + 1}/${n} `), room = (i) => limit - size(tag(i, count).trim()) - (how === "none" ? 0 : 1);
    // an empty line that stands alone begins a new post where it helps
    const parts = splitAt(text, (i) => Math.max(8, room(i) - (i === 0 && first ? size(first) + 1 : 0)), size);
    if (parts.length === 1 && size(text) <= limit) return [text];
    if (String(parts.length).length <= String(count).length || how === "dot" || how === "none") { const n = parts.length; return parts.map((p, i) => (how === "end" ? `${p}${tag(i, n)}` : `${tag(i, n)}${p}`) + (i === 0 && first ? ` ${first}` : "")); }
    count = parts.length;
  }
  return [];
}
export const threadMaker = {
  kind: "text",
  input: { label: "Your long text", demo: true, spell: true, sample: "Last winter I counted every bird on one lamp post, every morning, for a hundred days. Here is what a lamp post taught me about patience.\n\nThe first ten days were easy. New things always are. I wrote down gulls, crows and once a very lost parrot. On day eleven it rained, and I nearly stopped. Nobody would have noticed. That was the point where it became mine.\n\nBy day forty I knew the crows by how they walked. By day seventy they knew me. One of them waited for me, or for my bread, and I decided not to ask which one it was.\n\nOn day one hundred there was no bird at all. I stood there for an hour. It was the best morning of them all. Pick something small and look at it for a hundred days. It will look back." },
  fields: [
    { id: "net", label: "For", type: "choice", options: [...NETS.map((id) => [id, limitOf(id).network]), ["own", "Own limit"]], wide: true },
    { id: "limit", label: "Characters in a post", type: "number", default: "280", when: (v) => v.net === "own" },
    { id: "how", label: "Numbers", type: "choice", options: [["end", "1/5 at the end"], ["start", "1/5 in front"], ["dot", "1/ in front"], ["none", "None"]], wide: true },
  ],
  run(text, { net, limit, how }) {
    const own = net === "own", l = own ? { limit: num(limit), size: (s) => letters(s).length, network: "your limit" } : limitOf(net), t = tidy(text);
    if (own && !(Number.isInteger(l.limit) && l.limit >= 40 && l.limit <= 100000)) problem("Write how many characters a post may have, 40 or more.");
    if (!t) problem("There is nothing to split yet.");
    if (l.size(t) > l.limit * 200) problem(`That would be more than 200 posts. Cut the text first.`);
    const parts = threadOf(t, { ...l, how });
    return { picture: h(Thread, { parts: parts.map((p) => [p, l.limit - l.size(p)]) }), text: parts.join("\n\n\n"), label: "All of them, with empty lines between", file: "thread.txt", stats: [["Posts", many(parts.length)], ["Limit", many(l.limit)], ["Longest", many(Math.max(...parts.map(l.size)))]], note: parts.length === 1 ? "It fits into one post." : null };
  },
};

/** "#Photo tips, travel" as [tags]; words that can't be a tag are left out and told. */
export function tagsOf(text) {
  const list = /#/.test(text) ? (text.match(/#[^\s#,;]+/g) ?? []) : text.split(/[,;\n]+/), good = [], bad = [];
  for (const raw of list) {
    const said = raw.trim();
    if (!said) continue;
    const words = said.replace(/^#+/, "").split(/[^\p{L}\p{M}\p{N}_\u200c\u200d]+/u).filter(Boolean);
    const tag = words.map((w, i) => (i && words.length > 1 ? w[0].toLocaleUpperCase() + w.slice(1) : w)).join("");
    if (!tag || /^[\p{Nd}_]+$/u.test(tag)) bad.push(said); else good.push(tag);
  }
  return { good, bad };
}
export const hashtagCleaner = {
  kind: "text",
  input: { label: "Your hashtags, or words with commas", demo: true, sample: "#Travel #travel #slow-travel #2027 #harbour, #Lisbon #lisbon! #\u6c96\u7e04 #ferry #photooftheday #ferry" },
  fields: [
    { id: "case", label: "Letters", type: "choice", options: [["keep", "As they are"], ["small", "small"], ["each", "EachWord"]], wide: true },
    { id: "most", label: "Keep at most", type: "number", default: "", placeholder: "all of them", hint: "Instagram allows five in a post." },
    { id: "line", label: "One on each line", type: "switch" },
    { id: "sort", label: "Sort them", type: "switch" },
  ],
  output: { label: "Clean", file: "hashtags.txt" },
  run(text, v) {
    const { good, bad } = tagsOf(text), most = v.most.trim() ? num(v.most) : Infinity;
    if (!good.length && !bad.length) problem("There is no hashtag here yet. Write #word, or words with commas between them.");
    if (!(most >= 1)) problem("Write how many to keep as a whole number, for example 5.");
    const seen = new Map();
    for (const t of good) { const k = t.toLocaleLowerCase(); if (!seen.has(k)) seen.set(k, v.case === "small" ? k : v.case === "each" ? t[0].toLocaleUpperCase() + t.slice(1) : t); }
    let list = [...seen.values()];
    const all = list.length; list = list.slice(0, Math.floor(Math.min(most, all)));
    if (v.sort) list.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
    const out = list.map((t) => `#${t}`);
    return { text: out.join(v.line ? "\n" : " "), picture: h(Tags, { list: out }), stats: [["Hashtags", many(out.length)], ["Doubles gone", many(good.length - all)], ["Characters", many(out.join(" ").length)]], note: [bad.length && `${bad.slice(0, 5).join(", ")} can't be ${bad.length === 1 ? "a hashtag" : "hashtags"}: one needs a letter.`, out.length > 5 && "Instagram said in December 2025 that a post may have five hashtags. For there, keep the five that fit best."].filter(Boolean).join(" ") || null };
  },
};

const BLANK = "\u2800";
/** Empty lines that no app closes: each holds one sign that cannot be seen. */
export function holdBreaks(text, mark = BLANK) {
  return lines(tidy(text)).map((l) => l.trimEnd()).join("\n").replace(/\n{2,}/g, (m) => `\n${Array(m.length - 1).fill(mark).join("\n")}\n`);
}
/** A long paragraph as lines of one or two sentences. */
function airy(text) {
  return tidy(text).split(/\n\s*\n/).map((p) => { const s = p.match(/[^.!?\u2026\u3002]+(?:[.!?\u2026\u3002]+["'\u201d\u2019)]*|$)\s*/g) ?? [p], out = []; for (const x of s) { const l = out[out.length - 1]; if (l && (l + x).length <= 90 && !/\n$/.test(l)) out[out.length - 1] += x; else out.push(x); } return out.map((x) => x.trim()).filter(Boolean).join("\n\n"); }).join("\n\n");
}
export const captionBreaks = {
  kind: "text",
  input: { label: "Your caption", demo: true, spell: true, sample: "We missed the last ferry on purpose. The harbour was empty, the bar was not, and somebody had brought an accordion.\n\nSave this for your next trip.\n\n\n#lisbon #ferry #slowtravel" },
  fields: [
    { id: "air", label: "Break long paragraphs after one or two sentences", type: "switch" },
    { id: "how", label: "Empty lines hold", type: "choice", options: [["blank", "A sign nobody sees"], ["dot", "A dot"], ["plain", "Nothing"]], wide: true },
  ],
  output: { label: "Caption to paste", file: "caption.txt" },
  run(text, { air, how }) {
    const t = air ? airy(text) : tidy(text);
    if (!t) problem("Write the caption first.");
    const out = how === "plain" ? lines(t).map((l) => l.trimEnd()).join("\n") : holdBreaks(t, how === "dot" ? "." : BLANK), first = letters(out.replaceAll(BLANK, "")), n = out.length;
    return { text: out, picture: h(Caption, { text: out, cut: 125 }), stats: [["Characters", `${many(n)} of 2,200`], ["Lines", many(lines(out).length)], ["Hashtags", many((out.match(/#[\p{L}\p{N}_]+/gu) ?? []).length)]], note: n > 2200 ? `${many(n - 2200)} characters too many for Instagram.` : first.length > 125 ? "About the first 125 characters are seen before somebody taps more. Put the best part there." : null };
  },
};

const PROFILES = LIMITS.profiles.filter(([id]) => !/linkedin/.test(id)), WIDE = 34;
/** Puts each line in the middle with thin spaces, as well as letters of different width allow. */
const middle = (l) => { const wide = [...l].reduce((n, c) => n + (/[iljtfrI.,:;'!| ]/.test(c) ? 0.55 : /[mwMW@\p{Extended_Pictographic}]/u.test(c) ? 1.6 : /\p{Lu}/u.test(c) ? 1.2 : 1), 0), gap = Math.max(0, Math.round((WIDE - wide) / 2)); return l.trim() ? "\u2800".repeat(Math.floor(gap / 2)) + l.trim() : l; };
export const bioMaker = {
  kind: "text",
  input: { label: "Your bio, one thought on each line", demo: true, spell: true, sample: "Ada Moreira\nBoats, bread and bad weather \u26f5\nI teach people to bake on open water\nLisbon, mostly\nNew course in May" },
  fields: [
    { id: "net", label: "For", type: "choice", options: PROFILES.map(([id, n]) => [id, n]), wide: true, default: "instagram-bio" },
    { id: "front", label: "In front of each line", type: "choice", options: [["", "Nothing"], ["\u00b7 ", "\u00b7"], ["\u2192 ", "\u2192"], ["\u2726 ", "\u2726"], ["\u2014 ", "\u2014"]], wide: true },
    { id: "mid", label: "In the middle", type: "switch", hint: "With blank signs, so only roughly." },
  ],
  output: { label: "Bio to paste", file: "bio.txt" },
  run(text, { net, front, mid }) {
    const [name, ...rest] = lines(tidy(text)), l = limitOf(net);
    if (!name) problem("Write a line or two first. The first one is your name.");
    const body = rest.map((r) => (r.trim() ? `${front}${r.trim()}` : "")).map((r) => (mid ? middle(r) : r)).join("\n").replace(/^\n+/, ""), n = l.size(body);
    return { text: body, picture: h(Bio, { name: name.trim(), body, net: l.network, mid }), stats: [["Characters", `${many(n)} of ${many(l.limit)}`], ["Lines", many(body ? lines(body).length : 0)]], note: n > l.limit ? `${many(n - l.limit)} characters too many for ${l.network}.` : !rest.length ? "The first line is your name. Write the bio on the lines below it." : "The name is a field of its own in a profile, so it is not part of the text to copy." };
  },
};
