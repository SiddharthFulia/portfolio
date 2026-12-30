// Money that grows: interest on interest, monthly savings, and prices.
import { graph } from "./draw.js";
import { DIGITS, coins, local } from "./coins.js";
import { span } from "./loans.js";
import { fixed, maybe, need, percent, problem } from "./say.js";

const RATE = (label, d, hint) => ({ id: "rate", label, type: "number", default: d, unit: "%", hint });
const years = (v, most = 100) => { const y = need(v, "Write the years, for example 10.", { above: 0, max: most }); return Math.max(1, Math.round(y * 12)); };
const rateOf = (v) => need(v, "Write the interest for a year in percent, for example 7.", { min: -99, max: 1000 });
/** End of month balances with a monthly rate, a start and a saving that can grow every year. */
function grow({ start = 0, each = 0, i, n, early = false, step = 0 }) {
  const rows = [[0, start, start]]; let v = start, put = start, now = each;
  for (let m = 1; m <= n; m++) { if (m > 1 && (m - 1) % 12 === 0) now *= 1 + step / 100; if (early) v += now; v *= 1 + i; if (!early) v += now; put += now; rows.push([m, v, put]); }
  return rows;
}
const yearly = (rows, c, more = []) => { const at = rows.filter(([m], k) => m && (m % 12 === 0 || k === rows.length - 1)); return { head: ["Year", "Paid in", "Growth", "Together", ...more.map((x) => x[0])], rows: at.map(([m, v, put]) => [m % 12 ? fixed(m / 12, 2) : String(m / 12), c.cash(put, 0), c.cash(v - put, 0), c.cash(v, 0), ...more.map((x) => x[1](m, v))]), file: "growth.csv" }; };
const thin = (rows) => rows.filter((_, k) => k % Math.ceil(rows.length / 240) === 0 || k === rows.length - 1);
const hill = (rows, c, more = []) => { const t = thin(rows), n = rows.length - 1; return graph({ label: `It grows to ${c.or(rows.at(-1)[1])} in ${span(n)}, ${c.or(rows.at(-1)[2])} of it paid in`, height: 260, x: [0, n / 12], zero: true, ay: c.axis, fy: (v) => c.cash(v, 0), fx: (v) => `after ${span(Math.round(v * 12)) || "nothing"}:`, series: [{ data: t.map(([m, v]) => [m / 12, v]), label: "together", area: true }, { data: t.map(([m, , put]) => [m / 12, put]), label: "paid in", hue: "var(--cat-eng)" }, ...more] }); };
const safe = (v) => { if (!Number.isFinite(v) || Math.abs(v) > 1e18) problem("The result is larger than all the money there is. Use a lower rate or fewer years."); return v; };

const TIMES = [["1", "Every year"], ["2", "Every half year"], ["4", "Every quarter"], ["12", "Every month"], ["365", "Every day"]];
export const compoundInterest = {
  kind: "form",
  fields: [
    { id: "start", label: "You begin with", type: "number", default: local("10000", "100000") }, { id: "each", label: "And add each month", type: "number", default: local("100", "5000"), placeholder: "nothing" },
    RATE("Interest a year", local("6", "7")), { id: "years", label: "Years", type: "number", default: "20" }, { id: "times", label: "Interest is added", type: "choice", options: TIMES, list: true, default: "12", hint: "Fixed deposits in India add it every quarter" }, DIGITS,
  ],
  compute({ start: ts, each: te, rate: tr, years: ty, times, digits }) {
    const c = coins(digits), start = maybe(ts, "Write what you begin with, or leave it empty.", { min: 0, max: 1e12 }), each = maybe(te, "Write what you add each month, or leave it empty.", { min: 0, max: 1e10 }), rate = rateOf(tr), k = Number(times), n = years(ty), whole = 1 + rate / 100 / k;
    if (!start && !each) problem("Write what you begin with or what you add each month.");
    const i = Math.expm1((k / 12) * Math.log(whole)), rows = grow({ start, each, i, n }), [, v, put] = rows.at(-1), real = Math.expm1(12 * Math.log1p(i)) * 100, twice = rate > 0 ? Math.log(2) / Math.log1p(i) : 0;
    safe(v);
    return {
      big: { label: `After ${span(n)}`, value: c.cash(v), note: [c.words(v), `${c.or(v - put)} of it is interest`].filter(Boolean).join(", ") },
      picture: hill(rows, c),
      rows: [["Paid in", c.cash(put)], ["Interest", c.cash(v - put), put ? `${fixed((100 * (v - put)) / put, 1)}% of what you paid in` : undefined], ["Interest that counts", percent(real, 3), "a year, with interest on interest"], twice > 0 && ["Money doubles in", span(Math.ceil(twice)) || "a month"]].filter(Boolean),
      table: yearly(rows, c),
      note: "Money is added at the end of each month. Taxes and fees are not taken off. A bank that counts by the day or rounds each time can differ a little.",
    };
  },
};

export const sipCalculator = {
  kind: "form",
  fields: [
    { id: "each", label: "Each month", type: "number", default: "10000" }, RATE("Return a year you expect", "12", "Nobody can promise it. Try a lower one too."), { id: "years", label: "Years", type: "slider", min: 1, max: 40, default: 10 },
    { id: "step", label: "Raise it every year by", type: "slider", min: 0, max: 25, default: 0, unit: "%" }, { id: "prices", label: "Prices rise by", type: "slider", min: 0, max: 12, step: 0.5, default: 6, unit: "%", hint: "To see the sum in the money of today" }, { ...DIGITS, default: "india" },
  ],
  compute({ each: te, rate: tr, years: y, step, prices, digits }) {
    const c = coins(digits), each = need(te, "Write what you put in each month, for example 5000.", { above: 0, max: 1e10 }), rate = rateOf(tr), n = y * 12, i = rate / 1200, rows = grow({ each, i, n, early: true, step }), [, v, put] = rows.at(-1), low = grow({ each, i: (rate - 3) / 1200, n, early: true, step }).at(-1)[1], today = v / (1 + prices / 100) ** y;
    safe(v);
    return {
      big: { label: `After ${span(n)}`, value: c.cash(v, 0), note: [c.words(v), `you put in ${c.or(put)}`].filter(Boolean).join(", ") },
      picture: hill(rows, c),
      chart: v > put ? { kind: "parts", data: [["Put in", put], ["Gains", v - put]], format: (x) => c.cash(x, 0) } : undefined,
      rows: [["Put in", c.cash(put, 0)], ["Gains", c.cash(v - put, 0)], prices > 0 && ["In the money of today", c.cash(today, 0), `when prices rise ${prices}% a year`], ["With 3% less a year", c.cash(low, 0), c.words(low) || undefined], step > 0 && ["In the last year you put in", c.cash(each * (1 + step / 100) ** (y - 1), 0), "each month"]].filter(Boolean),
      table: yearly(rows, c),
      note: `An estimate with the same return every month, a twelfth of the yearly one. That is the custom of fund calculators, and with interest on interest it makes ${percent(Math.expm1(12 * Math.log1p(i)) * 100, 2)} a year. Funds go up and down, and fees and taxes come off. This is no advice.`,
    };
  },
};

export const savingsGoal = {
  kind: "form",
  fields: [
    { id: "ask", label: "What do you want to know?", type: "choice", wide: true, options: [["each", "How much each month"], ["time", "How long it takes"]] },
    { id: "goal", label: "You want", type: "number", default: local("15000", "1000000") }, { id: "start", label: "You have", type: "number", default: local("2000", "100000"), placeholder: "nothing" }, RATE("Interest a year", local("3", "6.5")),
    { id: "years", label: "In how many years", type: "number", default: "3", when: (v) => v.ask !== "time" }, { id: "each", label: "You save each month", type: "number", default: local("300", "15000"), when: (v) => v.ask === "time" }, DIGITS,
  ],
  compute({ ask, goal: tg, start: ts, rate: tr, years: ty, each: te, digits }) {
    const c = coins(digits), goal = need(tg, "Write how much you want to have, for example 15000.", { above: 0, max: 1e13 }), start = maybe(ts, "Write what you have already, or leave it empty.", { min: 0, max: 1e13 }), rate = need(tr, "Write the interest for a year in percent. Zero is fine.", { min: 0, max: 1000 }), i = rate / 1200;
    if (start >= goal) return { big: { label: "You have it already", value: c.cash(start), copy: false, note: `${c.cash(start - goal)} more than you want` } };
    let n, each;
    if (ask === "time") {
      each = need(te, "Write what you save each month, for example 300.", { min: 0, max: 1e12 });
      if (!each && (!i || !start)) problem("Without saving anything it never gets there. Write what you put away each month.");
      n = Math.ceil((i ? Math.log((goal * i + each) / (start * i + each)) / Math.log1p(i) : (goal - start) / each) - 1e-9);
      if (n > 2400) problem("That takes more than 200 years. Save a little more each month.");
    } else { n = years(ty); const f = (1 + i) ** n; each = Math.max(0, i ? ((goal - start * f) * i) / (f - 1) : (goal - start) / n); safe(each); }
    const up = Math.ceil(each * 100 - 1e-6) / 100, rows = grow({ start, each: ask === "time" ? each : up, i, n }), [, v, put] = rows.at(-1);
    return {
      big: ask === "time" ? { label: "You get there in", value: span(n), note: `with ${c.cash(each)} each month` } : { label: "Put away each month", value: c.cash(up), note: each ? `for ${span(n)}` : "what you have grows to it by itself" },
      picture: graph({ label: `The savings grow to ${c.or(v)}`, height: 240, x: [0, n / 12], y: [0, Math.max(goal, v) * 1.08], ay: c.axis, fy: (x) => c.cash(x, 0), fx: (x) => `after ${span(Math.round(x * 12)) || "nothing"}:`, series: [{ data: thin(rows).map(([m, x]) => [m / 12, x]), label: "saved", area: true }], lines: [{ y: goal, label: `goal ${c.or(goal)}`, hue: "var(--rose)" }] }),
      rows: [["You put in", c.cash(put - start)], ["Interest helps with", c.cash(Math.max(0, v - put))], ["At the end", c.cash(v)], ["That is each week", c.cash(((ask === "time" ? each : up) * 12) / 52)]],
      note: "Saved at the end of each month. Taxes on interest are not taken off, and a bank may round a little differently.",
    };
  },
};

export const inflationCalculator = {
  kind: "form",
  fields: [
    { id: "ask", label: "What do you want to know?", type: "choice", wide: true, options: [["price", "What it will cost"], ["worth", "What money will be worth"]] },
    { id: "sum", label: "Amount today", type: "number", default: local("1000", "100000") }, RATE("Prices rise a year by", local("4", "6"), "Look up the figure for your country"), { id: "years", label: "Years", type: "slider", min: 1, max: 60, default: 15 }, DIGITS,
  ],
  compute({ ask, sum: ts, rate: tr, years: y, digits }) {
    const c = coins(digits), sum = need(ts, "Write the amount, for example 1000.", { above: 0, max: 1e13 }), rate = need(tr, "Write how much prices rise in a year in percent, for example 4.", { above: -50, max: 1000 }), f = (k) => (1 + rate / 100) ** k, up = safe(sum * f(y)), down = sum / f(y), price = ask === "price";
    return {
      big: price ? { label: `What costs ${c.cash(sum)} today costs then`, value: c.cash(up), note: c.words(up) || `in ${span(y * 12)}` } : { label: `${c.cash(sum)} in ${span(y * 12)} buy as much as today`, value: c.cash(down), note: `${fixed(Math.abs(100 - 100 / f(y)), 1)}% ${rate >= 0 ? "less" : "more"}` },
      picture: graph({ label: price ? "The price year after year" : "What the money is worth year after year", height: 240, x: [0, y], zero: true, ay: c.axis, fy: (v) => c.cash(v, 0), fx: (v) => `after ${fixed(v, 1)} years:`, series: [{ f: price ? (x) => sum * f(x) : (x) => sum / f(x), area: true, hue: price ? "var(--rose)" : undefined }], marks: [{ x: y, y: price ? up : down, label: c.or(price ? up : down) }] }),
      rows: [["Prices are then", `${fixed(f(y), 3)} times as high`], rate > 0 && ["Prices double in", `${fixed(Math.log(2) / Math.log(1 + rate / 100), 1)} years`], ["To keep up, money has to earn", percent(rate, 2), "a year, after tax"]].filter(Boolean),
      table: { head: ["Year", "Costs then", "Worth today"], rows: Array.from({ length: y }, (_, k) => [String(k + 1), c.cash(sum * f(k + 1)), c.cash(sum / f(k + 1))]), file: "inflation.csv" },
      note: "With the same rise every year. Real prices jump about, and not all things rise alike.",
    };
  },
};
