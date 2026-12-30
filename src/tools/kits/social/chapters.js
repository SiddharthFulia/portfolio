// Chapters for a video, checked against what YouTube asks for.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { duration, lines, many } from "../text/units.js";
import { Timeline, h } from "./view.js";

const STAMP = /(?:^|[\s([-])(?:(\d{1,3}):)?(\d{1,3}):(\d{2})(?!\d|:)/;
/** "1:02:03" for seconds; hours only when they are needed. */
export const clock = (s, long) => { const h2 = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return long || h2 ? `${h2}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
/** "3:20", "1:02:03" or "200" as seconds. */
export function secondsOf(t) {
  const m = /^\s*(?:(\d+):)?(\d+):(\d{1,2})\s*$/.exec(t);
  if (m) return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  const n = num(t);
  return n >= 0 ? Math.round(n) : NaN;
}
/** Lines with a time in them: [{ at, name }], and the lines without. */
export function chaptersIn(text) {
  const list = [], other = [];
  for (const raw of lines(text)) {
    const l = raw.trim(), m = STAMP.exec(l);
    if (!l) continue;
    if (!m) { other.push(l); continue; }
    if (+m[3] > 59 || (m[1] && +m[2] > 59)) problem(`"${m[0].trim()}" is not a time. Minutes and seconds end at 59.`);
    const name = `${l.slice(0, m.index)} ${l.slice(m.index + m[0].length)}`.replace(/^[\s()[\]\-\u2013\u2014:|.\u2022*]+|[\s([\-\u2013\u2014:|\u2022*]+$/g, "").replace(/\s{2,}/g, " ");
    list.push({ at: Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), name });
  }
  return { list, other };
}
export const chapters = {
  kind: "text",
  input: { label: "Times and names, one on each line", demo: true, sample: "0:00 Leaving the harbour\n1:12 The engine stops\n4:05 - Three ways to repair it\n(9:48) Bread for the crew\n14:30 What I would do again" },
  fields: [
    { id: "long", label: "Length of the video", type: "text", placeholder: "for example 18:20", hint: "To know how long the last chapter is." },
    { id: "shift", label: "Move all times by", type: "number", default: "0", unit: "seconds", min: -1, hint: "After you put something in front, or cut the start." },
    { id: "fix", label: "Put them in order", type: "switch", default: true },
  ],
  output: { label: "For the description", file: "chapters.txt" },
  run(text, v) {
    const { list, other } = chaptersIn(text), shift = v.shift.trim() ? num(v.shift) : 0, end = v.long.trim() ? secondsOf(v.long) : NaN;
    if (!list.length) problem("There is no time here yet. Write a line like 0:00 Start.");
    if (!Number.isFinite(shift)) problem("Write the seconds as a number, for example 15 or -8.");
    if (v.long.trim() && !(end > 0)) problem("Write the length like 18:20.");
    let all = list.map((c, i) => ({ ...c, at: i === 0 && c.at === 0 && shift > 0 ? 0 : Math.max(0, c.at + Math.round(shift)) }));
    if (v.fix) all = all.map((c, i) => [c, i]).sort((a, b) => a[0].at - b[0].at || a[1] - b[1]).map(([c]) => c);
    const wrong = [];
    if (all[0].at !== 0) wrong.push(`The first chapter has to begin at 0:00, not at ${clock(all[0].at)}.`);
    if (all.length < 3) wrong.push(`YouTube wants at least three chapters. ${all.length === 1 ? "This is one" : "These are two"}.`);
    all.forEach((c, i) => { const next = all[i + 1]?.at ?? end; if (all[i + 1] && all[i + 1].at < c.at) wrong.push(`${clock(all[i + 1].at)} comes after ${clock(c.at)}.`); else if (all[i + 1] && all[i + 1].at === c.at) wrong.push(`Two chapters begin at ${clock(c.at)}.`); else if (next - c.at < 10) wrong.push(`${c.name || clock(c.at)} is only ${Math.max(0, next - c.at)} seconds long. A chapter needs 10.`); if (!c.name) wrong.push(`The chapter at ${clock(c.at)} has no name.`); });
    const last = all.at(-1).at;
    if (last >= end) wrong.push(`The last chapter begins at ${clock(last)}, after the end of the video.`);
    const hours = Math.max(last, end || 0) >= 3600, long = (i) => (all[i + 1]?.at ?? end) - all[i].at;
    return {
      big: { label: "YouTube will show them", value: wrong.length ? "Not yet" : "Yes", note: wrong[0] ?? `${many(all.length)} chapters`, copy: all.map((c) => `${clock(c.at, hours)} ${c.name}`.trim()).join("\n") },
      picture: h(Timeline, { list: all.map((c, i) => ({ ...c, time: clock(c.at, hours), long: long(i), said: long(i) > 0 ? duration(long(i)) : "" })), end: end || last + Math.max(30, last / Math.max(1, all.length - 1)) }),
      text: all.map((c) => `${clock(c.at, hours)} ${c.name}`.trim()).join("\n"),
      note: [...wrong.slice(1, 6), other.length ? `Left out, because there is no time in ${other.length === 1 ? "it" : "them"}: ${other.slice(0, 3).join(", ")}.` : ""].filter(Boolean).join(" ") || null,
    };
  },
};
