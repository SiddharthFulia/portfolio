// How long a password lasts. It is taken apart into the pieces that a guessing
// program tries first (known passwords, words, names, rows of keys, dates,
// repeats), and the cheapest way to put it together counts.
import { problem } from "../../problem.js";
import { guessRows, wordFor } from "./passwords.js";
import { WORDS } from "./words.js";

// In every published list of the most used passwords, the first ones here.
const COMMON = `123456 123456789 12345678 password qwerty 12345 1234567 111111 123123 1234567890 000000 qwerty123 abc123 password1 1234 iloveyou 1q2w3e4r admin qwertyuiop 654321 666666 555555 7777777 987654321 dragon monkey letmein football baseball sunshine princess welcome shadow superman master michael ashley jessica charlie jordan harley ranger hunter buster soccer hockey killer george andrew thomas robert daniel jennifer joshua pepper zxcvbnm asdfgh asdfghjkl 1qaz2wsx qazwsx trustno1 starwars freedom whatever login passw0rd passwort secret hello hello123 test test123 guest root toor changeme default access flower cheese computer internet samsung google facebook batman pokemon naruto liverpool arsenal chelsea barcelona juventus manchester india123 pakistan bismillah krishna ganesh sairam jesus christ angel lovely babygirl summer winter spring autumn matrix mustang corvette ferrari mercedes porsche yamaha maverick phoenix tigger snoopy cookie chocolate butterfly purple orange yellow diamond silver golden ginger maggie bailey tennis nicole amanda matthew william anthony justin brandon taylor austin merlin merlin1 hannah nothing nothing1 blink182 mynoob 123qwe zaq12wsx q1w2e3r4 q1w2e3r4t5 a123456 123abc 1234qwer aa123456 pass pass123 administrator user master123 qwe123 555666 121212 112233 696969 131313 7777 1111 2222 88888888 11111111 00000000 222222 999999 159753 147258369 987654 pussy fuckyou asshole biteme loveme money lucky magic killer1 thunder scooter cowboy tiger eagle panther rainbow unicorn banana apple coffee guitar music dance happy smile heaven forever friends family mother father baby honey sweet`.split(" ");
const NAMES = `james john robert michael william david richard joseph thomas charles christopher daniel matthew anthony mark donald steven paul andrew joshua kenneth kevin brian george timothy ronald edward jason jeffrey ryan jacob gary nicholas eric jonathan stephen larry justin scott brandon benjamin samuel gregory alexander frank patrick jack dennis peter mary patricia jennifer linda elizabeth barbara susan jessica sarah karen lisa nancy betty margaret sandra ashley kimberly emily donna michelle carol amanda dorothy melissa deborah stephanie rebecca sharon laura cynthia kathleen amy angela shirley anna brenda pamela emma nicole helen samantha katherine christine maria julia rachel olivia sophia mia amelia noah liam oliver lucas leon felix paul max anna lena laura lea marie mohammed muhammad ahmed ali omar fatima aisha hassan ibrahim rahul amit priya neha rohit anjali arjun sanjay vijay ravi kumar singh sharma patel gupta khan carlos juan jose luis miguel pedro sofia lucia pablo diego marco luca giulia francesca chiara pierre marie camille chloe wei ming yuki hiroshi sakura ivan olga natasha dmitri sergei`.split(" ");
const MORE = `love life house world people school family friend money power black white super happy secret master admin login office office365 company service server windows microsoft android iphone london paris berlin munich madrid rome mumbai delhi tokyo newyork texas florida canada america england france germany italy spain australia india january february march april june july august september october november december monday tuesday wednesday thursday friday saturday sunday spring winter correct battery staple the and you that this with have from what your when make like time just know take person into good some could them other than then look only come over think also back after work first well even want because these give most`.split(" ");
const known = new Map();
[...WORDS, ...MORE].forEach((w) => known.set(w, [11, "a word from the dictionary"]));
NAMES.forEach((w) => known.set(w, [8.5, "a name"]));
COMMON.forEach((w, i) => known.set(w, [Math.max(1, Math.log2(i + 2)), "one of the most used passwords"]));

// How words are built: which letter follows which, learned from the word list. A
// word I don't know still costs less than letters without any sense.
const NEXT = (() => { const n = Array.from({ length: 27 }, () => new Float64Array(27).fill(0.35)); for (const w of [...WORDS, ...NAMES, ...MORE]) { let a = 26; for (const c of w) { const b = c.charCodeAt(0) - 97; if (b < 0 || b > 25) { a = 26; continue; } n[a][b] += 1; a = b; } } return n.map((r) => { const all = r.reduce((s, x) => s + x); return r.map((x) => -Math.log2(x / all)); }); })();

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "qwertzuiop", "yxcvbnm", "azertyuiop", "1qaz2wsx3edc4rfv5tgb6yhn7ujm", "1q2w3e4r5t6y7u8i9o0p", "qazwsxedcrfvtgbyhnujm", "!@#$%^&*()"];
const KEYS = [...ROWS, ...ROWS.map((r) => [...r].reverse().join(""))];
const SWAP = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", 8: "b", 9: "g", "@": "a", $: "s", "!": "i", "+": "t", "(": "c", "|": "l" };
const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - i + 1)) / i; return r; };
const capitals = (s) => { const up = (s.match(/\p{Lu}/gu) ?? []).length, low = (s.match(/\p{Ll}/gu) ?? []).length; if (!up) return 0; if (!low || (up === 1 && /^\p{Lu}|\p{Lu}$/u.test(s))) return 1; let n = 0; for (let i = 1; i <= Math.min(up, low); i++) n += choose(up + low, i); return Math.log2(n); };
const dateBits = (s) => {
  if (/^(19\d\d|20[0-4]\d)$/.test(s)) return [6.5, "a year"];
  const m = /^(\d{1,4})([-/. ]?)(\d{1,2})\2(\d{1,4})$/.exec(s);
  if (!m || s.length < 6) return null;
  const [a, b, c] = [m[1], m[3], m[4]].map(Number), year = (y, t) => (t.length === 2 || (y >= 1900 && y < 2050)) && t.length !== 1 && t.length !== 3, dm = (d, k) => d >= 1 && d <= 31 && k >= 1 && k <= 12;
  return (year(c, m[4]) && (dm(a, b) || dm(b, a))) || (year(a, m[1]) && dm(c, b)) ? [15 + (m[2] ? 2 : 0), "a date"] : null;
};

export function measure(password) {
  const signs = [...password].slice(0, 200), n = signs.length, low = signs.map((c) => c.toLowerCase());
  const pool = [[/\p{Ll}/u, 26], [/\p{Lu}/u, 26], [/\d/, 10], [/[ -/:-@[-`{-~]/, 33], [/[^ -~]/, 100]].reduce((s, [r, k]) => s + (r.test(password) ? k : 0), 0), each = Math.log2(Math.max(pool, 2));
  // cheapest[i]: the cheapest way to make the first i signs
  const cheapest = [{ bits: 0 }];
  for (let end = 1; end <= n; end++) {
    let best = null;
    const offer = (from, bits, what) => { const p = cheapest[from], glue = from && what !== "random" ? 1 : 0, all = p.bits + bits + glue; if (!best || all < best.bits - 1e-9) best = { bits: all, own: bits, from, what }; };
    offer(end - 1, /[^a-z0-9]/i.test(low[end - 1]) && low.indexOf(low[end - 1]) < end - 1 ? 1 : each, "random"); // the second dash is no surprise
    for (let from = 0; from <= end - 3; from++) {
      if (end - from > 40) { if (low[from] === low[end - 1] && new Set(low.slice(from, end)).size === 1) offer(from, each + Math.log2(end - from), "the same sign again and again"); continue; }
      const word = low.slice(from, end).join(""), as = signs.slice(from, end).join(""), long = end - from;
      const caps = capitals(as), hit = known.get(word);
      if (hit) offer(from, hit[0] + caps, hit[1]);
      else {
        const plain = low.slice(from, end).map((c) => SWAP[c] ?? c).join("");
        for (const w of [plain, plain.replace(/i/g, "l")]) if (w !== word && known.has(w)) { offer(from, known.get(w)[0] + caps + 2, `${known.get(w)[1]} with signs instead of letters`); break; }
        const back = [...word].reverse().join("");
        if (known.has(back)) offer(from, known.get(back)[0] + caps + 1, `${known.get(back)[1]} backwards`);
      }
      if (KEYS.some((r) => r.includes(word))) offer(from, 5 + Math.log2(long) + caps, "keys next to each other");
      const steps = low.slice(from + 1, end).map((c, i) => c.codePointAt(0) - low[from + i].codePointAt(0));
      if (Math.abs(steps[0]) === 1 && steps.every((s) => s === steps[0]) && /^[a-z]+$|^\d+$/.test(word)) offer(from, 4 + Math.log2(long) + caps, "letters or numbers in a row");
      for (let k = 1; k <= long / 2; k++) if (long % k === 0 && word === low.slice(from, from + k).join("").repeat(long / k)) { if (k === 1 && long < 3) break; offer(from, k === 1 ? each + Math.log2(long) : Math.min(k * each, known.get(low.slice(from, from + k).join(""))?.[0] ?? Infinity) + Math.log2(long / k) + 1, k === 1 ? "the same sign again and again" : "the same part again and again"); break; }
      const d = dateBits(word); if (d) offer(from, d[0], d[1]);
      const sounds = /^[a-z]+$/.test(word) ? word : /^[a-z]/.test(word) ? low.slice(from, end).map((c) => SWAP[c] ?? c).join("") : "";
      if (long >= 4 && /^[a-z]+$/.test(sounds)) { let a = 26, bits = sounds === word ? 1 : 3; for (const c of sounds) { const b = c.charCodeAt(0) - 97; bits += NEXT[a][b]; a = b; } offer(from, Math.max(13, bits) + caps, "letters that sound like a word"); }
    }
    cheapest.push(best);
  }
  const parts = [];
  for (let end = n; end > 0;) { const p = cheapest[end]; const last = parts[0]; if (p.what === "random" && last?.what === "random" && last.from === end) { last.from = p.from; last.own += p.own; } else parts.unshift({ from: p.from, to: end, what: p.what, own: p.own }); end = p.from; }
  return { bits: n ? cheapest[n].bits : 0, parts };
}

const advice = (bits, parts, long) => {
  const out = [];
  if (parts.some((p) => /most used/.test(p.what))) out.push("It has one of the passwords in it that are tried first.");
  if (parts.some((p) => /instead of letters/.test(p.what))) out.push("Writing 0 for o or @ for a hardly helps: every guessing program does the same.");
  if (parts.some((p) => /date|year/.test(p.what))) out.push("Dates and years are quickly tried through.");
  if (parts.some((p) => /keys|in a row|again/.test(p.what))) out.push("Rows of keys and repeats add length but hardly any strength.");
  if (bits < 60) out.push(long < 12 ? "Longer is what helps most: take 16 random signs, or six random words." : "Six random words are easier to type and much stronger.");
  return out.join(" ");
};
export const passwordStrength = {
  kind: "form",
  fields: [{ id: "password", label: "Password", type: "password", default: "Summer2024!", wide: true, hint: "It is looked at here and goes nowhere." }],
  about: "An estimate from my own small lists. Real lists are longer, so a password with words in it can be weaker than shown.",
  compute({ password }) {
    if (!password) problem("Type a password to see how long it lasts.");
    const { bits, parts } = measure(password), long = [...password].length;
    const named = parts.map((p) => [p.to - p.from === 1 ? `Sign ${p.to}` : `Signs ${p.from + 1} to ${p.to}`, `${Math.max(1, Math.round(p.own))} bits`, p.what === "random" ? "no pattern found" : p.what]);
    return { big: { value: wordFor(bits), note: `${Math.round(bits)} bits, ${long} sign${long === 1 ? "" : "s"}` }, rows: [...guessRows(bits), ...named], note: advice(bits, parts, long) || undefined };
  },
};
