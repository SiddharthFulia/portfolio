// One pattern for dates, read in one language and written in the others.
import { problem } from "../../problem.js";
import { quoted } from "./common.js";
import { dayOfYear, isoWeek } from "./time.js";

const LANGS = { strf: "Python and strftime", java: "Java, Kotlin, Swift, date-fns", dayjs: "Day.js, Moment.js", php: "PHP", go: "Go", net: ".NET" };
// What it is, then its sign in each of them, - where there is none
const T = `Y4 year|%Y|yyyy|YYYY|Y|2006|yyyy
Y2 year, two digits|%y|yy|YY|y|06|yy
MO2 month, two digits|%m|MM|MM|m|01|MM
MO1 month|%-m|M|M|n|1|M
MO4 name of the month|%B|MMMM|MMMM|F|January|MMMM
MO3 name of the month, short|%b|MMM|MMM|M|Jan|MMM
D2 day, two digits|%d|dd|DD|d|02|dd
D1 day|%-d|d|D|j|2|d
DS day, with a space in front of one digit|%e|-|-|-|_2|-
DO day with st, nd, rd or th|-|-|Do|jS|-|-
DY day of the year, three digits|%j|DDD|-|-|002|-
W4 weekday|%A|EEEE|dddd|l|Monday|dddd
W3 weekday, short|%a|EEE|ddd|D|Mon|ddd
WN weekday as a number, Monday is 1|%u|-|E|N|-|-
W0 weekday as a number, Sunday is 0|%w|-|d|w|-|-
H2 hour to 23, two digits|%H|HH|HH|H|15|HH
H1 hour to 23|%-H|H|H|G|-|H
I2 hour to 12, two digits|%I|hh|hh|h|03|hh
I1 hour to 12|%-I|h|h|g|3|h
MI2 minute, two digits|%M|mm|mm|i|04|mm
MI1 minute|%-M|m|m|-|4|m
S2 second, two digits|%S|ss|ss|s|05|ss
S1 second|%-S|s|s|-|5|s
F6 microseconds|%f|SSSSSS|-|u|000000|ffffff
F3 milliseconds|-|SSS|SSS|v|000|fff
AP AM or PM|%p|a|A|A|PM|tt
ap am or pm|-|-|a|a|pm|-
Z2 offset, +0100|%z|xx|ZZ|O|-0700|-
Z1 offset, +01:00|%:z|xxx|Z|P|-07:00|zzz
TZ name of the time zone|%Z|z|-|T|MST|-
WK week of the year|%V|-|WW|W|-|-
WY year the week belongs to|%G|-|GGGG|o|-|-
EP seconds since 1970|-|-|X|U|-|-`.split("\n").map((l) => { const [head, ...signs] = l.split("|"), i = head.indexOf(" "); return { id: head.slice(0, i), name: head.slice(i + 1), ...Object.fromEntries(Object.keys(LANGS).map((k, n) => [k, signs[n] === "-" ? null : signs[n]])) }; });
const WRONG = { dayjs: { yyyy: "YYYY", yy: "YY", dd: "DD" }, java: { YYYY: "yyyy", YY: "yy", DD: "dd" }, net: { YYYY: "yyyy", DD: "dd" } };

const SAME = { E: "EEE", EE: "EEE", yyy: "yyyy", y: "yyyy", uuuu: "yyyy", uu: "yy", LLLL: "MMMM", LLL: "MMM", Z: "xx", XXX: "xxx", XX: "xx" };

/** A pattern as a list of tokens and plain texts. */
export function readPattern(s, lang) {
  const out = [], text = (t) => { if (typeof out.at(-1) === "string") out[out.length - 1] += t; else out.push(t); }, signs = T.filter((t) => t[lang]).sort((a, b) => b[lang].length - a[lang].length);
  const strange = (w) => problem(lang === "java" && /^Y+$/.test(w) ? `${quoted(w)} is the year a week belongs to, which is wrong around New Year. You probably mean ${w.toLowerCase()}.` : `I don't know the sign ${quoted(w)} in ${LANGS[lang].split(",")[0]}.${WRONG[lang]?.[w] ? ` You probably mean ${WRONG[lang][w]}.` : " Plain words need quotes around them there."}`);
  for (let i = 0; i < s.length;) {
    if (lang === "strf" && s[i] === "%") {
      const long = { "%F": "%Y-%m-%d", "%T": "%H:%M:%S", "%R": "%H:%M", "%D": "%m/%d/%y" }[s.slice(i, i + 2)]; if (long) { out.push(...readPattern(long, lang)); i += 2; continue; }
      if (s[i + 1] === "%") { text("%"); i += 2; continue; } if (s[i + 1] === "n") { text("\n"); i += 2; continue; } if (s.startsWith("%h", i)) { out.push(T.find((t) => t.id === "MO3")); i += 2; continue; }
    }
    if ((lang === "java" || lang === "net") && s[i] === "'") { if (s[i + 1] === "'" && lang === "java") { text("'"); i += 2; continue; } let e = i + 1, t = ""; for (; e < s.length; e++) { if (s[e] !== "'") { t += s[e]; continue; } if (lang === "java" && s[e + 1] === "'") { t += "'"; e += 1; continue; } break; } if (e >= s.length) problem("A ' is never closed."); text(t); i = e + 1; continue; }
    if (lang === "dayjs" && s[i] === "[") { const e = s.indexOf("]", i); if (e < 0) problem("A [ is never closed."); text(s.slice(i + 1, e)); i = e + 1; continue; }
    if ((lang === "php" || lang === "net") && s[i] === "\\") { text(s[i + 1] ?? "\\"); i += 2; continue; }
    if (lang === "dayjs" && s.startsWith("Do", i)) { out.push(T.find((t) => t.id === "DO")); i += 2; continue; }
    if (["java", "dayjs", "net"].includes(lang) && /[A-Za-z]/.test(s[i])) { let k = i; while (s[k] === s[i]) k += 1; const w = s.slice(i, k), hit = signs.find((t) => t[lang] === w) ?? (lang === "java" && SAME[w] ? signs.find((t) => t.java === SAME[w]) : null); if (!hit) strange(w); out.push(hit); i = k; continue; }
    if (lang === "go" && s.startsWith("Z07:00", i)) { out.push(T.find((t) => t.id === "Z1")); i += 6; continue; }
    const hit = signs.find((t) => s.startsWith(t[lang], i) && !(lang === "go" && /^0{3}/.test(t.go) && !/[.,]$/.test(s.slice(0, i))));
    if (hit) { out.push(hit); i += hit[lang].length; continue; }
    if (lang === "strf" && s[i] === "%") strange(s.slice(i, i + 2));
    if (lang === "php" && /[A-Za-z]/.test(s[i])) { const c = { c: "Y-m-d\\TH:i:sP", r: "D, d M Y H:i:s O" }[s[i]]; if (!c) strange(s[i]); out.push(...readPattern(c, "php")); i += 1; continue; }
    text(s[i]); i += 1;
  }
  return out;
}
/** The same in another language, and the names of what it has no sign for. */
export function writePattern(list, lang) {
  const lost = [];
  const text = list.map((p, i) => { if (typeof p === "string") return QUOTE[lang](p); const sign = p[lang]; if (!sign || (lang === "go" && p.id.startsWith("F") && !/[.,]$/.test(typeof list[i - 1] === "string" ? list[i - 1] : ""))) { lost.push(p.name); return ""; } return sign; }).join("");
  // Go has no way to say that a word is only a word: a 1 or a Mon in a text is read as a part of the date
  if (lang === "go" && !lost.length) { const again = readPattern(text, "go"), key = (l) => l.map((p) => (typeof p === "string" ? p : `<${p.id}>`)).join(""); if (key(again) !== key(list)) lost.push("a text that looks like a part of its own pattern"); }
  return { text: lang === "net" && /^[A-Za-z]$/.test(text) ? `%${text}` : text, lost };
}
const words = (t, wrap) => t.replace(/[A-Za-z]+(?:[^A-Za-z'\]\\]*[A-Za-z]+)*/g, wrap); // runs of words, quoted together
const QUOTE = {
  strf: (t) => t.replace(/%/g, "%%"), go: (t) => t, php: (t) => t.replace(/[A-Za-z\\]/g, "\\$&"),
  java: (t) => t.replace(/[A-Za-z']+(?:[^A-Za-z']*[A-Za-z']+)*/g, (w) => (/^'+$/.test(w) ? "''".repeat(w.length) : `'${w.replace(/'/g, "''")}'`)), dayjs: (t) => words(t, (w) => `[${w}]`), net: (t) => words(t.replace(/['"%\\]/g, "\\$&"), (w) => `'${w}'`),
};
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (n, w = 2) => String(n).padStart(w, "0");
/** d holds the local time in its UTC fields; off is the offset in minutes. */
export function format(list, d, off = 0) {
  const Y = d.getUTCFullYear(), M = d.getUTCMonth(), D = d.getUTCDate(), H = d.getUTCHours(), I = H % 12 || 12, m = d.getUTCMinutes(), s = d.getUTCSeconds(), ms = d.getUTCMilliseconds(), sign = off < 0 ? "-" : "+", oh = two(Math.floor(Math.abs(off) / 60)), om = two(Math.abs(off) % 60);
  const of = { Y4: two(Y, 4), Y2: two(Y % 100), MO2: two(M + 1), MO1: M + 1, MO4: MONTHS[M], MO3: MONTHS[M].slice(0, 3), D2: two(D), D1: D, DY: two(dayOfYear(d), 3), DS: String(D).padStart(2, " "), DO: `${D}${D > 3 && D < 21 ? "th" : ["th", "st", "nd", "rd"][D % 10] ?? "th"}`, WN: d.getUTCDay() || 7, W0: d.getUTCDay(), TZ: "UTC", WY: two(isoWeek(d)[0], 4), W4: DAYS[d.getUTCDay()], W3: DAYS[d.getUTCDay()].slice(0, 3), H2: two(H), H1: H, I2: two(I), I1: I, MI2: two(m), MI1: m, S2: two(s), S1: s, F6: two(ms * 1000, 6), F3: two(ms, 3), AP: H < 12 ? "AM" : "PM", ap: H < 12 ? "am" : "pm", Z2: `${sign}${oh}${om}`, Z1: `${sign}${oh}:${om}`, WK: two(isoWeek(d)[1]), EP: Math.floor(d.getTime() / 1000 - off * 60) };
  return list.map((p) => (typeof p === "string" ? p : String(of[p.id]))).join("");
}
export const dateFormat = {
  kind: "form",
  fields: [
    { id: "lang", label: "Pattern of", type: "choice", options: Object.entries(LANGS) },
    { id: "pattern", label: "Pattern", type: "text", default: "", placeholder: "Empty: a usual one", hint: "Leave it empty to start with a usual one." },
    { id: "when", label: "Date to try", type: "datetime", default: "2027-03-05T14:07" },
  ],
  compute({ lang, pattern, when }) {
    const start = readPattern("%a, %-d %b %Y at %H:%M", "strf"), list = pattern.trim() ? readPattern(pattern, lang) : start, m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(when);
    if (!m) problem("Choose a date and a time to try it with.");
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], 9)), mine = writePattern(list, lang), tokens = [...new Map(list.filter((p) => typeof p === "object").map((p) => [p.id, p])).values()];
    if (!tokens.length) problem("There is no part of a date in it yet. Look at the list of signs below by leaving the pattern empty.");
    const rest = Object.keys(LANGS).filter((k) => k !== lang).map((k) => [k, writePattern(list, k)]), lost = rest.filter(([, r]) => r.lost.length), has = (...ids) => list.some((p) => ids.includes(p.id));
    const mixed = pattern.trim() && has("MI2", "MI1") && !has("H2", "H1", "I2", "I1") && has("Y4", "Y2", "D2", "D1") && !has("MO2", "MO1", "MO3", "MO4");
    return {
      big: { label: "It gives", value: format(list, d) },
      rows: [[LANGS[lang], pattern.trim() ? pattern : mine.text], ...rest.filter(([, r]) => !r.lost.length).map(([k, r]) => [LANGS[k], r.text])],
      table: { head: ["Sign", "What it is", "Gives"], rows: (pattern.trim() ? tokens : T.filter((t) => t[lang])).map((t) => [t[lang], t.name[0].toUpperCase() + t.name.slice(1), format([t], d)]), file: "date-format.csv" },
      note: mixed ? `Small ${mine.text.includes("mm") ? "mm" : "m"} are minutes here. The month is written with capitals.` : lost.length ? `${lost.map(([k]) => LANGS[k].split(",")[0]).join(", ")}: no sign for ${[...new Set(lost.flatMap(([, r]) => r.lost))].join(" and ")}.` : lang === "strf" ? "On Windows %-d is written %#d. %:z needs Python 3.12." : lang === "go" ? "Go writes the same moment every time: Monday, 2 January 2006, 15:04:05." : undefined,
    };
  },
};
