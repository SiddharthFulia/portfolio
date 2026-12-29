// Passwords, made with the browser's own random numbers.
const SETS = { lower: "abcdefghijkmnopqrstuvwxyz", upper: "ABCDEFGHJKLMNPQRSTUVWXYZ", digits: "23456789", signs: "!#$%&*+-=?@_" };
/** One of n, each equally likely. */
const pick = (n) => { const most = Math.floor(2 ** 32 / n) * n; for (;;) { const [r] = crypto.getRandomValues(new Uint32Array(1)); if (r < most) return r % n; } };

export const passwordGenerator = {
  kind: "form", again: "Another one",
  fields: [
    { id: "length", label: "Length", type: "slider", min: 8, max: 64, default: 20 },
    { id: "upper", label: "Capital letters", type: "switch", default: true },
    { id: "digits", label: "Numbers", type: "switch", default: true },
    { id: "signs", label: "Signs like ! and ?", type: "switch", default: true },
  ],
  compute({ length, ...use }) {
    const sets = ["lower", "upper", "digits", "signs"].filter((k) => k === "lower" || use[k]).map((k) => SETS[k]);
    const all = sets.join("");
    let word;
    do word = Array.from({ length }, () => all[pick(all.length)]).join(""); while (!sets.every((s) => [...s].some((c) => word.includes(c))));
    const bits = Math.floor(length * Math.log2(all.length));
    return { big: { value: word, note: `${bits} bits: ${bits < 60 ? "fine for something unimportant" : bits < 90 ? "strong" : "out of reach for any computer"}` }, note: "Letters that look alike, such as l, 1, I, O and 0, are left out." };
  },
};
