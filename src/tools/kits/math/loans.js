// Loans to the cent: every payment is rounded as a bank does it, and the last
// one makes up for what the rounding left.
import { MONTHS } from "./days.js";
import { graph } from "./draw.js";
import { DIGITS, coins, local } from "./coins.js";
import { cents, count, fixed, maybe, need, problem } from "./say.js";

/** What has to be paid each month so that nothing is left after n months. */
export const payment = (sum, rate, n) => { const i = rate / 1200; return i === 0 ? sum / n : (sum * i) / -Math.expm1(-n * Math.log1p(i)); };
/** Month after month: [{ no, pay, interest, off, left }]. The last month pays all that is still open. */
export function plan(sum, rate, pay, months) {
  const rows = [], i = rate / 1200; let left = cents(sum);
  for (let no = 1; no <= months && left > 0; no++) { const interest = cents(left * i), full = cents(left + interest), now = no === months ? full : Math.min(pay, full); left = cents(full - now); rows.push({ no, interest, pay: now, off: cents(now - interest), left }); }
  return rows;
}
const total = (rows, k) => rows.reduce((n, r) => n + r[k], 0);
export const span = (n) => [Math.floor(n / 12) && count(Math.floor(n / 12), "year"), n % 12 && count(n % 12, "month")].filter(Boolean).join(" and ");
const now = new Date(), monthOf = (start, n) => { const [y, m] = start, t = y * 12 + m - 1 + n; return `${MONTHS[t % 12].slice(0, 3)} ${Math.floor(t / 12)}`; };
const START = { id: "start", label: "First payment", type: "month", now: true, under: true, default: () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; } };
const BANK = "Every payment is rounded to the cent. A bank that counts by the day, or rounds to whole rupees, gets a slightly different figure.";
const readMonth = (v) => { const m = String(v ?? "").match(/^(\d{4})-(\d\d)$/); return m && Number(m[1]) > 0 ? [Number(m[1]), Number(m[2])] : [now.getFullYear(), now.getMonth() + 1]; };
const RATE = { id: "rate", label: "Interest a year", type: "number", unit: "%" }, YEARS = { id: "years", label: "Years", type: "number", hint: "2.5 is two years and a half" };
const readYears = (v) => { const n = Math.round(need(v, "Write the years, for example 5.", { above: 0, max: 60 }) * 12); if (n < 1) problem("Write at least one month: 0.1 years."); return n; };
const readRate = (v) => need(v, "Write the interest for a year in percent, for example 8.5.", { min: 0, max: 1000 });

const table = (rows, start, c) => ({ head: ["Month", "Payment", "Interest", "Paid off", "Still open"], rows: rows.map((r) => [monthOf(start, r.no - 1), c.cash(r.pay), c.cash(r.interest), c.cash(r.off), c.cash(r.left)]), file: "payment-plan.csv" });
function curve(rows, other, sum, c) {
  const data = (list) => [[0, sum], ...list.map((r) => [r.no / 12, r.left])], paid = []; let i = 0; rows.forEach((r) => { i += r.interest; paid.push([r.no / 12, i]); });
  const long = Math.max(rows.length, other?.length ?? 0) / 12;
  return graph({ label: `What is still open falls from ${c.or(sum)} to zero in ${span(rows.length)}`, height: 250, x: [0, long], zero: true, ay: c.axis, fy: (v) => c.cash(v, 0), fx: (v) => `after ${span(Math.round(v * 12)) || "nothing"}:`, xName: "", series: [{ data: data(rows), label: "still open", area: true }, { data: [[0, 0], ...paid], label: "interest so far", hue: "var(--rose)" }, ...(other ? [{ data: data(other), label: "without the extra", hue: "var(--cat-eng)", dash: true }] : [])] });
}

export const loanCalculator = {
  kind: "form",
  fields: [
    { id: "sum", label: "Loan", type: "number", default: local("20000", "500000") }, { ...RATE, default: local("7.5", "10.5") }, { ...YEARS, default: "5" },
    { id: "extra", label: "Extra each month", type: "number", default: "", placeholder: "none", hint: "Paid on top, straight off the loan" }, START, DIGITS,
  ],
  compute({ sum: ts, rate: tr, years, extra: te, start, digits }) {
    const c = coins(digits), sum = need(ts, "Write how much you borrow, for example 20000.", { min: 1, max: 1e12 }), rate = readRate(tr), n = readYears(years), extra = maybe(te, "Write the extra as a number, or leave it empty.", { min: 0 });
    const pay = Math.max(0.01, cents(payment(sum, rate, n))), rows = plan(sum, rate, pay + extra, n), usual = extra ? plan(sum, rate, pay, n) : null, interest = total(rows, "interest"), all = total(rows, "pay"), from = readMonth(start), last = rows.at(-1);
    return {
      big: { label: digits === "india" ? "EMI, each month" : "Each month", value: c.cash(pay), note: `${c.or(sum)} over ${span(n)}${extra ? `, and ${c.cash(extra)} on top` : ""}` },
      picture: curve(rows, usual, sum, c),
      chart: { kind: "parts", data: [["Loan", sum], ["Interest", interest]].filter(([, v]) => v > 0), format: (v) => c.cash(v, 0) },
      rows: [["Interest altogether", c.cash(interest), `${fixed((100 * interest) / sum, 1)}% of the loan`], ["Everything you pay", c.cash(all), c.words(all) || undefined], ["Last payment", c.cash(last.pay), monthOf(from, last.no - 1)], usual && ["The extra saves", c.cash(total(usual, "interest") - interest), `${span(usual.length - rows.length) || "less than a month"} sooner`]].filter(Boolean),
      table: table(rows, from, c),
      note: `For a fixed rate, paid at the end of each month, without fees. ${BANK}`,
    };
  },
};

export const mortgageCalculator = {
  kind: "form",
  fields: [
    { id: "price", label: "Price of the home", type: "number", default: local("350000", "7500000") }, { id: "down", label: "Your own money", type: "number", default: local("70000", "1500000") }, { ...RATE, default: local("4.5", "8.5") }, { ...YEARS, default: "25" },
    { id: "tax", label: "Property tax and insurance a year", type: "number", default: "", placeholder: "none" }, { id: "care", label: "Repairs and society fees a month", type: "number", default: "", placeholder: "none" }, START, DIGITS,
  ],
  compute({ price: tp, down: td, rate: tr, years, tax: tt, care: tc, start, digits }) {
    const c = coins(digits), price = need(tp, "Write the price of the home.", { min: 1, max: 1e12 }), down = maybe(td, "Write your own money as a number, or leave it empty.", { min: 0 });
    if (down >= price) problem("Your own money covers the price, so there is no loan to work out.");
    const sum = price - down, rate = readRate(tr), n = readYears(years), pay = cents(payment(sum, rate, n)), rows = plan(sum, rate, pay, n), interest = total(rows, "interest"), more = maybe(tt, "Write tax and insurance as a number, or leave it empty.", { min: 0 }) / 12, care = maybe(tc, "Write the fees as a number, or leave them empty.", { min: 0 }), half = rows.find((r) => r.left <= sum / 2);
    return {
      big: { label: "Each month", value: c.cash(pay + more + care), note: more + care ? `${c.cash(pay)} of it for the loan` : `for a loan of ${c.or(sum)}` },
      picture: curve(rows, null, sum, c),
      chart: { kind: "parts", data: [["First month: interest", rows[0].interest], ["Paid off", rows[0].off], ["Tax and insurance", more], ["Repairs and fees", care]].filter(([, v]) => v > 0.004), format: c.cash },
      rows: [["Loan", c.cash(sum), `${fixed((100 * sum) / price, 1)}% of the price`], ["Interest altogether", c.cash(interest)], ["Loan and interest", c.cash(sum + interest), c.words(sum + interest) || undefined], ["Half of it is paid", `after ${span(half.no)}`], ["Last payment", monthOf(readMonth(start), rows.length - 1)]],
      table: table(rows, readMonth(start), c),
      note: `At the same rate to the end. When yours is fixed for some years only, work out the rest again with the new rate and what is still open. ${BANK}`,
    };
  },
};

export const creditCardPayoff = {
  kind: "form",
  fields: [
    { id: "sum", label: "What you owe", type: "number", default: local("3000", "80000") }, { ...RATE, default: local("24", "42"), hint: "3.5% a month is 42" },
    { id: "how", label: "You pay", type: "choice", wide: true, options: [["fixed", "The same each month"], ["least", "Only the minimum"]] },
    { id: "pay", label: "Each month", type: "number", default: local("150", "5000"), when: (v) => v.how !== "least" }, { id: "share", label: "Minimum, part of what is open", type: "number", default: "5", unit: "%", when: (v) => v.how === "least" }, { id: "floor", label: "But at least", type: "number", default: local("25", "200"), when: (v) => v.how === "least" }, DIGITS,
  ],
  compute({ sum: ts, rate: tr, how, pay: tp, share: th, floor: tf, digits }) {
    const c = coins(digits), sum = need(ts, "Write what you owe on the card.", { min: 1, max: 1e10 }), rate = readRate(tr), i = rate / 1200, first = cents(sum * i);
    const MOST = 1200, run = (payOf) => { let left = sum, interest = 0; const rows = [[0, sum]]; while (left > 0 && rows.length <= MOST) { const x = cents(left * i), full = cents(left + x), p = Math.min(full, Math.max(0.01, payOf(full))); interest += x; left = cents(full - p); rows.push([rows.length, left]); } return { rows, interest, months: rows.length - 1, done: left <= 0 }; };
    let got, start;
    if (how === "least") { const share = need(th, "Write the minimum in percent, for example 5.", { above: 0, max: 100 }) / 100, floor = maybe(tf, "Write the smallest payment.", { min: 0 }); start = Math.min(sum + first, Math.max(sum * (1 + i) * share, floor)); got = run((open) => cents(Math.max(open * share, floor))); } else { start = need(tp, "Write what you pay each month.", { above: 0 }); got = run(() => start); }
    if (!got.done) problem(`${how === "least" ? "The minimum" : c.cash(start)} is not enough: the first month alone costs ${c.cash(first)} of interest. Pay more than that and the debt goes down.`);
    const quick = run(() => cents(start * 1.5)), steady = how === "least" ? run(() => cents(start)) : null;
    return {
      big: { label: "Free of it after", value: span(got.months), note: `with ${c.cash(got.interest)} of interest` },
      picture: graph({ label: `The debt falls from ${c.or(sum)} to zero in ${span(got.months)}`, height: 240, x: [0, got.months], zero: true, ay: c.axis, fy: (v) => c.cash(v, 0), fx: (v) => `month ${Math.round(v)}:`, series: [{ data: got.rows, label: how === "least" ? "only the minimum" : "as you pay now", area: true }, { data: quick.rows, label: "half as much again", hue: "var(--cat-eng)" }] }),
      rows: [["Interest altogether", c.cash(got.interest), `${fixed((100 * got.interest) / sum, 1)}% on top`], ["Everything you pay", c.cash(sum + got.interest)], ["In the first month", c.cash(first), "goes to the bank as interest"], steady && [`${c.cash(start)} every month instead`, span(steady.months), `saves ${c.cash(got.interest - steady.interest)}`], [`${c.cash(start * 1.5)} each month`, span(quick.months), `saves ${c.cash(got.interest - quick.interest)}`]].filter(Boolean),
      note: "If nothing new is bought with the card, and without fees and the tax on interest. Card banks count by the day, so their figure can be a little different.",
    };
  },
};
