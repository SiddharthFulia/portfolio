// The lines of a log: when, how bad, and which lines belong together.
import { problem } from "../../problem.js";
import { slow, tooLong } from "./slow.js";

export const LEVELS = ["error", "warn", "info", "debug", "none"];
const WORDS = [["error", /\b(?:error|err|fatal|critical|crit|alert|emerg(?:ency)?|severe|panic|exception|failed|failure)\b/i], ["warn", /\b(?:warn(?:ing)?|deprecated)\b/i], ["debug", /\b(?:debug|trace|verbose|fine(?:r|st)?|silly)\b/i], ["info", /\b(?:info(?:rmation)?|notice|log)\b/i]];
const NUMBER = { 10: "debug", 20: "debug", 30: "info", 40: "warn", 50: "error", 60: "error" }; // pino, bunyan
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");

/** Milliseconds, or null. Without a zone the time is read as it stands. */
export function timeIn(line) {
  const s = line.slice(0, 240);
  let m = /(\d{4})[-/](\d\d)[-/](\d\d)[T ](\d\d):(\d\d):(\d\d)(?:[.,](\d{1,9}))?\s?(Z|[-+]\d\d:?\d\d)?/.exec(s);
  if (m) { const zone = m[8] && m[8] !== "Z" ? (m[8][0] === "-" ? -1 : 1) * (Number(m[8].slice(1, 3)) * 60 + Number(m[8].slice(-2))) : 0; const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], Number((m[7] ?? "0").padEnd(3, "0").slice(0, 3))) - zone * 60000; return +m[2] <= 12 && +m[3] <= 31 && +m[4] < 24 ? t : null; }
  m = /(\d\d)\/([A-Z][a-z]{2})\/(\d{4}):(\d\d):(\d\d):(\d\d)(?: ([-+])(\d\d)(\d\d))?/.exec(s); // web servers
  if (m) { const k = MONTHS.indexOf(m[2].toLowerCase()); return k < 0 ? null : Date.UTC(+m[3], k, +m[1], +m[4], +m[5], +m[6]) - (m[7] ? (m[7] === "-" ? -1 : 1) * (+m[8] * 60 + +m[9]) * 60000 : 0); }
  m = /^(?:<\d+>)?([A-Z][a-z]{2}) +(\d{1,2}) (\d\d):(\d\d):(\d\d)/.exec(s); // syslog, which has no year
  if (m) { const k = MONTHS.indexOf(m[1].toLowerCase()); return k < 0 ? null : Date.UTC(2000, k, +m[2], +m[3], +m[4], +m[5]); }
  m = /"(?:time|timestamp|ts|@timestamp)"\s*:\s*(\d{10}(?:\.\d+)?|\d{13})\b/.exec(line);
  if (m) return m[1].length === 13 ? Number(m[1]) : Math.round(Number(m[1]) * 1000);
  return null;
}
export function levelOf(line) {
  const named = /"(?:level|severity|lvl|levelname)"\s*:\s*(?:"(\w+)"|(\d+))/i.exec(line) ?? /\b(?:level|lvl|severity)=(?:"?(\w+))/i.exec(line);
  if (named?.[2]) return NUMBER[named[2]] ?? "none";
  if (named?.[1]) return WORDS.find(([, w]) => w.test(named[1]))?.[0] ?? "none";
  // GET /x HTTP/1.1" 503: the number says how it went
  const web = /" (\d{3}) (?:\d+|-)/.exec(line);
  if (web) return web[1] >= "500" ? "error" : web[1] >= "400" ? "warn" : "info";
  // a word in capitals or in brackets near the beginning counts more than one inside a sentence
  const head = line.slice(0, 160), said = /(?:^|[\s[(|:<])(TRACE|DEBUG|VERBOSE|INFO|NOTICE|WARN|WARNING|ERROR|ERR|FATAL|CRITICAL|CRIT|SEVERE|PANIC|ALERT|EMERG)(?=$|[\s\])|:>,])/.exec(head) ?? /[[(<](trace|debug|verbose|info|notice|warn|warning|error|err|fatal|critical|crit)[\])>]/i.exec(head) ?? /(?:^|\s)(trace|debug|verbose|info|notice|warn|warning|error|fatal|critical):/i.exec(head);
  if (said) return WORDS.find(([, w]) => w.test(said[1]))[0];
  return /\b(?:error|exception|fatal|panic|failed)\b/i.test(head) ? "error" : /\bwarn(?:ing)?\b/i.test(head) ? "warn" : "none";
}
/** Lines that go on with the one before: "    at main.js:3", "Caused by: …", an indented rest. */
const GOES_ON = /^(?:\s+\S|Caused by:|Traceback |\.\.\. \d+ more|[)\]}]+[,;]?$)/;

/** { lines, level: Uint8Array, time: Float64Array, first: Int32Array } */
export function readLog(text) {
  tooLong(text);
  const lines = text.replace(/\u001b\[[\d;]*[A-Za-z]/g, "").split(/\r\n|\n|\r/);
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (!lines.length) problem("There are no lines in it.");
  const n = lines.length, level = new Uint8Array(n), time = new Float64Array(n), first = new Int32Array(n);
  let last = 4, when = NaN, at = 0;
  for (let i = 0; i < n; i++) {
    const s = lines[i], t = timeIn(s);
    if (t === null && i > 0 && (GOES_ON.test(s) || !s.trim())) { level[i] = last; time[i] = when; first[i] = at; continue; }
    last = LEVELS.indexOf(levelOf(s)); if (t !== null) when = t; at = i;
    level[i] = last; time[i] = when; first[i] = i;
  }
  return { lines, level, time, first };
}
export const openLog = { run: slow("openLog", (text) => readLog(text)) };

/** The numbers of the lines to show. A stack under a line comes along with it. */
export function linesFor({ lines, level, first }, { levels, word, not, regex }) {
  let hit = null, miss = null;
  if (regex && word) { try { const r = new RegExp(word, "i"); hit = (s) => r.test(s); } catch { problem(`“${word}” is not a correct regular expression. Switch it off to search for these signs themselves.`); } } else if (word) { const w = word.toLowerCase(); hit = (s) => s.toLowerCase().includes(w); }
  if (not) { const w = not.toLowerCase(); miss = (s) => s.toLowerCase().includes(w); }
  const show = LEVELS.map((l) => levels.includes(l)), out = [];
  for (let i = 0; i < lines.length;) {
    let end = i + 1;
    while (end < lines.length && first[end] === i) end++;
    if (show[level[i]]) { let good = !hit; for (let k = i; !good && k < end; k++) good = hit(lines[k]); if (good && miss) for (let k = i; good && k < end; k++) good = !miss(lines[k]); if (good) for (let k = i; k < end; k++) out.push(k); }
    i = end;
  }
  return out;
}
/** How many lines in each part of the time: { from, to, bars: [[error, warn, rest]] } */
export function barsFor({ time, level, first }, list, n = 60) {
  let from = Infinity, to = -Infinity;
  for (const t of time) if (!Number.isNaN(t)) { if (t < from) from = t; if (t > to) to = t; }
  if (!(to > from)) return null;
  const bars = Array.from({ length: n }, () => [0, 0, 0]);
  for (const i of list) if (first[i] === i && !Number.isNaN(time[i])) bars[Math.min(n - 1, Math.floor(((time[i] - from) / (to - from)) * n))][level[i] === 0 ? 0 : level[i] === 1 ? 1 : 2]++;
  return { from, to, bars };
}
