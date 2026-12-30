// Words that read both ways, and words made of the same letters.
import { problem } from "../../problem.js";
import { letters, many } from "./units.js";
import { Arcs, Tally, h } from "./view.js";

const bare = (t, digits = true) => letters(t.normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC").toLowerCase().replace(/ß/g, "ss")).filter((c) => (digits ? /^[\p{L}\p{N}]/u : /^\p{L}/u).test(c));

export const palindromeCheck = {
  kind: "text",
  input: { label: "A word or a sentence", sample: "A man, a plan, a canal: Panama", demo: true },
  run(text) {
    const all = bare(text.slice(0, 100_000)), n = all.length;
    if (!n) problem("Write a word with at least one letter.");
    const good = all.every((c, i) => c === all[n - 1 - i]);
    // the longest piece that reads both ways (Manacher)
    const s = ["^"]; for (const c of all) s.push("#", c); s.push("#", "$");
    const p = new Int32Array(s.length); let mid = 0, right = 0, best = 0;
    for (let i = 1; i < s.length - 1; i++) { if (i < right) p[i] = Math.min(right - i, p[2 * mid - i]); while (s[i + p[i] + 1] === s[i - p[i] - 1]) p[i] += 1; if (i + p[i] > right) { mid = i; right = i + p[i]; } if (p[i] > p[best]) best = i; }
    const at = Math.max(0, (best - p[best] - 1) / 2), long = all.slice(at, at + p[best]);
    const wrong = all.slice(0, Math.floor(n / 2)).filter((c, i) => c !== all[n - 1 - i]).length;
    return {
      big: { value: good ? "Yes" : "No", label: "Reads the same both ways", note: good ? `${many(n)} letters, and the same from the back` : `${many(wrong)} of ${many(Math.floor(n / 2))} pairs do not match` },
      picture: n > 1 && n <= 60 ? h(Arcs, { letters: all }) : null,
      rows: [["From the back", [...all].reverse().join("").slice(0, 400)], ...(good ? [] : [["Longest piece that does", long.length > 1 ? long.join("").slice(0, 400) : "none longer than one letter"]])],
      note: "Spaces, punctuation, capitals and accents do not count.",
    };
  },
};

const factorial = (n) => { let f = 1n; for (let i = 2n; i <= BigInt(n); i++) f *= i; return f; };
export const anagramCheck = {
  kind: "text",
  input: { label: "First", sample: "Eleven plus two", demo: true }, second: { label: "Second", sample: "Twelve plus one" },
  run(text, _, second) {
    const A = bare(text.slice(0, 20_000)), B = bare(second.slice(0, 20_000));
    if (!A.length || !B.length) problem("Write at least one letter in both fields.");
    const count = (l) => { const m = new Map(); for (const c of l) m.set(c, (m.get(c) ?? 0) + 1); return m; };
    const a = count(A), b = count(B), all = [...new Set([...a.keys(), ...b.keys()])].sort((x, y) => x.localeCompare(y));
    const more = (x, y) => all.filter((c) => (x.get(c) ?? 0) > (y.get(c) ?? 0)).map((c) => c.repeat((x.get(c) ?? 0) - (y.get(c) ?? 0))).join("").toUpperCase();
    const left = more(a, b), right = more(b, a), good = !left && !right, same = good && A.join("") === B.join("");
    const ways = A.length <= 40 ? [...a.values()].reduce((n, k) => n / factorial(k), factorial(A.length)) : null;
    return {
      big: { value: same ? "The same words" : good ? "Yes" : "No", label: same ? undefined : "Made of the same letters", note: good ? `${many(A.length)} letters on both sides` : `${left ? `Only in the first: ${left.slice(0, 40)}` : ""}${left && right ? ". " : ""}${right ? `Only in the second: ${right.slice(0, 40)}` : ""}` },
      picture: h(Tally, { rows: all.slice(0, 60).map((c) => [c, a.get(c) ?? 0, b.get(c) ?? 0]) }),
      rows: ways ? [["Ways to order the letters of the first", ways.toLocaleString("en-US")]] : null,
      note: "Spaces, punctuation, capitals and accents do not count.",
    };
  },
};
