// Is it worth it, and how long does the money last?
import { problem } from "../../problem.js";
import { ask, cash, pct, some, whole } from "./ask.js";

const n = (id, label, value, o = {}) => ({ id, label, type: "number", default: value, ...o });

export const breakEven = {
  kind: "form",
  fields: [n("fixed", "Fixed costs", "4800", { hint: "Rent, wages: paid even if you sell nothing" }), n("price", "Price for each", "24"), n("each", "Cost of each", "9.50", { hint: "Material, packing, fees" }), n("plan", "You expect to sell", "420")],
  compute({ fixed, price, each, plan }) {
    const f = ask(fixed, "Write the fixed costs, for example 4800.", { least: 0 }), p = ask(price, "Write the price for each piece, for example 24.", { least: 0.000001 }), c = ask(each, "Write what each piece costs you, for example 9.50.", { least: 0 }), q = ask(plan, "Write how many you expect to sell, or leave it empty.", { least: 0, empty: 0 });
    const left = p - c;
    if (left <= 0) problem(`Each piece costs ${cash(c)} and brings ${cash(p)}, so more sales never cover the fixed costs. The price has to be above ${cash(c)}.`);
    const exact = f / left, units = Math.ceil(exact - 1e-9), profit = q * left - f, top = Math.max(units * 1.8, q * 1.15, 10);
    return {
      big: { label: "Even from", value: some(units, "piece"), note: `${cash(units * p)} in sales` },
      stats: [["Each piece leaves", cash(left)], ...(q ? [[`Result with ${whole(q)}`, cash(profit)], ["Room before a loss", q > units ? pct((100 * (q - exact)) / q, 1) : "none"]] : [])],
      chart: { kind: "line", series: [{ label: "Sales", data: [[0, 0], [top / 2, (top / 2) * p], [top, top * p]] }, { label: "All costs", data: [[0, f], [top / 2, f + (top / 2) * c], [top, f + top * c]] }], xLabel: "pieces", format: cash, marks: units && units <= top ? [[exact, exact * p, `Even with ${whole(units)}`]] : [] },
      note: q && profit < 0 ? `With ${whole(q)} pieces ${cash(-profit)} are missing. Even would be a price of ${cash(f / q + c)}, or fixed costs of ${cash(q * left)}.` : undefined,
    };
  },
};

/** Today and that many months. The 31st stays in its month, and half a month counts. */
export function later(months, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth() + Math.floor(months), 1), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(from.getDate(), days) + Math.floor((months % 1) * days));
  return d;
}

export const runwayCalculator = {
  kind: "form",
  fields: [n("cash", "Money in the bank", "180000"), n("out", "Costs in a month", "24000"), n("in", "Income in a month", "9000"), n("growth", "Income grows each month", "4", { unit: "%" }), n("more", "Costs grow each month", "0.5", { unit: "%" })],
  compute(v) {
    const start = ask(v.cash, "Write how much money there is, for example 180000.", { least: 0 }), out = ask(v.out, "Write the costs in a month, for example 24000.", { least: 0 }), inn = ask(v.in, "Write the income in a month, or leave it empty.", { least: 0, empty: 0 });
    const g = ask(v.growth, "Write the growth in percent, from -100 to 100, or leave it empty.", { least: -100, most: 100, empty: 0 }) / 100, m = ask(v.more, "Write the growth in percent, from -100 to 100, or leave it empty.", { least: -100, most: 100, empty: 0 }) / 100;
    const points = [[0, start]];
    let money = start, i = inn, o = out, end = null, even = inn >= out ? 0 : null, low = start;
    for (let k = 1; k <= 120; k++) {
      const change = i - o;
      if (even === null && change >= 0) even = k;
      if (money + change < 0 && end === null) { end = k - 1 + money / -change; points.push([Math.round(end * 10) / 10, 0]); break; }
      money += change; low = Math.min(low, money); points.push([k, money]);
      i *= 1 + g; o *= 1 + m;
    }
    const shown = end === null ? points.slice(0, Math.max(25, Math.min(points.length, (even ?? 24) + 13))) : points;
    const when = end === null ? null : later(end);
    return {
      big: end === null ? { label: "The money lasts", value: "Over 10 years", note: even ? `from month ${even} on more comes in than goes out, and the lowest point is ${cash(low)}` : "more comes in than goes out" } : { label: "The money lasts", value: some(Math.floor(end * 10) / 10, "month"), note: `until about ${when.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}` },
      stats: [["Missing each month now", cash(Math.max(0, out - inn))], ["Costs covered", out ? pct((100 * inn) / out, 0) : "all"], ...(even ? [["Even from", `month ${even}`]] : [])],
      chart: { kind: "line", data: shown, xLabel: "months", format: cash },
      note: end !== null && end < 6 ? "Less than six months: finding new money usually takes longer than that." : undefined,
    };
  },
};

export const growthRate = {
  kind: "form",
  fields: [
    { id: "how", label: "I have", type: "choice", options: [["two", "The first and the last value"], ["row", "All values"]], wide: true },
    n("from", "First value", "12000", { when: (v) => v.how === "two" }), n("to", "Last value", "31000", { when: (v) => v.how === "two" }), n("time", "Periods between them", "5", { when: (v) => v.how === "two", hint: "2021 to 2026 are 5 years" }),
    { id: "row", label: "Values, oldest first", type: "area", rows: 5, default: "1200\n1310\n1290\n1480\n1655\n1870", when: (v) => v.how === "row", hint: "One on each line, or with spaces between them" },
    { id: "unit", label: "Each period is a", type: "choice", options: [["year", "Year"], ["quarter", "Quarter"], ["month", "Month"], ["week", "Week"]], default: "year" },
  ],
  compute({ how, from, to, time, row, unit }) {
    const list = how === "row" ? row.split(/[\s;]+/).filter(Boolean).map((s) => ask(s, `I can't read "${s.slice(0, 20)}" as a number.`)) : null;
    if (list && list.length < 2) problem("Write at least two values.");
    if (list && list.length > 1000) problem("1,000 values are the most.");
    const a = list ? list[0] : ask(from, "Write the first value, for example 12000."), b = list ? list.at(-1) : ask(to, "Write the last value, for example 31000."), t = list ? list.length - 1 : ask(time, "Write how many periods lie between them, for example 5.", { least: 0.01, most: 10000 });
    if (a <= 0 || b <= 0) problem("A steady growth rate only exists between two values above zero.");
    const rate = (b / a) ** (1 / t) - 1, yearly = (1 + rate) ** { year: 1, quarter: 4, month: 12, week: 365.25 / 7 }[unit] - 1;
    const n2 = Math.min(200, Math.max(2, Math.ceil(t))), smooth = Array.from({ length: n2 + 1 }, (_, i) => [(t * i) / n2, a * (1 + rate) ** ((t * i) / n2)]);
    return {
      big: { label: `Growth each ${unit}`, value: pct(rate * 100), note: `${pct((b / a - 1) * 100)} altogether, ${cash(b / a)} times as much` },
      stats: [...(unit === "year" ? [] : [["In a year at this pace", yearly < 1e6 ? pct(yearly * 100, 1) : "over a million times"]]), [rate >= 0 ? "Doubles in" : "Halves in", rate ? some(Math.round((Math.log(rate > 0 ? 2 : 0.5) / Math.log(1 + rate)) * 10) / 10, unit) : "never"], [`Next ${unit}`, cash(b * (1 + rate))]],
      chart: { kind: "line", series: list ? [{ label: "Yours", data: list.map((y, i) => [i, y]) }, { label: "Steady", data: smooth }] : [{ label: "Steady", data: smooth }], xLabel: `${unit}s`, format: cash },
      ...(list ? { table: { head: [unit[0].toUpperCase() + unit.slice(1), "Value", "Change"], rows: list.map((y, i) => [String(i + 1), cash(y), i && list[i - 1] ? pct((y / list[i - 1] - 1) * 100) : ""]), file: "growth.csv" } } : {}),
    };
  },
};

export const customerValue = {
  kind: "form",
  fields: [n("pays", "A customer pays each month", "49"), n("margin", "What is left of it", "78", { unit: "%", hint: "After hosting, support, material" }), n("churn", "Customers lost each month", "3.5", { unit: "%" }), n("spent", "Marketing and sales in a month", "12000"), n("won", "New customers from it", "85")],
  compute(v) {
    const pays = ask(v.pays, "Write what a customer pays in a month, for example 49.", { least: 0 }), m = ask(v.margin, "Write what is left in percent, from 0 to 100.", { least: 0, most: 100 }) / 100, c = ask(v.churn, "Write how many of 100 customers leave in a month: more than 0, at most 100.", { least: 0.0001, most: 100 }) / 100;
    const spent = ask(v.spent, "Write what you spend on finding customers, or leave it empty.", { least: 0, empty: 0 }), won = ask(v.won, "Write how many new customers that brings, or leave it empty.", { least: 0, empty: 0 });
    const each = pays * m, value = each / c, cost = won ? spent / won : 0, ratio = cost ? value / cost : 0;
    // the month in which the ones that are still there have brought back the cost of all; some leave before they do
    const back = value > cost && cost ? (c === 1 ? 1 : Math.log(1 - (cost * c) / each) / Math.log(1 - c)) : null, span = Math.min(60, Math.max(12, Math.ceil((back ?? 12) * 2.2)));
    // what one customer has brought after k months, with the chance that he is still there
    const line = Array.from({ length: span + 1 }, (_, k) => [k, each * ((1 - (1 - c) ** k) / c) - cost]);
    return {
      big: { label: "A customer brings", value: cash(value), note: `over ${some(Math.round(10 / c) / 10, "month")} on average` },
      stats: [...(cost ? [["Costs to win one", cash(cost)], ["Value to cost", `${ratio.toFixed(1)} : 1`], ["Paid back after", back === null ? "never" : some(Math.ceil(back * 10 - 1e-9) / 10, "month")]] : []), ["Left each month", cash(each)]],
      chart: { kind: "line", data: line, xLabel: "months", format: cash, marks: back !== null && back <= span ? [[back, 0, "Paid back"]] : [] },
      note: cost ? (ratio < 1 ? "Winning a customer costs more than the customer ever brings." : ratio < 3 ? "Many aim for 3 : 1 or more. The quickest lever is usually losing fewer customers." : "Above 3 : 1. If that is stable, there may be room to spend more on finding customers.") : undefined,
    };
  },
};

export const mrrForecast = {
  kind: "form",
  fields: [n("now", "Monthly income now", "18000", { hint: "From subscriptions" }), n("fresh", "From new customers each month", "2100"), n("grow", "New income grows each month", "3", { unit: "%" }), n("churn", "Lost each month", "2.8", { unit: "%", hint: "Cancelled or paying less" }), n("up", "Gained from existing customers", "1.2", { unit: "%" }), { id: "months", label: "Look ahead", type: "slider", min: 3, max: 60, default: 24, unit: " months" }],
  compute(v) {
    const now = ask(v.now, "Write the income of one month, for example 18000.", { least: 0 }), fresh = ask(v.fresh, "Write the income from new customers in a month, or leave it empty.", { least: 0, empty: 0 }), g = ask(v.grow, "Write the growth in percent, from -100 to 100.", { least: -100, most: 100, empty: 0 }) / 100, c = ask(v.churn, "Write what is lost in percent, from 0 to 100.", { least: 0, most: 100, empty: 0 }) / 100, u = ask(v.up, "Write what is gained in percent, from 0 to 100.", { least: 0, most: 100, empty: 0 }) / 100;
    let x = now, add = fresh, sum = 0;
    const rows = [[0, now, 0, 0, 0]];
    for (let k = 1; k <= v.months; k++) { const lost = x * c, more = x * u; x += add + more - lost; sum += x; rows.push([k, x, add, more, lost]); add *= 1 + g; }
    const top = c > u && !g ? fresh / (c - u) : null;
    return {
      big: { label: `Monthly income in ${some(v.months, "month")}`, value: cash(x), note: `${cash(x * 12)} as a year, ${now ? `${(x / now).toFixed(1)} times today's` : "from nothing"}` },
      stats: [["Taken in until then", cash(sum)], ["Kept from existing customers", pct((1 + u - c) * 100, 1)], ...(top ? [["It levels off at", cash(top)]] : [])],
      chart: { kind: "line", data: rows.map((r) => [r[0], r[1]]), xLabel: "months", format: cash },
      table: { head: ["Month", "Income", "New", "More", "Lost"], rows: rows.map((r) => [String(r[0]), ...r.slice(1).map((y) => cash(y))]), file: "forecast.csv" },
    };
  },
};

// ── A/B test ──────────────────────────────────────────────────
/** The area under the normal curve up to z (West 2005, good to 14 digits). */
export function normal(z) {
  const x = Math.abs(z);
  let c;
  if (x > 37) c = 0; else {
    const e = Math.exp((-x * x) / 2);
    if (x < 7.07106781186547) c = (e * ((((((0.0352624965998911 * x + 0.700383064443688) * x + 6.37396220353165) * x + 33.912866078383) * x + 112.079291497871) * x + 221.213596169931) * x + 220.206867912376)) / (((((((0.0883883476483184 * x + 1.75566716318264) * x + 16.064177579207) * x + 86.7807322029461) * x + 296.564248779674) * x + 637.333633378831) * x + 793.826512519948) * x + 440.413735824752);
    else c = e / (x + 1 / (x + 2 / (x + 3 / (x + 4 / (x + 0.65))))) / 2.506628274631;
  }
  return z > 0 ? 1 - c : c;
}
const Z = { 90: 1.6448536269514722, 95: 1.959963984540054, 99: 2.5758293035489004 };
export const abTest = {
  kind: "form",
  fields: [
    n("na", "A: visitors", "4820"), n("ca", "A: did it", "386", { hint: "Bought, signed up, clicked" }), n("nb", "B: visitors", "4790"), n("cb", "B: did it", "451"),
    { id: "sure", label: "How sure do you want to be", type: "choice", options: [["90", "90%"], ["95", "95%"], ["99", "99%"]], default: "95", wide: true },
  ],
  compute(v) {
    const count = (x, what) => { const k = ask(x, `Write ${what} as a whole number.`, { least: 0, most: 1e12 }); if (k % 1) problem(`Write ${what} as a whole number.`); return k; };
    const na = count(v.na, "the visitors of A"), nb = count(v.nb, "the visitors of B"), ca = count(v.ca, "how many of A did it"), cb = count(v.cb, "how many of B did it");
    if (na < 2 || nb < 2) problem("Each side needs at least two visitors.");
    if (ca > na || cb > nb) problem("More people did it than were there. Look at the numbers again.");
    const pa = ca / na, pb = cb / nb, all = (ca + cb) / (na + nb), se = Math.sqrt(all * (1 - all) * (1 / na + 1 / nb)), z = se ? (pb - pa) / se : 0, p = se ? 2 * normal(-Math.abs(z)) : 1;
    const spread = Math.sqrt((pa * (1 - pa)) / na + (pb * (1 - pb)) / nb) * Z[v.sure], d = pb - pa, yes = p < 1 - v.sure / 100, few = Math.min(ca, cb, na - ca, nb - cb) < 5;
    // visitors for each side to see a difference of this size with a power of 80%
    const need = d ? Math.ceil((Z[v.sure] * Math.sqrt(2 * all * (1 - all)) + 0.8416212335729143 * Math.sqrt(pa * (1 - pa) + pb * (1 - pb))) ** 2 / (d * d)) : null;
    return {
      big: { label: yes ? (d > 0 ? "B is better" : "A is better") : "Not decided yet", value: p < 0.0001 ? "p < 0.0001" : `p = ${p.toFixed(4)}`, note: `${pa ? `B did ${pct(Math.abs((pb / pa - 1) * 100), 1)} ${d >= 0 ? "more" : "less"} than A. ` : ""}If both were the same, a difference this large would turn up ${p > 0.995 ? "nearly always" : p < 0.0001 ? "less than once in 10,000 tests" : `in ${pct(p * 100, p < 0.01 ? 2 : 1)} of all tests`}.` },
      chart: { kind: "bars", data: [["A", pa * 100], ["B", pb * 100]], format: (x) => pct(x) },
      stats: [["Difference", `${d >= 0 ? "+" : ""}${pct(d * 100)} points`], [`Between, with ${v.sure}%`, `${pct((d - spread) * 100)} and ${pct((d + spread) * 100)}`], ["z", z.toFixed(3)], ...(need && !yes ? [["Visitors needed on each side", whole(need)]] : [])],
      note: few ? "Fewer than five on one side: this test is not reliable with so little. Collect more first." : yes ? "Decide on the number of visitors before you start. Stopping as soon as it looks good makes luck look like proof." : "That does not mean that both are the same, only that these numbers can't tell them apart.",
    };
  },
};

// ── Return ────────────────────────────────────────────────────
const valueAt = (flows, r) => flows.reduce((s, x, t) => s + x / (1 + r) ** t, 0);
/** The rate at which the flows are worth nothing. Null when there is none, or more than one. */
export function irr(flows) {
  const turns = flows.filter((x) => x).reduce((k, x, i, l) => k + (i && x > 0 !== l[i - 1] > 0 ? 1 : 0), 0);
  if (turns !== 1) return null;
  let lo = -0.9999, hi = 1;
  const sign = Math.sign(valueAt(flows, lo));
  while (Math.sign(valueAt(flows, hi)) === sign) { hi *= 4; if (hi > 1e9) return null; }
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (Math.sign(valueAt(flows, m)) === sign) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const returnOnInvestment = {
  kind: "form",
  fields: [
    n("cost", "You put in", "12000"), { id: "flows", label: "It brings, year after year", type: "area", rows: 5, default: "2500\n3800\n4200\n4200\n3000", hint: "One year on each line. Minus for a year that costs money." },
    n("rate", "Your money could earn elsewhere", "5", { unit: "%", hint: "In a year, for comparing" }),
  ],
  compute({ cost, flows, rate }) {
    const c = ask(cost, "Write what you put in, for example 12000.", { least: 0.01 }), list = flows.split(/[\s;]+/).filter(Boolean).map((s) => ask(s, `I can't read "${s.slice(0, 20)}". Write one amount on each line.`)), r = ask(rate, "Write a rate in percent, from 0 to 100, or leave it empty.", { least: 0, most: 100, empty: 0 }) / 100;
    if (!list.length) problem("Write what it brings in at least one year.");
    if (list.length > 60) problem("60 years are the most.");
    const all = [-c, ...list], back = list.reduce((a, b) => a + b, 0), npv = valueAt(all, r), inner = irr(all);
    const payback = (at) => { let s = -c; for (const [i, x] of list.entries()) { const y = x / (1 + at) ** (i + 1); if (s < 0 && s + y >= 0) return i + -s / y; s += y; } return null; };
    let run = 0, sum = 0;
    const line = [], today = [];
    all.forEach((x, t) => { run += x; sum += x / (1 + r) ** t; line.push([t, run]); today.push([t, sum]); });
    const p = payback(0), say = (x) => (x === null ? "not in this time" : some(Math.ceil(x * 10 - 1e-9) / 10, "year"));
    return {
      big: { label: "Return", value: pct(((back - c) / c) * 100, 1), note: `${cash(back)} back for ${cash(c)}, ${cash(Math.abs(back - c))} ${back >= c ? "more" : "less"} than you put in` },
      stats: [["Money back after", say(p)], ["A year (IRR)", inner === null ? "none" : pct(inner * 100)], ["Worth today (NPV)", cash(npv)], ...(r ? [[`Back after, at ${pct(r * 100)}`, say(payback(r))]] : [])],
      chart: { kind: "line", series: [{ label: "Balance", data: line }, ...(r ? [{ label: `At ${pct(r * 100)}`, data: today }] : [])], xLabel: "years", format: cash },
      note: npv >= 0 ? undefined : `Left at ${pct(r * 100)} a year somewhere else, the money would bring more.`,
    };
  },
};
