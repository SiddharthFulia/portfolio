// Old and playful codes: Morse, Braille, spelling alphabets, shifted letters.
import { problem } from "../../problem.js";
import { letters, lines, many } from "./units.js";
import { Dots, Marked, Morse, Shifts, Spelled, Tiles, Wheel, h } from "./view.js";

const table = (s) => s.trim().split(/\s+/).map((p) => [p[0], p.slice(1)]);
const flip = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
const auto = (to, back) => ({ id: "way", label: "Direction", type: "choice", options: [["auto", "Find out"], ["to", to], ["from", back]] });

// ── Morse, as in ITU-R M.1677-1, with the usual extra letters ──
const MORSE = Object.fromEntries([...table("a.- b-... c-.-. d-.. e. f..-. g--. h.... i.. j.--- k-.- l.-.. m-- n-. o--- p.--. q--.- r.-. s... t- u..- v...- w.-- x-..- y-.-- z--.. 1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. 0-----  ,--..-- :---... ?..--.. '.----. /-..-. (-.--. )-.--.- \"..-..- =-...- +.-.-. @.--.-. !-.-.-- &.-... ;-.-.-. é..-.. ä.-.- ö---. ü..-- à.--.- ñ--.--".replace("\"..-..-", "\".-..-.")), [".", ".-.-.-"], ["-", "-....-"], ["_", "..--.-"], ["$", "...-..-"], ["ç", "-.-.."], ["è", ".-..-"]]);
const FROM_MORSE = { ...flip(MORSE), "..-..": "é" };
export const morseCode = {
  kind: "text",
  input: { label: "Your text, or Morse", sample: "SOS, send help", demo: true },
  fields: [auto("Into Morse", "Out of Morse"), { id: "signs", label: "Written with", type: "choice", options: [[".-", ". and -"], ["\u2022\u2013", "\u2022 and \u2013"], ["words", "dit and dah"]] }],
  output: { file: "morse.txt", mono: true },
  run(text, { way, signs }) {
    const t = text.replace(/[\u2022\u00b7\u2219\u22c5]/g, ".").replace(/[\u2013\u2014\u2212_]/g, (c) => (c === "_" && way === "to" ? c : "-"));
    const morse = way === "from" || (way === "auto" && /^[\s./|-]*$/.test(t) && /[.-]/.test(t));
    const lost = new Set();
    if (morse) {
      const out = lines(t).map((l) => l.trim().split(/\s*[/|]\s*|\s{2,}/).map((w) => w.split(/\s+/).filter(Boolean).map((c) => { const x = Object.hasOwn(FROM_MORSE, c) ? FROM_MORSE[c] : undefined; if (!x) lost.add(c.slice(0, 12)); return x ?? "\u25a1"; }).join("")).join(" ")).join("\n");
      return { text: out.toUpperCase(), label: "In letters", note: lost.size ? `Not a Morse letter: ${[...lost].slice(0, 6).join(", ")}. Put one space between letters and / between words.` : null };
    }
    const line = lines(text.toLowerCase().normalize("NFC")).map((l) => l.trim().split(/\s+/).filter(Boolean).map((w) => letters(w).map((c) => { const m = Object.hasOwn(MORSE, c) ? MORSE[c] : MORSE[c.normalize("NFD")[0]]; if (!m) lost.add(c); return [c, m]; }).filter(([, m]) => m)).filter((w) => w.length));
    const code = line.map((l) => l.map((w) => w.map(([, m]) => m).join(" ")).join(" / ")).join("\n");
    const written = signs === ".-" ? code : signs === "words" ? code.replace(/\S+/g, (c) => (c === "/" ? "/" : [...c].map((x) => (x === "." ? "di" : "dah")).join("-").replace(/di$/, "dit"))) : code.replace(/\./g, "\u2022").replace(/-/g, "\u2013");
    return { text: written, label: "In Morse", picture: code ? h(Morse, { words: line.flat().slice(0, 400) }) : null, note: lost.size ? `Morse has no sign for ${[...lost].slice(0, 12).join(" ")}, so it was left out.` : null };
  },
};

// ── Braille: every letter written out (UEB grade 1) ────────────
const CELL = (dots) => String.fromCharCode(0x2800 + [...dots].reduce((n, d) => n | (1 << (Number(d) - 1)), 0));
const cells = (s) => s.split(",").map(CELL).join("");
const BRAILLE = Object.fromEntries(table("a1 b12 c14 d145 e15 f124 g1245 h125 i24 j245 k13 l123 m134 n1345 o135 p1234 q12345 r1235 s234 t2345 u136 v1236 w2456 x1346 y13456 z1356").map(([c, d]) => [c, CELL(d)]));
const SIGN = Object.fromEntries([[",", "2"], [";", "23"], [":", "25"], [".", "256"], ["!", "235"], ["?", "236"], ["'", "3"], ["-", "36"], ["\u201c", "236"], ["\u201d", "356"], ["(", "5,126"], [")", "5,345"], ["/", "456,34"], ["&", "4,12346"], ["@", "4,1"], ["%", "46,356"], ["+", "5,235"], ["=", "5,2356"], ["*", "5,35"], ["$", "4,234"], ["\u20ac", "4,15"], ["\u00a3", "4,123"], ["\u2013", "6,36"], ["#", "456,1456"], ["[", "46,126"], ["]", "46,345"], ["\u2026", "256,256,256"]].map(([c, d]) => [c, cells(d)]));
const NUM = CELL("3456"), CAP = CELL("6"), LETTER = CELL("56");
export const brailleTranslator = {
  kind: "text",
  input: { label: "Your text, or Braille", sample: "Hello, room 42", demo: true },
  fields: [auto("Into Braille", "Out of Braille")],
  output: { file: "braille.txt" },
  run(text, { way }) {
    if (way === "from" || (way === "auto" && /[\u2801-\u28ff]/.test(text))) {
      const back = flip(BRAILLE), signs = Object.entries(SIGN).filter(([c]) => !["\u201c", "\u201d"].includes(c)).sort((a, b) => b[1].length - a[1].length);
      let out = "", number = false, caps = 0;
      const t = text.replace(/\u2800/g, " ");
      for (let i = 0; i < t.length;) {
        const c = t[i];
        if (c === NUM) { number = true; i += 1; continue; }
        if (number && back[c] && back[c] <= "j") { out += "1234567890"["abcdefghij".indexOf(back[c])]; i += 1; continue; }
        if (number && (c === SIGN["."] || c === SIGN[","]) && back[t[i + 1]] <= "j") { out += c === SIGN["."] ? "." : ","; i += 1; continue; }
        number = false;
        if (c === LETTER) { i += 1; continue; }
        if (c === CAP && !t.startsWith(SIGN["\u2013"], i)) { if (t.startsWith(CAP + CAP, i)) { caps = 2; i += 2; } else { caps = 1; i += 1; } continue; }
        if (back[c]) { out += caps ? back[c].toUpperCase() : back[c]; if (caps === 1) caps = 0; i += 1; continue; }
        caps = 0;
        // the same cell opens a quote and asks a question
        if (c === SIGN["?"] && (!out || /[\s(]$/.test(out))) { out += "\u201c"; i += 1; continue; }
        if (c === SIGN["\u201d"]) { out += "\u201d"; i += 1; continue; }
        const s = signs.find(([, v]) => t.startsWith(v, i));
        if (s) { out += s[0]; i += s[1].length; continue; }
        out += /[\u2800-\u28ff]/.test(c) ? "\u25a1" : c; i += 1;
      }
      return { text: out, label: "In letters", note: out.includes("\u25a1") ? "Some cells are contractions of grade 2, which this page does not read." : null };
    }
    const lost = new Set(), shown = [];
    let out = "";
    const put = (c, s) => { out += s; if (shown.length < 240) shown.push([c, s]); };
    const t = text.replace(/"(?=\S)(?<=(?:^|[\s(])")/g, "\u201c").replace(/"/g, "\u201d").replace(/\u2019|\u2018/g, "'").replace(/\u2014/g, "\u2013");
    for (const w of t.split(/(\s+)/)) {
      if (!w.trim()) { out += w; if (w && shown.length < 240) shown.push([" ", ""]); continue; }
      const loud = /^[^\p{Ll}]*\p{Lu}[^\p{Ll}]*\p{Lu}[^\p{Ll}]*$/u.test(w);
      let number = false;
      if (loud) put("", CAP + CAP);
      for (const raw of letters(w)) {
        const base = raw.normalize("NFD")[0], c = BRAILLE[base.toLowerCase()] ? base : raw, l = c.toLowerCase();
        if (/[0-9]/.test(c)) { if (!number) { put("", NUM); number = true; } put(c, BRAILLE["jabcdefghi"[Number(c)]]); continue; }
        if (number && (c === "." || c === ",")) { put(c, SIGN[c]); continue; }
        if (BRAILLE[l]) { if (number && l <= "j" && c === l) put("", LETTER); number = false; if (c !== l && !loud) put("", CAP); put(c, BRAILLE[l]); continue; }
        number = false;
        if (SIGN[c]) put(c, SIGN[c]); else lost.add(c);
      }
    }
    return { text: out, label: "In Braille", picture: h(Dots, { cells: shown, more: out.length > 240 }), note: `${lost.size ? `There is no sign here for ${[...lost].slice(0, 12).join(" ")}, so it was left out. ` : ""}Every letter is written out. Printed books in English mostly use contractions as well.` };
  },
};

// ── Spelling out loud ──────────────────────────────────────────
const NATO = Object.fromEntries("Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu".split(" ").map((w) => [w[0].toLowerCase(), w]));
const DIN = Object.fromEntries([..."Aachen Berlin Chemnitz D\u00fcsseldorf Essen Frankfurt Goslar Hamburg Ingelheim Jena K\u00f6ln Leipzig M\u00fcnchen N\u00fcrnberg Offenbach Potsdam Quickborn Rostock Salzwedel T\u00fcbingen Unna V\u00f6lklingen Wuppertal Xanten Ypsilon Zwickau".split(" ").map((w) => [w[0].toLowerCase(), w]), ["\u00e4", "Umlaut Aachen"], ["\u00f6", "Umlaut Offenbach"], ["\u00fc", "Umlaut Unna"], ["\u00df", "Eszett"]]);
const FIGURES = { nato: "Zero One Two Three Four Five Six Seven Eight Nine".split(" "), din: "null eins zwei drei vier f\u00fcnf sechs sieben acht neun".split(" ") };
const SAID = { nato: { ".": "Stop", "-": "Dash", "/": "Slash", "@": "At", _: "Underscore", "+": "Plus", "#": "Hash", "&": "And" }, din: { ".": "Punkt", "-": "Bindestrich", "/": "Schr\u00e4gstrich", "@": "At", _: "Unterstrich", "+": "Plus", "#": "Raute", "&": "Und" } };
export const spellingAlphabet = {
  kind: "text",
  input: { label: "What you want to spell, or the words you heard", sample: "KX7 Lisbon", demo: true },
  fields: [{ id: "set", label: "Alphabet", type: "choice", options: [["nato", "NATO and aviation"], ["din", "German, by cities"]] }],
  output: { label: "Say", file: "spelled.txt" },
  run(text, { set }) {
    const words = set === "nato" ? NATO : DIN, back = new Map([...Object.entries(words), ...FIGURES[set].map((w, i) => [String(i), w])].map(([c, w]) => [w.toLowerCase(), c]));
    back.set("alpha", "a"); back.set("juliet", "j"); back.set("xray", "x"); back.set("niner", "9"); back.set("whisky", "w");
    const heard = text.trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
    if (heard.length > 1 && heard.every((w) => back.has(w))) return { text: heard.map((w) => back.get(w)).join("").toUpperCase(), label: "That is" };
    const lost = new Set(), tiles = [];
    for (const c of letters(text.trim().slice(0, 2000).normalize("NFC").toLowerCase())) {
      if (/\s/.test(c)) { if (tiles.length && tiles.at(-1)) tiles.push(null); continue; }
      const base = c.normalize("NFD")[0], w = words[c] ?? words[base] ?? (/[0-9]/.test(c) ? FIGURES[set][c] : SAID[set][c]);
      if (w) tiles.push([c === "\u00df" ? c : c.toUpperCase(), w]); else lost.add(c);
    }
    return { text: tiles.map((t) => (t ? t[1] : "|")).join(" ").replace(/ \| /g, ", "), picture: tiles.length ? h(Spelled, { tiles, lang: set === "nato" ? "en-GB" : "de-DE" }) : null, note: lost.size ? `No word for ${[...lost].slice(0, 12).join(" ")}.` : text.length > 2000 ? "The first 2,000 characters." : null };
  },
};

// ── Shifted letters ────────────────────────────────────────────
const shift = (text, n, digits) => text.replace(/[a-z]/gi, (c) => { const b = c <= "Z" ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + n + 260) % 26) + b); }).replace(/[0-9]/g, (c) => (digits ? String((Number(c) + n + 260) % 10) : c));
const USUAL = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2, 6.1, 7, 0.15, 0.77, 4, 2.4, 6.7, 7.5, 1.9, 0.1, 6, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2, 0.07];
/** How far the letters are from English; the smallest wins. */
const strange = (t) => { const n = Array(26).fill(0); let all = 0; for (const c of t.toLowerCase()) { const k = c.charCodeAt(0) - 97; if (k >= 0 && k < 26) { n[k] += 1; all += 1; } } return all ? n.reduce((s, x, i) => s + (x - (USUAL[i] * all) / 100) ** 2 / ((USUAL[i] * all) / 100), 0) : Infinity; };
export const caesarCipher = {
  kind: "text",
  input: { label: "Your text", sample: "Meet me at the bridge at noon.", demo: true },
  fields: [
    { id: "way", label: "What to do", type: "choice", options: [["to", "Hide it"], ["from", "Read it"], ["find", "Find the shift"]] },
    { id: "by", label: "Shift", type: "slider", min: 1, max: 25, default: 3, show: (v) => `A becomes ${String.fromCharCode(65 + Number(v))}`, when: (v) => v.way !== "find" },
    { id: "digits", label: "Shift digits too", type: "switch", when: (v) => v.way !== "find" },
  ],
  output: { file: "shifted.txt" },
  run(text, { way, by, digits }) {
    if (!/[a-z]/i.test(text)) return { text, note: "Only the letters A to Z are shifted, and there are none here." };
    if (way === "find") {
      const part = text.slice(0, 4000), all = Array.from({ length: 26 }, (_, i) => [i, shift(part, -i, false)]).map(([i, t]) => [i, t, strange(t)]).sort((a, b) => a[2] - b[2]);
      return { text: shift(text, -all[0][0], false), label: all[0][0] ? `Most likely, shifted by ${all[0][0]}` : "Most likely not shifted at all", node: h(Shifts, { list: [...all].sort((a, b) => a[0] - b[0]).map(([i, t]) => [i, t.slice(0, 80)]), best: all[0][0] }), note: "Found by how often each letter comes in English. Short texts can fool it, so all 26 are below." };
    }
    const n = way === "to" ? by : -by;
    return { text: shift(text, n, digits), label: way === "to" ? "Hidden" : "In the clear", node: h(Wheel, { by, way }), note: "A game, not a protection: there are only 25 shifts to try." };
  },
};

const START = /^((?:[^aeiouy\W\d_]*qu)|(?:y(?=[aeiou]))|(?:[^aeiouy\W\d_]+(?=y))|(?:[^aeiou\W\d_y]+))(.*)$/i;
export const pigLatin = {
  kind: "text",
  input: { label: "Your English text", sample: "Quick, my friend, the apples are in the yellow school bus!", demo: true },
  fields: [{ id: "end", label: "Words that start with a vowel end in", type: "choice", options: [["way", "way"], ["yay", "yay"], ["ay", "ay"]] }],
  output: { label: "Igpay Atinlay", file: "pig-latin.txt" },
  run(text, { end }) {
    const marks = [];
    let more = 0;
    const out = text.replace(/[a-z]+(?:['\u2019][a-z]+)*/gi, (w, at) => {
      const m = START.exec(w), loud = w.length > 1 && w === w.toUpperCase(), big = /^[A-Z]/.test(w);
      let out = m ? (m[2] ? `${m[2]}${m[1]}ay` : `${w}ay`) : w + end;
      const from = at + more, moved = m?.[2] ? m[1].length : 0, added = m ? 2 : end.length;
      if (from < 30_000 && marks.length < 2000) { if (moved) marks.push([from + out.length - added - moved, from + out.length - added, "moved"]); marks.push([from + out.length - added, from + out.length, "added"]); }
      more += out.length - w.length;
      out = out.toLowerCase();
      return loud ? out.toUpperCase() : big ? out[0].toUpperCase() + out.slice(1) : out;
    });
    return { picture: marks.length ? h(Marked, { text: out.slice(0, 30_000), marks, title: "How it is built", legend: [["moved", "moved from the front"], ["added", "added"]] }) : null, text: out };
  },
};

export const letterNumbers = {
  kind: "text",
  input: { label: "Letters, or numbers with a hyphen or space between", sample: "Hello world", demo: true },
  fields: [
    auto("Letters into numbers", "Numbers into letters"),
    { id: "from", label: "A is", type: "choice", options: [["1", "1"], ["0", "0"], ["26", "26, and Z is 1"]] },
    { id: "gap", label: "Between numbers", type: "choice", options: [["-", "Hyphen"], [" ", "Space"], [", ", "Comma"]] },
  ],
  output: { file: "numbers.txt" },
  run(text, { way, from, gap }) {
    const value = (k) => (from === "26" ? 26 - k : k + Number(from));
    if (way === "from" || (way === "auto" && !/[a-z]/i.test(text) && /\d/.test(text))) {
      const bad = new Set(), tiles = [];
      const out = text.trim().split(/\s*\/\s*|\n|\s{2,}/).map((w) => { if (tiles.length) tiles.push(null); return w.split(/[^\d]+/).filter(Boolean).map((d) => { const k = from === "26" ? 26 - Number(d) : Number(d) - Number(from); if (k < 0 || k > 25) { bad.add(d.slice(0, 8)); return "\u25a1"; } const c = String.fromCharCode(65 + k); tiles.push([d, c]); return c; }).join(""); }).join(" ");
      return { picture: h(Tiles, { list: tiles.slice(0, 240), more: tiles.length > 240 }), text: out, label: "In letters", note: bad.size ? `No letter has the number ${[...bad].slice(0, 5).join(", ")}.` : "Put / between words." };
    }
    let sum = 0, n = 0;
    const tiles = [];
    const out = lines(text.normalize("NFD").replace(/\p{M}/gu, "")).map((l) => l.trim().split(/\s+/).map((w) => { if (tiles.at(-1)) tiles.push(null); return [...w.toLowerCase()].filter((c) => c >= "a" && c <= "z").map((c) => { const v = value(c.charCodeAt(0) - 97); sum += v; n += 1; tiles.push([c.toUpperCase(), v]); return v; }).join(gap); }).filter(Boolean).join(" / ")).join("\n");
    if (!n) problem("There are no letters from A to Z here.");
    return { picture: h(Tiles, { list: tiles.slice(0, 240), more: tiles.length > 240 }), text: out, label: "In numbers", stats: [["Letters", many(n)], ["Sum", many(sum)]] };
  },
};
