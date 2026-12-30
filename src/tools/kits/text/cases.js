// Capitals, titles, names in code and names in addresses.
import { fromHindi } from "./hindi.js";
import { lines, many, plainDigits, sentences, wordsAt } from "./units.js";
import { Addresses, h } from "./view.js";

const SAMPLE = "the quick brown fox JUMPS over the lazy dog. it was a sunny day in rio, and NASA was watching.";
// Georgian has capitals for whole headings only, never for the first letter of a word
const cap = (w, lang) => w.replace(/\p{L}/u, (c) => (/[\u10d0-\u10ff]/.test(c) ? c : lang ? c.toLocaleUpperCase(lang) : c.toUpperCase()));
const upper = (t, lang) => (lang ? t.toLocaleUpperCase(lang) : t.toUpperCase());
const lower = (t, lang) => (lang ? t.toLocaleLowerCase(lang) : t.toLowerCase());
// A word in capitals inside a text that also has small letters: NASA, USB
const loud = (w) => /^\p{Lu}[\p{Lu}\p{N}&.]*\p{Lu}s?$/u.test(w);

function mapWords(text, change) {
  let out = "", from = 0;
  for (const { word, at } of wordsAt(text)) { out += text.slice(from, at) + change(word, at); from = at + word.length; }
  return out + text.slice(from);
}

// A full stop after these ends no sentence: e.g., Mr., J.
const SHORT = /^(?:\p{L}|\p{L}(?:\.\p{L})+|mrs?|ms|dr|prof|st|jr|sr|vs|etc|approx|no|nr|fig|dept|bzw|ca|usw|cf)$/iu;
function sentenceCase(text, keep, lang) {
  const mixed = /\p{Ll}/u.test(text);
  let t = mapWords(text, (w) => (keep && mixed && loud(w) ? w : lower(w, lang)));
  if (!lang) t = t.replace(/(^|[\s"'(\u201c\u2018])i(?=$|[\s,.;:!?)'\u2019])/gm, "$1I");
  // The browser sees no new sentence before a small letter, so those are looked for by their full stop
  const at = new Set(sentences(t).map((s) => s.at + s.text.search(/\p{L}/u)));
  for (const m of t.matchAll(/([\p{L}.]*)[.!?\u2026]+["'\u201d\u2019)\]]*\s+["'\u201c\u2018(\[]*(?=\p{L})/gu)) if (!SHORT.test(m[1])) at.add(m.index + m[0].length);
  let out = "", from = 0;
  for (const i of [...at].sort((a, b) => a - b)) { if (i < from) continue; const c = String.fromCodePoint(t.codePointAt(i)); out += t.slice(from, i) + (/\p{L}/u.test(c) ? cap(c, lang) : c); from = i + c.length; }
  return out + t.slice(from);
}

export const changeCase = {
  kind: "text",
  input: { label: "Your text", sample: SAMPLE, demo: true },
  fields: [
    { id: "to", label: "Turn it into", type: "choice", wide: true, options: [["upper", "CAPITALS"], ["lower", "small letters"], ["sentence", "Sentence case"], ["words", "Each Word"], ["zigzag", "zIg ZaG"]] },
    { id: "keep", label: "Leave words like NASA alone", type: "switch", default: true, when: (v) => ["sentence", "words"].includes(v.to) },
    { id: "lang", label: "Language", type: "choice", options: [["", "Most"], ["tr", "Turkish"], ["el", "Greek"]] },
  ],
  output: { label: "Result", file: "text.txt" },
  run(text, { to, keep, lang }) {
    const mixed = /\p{Ll}/u.test(text);
    let on = false;
    const make = {
      upper: () => upper(text, lang), lower: () => lower(text, lang), sentence: () => sentenceCase(text, keep, lang),
      words: () => mapWords(text, (w) => (keep && mixed && loud(w) ? w : cap(lower(w, lang), lang))),
      zigzag: () => text.replace(/\p{L}/gu, (c) => { on = !on; return on ? lower(c, lang) : upper(c, lang); }),
    }[to];
    return { text: make() };
  },
};

// ── Titles ─────────────────────────────────────────────────────
const JOIN = "a an the and but or nor for so yet as if".split(" ");
const PLACE = "at by in of off on out per to up via".split(" ");
const LONGER = "from into like near onto over past than upon with".split(" "); // small in Chicago, which allows four letters
export const titleCase = {
  kind: "text",
  input: { label: "Your headlines, one per line", sample: "a walk in the park with NASA and the iPhone\nthe old man and the sea\nwhat to look for: a guide to buying up-to-date maps", demo: true },
  fields: [{ id: "style", label: "Style", type: "choice", wide: true, options: [["ap", "AP and APA"], ["chicago", "Chicago"], ["all", "Every Word"]] }],
  output: { label: "In title case", file: "titles.txt" },
  run(text, { style }) {
    const small = new Set(style === "all" ? [] : style === "ap" ? [...JOIN, ...PLACE] : [...JOIN.filter((w) => !["so", "yet", "if"].includes(w)), ...PLACE, ...LONGER]);
    const done = lines(text).map((line) => {
      const shouting = !/\p{Ll}/u.test(line);
      const all = wordsAt(line);
      let i = -1;
      return mapWords(line, (word, at) => {
        i += 1;
        const edge = i === 0 || i === all.length - 1 || /[:?!.\u2014]["'\u201d\u2019)]*\s*["'\u201c\u2018(]*$/.test(line.slice(Math.max(0, at - 6), at)) || /^["'\u201d\u2019)]*[:?!]/.test(line.slice(at + word.length, at + word.length + 4));
        const parts = word.split(/([-\u2010\u2011/])/);
        return parts.map((p, k) => {
          if (/^[-\u2010\u2011/]?$/.test(p)) return p;
          if (!shouting && /\p{L}.*\p{Lu}/u.test(p)) return p; // iPhone, NASA, McCartney
          const l = p.toLowerCase();
          return small.has(l) && !(edge && k === parts.length - 1) && !(k === 0 && (edge || parts.length > 1)) ? l : cap(l);
        }).join("");
      });
    });
    return { text: done.join("\n"), note: { ap: "Articles, joining words and prepositions of up to three letters stay small. AP writes a To in front of a verb large, as in How To Row: change that by hand.", chicago: "Articles, joining words and prepositions of up to four letters stay small, as in the 18th edition.", all: null }[style] };
  },
};

// ── Names in code ──────────────────────────────────────────────
const nameParts = (s) => s.normalize("NFC").replace(/['\u2019]/g, "").replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, "$1 $2").replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map((w) => w.toLowerCase());
const NAMES = [
  ["camelCase", (p) => p.map((w, i) => (i ? cap(w) : w)).join("")], ["PascalCase", (p) => p.map((w) => cap(w)).join("")],
  ["snake_case", (p) => p.join("_")], ["kebab-case", (p) => p.join("-")], ["CONSTANT_CASE", (p) => p.join("_").toUpperCase()],
  ["Train-Case", (p) => p.map((w) => cap(w)).join("-")], ["dot.case", (p) => p.join(".")], ["path/case", (p) => p.join("/")], ["flatcase", (p) => p.join("")], ["Plain words", (p) => cap(p.join(" "))],
];
export const nameStyles = {
  kind: "text",
  input: { label: "Names, one per line", sample: "user profile image", demo: true, mono: true, placeholder: "user profile image" },
  output: { label: "Names", file: "names.csv" },
  run(text) {
    const list = lines(text).map((l) => [l.trim(), nameParts(l)]).filter(([, p]) => p.length);
    if (!list.length) return { note: "Write a name with at least one letter or number." };
    if (list.length === 1) return { rows: NAMES.map(([name, make]) => [name, make(list[0][1])]) };
    return { table: { head: NAMES.map(([name]) => name), rows: list.map(([, p]) => NAMES.map(([, make]) => make(p))), file: "names.csv" }, stats: [["Names", list.length.toLocaleString("en-US")]] };
  },
};

// ── Names in addresses ─────────────────────────────────────────
const SPELL = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ð: "d", þ: "th", ł: "l", đ: "d", ħ: "h", ı: "i", ŋ: "ng", "&": " and ", "@": " at ", "%": " percent ", "+": " plus " };
const GERMAN = { ä: "ae", ö: "oe", ü: "ue" };
const pairs = (t) => Object.fromEntries(t.split(" ").map((p) => [p[0], p.slice(1)]));
// Russian, Ukrainian, Bulgarian, Serbian and Greek, as passports and maps write them
const SOUND = pairs("аa бb вv гg дd еe ёe жzh зz иi йy кk лl мm нn оo пp рr сs тt уu фf хkh цts чch шsh щshch ъ ыy ьx эe юyu яya іi їi єye ґg ђdj јj љlj њnj ћc џdz αa βv γg δd εe ζz ηi θth ιi κk λl μm νn ξx οo πp ρr σs ςs τt υy φf χch ψps ωo");
SOUND.ъ = SOUND.ь = "";
export const sound = (s) => s.replace(/ου/g, "ou").replace(/ού/g, "ou").replace(/[\p{Script=Cyrillic}\p{Script=Greek}]\p{M}*/gu, (c) => SOUND[c] ?? SOUND[c.normalize("NFD")[0]] ?? c);
const FILLERS = new Set("a an the of in on at to for and or is are was with by from".split(" "));
export const slugMaker = {
  kind: "text",
  input: { label: "Titles, one per line", sample: "10 Things I Learned in São Paulo & Zürich!\nWhat's new in 2027?", demo: true },
  fields: [
    { id: "between", label: "Between words", type: "choice", options: [["-", "a-b"], ["_", "a_b"], [".", "a.b"]] },
    { id: "most", label: "At most", type: "slider", min: 20, max: 200, step: 5, default: 80, unit: " letters" },
    { id: "letters", label: "Letters", type: "choice", options: [["plain", "Only a to z"], ["all", "Every alphabet"]], hint: "Other alphabets work in addresses, but look coded when copied." },
    { id: "short", label: "Leave out small words such as the and of", type: "switch" },
    { id: "german", label: "Write ä, ö, ü as ae, oe, ue", type: "switch", when: (v) => v.letters === "plain" },
  ],
  output: { label: "For the address", file: "slugs.txt", mono: true },
  run(text, { between, most, letters, short, german }) {
    let lost = false;
    const done = lines(text).map((l) => {
      let s = l.toLowerCase().normalize("NFC").replace(/['\u2019`\u200c\u200d\u00ad]/g, "");
      if (letters === "plain") {
        if (german) s = s.replace(/[äöü]/g, (c) => GERMAN[c]);
        s = plainDigits(fromHindi(sound(s))).replace(/[ßæœøðþłđħıŋ&@%+]/g, (c) => SPELL[c]).normalize("NFKD").replace(/\p{M}/gu, "");
        if (/[^\p{ASCII}]/u.test(s.replace(/[^\p{L}\p{N}]/gu, ""))) lost = true;
        s = s.replace(/[^a-z0-9]+/g, " ");
      } else s = s.replace(/[&@%+]/g, (c) => SPELL[c]).replace(/[^\p{L}\p{M}\p{N}]+/gu, " ");
      let parts = s.trim().split(" ").filter(Boolean);
      if (short) { const less = parts.filter((w) => !FILLERS.has(w)); if (less.length) parts = less; }
      let out = "";
      for (const p of parts) { const next = out ? out + between + p : p; if (next.length > most) break; out = next; }
      return out || (parts[0] ?? "").slice(0, most);
    });
    const titles = lines(text), drawn = done.map((d, i) => [titles[i].trim(), d]).filter(([, d]) => d);
    return { picture: drawn.length ? h(Addresses, { list: drawn, most }) : null, text: done.join("\n"), stats: [["Titles", many(done.filter(Boolean).length)], ["Longest", `${many(done.reduce((n, d) => Math.max(n, d.length), 0))} letters`]], note: lost ? "Letters of an alphabet that is not spelled out here were left out. Choose “Every alphabet” to keep them." : null };
  },
};
