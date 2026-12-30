// What a text is made of, character by character.
import { count, hexOf, show, utf8 } from "./common.js";
import { NAME_OF, isHidden } from "./names.js";

const BLOCKS = `0-7f Basic Latin|80-ff Latin-1 Supplement|100-17f Latin Extended-A|180-24f Latin Extended-B|250-2af IPA Extensions|2b0-2ff Spacing Modifier Letters|300-36f Combining Diacritical Marks|370-3ff Greek and Coptic|400-4ff Cyrillic|500-52f Cyrillic Supplement|530-58f Armenian|590-5ff Hebrew|600-6ff Arabic|700-74f Syriac|750-77f Arabic Supplement|780-7bf Thaana|900-97f Devanagari|980-9ff Bengali|a00-a7f Gurmukhi|a80-aff Gujarati|b00-b7f Oriya|b80-bff Tamil|c00-c7f Telugu|c80-cff Kannada|d00-d7f Malayalam|d80-dff Sinhala|e00-e7f Thai|e80-eff Lao|f00-fff Tibetan|1000-109f Myanmar|10a0-10ff Georgian|1100-11ff Hangul Jamo|1200-137f Ethiopic|13a0-13ff Cherokee|1780-17ff Khmer|1800-18af Mongolian|1e00-1eff Latin Extended Additional|1f00-1fff Greek Extended|2000-206f General Punctuation|2070-209f Superscripts and Subscripts|20a0-20cf Currency Symbols|20d0-20ff Combining Diacritical Marks for Symbols|2100-214f Letterlike Symbols|2150-218f Number Forms|2190-21ff Arrows|2200-22ff Mathematical Operators|2300-23ff Miscellaneous Technical|2400-243f Control Pictures|2460-24ff Enclosed Alphanumerics|2500-257f Box Drawing|2580-259f Block Elements|25a0-25ff Geometric Shapes|2600-26ff Miscellaneous Symbols|2700-27bf Dingbats|27f0-27ff Supplemental Arrows-A|2800-28ff Braille Patterns|2b00-2bff Miscellaneous Symbols and Arrows|3000-303f CJK Symbols and Punctuation|3040-309f Hiragana|30a0-30ff Katakana|3100-312f Bopomofo|3130-318f Hangul Compatibility Jamo|3400-4dbf CJK Unified Ideographs Extension A|4e00-9fff CJK Unified Ideographs|ac00-d7af Hangul Syllables|e000-f8ff Private Use Area|f900-faff CJK Compatibility Ideographs|fb00-fb4f Alphabetic Presentation Forms|fb50-fdff Arabic Presentation Forms-A|fe00-fe0f Variation Selectors|fe70-feff Arabic Presentation Forms-B|ff00-ffef Halfwidth and Fullwidth Forms|fff0-ffff Specials|1d400-1d7ff Mathematical Alphanumeric Symbols|1f000-1f02f Mahjong Tiles|1f0a0-1f0ff Playing Cards|1f100-1f1ff Enclosed Alphanumeric Supplement|1f300-1f5ff Miscellaneous Symbols and Pictographs|1f600-1f64f Emoticons|1f680-1f6ff Transport and Map Symbols|1f900-1f9ff Supplemental Symbols and Pictographs|1fa70-1faff Symbols and Pictographs Extended-A|20000-2a6df CJK Unified Ideographs Extension B|e0000-e007f Tags`
  .split("|").map((b) => { const [, a, z, name] = /^([\da-f]+)-([\da-f]+) (.+)$/.exec(b); return [parseInt(a, 16), parseInt(z, 16), name]; });
const blockOf = (n) => BLOCKS.find(([a, z]) => n >= a && n <= z)?.[2] ?? "";
const KINDS = [[/\p{Lu}/u, "capital letter"], [/\p{Ll}/u, "small letter"], [/\p{L}/u, "letter"], [/\p{M}/u, "mark on another letter"], [/\p{Nd}/u, "digit"], [/\p{N}/u, "number"], [/\p{P}/u, "punctuation"], [/\p{Sc}/u, "currency sign"], [/\p{Sm}/u, "maths sign"], [/\p{S}/u, "sign"], [/\p{Z}/u, "space"], [/\p{Cc}/u, "control character"], [/\p{Cf}/u, "invisible"], [/\p{Co}/u, "private use"], [/\p{Cs}/u, "half of a pair"]];
const kindOf = (c) => KINDS.find(([re]) => re.test(c))?.[1] ?? "not assigned";
const CONTROL = "NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US".split(" ");
export const pointOf = (c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
const nameOf = (c) => { const n = c.codePointAt(0); return NAME_OF.get(c) ?? (n < 32 ? { 9: "tab", 10: "line feed", 13: "carriage return" }[n] ?? `control character ${CONTROL[n]}` : n === 127 ? "delete" : `${kindOf(c)}${blockOf(n) ? `, ${blockOf(n)}` : ""}`); };
const MOST = 400;

export const characterInspector = {
  kind: "text", input: { demo: true, label: "Your text", sample: "Zoë’s café 👩‍🚀 costs\u00a05 €" },
  run(text) {
    const all = [...text];
    let seen = 0;
    for (const _ of new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)) seen += 1; // eslint-disable-line no-unused-vars
    const hidden = all.filter((c) => isHidden.has(c) || (/\p{Cc}/u.test(c) && !/[\n\r\t]/.test(c)));
    const list = all.slice(0, MOST);
    return {
      stats: [["Seen as", count(seen)], ["Code points", count(all.length)], ["UTF-16 units", count(text.length)], ["UTF-8 bytes", count(utf8(text).length)], ["Invisible", count(hidden.length)]],
      node: show("Letters", { list: list.map((c) => { const n = c.codePointAt(0); return { c, point: pointOf(c), name: nameOf(c), hidden: isHidden.has(c) || (/\p{Cc}/u.test(c) && !/[\n\r\t]/.test(c)), blank: { " ": "space", "\n": "line end", "\t": "tab", "\r": "return" }[c], mark: /\p{M}/u.test(c), bytes: hexOf(utf8(c), " "), html: `&#${n};` }; }) }),
      note: all.length > MOST ? `The first ${count(MOST)} of ${count(all.length)} characters are listed.` : hidden.length ? `There ${hidden.length === 1 ? "is 1 character" : `are ${count(hidden.length)} characters`} in it that nobody sees.` : undefined,
      // for the tests: the pictures are not part of an answer
      code: list.map((c) => `${pointOf(c)} ${nameOf(c)}`),
    };
  },
};
