// Sums with hours and minutes.
import { picture, rect, text, line } from "./draw.js";
import { cash, fixed, latin, maybe, minutes, problem } from "./say.js";

/** "1:30", "2h 15m", "45 min", "1.5 h", "90", "0:05:30" as minutes, or null. A number alone is minutes. */
export function duration(t) {
  const s = latin(t).trim().toLowerCase().replace(/,/g, "."), neg = /^-/.test(s) ? -1 : 1, b = s.replace(/^[-+]\s*/, "");
  let m = b.match(/^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/);
  if (m) return neg * (Number(m[1]) * 60 + Number(m[2]) + Number(m[3] ?? 0) / 60);
  if (/^\d+(\.\d+)?$/.test(b)) return neg * Number(b);
  m = b.match(/^(?:(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours|std)\b\.?)?\s*(?:and\s+)?(?:(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b\.?)?\s*(?:(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b\.?)?$/) ?? b.match(/^(\d+)h(\d+)(?:m(?:in)?)?$/);
  return m && (m[1] || m[2] || m[3]) ? neg * (Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) + Number(m[3] ?? 0) / 60) : null;
}
const words = (m) => { const s = Math.round(Math.abs(m) * 60), h = Math.floor(s / 3600), mi = Math.floor(s / 60) % 60, x = s % 60; return `${m < 0 ? "-" : ""}${[h && `${h.toLocaleString("en-US")} h`, mi && `${mi} min`, x && `${x} s`].filter(Boolean).join(" ") || "0 min"}`; };
export const addTimes = {
  kind: "form",
  fields: [
    { id: "list", label: "Times, one in each line", type: "area", rows: 7, wide: true, default: "1:30\n2 h 15 min\n45 min\n0:50", hint: "1:30, 1h 30m, 1.5 h and 90 are the same. A minus takes the time away." },
    { id: "rate", label: "Pay for an hour, if you like", type: "number", default: "", placeholder: "empty" },
  ],
  compute({ list, rate }) {
    const rows = latin(list).split("\n").map((l, i) => [l.trim(), i + 1]).filter(([l]) => l);
    if (!rows.length) problem("Write the times, one in each line, such as 1:30 or 45 min.");
    if (rows.length > 2000) problem("Up to 2,000 lines, please.");
    const all = rows.map(([l, i]) => { const m = duration(l.replace(/^(.*?)[:=]?\s+(?=[-+]?\d+[:\dh. ]*\S*$)/i, (x, a) => (/\d/.test(a) ? x : ""))); if (m == null || m > 1e8) problem(`Line ${i}, “${l.slice(0, 30)}”, is no time. Write 1:30, 2 h 15 min or 45 min.`); return m; }), sum = all.reduce((a, b) => a + b, 0), pay = maybe(rate, "Write the pay for an hour as a number, or leave it empty.", { min: 0, max: 1e9 }, null);
    let run = 0;
    return {
      big: { label: rows.length > 1 ? `${rows.length} times together` : "One time", value: words(sum), copy: minutes(sum), note: `${minutes(sum)}, or ${fixed(sum / 60, 4)} hours` },
      chart: rows.length > 1 && rows.length <= 12 && all.every((m) => m > 0) ? { kind: "bars", data: rows.map(([l], i) => [l.slice(0, 24), all[i]]), format: words } : undefined,
      rows: [["In minutes", fixed(sum, 2)], ["Average", words(sum / rows.length)], ["In days of 8 hours", fixed(sum / 480, 2)], pay != null && ["Pay", cash((sum / 60) * pay)]].filter(Boolean),
      table: rows.length > 1 ? { head: ["Line", "Time", "So far"], rows: rows.map(([l], i) => [l, words(all[i]), words(run += all[i])]), file: "times.csv" } : undefined,
    };
  },
};

const at = (v, sentence) => { const m = String(v ?? "").match(/^(\d{1,2}):(\d{2})/); if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) problem(sentence); return Number(m[1]) * 60 + Number(m[2]); };
export const hoursBetweenTimes = {
  kind: "form",
  fields: [
    { id: "from", label: "From", type: "time", default: "09:00" }, { id: "to", label: "To", type: "time", default: "17:30" },
    { id: "rest", label: "Break in minutes", type: "number", default: "30" }, { id: "rate", label: "Pay for an hour, if you like", type: "number", default: "", placeholder: "empty" }, { id: "days", label: "Days like this in a week", type: "slider", min: 1, max: 7, default: 5 },
  ],
  compute({ from, to, rest, rate, days }) {
    const a = at(from, "Choose the time it starts."), b = at(to, "Choose the time it ends."), over = b <= a, all = b - a + (over ? 1440 : 0), pause = maybe(rest, "Write the break in minutes, or leave it empty.", { min: 0 });
    if (pause > all) problem("The break is longer than the whole time. Write it in minutes.");
    const m = all - pause, pay = maybe(rate, "Write the pay for an hour as a number, or leave it empty.", { min: 0, max: 1e9 }, null);
    return {
      big: { label: pause ? "Hours without the break" : "Hours between", value: words(m), copy: minutes(m), note: `${m % 60 ? `${fixed(m / 60, 4)} hours` : `${fixed(m, 0)} minutes`}${a === b ? ", to the same time on the next day" : over ? ", over midnight" : ""}` },
      note: over ? "In the night in which the clocks change it is an hour more or less." : undefined,
      picture: picture(`A clock of 24 hours with ${words(all)} marked`, 86, (w) => { const X = (t) => 8 + (t / 1440) * (w - 16), bar = (p, q, cls) => rect(X(p), 24, X(q) - X(p), 30, cls, { rx: 7 }), mid = (a + all / 2 - pause / 2) % 1440; return [bar(0, 1440, "soft"), over ? [bar(a, 1440, "fill"), b > 0 && bar(0, b, "fill")] : bar(a, b, "fill"), pause > 0 && mid + pause <= 1440 && rect(X(mid), 24, X(mid + pause) - X(mid), 30, "gap"), [0, 6, 12, 18, 24].map((k) => [line(X(k * 60), 56, X(k * 60), 61, "thin"), text(Math.max(10, Math.min(w - 10, X(k * 60))), 73, String(k), { cls: "t2" })]), text(Math.max(24, Math.min(w - 24, X(a))), 11, from.slice(0, 5)), all > 150 && text(Math.max(24, Math.min(w - 24, X(b))), 11, to.slice(0, 5))]; }),
      rows: [["With the break", words(all)], ["In a week", words(m * days), (m * days) % 60 ? `${fixed((m * days) / 60, 2)} hours` : undefined], pay != null && ["Pay for the day", cash((m / 60) * pay)], pay != null && ["Pay for the week", cash((m / 60) * pay * days)]].filter(Boolean),
    };
  },
};
