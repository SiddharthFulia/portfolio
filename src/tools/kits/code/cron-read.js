// Five parts of a cron line: read, put into words, and the next times. The rules
// are those of the cron most Linux systems have (Vixie, crontab(5)): when day
// and weekday are both given and neither starts with *, one of them is enough.
import { problem } from "../../problem.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const PARTS = [
  { id: "minute", label: "Minute", min: 0, max: 59 }, { id: "hour", label: "Hour", min: 0, max: 23 }, { id: "day", label: "Day of the month", min: 1, max: 31 },
  { id: "month", label: "Month", min: 1, max: 12, names: MONTHS.map((m) => m.slice(0, 3).toLowerCase()), first: 1 }, { id: "weekday", label: "Weekday", min: 0, max: 7, names: DAYS.map((d) => d.slice(0, 3).toLowerCase()), first: 0 },
];
const MACROS = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };

function readPart(text, part) {
  const { label, min, max, names, first } = part, name = label.toLowerCase();
  if (/[LW#]/.test(text) && !/^[a-z]{3}/i.test(text)) problem(`The ${name} ${text} uses L, W or #. Some schedulers know them, the cron of Linux does not.`);
  if (text === "?") problem(`A ? is for other schedulers, such as Quartz. Write * for the ${name}.`);
  const number = (s) => {
    const n = names?.indexOf(s.toLowerCase()) ?? -1;
    if (n >= 0) return n + first;
    if (!/^\d+$/.test(s)) problem(names ? `“${s}” is no ${name}. Write a number from ${min} to ${max}, or ${names[0]}, ${names[1]} and so on.` : `“${s}” is no ${name}. Write a number from ${min} to ${max}, or *.`);
    if (Number(s) < min || Number(s) > max) problem(`The ${name} ${s} does not exist. It goes from ${min} to ${max}.`);
    return Number(s);
  };
  const set = new Set();
  const items = text.split(",").map((item) => {
    if (!item) problem(`There is a comma too many in the ${name}.`);
    const [range, step, more] = item.split("/");
    if (more != null || step === "") problem(`Write a step in the ${name} like */5 or 10-40/5.`);
    const by = step == null ? 1 : /^\d+$/.test(step) ? Number(step) : problem(`The step “${step}” of the ${name} is not a number.`);
    if (by < 1) problem(`A step of 0 in the ${name} never moves on. Write */5 or another number.`);
    let from, to;
    if (range === "*") [from, to] = [min, part.id === "weekday" ? 6 : max];
    else if (range.includes("-")) { const ends = range.split("-"); if (ends.length > 2) problem(`Write a range in the ${name} like 1-5.`); [from, to] = ends.map(number); if (from > to) problem(`The range ${range} of the ${name} runs backwards. ${part.id === "weekday" || part.id === "hour" ? `Write it in two pieces: ${from}-${part.id === "hour" ? 23 : 6},0-${to}.` : "Write the smaller number first."}`); } else { from = number(range); to = step == null ? from : part.id === "weekday" ? 6 : max; }
    for (let n = from; n <= to; n += by) set.add(part.id === "weekday" ? n % 7 : n);
    return { all: range === "*", from, to, by, one: range !== "*" && !range.includes("-") && step == null, open: range !== "*" && !range.includes("-") && step != null };
  });
  return { text, items, set, list: [...set].sort((a, b) => a - b), star: text.startsWith("*"), any: set.size === (part.id === "weekday" ? 7 : max - min + 1) };
}

export function readCron(line) {
  const text = line.trim();
  if (!text) problem("Write the five parts, for example 30 9 * * 1-5.");
  if (/^@reboot$/i.test(text)) problem("@reboot runs once after the computer starts. It has no times to show.");
  if (text.startsWith("@") && !MACROS[text.toLowerCase()]) problem(`Cron does not know ${text.split(/\s/)[0]}. It knows @hourly, @daily, @weekly, @monthly, @yearly and @reboot.`);
  const words = (MACROS[text.toLowerCase()] ?? text).split(/\s+/);
  if (words.length === 6 || words.length === 7) problem(`These are ${words.length} parts. Cron has five: minute, hour, day, month, weekday. Schedulers with seconds put them in front; leave the first part out here.`);
  if (words.length !== 5) problem(`There ${words.length === 1 ? "is 1 part" : `are ${words.length} parts`}. Cron needs five: minute, hour, day of the month, month and weekday.`);
  const [minute, hour, day, month, weekday] = words.map((w, i) => readPart(w, PARTS[i]));
  return { minute, hour, day, month, weekday, words, either: !day.star && !weekday.star };
}

const two = (n) => String(n).padStart(2, "0");
const and = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);
const nth = (n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
const step = (p) => (p.items.length === 1 && p.items[0].by > 1 && p.items[0].all ? p.items[0].by : 0);
const spans = (list, say) => { const out = []; for (let i = 0; i < list.length;) { let k = i; while (list[k + 1] === list[k] + 1) k += 1; out.push(k - i > 1 ? `${say(list[i])} to ${say(list[k])}` : k > i ? `${say(list[i])}, ${say(list[k])}` : say(list[i])); i = k + 1; } return and(out.join(", ").split(", ")); };

/** The line as a sentence. */
export function sayCron(c) {
  const { minute: m, hour: h, day, month, weekday } = c;
  let time;
  const each = step(m);
  const hours = () => { const s = step(h); return s ? (24 % s ? `in the hours ${spans(h.list, (n) => two(n))}` : `in every ${nth(s)} hour from 00:00`) : `in the hours ${spans(h.list, two)}`; };
  if (m.list.length * h.list.length <= 6) time = `At ${and(h.list.flatMap((a) => m.list.map((b) => `${two(a)}:${two(b)}`)))}`;
  else if (m.list.length === 1 && h.any) time = m.list[0] ? `Every hour, ${m.list[0]} ${m.list[0] === 1 ? "minute" : "minutes"} past` : "Every hour, on the hour";
  else if (m.list.length === 1 && step(h) && 24 % step(h) === 0) time = `Every ${step(h)} hours from 00:${two(m.list[0])}`;
  else if (m.list.length === 1 && h.items.length === 1 && h.items[0].by === 1) time = `Every hour from ${two(h.items[0].from)}:${two(m.list[0])} to ${two(h.items[0].to)}:${two(m.list[0])}`;
  else {
    const minutes = m.any ? "Every minute" : each && 60 % each === 0 ? `Every ${each} minutes` : m.list.length === 1 ? `At minute ${m.list[0]}` : `At the minutes ${spans(m.list, String)}`;
    if (h.list.length === 1) time = `${minutes} from ${two(h.list[0])}:00 to ${two(h.list[0])}:59`;
    else time = h.any ? (m.any || (each && 60 % each === 0) ? minutes : `${minutes} of every hour`) : h.items.length === 1 && h.items[0].by === 1 && !h.items[0].one ? `${minutes} from ${two(h.items[0].from)}:00 to ${two(h.items[0].to)}:59` : `${minutes} ${hours()}`;
  }
  const week = weekday.any ? "" : weekday.list.join() === "1,2,3,4,5" ? "Monday to Friday" : weekday.list.join() === "0,6" ? "Saturday and Sunday" : spans(weekday.list, (n) => DAYS[n]);
  const days = day.any ? "" : step(day) ? `every ${nth(step(day))} day of the month, counted from the 1st` : `the ${spans(day.list, nth)}`;
  const inMonths = month.any ? "" : ` in ${spans(month.list, (n) => MONTHS[n - 1])}`;
  const onDays = days && `on ${days}${step(day) ? inMonths : month.any ? " of every month" : ` of ${spans(month.list, (n) => MONTHS[n - 1])}`}`;
  const onWeek = week && (/ to /.test(week) && !/,/.test(week) ? `from ${week}` : `on ${week}`);
  const when = days && week ? (c.either ? `${onDays}, and also on every ${week.replace(/^(\w+) to /, "day from $1 to ")}${inMonths}` : `${onDays}, when it is a ${week.replace(/ and /, " or ")}`) : onDays || (onWeek ? `${onWeek}${inMonths}` : `every day${inMonths}`);
  return `${time}${when === "every day" && /^Every/.test(time) ? "" : `, ${when}`}.`;
}

const fits = (c, d, dow) => { const a = c.day.set.has(d), b = c.weekday.set.has(dow); return c.either ? a || b : a && b; };
/** The next times as { y, m, d, h, min, dow }, counted on a plain calendar from `from` = [y, m, d, h, min]. */
export function nextTimes(c, from, n = 10, most = 366 * 9) {
  const out = [];
  const day = new Date(Date.UTC(from[0], from[1] - 1, from[2]));
  for (let k = 0; k < most && out.length < n; k++, day.setUTCDate(day.getUTCDate() + 1)) {
    const y = day.getUTCFullYear(), m = day.getUTCMonth() + 1, d = day.getUTCDate(), dow = day.getUTCDay();
    if (!c.month.set.has(m) || !fits(c, d, dow)) continue;
    for (const h of c.hour.list) for (const min of c.minute.list) { if (k === 0 && (h < from[3] || (h === from[3] && min <= from[4]))) continue; if (out.length < n) out.push({ y, m, d, h, min, dow }); }
  }
  return out;
}
/** What the clocks of a place do to a time that was read off a calendar: when it really is, and "gone" or "twice". */
export function onClock(t, zone, at, wallOf) {
  const ms = at(zone, t.y, t.m, t.d, t.h * 60 + t.min), same = (x) => { const w = wallOf(zone, x); return w.h === t.h && w.min === t.min && w.d === t.d; };
  return { ms, odd: !same(ms) ? "gone" : same(ms + 36e5) || same(ms + 18e5) ? "twice" : "" };
}
/** Seven days from today, 24 numbers each: how often it runs in that hour. */
export function weekOf(c, from) {
  return Array.from({ length: 7 }, (_, k) => {
    const t = new Date(Date.UTC(from[0], from[1] - 1, from[2] + k)), on = c.month.set.has(t.getUTCMonth() + 1) && fits(c, t.getUTCDate(), t.getUTCDay());
    return { d: t.getUTCDate(), dow: t.getUTCDay(), hours: Array.from({ length: 24 }, (_, h) => (on && c.hour.set.has(h) ? c.minute.list.length : 0)) };
  });
}
export { DAYS, MONTHS, two };
/** The line for the crontab. A % there means a line end, so it gets a backslash. */
export const crontabLine = (words, command, log) => `${words.join(" ")} ${command.trim().replace(/(?<!\\)%/g, "\\%")}${log ? ` >> ${log.trim()} 2>&1` : ""}`;
