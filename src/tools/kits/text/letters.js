// Letters that look different: Unicode has whole alphabets for mathematics, and
// people write names with them.
import { letters, lines, many } from "./units.js";
import { Banner, Glitch, Styles, h } from "./view.js";

const A = 65, a = 97, ZERO = 48;
const alphabet = (up, low, digits, odd = {}) => (c) => {
  if (odd[c]) return odd[c];
  const n = c.codePointAt(0);
  if (n >= A && n < A + 26 && up) return String.fromCodePoint(up + n - A);
  if (n >= a && n < a + 26 && low) return String.fromCodePoint(low + n - a);
  if (n >= ZERO && n < ZERO + 10 && digits) return String.fromCodePoint(digits + n - ZERO);
  return c;
};
const rings = Object.fromEntries([..."123456789"].map((c, i) => [c, String.fromCodePoint(0x2460 + i)]).concat([["0", "\u24ea"]]));
const STYLES = [
  ["Bold", alphabet(0x1d400, 0x1d41a, 0x1d7ce)], ["Italic", alphabet(0x1d434, 0x1d44e, 0, { h: "\u210e" })], ["Bold italic", alphabet(0x1d468, 0x1d482)],
  ["Script", alphabet(0x1d49c, 0x1d4b6, 0, { B: "\u212c", E: "\u2130", F: "\u2131", H: "\u210b", I: "\u2110", L: "\u2112", M: "\u2133", R: "\u211b", e: "\u212f", g: "\u210a", o: "\u2134" })],
  ["Bold script", alphabet(0x1d4d0, 0x1d4ea)], ["Old German", alphabet(0x1d504, 0x1d51e, 0, { C: "\u212d", H: "\u210c", I: "\u2111", R: "\u211c", Z: "\u2128" })], ["Bold old German", alphabet(0x1d56c, 0x1d586)],
  ["Double lines", alphabet(0x1d538, 0x1d552, 0x1d7d8, { C: "\u2102", H: "\u210d", N: "\u2115", P: "\u2119", Q: "\u211a", R: "\u211d", Z: "\u2124" })],
  ["Clean", alphabet(0x1d5a0, 0x1d5ba, 0x1d7e2)], ["Clean bold", alphabet(0x1d5d4, 0x1d5ee, 0x1d7ec)], ["Clean italic", alphabet(0x1d608, 0x1d622)], ["Clean bold italic", alphabet(0x1d63c, 0x1d656)],
  ["Typewriter", alphabet(0x1d670, 0x1d68a, 0x1d7f6)], ["Wide", (c) => (c === " " ? "\u3000" : /^[!-~]$/.test(c) ? String.fromCodePoint(c.charCodeAt(0) + 0xfee0) : c)],
  ["In circles", alphabet(0x24b6, 0x24d0, 0, rings)], ["In dark circles", (c) => alphabet(0x1f150)(c.toUpperCase())], ["In boxes", (c) => alphabet(0x1f130)(c.toUpperCase())], ["In dark boxes", (c) => alphabet(0x1f170)(c.toUpperCase())],
];
const over = (mark) => (c) => (/\s/.test(c) ? c : c + mark);
const LINES = [["Crossed out", over("\u0336")], ["Underlined", over("\u0332")], ["Double underlined", over("\u0333")], ["Slashed", over("\u0338")]];
// é is taken apart, so that the accent stays on the new letter
const restyle = (text, f) => Array.from(text.normalize("NFD"), f).join("").normalize("NFC");
const HEARD = "Screen readers read these letters out one by one or skip them, and search does not find them. Use them for a word, not for a text.";

export const fancyLetters = {
  kind: "text",
  input: { label: "Your words", sample: "Hello from Lisbon 2027", demo: true },
  run(text) {
    const t = text.slice(0, 2000), plain = t.normalize("NFKC"), items = [];
    if (plain !== t && /[\u{1d400}-\u{1d7ff}\u{1f110}-\u{1f189}\u24b6-\u24e9\uff01-\uff5e]/u.test(t)) items.push(["Plain again", Array.from(plain, (c) => { const n = c.codePointAt(0); return n >= 0x1f150 && n < 0x1f16a ? String.fromCharCode(n - 0x1f150 + A) : n >= 0x1f170 && n < 0x1f18a ? String.fromCharCode(n - 0x1f170 + A) : c; }).join("")]);
    for (const [name, f] of STYLES) items.push([name, restyle(plain, f)]);
    for (const [name, f] of LINES) items.push([name, letters(t).map(f).join("")]);
    return { styles: items, node: h(Styles, { items }), note: text.length > 2000 ? `The first 2,000 characters are shown. ${HEARD}` : HEARD };
  },
};

const FLIP = Object.fromEntries("a\u0250 b\u0071 c\u0254 d\u0070 e\u01dd f\u025f g\u0183 h\u0265 i\u1d09 j\u027e k\u029e l\u006c m\u026f n\u0075 o\u006f p\u0064 q\u0062 r\u0279 s\u0073 t\u0287 u\u006e v\u028c w\u028d x\u0078 y\u028e z\u007a A\u2200 B\u{10412} C\u0186 D\u15e1 E\u018e F\u2132 G\u2141 H\u0048 I\u0049 J\u017f K\u22ca L\u02e5 M\u0057 N\u004e O\u004f P\u0500 Q\u038c R\u1d1a S\u0053 T\u22a5 U\u2229 V\u039b W\u004d X\u0058 Y\u2144 Z\u005a 1\u21c2 2\u1105 3\u0190 4\u3123 5\u078e 6\u0039 7\u3125 8\u0038 9\u0036 0\u0030 .\u02d9 ,\u0027 '\u002c \"\u201e !\u00a1 ?\u00bf (\u0029 )\u0028 [\u005d ]\u005b {\u007d }\u007b <\u003e >\u003c &\u214b _\u203e ;\u061b".split(" ").map((p) => [p[0], p.slice(1)]));
const MIRROR = Object.fromEntries("a\u0252 b\u0064 c\u0254 d\u0062 e\u0258 f\u0287 g\u01eb h\u029c j\u10b1 k\u029e p\u0071 q\u0070 r\u027f s\u01a8 t\u019a y\u028f z\u01b9 B\u1660 C\u0186 D\u15e1 E\u018e F\u15b7 J\u10b1 K\u22ca L\u2143 N\u0418 P\ua7fc R\u042f S\u01a7 Z\u01b9 1\u0196 2\u03c2 3\u0190 7\u0393 ?\u2e2e (\u0029 )\u0028 [\u005d ]\u005b {\u007d }\u007b <\u003e >\u003c /\u005c \\\u002f".split(" ").map((p) => [p[0], p.slice(1)]));
const turn = (text, map) => text.replace(/\r\n?/g, "\n").split("\n").map((l) => letters(l.normalize("NFC")).reverse().map((c) => map[c] ?? map[c.normalize("NFD")[0]] ?? c).join(""));
export const upsideDown = {
  kind: "text",
  input: { label: "Your words", sample: "Hello, can you read this?", demo: true },
  run(text) {
    const t = text.slice(0, 5000);
    const items = [["Upside down", turn(t, FLIP).reverse().join("\n")], ["In the mirror", turn(t, MIRROR).join("\n")], ["Backwards", turn(t, {}).join("\n")]];
    return { styles: items, node: h(Styles, { items }), note: "Made from letters of other alphabets that happen to look right. A few have no counterpart and stay as they are." };
  },
};

const pairs = (from, to) => { const t = [...to]; return Object.fromEntries([...from].map((c, i) => [c, t[i]])); };
const SMALLCAPS = pairs("abcdefghijklmnopqrstuvwxyz", "ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ");
const SUPER = pairs("0123456789+-=()abcdefghijklmnoprstuvwxyzABDEGHIJKLMNOPRTUVW", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂ");
const SUB = pairs("0123456789+-=()aehijklmnoprstuvx", "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ");
const small = (t, map, low) => Array.from(t, (c) => map[c] ?? (low ? map[c.toLowerCase()] : undefined) ?? c).join("");
/** H2O, x^2, a_1 and x^(n+1) the way they are printed. */
export const formula = (t) => t.replace(/\^(?:\(([^()]*)\)|\{([^{}]*)\}|([-+]?[0-9a-z]+(?:[-+](?![0-9a-z]))?|[-+]))/gi, (_, p, q, r) => small(p ?? q ?? r, SUPER))
  .replace(/_(?:\(([^()]*)\)|\{([^{}]*)\}|([0-9a-z]+))/gi, (_, p, q, r) => small(p ?? q ?? r, SUB)).replace(/(?<=[A-Z)\]][a-z]?)\d+/g, (d) => small(d, SUB)).replace(/(?<=[₀-₉A-Za-z)])([+-])(?=$|[\s.,;)])/g, (s) => SUPER[s]);
export const smallLetters = {
  kind: "text",
  input: { label: "Your words", sample: "H2O at 10^3 m, Mc_2 Donald", demo: true },
  run(text) {
    const t = text.slice(0, 5000), missing = (map) => [...new Set(t.replace(/\s/g, ""))].filter((c) => !map[c] && !map[c.toLowerCase()]).length > 0;
    const items = [["Small capitals", small(t.toLowerCase(), SMALLCAPS)], ["Raised", small(t, SUPER, true)], ["Lowered", small(t, SUB, true)], ["As a formula", formula(t)]];
    return { styles: items, node: h(Styles, { items }), note: missing(SUB) ? "Unicode has no raised or lowered form of every letter, so some stay as they are. In the formula, ^ raises and _ lowers." : "In the formula, ^ raises and _ lowers." };
  },
};

const UP = [0x300, 0x301, 0x302, 0x303, 0x306, 0x307, 0x308, 0x30a, 0x30b, 0x30c, 0x30d, 0x30f, 0x310, 0x311, 0x312, 0x33d, 0x33e, 0x342, 0x346, 0x34a, 0x34b, 0x351, 0x357, 0x35b, 0x363, 0x364, 0x365, 0x366];
const DOWN = [0x316, 0x317, 0x318, 0x319, 0x31c, 0x31d, 0x31e, 0x31f, 0x320, 0x323, 0x324, 0x325, 0x326, 0x329, 0x32a, 0x32b, 0x32c, 0x32d, 0x32e, 0x32f, 0x330, 0x331, 0x339, 0x33a, 0x33b, 0x33c, 0x347, 0x348, 0x349, 0x353, 0x356];
const MID = [0x334, 0x335, 0x336, 0x337, 0x338];
const MOST = 3000;
export const glitchText = {
  kind: "text",
  input: { label: "Your words", sample: "Something is in the wires", demo: true },
  fields: [
    { id: "how", label: "Strength", type: "slider", min: 1, max: 12, default: 4 },
    { id: "where", label: "Where", type: "choice", options: [["all", "Everywhere"], ["up", "Above"], ["down", "Below"]] },
    { id: "off", label: "Take it off instead", type: "switch", hint: "Cleans a glitched text that somebody sent you. Real accents go with it." },
  ],
  output: { label: "Result", file: "glitch.txt" },
  run(text, { how, where, off }) {
    if (off) return { text: text.normalize("NFD").replace(/(\p{Script=Latin}|[^\p{L}\p{M}])\p{M}{2,}/gu, "$1").replace(/[\u0334-\u0338\u0363-\u036f]/g, "").normalize("NFC") };
    const some = (set, n) => { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(set[Math.floor(Math.random() * set.length)]); return s; };
    const t = letters(text.slice(0, MOST)).map((c) => (/\s/.test(c) ? c : c + (where !== "down" ? some(UP, 1 + Math.floor(Math.random() * how)) : "") + (where === "all" && Math.random() < how / 14 ? some(MID, 1) : "") + (where !== "up" ? some(DOWN, 1 + Math.floor(Math.random() * how)) : ""))).join("");
    return { text: t, picture: h(Glitch, { text: t.slice(0, 1200) }), stats: [["Letters", many(letters(text.slice(0, MOST)).length)], ["Marks on them", many([...t].length - [...text.slice(0, MOST)].length)]], note: text.length > MOST ? "Only the first 3,000 characters were changed, more would slow down every page that shows them." : "Some sites cut these marks off, and screen readers stumble over them." };
  },
};

// ── Big letters from blocks, five rows high, drawn for this page ──
const FONT = Object.fromEntries(`A .##.|#..#|####|#..#|#..#
B ###.|#..#|###.|#..#|###.
C .###|#...|#...|#...|.###
D ###.|#..#|#..#|#..#|###.
E ####|#...|###.|#...|####
F ####|#...|###.|#...|#...
G .###|#...|#.##|#..#|.###
H #..#|#..#|####|#..#|#..#
I ###|.#.|.#.|.#.|###
J ..##|...#|...#|#..#|.##.
K #..#|#.#.|##..|#.#.|#..#
L #...|#...|#...|#...|####
M #...#|##.##|#.#.#|#...#|#...#
N #...#|##..#|#.#.#|#..##|#...#
O .##.|#..#|#..#|#..#|.##.
P ###.|#..#|###.|#...|#...
Q .##.|#..#|#..#|#.#.|.#.#
R ###.|#..#|###.|#.#.|#..#
S .###|#...|.##.|...#|###.
T #####|..#..|..#..|..#..|..#..
U #..#|#..#|#..#|#..#|.##.
V #...#|#...#|#...#|.#.#.|..#..
W #...#|#...#|#.#.#|##.##|#...#
X #...#|.#.#.|..#..|.#.#.|#...#
Y #...#|.#.#.|..#..|..#..|..#..
Z #####|...#.|..#..|.#...|#####
0 .##.|#..#|#..#|#..#|.##.
1 .#.|##.|.#.|.#.|###
2 ###.|...#|.##.|#...|####
3 ###.|...#|.##.|...#|###.
4 #..#|#..#|####|...#|...#
5 ####|#...|###.|...#|###.
6 .##.|#...|###.|#..#|.##.
7 ####|...#|..#.|.#..|.#..
8 .##.|#..#|.##.|#..#|.##.
9 .##.|#..#|.###|...#|.##.
. .|.|.|.|#
, ..|..|..|.#|#.
! #|#|#|.|#
? ###.|...#|.##.|....|.#..
- ...|...|###|...|...
_ ....|....|....|....|####
+ ...|.#.|###|.#.|...
= ...|###|...|###|...
: .|#|.|#|.
; ..|.#|..|.#|#.
' #|#|.|.|.
" #.#|#.#|...|...|...
/ ....#|...#.|..#..|.#...|#....
\\ #....|.#...|..#..|...#.|....#
( .#|#.|#.|#.|.#
) #.|.#|.#|.#|#.
# .#.#.|#####|.#.#.|#####|.#.#.
& .#..|#.#.|.#..|#.#.|.#.#
* #.#|.#.|#.#|...|...
@ .###.|#.#.#|#.###|#....|.###.
% #..#|..#.|.#..|#..#|....
$ .####|#.#..|.###.|..#.#|####.
< ..#|.#.|#..|.#.|..#
> #..|.#.|..#|.#.|#..
\u2665 .#.#.|#####|#####|.###.|..#..`.split("\n").map((l) => [l[0], l.slice(2).split("|")]));
const HALVES = { "00": " ", "10": "\u2580", "01": "\u2584", "11": "\u2588" };
export const letterBanner = {
  kind: "text", wide: true,
  input: { label: "A few words", sample: "Hello world", demo: true },
  fields: [
    { id: "look", label: "Made of", type: "choice", options: [["block", "Blocks"], ["half", "Small blocks"], ["shadow", "Blocks with a shadow"], ["own", "Your own sign"], ["self", "The letter itself"]], wide: true },
    { id: "sign", label: "Sign", type: "text", default: "#", when: (v) => v.look === "own" },
    { id: "front", label: "In front of each line", type: "text", placeholder: "for example // or #", hint: "For the top of a program." },
  ],
  run(text, { look, sign, front }) {
    const out = [], lost = new Set();
    for (const line of lines(text.trim()).slice(0, 12)) {
      const cells = [];
      for (const c of letters(line.slice(0, 80))) {
        if (/\s/.test(c)) { cells.push([c, Array(5).fill("...")]); continue; }
        const g = FONT[c] ?? FONT[c.toUpperCase()] ?? FONT[c.normalize("NFD")[0]?.toUpperCase()];
        if (g) cells.push([c, g]); else lost.add(c);
      }
      if (!cells.length) continue;
      let rows = Array.from({ length: 5 }, (_, y) => cells.map(([, g]) => g[y]).join("."));
      if (look === "half") { rows.push(".".repeat(rows[0].length)); rows = [0, 2, 4].map((y) => [...rows[y]].map((p, x) => HALVES[`${p === "#" ? 1 : 0}${rows[y + 1][x] === "#" ? 1 : 0}`]).join("")); }
      else if (look === "shadow") { const w = rows[0].length + 1, on = (x, y) => rows[y]?.[x] === "#"; rows = Array.from({ length: 6 }, (_, y) => Array.from({ length: w }, (_, x) => (on(x, y) ? "\u2588\u2588" : on(x - 1, y - 1) ? "\u2591\u2591" : "  ")).join("")); }
      else if (look === "self") { rows = Array.from({ length: 5 }, (_, y) => cells.map(([c, g]) => g[y].replace(/#/g, c).replace(/\./g, " ")).join(" ")); }
      else { const s = look === "block" ? "\u2588\u2588" : letters(sign || "#").slice(0, 2).join(""), gap = " ".repeat(letters(s).length); rows = rows.map((r) => r.replace(/#/g, "\ue000").replace(/\./g, gap).replaceAll("\ue000", s)); }
      out.push(rows.map((r) => (front ? `${front} ` : "") + r).map((r) => r.trimEnd()).join("\n"));
    }
    const art = out.join("\n\n");
    return { art, node: art ? h(Banner, { text: art }) : null, note: lost.size ? `There is no drawing for ${[...lost].slice(0, 12).join(" ")} yet, so it was left out.` : art ? "It keeps its shape in fonts where every letter is equally wide." : "Write a word or two." };
  },
};
