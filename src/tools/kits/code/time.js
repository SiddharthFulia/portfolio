// Moments as computers write them: seconds since 1970, spans, and patterns for
// dates in several languages.
import { problem } from "../../problem.js";
import { quoted, show } from "./common.js";
import { dayOf, fromNow, howLong } from "./when.js";

const DAY = 86400, two = (n, w = 2) => String(n).padStart(w, "0");
const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const iso = (sec) => new Date(Math.round(sec * 1000)).toISOString().replace(/\.000Z$/, "Z");
export const dayOfYear = (d) => { const a = new Date(d), b = new Date(d); a.setUTCHours(0, 0, 0, 0); b.setUTCHours(0, 0, 0, 0); b.setUTCMonth(0, 1); return Math.round((a - b) / 864e5) + 1; };
export function isoWeek(d) { const t = new Date(d); t.setUTCHours(0, 0, 0, 0); t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7)); const first = new Date(t); first.setUTCMonth(0, 1); return [t.getUTCFullYear(), Math.ceil(((t - first) / 864e5 + 1) / 7)]; }

// ── Unix time ──────────────────────────────────────────────────
const UNITS = [[1e11, 1, "seconds"], [1e14, 1e3, "milliseconds"], [1e17, 1e6, "microseconds"], [Infinity, 1e9, "nanoseconds"]];
const CODE = (n) => [["JavaScript", "Math.floor(Date.now() / 1000)", `new Date(${n} * 1000)`], ["Python", "int(time.time())", `datetime.fromtimestamp(${n}, tz=timezone.utc)`], ["PHP", "time()", `date('c', ${n})`], ["Go", "time.Now().Unix()", `time.Unix(${n}, 0)`], ["Java", "Instant.now().getEpochSecond()", `Instant.ofEpochSecond(${n}L)`], ["C#", "DateTimeOffset.UtcNow.ToUnixTimeSeconds()", `DateTimeOffset.FromUnixTimeSeconds(${n})`], ["Ruby", "Time.now.to_i", `Time.at(${n})`], ["Linux", "date +%s", `date -u -d @${n}`], ["macOS", "date +%s", `date -u -r ${n}`], ["PostgreSQL", "extract(epoch from now())", `to_timestamp(${n})`], ["MySQL", "UNIX_TIMESTAMP()", `FROM_UNIXTIME(${n})`], ["SQLite", "unixepoch()", `datetime(${n}, 'unixepoch')`]];
export const epochTime = {
  kind: "form",
  fields: [
    { id: "what", label: "Which moment", type: "choice", options: [["now", "Now"], ["number", "A number"], ["date", "A date"]] },
    { id: "number", label: "Number", type: "text", default: "1700000000", hint: "Seconds, milliseconds, microseconds or nanoseconds: its length tells which.", when: (v) => v.what === "number" },
    { id: "date", label: "Date and time", type: "datetime", default: "2027-01-01T00:00", when: (v) => v.what === "date" },
    { id: "zone", label: "In the time of", type: "choice", options: [["here", "This device"], ["utc", "UTC"]], when: (v) => v.what === "date" },
  ],
  compute({ what, number, date, zone }) {
    let sec = Math.floor(Date.now() / 1000), read = "";
    if (what === "number") {
      const s = number.trim().replace(/[\s,_]/g, ""); if (!/^-?\d+(\.\d+)?$/.test(s)) problem(s ? `${quoted(number.trim())} is no number. For a date choose “A date”.` : "Write a number, for example 1700000000.");
      const n = Number(s), [, by, unit] = UNITS.find(([most]) => Math.abs(n) < most); sec = n / by; read = unit;
    }
    if (what === "date") { const m = /^(\d{4,})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?/.exec(date); if (!m) problem("Choose a date and a time."); const p = m.slice(1).map((x) => Number(x ?? 0)); sec = (zone === "utc" ? Date.UTC(p[0], p[1] - 1, ...p.slice(2)) : new Date(p[0], p[1] - 1, ...p.slice(2)).getTime()) / 1000; }
    const d = new Date(Math.round(sec * 1000)); if (Number.isNaN(d.getTime())) problem("That is more than 270,000 years away. No calendar goes that far.");
    const whole = Math.floor(sec), [wy, w] = isoWeek(d);
    if (what === "now") return { lead: show("Clock", {}), table: { head: ["In", "Asks for it with"], rows: CODE(whole).map((l) => l.slice(0, 2)), file: "unix-time.csv" }, note: "It is the clock of your device. When that one is wrong, this number is wrong too." };
    return {
      big: { label: "Unix time", value: String(whole), note: `${read ? `Read as ${read}. ` : ""}${fromNow(sec).replace(/^./, (c) => c.toUpperCase())}.` },
      rows: [["Your time", dayOf(sec, here()), here().replace(/_/g, " ").replace(/\//g, "/\u200b")], ["UTC", dayOf(sec)], ["ISO 8601", iso(sec)], ["In an HTTP header", d.toUTCString()], ["Milliseconds", String(Math.round(sec * 1000))], ["Day and week", `Day ${dayOfYear(d)}, week ${w}${wy === d.getUTCFullYear() ? "" : ` of ${wy}`}`]],
      table: { head: ["In", "Now", "This moment"], rows: CODE(whole), file: "unix-time.csv" },
      note: whole > 2147483647 ? "It does not fit into 32 bits. They end on 19 January 2038 at 03:14:07 UTC." : what === "number" && read === "seconds" && Math.abs(sec) < 1e8 ? "Such a small number is a moment in the seventies. Is it perhaps a span?" : undefined,
    };
  },
};

// ── Spans ──────────────────────────────────────────────────────
const NAMES = ["years", "months", "weeks", "days", "hours", "minutes", "seconds"], SIZE = [0, 0, 7 * DAY, DAY, 3600, 60, 1];
const WORD = { y: 0, yr: 0, yrs: 0, year: 0, years: 0, mo: 1, mon: 1, month: 1, months: 1, w: 2, wk: 2, week: 2, weeks: 2, d: 3, day: 3, days: 3, h: 4, hr: 4, hrs: 4, hour: 4, hours: 4, m: 5, min: 5, mins: 5, minute: 5, minutes: 5, s: 6, sec: 6, secs: 6, second: 6, seconds: 6 };
const num = (s) => Number(s.replace(",", "."));
/** P1DT2H, 1d 2h, 26:30:00 or plain seconds -> [sign, seven numbers]. */
export function readSpan(text) {
  const t = text.trim(), N = "(\\d+(?:[.,]\\d+)?)";
  if (!t) problem("Write a span, for example P1DT2H30M or 1d 2h 30m.");
  const i = new RegExp(`^([+-])?P(?:${N}Y)?(?:${N}M)?(?:${N}W)?(?:${N}D)?(T(?:${N}H)?(?:${N}M)?(?:${N}S)?)?$`, "i").exec(t);
  if (i) {
    const [, sign, y, mo, w, d, rest, h, m, s] = i, list = [y, mo, w, d, h, m, s]; if (list.every((x) => x == null) || rest?.length === 1) problem(rest?.length === 1 ? "After the T at least one of H, M or S has to follow." : "After the P something has to follow, for example P3D.");
    const last = list.findLastIndex((x) => x != null); if (list.some((x, k) => x && /[.,]/.test(x) && k !== last)) problem("Only the smallest part of a span may have a fraction.");
    return [sign === "-" ? -1 : 1, list.map((x) => (x ? num(x) : 0))];
  }
  const c = /^(-)?(?:(\d+)[.\s])?(\d+):([0-5]?\d)(?::([0-5]?\d(?:[.,]\d+)?))?$/.exec(t); if (c) return [c[1] ? -1 : 1, [0, 0, 0, Number(c[2] ?? 0), Number(c[3]), Number(c[4]), num(c[5] ?? "0")]];
  if (/^-?\d+([.,]\d+)?$/.test(t)) return [t[0] === "-" ? -1 : 1, [0, 0, 0, 0, 0, 0, Math.abs(num(t))]];
  const out = Array(7).fill(0); let rest = t.toLowerCase().replace(/^-/, "").replace(/\b(and|und)\b|,(?!\d)/g, " ").replace(/(\d\s*)(h|hrs?|hours?|m|mins?|minutes?)(\s*\d+)\s*$/, (all, n, u, next) => `${n}${u}${next}${u[0] === "h" ? "m" : "s"}`); // 1h30
  rest = rest.replace(/(\d+(?:[.,]\d+)?)\s*([a-zµ]+)\.?/g, (all, n, u) => { if (/^(ms|msecs?|millis|milliseconds?)$/.test(u)) { out[6] += num(n) / 1000; return ""; } if (!(u in WORD)) return all; out[WORD[u]] += num(n); return ""; });
  if (rest.trim() || out.every((n) => !n)) problem(`${quoted(t)} can't be read as a span. Write P1DT2H30M, 1d 2h 30m, 26:30:00 or a number of seconds.${/^p.*\d+[hs]/i.test(t) && !/t/i.test(t) ? " Before hours, minutes and seconds there has to be a T." : ""}`);
  return [t[0] === "-" ? -1 : 1, out];
}
const plainNum = (n) => String(Math.round(n * 1e6) / 1e6);
export const writeIso = (sign, [y, mo, w, d, h, m, s]) => { const days = w && (y || mo || d || h || m || s) ? d + 7 * w : d, week = w && days === d ? `${plainNum(w)}W` : "", a = [[y, "Y"], [mo, "M"]].map(([n, u]) => (n ? plainNum(n) + u : "")).join("") + week + (days ? `${plainNum(days)}D` : ""), b = [[h, "H"], [m, "M"], [s, "S"]].map(([n, u]) => (n ? plainNum(n) + u : "")).join(""); return `${sign < 0 ? "-" : ""}P${a}${b ? `T${b}` : a ? "" : "T0S"}`; };
/** A date and a span later. Days that a month does not have become its last one. */
export function addSpan(date, sign, [y, mo, w, d, h, m, s]) {
  const months = date.getUTCFullYear() * 12 + date.getUTCMonth() + sign * (y * 12 + mo), year = Math.floor(months / 12), month = months - year * 12, last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), last), date.getUTCHours(), date.getUTCMinutes()) + sign * 1000 * (w * 7 * DAY + d * DAY + h * 3600 + m * 60 + s));
}
export const isoDuration = {
  kind: "form",
  fields: [{ id: "span", label: "Span", type: "text", default: "P1DT2H30M", hint: "P1DT2H30M, 1d 2h 30m, 26:30:00 or a number of seconds" }, { id: "from", label: "Starting on", type: "datetime", default: "2027-01-31T09:00" }],
  compute({ span, from }) {
    const [sign, p] = readSpan(span), left = (s) => (s % 1 ? `${two(Math.floor(s))}${String(Math.round((s % 1) * 1e6) / 1e6).slice(1)}` : two(s)), sec = p.reduce((s, n, i) => s + n * SIZE[i], 0), fuzzy = p[0] || p[1], minus = sign < 0 ? "−" : "", h = Math.floor(sec / 3600), rest = sec - h * 3600;
    if (fuzzy && (p[0] % 1 || p[1] % 1)) problem("Half a month has no fixed length. Write days instead.");
    const words = p.map((n, i) => (n ? `${n.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${n === 1 ? NAMES[i].slice(0, -1) : NAMES[i]}` : "")).filter(Boolean).join(", ") || "no time at all";
    const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(from), end = m && addSpan(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])), sign, p);
    if (end && Number.isNaN(end.getTime())) problem("That is too long for a calendar.");
    return {
      big: { label: "ISO 8601", value: writeIso(sign, p), note: sign < 0 ? `${words}, backwards` : words },
      rows: [...(fuzzy ? [["In seconds", "Depends on the months in it"]] : [["In seconds", `${minus}${sec.toLocaleString("en-US", { maximumFractionDigits: 6 })}`], ["In hours", `${minus}${(sec / 3600).toLocaleString("en-US", { maximumFractionDigits: sec < 3600 ? 6 : 4 })}`], ["On a clock", `${minus}${h}:${two(Math.floor(rest / 60))}:${left(Math.round((rest % 60) * 1e6) / 1e6)}`], ["Tidied up", writeIso(sign, [0, 0, 0, Math.floor(sec / DAY), Math.floor((sec % DAY) / 3600), Math.floor((sec % 3600) / 60), sec % 60])], ["In words", howLong(sec)]]), ...(end ? [[sign < 0 ? "It started" : "It ends", `${end.toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" })}, ${two(end.getUTCHours())}:${two(end.getUTCMinutes())}${end.getTime() % 60000 ? `:${left(end.getUTCSeconds() + end.getUTCMilliseconds() / 1000)}` : ""}`]] : [])],
      note: fuzzy ? "Months and years have no fixed length. A day that the month does not have becomes its last one." : undefined,
    };
  },
};
