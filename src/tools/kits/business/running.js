// Running a small company: stock, machines, people, payments.
import { problem } from "../../problem.js";
import { DAY, ask, cash, dayText, isoDay, pct, some, todayIso, whole } from "./ask.js";

const n = (id, label, value, o = {}) => ({ id, label, type: "number", default: value, ...o });

export const reorderPoint = {
  kind: "form",
  fields: [
    n("use", "Used or sold in a day", "18"), n("lead", "Days until a delivery comes", "9"), n("most", "On the busiest day", "30"), n("late", "When it is late, days", "14"),
    n("order", "Cost of one order", "45", { hint: "Work, delivery, checking" }), n("hold", "Keeping one piece for a year", "2.60", { hint: "Space, money tied up, loss" }), n("now", "In stock now", "310"),
  ],
  compute(v) {
    const use = ask(v.use, "Write how many you use in a day, for example 18.", { least: 0.0001 }), lead = ask(v.lead, "Write how many days a delivery takes, for example 9.", { least: 0, most: 1000 }), most = ask(v.most, "Write how many you use on the busiest day, or leave it empty.", { least: 0, empty: use }), late = ask(v.late, "Write how many days a late delivery takes, or leave it empty.", { least: 0, most: 1000, empty: lead });
    if (most < use || late < lead) problem("The busiest day and the late delivery can't be below the usual ones.");
    const order = ask(v.order, "Write what one order costs, or leave it empty.", { least: 0, empty: 0 }), hold = ask(v.hold, "Write what keeping one piece costs, or leave it empty.", { least: 0, empty: 0 }), now = ask(v.now, "Write how many are in stock, or leave it empty.", { least: 0, empty: null });
    const safe = most * late - use * lead, point = use * lead + safe, lot = order && hold ? Math.sqrt((2 * use * 365 * order) / hold) : null, size = lot ?? use * Math.max(lead, 14), days = now === null ? null : (now - point) / use;
    // two rounds: down to the point, on while the delivery is under way, up again
    const pts = [], at = [];
    let t = 0;
    for (let k = 0; k < 3; k++) { pts.push([t, safe + size]); t += size / use; pts.push([t, safe]); pts.push([t + 0.001, safe + size]); at.push(t); }
    pts.pop();
    return {
      big: { label: "Order again when", value: `${whole(Math.ceil(point))} are left`, note: `${whole(Math.ceil(safe))} of them are a reserve for busy days and late deliveries` },
      stats: [...(lot ? [["Order each time", whole(lot)], ["Orders in a year", ((use * 365) / lot).toFixed(1)]] : []), ...(days === null ? [] : [["Next order", days <= 0 ? "today" : `in ${some(Math.floor(days), "day")}`], ["Stock lasts", some(Math.floor(now / use), "day")]])],
      chart: { kind: "line", series: [{ label: "Stock", data: pts }, { label: "Order again", data: [[0, point], [t, point]] }, { label: "Reserve", data: [[0, safe], [t, safe]] }], xLabel: "days", format: whole },
      note: point > safe + size ? "The reserve and the time of delivery are larger than one order, so a new order is needed while the last one is still on its way." : undefined,
    };
  },
};

export const depreciationCalculator = {
  kind: "form",
  fields: [
    n("cost", "It cost", "18000"), n("rest", "Worth at the end", "3000"), { id: "years", label: "Used for", type: "slider", min: 1, max: 40, default: 6, unit: " years" },
    { id: "how", label: "Method", type: "choice", options: [["line", "The same every year"], ["double", "Double declining"], ["digits", "Sum of the years"]], wide: true }, n("start", "First year", String(new Date().getFullYear())),
  ],
  compute({ cost, rest, years, how, start }) {
    const c = ask(cost, "Write what it cost, for example 18000.", { least: 0.01 }), s = ask(rest, "Write what it is worth at the end, or leave it empty.", { least: 0, empty: 0 }), y0 = Math.round(ask(start, "Write the first year, for example 2026.", { least: 1900, most: 2200 }));
    if (s >= c) problem("At the end it has to be worth less than it cost.");
    let left = c;
    const rows = Array.from({ length: years }, (_, i) => {
      const x = how === "line" ? (c - s) / years : how === "digits" ? ((c - s) * (years - i)) / ((years * (years + 1)) / 2) : i === years - 1 ? left - s : Math.min((left * 2) / years, left - s);
      left -= x;
      return [String(y0 + i), x, c - left, left];
    });
    return {
      big: { label: how === "line" ? "Lost each year" : `Lost in ${y0}`, value: cash(rows[0][1]), note: `${pct((rows[0][1] / c) * 100, 1)} of what it cost` },
      chart: { kind: "line", data: [[0, c], ...rows.map((r, i) => [i + 1, r[3]])], xLabel: "years", format: cash },
      table: { head: ["Year", "Lost", "Lost so far", "Still worth"], rows: rows.map(([a, ...b]) => [a, ...b.map((x) => cash(x))]), file: "depreciation.csv" },
      note: "Full years only. Tax offices have their own rules for how long things last and which method counts.",
    };
  },
};

export const employeeCost = {
  kind: "form",
  fields: [
    n("pay", "Gross pay in a year", "42000"), n("tax", "Employer's share", "21", { unit: "%", hint: "Social insurance, payroll tax, pension" }), n("extra", "Benefits in a year", "1200", { hint: "Tickets, meals, bonus" }), n("desk", "Desk and software in a month", "260"), n("once", "Once at the start", "2400", { hint: "Computer, finding and training" }),
    { id: "hours", label: "Hours in a week", type: "slider", min: 1, max: 60, default: 40, unit: " h" }, { id: "off", label: "Paid days off in a year", type: "slider", min: 0, max: 60, default: 36, unit: " days" },
  ],
  compute(v) {
    const pay = ask(v.pay, "Write the gross pay in a year, for example 42000.", { least: 1 }), share = (pay * ask(v.tax, "Write the employer's share in percent, or leave it empty.", { least: 0, most: 200, empty: 0 })) / 100, extra = ask(v.extra, "Write the benefits in a year, or leave it empty.", { least: 0, empty: 0 }), desk = 12 * ask(v.desk, "Write the cost of the desk in a month, or leave it empty.", { least: 0, empty: 0 }), once = ask(v.once, "Write what you pay once, or leave it empty.", { least: 0, empty: 0 });
    const year = pay + share + extra + desk, hours = (260 - v.off) * (v.hours / 5);
    return {
      big: { label: "Costs you in a year", value: cash(year), note: `${(year / pay).toFixed(2)} times the pay${once ? `, and ${cash(once)} more in the first year` : ""}` },
      chart: { kind: "parts", data: [["Gross pay", pay], ["Employer's share", share], ["Benefits", extra], ["Desk and software", desk]].filter(([, x]) => x > 0), format: cash },
      stats: [["In a month", cash(year / 12)], ["For each hour of work", cash(year / hours)], ["Hours of work", whole(hours)]],
      note: "Counted with 260 weekdays in a year, less the paid days off. Sick days come on top.",
    };
  },
};

export const paymentTerms = {
  kind: "form",
  fields: [
    { id: "date", label: "Date of the invoice", type: "date", default: todayIso() },
    { id: "terms", label: "To be paid", type: "choice", wide: true, options: [["days", "Within a number of days"], ["month", "Days after the end of the month"], ["fixed", "On a day of the next month"]] },
    { id: "days", label: "Days", type: "slider", min: 0, max: 120, default: 30, when: (v) => v.terms !== "fixed" }, { id: "on", label: "Day of the month", type: "slider", min: 1, max: 31, default: 15, when: (v) => v.terms === "fixed" },
    { id: "move", label: "A weekend moves it to Monday", type: "switch" }, n("amount", "Amount", "1200", { hint: "For the discount" }), n("off", "Discount for paying early", "2", { unit: "%" }), { id: "early", label: "If paid within", type: "slider", min: 0, max: 60, default: 10, unit: " days" },
  ],
  compute(v) {
    const from = isoDay(v.date, "Choose the date of the invoice."), d = new Date(from), y = d.getUTCFullYear(), m = d.getUTCMonth();
    let due = v.terms === "days" ? from + v.days * DAY : v.terms === "month" ? Date.UTC(y, m + 1, 0) + v.days * DAY : Date.UTC(y, m + 1, Math.min(v.on, new Date(Date.UTC(y, m + 2, 0)).getUTCDate()));
    const day = new Date(due).getUTCDay();
    if (v.move && (day === 6 || day === 0)) due += (day === 6 ? 2 : 1) * DAY;
    const sum = ask(v.amount, "Write the amount, or leave it empty.", { least: 0, empty: 0 }), off = ask(v.off, "Write the discount in percent, less than 100, or leave it empty.", { least: 0, most: 99.99, empty: 0 }) / 100, days = Math.round((due - from) / DAY), gap = days - v.early;
    // what a customer pays for waiting: the discount he gives up, as a rate for a year
    const yearly = off && gap > 0 ? ((1 + off / (1 - off)) ** (365 / gap) - 1) * 100 : 0, plain = off && gap > 0 ? (off / (1 - off)) * (365 / gap) * 100 : 0, now = Math.round((due - isoDay(todayIso(), "")) / DAY);
    return {
      big: { label: "Due on", value: dayText(due), copy: new Date(due).toISOString().slice(0, 10), note: `${some(days, "day")} after the invoice, ${now === 0 ? "that is today" : now > 0 ? `${some(now, "day")} from today` : `${some(-now, "day")} ago`}` },
      stats: off ? [["With the discount", sum ? cash(sum * (1 - off)) : pct((1 - off) * 100)], ["Until", dayText(from + v.early * DAY)], ...(plain ? [["Not using it costs", `${pct(plain, 1)} a year`]] : [])] : [],
      note: plain ? `Waiting ${some(gap, "day")} longer for ${pct(off * 100)} is like a loan at ${pct(plain, 1)} a year, or ${yearly > 1e5 ? "far more" : pct(yearly, 1)} with compound interest.` : "Holidays are not known here.",
    };
  },
};

export const latePaymentInterest = {
  kind: "form",
  fields: [n("amount", "Amount of the invoice", "1850"), { id: "due", label: "It was due on", type: "date", default: todayIso(-45) }, { id: "paid", label: "Paid on, or today", type: "date", default: todayIso() }, n("rate", "Interest in a year", "8", { unit: "%", hint: "What your contract or your law says" }), n("fee", "Fixed fee", "", { placeholder: "0" }), { id: "basis", label: "A year counts", type: "choice", options: [["365", "365 days"], ["360", "360 days"]] }],
  compute({ amount, due, paid, rate, fee, basis }) {
    const a = ask(amount, "Write the amount of the invoice, for example 1850.", { least: 0.01 }), from = isoDay(due, "Choose the day it was due."), to = isoDay(paid, "Choose the day it was paid."), r = ask(rate, "Write the interest in percent a year, for example 8.", { least: 0, most: 1000 }), f = ask(fee, "Write the fixed fee, or leave it empty.", { least: 0, empty: 0 });
    const days = Math.round((to - from) / DAY);
    if (days <= 0) return { big: { label: "Not late", value: "0.00", note: days ? `there are ${some(-days, "day")} left` : "it is due on this day" }, note: "Interest starts on the day after the due date." };
    const daily = (a * r) / 100 / Number(basis), interest = Math.round(daily * days * 100 + 1e-7) / 100, all = a + interest + f, span = Math.max(days, 30);
    return {
      big: { label: "Interest", value: cash(interest), note: `for ${some(days, "day")}, ${daily.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} for each day` },
      stats: [["To pay altogether", cash(all)], ...(f ? [["Fixed fee", cash(f)]] : []), ["In another 30 days", cash(a + daily * (days + 30) + f)]],
      chart: { kind: "line", data: [[0, 0], [span / 2, (daily * span) / 2], [span, daily * span]], xLabel: "days", format: cash },
      text: `The amount of ${cash(a)} was due on ${dayText(from)} and is ${some(days, "day")} late. Interest of ${pct(r)} a year for this time is ${cash(interest)}${f ? `, and the fixed fee is ${cash(f)}` : ""}. Please pay ${cash(all)}.`, label: "Words for the reminder",
      note: "Simple interest, not interest on interest. Whether you may ask for it, and how much, depends on your contract and your law.",
    };
  },
};
