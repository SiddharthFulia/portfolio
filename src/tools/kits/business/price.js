// What to ask for something: margins, discounts, steps, hourly rates.
import { problem } from "../../problem.js";
import { ask, cash, pct, some, steps, whole } from "./ask.js";

const n = (id, label, value, o = {}) => ({ id, label, type: "number", default: value, ...o });

export const marginAndMarkup = {
  kind: "form",
  fields: [
    { id: "know", label: "I know", type: "choice", wide: true, options: [["price", "Cost and price"], ["margin", "Cost and margin"], ["markup", "Cost and markup"], ["cost", "Price and margin"]] },
    n("cost", "Cost", "48", { when: (v) => v.know !== "cost" }), n("price", "Selling price", "80", { when: (v) => ["price", "cost"].includes(v.know) }),
    n("margin", "Margin", "40", { unit: "%", when: (v) => ["margin", "cost"].includes(v.know) }), n("markup", "Markup", "60", { unit: "%", when: (v) => v.know === "markup" }),
    n("units", "Pieces sold", "100", { hint: "For the profit altogether" }),
  ],
  compute(v) {
    const m = () => { const x = ask(v.margin, "The margin is a part of the price, so it is less than 100, for example 40."); if (x >= 100) problem("A margin of 100% would mean that it costs you nothing. Write less than 100."); return x / 100; };
    let cost, price;
    if (v.know === "cost") { price = ask(v.price, "Write the selling price, for example 80.", { least: 1e-9 }); cost = price * (1 - m()); } else {
      cost = ask(v.cost, "Write what it costs you, for example 48.", { least: 0 });
      if (v.know === "price") price = ask(v.price, "Write the selling price, for example 80.", { least: 1e-9 });
      if (v.know === "margin") price = cost / (1 - m());
      if (v.know === "markup") price = cost * (1 + ask(v.markup, "Write the markup in percent, for example 60.", { least: -99.99 }) / 100);
    }
    const units = ask(v.units, "Write how many you sell, or leave it empty.", { least: 0, empty: 0 }), profit = price - cost, margin = price ? (profit / price) * 100 : 0;
    const big = { price: { label: "Margin", value: pct(margin), note: cost ? `the same as a markup of ${pct((profit / cost) * 100)}` : "it costs you nothing" }, cost: { label: "It may cost you", value: cash(cost) } }[v.know] ?? { label: "Selling price", value: cash(price) };
    return {
      big,
      stats: [["Profit on each", cash(profit)], ["Margin", pct(margin)], ["Markup", cost ? pct((profit / cost) * 100) : "none"], ...(units ? [[`Profit on ${whole(units)}`, cash(profit * units)]] : [])],
      chart: profit >= 0 ? { kind: "parts", data: [["Cost", cost], ["Profit", profit]], format: cash } : { kind: "bars", data: [["Cost", cost], ["Price", price], ["Profit", profit]], format: cash },
      note: profit < 0 ? "At this price every sale loses money." : "Margin is the profit as a part of the price, markup is the profit as a part of the cost.",
    };
  },
};

export const discountsInARow = {
  kind: "form",
  fields: [n("price", "Price", "250"), { id: "list", label: "Discounts, one after the other", type: "text", default: "20, 10, 5", hint: "In percent, with a comma or a space between them", wide: true }, n("tax", "Tax on top at the end", "", { unit: "%", placeholder: "0" })],
  compute({ price, list, tax }) {
    const start = ask(price, "Write the price before any discount, for example 250.", { least: 1e-9 });
    const all = list.split(/[;\s+]+|,\s+|,(?=\d+(?:\s*,|$))/).filter(Boolean).map((s) => ask(s, `I can't read "${s.slice(0, 20)}". Write the discounts like 20, 10, 5.`, { least: 0, most: 100 }));
    if (!all.length) problem("Write at least one discount, for example 20.");
    if (all.length > 20) problem("20 discounts in a row are the most.");
    let now = start;
    const chain = all.map((d) => { now *= 1 - d / 100; return [`- ${pct(d)}`, now]; });
    const add = ask(tax, "Write the tax in percent, or leave it empty.", { least: 0, most: 1000, empty: 0 }), end = now * (1 + add / 100);
    return {
      big: { label: add ? "To pay with tax" : "To pay", value: cash(end), note: `all of them together are one discount of ${pct(100 * (1 - now / start))}, not ${pct(all.reduce((a, b) => a + b, 0))}` },
      chart: { kind: "bars", data: [["Price", start], ...chain, ...(add ? [[`+ ${pct(add)} tax`, end]] : [])], format: cash },
      stats: [["You save", cash(start - now)], ["Order", "makes no difference"]],
    };
  },
};

export const commissionCalculator = {
  kind: "form",
  fields: [
    n("sales", "Sales", "32000"), n("base", "Fixed pay", "1500", { hint: "Paid in any case" }),
    { id: "steps", label: "Commission from", hint: "One step on each line: sales from, percent", type: "area", rows: 4, default: "0: 4%\n10000: 6%\n25000: 9%" },
    { id: "how", label: "A higher rate counts for", type: "choice", options: [["part", "The part above the step"], ["all", "All sales"]], wide: true },
  ],
  compute({ sales, base, steps: text, how }) {
    const s = ask(sales, "Write the sales, for example 32000.", { least: 0 }), fix = ask(base, "Write the fixed pay, or leave it empty.", { least: 0, empty: 0 }), list = steps(text, "10000: 6%");
    const at = (x) => (how === "all" ? (x * (list.filter(([from]) => from <= x).at(-1)?.[1] ?? 0)) / 100 : list.reduce((t, [from, rate], i) => t + (Math.max(0, Math.min(x, list[i + 1]?.[0] ?? Infinity) - from) * rate) / 100, 0));
    const got = at(s), top = Math.max(s * 1.4, list.at(-1)[0] * 1.3, 1), next = list.find(([from]) => from > s);
    const table = how === "part" ? list.map(([from, rate], i) => { const part = Math.max(0, Math.min(s, list[i + 1]?.[0] ?? Infinity) - from); return [`from ${whole(from)}`, pct(rate), cash(part), cash((part * rate) / 100)]; }) : null;
    return {
      big: { label: "Commission", value: cash(got), note: s ? `${pct((got / s) * 100)} of all sales` : undefined },
      stats: [["With fixed pay", cash(got + fix)], ...(next ? [["To the next step", cash(next[0] - s)]] : [])],
      ...(table ? { table: { head: ["Step", "Rate", "Sales in it", "Commission"], rows: table, file: "commission.csv" } } : {}),
      chart: { kind: "line", data: Array.from({ length: 81 }, (_, i) => [(top * i) / 80, at((top * i) / 80)]), xLabel: "sales", format: cash },
    };
  },
};

export const quantityPrices = {
  kind: "form",
  fields: [
    n("qty", "How many", "95"), { id: "steps", label: "Price for each, from how many", type: "area", rows: 4, default: "1: 10\n50: 9\n100: 8", hint: "One step on each line: pieces from, price for each" },
    { id: "how", label: "The lower price counts for", type: "choice", options: [["all", "All pieces"], ["part", "The pieces above the step"]], wide: true },
  ],
  compute({ qty, steps: text, how }) {
    const q = ask(qty, "Write how many pieces, for example 95.", { least: 0, most: 1e12 }), list = steps(text, "50: 9");
    if (q < list[0][0]) problem(`The smallest step starts at ${whole(list[0][0])} pieces. Order at least that many, or add a step that starts at 1.`);
    const at = (x) => (how === "all" ? x * (list.filter(([from]) => from <= x).at(-1)?.[1] ?? list[0][1]) : list.reduce((t, [from, price], i) => t + Math.max(0, Math.min(x, (list[i + 1]?.[0] ?? Infinity) - 1) - (i ? from - 1 : 0)) * price, 0));
    const sum = at(q), better = how === "all" ? list.find(([from, price]) => from > q && from * price < sum) : null, top = Math.max(q * 1.4, list.at(-1)[0] * 1.4, 2);
    return {
      big: { label: "Together", value: cash(sum), note: q ? `${cash(sum / q)} for each` : undefined },
      note: better ? `Ordering ${whole(better[0])} instead costs ${cash(better[0] * better[1])}, which is ${cash(sum - better[0] * better[1])} less for ${some(better[0] - q, "piece more", "pieces more")}.` : undefined,
      table: { head: ["Pieces", "Together", "For each"], rows: [...new Set([...list.map(([f]) => f || 1), q].filter(Boolean))].sort((a, b) => a - b).map((x) => [whole(x), cash(at(x)), cash(at(x) / x)]), file: "prices.csv" },
      chart: { kind: "line", data: [...Array.from({ length: 41 }, (_, i) => (top * i) / 40), ...list.flatMap(([f]) => (f > 1 ? [f - 1e-6, f] : []))].sort((a, b) => a - b).map((x) => [x, at(x)]), xLabel: "pieces", format: cash },
    };
  },
};

export const freelanceRate = {
  kind: "form",
  fields: [
    n("net", "You want to keep in a year", "42000", { hint: "After taxes and costs" }), n("tax", "Taxes and insurance", "32", { unit: "%", hint: "As a part of your profit" }), n("costs", "Costs in a year", "7200", { hint: "Tools, rent, travel, accountant" }),
    { id: "off", label: "Weeks without work", type: "slider", min: 0, max: 26, default: 8, unit: " weeks" }, { id: "days", label: "Days in a week", type: "slider", min: 1, max: 7, step: 0.5, default: 5 }, { id: "hours", label: "Hours a day you can bill", type: "slider", min: 1, max: 12, step: 0.5, default: 5, unit: " h" },
  ],
  compute({ net, tax, costs, off, days, hours }) {
    const keep = ask(net, "Write what you want to keep in a year, for example 42000.", { least: 1 }), rate = ask(tax, "Write taxes and insurance in percent, less than 100, for example 32.", { least: 0, most: 99.9 }) / 100, cost = ask(costs, "Write your costs in a year, or leave it empty.", { least: 0, empty: 0 });
    const h = (52 - off) * days * hours, gross = keep / (1 - rate), all = gross + cost, each = all / h;
    return {
      big: { label: "Ask for each hour", value: cash(each), note: `${cash(each * hours)} a day, for ${whole(h)} hours you can bill in a year` },
      chart: { kind: "parts", data: [["For you", keep], ["Taxes and insurance", gross - keep], ["Costs", cost]].filter(([, x]) => x > 0), format: cash },
      stats: [["Turnover in a year", cash(all)], ["In a month", cash(all / 12)], ["Rate with 10% less work", cash(each / 0.9)]],
      note: "Tax on top of your invoices, such as VAT, is not part of this. Few people can bill more than five or six hours of a working day.",
    };
  },
};

export const projectPrice = {
  kind: "form",
  fields: [
    { id: "tasks", label: "Tasks and hours", hint: "One on each line. 8-12 means at best 8, at worst 12.", type: "area", rows: 7, default: "Talks and plan: 6\nDesign: 14-22\nBuilding: 30-48\nTests: 8-12\nHanding over: 4" },
    n("rate", "Your hourly rate", "65"), n("extra", "Things you buy", "240", { hint: "Licences, material, travel" }), { id: "spare", label: "For surprises", type: "slider", min: 0, max: 60, step: 5, default: 15, unit: "%" }, n("off", "Discount", "", { unit: "%", placeholder: "0" }),
  ],
  compute({ tasks, rate, extra, spare, off }) {
    const r = ask(rate, "Write what you ask for an hour, for example 65.", { least: 0.01 }), buy = ask(extra, "Write what you have to buy, or leave it empty.", { least: 0, empty: 0 }), less = ask(off, "Write the discount in percent, or leave it empty.", { least: 0, most: 100, empty: 0 }) / 100;
    const list = tasks.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = /^(.*?)[\s:;]+(\d+(?:[.,]\d+)?)(?:\s*(?:-|to)\s*(\d+(?:[.,]\d+)?))?\s*h?$/i.exec(l);
      if (!m) problem(`I can't find the hours in "${l.slice(0, 40)}". Write it like Design: 14-22.`);
      const lo = ask(m[2], ""), hi = m[3] ? ask(m[3], "") : lo;
      return [m[1].replace(/[:;]$/, "") || "Work", Math.min(lo, hi), Math.max(lo, hi)];
    });
    if (!list.length) problem("Write at least one task with its hours, like Design: 14-22.");
    if (list.length > 100) problem("100 tasks are the most.");
    const mid = ([, lo, hi]) => (lo + hi) / 2, sum = (f) => list.reduce((t, x) => t + f(x), 0), price = (h) => (h * (1 + spare / 100) * r + buy) * (1 - less);
    const h = sum(mid), all = price(h);
    return {
      big: { label: "Your price", value: cash(all), note: `between ${cash(price(sum((x) => x[1])))} if all goes well and ${cash(price(sum((x) => x[2])))} if nothing does` },
      chart: { kind: "bars", data: list.map((x) => [x[0], mid(x) * r]), format: cash },
      stats: [["Hours", `${h.toLocaleString("en-US", { maximumFractionDigits: 1 })}`], ["For surprises", cash((h * spare * r) / 100)], ["Bought", cash(buy)], ...(less ? [["Discount", `-${cash(all / (1 - less || 1) - all)}`]] : [])],
      note: "Tax on top is not part of it.",
    };
  },
};
