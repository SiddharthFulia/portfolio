// Subtitles as text: another format, another time, a check, or made from a script.
import { problem } from "../../problem.js";
import { num } from "../../parts/numbers.js";
import { askTime, clockOf, lasting } from "./clock.js";
import { LIMITS, checkSubs, cutText, mendSubs, moveSubs, plain, readSubs, stampOf, timeText, writeSubs } from "./subs.js";

const SAMPLE = `1
00:00:01,000 --> 00:00:03,200
Good evening.

2
00:00:03,400 --> 00:00:06,000
Tonight we go up the mountain,
and nobody knows the way.

3
00:00:07,500 --> 00:00:09,000
<i>[wind]</i>

4
00:00:09,200 --> 00:00:12,400
Then we ask somebody who does.
`;
const input = { label: "Subtitles", sample: SAMPLE, mono: true, accept: ".srt,.vtt,.sbv,.ass,.ssa,.txt,text/*" }, NAME = { srt: "SRT", vtt: "WebVTT", sbv: "SBV", ass: "ASS" }, count = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "subtitle" : "subtitles"}`;
const answer = (text, format) => ({ text, file: `subtitles.${format}`, label: { srt: "SRT", vtt: "WebVTT", txt: "Text", csv: "Table (CSV)", sbv: "SBV" }[format] });

export const convertSubtitles = {
  kind: "text", input, output: { label: "Converted", mono: true },
  fields: [{ id: "to", label: "Turn into", type: "choice", options: [["srt", "SRT"], ["vtt", "VTT"], ["txt", "Text"], ["csv", "Table"], ["sbv", "SBV"]], default: "vtt", wide: true }, { id: "bare", label: "Leave out italics and colours", type: "switch" }, { id: "quiet", label: "Leave out sounds like [wind]", type: "switch" }],
  run(text, v) {
    const { cues, format, head } = readSubs(text);
    let list = cues, gone = 0;
    if (v.bare) list = list.map((c) => ({ ...c, text: plain(c.text) }));
    if (v.quiet) { list = list.map((c) => ({ ...c, text: c.text.replace(/\[[^\]\n]*\]|\([A-Z][A-Z\s'.]+\)|♪[^♪\n]*♪?/g, "").replace(/^[ \t-]+$/gm, "").replace(/<(\w)>\s*<\/\1>/g, "").replace(/\n{2,}/g, "\n").trim() })).filter((c) => plain(c.text).trim()); gone = cues.length - list.length; }
    if (!list.length) problem("After that nothing is left. Switch one of the choices off.");
    return { ...answer(writeSubs(list, v.to, format === "vtt" ? head : ""), v.to), stats: [["Found", NAME[format]], ["Subtitles", list.length.toLocaleString("en-US")], ["Last one ends", clockOf(list.at(-1).to, 0)]], note: gone ? `${count(gone)} had only sounds and went away.` : undefined };
  },
};

const RATES = ["23.976", "24", "25", "29.97", "30"];
export const shiftSubtitles = {
  kind: "text", input, output: { label: "Moved", mono: true },
  fields: [
    { id: "how", label: "They are", type: "choice", options: [["shift", "Always off by the same"], ["two", "Right at first, then drifting"], ["rate", "Made for another frame rate"]], wide: true },
    { id: "by", label: "Move by", type: "number", unit: "s", default: "1.5", hint: "Minus makes them earlier", when: (v) => v.how === "shift" }, { id: "after", label: "Only from this time on", type: "text", default: "", placeholder: "From the start", when: (v) => v.how === "shift" },
    { id: "a", label: "The first line is spoken at", type: "text", default: "", placeholder: "0:01.0", when: (v) => v.how === "two" }, { id: "b", label: "The last line is spoken at", type: "text", default: "", placeholder: "0:09.2", when: (v) => v.how === "two" },
    { id: "old", label: "They were made for", type: "choice", options: RATES.map((r) => [r, r]), default: "25", when: (v) => v.how === "rate" }, { id: "now", label: "My film has", type: "choice", options: RATES.map((r) => [r, r]), default: "23.976", when: (v) => v.how === "rate" },
  ],
  run(text, v) {
    const { cues, format, head } = readSubs(text), first = cues[0], last = cues.at(-1), to = format === "ass" ? "srt" : format;
    let k = 1, by = 0, some = null;
    if (v.how === "shift") { by = num(v.by); if (!Number.isFinite(by)) problem("Write by how many seconds, like 1.5 or -2."); if (String(v.after).trim()) some = askTime(v.after, "time"); }
    if (v.how === "two") { if (cues.length < 2) problem("This needs at least two subtitles."); const a = askTime(v.a, "time of the first line", first.from), b = askTime(v.b, "time of the last line", last.from); if (b <= a) problem("The last line has to come after the first."); k = (b - a) / (last.from - first.from); by = a - first.from * k; }
    if (v.how === "rate") { const exact = (r) => ({ 23.976: 24000 / 1001, 29.97: 30000 / 1001 }[r] ?? Number(r)); k = exact(v.old) / exact(v.now); } // the same picture comes at another time
    const kept = some === null ? [] : cues.filter((c) => c.from < some), moved = moveSubs(some === null ? cues : cues.filter((c) => c.from >= some), k, by), all = [...kept, ...moved.cues].sort((x, y) => x.from - y.from);
    if (!all.length) problem("All of them would lie before the start of the film. Move them by less.");
    return { ...answer(writeSubs(all, to, head), to), stats: [["First line", `${clockOf(first.from, 2)} → ${clockOf(all[0].from, 2)}`], ["Last line", `${clockOf(last.from, 2)} → ${clockOf(all.at(-1).from, 2)}`], ["Subtitles", all.length.toLocaleString("en-US")]], note: moved.lost ? `${count(moved.lost)} would lie before the start of the film and went away.` : undefined };
  },
};

const WORDS = { backwards: "End before the start", order: "Out of order", overlap: "Overlap", empty: "Empty", fast: "Too fast to read", short: "Shown too briefly", long: "Shown very long", lines: "Too many lines", wide: "Line too long" };
export const checkSubtitles = {
  kind: "text", input, output: { label: "Mended", mono: true },
  fields: [{ id: "speed", label: "Fastest to read", type: "slider", min: 10, max: 30, unit: " letters a second", default: LIMITS.speed }, { id: "wide", label: "Longest line", type: "slider", min: 25, max: 60, unit: " letters", default: LIMITS.wide }],
  run(text, v) {
    const { cues, format, head } = readSubs(text), to = format === "ass" ? "srt" : format, l = { ...LIMITS, speed: v.speed, wide: v.wide }, found = checkSubs(cues, l), better = mendSubs(cues, l), left = checkSubs(better, l), kinds = [...new Set(found.map((f) => f.what))];
    const spoken = cues.reduce((s, c) => s + Math.max(0, c.to - c.from), 0), all = cues.reduce((s, c) => s + plain(c.text).replace(/\s+/g, " ").trim().length, 0);
    return {
      big: { label: "Found", value: found.length ? `${found.length} ${found.length === 1 ? "thing" : "things"}` : "Nothing wrong", note: found.length ? kinds.map((k) => `${WORDS[k].toLowerCase()}: ${found.filter((f) => f.what === k).length}`).join(", ") : `${count(cues.length)}, easy to read and in order.`, copy: String(found.length) },
      stats: [["Subtitles", cues.length.toLocaleString("en-US")], ["On average", spoken ? `${(all / spoken).toFixed(1)} letters a second` : "0"], ["Last one ends", clockOf(Math.max(...cues.map((c) => c.to)), 0)]],
      ...(found.length ? { table: { head: ["Number", "Time", "What"], rows: found.map((f) => [f.i + 1, clockOf(cues[f.i].from, 1), `${WORDS[f.what]}: ${f.say}`]), file: "subtitles-check.csv" }, ...answer(writeSubs(better, to, head), to), label: "Mended", note: left.length ? `Mended without changing a word. ${left.length === 1 ? "One thing needs" : `${left.length} things need`} you: ${[...new Set(left.map((f) => WORDS[f.what].toLowerCase()))].join(", ")}. Shorten the text there, or give it more time.` : "Below is the file with all of it mended. Not a word was changed." } : {}),
    };
  },
};

export const textToSubtitles = {
  kind: "text", input: { label: "What is said", sample: "Good evening. Tonight we go up the mountain, and nobody knows the way.\n\nThen we ask somebody who does. She has lived here for forty years, and she has never once been lost.", spell: true }, output: { label: "Subtitles", mono: true },
  fields: [
    { id: "to", label: "Format", type: "choice", options: [["srt", "SRT"], ["vtt", "VTT"]] }, { id: "how", label: "Time", type: "choice", options: [["speed", "By reading speed"], ["total", "Spread over the film"]], wide: true },
    { id: "speed", label: "Speed", type: "slider", min: 8, max: 25, unit: " letters a second", default: 15, when: (v) => v.how === "speed" }, { id: "total", label: "The speech ends at", type: "text", default: "1:00", when: (v) => v.how === "total" }, { id: "start", label: "It starts at", type: "text", default: "0:00" },
    { id: "wide", label: "Longest line", type: "slider", min: 25, max: 60, unit: " letters", default: 42 },
  ],
  run(text, v) {
    const pieces = cutText(text, v.wide), start = askTime(v.start, "start", 0), total = v.how === "total" ? askTime(v.total, "end") : null;
    if (!pieces.length) problem("There are no words in this.");
    if (total !== null && total <= start) problem("The end has to come after the start.");
    const cues = timeText(pieces, { speed: v.speed, start, total }), pace = checkSubs(cues).filter((f) => f.what === "fast").length;
    return { ...answer(writeSubs(cues, v.to), v.to), stats: [["Subtitles", cues.length.toLocaleString("en-US")], ["Ends at", stampOf(cues.at(-1).to, false).slice(3, 11)], ["Length", lasting(cues.at(-1).to - start)]], note: pace ? `${pace} of them go by too fast to read. Give the film more time or shorten the text.` : "The times come from the length of the text, not from a recording. Set them exactly in the subtitle editor." };
  },
};
