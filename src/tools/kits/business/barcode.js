// Bar codes as rows of black and white modules: "1101…". Every function gives
// back { bits, text } or tells what is wrong with the number.
import { problem } from "../../problem.js";

const LEFT = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const RIGHT = LEFT.map((s) => [...s].map((b) => (b === "1" ? "0" : "1")).join(""));
const EVEN = RIGHT.map((s) => [...s].reverse().join(""));
const FIRST = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** The check digit of EAN, UPC and ITF-14: from the right, digits count 3, 1, 3, 1 … */
export const checkDigit = (digits) => (10 - ([...digits].reverse().reduce((n, d, i) => n + Number(d) * (i % 2 ? 1 : 3), 0) % 10)) % 10;
function whole(value, length, name) {
  const s = value.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(s)) problem(`${name} has digits only. "${value.slice(0, 30)}" has something else in it.`);
  if (s.length === length - 1) return s + checkDigit(s);
  if (s.length !== length) problem(`${name} has ${length} digits, or ${length - 1} and I work out the last one. "${value.slice(0, 30)}" has ${s.length}.`);
  const right = checkDigit(s.slice(0, -1));
  if (right !== Number(s.at(-1))) problem(`The last digit of ${s} should be ${right}. Leave it out and it is worked out for you, or look for a slip in the others.`);
  return s;
}
function ean13(value) {
  const s = whole(value, 13, "An EAN-13"), way = FIRST[s[0]];
  return { bits: `101${[...s.slice(1, 7)].map((d, i) => (way[i] === "L" ? LEFT : EVEN)[d]).join("")}01010${[...s.slice(7)].map((d) => RIGHT[d]).join("")}101`, text: s, groups: [[s[0], -9], [s.slice(1, 7), 3, 45], [s.slice(7), 50, 92]], guards: [[0, 3], [45, 50], [92, 95]] };
}
function ean8(value) {
  const s = whole(value, 8, "An EAN-8");
  return { bits: `101${[...s.slice(0, 4)].map((d) => LEFT[d]).join("")}01010${[...s.slice(4)].map((d) => RIGHT[d]).join("")}101`, text: s, groups: [[s.slice(0, 4), 3, 31], [s.slice(4), 36, 64]], guards: [[0, 3], [31, 36], [64, 67]] };
}
function upc(value) {
  const s = whole(value, 12, "A UPC");
  return { bits: `101${[...s.slice(0, 6)].map((d) => LEFT[d]).join("")}01010${[...s.slice(6)].map((d) => RIGHT[d]).join("")}101`, text: s, groups: [[s[0], -9], [s.slice(1, 6), 10, 45], [s.slice(6, 11), 50, 85], [s[11], 97]], guards: [[0, 10], [45, 50], [85, 95]] };
}

// Code 128: widths of bar, gap, bar, gap, bar, gap for the values 0 to 106
export const C128 = "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
const widths = (s) => [...s].map((n, i) => (i % 2 ? "0" : "1").repeat(Number(n))).join("");
/** The values for a text: B for letters, C for pairs of digits where that is shorter. */
export function values128(s) {
  if (!/^[\x20-\x7e]+$/.test(s)) problem(`Code 128 can write letters without accents, digits and signs. "${s.slice(0, 30)}" has others in it.`);
  const out = [];
  let mode = null, i = 0;
  while (i < s.length) {
    const run = /^\d*/.exec(s.slice(i))[0].length, even = run - (run % 2), end = i + run === s.length;
    if (mode !== "C" && (even >= 6 || (even >= 4 && (i === 0 || end)) || (s.length === 2 && even === 2))) {
      if (run % 2 && i + run === s.length && mode === "B" && run > 4) { out.push(s.charCodeAt(i) - 32); i += 1; continue; }
      out.push(mode ? 99 : 105); mode = "C";
    } else if (mode === "C" && even < 2) { out.push(100); mode = "B"; } else if (!mode) { out.push(104); mode = "B"; }
    if (mode === "C") { out.push(Number(s.slice(i, i + 2))); i += 2; } else { out.push(s.charCodeAt(i) - 32); i += 1; }
  }
  const check = out.reduce((n, v, k) => n + v * Math.max(1, k), 0) % 103;
  return [...out, check, 106];
}
const code128 = (value) => ({ bits: values128(value).map((v) => widths(C128[v])).join(""), text: value });

const C39 = Object.fromEntries("0:000110100 1:100100001 2:001100001 3:101100000 4:000110001 5:100110000 6:001110000 7:000100101 8:100100100 9:001100100 A:100001001 B:001001001 C:101001000 D:000011001 E:100011000 F:001011000 G:000001101 H:100001100 I:001001100 J:000011100 K:100000011 L:001000011 M:101000010 N:000010011 O:100010010 P:001010010 Q:000000111 R:100000110 S:001000110 T:000010110 U:110000001 V:011000001 W:111000000 X:010010001 Y:110010000 Z:011010000 -:010000101 .:110000100 _:011000100 *:010010100 $:010101000 /:010100010 +:010001010 %:000101010".split(" ").map((s) => [s[0], s.slice(2)]));
function code39(value) {
  const s = value.toUpperCase();
  if (!/^[0-9A-Z\-. $/+%]+$/.test(s)) problem("Code 39 can write A to Z, digits, spaces and - . $ / + %. Use Code 128 for anything else.");
  return { bits: [..."*", ...s, "*"].map((c) => [...C39[c === " " ? "_" : c]].map((w, i) => (i % 2 ? "0" : "1").repeat(w === "1" ? 3 : 1)).join("")).join("0"), text: s };
}
const I25 = ["00110", "10001", "01001", "11000", "00101", "10100", "01100", "00011", "10010", "01010"];
function itf14(value) {
  const s = whole(value, 14, "An ITF-14");
  let bits = "1010";
  for (let i = 0; i < 14; i += 2) for (let k = 0; k < 5; k++) bits += "1".repeat(I25[s[i]][k] === "1" ? 3 : 1) + "0".repeat(I25[s[i + 1]][k] === "1" ? 3 : 1);
  return { bits: `${bits}11101`, text: s, frame: true };
}
export const CODES = { ean13: ["EAN-13", ean13, 11], ean8: ["EAN-8", ean8, 7], upc: ["UPC-A", upc, 9], code128: ["Code 128", code128, 10], code39: ["Code 39", code39, 10], itf14: ["ITF-14", itf14, 10] };
export function barcode(kind, value) {
  const v = value.trim();
  if (!v) problem("Write what the code should say.");
  if (v.length > 80) problem("80 characters are the most that a bar code can hold and still be read. Use a QR code for more.");
  return { ...CODES[kind][1](v), quiet: CODES[kind][2] };
}
