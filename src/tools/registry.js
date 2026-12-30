// Every tool of /tools. This one list drives the page, the search of the menu,
// the sitemap, the numbers in the texts, the helper on the server and the tests.
// Plain data without imports of code, so that scripts can read it too.
//
// One entry, in catalog/<shelf>.js:
//   slug    address: /tools/<slug>, never changed once it is live
//   name    what it does, as people say it: "Compress an image"
//   about   one sentence, at most 110 characters
//   kit     where its code is: "text/cases" is kits/text/cases.js(x), the export
//           named after the slug in camelCase ("sort-lines" -> sortLines),
//           or the one after a "#": "text/cases#upper"
//   words   other words people search for
//   also    more shelves it belongs on
//   preset  values that differ from the defaults of the kit
//   takes   kinds of files it opens: image, pdf, video, audio, csv, json, zip, text, font, svg, any
//   secret  true: what is typed here is never saved, not even on the device
//   server  true: the file is worked on by our server
//   where   a sentence on where it works, when that is neither the device nor our server
//   to      a page of this site that does it already; then there is no kit
//   star    true: one of the best, shown first
//   short   a name of one or two words for the board, with `star`
import business from "./catalog/business.js";
import code from "./catalog/code.js";
import data from "./catalog/data.js";
import design from "./catalog/design.js";
import image from "./catalog/image.js";
import math from "./catalog/math.js";
import media from "./catalog/media.js";
import pdf from "./catalog/pdf.js";
import privacy from "./catalog/privacy.js";
import social from "./catalog/social.js";
import text from "./catalog/text.js";
import { TOOL_CATEGORIES, categoryAt } from "./categories.js";

const SHELVES = { image, pdf, media, text, social, data, code, design, privacy, math, business };

export const TOOLS = TOOL_CATEGORIES.flatMap((c) => SHELVES[c.id].map((t) => ({ ...t, cat: c.id, path: t.to ?? `/tools/${t.slug}` })));

/** Without the links to other pages of the site. */
export const OWN_TOOLS = TOOLS.filter((t) => !t.to);

const bySlug = new Map(TOOLS.map((t) => [t.slug, t]));
export const toolAt = (slug) => bySlug.get(slug);

export const WHERE = {
  secret: "Never saved and never sent",
  server: "Our server does the work and deletes it after a day",
  here: "Works on your device, nothing is uploaded",
};
export const placeOf = (t) => (t.secret ? "secret" : t.server ? "server" : "here");
/** Where the work is done, in words: on the page of the tool and in search results. */
export const whereOf = (t) => t.where ?? WHERE[placeOf(t)];

/** The tools of a shelf: its own first, then the guests from other shelves. */
export const onShelf = (id) => [...TOOLS.filter((t) => t.cat === id), ...TOOLS.filter((t) => t.cat !== id && t.also?.includes(id))];
export const exportName = (t) => t.kit.split("#")[1] ?? t.slug.replace(/-(\w)/g, (_, c) => c.toUpperCase()).replace(/^\d/, "n$&");

// ── Search ─────────────────────────────────────────────────────
const SMALL = new Set("a an and the to of in on for from my me i is it with into or how do can want need please make this that some get have file files what which who where when why does did are was am be too not so but if by at as out up one two all more than between tool tools online free".split(" "));
const plain = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
// recorder, recording and records are one word
const root = (w) => (w.length > 4 ? w.replace(/(ings?|ers?|ed|s)$/, "").replace(/(.)e$/, "$1") : w);
const wordsOf = (s) => plain(s).split(/[^a-z0-9+#]+/).filter((w) => w && !SMALL.has(w)).map(root);
const INDEX = TOOLS.map((t) => ({ t, name: wordsOf(t.name), words: wordsOf(`${t.words ?? ""} ${t.slug}`), about: wordsOf(`${t.about} ${categoryAt(t.cat).label}`) }));

// 1 for a word that one tool uses, 0 for a word that all use
const OWN = new Map(INDEX.map(({ t, name, words }) => [t, new Set([...name, ...words])]));
const SEEN = new Map();
for (const words of OWN.values()) for (const w of words) SEEN.set(w, (SEEN.get(w) ?? 0) + 1);
const rare = (w) => 1 - Math.log(SEEN.get(w) ?? 1) / Math.log(TOOLS.length);

const hit = (list, w) => (list.includes(w) ? 1 : w.length > 2 && list.some((x) => x.startsWith(w) || (x.length > 3 && w.startsWith(x))) ? 0.6 : 0);

function rate(query, list) {
  const words = [...new Set(wordsOf(query))];
  if (!words.length) return [];
  const rows = list.map(({ t, name, words: more, about }) => {
    let score = 0, found = 0;
    for (const w of words) {
      const s = Math.max(hit(name, w) * 6, hit(more, w) * 4, hit(about, w) * 1.5);
      if (s) found += 1;
      score += s * (0.4 + rare(w));
    }
    if (found && plain(t.name).startsWith(plain(query).trim())) score += 6;
    // a whole sentence always shares a word with some tool: only several of them say that it does the job
    return { t, sure: found === words.length || (found > 1 && score > 9), score: score * (found / words.length) ** 1.5 + (found && t.star ? 0.5 : 0) };
  }).sort((a, b) => b.score - a.score || a.t.name.length - b.t.name.length);
  // what fits far worse than the best one only stands in the way
  return rows.filter((r) => r.score > 0.5 && r.score > rows[0].score * 0.3);
}
/** The tools that answer a few words or a whole sentence, best first. */
export const findTools = (query, list = INDEX) => rate(query, list).map((r) => r.t);
/** For a tool that somebody describes: the few that may already do it, often none, and the one that comes closest. */
export function matchWish(wish, n = 3) {
  const rows = rate(wish, INDEX);
  return { does: rows.filter((r) => r.sure && r.score > rows[0].score * 0.4).slice(0, n).map((r) => r.t), nearest: rows[0]?.t };
}

// Which tools go with this one: the same file of code, the same shelf, the same
// kind of file, and words in common. A word that few tools use says more.
const kitOf = (t) => t.kit?.split("#")[0];
function near(a, b) {
  let sum = (a.kit && kitOf(a) === kitOf(b) ? 3 : 0) + (a.cat === b.cat ? 2 : 0) + (a.takes?.some((k) => b.takes?.includes(k)) ? 1 : 0) + (b.star ? 0.5 : 0);
  for (const w of OWN.get(a)) if (OWN.get(b).has(w)) sum += 2 * rare(w) ** 2;
  return sum;
}
export const relatedTo = (tool, n = 6) => TOOLS.filter((t) => t !== tool).map((t) => [near(tool, t), t]).sort((a, b) => b[0] - a[0]).slice(0, n).map((r) => r[1]);

/** A few more from its shelf, evenly apart, so that each tool is named by as many others. */
export function moreFrom(tool, n = 6) {
  const shelf = onShelf(tool.cat), at = shelf.indexOf(tool), step = Math.max(1, Math.floor(shelf.length / (n + 1))), near = relatedTo(tool);
  return Array.from({ length: Math.min(n, shelf.length - 1) }, (_, i) => shelf[(at + (i + 1) * step) % shelf.length]).filter((t) => t !== tool && !near.includes(t));
}

// ── What a file is good for ────────────────────────────────────
const KINDS = [
  ["svg", /svg/, /\.svg$/i], ["image", /^image\//, /\.(jpe?g|png|webp|gif|avif|bmp|ico|heic|tiff?)$/i], ["pdf", /pdf/, /\.pdf$/i],
  ["video", /^video\//, /\.(mp4|mov|webm|mkv|avi|m4v)$/i], ["audio", /^audio\//, /\.(mp3|wav|m4a|ogg|flac|aac|opus)$/i],
  ["csv", /csv|tab-separated/, /\.(csv|tsv)$/i], ["json", /json/, /\.json$/i], ["zip", /zip/, /\.zip$/i], ["font", /^font\/|font/, /\.(ttf|otf|woff2?)$/i],
  ["text", /^text\//, /\.(txt|md|html?|css|m?jsx?|tsx?|xml|ya?ml|log|srt|sql|py)$/i],
];
export const kindOf = (file) => (KINDS.find(([, type, ext]) => type.test(file.type) || ext.test(file.name)) ?? ["any"])[0];
export function toolsForFile(file) {
  const kind = kindOf(file);
  const fits = (t) => t.takes?.includes(kind) || (kind === "svg" && t.takes?.includes("image"));
  return [...TOOLS.filter((t) => fits(t)), ...TOOLS.filter((t) => t.takes?.includes("any") && !fits(t))].sort((a, b) => !!b.star - !!a.star);
}
