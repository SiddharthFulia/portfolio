// Between two dates, on from one, and what is special about a day.
import { circle, h as el, line, path, picture, rect, text } from "./draw.js";
import { MONTHS, WEEK, addMonths, between, day, dayNumber, fromNumber, iso, isLeap, isoWeek, isoWeeks, monthDays, say, short, today, weekday } from "./days.js";
import { steps } from "./fractions.js";
import { COUNTRIES, holidaysOf } from "./holidays.js";
import { moonAt, phaseName } from "./moon.js";
import { count, fixed, list, need, problem } from "./say.js";

const fmt = (n) => n.toLocaleString("en-US");
// about today, until somebody chooses a day (parts/values.js)
const NOW = { type: "date", now: true, default: () => iso(today()) }, MIDDAY = 0.5;
export const spell = ({ years, months, days }) => list([years && count(years, "year"), months && count(months, "month"), (days || (!years && !months)) && count(days, "day")].filter(Boolean));
const EARLY = dayNumber(1582, 10, 15), old = (n) => (n < EARLY ? "Before 15 October 1582 people used the Julian calendar, so old documents can show another date." : undefined);

/** A month as on the wall, some days marked: { dayNumber: "fill" | "tint" | "ring" } */
export function monthPicture(n, marks = {}, { start = 1, title } = {}) {
  const { y, m } = fromNumber(n), first = dayNumber(y, m, 1), lead = (weekday(first) - start + 7) % 7, rows = Math.ceil((lead + monthDays(y, m)) / 7);
  return picture(title ?? `${MONTHS[m - 1]} ${y}`, 62 + rows * 36, (w) => {
    const one = Math.min(52, w / 7), L = (w - one * 7) / 2;
    return [text(w / 2, 14, `${MONTHS[m - 1]} ${y}`, { cls: "t" }), Array.from({ length: 7 }, (_, i) => text(L + (i + 0.5) * one, 42, WEEK[(i + start) % 7].slice(0, 2), { cls: "t2" })),
      Array.from({ length: monthDays(y, m) }, (_, i) => { const k = lead + i, cx = L + ((k % 7) + 0.5) * one, cy = 74 + Math.floor(k / 7) * 36, mark = marks[first + i]; return [mark && (mark === "ring" ? circle(cx, cy, 16, "ink") : rect(cx - Math.min(one / 2, 26) + 2, cy - 16, Math.min(one, 52) - 4, 32, mark, { rx: 10 })), text(cx, cy, String(i + 1), { cls: mark === "fill" ? "on" : "in", style: mark || weekday(first + i) % 6 ? undefined : { opacity: 0.6 } })]; })];
  }, { max: 440 });
}
/** The time between two days as a band with its months or years. */
function band(a, b) {
  const all = b - a || 1, A = fromNumber(a), B = fromNumber(b), months = all < 800;
  return picture(`From ${short(a)} to ${short(b)}`, 84, (w) => {
    const X = (n) => 2 + ((n - a) / all) * (w - 4), cuts = [];
    if (months) for (let k = A.y * 12 + A.m; k <= B.y * 12 + B.m - 1; k++) cuts.push([dayNumber(Math.floor(k / 12), (k % 12) + 1, 1), MONTHS[k % 12].slice(0, 3)]);
    else { const jump = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 5000].find((s) => (B.y - A.y) / s < w / 46) ?? 10000; for (let y = Math.ceil((A.y + 1) / jump) * jump; y <= B.y; y += jump) cuts.push([dayNumber(y, 1, 1), String(y)]); }
    let last = -99;
    return [rect(2, 26, w - 4, 26, "fill", { rx: 9 }), cuts.map(([n, name], i) => { const x = X(n), next = X(cuts[i + 1]?.[0] ?? b), show = months ? next - x > 30 : true, at = months ? (x + next) / 2 : x, ok = show && at - last > 40 && at > 22 && at < w - 16; if (ok) last = at; return [line(x, 26, x, 52, "thin", { style: { stroke: "var(--surface-1)", strokeWidth: 2 } }), ok && text(at, 70, name, { cls: "t2" })]; }), text(2, 12, short(a), { anchor: "start" }), text(w - 2, 12, short(b), { anchor: "end" })];
  });
}

export const daysBetweenDates = {
  kind: "form",
  fields: [
    { id: "from", label: "From", ...NOW },
    { id: "to", label: "To", type: "date", now: true, default: () => { const { y, m, d } = fromNumber(today()); return iso(dayNumber(y + 1, m === 12 && d > 20 ? 7 : 1, 1)); } },
    { id: "both", label: "Count the last day too", type: "switch", hint: "For days of holiday or rent, where both ends count" },
  ],
  compute({ from, to, both }) {
    let a = day(from, "Choose the first date."), b = day(to, "Choose the second date.");
    const back = a > b; if (back) [a, b] = [b, a];
    const n = b - a + (both ? 1 : 0), exact = between(a, b + (both ? 1 : 0)); let work = 0;
    const weeks = Math.floor(n / 7); work = weeks * 5; for (let i = weeks * 7; i < n; i++) if (weekday(a + i + (both ? 0 : 1)) % 6) work++;
    return {
      big: { label: both ? "Days, first and last included" : back ? "Days between, the second date is earlier" : "Days between them", value: `${fmt(n)} ${n === 1 ? "day" : "days"}`, copy: String(n), note: exact.all ? spell(exact) : weeks ? `${count(weeks, "week")}${n % 7 ? ` and ${count(n % 7, "day")}` : ""}` : undefined },
      picture: band(a, b),
      rows: [["Weeks", `${count(weeks, "week")}${n % 7 ? ` and ${count(n % 7, "day")}` : ""}`], ["Whole months", fmt(exact.all)], ["Monday to Friday", fmt(work)], ["Saturdays and Sundays", fmt(n - work)], ["Hours", fmt(n * 24), "24 for each day"], ["From", say(a), both ? undefined : "this day is not counted"], ["To", say(b)]],
      note: old(a),
    };
  },
};

const WEEKENDS = { sat: [6, 0], fri: [5, 6], sun: [0], none: [] }, WEEKEND = { id: "off", label: "Weekend", type: "choice", options: [["sat", "Sat, Sun"], ["fri", "Fri, Sat"], ["sun", "Sunday"], ["none", "None"]], wide: true };
function readDates(t) {
  return new Set(String(t).split(/[\n;,]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
    const a = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), b = s.match(/^(\d{1,2})[./ -]+(?:(\d{1,2})[./ -]+|([a-z]+)[.,]?[\s-]+)(\d{4})$/i), m = b?.[3] ? MONTHS.findIndex((x) => x.toLowerCase().startsWith(b[3].toLowerCase().slice(0, 3))) + 1 : b?.[2];
    const p = a ? a.slice(1).map(Number) : b && m ? [Number(b[4]), Number(m), Number(b[1])] : null;
    if (!p) problem(`Write holidays like 2026-12-25 or 25 December 2026. “${s.slice(0, 30)}” is something else.`);
    if (p[1] > 12) problem(`Write the day first, then the month: “${s.slice(0, 30)}” has no month ${p[1]}.`);
    return day(`${String(p[0]).padStart(4, "0")}-${String(p[1]).padStart(2, "0")}-${String(p[2]).padStart(2, "0")}`);
  }));
}
const months = (n) => { const { y, m } = fromNumber(n); return y * 12 + m; };
export const workingDays = {
  kind: "form",
  fields: [
    { id: "from", label: "First day", ...NOW }, { id: "to", label: "Last day", type: "date", now: true, default: () => iso(addMonths(today(), 1)) }, WEEKEND,
    { id: "land", label: "Take out the holidays of", type: "choice", list: true, wide: true, options: [["none", "No country"], ...Object.entries(COUNTRIES).map(([k, v]) => [k, v[0]])] },
    { id: "holidays", label: "More days off", type: "area", rows: 1, default: "", placeholder: "26 January 2027", hint: "One in each line, the day before the month: 26/01/2027 or 2027-01-26" },
    { id: "hours", label: "Hours in a day", type: "number", default: "8", under: true },
  ],
  compute({ from, to, off, land, holidays, hours }) {
    let a = day(from, "Choose the first day."), b = day(to, "Choose the last day."); if (a > b) [a, b] = [b, a];
    if (b - a > 400_000) problem("Up to a thousand years at once, please.");
    const free = WEEKENDS[off], own = readDates(holidays), known = new Map([...(COUNTRIES[land] ? holidaysOf(land, a, b, (n) => fromNumber(n).y) : []), ...[...own].filter((n) => n >= a && n <= b).map((n) => [n, "Your own"])]), h = need(hours, "Write the hours of a working day, for example 8.", { min: 0, max: 24 });
    let work = 0, rest = 0, feast = 0; const marks = {};
    for (let n = a; n <= b; n++) { if (free.includes(weekday(n))) rest++; else if (known.has(n)) feast++; else { work++; if (n - a < 99) marks[n] = "fill"; continue; } if (n - a < 99) marks[n] = known.has(n) ? "period" : "tint"; }
    const feasts = [...known].sort((p, q) => p[0] - q[0]), [, missing, since] = COUNTRIES[land] ?? [], early = since && fromNumber(a).y < since;
    return {
      big: { label: "Working days, first and last included", value: fmt(work), note: `${fixed(work * h)} hours` },
      picture: el("div", null, el("div", { className: "ma-months" }, Array.from({ length: Math.min(3, months(b) - months(a) + 1) }, (_, i) => el("div", { key: i }, monthPicture(addMonths(a - fromNumber(a).d + 1, i), marks)))),
        el("p", { className: "ma-keyline" }, [["fill", "Working day"], rest > 0 && ["tint", "Weekend"], feasts.length > 0 && ["period", "Holiday"]].filter(Boolean).map(([is, name]) => el("span", { key: is }, el("i", { "data-is": is }), name)), months(b) - months(a) > 2 && el("span", null, "The first three months"))),
      rows: [["Days altogether", fmt(b - a + 1)], ["Weekend days", fmt(rest)], ["Holidays on working days", fmt(feast)], ["From", say(a)], ["To", say(b)]],
      table: feasts.length ? { head: ["Holiday", "Date", "Taken out"], rows: feasts.map(([n, name]) => [name, `${WEEK[weekday(n)].slice(0, 3)}, ${short(n)}`, free.includes(weekday(n)) ? "on a weekend" : "yes"]), file: "holidays.csv" } : undefined,
      note: missing && `${missing}${early ? ` Before ${since} the holidays were partly others.` : ""}`,
    };
  },
};

export const addDaysToDate = {
  kind: "form",
  fields: [
    { id: "from", label: "Start", ...NOW },
    { id: "way", label: "Go", type: "choice", options: [["on", "Forward"], ["back", "Back"]] },
    { id: "n", label: "How many", type: "number", default: "90" },
    { id: "unit", label: "Of what", type: "choice", options: [["d", "Days"], ["w", "Weeks"], ["m", "Months"], ["y", "Years"], ["b", "Working days, Monday to Friday"], ["h", "Hours, from midnight"]] },
  ],
  compute({ from, way, n: tn, unit }) {
    const a = day(from, "Choose the date to start from."), n = need(tn, "Write how many, a whole number such as 90.", { min: -1_000_000, max: 1_000_000 }) * (way === "back" ? -1 : 1);
    if (!Number.isInteger(n)) problem("Write a whole number, for example 90.");
    let b;
    if (unit === "d") b = a + n; else if (unit === "w") b = a + n * 7; else if (unit === "m") b = addMonths(a, n); else if (unit === "y") b = addMonths(a, n * 12); else if (unit === "h") b = a + Math.floor(n / 24); else { b = a; const s = Math.sign(n); let left = Math.abs(n); const weeks = Math.floor(left / 5); b += s * weeks * 7; left -= weeks * 5; while (left) { b += s; if (weekday(b) % 6) left--; } while (weekday(b) % 6 === 0 && n) b -= s; }
    if (fromNumber(b).y < 1 || fromNumber(b).y > 99999) problem("That lands outside the calendar. Use a smaller number.");
    const t = b - today(), same = fromNumber(a).y === fromNumber(b).y && fromNumber(a).m === fromNumber(b).m;
    return {
      big: { label: `${count(Math.abs(n), { d: "day", w: "week", m: "month", y: "year", b: "working day", h: "hour" }[unit])} ${n < 0 ? "before" : "after"} ${short(a)}`, value: say(b), copy: iso(b), note: t === 0 ? "that is today" : t > 0 ? `in ${count(t, "day")} from today` : `${count(-t, "day")} ago` },
      picture: monthPicture(b, { [b]: "fill", ...(same ? { [a]: "ring" } : {}) }),
      rows: [["As a date for computers", iso(b)], ["Days from the start", fmt(b - a)], ["Week", `${isoWeek(b).week} of ${isoWeek(b).year}`], unit === "h" && n % 24 !== 0 && ["Time of day", `${String(((n % 24) + 24) % 24).padStart(2, "0")}:00`]].filter(Boolean),
      note: (unit === "m" || unit === "y") && fromNumber(a).d !== fromNumber(b).d ? "That month is shorter, so the last day of it is meant." : old(b),
    };
  },
};

const SIGNS = [[1, 20, "Aquarius"], [2, 19, "Pisces"], [3, 21, "Aries"], [4, 20, "Taurus"], [5, 21, "Gemini"], [6, 21, "Cancer"], [7, 23, "Leo"], [8, 23, "Virgo"], [9, 23, "Libra"], [10, 23, "Scorpio"], [11, 22, "Sagittarius"], [12, 22, "Capricorn"]];
const sign = (m, d) => (SIGNS.filter(([a, b]) => m > a || (m === a && d >= b)).at(-1) ?? SIGNS.at(-1))[2];
const born = (v, at) => { const a = day(v, "Choose the date of birth."); if (a > at) problem("This date of birth is later than the day you ask about."); if (at - a > 55_000) problem("That would be older than anybody ever was. Check the year."); return a; };
const BIRTH = { id: "born", label: "Date of birth", type: "date", default: "1995-06-15" };

export const ageCalculator = {
  kind: "form",
  fields: [BIRTH, { id: "at", label: "Age on this day", ...NOW }],
  compute({ born: tb, at: ta }) {
    const at = day(ta, "Choose the day you want to know the age on."), a = born(tb, at), age = between(a, at), next = addMonths(a, (age.years + (age.months || age.days ? 1 : 0)) * 12), left = next - at, weeks = Math.floor((at - a) / 7);
    return {
      big: { label: "Age", value: spell(age), copy: String(age.years), note: left === 0 ? "Happy birthday" : `the next birthday is in ${count(left, "day")}, a ${WEEK[weekday(next)]}` },
      picture: lifeInWeeks(weeks),
      rows: [["In months", fmt(age.all)], ["In weeks", fmt(weeks)], ["In days", fmt(at - a)], ["In hours, about", fmt((at - a) * 24)], ["Born on a", WEEK[weekday(a)]], ["Half birthday", say(addMonths(a, age.all - (age.all % 12) + (age.months >= 6 ? 18 : 6)))]],
      note: fromNumber(a).m === 2 && fromNumber(a).d === 29 ? "Born on 29 February: in other years the birthday is counted on the 28th here. Some countries count 1 March." : undefined,
    };
  },
};
/** Every week of 90 years as a small square, the ones that are over filled. */
function lifeInWeeks(weeks) {
  const cols = 52, years = 90;
  return h2(`${fmt(weeks)} weeks of life so far, on a sheet with ${years} years of 52 weeks`, (w) => {
    const one = Math.min(9, (w - 26) / cols), L = (w - cols * one + 20) / 2, full = Math.floor(weeks / 52.1775), rest = Math.round(weeks - full * 52.1775), box = (n) => Array.from({ length: n }, (_, i) => `M${(i * one).toFixed(2)} 0h${(one - 1.2).toFixed(2)}v${(one - 1.2).toFixed(2)}h-${(one - 1.2).toFixed(2)}z`).join("");
    const row = box(cols);
    return Array.from({ length: years }, (_, y) => [path(row, y < full ? "fill" : "soft", { transform: `translate(${L} ${y * one + 4})` }), y === full && rest > 0 && path(box(Math.min(cols, rest)), "fill", { transform: `translate(${L} ${y * one + 4})` }), y % 10 === 0 && text(L - 7, y * one + 4 + one / 2, String(y), { cls: "t2", anchor: "end" })]);
  }, (w) => Math.min(9, (w - 26) / cols) * years + 8);
}
const h2 = (label, draw, height) => picture(label, height, draw);

const zodiac = (n) => { try { const y = Number(new Intl.DateTimeFormat("en-u-ca-chinese", { year: "numeric", timeZone: "Asia/Shanghai" }).formatToParts(new Date(n * 864e5 + 4 * 36e5)).find((p) => p.type === "relatedYear")?.value); return Number.isInteger(y) ? `${["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"][(((y - 4) % 12) + 12) % 12]}` : null; } catch { return null; } };
export const birthdayFacts = {
  kind: "form",
  fields: [BIRTH],
  compute({ born: tb }) {
    const at = today(), a = born(tb, at), { m, d, y } = fromNumber(a), moon = moonAt((a + MIDDAY) * 864e5), n = at - a, round = [1000, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000], ahead = round.filter((x) => x > n).slice(0, 2);
    const upcoming = [...ahead.map((x) => [a + x, `${fmt(x)} days old`]), ...[1, 2, 3].map((k) => [a + Math.floor((k * 1e9) / 86400), `${k === 1 ? "a" : k} billion seconds old`])].filter(([x]) => x >= at).sort((p, q) => p[0] - q[0]).slice(0, 4), animal = zodiac(a);
    const nextYear = fromNumber(at).y + (dayNumber(fromNumber(at).y, m, Math.min(d, monthDays(fromNumber(at).y, m))) < at ? 1 : 0);
    return {
      big: { label: `${d} ${MONTHS[m - 1]} ${y} was a`, value: WEEK[weekday(a)], note: `day ${a - dayNumber(y, 1, 1) + 1} of the year, ${fmt(n)} days ago` },
      picture: monthPicture(a, { [a]: "fill" }),
      rows: [["Star sign", sign(m, d)], animal && ["Chinese year of the", animal], ["Moon that day", phaseName(moon.angle), `${Math.round(moon.lit * 100)}% lit`], ...upcoming.map(([x, w]) => [w[0].toUpperCase() + w.slice(1), short(x), WEEK[weekday(x)]]), ["People with your birthday", "about 1 in 365", d === 29 && m === 2 ? "for 29 February it is 1 in 1,461" : undefined]].filter(Boolean),
      table: { head: ["Birthday", "Falls on a", "Age"], rows: Array.from({ length: 12 }, (_, i) => { const b = dayNumber(nextYear + i, m, Math.min(d, monthDays(nextYear + i, m))); return [short(b), WEEK[weekday(b)], String(nextYear + i - y)]; }), file: "birthdays.csv" },
    };
  },
};

export const weekNumber = {
  kind: "form",
  fields: [
    { id: "way", label: "You have", type: "choice", wide: true, options: [["date", "A date"], ["week", "A week number"]] },
    { id: "date", label: "Date", ...NOW, when: (v) => v.way !== "week" },
    { id: "week", label: "Week", type: "number", now: true, default: () => String(isoWeek(today()).week), when: (v) => v.way === "week" }, { id: "year", label: "Year", type: "number", now: true, default: () => String(isoWeek(today()).year), when: (v) => v.way === "week" },
  ],
  compute({ way, date, week, year }) {
    let n;
    if (way === "week") { const y = need(year, "Write the year, for example 2026.", { min: 1, max: 9999 }), w = need(week, "Write the week, a number from 1 to 53.", { min: 1, max: 53 }); if (!Number.isInteger(y) || !Number.isInteger(w)) problem("Week and year have to be whole numbers."); if (w > isoWeeks(y)) problem(`${y} has only ${isoWeeks(y)} weeks.`); const jan4 = dayNumber(y, 1, 4); n = jan4 - ((weekday(jan4) + 6) % 7) + (w - 1) * 7; } else n = day(date);
    const { week: w, year: y } = isoWeek(n), mon = n - ((weekday(n) + 6) % 7), { y: cy } = fromNumber(n), jan1 = dayNumber(cy, 1, 1), us = Math.floor((n - jan1 + weekday(jan1)) / 7) + 1, all = isoWeeks(y);
    return {
      big: way === "week" ? { label: `Week ${w} of ${y}`, value: `${short(mon)} to ${short(mon + 6)}`, note: "Monday to Sunday" } : { label: say(n), value: `Week ${w}`, copy: String(w), note: `of ${y}, from ${short(mon)} to ${short(mon + 6)}` },
      picture: picture(`Week ${w} among the ${all} weeks of ${y}`, 92, (wide) => { const one = (wide - 4) / all, first = mon - (w - 1) * 7; return [Array.from({ length: all }, (_, i) => rect(2 + i * one + 0.5, 30, one - 1.5, i + 1 === w ? 36 : 28, i + 1 === w ? "fill" : i + 1 < w ? "tint" : "soft", { rx: Math.min(4, one / 3) })), MONTHS.map((name, i) => { const x = 2 + ((dayNumber(y, i + 1, 1) - first) / 7) * one; return (wide > 520 || i % 2 === 0) && text(Math.max(14, x + 2), 14, name.slice(0, 3), { cls: "t2", anchor: "start" }); }), text(Math.max(30, Math.min(wide - 30, 2 + (w - 0.5) * one)), 82, `week ${w}`)]; }),
      rows: [["By the American count", `week ${us}`, "it starts on Sunday, and week 1 has 1 January"], ["Day of the year", `${n - jan1 + 1} of ${isLeap(cy) ? 366 : 365}`], ["Weeks in the year", String(all)], ["Written as", `${y}-W${String(w).padStart(2, "0")}`]],
      note: "Counted by the international standard: weeks start on Monday, and week 1 is the one with the first Thursday.",
    };
  },
};

export const dayOfTheWeek = {
  kind: "form",
  fields: [{ id: "date", label: "Date", type: "date", default: "1969-07-20", wide: true }],
  compute({ date }) {
    const n = day(date), { y, m, d } = fromNumber(n), t = n - today(), rest = isLeap(y) ? 366 : 365, no = n - dayNumber(y, 1, 1) + 1;
    return {
      big: { label: `${d} ${MONTHS[m - 1]} ${y} ${t < 0 ? "was" : t > 0 ? "will be" : "is"} a`, value: WEEK[weekday(n)], note: t ? `${count(Math.abs(t), "day")} ${t < 0 ? "ago" : "from today"}` : "today" },
      picture: monthPicture(n, { [n]: "fill" }),
      rows: [["Day of the year", `${no}, with ${rest - no} left`], ["Week", `${isoWeek(n).week} of ${isoWeek(n).year}`], ["Quarter", `${Math.ceil(m / 3)}`], [`${WEEK[weekday(n)]} number`, `${Math.ceil(d / 7)} in ${MONTHS[m - 1]}`]],
      table: { head: ["Year", "The same date is a"], rows: Array.from({ length: 11 }, (_, i) => y - 5 + i).filter((k) => k > 0 && d <= monthDays(k, m)).map((k) => [String(k), WEEK[weekday(dayNumber(k, m, d))]]), file: "weekdays.csv" },
      note: old(n),
    };
  },
};

export const leapYears = {
  kind: "form",
  fields: [{ id: "year", label: "Year", type: "number", now: true, default: () => String(fromNumber(today()).y) }, { id: "to", label: "List leap years to", type: "number", now: true, default: () => String(fromNumber(today()).y + 40) }],
  compute({ year, to }) {
    const y = need(year, "Write a year, for example 2028.", { min: 1, max: 99999 }), end = need(to, "Write the last year of the list, for example 2060.", { min: 1, max: 99999 });
    if (!Number.isInteger(y) || !Number.isInteger(end)) problem("Years are whole numbers, for example 2028.");
    const yes = isLeap(y), [a, b] = [Math.min(y, end), Math.max(y, end)], all = []; for (let k = a; k <= b && all.length < 500; k++) if (isLeap(k)) all.push(k);
    let next = y + 1; while (!isLeap(next)) next++; let before = y - 1; while (before > 0 && !isLeap(before)) before--;
    return {
      big: { label: `${y} is`, value: yes ? "A leap year" : "Not a leap year", note: `February has ${yes ? 29 : 28} days, the year has ${yes ? 366 : 365}` },
      picture: monthPicture(dayNumber(y, 2, 1), yes ? { [dayNumber(y, 2, 29)]: "fill" } : {}),
      rows: [["Leap year before", before > 0 ? String(before) : "none"], ["Leap year after", String(next)]],
      text: all.join(", ") || "none", label: `Leap years from ${a} to ${b}`,
      note: y <= 1582 ? "By the rule of today. In the Julian calendar, which counted until 1582, every fourth year was a leap year." : undefined,
      node: steps([[y % 4 ? "It can't be divided by 4:" : "It can be divided by 4:", y % 4 ? "not a leap year" : "maybe"], y % 4 === 0 && [y % 100 ? "It can't be divided by 100:" : "It can be divided by 100:", y % 100 ? "a leap year" : "then only every fourth of them"], y % 100 === 0 && [y % 400 ? "It can't be divided by 400:" : "It can be divided by 400:", y % 400 ? "not a leap year" : "a leap year"]]),
    };
  },
};
