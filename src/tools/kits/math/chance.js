// How likely something is: tries, dice, cards and lotteries. And random numbers.
import { circle, graph, h, line, picture, rect, text } from "./draw.js";
import { choose } from "./numbers.js";
import { exactly } from "./special.js";
import { need, problem, show } from "./say.js";

export const odds = (p) => (p <= 0 ? "0%" : p >= 1 ? "100%" : p > 0.999999 ? "above 99.9999%" : p > 0.99 ? `${show(p * 100, 7)}%` : `${show(p * 100, 5)}%`);
const oneIn = (p) => (p > 0 && p < 0.4 ? `1 in ${show(1 / p, p < 0.001 ? 9 : 4)}` : undefined);
const MODES = [["least", "At least"], ["exact", "Exactly"], ["most", "At most"]], fits = (m, i, k) => (m === "least" ? i >= k : m === "most" ? i <= k : i === k);
const whole = (v, sentence, min, max) => { const n = need(v, sentence, { min, max }); return Number.isInteger(n) ? n : problem(sentence); };

/** Bars with some of them lit: [[name, chance], …] */
function columns(label, data, lit, name) {
  const top = Math.max(...data.map((d) => d[1]), 1e-300);
  return h("div", null, picture(label, 210, (w, tall) => {
    const one = (w - 4) / data.length, skip = Math.ceil(34 / one);
    return data.map(([n, p], i) => { const long = (p / top) * (tall - 52); return [rect(2 + i * one + Math.min(2, one * 0.1), tall - 26 - long, one - Math.min(4, one * 0.2), Math.max(p > 0 ? 1.5 : 0, long), lit(n) ? "fill" : "soft", { rx: Math.min(6, one / 4) }), one > 46 && text(2 + (i + 0.5) * one, tall - 38 - long, p > 0.001 ? `${show(p * 100, 3)}%` : "", { cls: "t2" }), i % skip === 0 && text(2 + (i + 0.5) * one, tall - 10, String(n), { cls: "t2" })]; });
  }), name && h("p", { className: "ma-legend" }, name));
}

export const chanceCalculator = {
  kind: "form",
  fields: [
    { id: "p", label: "Chance each time", type: "number", default: "5", unit: "%", hint: "5% is 1 in 20" },
    { id: "n", label: "How often you try", type: "number", default: "20" },
    { id: "how", label: "It should happen", type: "choice", wide: true, options: MODES },
    { id: "k", label: "How many times", type: "number", default: "1" },
  ],
  compute({ p: tp, n: tn, how, k: tk }) {
    const p = need(tp, "Write the chance as a percentage from 0 to 100, for example 5.", { min: 0, max: 100 }) / 100, n = whole(tn, "Write how often you try, a whole number up to 10,000.", 1, 10_000), k = whole(tk, `Write how many times it should happen, a whole number from 0 to ${n.toLocaleString("en-US")}.`, 0, n);
    const all = Array.from({ length: n + 1 }, (_, i) => exactly(i, n, p)), sum = (f) => all.reduce((s, x, i) => (f(i) ? s + x : s), 0);
    const yes = sum((i) => fits(how, i, k)), no = sum((i) => !fits(how, i, k)), r = yes < 0.5 ? yes : 1 - no, mean = n * p, sd = Math.sqrt(n * p * (1 - p)), a = Math.max(0, Math.floor(Math.min(k, mean - 4 * sd - 1))), b = Math.min(n, Math.ceil(Math.max(k, mean + 4 * sd + 1)));
    const tries = (goal) => (p <= 0 ? "never" : p >= 1 ? "1" : Math.ceil(Math.log1p(-goal) / Math.log1p(-p) - 1e-9).toLocaleString("en-US"));
    return {
      big: { label: `${MODES.find((m) => m[0] === how)[1]} ${k} in ${n.toLocaleString("en-US")} tries`, value: odds(r), note: oneIn(r) },
      picture: b - a <= 160 ? columns(`Chance of each number of times, from ${a} to ${b}`, Array.from({ length: b - a + 1 }, (_, i) => [a + i, all[a + i]]), (i) => fits(how, i, k), "how many times it happens") : graph({ label: "Chance of each number of times", x: [a, b], zero: true, height: 230, series: [{ data: Array.from({ length: b - a + 1 }, (_, i) => [a + i, all[a + i]]), area: true }], lines: [{ x: k, label: String(k) }], fy: odds, ay: (v) => odds(v) }),
      rows: [["On average it happens", mean === 1 ? "once" : `${show(mean, 6)} times`], ["Never at all", odds(all[0])], ["Tries for an even chance of one", tries(0.5)], ["Tries to be 95% sure of one", tries(0.95)]],
      note: "Every try has the same chance here, whatever happened before.",
    };
  },
};

export const diceOdds = {
  kind: "form",
  fields: [
    { id: "dice", label: "Dice", type: "slider", min: 1, max: 20, default: 2 },
    { id: "sides", label: "Sides of each", type: "choice", options: [[4, "4"], [6, "6"], [8, "8"], [10, "10"], [12, "12"], [20, "20"], [100, "100"]], default: 6 },
    { id: "how", label: "The sum should be", type: "choice", wide: true, options: MODES },
    { id: "sum", label: "Sum", type: "number", default: "9" },
  ],
  compute({ dice, sides: s, how, sum }) {
    const sides = Number(s), k = whole(sum, `Write the sum you want, a whole number from ${dice} to ${dice * sides}.`, 0, 1e6);
    let ways = [1n];
    for (let d = 0; d < dice; d++) { const next = Array(ways.length + sides).fill(0n); ways.forEach((w, i) => { for (let f = 1; f <= sides; f++) next[i + f] += w; }); ways = next; }
    const total = BigInt(sides) ** BigInt(dice), good = ways.reduce((n, w, i) => (fits(how, i, k) ? n + w : n), 0n), p = Number((good * 10n ** 18n) / total) / 1e18, data = ways.map((w, i) => [i, Number(w) / Number(total)]).slice(dice), from = data.length > 160 ? data.filter((d) => d[1] > data.reduce((m, x) => Math.max(m, x[1]), 0) / 2000) : data;
    return {
      big: { label: `${MODES.find((m) => m[0] === how)[1]} ${k} with ${dice} ${dice > 1 ? "dice" : "die"} of ${sides}`, value: odds(p), note: [String(total).length < 13 && `${good.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} ways`, oneIn(p)].filter(Boolean).join(", ") },
      picture: from.length <= 160 ? columns(`Chance of each sum from ${from[0][0]} to ${from.at(-1)[0]}`, from, (i) => fits(how, i, k), "sum of the dice") : graph({ label: "Chance of each sum", x: [from[0][0], from.at(-1)[0]], zero: true, height: 230, series: [{ data: from, area: true }], lines: [{ x: k, label: String(k) }], fy: odds, ay: odds }),
      rows: [["Average sum", show((dice * (sides + 1)) / 2)], ["Most likely", data.filter((d) => d[1] === Math.max(...data.map((x) => x[1]))).map((d) => d[0]).slice(0, 4).join(", ") + (dice === 1 && sides > 4 ? " and all others" : "")]],
    };
  },
};

export const cardDrawOdds = {
  kind: "form",
  fields: [
    { id: "deck", label: "Cards in the deck", type: "number", default: "52" },
    { id: "good", label: "Cards you want in it", type: "number", default: "4", hint: "4 aces, 13 hearts, 24 lands" },
    { id: "draw", label: "Cards you draw", type: "number", default: "5" },
    { id: "how", label: "You want", type: "choice", wide: true, options: MODES },
    { id: "k", label: "Of the good ones", type: "number", default: "1" },
  ],
  compute(v) {
    const N = whole(v.deck, "Write how many cards the deck has, a whole number up to 1,000.", 1, 1000), G = whole(v.good, `Write how many of the ${N} cards you want.`, 0, N), D = whole(v.draw, `Write how many cards you draw, at most ${N}.`, 0, N), k = whole(v.k, "Write how many of the good cards you want, a whole number.", 0, 1000);
    const total = choose(N, D), ways = Array.from({ length: Math.min(G, D) + 1 }, (_, i) => choose(G, i) * choose(N - G, D - i)), part = (n) => Number((n * 10n ** 18n) / total) / 1e18, p = part(ways.reduce((s, w, i) => (fits(v.how, i, k) ? s + w : s), 0n));
    return {
      big: { label: `${MODES.find((m) => m[0] === v.how)[1]} ${k} good ${k === 1 ? "card" : "cards"} among ${D}`, value: odds(p), note: oneIn(p) },
      picture: ways.length <= 60 ? columns("Chance of each number of good cards", ways.map((w, i) => [i, part(w)]), (i) => fits(v.how, i, k), "good cards in your hand") : undefined,
      rows: [["On average", `${show((D * G) / N, 5)} good cards`], ["None of them", odds(part(ways[0]))]],
      note: "Cards are not put back. It works for anything drawn from a bag: balls, names, faulty parts.",
    };
  },
};

export const lotteryOdds = {
  kind: "form",
  fields: [
    { id: "pool", label: "Numbers in the pot", type: "number", default: "49" },
    { id: "drawn", label: "Numbers drawn", type: "number", default: "6" },
    { id: "extra", label: "A second pot, one is drawn", type: "number", default: "", placeholder: "none", hint: "The bonus or power ball" },
    { id: "week", label: "Tickets each week", type: "slider", min: 1, max: 50, default: 2 },
  ],
  compute({ pool, drawn, extra, week }) {
    const N = whole(pool, "Write how many numbers are in the pot, for example 49.", 2, 200), K = whole(drawn, `Write how many are drawn, fewer than ${N}.`, 1, Math.min(N - 1, 30)), E = String(extra).trim() ? whole(extra, "Write how many numbers are in the second pot, or leave it empty.", 1, 200) : 1;
    const total = choose(N, K), way = (i) => choose(K, i) * choose(N - K, K - i), say = (n, d) => { const q = Number((d * 1000n) / n) / 1000; return `1 in ${q >= 1000 ? Math.round(q).toLocaleString("en-US") : show(q, 4)}`; }, jack = total * BigInt(E), years = Number(jack) / (week * 52.1775);
    const rows = Array.from({ length: K + 1 }, (_, i) => K - i).filter((i) => way(i) > 0n).map((i) => [`${i} right`, say(way(i), total)]);
    return {
      big: { label: E > 1 ? "Everything right" : `All ${K} right`, value: `1 in ${jack.toLocaleString("en-US")}`, note: `with ${week} ${week > 1 ? "tickets" : "ticket"} a week, once in ${show(years, 3)} years on average` },
      picture: Number(jack) >= 100 ? tower(Number(jack)) : undefined,
      rows: [...(E > 1 ? [[`${K} right, without the second pot`, say(way(K), total)], ...rows.slice(1)] : rows), ...(E > 1 ? [["The number of the second pot alone", `1 in ${E}`]] : [])],
      note: "A ticket that did not win makes the next one no better: every draw starts from the beginning.",
    };
  },
};
/** The odds as a stack of sheets of paper, 0.1 mm each, beside things people know. */
function tower(n) {
  const m = n * 1e-4, things = [["a door", 2], ["a giraffe", 5.5], ["the Eiffel Tower", 330], ["Burj Khalifa", 828], ["Mount Everest", 8849], ["the way to space", 1e5]], beside = things.reduce((a, t) => (Math.abs(Math.log(t[1] / m)) < Math.abs(Math.log(a[1] / m)) ? t : a)), words = m >= 1000 ? `${show(m / 1000, 3)} km` : m >= 1 ? `${show(m, 3)} m` : `${show(m * 100, 3)} cm`;
  return h("div", null, picture(`A pile of ${show(n)} sheets of paper is ${words} high, ${beside[0]} is ${show(beside[1])} m`, 150, (w) => { const top = Math.max(m, beside[1]), H = (v) => (v / top) * 100, x = w / 2; return [line(20, 132, w - 20, 132, "axis"), rect(x - 90, 132 - H(m), 56, H(m), "fill", { rx: 3 }), Array.from({ length: Math.floor(H(m) / 5) }, (_, i) => line(x - 90, 132 - (i + 1) * 5, x - 34, 132 - (i + 1) * 5, "thin", { style: { stroke: "var(--surface-1)" } })), rect(x + 34, 132 - H(beside[1]), 56, H(beside[1]), "soft", { rx: 3 }), text(x - 62, 120 - H(m), words), text(x + 62, 120 - H(beside[1]), beside[1] >= 1000 ? `${show(beside[1] / 1000, 3)} km` : `${show(beside[1])} m`)]; }), h("p", { className: "ma-legend" }, `One sheet of paper for each ticket: the pile beside ${beside[0]}. One of the sheets wins.`));
}

/** One of n numbers, each equally likely, from the browser's own source. n up to 2^53. */
export function pick(n) {
  if (n <= 1) return 0;
  const big = BigInt(n), most = (2n ** 64n / big) * big;
  for (;;) { const [r] = crypto.getRandomValues(new BigUint64Array(1)); if (r < most) return Number(r % big); }
}
export const randomNumberGenerator = {
  kind: "form", again: "New numbers",
  fields: [
    { id: "from", label: "From", type: "number", default: "1", min: -1 },
    { id: "to", label: "To", type: "number", default: "100", min: -1 },
    { id: "n", label: "How many", type: "number", default: "1" },
    { id: "places", label: "Decimals", type: "slider", min: 0, max: 6, default: 0 },
    { id: "once", label: "Each number only once", type: "switch", default: true },
    { id: "sort", label: "In order", type: "switch" },
  ],
  compute({ from, to, n: tn, places, once, sort }) {
    const step = 10 ** places, [a, b] = [need(from, "Write the smallest number, for example 1.", { min: -1e9, max: 1e9 }), need(to, "Write the largest number, for example 100.", { min: -1e9, max: 1e9 })].sort((x, y) => x - y), lo = Math.ceil(a * step - 1e-6), size = Math.floor(b * step + 1e-6) - lo + 1, n = whole(tn, "Write how many numbers you want, from 1 to 10,000.", 1, 10_000);
    if (size < 1) problem("There is no such number between these two. Allow more decimals or a wider range.");
    if (once && n > size) problem(`There are only ${size.toLocaleString("en-US")} different numbers between them. Ask for fewer, or let numbers come twice.`);
    let got;
    if (once) { const moved = new Map(); got = Array.from({ length: n }, (_, i) => { const j = i + pick(size - i), v = moved.get(j) ?? j; moved.set(j, moved.get(i) ?? i); return v; }); } else got = Array.from({ length: n }, () => pick(size));
    if (sort) got.sort((x, y) => x - y);
    const words = got.map((v) => ((v + lo) / step).toFixed(places));
    return {
      big: n === 1 ? { label: `Between ${show(a)} and ${show(b)}`, value: words[0] } : { label: `${n.toLocaleString("en-US")} numbers`, value: n <= 8 ? words.join("  ") : `${words.slice(0, 3).join("  ")} ...`, copy: words.join(", ") },
      picture: n <= 200 ? picture(`The numbers on a line from ${show(a)} to ${show(b)}`, 70, (w) => { const X = (v) => 16 + (size > 1 ? v / (size - 1) : 0.5) * (w - 32); return [line(8, 28, w - 8, 28, "axis"), got.map((v) => circle(X(v), 28, n > 50 ? 4 : 7, "dot")), text(10, 56, show(a), { cls: "t2", anchor: "start" }), text(w - 10, 56, show(b), { cls: "t2", anchor: "end" })]; }) : undefined,
      text: n > 8 ? words.join("\n") : undefined, label: "All of them", file: "random-numbers.txt",
      note: "Drawn with the random source of your browser, the one it uses for encryption. Every number has the same chance.",
    };
  },
};
