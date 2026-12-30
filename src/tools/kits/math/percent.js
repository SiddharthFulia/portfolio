// Percentages and proportions.
import { DIGITS, coins } from "./coins.js";
import { graph, line, picture, rect, text } from "./draw.js";
import { cash, cents, fixed, need, maybe, noted, percent, problem, show, whole } from "./say.js";
import { Q, gcd, parseQ, toNumber } from "./rational.js";

const PERCENT = "Write the percentage, for example 15.", WHOLE = "Write the number, for example 240.";

/** A bar that stands for the whole, with a part of it filled. */
function bar(label, share, partWords, wholeWords) {
  const over = share > 1, full = Math.max(share, 1);
  return picture(label, 112, (w) => {
    const x = (v) => 2 + (v / full) * (w - 4), end = x(Math.max(0, share)), y = 40;
    return [
      rect(x(0), y, x(1) - x(0), 34, "soft", { rx: 10 }), rect(x(0), y, end - x(0), 34, "fill", { rx: 10 }),
      over && line(x(1), y - 8, x(1), y + 42, "dash"),
      text(Math.max(44, Math.min(w - 44, end)), 22, partWords), text(over ? x(1) : w - 2, y + 56, wholeWords, { cls: "t2", anchor: over ? "middle" : "end" }), text(2, y + 56, "0", { cls: "t2", anchor: "start" }),
    ];
  });
}
function twoBars(a, b, la, lb) {
  const top = Math.max(Math.abs(a), Math.abs(b), 1e-12);
  return picture(`Two bars: ${la} and ${lb}`, 104, (w) => [[a, la, 0, "soft"], [b, lb, 1, "fill"]].map(([v, words, i, cls]) => {
    const long = Math.max(3, (Math.abs(v) / top) * (w - 4)), inside = long > 120;
    return [rect(2, i * 52 + 4, long, 42, cls, { rx: 10 }), text(inside ? 16 : long + 12, i * 52 + 25, words, { anchor: "start", cls: !inside ? "t" : i ? "on" : "in" })];
  }));
}

export const percentageCalculator = {
  kind: "form",
  fields: [
    { id: "ask", label: "Your question", type: "choice", wide: true, options: [["of", "What is 15% of 240?"], ["share", "36 is what percent of 240?"], ["whole", "36 is 15% of what number?"], ["change", "From 200 to 250: how many percent?"], ["more", "240 plus 15%"], ["less", "240 minus 15%"]] },
    { id: "part", label: "Part", type: "number", default: "36", min: -1, when: (v) => ["share", "whole"].includes(v.ask) },
    { id: "p", label: "Percent", type: "number", default: "15", unit: "%", min: -1, when: (v) => !["share", "change"].includes(v.ask) },
    { id: "all", label: "Number", type: "number", default: "240", min: -1, when: (v) => !["whole", "change"].includes(v.ask) },
    { id: "from", label: "From", type: "number", default: "200", min: -1, when: (v) => v.ask === "change" },
    { id: "to", label: "To", type: "number", default: "250", min: -1, when: (v) => v.ask === "change" },
  ],
  compute(v) {
    const p = () => need(v.p, PERCENT), all = () => need(v.all, WHOLE), part = () => need(v.part, "Write the part, for example 36.");
    if (v.ask === "of") {
      const a = p(), b = all(), r = (a * b) / 100;
      return { big: { label: `${show(a)}% of ${show(b)}`, value: show(r), note: noted(`${show(b)} × ${show(a)} / 100`, r) }, picture: bar(`${show(r)} of ${show(b)}`, Math.min(4, a / 100), `${show(a)}% = ${show(r)}`, show(b)) };
    }
    if (v.ask === "share") {
      const a = part(), b = all();
      if (b === 0) problem("A share of zero has no answer. Write the whole, for example 240.");
      const r = (a / b) * 100;
      return { big: { label: `${show(a)} of ${show(b)} is`, value: `${show(r, 8)}%`, note: noted(`${show(a)} / ${show(b)} × 100`, r, 8) }, picture: bar(`${show(a)} of ${show(b)}`, Math.min(4, r / 100), `${show(a)} = ${show(r, 5)}%`, show(b)) };
    }
    if (v.ask === "whole") {
      const a = part(), b = p();
      if (b === 0) problem("0% of a number is always 0, so the number can't be found. Write another percentage.");
      const r = (a / b) * 100;
      return { big: { label: `${show(a)} is ${show(b)}% of`, value: show(r), note: noted(`${show(a)} / ${show(b)} × 100`, r) }, picture: bar(`${show(a)} of ${show(r)}`, Math.min(4, b / 100), `${show(b)}% = ${show(a)}`, show(r)) };
    }
    if (v.ask === "change") {
      const a = need(v.from, "Write the number before, for example 200."), b = need(v.to, "Write the number after, for example 250.");
      if (a === 0) problem("From zero there is no percentage: nothing can be so many times larger than nothing.");
      const r = ((b - a) / Math.abs(a)) * 100;
      return { big: { label: r < 0 ? "A decrease of" : r > 0 ? "An increase of" : "No change", value: `${show(Math.abs(r), 8)}%`, note: noted(`(${show(b)} - ${show(a)}) / ${show(Math.abs(a))} × 100`, r, 8), copy: show(r, 8) }, picture: twoBars(a, b, `Before ${show(a)}`, `After ${show(b)}`), rows: [["Difference", show(b - a)], ["Times as much", show(b / a, 6)], ["Way back", percent(b === 0 ? 0 : ((a - b) / Math.abs(b)) * 100), "from the second number to the first"]].slice(0, b === 0 ? 2 : 3) };
    }
    const a = all(), b = p(), d = (a * b) / 100, r = v.ask === "more" ? a + d : a - d;
    return { big: { label: `${show(a)} ${v.ask === "more" ? "plus" : "minus"} ${show(b)}%`, value: show(r), note: noted(`${show(b)}% are ${show(d)}`, r) }, picture: twoBars(a, r, `Before ${show(a)}`, `After ${show(r)}`) };
  },
};

/** The price going down: one bar for the label and one after every discount. */
function ticket(p, steps) {
  const bars = [["On the label", p], ...steps.map(([off, left]) => [`Minus ${fixed(off, 3)}%`, left])];
  return picture(bars.map(([name, v]) => `${name}: ${cash(v)}`).join(", "), bars.length * 46 - 6, (w) => bars.map(([name, v], i) => {
    const y = i * 46, long = Math.max(4, (v / p) * w), last = i === bars.length - 1, words = `${name}  ${cash(v)}`, inside = long > words.length * 8 + 28;
    return [rect(0, y, w, 40, "soft", { rx: 12 }), rect(0, y, long, 40, last ? "fill" : "tint", { rx: Math.min(12, long / 2) }), text(inside ? 14 : long + 12, y + 20.5, words, { anchor: "start", cls: inside && last ? "on" : "in" })];
  }));
}

export const discountCalculator = {
  kind: "form",
  fields: [
    { id: "price", label: "Price", type: "number", default: "79.90" },
    { id: "off", label: "Discount", type: "number", default: "30", unit: "%" },
    { id: "more", label: "Second discount", type: "number", default: "", placeholder: "none", unit: "%" },
    { id: "pieces", label: "Pieces", type: "number", default: "1" },
  ],
  compute({ price, off: to, more: tm, pieces: tp }) {
    const p = need(price, "Write the price on the label, for example 79.90.", { above: 0 }), limits = { min: 0, max: 100 }, off = need(to, "Write the discount from 0 to 100 percent, for example 30.", limits), more = maybe(tm, "Write the second discount from 0 to 100 percent, or leave it empty.", limits), pieces = maybe(tp, "Write how many pieces you buy, a whole number such as 1.", { min: 1, max: 1e6 }, 1);
    if (!Number.isInteger(pieces)) problem("Write how many pieces you buy, a whole number such as 1.");
    const one = cents(p * (1 - off / 100)), last = cents(one * (1 - more / 100)), all = (1 - (1 - off / 100) * (1 - more / 100)) * 100;
    return {
      big: { label: pieces > 1 ? `You pay for ${whole(pieces)}` : "You pay", value: cash(last * pieces), note: `you save ${cash((p - last) * pieces)}` },
      picture: ticket(p, [[off, one], more > 0 && [more, last]].filter(Boolean)),
      rows: [["You save", cash((p - last) * pieces), `${percent(all)} of the price`], pieces > 1 && ["One piece", cash(last)], ["Without the discount", cash(p * pieces)]].filter(Boolean),
      note: more > 0 && off > 0 ? `${fixed(off, 3)}% and then ${fixed(more, 3)}% are ${fixed(all, 2)}% together, not ${fixed(off + more, 3)}%: the second one is taken from the lower price.` : undefined,
    };
  },
};

export const addOrRemoveTax = {
  kind: "form",
  fields: [
    { id: "way", label: "What do you have?", type: "choice", wide: true, options: [["add", "Price without tax"], ["take", "Price with tax"]] },
    { id: "price", label: "Price", type: "number", default: "119" },
    { id: "rate", label: "Tax rate", type: "number", default: "19", unit: "%", hint: "Write the rate that counts where you are." },
  ],
  compute({ way, price, rate }) {
    const p = need(price, "Write the price, for example 119.", { min: 0 }), r = need(rate, "Write the tax rate, for example 19.", { min: 0, max: 1000 });
    const net = way === "add" ? p : cents(p / (1 + r / 100)), gross = way === "add" ? cents(p * (1 + r / 100)) : p, tax = gross - net;
    return {
      big: { label: way === "add" ? "With tax" : "Without tax", value: cash(way === "add" ? gross : net), note: `${cash(tax)} of it ${way === "add" ? "is" : "was"} tax` },
      picture: picture(`${cash(net)} without tax and ${cash(tax)} tax are ${cash(gross)}`, 84, (w) => { const a = gross ? Math.max(0.02, Math.min(1, net / gross)) * w : w, small = w - a < 74; return [rect(0, 26, w, 40, "soft", { rx: 12 }), rect(0, 26, a - (tax > 0 ? 3 : 0), 40, "fill", { rx: 12 }), text(14, 46.5, cash(net), { anchor: "start", cls: "on" }), tax > 0 && [text(small ? w : a + (w - a) / 2, small ? 12 : 46.5, `${small ? "tax " : ""}${cash(tax)}`, { anchor: small ? "end" : "middle", cls: small ? "t" : "in" })], text(w, 80, `${cash(gross)} with tax`, { anchor: "end", cls: "t2" })]; }),
      rows: [["Without tax", cash(net)], ["Tax", cash(tax)], ["With tax", cash(gross)]],
      note: way === "take" && r > 0 ? `The tax inside a price is ${percent((r / (100 + r)) * 100)} of it, not ${fixed(r, 3)}%.` : undefined,
    };
  },
};

export const ruleOfThree = {
  kind: "form",
  fields: [
    { id: "how", label: "When the first number grows", type: "choice", wide: true, options: [["more", "the second grows too"], ["less", "the second shrinks"]] },
    { id: "a", label: "This many", type: "number", default: "4", hint: "4 kilos, or 4 workers" },
    { id: "b", label: "go with this", type: "number", default: "10", hint: "cost 10, or need 10 days" },
    { id: "c", label: "What goes with", type: "number", default: "7" },
  ],
  compute({ how, ...v }) {
    const [a, b, c] = [["a", "4"], ["b", "10"], ["c", "7"]].map(([k, e]) => need(v[k], `Write three numbers above zero. One is missing, for example ${e}.`, { above: 0 }));
    const less = how === "less", r = less ? (a * b) / c : (b * c) / a, far = Math.max(a, c) * 1.25;
    return {
      big: { label: `${show(c)} goes with`, value: show(r), note: noted(less ? `${show(a)} × ${show(b)} / ${show(c)}` : `${show(b)} / ${show(a)} × ${show(c)}`, r) },
      picture: graph({ label: `A ${less ? "falling curve" : "straight line"} through ${show(a)}, ${show(b)} and ${show(c)}, ${show(r)}`, height: 250, x: [less ? Math.min(a, c) * 0.4 : 0, far], zero: true, y: less ? [0, Math.max(b, r) * 1.5] : undefined, series: [{ f: (x) => (less ? (a * b) / x : (b / a) * x) }], marks: [{ x: a, y: b, label: `${show(a, 4)} : ${show(b, 4)}`, side: less ? "right" : "left", hue: "var(--cat-eng)" }, { x: c, y: r, side: less ? "right" : "left", label: `${show(c, 4)} : ${show(r, 4)}` }] }),
      rows: [["For 1", show(less ? a * b : b / a)], [less ? "First × second" : "Second / first", show(less ? a * b : b / a), "stays the same all the time"]].slice(1),
    };
  },
};

export const ratioCalculator = {
  kind: "form",
  fields: [
    { id: "ratio", label: "Ratio", type: "text", default: "1920:1080", wide: true, hint: "Two or more numbers, such as 1920:1080 or 1.5 : 2 : 4" },
    { id: "first", label: "Make the first number", type: "number", default: "1280", placeholder: "for example 1280" },
    { id: "total", label: "Share out an amount", type: "number", default: "100", placeholder: "for example 500" },
  ],
  compute({ ratio, first, total }) {
    const parts = String(ratio).split(/[:;]|\bto\b|(?<=\d)\s+(?=\d)/).map((s) => s.trim()).filter(Boolean), qs = parts.map((s) => parseQ(s));
    if (qs.length < 2 || qs.length > 12 || qs.some((q) => !q || q.n <= 0n)) problem("Write two or more numbers above zero with a colon between them, for example 16:9.");
    const d = qs.reduce((m, q) => (m * q.d) / gcd(m, q.d), 1n), ints = qs.map((q) => (q.n * d) / q.d), g = ints.reduce(gcd), low = ints.map((n) => n / g);
    const sum = low.reduce((a, b) => a + b, 0n), names = low.map((_, i) => `Part ${i + 1}`), nums = low.map(Number);
    const rows = [["As 1 to", low.slice(1).map((n) => show(toNumber(Q(n, low[0])), 8)).join(" : ")]];
    if (String(first).trim()) { const f = need(first, "Write the new first number, for example 1280.", { above: 0 }); rows.push([`With ${show(f)} first`, nums.map((n) => show((n / nums[0]) * f)).join(" : ")]); }
    let amount = 100, format = (v) => percent(v);
    if (String(total).trim()) { amount = need(total, "Write the amount to share out, for example 500.", { above: 0 }); format = (v) => show(v, 8); }
    return {
      big: { label: "In its simplest form", value: low.join(" : "), note: g > 1n || d > 1n ? `${d > 1n ? `everything times ${d}, ` : ""}divided by ${g}` : "it can't be made simpler" },
      chart: { kind: "parts", data: nums.map((n, i) => [`${names[i]}, ${low[i]} of ${sum}`, (n / Number(sum)) * amount]), format },
      rows,
    };
  },
};

// ── GST, with its two halves ───────────────────────────────────
export const gstCalculator = {
  kind: "form",
  fields: [
    { id: "way", label: "What do you have?", type: "choice", wide: true, options: [["add", "The price without GST"], ["take", "The price with GST in it"]] },
    { id: "price", label: "Price", type: "number", default: "1000" }, { id: "rate", label: "GST", type: "number", default: "18", unit: "%", hint: "5 and 18 are the usual ones" },
    { id: "where", label: "Sold", type: "choice", wide: true, options: [["in", "Within one state"], ["out", "To another state"]] }, { id: "n", label: "Pieces", type: "number", default: "1" }, { ...DIGITS, default: "india" },
  ],
  compute({ way, price: tp, rate: tr, where, n: tn, digits }) {
    const c = coins(digits), price = need(tp, "Write the price, for example 1000.", { min: 0, max: 1e13 }), rate = need(tr, "Write the rate in percent, for example 18.", { min: 0, max: 1000 }), n = need(tn, "Write how many pieces, for example 1.", { above: 0, max: 1e9 }), sum = price * n;
    const net = way === "take" ? cents(sum / (1 + rate / 100)) : cents(sum), half = where === "in", tax = way === "take" ? cents(sum) - net : half ? 2 * cents((net * rate) / 200) : cents((net * rate) / 100), all = net + tax;
    // an odd paisa can't be halved: then the first half has it
    const first = half ? cents(Math.ceil(tax * 50 - 1e-6) / 100) : 0;
    return {
      big: way === "take" ? { label: "Without GST", value: c.cash(net), note: `${c.cash(tax)} of the price is GST` } : { label: "With GST", value: c.cash(all), note: `${c.cash(tax)} of it is GST` },
      chart: { kind: "parts", data: [["Goods", net], ...(half ? [["CGST", first], ["SGST", tax - first]] : [["IGST", tax]])].filter(([, v]) => v > 0), format: c.cash },
      rows: [["Taxable value", c.cash(net)], ...(half ? [[`CGST ${fixed(rate / 2, 3)}%`, c.cash(first), "goes to the centre"], [`SGST ${fixed(rate / 2, 3)}%`, c.cash(tax - first), "goes to the state"]] : [[`IGST ${fixed(rate, 3)}%`, c.cash(tax)]]), ["Total", c.cash(all), c.words(all) || undefined]],
      table: { head: ["Rate", "GST", way === "take" ? "Without GST" : "With GST"], rows: [3, 5, 18, 40, 12, 28].map((r) => { const t = way === "take" ? sum - sum / (1 + r / 100) : (sum * r) / 100; return [`${r}%${r === 3 ? ", gold" : r === 12 || r === 28 ? ", older bills" : ""}`, c.cash(t), c.cash(way === "take" ? sum - t : sum + t)]; }), file: "gst.csv" },
      note: "Since 22 September 2025 most goods and services have 5% or 18%, and a few 40%. 12% and 28% were common before. Look up the rate of yours, it can change.",
    };
  },
};
