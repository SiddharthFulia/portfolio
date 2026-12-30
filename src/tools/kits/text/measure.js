// How hard a text is to read, and the syllables of poems. For English.
import { problem } from "../../problem.js";
import { lines, many, sentences, words, wordsAt } from "./units.js";
import { Marked, Scale, Syllables, h } from "./view.js";

// Words the rules below get wrong
const KNOWN = Object.fromEntries("choir:2 suicide:3 genius:2 hygiene:2 argue:2 argued:2 argues:2 element:3 elements:3 implement:3 supplement:3 complement:3 safety:2 facebook:2 baseball:2 homework:2 priest:1 homemade:2 whatever:3 however:3 whenever:3 wherever:3 leopard:2 jeopardy:3 warrior:3 superior:4 interior:4 behavior:3 behaviour:3 savior:2 fashion:2 cushion:2 vegetables:4 tomorrow:3 colleague:2 language:2 languages:3 hatred:2 minutes:2 minute:2 average:3 several:2 temperature:4 favorite:3 favourite:3 restaurant:3 mischievous:3 area:3 idea:3 real:1 being:2 every:2 evening:2 business:2 people:2 science:2 quiet:2 poem:2 poet:2 lion:2 create:2 created:3 beautiful:3 something:2 someone:2 sometimes:2 somewhere:2 everyone:3 everything:3 everywhere:3 therefore:2 whereas:2 maybe:2 forever:3 naive:2 cafe:2 recipe:3 simile:3 apostrophe:4 catastrophe:4 karate:3 coyote:3 chocolate:3 camera:3 family:3 different:3 interest:3 interesting:4 vegetable:4 comfortable:4 wednesday:2 colonel:2 queue:1 through:1 though:1 thought:1 eye:1 eyes:1 ion:2 being:2 doing:2 going:2 seeing:2 dying:2 lying:2 flying:2 trying:2 crying:2 saying:2 playing:2 radio:3 video:3 piano:3 period:3 serious:3 various:3 previous:3 obvious:3 curious:3 material:4 usual:3 usually:4 actual:3 actually:4 manual:3 annual:3 usually:4 variety:4 society:4 anxiety:4 giant:2 diet:2 riot:2 client:2 trial:2 dial:2 via:2 dna:3 usa:3 hour:1 our:1 hours:1 fire:1 tired:1 world:1 girl:1 prayer:1 lawyer:2 power:2 flower:2 tower:2 shower:2 mr:2 mrs:2 dr:2 ok:2 okay:2 museum:3 fluid:2 ruin:2 genuine:3 heroine:3 cooperate:4 coordinate:4 reality:4 reaction:3 react:2 theater:3 theatre:3 theory:3 create:2 creative:3 creation:3 creature:2 nuclear:3 linear:3 european:4 january:4 february:4 archaeology:5 aerial:3 dossier:3 premier:2 soldier:2 themselves:2 ourselves:2 yourselves:2 lives:1 wolves:1 aged:1 naked:2 wicked:2 sacred:2 hundred:2 rhythm:2 rhythms:2 algorithm:4 prism:2 sarcasm:3 isn't:2 doesn't:2 didn't:2 wasn't:2 hasn't:2 wouldn't:2 couldn't:2 shouldn't:2 hadn't:2 won't:1 don't:1 can't:1 aren't:1 weren't:1".split(" ").map((p) => { const [w, n] = p.split(":"); return [w, Number(n)]; }));

/** Syllables of one English word: groups of vowels, minus the silent ones. */
export function syllables(word) {
  const w = word.toLowerCase().replace(/\u2019/g, "'").normalize("NFD").replace(/\p{M}/gu, "").replace(/^[^a-z]+|[^a-z]+$/g, "");
  if (!w) return /\d/.test(word) ? 1 : 0;
  if (w.includes("-")) return w.split("-").reduce((n, p) => n + syllables(p), 0);
  if (KNOWN[w]) return KNOWN[w];
  const base = w.replace(/'(s|ll|d|ve|re|m)?$/, "");
  if (KNOWN[base]) return KNOWN[base];
  if (base.endsWith("s") && KNOWN[base.slice(0, -1)]) return KNOWN[base.slice(0, -1)];
  let s = base.replace(/^y/, "_").replace(/qu/g, "q").replace(/gue(s|d)?$/, "g$1");
  s = s.replace(/(?<=[aeiouy].*)e(?=(ly|less|ful|ment|ness|some)s?$)/, "");                       // lonely, careful, movement
  if (!/([td]|[^aeiouyl]l)ed$/.test(s)) s = s.replace(/([^aeiouy])ed$/, "$1d");                    // walked, but wanted and settled
  if (!/([scgzx]|sh|ch|[^aeiouyl]l)es$/.test(s)) s = s.replace(/([^aeiouy])es$/, "$1s");           // makes, but boxes and apples
  if (!/[^aeiouyl]le$/.test(s)) s = s.replace(/([^aeiouy_])e$/, "$1");                             // bone, but table
  let n = (s.match(/[aeiouy]+/g) ?? []).length;
  // two vowels side by side that are said apart: di-a-ry, vi-o-lin, ste-re-o, con-tin-u-ous, hap-pi-er
  n += (s.match(/(?<![tcsgl])ia(?!g)|lia(?!n|g)|(?<![tcsg]|fr)ien|(?<!g)ue[ln]|(?<![tscgxn])io(?!n)|niou|(?<![tscgxln])ion|iu|(?<!g|ch)eo(?!u)|^geo|(?<!g)ua[lt]|uou|yi|uing|[eo]ing$|iet|(?<=[aeiouy].*[^aeiouy])ie(?=(r|st)s?$)|[aeiou]y[aeou](?!d$)/g) ?? []).length;
  if (/(?:sm|thm)s?$/.test(s)) n += 1;
  return Math.max(1, n);
}

const LEVELS = [[90, "Very easy", "a child of 10"], [80, "Easy", "a child of 12"], [70, "Fairly easy", "a child of 13"], [60, "Plain English", "14 to 15 year olds"], [50, "Fairly hard", "16 to 18 year olds"], [30, "Hard", "students"], [-Infinity, "Very hard", "people with a degree"]];
const one = (n) => n.toFixed(1);

export const readability = {
  kind: "text",
  input: { label: "Your text, in English", demo: true, spell: true, sample: "The committee reached the conclusion that the implementation of the aforementioned regulations would necessitate considerable organisational restructuring across all participating departments, notwithstanding earlier assurances to the contrary. Staff were not amused. They went for lunch and talked about the weather instead." },
  run(text) {
    const s = sentences(text), w = words(text).filter((x) => /[a-z]/i.test(x));
    if (w.length < 3) problem("Write at least one whole sentence in English.");
    const n = w.length, k = Math.max(1, s.length), each = w.map(syllables), syl = each.reduce((a, b) => a + b, 0);
    const long = each.filter((x) => x >= 3).length, chars = w.reduce((a, x) => a + x.replace(/[^\p{L}\p{N}]/gu, "").length, 0);
    const flesch = 206.835 - 1.015 * (n / k) - 84.6 * (syl / n);
    const [, name, who] = LEVELS.find(([from]) => flesch >= from);
    // marks: long sentences and the words that weigh
    const marks = [];
    for (const x of s.slice(0, 600)) { const c = words(x.text).length; if (c > 20) marks.push([x.at, x.at + x.text.trimEnd().length, c > 30 ? "very" : "long", `${c} words`]); }
    const heavy = wordsAt(text.slice(0, 40_000)).filter((x) => syllables(x.word) >= 4).slice(0, 800).map((x) => [x.at, x.at + x.word.length, "heavy", `${syllables(x.word)} syllables`]);
    return {
      big: { value: one(flesch), label: "Flesch reading ease", note: `${name}, the level of ${who}` },
      picture: h(Scale, { at: flesch, levels: LEVELS }),
      node: h(Marked, { text: text.slice(0, 40_000), under: marks, marks: heavy, legend: [["long", "over 20 words"], ["very", "over 30 words"], ["heavy", "four syllables or more"]] }),
      stats: [["Words", many(n)], ["Words in a sentence", one(n / k)], ["Syllables in a word", (syl / n).toFixed(2)], ["Long words", `${Math.round((100 * long) / n)}%`]],
      rows: [
        ["Flesch-Kincaid", one(0.39 * (n / k) + 11.8 * (syl / n) - 15.59), "school years"], ["Gunning fog", one(0.4 * (n / k + (100 * long) / n)), "school years"],
        ["SMOG", one(1.043 * Math.sqrt(long * (30 / k)) + 3.1291), `school years${k < 30 ? ", meant for 30 sentences or more" : ""}`], ["Coleman-Liau", one(0.0588 * ((100 * chars) / n) - 0.296 * ((100 * k) / n) - 15.8), "school years"],
        ["Automated readability", one(4.71 * (chars / n) + 0.5 * (n / k) - 21.43), "school years"],
      ],
      note: "Syllables are counted by rule, so the numbers can be a little off. They say how long words and sentences are, not whether a text is good.",
    };
  },
};

export const syllableCounter = {
  kind: "text",
  input: { label: "Your lines, in English", sample: "An old silent pond\nA frog jumps into the pond\nSplash! Silence again", demo: true },
  run(text) {
    const all = lines(text).map((l) => words(l).map((w) => [w, syllables(w)]).filter(([, n]) => n));
    const sums = all.map((l) => l.reduce((n, [, k]) => n + k, 0)), full = sums.filter(Boolean), total = full.reduce((a, b) => a + b, 0);
    if (!total) problem("Write at least one English word.");
    const haiku = full.length === 3;
    const good = haiku && full.join() === "5,7,5";
    return {
      big: { value: many(total), label: "Syllables", copy: total, note: haiku ? (good ? "A haiku: 5, 7 and 5" : `Three lines with ${full.join(", ")}. A haiku has 5, 7 and 5.`) : full.length > 1 ? `in ${many(full.length)} lines` : null },
      picture: h(Syllables, { lines: all.slice(0, 300) }),
      stats: [["Words", many(all.reduce((n, l) => n + l.length, 0))], ["Most in a line", many(sums.reduce((a, b) => Math.max(a, b), 0))]],
      note: "Counted by rule. Names and some rare words can be one off, and people do not agree on words like fire.",
    };
  },
};
