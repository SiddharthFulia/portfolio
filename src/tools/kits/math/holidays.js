// Public holidays that follow a rule, for the page that counts working days.
// Checked day by day against the lists of the governments: gov.uk/bank-holidays
// for 2021 to 2029 and opm.gov (federal holidays) for 2015 to 2030.
import { dayNumber, monthDays, weekday } from "./days.js";

/** Easter Sunday in the Gregorian calendar (the method of Meeus, Jones and Butcher). */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return dayNumber(y, Math.floor(n / 31), (n % 31) + 1);
}
/** The k-th Monday (1) … of a month; k = 0 for the last one. */
const nth = (y, m, wd, k) => { if (!k) { const last = dayNumber(y, m, monthDays(y, m)); return last - ((weekday(last) - wd + 7) % 7); } const first = dayNumber(y, m, 1); return first + ((wd - weekday(first) + 7) % 7) + (k - 1) * 7; };
/** On a Saturday the Friday before is free, on a Sunday the Monday after. */
const observed = (n) => (weekday(n) === 6 ? n - 1 : weekday(n) === 0 ? n + 1 : n);
/** On a weekend the next Monday is free instead. */
const later = (n) => (weekday(n) === 6 ? n + 2 : weekday(n) === 0 ? n + 1 : n);

const LISTS = {
  in: (y) => [[dayNumber(y, 1, 26), "Republic Day"], [dayNumber(y, 8, 15), "Independence Day"], [dayNumber(y, 10, 2), "Gandhi Jayanti"]],
  us: (y) => [
    [observed(dayNumber(y, 1, 1)), "New Year's Day"], y >= 1986 && [nth(y, 1, 1, 3), "Martin Luther King Jr. Day"], [nth(y, 2, 1, 3), "Washington's Birthday"], [nth(y, 5, 1, 0), "Memorial Day"], y >= 2021 && [observed(dayNumber(y, 6, 19)), "Juneteenth"],
    [observed(dayNumber(y, 7, 4)), "Independence Day"], [nth(y, 9, 1, 1), "Labor Day"], [nth(y, 10, 1, 2), "Columbus Day"], [observed(dayNumber(y, 11, 11)), "Veterans Day"], [nth(y, 11, 4, 4), "Thanksgiving Day"], [observed(dayNumber(y, 12, 25)), "Christmas Day"],
  ],
  uk: (y) => {
    const e = easter(y), x = dayNumber(y, 12, 25), wd = weekday(x);
    return [
      [later(dayNumber(y, 1, 1)), "New Year's Day"], [e - 2, "Good Friday"], [e + 1, "Easter Monday"],
      [y === 2020 ? dayNumber(2020, 5, 8) : nth(y, 5, 1, 1), "Early May bank holiday"], [y === 2022 ? dayNumber(2022, 6, 2) : nth(y, 5, 1, 0), "Spring bank holiday"], [nth(y, 8, 1, 0), "Summer bank holiday"],
      [wd === 6 || wd === 0 ? dayNumber(y, 12, 27) : x, "Christmas Day"], [wd === 6 ? x + 3 : wd === 5 ? x + 3 : x + 1, "Boxing Day"],
      ...({ 2022: [[dayNumber(2022, 6, 3), "Platinum Jubilee"], [dayNumber(2022, 9, 19), "State funeral of Queen Elizabeth II"]], 2023: [[dayNumber(2023, 5, 8), "Coronation of King Charles III"]] }[y] ?? []),
    ];
  },
  de: (y) => {
    const e = easter(y);
    return [[dayNumber(y, 1, 1), "New Year's Day"], [e - 2, "Good Friday"], [e + 1, "Easter Monday"], [dayNumber(y, 5, 1), "Labour Day"], [e + 39, "Ascension Day"], [e + 50, "Whit Monday"], y >= 1990 && [dayNumber(y, 10, 3), "German Unity Day"], y === 2017 && [dayNumber(2017, 10, 31), "Reformation Day"], [dayNumber(y, 12, 25), "Christmas Day"], [dayNumber(y, 12, 26), "Second Christmas Day"]];
  },
};
/** key: [name in the list, what is not in it, first year for which these rules are right] */
export const COUNTRIES = {
  in: ["India, the three national days", "Every state adds holidays of its own: write them below.", 1950],
  us: ["United States, federal", "Many employers give fewer days than the federal offices.", 1978],
  uk: ["England and Wales", "Scotland and Northern Ireland have other days.", 1978],
  de: ["Germany, in every state", "Most states add one to four days: write them below.", 1995],
};
/** The holidays of a country from day a to day b, in order: [[day number, name], …] */
export function holidaysOf(country, a, b, yearOf) {
  const out = [];
  // one year more: New Year's Day of the next one can be a Friday in December
  for (let y = yearOf(a); y <= yearOf(b) + 1; y++) for (const h of LISTS[country](y)) if (h && h[0] >= a && h[0] <= b) out.push(h);
  return out.sort((p, q) => p[0] - q[0]);
}
