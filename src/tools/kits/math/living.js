// What everyday things cost: pay, fuel, electricity, and which pack is cheaper.
import { DIGITS, coins, local, usesLakh } from "./coins.js";
import { circle, group, line, path, picture, rect, text } from "./draw.js";
import { fixed, maybe, mixed, need, num, problem, show } from "./say.js";
import { UNITS } from "./units.js";

// ── Pay ────────────────────────────────────────────────────────
const PER = [["hour", "Hour"], ["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"]];
/** A week of work: one square is an hour, a column a day. */
function workWeek(all, hours, days, c) {
  const long = hours / days, tall = Math.ceil(Math.max(long, 4) - 1e-9), cell = tall > 14 ? 9 : 15, high = tall * (cell + 3);
  return picture(`A week of ${fixed(days)} working days with ${fixed(long, 2)} hours each. An hour is ${c.cash(all.hour)}, a day ${c.cash(all.day)}, a week ${c.cash(all.week)}`, high + 62, (w) => {
    const step = Math.min(64, w / 7), x0 = (w - step * 7) / 2, wide = step - 6;
    return [["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, d) => group(name, text(x0 + step * d + step / 2, 10, name, { cls: d < days ? "t" : "t2" }),
      Array.from({ length: tall }, (_, h) => { const part = d < days ? Math.max(0, Math.min(1, long - h)) : 0, y = 22 + h * (cell + 3); return [rect(x0 + step * d + 3, y, wide, cell, "soft", { rx: 3, key: `s${h}` }), part > 0 && rect(x0 + step * d + 3, y, wide * part, cell, "fill", { rx: 3, key: `f${h}`, style: d === 0 && h === 0 ? { fill: "var(--rose)" } : d === 0 ? undefined : { opacity: 0.45 } })]; }))),
      line(x0 + 3, high + 28, x0 + step * days - 3, high + 28, "thin"),
      text(w / 2, high + 46, w < 420 ? `hour ${c.cash(all.hour)}, day ${c.cash(all.day)}` : `an hour ${c.cash(all.hour)}, a day ${c.cash(all.day)}, a week ${c.cash(all.week)}`)];
  });
}
export const salaryConverter = {
  kind: "form",
  fields: [
    { id: "pay", label: "Pay", type: "number", default: local("25", "1200000") }, { id: "per", label: "For each", type: "choice", options: PER, list: true, default: local("hour", "year") },
    { id: "hours", label: "Hours a week", type: "number", default: "40" }, { id: "days", label: "Days a week", type: "slider", min: 1, max: 7, default: 5 }, { id: "weeks", label: "Paid weeks a year", type: "slider", min: 1, max: 52, default: 52, hint: "Fewer when holidays are not paid" }, DIGITS,
  ],
  compute({ pay: tp, per, hours: th, days, weeks, digits }) {
    const c = coins(digits), pay = need(tp, "Write the pay as a number, for example 25.", { above: 0, max: 1e13 }), hours = need(th, "Write the hours of a week, for example 40.", { above: 0, max: 168 }), year = pay * { hour: hours * weeks, day: days * weeks, week: weeks, month: 12, year: 1 }[per];
    const all = { hour: year / weeks / hours, day: year / weeks / days, week: year / weeks, month: year / 12, year };
    const main = per === "year" ? "month" : per === "month" ? "year" : "year";
    return {
      big: { label: main === "month" ? "Each month" : "Each year", value: c.cash(all[main]), note: c.words(all[main]) || `${c.cash(all.hour)} an hour` },
      picture: workWeek(all, hours, days, c),
      rows: [["Hour", c.cash(all.hour)], ["Day", c.cash(all.day), `${fixed(hours / days, 2)} hours`], ["Week", c.cash(all.week)], ["Two weeks", c.cash(all.week * 2)], ["Month", c.cash(all.month), "a twelfth of the year"], ["Year", c.cash(year), c.words(year) || undefined], ["A minute", c.cash(all.hour / 60)]],
      note: "Before tax and everything else that is taken off. A month is a twelfth of a year here, some employers count four weeks or 30 days.",
    };
  },
};

// ── Fuel ───────────────────────────────────────────────────────
const GALLON = 3.785411784, MILE = 1.609344, USE = [["l100", "l per 100 km"], ["kml", "km per litre"], ["mpg", "miles per gallon (US)"], ["ukmpg", "miles per gallon (UK)"], ["kwh", "kWh per 100 km, electric"]];
export const fuelCost = {
  kind: "form",
  fields: [
    { id: "far", label: "Distance", type: "number", default: "250" }, { id: "in", label: "In", type: "choice", options: [["km", "km"], ["mi", "Miles"]] },
    { id: "use", label: "The car needs", type: "number", default: local("6.5", "16") }, { id: "by", label: "Measured in", type: "choice", options: USE, list: true, default: local("l100", "kml") },
    { id: "price", label: "Price", type: "number", default: local("1.75", "105"), unit: (v) => (v.by === "mpg" ? "a gallon" : v.by === "kwh" ? "a kWh" : "a litre") }, { id: "people", label: "People who share", type: "slider", min: 1, max: 9, default: 1 },
    { id: "back", label: "There and back", type: "switch" }, { id: "tolls", label: "Tolls and parking", type: "number", default: "", placeholder: "none" }, DIGITS,
  ],
  compute({ far, in: unit, use, by, price: tp, people, back, tolls, digits }) {
    const c = coins(digits), km = need(far, "Write the distance, for example 250.", { above: 0, max: 1e8 }) * (unit === "mi" ? MILE : 1) * (back ? 2 : 1), u = need(use, "Write how much the car needs, for example 6.5.", { above: 0, max: 1e6 }), price = need(tp, "Write the price of the fuel.", { min: 0, max: 1e9 }), more = maybe(tolls, "Write the tolls as a number, or leave them empty.", { min: 0 });
    const per100 = by === "l100" || by === "kwh" ? u : by === "kml" ? 100 / u : by === "mpg" ? (100 / (u * MILE)) * GALLON : (100 / (u * MILE)) * 4.54609, amount = (km * per100) / 100, sold = by === "mpg" ? amount / GALLON : amount, cost = sold * price, all = cost + more, word = by === "kwh" ? "kWh" : by === "mpg" ? "gallons" : "litres";
    return {
      big: { label: people > 1 ? "For each person" : back ? "There and back" : "The trip costs", value: c.cash(all / people), note: `${fixed(sold, 1)} ${word} for ${fixed(unit === "mi" ? km / MILE : km, 1)} ${unit === "mi" ? "miles" : "km"}` },
      picture: picture(`A road of ${fixed(km, 0)} km`, 96, (w) => { const stops = Math.min(12, Math.max(1, Math.round(km / 100))); return [rect(6, 50, w - 12, 26, "soft", { rx: 13 }), line(26, 63, w - 26, 63, "dash", { strokeDasharray: "14 11", strokeWidth: 2.5 }), Array.from({ length: stops + 1 }, (_, i) => circle(20 + ((w - 40) * i) / stops, 63, i === 0 || i === stops ? 8 : 4, i === 0 || i === stops ? "fill" : "dot")), path(`M${w / 2 - 34} 46v-9q1 -5 7 -6l7 -10q2 -3 6 -3h20q4 0 7 3l9 10l12 3q5 1 5 6v6z`, "fill"), circle(w / 2 - 17, 46, 6.5, "dot"), circle(w / 2 + 23, 46, 6.5, "dot"), text(20, 88, "0", { cls: "t2" }), text(w - 6, 88, `${fixed(unit === "mi" ? km / MILE : km, 0)} ${unit}`, { cls: "t2", anchor: "end" })]; }),
      rows: [["Fuel for the whole trip", c.cash(cost)], more > 0 && ["With tolls and parking", c.cash(all)], [`Each ${unit === "mi" ? "mile" : "kilometre"}`, c.cash(all / (unit === "mi" ? km / MILE : km))], by !== "kwh" && ["Carbon dioxide", `about ${fixed(amount * 2.31, 0)} kg`, "petrol, 2.31 kg a litre from the exhaust"]].filter(Boolean),
    };
  },
};

// ── Electricity ────────────────────────────────────────────────
const HOME = usesLakh() ? "Fan, 75 W, 12 h, 3\nFridge, 150 W, 8 h\nAir conditioner, 1500 W, 6 h\nLights, 9 W, 6 h, 8\nTelevision, 100 W, 4 h" : "Fridge, 150 W, 8 h\nWashing machine, 500 W, 1 h\nLights, 9 W, 5 h, 10\nTelevision, 100 W, 4 h\nComputer, 60 W, 8 h";
export const electricityCost = {
  kind: "form",
  fields: [
    { id: "list", label: "Devices, one in each line", type: "area", rows: 7, wide: true, default: HOME, hint: "Name, watts, hours a day, and how many of them. The watts are on the label. A fridge cools for about 8 hours of the 24." },
    { id: "price", label: "Price of a unit (kWh)", type: "number", default: local("0.30", "8") }, { id: "fee", label: "Fixed charge a month", type: "number", default: "", placeholder: "none" }, DIGITS,
  ],
  compute({ list, price: tp, fee: tf, digits }) {
    const c = coins(digits), price = need(tp, "Write the price of one unit. It is on your bill.", { min: 0, max: 1e9 }), fee = maybe(tf, "Write the fixed charge as a number, or leave it empty.", { min: 0 }), lines = String(list).split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) problem("Write a device in each line, such as: Fridge, 150 W, 8 h.");
    if (lines.length > 200) problem("Up to 200 devices, please.");
    const all = lines.map((l, i) => {
      const p = l.replace(/(?<=[,;\t]\s*)\d{1,3}(?:,\d{2,3})*,\d{3}(?=\s*k?w)/i, (x) => x.replaceAll(",", "")).split(/[,;\t]/).map((x) => x.trim()), kw = /kw$/i.test(p[1] ?? ""), w = num((p[1] ?? "").replace(/\s*(kw|w|watts?)$/i, "")) * (kw ? 1000 : 1), mins = /min$/i.test(p[2] ?? ""), h = num((p[2] ?? "").replace(/\s*(hours?|hrs?|h|min)$/i, "")) / (mins ? 60 : 1), n = p[3] ? num(p[3].replace(/^x\s*|\s*(x|pieces?|pcs)$/gi, "")) : 1;
      if (!(w >= 0) || !(h >= 0) || !(n >= 0) || w > 1e9 || n > 1e6) problem(`Line ${i + 1}, “${l.slice(0, 40)}”, needs a name, the watts and the hours: Fridge, 150 W, 8 h.`);
      if (h > 24) problem(`Line ${i + 1}: a day has only 24 hours.`);
      return [p[0] || `Device ${i + 1}`, (w * h * n) / 1000];
    }), day = all.reduce((s, r) => s + r[1], 0), month = (day * 365) / 12, sorted = [...all].sort((a, b) => b[1] - a[1]);
    return {
      big: { label: "Each month", value: c.cash(month * price + fee), note: `${fixed(month, 1)} units (kWh)` },
      chart: { kind: "bars", data: sorted.slice(0, 12).map(([n, k]) => [n.slice(0, 28), ((k * 365) / 12) * price]), format: c.cash },
      rows: [["Units a day", `${fixed(day, 2)} kWh`], ["Each year", c.cash(day * 365 * price + fee * 12), `${fixed(day * 365, 0)} kWh`], day > 0 && ["Needs the most", sorted[0][0], `${fixed((100 * sorted[0][1]) / day, 0)}% of it`], day > 0 && [`An hour less of a 1,000 W heater`, c.cash((price * 365) / 12), "saved a month"]].filter(Boolean),
      table: { head: ["Device", "kWh a month", "Cost a month", "Cost a year"], rows: sorted.map(([n, k]) => [n, Number(((k * 365) / 12).toFixed(2)), c.cash(((k * 365) / 12) * price), c.cash(k * 365 * price)]), file: "electricity.csv" },
      note: "With one price for every unit. Where the first units are cheaper, your bill is lower than this.",
    };
  },
};

// ── Which pack is cheaper? ─────────────────────────────────────
const SIZES = { ...Object.fromEntries(["weight", "volume", "length", "area"].flatMap((k) => Object.values(UNITS[k].units).map(([, s, f]) => [s.toLowerCase().replaceAll("²", "2").replaceAll("³", "3"), [k, f]]))), gm: ["weight", 1e-3], gms: ["weight", 1e-3], kgs: ["weight", 1], ltr: ["volume", 1], litre: ["volume", 1], litres: ["volume", 1], liter: ["volume", 1], lbs: ["weight", 0.45359237] };
const BASE = { weight: [["100 g", 0.1], ["kg", 1]], volume: [["100 ml", 0.1], ["litre", 1]], length: [["metre", 1], ["10 metres", 10]], area: [["m²", 1], ["10 m²", 10]], piece: [["piece", 1], ["100 pieces", 100]] };
export const unitPriceComparison = {
  kind: "form",
  fields: [{ id: "list", label: "Offers, one in each line", type: "area", rows: 5, wide: true, default: local("Small jar, 1.99, 250 g\nLarge jar, 3.29, 450 g\nThree small jars, 5.49, 3 x 250 g", "Small pack, 45, 250 g\nLarge pack, 165, 1 kg\nPack of three, 126, 3 x 250 g"), hint: "Name, price, size. 500 g, 1.5 l, 6 x 330 ml or 12 pieces all work." }, DIGITS],
  compute({ list, digits }) {
    const c = coins(digits), lines = String(list).split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) problem("Write an offer in each line, such as: Large jar, 3.29, 450 g.");
    if (lines.length > 100) problem("Up to 100 offers, please.");
    const all = lines.map((l, i) => {
      const bad = () => problem(`Line ${i + 1}, “${l.slice(0, 40)}”, needs a name, the price and the size: Large jar, 3.29, 450 g.`), cut = l.split(/[,;\t]\s+|[;\t]/), p = (cut.length < 2 ? l.split(",") : cut).map((x) => x.trim()), size = p.at(-1), price = num(p.at(-2)), name = p.slice(0, -2).join(", ") || `Offer ${i + 1}`;
      const m = size.toLowerCase().match(/^(?:([\d.,]+)\s*[x×*]\s*)?([\d.,/ ½¼¾]+?)\s*((?:[a-zµ][a-zµ²³0-9 ()]*)?)$/i), many = (s) => { const k = num(s); return Number.isNaN(k) ? mixed(s) : k; };
      if (p.length < 2 || !m || !(price >= 0) || price > 1e12) bad();
      const word = m[3].trim().replaceAll("²", "2").replaceAll("³", "3"), unit = !word || /^(pcs?|pieces?|st|units?|tabs|tablets|rolls|sheets|eggs|bags|nos?)$/.test(word) ? ["piece", 1] : SIZES[word], n = (m[1] ? num(m[1]) : 1) * many(m[2]);
      if (!unit) problem(`Line ${i + 1}: “${word}” is no size this page knows. Use g, kg, ml, l, oz, lb, m, m² or pieces.`);
      if (!(n > 0)) bad();
      return { name, price, size, kind: unit[0], each: price / (n * unit[1]) };
    }), kinds = new Set(all.map((a) => a.kind));
    if (kinds.size > 1) problem("These sizes can't be compared: one is a weight, another a volume or a number of pieces. Use the same kind in all lines.");
    const [kind] = kinds, sorted = [...all].sort((a, b) => a.each - b.each), best = sorted[0], per = BASE[kind].find(([, f]) => best.each * f >= 1) ?? BASE[kind][1], money = (v) => (v * per[1] < 0.1 && v > 0 ? show(v * per[1], 3) : c.cash(v * per[1])), worst = sorted.at(-1);
    return {
      big: { label: all.length > 1 ? "The cheapest" : "It costs", value: all.length > 1 ? best.name : `${money(best.each)} for ${per[0] === "100 g" || per[0] === "100 ml" ? per[0] : `a ${per[0]}`}`, copy: false, note: all.length > 1 ? `${money(best.each)} per ${per[0]}${worst.each > best.each ? `, ${fixed(100 - (100 * best.each) / worst.each, 1)}% less than ${worst.name}` : ", all the same"}` : undefined },
      chart: { kind: "bars", data: sorted.slice(0, 12).map((a) => [a.name.slice(0, 28), a.each * per[1]]), format: (v) => (v < 0.1 && v > 0 ? show(v, 3) : c.cash(v)) },
      table: { head: ["Offer", "Price", "Size", `Per ${per[0]}`, "More than the cheapest"], rows: sorted.map((a) => [a.name, c.cash(a.price), a.size, money(a.each), best.each ? `${fixed((100 * a.each) / best.each - 100, 1)}%` : "0%"]), file: "unit-prices.csv" },
    };
  },
};
