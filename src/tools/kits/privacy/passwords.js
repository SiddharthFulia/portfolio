// Passwords, passphrases, PINs and random bytes, made with the browser's own random numbers.
import { problem } from "../../problem.js";
import { num } from "../../parts/numbers.js";
import { hex } from "./hashes.js";
import { show } from "./slow.js";
import { WORDS } from "./words.js";

const SETS = { lower: "abcdefghijkmnopqrstuvwxyz", upper: "ABCDEFGHJKLMNPQRSTUVWXYZ", digits: "23456789", signs: "!#$%&*+-=?@_" };
/** One of n, each equally likely. */
export const pick = (n) => { const most = Math.floor(2 ** 32 / n) * n; for (;;) { const [r] = crypto.getRandomValues(new Uint32Array(1)); if (r < most) return r % n; } };

export const passwordGenerator = {
  kind: "form", again: "Another one",
  fields: [
    { id: "length", label: "Length", type: "slider", min: 8, max: 64, default: 20 },
    { id: "upper", label: "Capital letters", type: "switch", default: true },
    { id: "digits", label: "Numbers", type: "switch", default: true },
    { id: "signs", label: "Signs like ! and ?", type: "switch", default: true },
  ],
  async compute({ length, ...use }) {
    const sets = ["lower", "upper", "digits", "signs"].filter((k) => k === "lower" || use[k]).map((k) => SETS[k]);
    const all = sets.join("");
    let word;
    do word = Array.from({ length }, () => all[pick(all.length)]).join(""); while (!sets.every((s) => [...s].some((c) => word.includes(c))));
    // words without a capital, a number or a sign are thrown away, so there are a few less than all
    let share = 0;
    for (let k = 0; k < 2 ** sets.length; k++) { const out = sets.filter((_, i) => k & (1 << i)); share += (out.length % 2 ? -1 : 1) * (1 - out.join("").length / all.length) ** length; }
    const bits = Math.floor(length * Math.log2(all.length) + Math.log2(share));
    return { big: { value: word, drawn: await show("Signs", { word }), note: `${bits} bits: ${bits < 60 ? "fine for something unimportant" : bits < 90 ? "strong" : "out of reach for any computer"}` }, picture: await show("Scale", { bits }), rows: guessRows(bits), note: "Letters that look alike, such as l, 1, I, O and 0, are left out." };
  },
};

/** How long guessing takes on average, for the three ways it is done. */
export const GUESSES = [["Guessed on a web page", 100 / 3600, "about 100 tries an hour, then it blocks"], ["From a stolen list that was stored well", 1e4, "10,000 tries a second"], ["From a stolen list that was stored badly", 1e11, "100 billion tries a second"]];
export function howLong(bits, speed) {
  const s = 2 ** (bits - 1) / speed;
  if (s < 1) return "at once";
  for (const [name, long, most] of [["second", 1, 60], ["minute", 60, 60], ["hour", 3600, 24], ["day", 86400, 60], ["month", 2629800, 24], ["year", 31557600, 1000]]) if (s / long < most) { const n = Math.round(s / long); return `${n} ${name}${n === 1 ? "" : "s"}`; }
  const y = s / 31557600;
  return y < 1e6 ? `${Math.round(y / 1000).toLocaleString("en-US")} thousand years` : y < 1e9 ? `${Math.round(y / 1e6)} million years` : y < 1e12 ? `${Math.round(y / 1e9)} billion years` : "more than a trillion years";
}
export const guessRows = (bits) => GUESSES.map(([name, speed, note]) => [name, howLong(bits, speed), note]);
export const wordFor = (bits) => (bits < 28 ? "Very weak" : bits < 45 ? "Weak" : bits < 60 ? "Fair" : bits < 80 ? "Strong" : "Very strong");

const JOINS = { "-": "-", space: " ", ".": ".", none: "" };
export const passphraseGenerator = {
  kind: "form", again: "Other words",
  fields: [
    { id: "how", label: "Words chosen by", type: "choice", options: [["browser", "My browser"], ["dice", "Real dice"]] },
    { id: "words", label: "Words", type: "slider", min: 3, max: 12, default: 6, when: (v) => v.how !== "dice" },
    { id: "dice", label: "Your throws", type: "text", default: "3146 2251 6614 1352 4425 5533", mono: true, wide: true, hint: "Four throws for each word, such as 3146.", when: (v) => v.how === "dice" },
    { id: "join", label: "Between them", type: "choice", options: [["-", "Dash"], ["space", "Space"], [".", "Dot"], ["none", "Nothing"]] },
    { id: "capital", label: "Capital letters", type: "switch", default: false },
    { id: "digit", label: "A number at the end", type: "switch", default: false, hint: "Some web pages ask for it.", when: (v) => v.how !== "dice" },
  ],
  async compute({ how, words, dice, join, capital, digit }) {
    let list;
    if (how === "dice") {
      const throws = dice.replace(/[\s,;.-]+/g, "");
      if (!throws) problem("Throw a die and type what it shows, four numbers for each word.");
      const wrong = /[^1-6]/.exec(throws);
      if (wrong) problem(`A die shows 1 to 6. "${wrong[0]}" can't be a throw.`);
      if (throws.length % 4) problem(`Every word needs four throws. ${4 - (throws.length % 4)} more for the last one.`);
      list = throws.match(/.{4}/g).map((t) => WORDS[[...t].reduce((n, c) => n * 6 + Number(c) - 1, 0)]);
    } else list = Array.from({ length: words }, () => WORDS[pick(WORDS.length)]);
    const number = how !== "dice" && digit ? pick(10) : null, bits = Math.floor(list.length * Math.log2(WORDS.length) + (number === null ? 0 : Math.log2(10)));
    // without anything between them, capital letters show where a word begins
    const value = list.map((w) => (capital || join === "none" ? w[0].toUpperCase() + w.slice(1) : w)).join(JOINS[join]) + (number ?? "");
    return { big: { value, note: `${wordFor(bits)}: ${bits} bits, as good as ${Math.round(bits / Math.log2(62))} random letters and numbers` }, picture: await show("Scale", { bits }), rows: guessRows(bits), note: "The words come from a list of 1,296. The strength counts even when somebody knows the list." };
  },
};

/** What people choose, so what is tried first. */
export function easyPin(p) {
  const d = [...p].map(Number), step = (n) => d.every((x, i) => !i || (x - d[i - 1] + 10) % 10 === n);
  if (step(0) || step(1) || step(9)) return true;
  for (let k = 1; k <= p.length / 2; k++) if (p.length % k === 0 && p === p.slice(0, k).repeat(p.length / k)) return true;
  if (new Set(p).size <= 2 || p === [...p].reverse().join("")) return true;
  if ("2580 0852 1590 7410 1470 3690 9630".includes(p) || "147258369 159357 741852963".includes(p)) return true;
  if (p.length === 4) return /^(19|20)\d\d$/.test(p) || date(p.slice(0, 2), p.slice(2)) || date(p.slice(2), p.slice(0, 2));
  if (p.length === 6) return date(p.slice(0, 2), p.slice(2, 4)) || date(p.slice(2, 4), p.slice(0, 2)) || date(p.slice(4), p.slice(2, 4));
  return p.length === 8 && /^(19|20)\d\d|(19|20)\d\d$/.test(p);
}
/** How many PINs of 4 to 8 digits are left without the easy ones: counted one by one. */
export const PINS_LEFT = { 4: 8600, 5: 97888, 6: 910461, 7: 9984934, 8: 96010614 };
const date = (day, month) => +day >= 1 && +day <= 31 && +month >= 1 && +month <= 12;

export const pinGenerator = {
  kind: "form", again: "Other PINs",
  fields: [
    { id: "length", label: "Numbers in a PIN", type: "slider", min: 4, max: 12, default: 6 },
    { id: "many", label: "How many", type: "slider", min: 1, max: 10, default: 1 },
    { id: "good", label: "Leave out easy ones", type: "switch", default: true, hint: "Dates, 1234, 0000, 2580 and others that are tried first." },
  ],
  compute({ length, many, good }) {
    const make = () => { for (;;) { const p = Array.from({ length }, () => pick(10)).join(""); if (!good || !easyPin(p)) return p; } };
    const list = Array.from({ length: many }, make), all = 10 ** length, left = good ? PINS_LEFT[length] ?? all : all, about = good && !PINS_LEFT[length];
    const note = `One of ${about ? "about " : ""}${left.toLocaleString("en-US")}. After three tries somebody has it with a chance of 1 in ${Math.round(left / 3).toLocaleString("en-US")}.`;
    return { big: { value: list[0], note }, ...(many > 1 && { text: list.join("\n"), label: "All of them", mono: true, file: "pins.txt" }), note: "A PIN is only safe where the tries are counted, such as on a phone or a bank card. Use a password for files." };
  },
};

const b64 = (b) => btoa(String.fromCharCode(...b));
export const randomBytes = {
  kind: "form", again: "Other bytes",
  fields: [
    { id: "count", label: "Bytes", type: "number", default: "32", min: 1, max: 65536, hint: "32 bytes are a key of 256 bits." },
    { id: "form", label: "Written as", type: "choice", options: [["hex", "Hexadecimal"], ["base64", "Base64"], ["url", "Base64 for addresses"], ["list", "Numbers"], ["bin", "Bits"], ["c", "List for a program"]] },
  ],
  compute({ count, form }) {
    const n = num(count);
    if (!Number.isInteger(n) || n < 1 || n > 65536) problem("Type a whole number from 1 to 65,536.");
    const b = crypto.getRandomValues(new Uint8Array(n));
    const text = form === "hex" ? hex(b) : form === "list" ? [...b].join(", ") : form === "c" ? `[${Array.from(b, (x) => `0x${hex([x])}`).join(", ")}]` : form === "bin" ? Array.from(b, (x) => x.toString(2).padStart(8, "0")).join(" ")
      : ((s) => (form === "url" ? s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : s))(Array.from({ length: Math.ceil(n / 3000) }, (_, i) => b64(b.subarray(i * 3000, i * 3000 + 3000))).join(""));
    return { text, label: `${n.toLocaleString("en-US")} random byte${n === 1 ? "" : "s"}`, mono: true, file: "random.txt", stats: [["Bits", (n * 8).toLocaleString("en-US")], ["Signs", text.length.toLocaleString("en-US")]] };
  },
};
