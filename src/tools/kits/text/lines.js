// Tools that work on the lines of a text.
const lines = (t) => t.replace(/\r\n?/g, "\n").split("\n");
const count = (n) => n.toLocaleString("en-US");
const SAMPLE = "pear\napple\nBanana\napple\n10 cherries\n2 plums\n\napple";
const input = { label: "Your lines", sample: SAMPLE, placeholder: "One item per line" };

export const sortLines = {
  kind: "text",
  input,
  fields: [
    { id: "by", label: "Sort by", type: "choice", options: [["az", "A to Z"], ["num", "Number"], ["len", "Length"], ["mix", "Shuffle"]] },
    { id: "down", label: "Backwards", type: "switch", when: (v) => v.by !== "mix" },
    { id: "caps", label: "Capital letters first", type: "switch", when: (v) => v.by === "az" },
  ],
  output: { label: "Sorted", file: "sorted.txt" },
  run(text, { by, down, caps }) {
    const list = lines(text).filter((l) => l.trim());
    if (by === "mix") for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; }
    else {
      const words = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
      const first = (l) => Number(/-?\d+(\.\d+)?/.exec(l)?.[0] ?? Infinity);
      list.sort({ az: caps ? (a, b) => (a < b ? -1 : a > b ? 1 : 0) : words.compare, num: (a, b) => first(a) - first(b) || words.compare(a, b), len: (a, b) => a.length - b.length }[by]);
      if (down) list.reverse();
    }
    return { text: list.join("\n"), stats: [["Lines", count(list.length)], ["Empty ones left out", count(lines(text).length - list.length)]] };
  },
};

export const removeDuplicateLines = {
  kind: "text",
  input,
  fields: [
    { id: "caps", label: "Treat capitals as different", type: "switch" },
    { id: "keep", label: "Keep", type: "choice", options: [["first", "The first one"], ["once", "Only lines without a double"], ["twice", "Only the doubles"]] },
  ],
  output: { label: "Without doubles", file: "unique.txt" },
  run(text, { caps, keep }) {
    const key = (l) => (caps ? l : l.toLowerCase()).trim();
    const all = lines(text), n = new Map();
    for (const l of all) n.set(key(l), (n.get(key(l)) ?? 0) + 1);
    const seen = new Set();
    const list = all.filter((l) => {
      const k = key(l);
      if (keep === "once") return n.get(k) === 1;
      if (seen.has(k)) return false;
      seen.add(k);
      return keep === "first" || (n.get(k) > 1 && k);
    });
    return { text: list.join("\n"), stats: [["Before", count(all.length)], ["Now", count(list.length)], ["Gone", count(all.length - list.length)]] };
  },
};
