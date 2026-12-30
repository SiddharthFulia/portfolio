// What is in a text: words, letters, bytes, and how often each comes.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { duration, letters, lines, many, paragraphs, sentences, share, words } from "./units.js";
import { Letters, Overrun, Rhythm, h } from "./view.js";

const STORY = "The lighthouse keeper woke before the birds. Fog. He climbed the hundred and four steps, counting them the way other people count sheep, and lit the lamp again. Far out, a ship answered with two long notes.\n\nNobody had answered in years.";
const story = { label: "Your text", sample: STORY, demo: true };

export const wordCounter = {
  kind: "text",
  input: { ...story, spell: true },
  fields: [
    { id: "read", label: "Reading", type: "slider", min: 100, max: 500, step: 5, default: 240, unit: " words a minute" },
    { id: "say", label: "Speaking", type: "slider", min: 80, max: 220, step: 5, default: 140, unit: " words a minute" },
  ],
  run(text, { read, say }) {
    const w = words(text), all = letters(text), s = sentences(text);
    const lengths = s.map((x) => words(x.text).length);
    const long = w.reduce((a, b) => (b.length > a.length ? b : a), "");
    return {
      big: { value: many(w.length), label: "Words", copy: w.length, note: `${duration((w.length / read) * 60)} to read, ${duration((w.length / say) * 60)} to say out loud` },
      stats: [["Characters", many(all.length)], ["Without spaces", many(all.filter((c) => c.trim()).length)], ["Sentences", many(s.length)], ["Paragraphs", many(paragraphs(text).length)], ["Lines", many(lines(text).length)], ["Different words", many(new Set(w.map((x) => x.toLowerCase())).size)]],
      picture: s.length > 1 ? h(Rhythm, { sentences: s.slice(0, 400).map((x, i) => [lengths[i], x.text.trim()]), more: Math.max(0, s.length - 400) }) : null,
      rows: w.length ? [["Words in a sentence", (w.length / (s.length || 1)).toFixed(1), "on average"], ["Letters in a word", (w.reduce((n, x) => n + letters(x).length, 0) / w.length).toFixed(1), "on average"], ["Longest word", long.length > 60 ? `${long.slice(0, 60)}…` : long]] : null,
    };
  },
};

export const characterCounter = {
  kind: "text",
  input: { label: "Your text", sample: "Naïve café owners sell 24 croissants a day. 🥐", demo: true, spell: true },
  fields: [{ id: "most", label: "Limit", type: "number", default: "", placeholder: "for example 160", hint: "Leave it empty to only count." }],
  run(text, { most }) {
    const limit = String(most).trim() === "" ? null : num(most);
    if (limit !== null && !(limit >= 1 && limit <= 1e7)) problem("Write the limit as a whole number, for example 160.");
    const all = letters(text), count = (re) => all.reduce((n, c) => n + re.test(c), 0);
    const L = count(/^\p{L}/u), D = count(/^\p{Nd}(?!\ufe0f?\u20e3)/u), S = count(/^\s/u), P = count(/^[\p{P}]/u);
    const max = limit && Math.floor(limit);
    return {
      big: { value: many(all.length), label: "Characters", copy: all.length, note: max ? (all.length > max ? `${many(all.length - max)} over the limit of ${many(max)}` : `${many(max - all.length)} left of ${many(max)}`) : `${many(all.length - S)} without spaces` },
      picture: max ? h(Overrun, { text, used: all.length, max, ok: all.slice(0, max).join(""), over: all.slice(max).join("") }) : null,
      stats: [["Letters", many(L)], ["Digits", many(D)], ["Spaces and breaks", many(S)], ["Punctuation", many(P)], ["Emojis and signs", many(all.length - L - D - S - P)], ["Words", many(words(text).length)]],
      rows: [["Bytes as UTF-8", many(new TextEncoder().encode(text).length), "how most files and databases store it"], ["Units as UTF-16", many(text.length), "what .length gives in JavaScript, Java and C#"], ["Code points", many([...text].length), "what len() gives in Python"]],
    };
  },
};

// ── How often ──────────────────────────────────────────────────
export const COMMON = new Set(("a an the and or but if so of to in on at by for from with as is am are was were be been being it its this that these those he she they we you i his her their our your my me him them us not no do does did have has had will would can could should may might there here what which who whom when where how than then too very just about into out up down over under again more most some any all each other such only own same "
  + "der die das und oder aber ein eine einer einen einem eines ist sind war waren zu im in den dem des mit auf für von nicht sich auch es er sie wir ihr ich du als wie bei aus nach am um "
  + "le la les un une des et ou mais de du au aux en dans sur pour par avec ce cette ces est sont était il elle nous vous ils elles je tu ne pas que qui se sa son ses "
  + "el los las unos unas y o pero del al con por para es son era que se su sus lo no sí como más muy yo tú él ella nosotros "
  + "il lo gli uno e ma di da nel della del con per è sono era che si non come più "
  + "o os as um uma uns umas do da dos das em no na nos nas com por para é são era que se seu sua não como mais "
  + "है हैं था थे थी का की के को में से पर और या एक यह वह ये वे ने भी तो ही नहीं कि जो").split(" "));

export const keywordDensity = {
  kind: "text",
  input: { label: "Your text", sample: "Our coffee is roasted in small batches. Small batches mean fresh coffee, and fresh coffee means a better morning. Order fresh coffee today and taste what small batches can do.", demo: true },
  fields: [
    { id: "size", label: "Count", type: "choice", options: [["1", "Single words"], ["2", "Pairs"], ["3", "Three in a row"]] },
    { id: "skip", label: "Leave out words like the and of", type: "switch", default: true },
  ],
  run(text, { size, skip }) {
    const n = Number(size), found = new Map();
    let total = 0;
    // phrases do not run over the end of a sentence
    for (const s of sentences(text)) {
      const w = words(s.text).map((x) => x.toLowerCase());
      total += w.length;
      for (let i = 0; i + n <= w.length; i++) {
        const part = w.slice(i, i + n);
        if (skip && (n === 1 ? COMMON.has(part[0]) : COMMON.has(part[0]) || COMMON.has(part[n - 1]))) continue;
        const key = part.join(" ");
        found.set(key, (found.get(key) ?? 0) + 1);
      }
    }
    if (!total) problem("There are no words in this text yet.");
    const list = [...found].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (!list.length) return { note: "Nothing is left when the small words are taken out. Turn that off to see them." };
    return {
      chart: { kind: "bars", data: list.slice(0, 10).map(([w, c]) => [w.slice(0, 60), c]), format: (v) => `${many(v)}, ${share(v * n, total)}` },
      table: { head: [n === 1 ? "Word" : "Words", "Times", "Share of the text"], rows: list.slice(0, 5000).map(([w, c]) => [w, c, share(c * n, total)]), file: "keywords.csv" },
      stats: [["Words in the text", many(total)], ["Different ones", many(list.length)], ["More than once", many(list.filter((x) => x[1] > 1).length)]],
    };
  },
};

// English, in percent of all letters (Lewand, Cryptological Mathematics)
const USUAL = { a: 8.167, b: 1.492, c: 2.782, d: 4.253, e: 12.702, f: 2.228, g: 2.015, h: 6.094, i: 6.966, j: 0.153, k: 0.772, l: 4.025, m: 2.406, n: 6.749, o: 7.507, p: 1.929, q: 0.095, r: 5.987, s: 6.327, t: 9.056, u: 2.758, v: 0.978, w: 2.36, x: 0.15, y: 1.974, z: 0.074 };
export const letterFrequency = {
  kind: "text",
  input: story,
  fields: [
    { id: "order", label: "Order", type: "choice", options: [["az", "A to Z"], ["often", "Most often first"]] },
    { id: "fold", label: "Count é as e", type: "switch", default: true },
  ],
  run(text, { order, fold }) {
    const t = text.toLowerCase(), n = new Map();
    let all = 0;
    // é is e and ά is α, but й is a letter of its own, and कि would be another word without its sign
    const base = (c) => (/^[\p{Script=Latin}\p{Script=Greek}]/u.test(c) ? c.normalize("NFD")[0] : c.replace(/[\u0591-\u05c7\u064b-\u0652\u0670]/g, ""));
    for (const x of letters(t)) { const c = fold ? base(x) : x; if (/^\p{L}/u.test(c)) { n.set(c, (n.get(c) ?? 0) + 1); all += 1; } }
    if (!all) problem("There are no letters in this text yet.");
    const latin = [...n.keys()].filter((c) => USUAL[c[0]]).length > n.size / 2;
    if (latin) for (const c of Object.keys(USUAL)) if (!n.has(c)) n.set(c, 0);
    const list = [...n].sort(order === "az" ? (a, b) => a[0].localeCompare(b[0]) : (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const top = [...n].sort((a, b) => b[1] - a[1])[0];
    return {
      picture: h(Letters, { data: list.slice(0, 60).map(([c, k]) => [c, (100 * k) / all, k, latin ? USUAL[c] : undefined]) }),
      stats: [["Letters", many(all)], ["Different ones", many(list.filter((x) => x[1]).length)], ["Most often", `${top[0]}, ${share(top[1], all)}`]],
      table: { head: ["Letter", "Times", "Share"], rows: list.filter((x) => x[1]).map(([c, k]) => [c, k, share(k, all)]), file: "letters.csv" },
    };
  },
};

export const wordList = {
  kind: "text",
  input: story,
  fields: [
    { id: "order", label: "Order", type: "choice", options: [["az", "A to Z"], ["often", "Most often"], ["first", "As they come"]] },
    { id: "caps", label: "Treat capitals as different", type: "switch" },
    { id: "times", label: "Write how often each comes", type: "switch" },
  ],
  output: { label: "Every word once", file: "words.txt" },
  run(text, { order, caps, times }) {
    const all = words(text), n = new Map();
    for (const w of all) { const k = caps ? w : w.toLowerCase(); n.set(k, (n.get(k) ?? 0) + 1); }
    const az = new Intl.Collator("en", { numeric: true });
    const list = [...n];
    if (order === "az") list.sort((a, b) => az.compare(a[0], b[0]));
    if (order === "often") list.sort((a, b) => b[1] - a[1] || az.compare(a[0], b[0]));
    return { text: list.map(([w, k]) => (times ? `${w}\t${k}` : w)).join("\n"), stats: [["Words", many(all.length)], ["Different", many(list.length)], ["Used only once", many(list.filter((x) => x[1] === 1).length)]] };
  },
};
