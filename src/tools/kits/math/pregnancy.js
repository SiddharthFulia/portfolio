// Dates around a pregnancy, by the rules doctors begin with.
import { day, iso, say, short, today } from "./days.js";
import { monthPicture } from "./dates.js";
import { h, picture, rect, text } from "./draw.js";
import { ESTIMATE } from "./health.js";
import { count, problem } from "./say.js";

const CYCLE = { id: "cycle", label: "Length of the cycle", type: "slider", min: 21, max: 40, default: 28, unit: " days" };
const weeks = (n) => `${Math.floor(n / 7)} weeks${n % 7 ? ` and ${count(n % 7, "day")}` : ""}`;
export const dueDateCalculator = {
  kind: "form",
  fields: [
    { id: "from", label: "You know the day of", type: "choice", list: true, wide: true, options: [["period", "The first day of the last period"], ["made", "The conception"], ["ivf5", "The transfer of a five-day embryo"], ["ivf3", "The transfer of a three-day embryo"]] },
    { id: "date", label: "Date", type: "date", now: true, default: () => iso(today() - 70) }, { ...CYCLE, when: (v) => v.from === "period" },
  ],
  compute({ from, date, cycle }) {
    const d = day(date, "Choose the date."), start = d - { period: 28 - cycle, made: 14, ivf5: 19, ivf3: 17 }[from], due = start + 280, gone = today() - start, p = Math.max(0, Math.min(1, gone / 280)), at = (w) => start + w * 7;
    const part = gone < 0 ? null : gone < 98 ? "first third" : gone < 196 ? "second third" : "last third";
    return {
      big: { label: "The baby is due around", value: say(due), copy: iso(due), note: gone >= 0 && gone <= 294 ? `today it is ${weeks(gone)}, the ${part}` : undefined },
      picture: picture(gone >= 0 && gone <= 280 ? `${Math.round(p * 100)}% of 40 weeks` : "40 weeks in three parts", 84, (w) => { const X = (k) => 2 + (k / 40) * (w - 4); return [[[0, 14, "1 to 14"], [14, 28, "15 to 28"], [28, 40, "29 to 40"]].map(([a, b, name], i) => [rect(X(a) + 1, 24, X(b) - X(a) - 2, 28, "soft", { rx: 7 }), text((X(a) + X(b)) / 2, 70, `week ${name}`.slice(w < 420 && i ? 5 : 0), { cls: "t2" }), gone > a * 7 && gone < 300 && rect(X(a) + 1, 24, Math.min(X(b), X(gone / 7)) - X(a) - 2, 28, "fill", { rx: 7 })]), gone > 0 && gone <= 280 && text(Math.max(40, Math.min(w - 40, X(gone / 7))), 11, `week ${Math.floor(gone / 7) + 1}`)]; }),
      rows: [["Conception, about", short(start + 14)], ["Second third begins", short(at(14)), "14 weeks"], ["Half of the way", short(at(20)), "20 weeks"], ["Last third begins", short(at(28)), "28 weeks"], ["Born on time", `${short(at(37))} to ${short(at(42))}`, "37 to 42 weeks"], due > today() && ["Until the day", count(due - today(), "day")]].filter(Boolean),
      note: `Only about 1 child in 20 comes on the very day. An early ultrasound tells it better, so go by your doctor's date. ${ESTIMATE}`,
    };
  },
};

export const ovulationCalculator = {
  kind: "form",
  fields: [{ id: "date", label: "First day of the last period", type: "date", now: true, default: () => iso(today() - 10) }, CYCLE, { id: "days", label: "The period lasts", type: "slider", min: 2, max: 9, default: 5, unit: " days" }],
  compute({ date, cycle, days }) {
    const d = day(date, "Choose the first day of the last period."), at = (k) => d + k * cycle, egg = (k) => at(k + 1) - 14;
    if (today() - d > 40_000 || d > today() + 400) problem("Choose the first day of the last period, a date not long ago.");
    let k = 0; while (egg(k) < today() && k < 2500) k++;
    const marks = {}; for (let c = k - 1; c <= k + 1; c++) { for (let i = 0; i < days; i++) marks[at(c) + i] = "period"; for (let i = 5; i > 0; i--) marks[egg(c) - i] = "tint"; marks[egg(c)] = "fill"; }
    const n = egg(k), months = iso(n - 5).slice(0, 7) !== iso(at(k + 1)).slice(0, 7);
    return {
      big: { label: "The next ovulation is around", value: say(n), copy: iso(n), note: `fertile days from ${short(n - 5)} to ${short(n)}` },
      picture: h("div", null, h("div", { className: "ma-months" }, h("div", { key: 1 }, monthPicture(n - 5, marks)), months && h("div", { key: 2 }, monthPicture(at(k + 1), marks))), h("p", { className: "ma-keyline" }, h("span", null, h("i", { "data-is": "fill" }), "ovulation"), h("span", null, h("i", { "data-is": "tint" }), "fertile"), h("span", null, h("i", { "data-is": "period" }), "period"))),
      rows: [["Next period", say(at(k + 1)), `in ${count(Math.max(0, at(k + 1) - today()), "day")}`]],
      table: { head: ["Fertile days", "Ovulation", "Period after it"], rows: Array.from({ length: 6 }, (_, i) => [`${short(egg(k + i) - 5)} to ${short(egg(k + i))}`, short(egg(k + i)), short(at(k + i + 1))]), file: "cycle.csv" },
      note: `Worked out from an even cycle, 14 days before the next period. Real cycles move by days, so never rely on it to avoid a pregnancy. ${ESTIMATE}`,
    };
  },
};
