// Subtitles: reading and writing SRT, WebVTT and SBV, moving them, checking
// them, and making them out of plain text. Times are seconds.
import { problem } from "../../problem.js";

const T = String.raw`(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})`, TIME = new RegExp(`${T}\\s*(?:-->|,)\\s*${T}(.*)`);
const at = (h, m, s, f) => (Number(h ?? 0) * 3600000 + Number(m) * 60000 + Number(s) * 1000 + Number(f.padEnd(3, "0"))) / 1000;
/** Any of the usual files -> { cues: [{ from, to, text, more }], format, head }. */
export function readSubs(input) {
  const all = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), vtt = /^WEBVTT/.test(all.trimStart()), lines = all.split("\n"), cues = [];
  if (/^\[Script Info\]/im.test(all)) return readAss(lines);
  let head = "", sbv = false;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].includes("-->") || /^\s*\d+:\d+:\d+\.\d+,\d+:\d+:\d+\.\d+\s*$/.test(lines[i]) ? TIME.exec(lines[i]) : null;
    if (!m) { if (!cues.length && vtt && !/^\s*\S+\s*$/.test(lines[i]) && lines[i].trim()) head += `${lines[i]}\n`; continue; }
    if (!lines[i].includes("-->")) sbv = true;
    const text = [];
    // the text goes on to an empty line, or to the number in front of the next time when the empty line is missing
    while (i + 1 < lines.length && lines[i + 1].trim() !== "" && !(/^\s*\d+\s*$/.test(lines[i + 1]) && TIME.test(lines[i + 2] ?? "") && (lines[i + 2] ?? "").includes("-->"))) text.push(lines[++i].trimEnd());
    cues.push({ from: at(m[1], m[2], m[3], m[4]), to: at(m[5], m[6], m[7], m[8]), text: sbv ? text.join("\n").replaceAll("[br]", "\n") : text.join("\n"), more: m[9].trim() });
  }
  if (!cues.length) problem(/-->/.test(all) ? 'I found arrows but no times I can read. A time looks like 00:01:02,500 --> 00:01:04,000.' : "I can't find any times in this. Open a file that ends in .srt or .vtt.");
  return { cues, format: vtt ? "vtt" : sbv ? "sbv" : "srt", head: head.trim() };
}
function readAss(lines) {
  let order = null; const cues = [];
  for (const l of lines) {
    if (/^Format:/i.test(l) && /Text\s*$/i.test(l)) order = l.slice(7).split(",").map((s) => s.trim().toLowerCase());
    if (!/^Dialogue:/i.test(l) || !order) continue;
    const parts = l.slice(9).split(","), p = [...parts.slice(0, order.length - 1), parts.slice(order.length - 1).join(",")], get = (k) => (p[order.indexOf(k)] ?? "").trim(), time = (s) => { const m = /(\d+):(\d+):(\d+)[.](\d+)/.exec(s); return m ? at(m[1], m[2], m[3], m[4]) : NaN; };
    const from = time(get("start")), to = time(get("end")); if (Number.isFinite(from) && Number.isFinite(to)) cues.push({ from, to, text: get("text").replace(/\{[^}]*\}/g, "").replace(/\\N/gi, "\n").replace(/\\h/g, " "), more: "" });
  }
  if (!cues.length) problem("I can't find any lines of speech in this file.");
  return { cues: cues.sort((a, b) => a.from - b.from), format: "ass", head: "" };
}

export function stampOf(sec, comma = true) { const ms = Math.max(0, Math.round(sec * 1000)), two = (n) => String(n).padStart(2, "0"); return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)}${comma ? "," : "."}${String(ms % 1000).padStart(3, "0")}`; }
export const plain = (s) => s.replace(/<\/?[a-z][^>]*>/gi, "").replace(/\{\\[^}]*\}/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const simple = (s) => s.replace(/<(?!\/?(?:b|i|u)\b)[^>]*>/gi, ""), quoted = (s) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
/** WebVTT and SRT carry a few signs differently. */
export function writeSubs(cues, format, head = "") {
  if (format === "txt") return `${cues.map((c) => plain(c.text).replace(/\n/g, " ").trim()).filter(Boolean).join("\n")}\n`;
  if (format === "csv") return ["Start,End,Text", ...cues.map((c) => [stampOf(c.from, false), stampOf(c.to, false), quoted(plain(c.text))].join(","))].join("\n");
  if (format === "vtt") return `WEBVTT${head ? `\n\n${head}` : ""}\n\n${cues.map((c) => `${stampOf(c.from, false)} --> ${stampOf(c.to, false)}${c.more ? ` ${c.more}` : ""}\n${c.text}\n`).join("\n")}`;
  if (format === "sbv") return cues.map((c) => `${stampOf(c.from, false).replace(/^0/, "")},${stampOf(c.to, false).replace(/^0/, "")}\n${plain(c.text)}\n`).join("\n");
  return cues.map((c, i) => `${i + 1}\n${stampOf(c.from)} --> ${stampOf(c.to)}\n${simple(c.text)}\n`).join("\n");
}

/** Every time through a line: new = old * k + by. What ends before zero is lost and counted. */
export function moveSubs(cues, k, by) {
  const out = [];
  let lost = 0;
  for (const c of cues) { const from = c.from * k + by, to = c.to * k + by; if (to <= 0) { lost += 1; continue; } out.push({ ...c, from: Math.max(0, from), to }); }
  return { cues: out, lost };
}

export const LIMITS = { speed: 20, wide: 42, lines: 2, short: 0.7, long: 7, gap: 0 };
const letters = (s) => plain(s).replace(/\s+/g, " ").trim().length;
/** What is wrong with each line: [{ i, what, say }]. */
export function checkSubs(cues, l = LIMITS) {
  const out = [], add = (i, what, say) => out.push({ i, what, say });
  cues.forEach((c, i) => {
    const long = c.to - c.from, text = plain(c.text).trim(), next = cues[i + 1], rows = text.split("\n");
    if (long <= 0) add(i, "backwards", "ends before it starts");
    if (next && next.from < c.from) add(i + 1, "order", "starts before the one in front of it");
    else if (next && long > 0 && c.to > next.from + 0.0005) add(i, "overlap", `overlaps the next one by ${(c.to - next.from).toFixed(2)} s`);
    if (!text) { add(i, "empty", "has no words"); return; }
    if (long > 0 && letters(c.text) / long > l.speed) add(i, "fast", `runs at ${Math.round(letters(c.text) / long)} letters a second, too fast to read`);
    if (long > 0 && long < l.short) add(i, "short", `is shown for only ${long.toFixed(2)} s`);
    if (long > l.long) add(i, "long", `stays for ${long.toFixed(1)} s`);
    if (rows.length > l.lines) add(i, "lines", `has ${rows.length} lines`);
    const most = Math.max(...rows.map((r) => r.trim().length)); if (most > l.wide) add(i, "wide", `has a row of ${most} letters`);
  });
  return out;
}
/** Breaks a text into lines of about the same length, the longer one below. */
export function wrap(text, wide = 42) {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= wide) return s;
  const words = s.split(" "); let best = null;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), worst = Math.max(a.length, b.length) + (a.length > b.length ? 0.5 : 0) - (/[,.;:!?]$/.test(a) ? 4 : 0); if (a.length <= wide && b.length <= wide && (!best || worst < best[0])) best = [worst, `${a}\n${b}`]; }
  if (best) return best[1];
  const rows = [""]; for (const w of words) { if (rows.at(-1) && `${rows.at(-1)} ${w}`.length > wide) rows.push(w); else rows[rows.length - 1] = `${rows.at(-1)} ${w}`.trim(); } return rows.join("\n");
}
/** Mends what can be mended without changing a word: order, overlaps, empty ones, short ones where there is room, line breaks. */
export function mendSubs(cues, l = LIMITS) {
  const out = cues.filter((c) => plain(c.text).trim()).map((c) => ({ ...c })).sort((a, b) => a.from - b.from);
  out.forEach((c, i) => {
    const room = out[i + 1]?.from ?? Infinity;
    if (c.to <= c.from) c.to = c.from + Math.max(l.short, letters(c.text) / l.speed);
    const need = Math.max(l.short, letters(c.text) / l.speed);
    if (c.to - c.from < need) c.to = Math.max(c.to, Math.min(c.from + need, room));
    if (c.to > room && room > c.from) c.to = room;
    const rows = plain(c.text).split("\n"); if (rows.length > l.lines || rows.some((r) => r.trim().length > l.wide)) c.text = wrap(/<[biu]>/i.test(c.text) ? c.text : plain(c.text), l.wide);
  });
  return out;
}

/** Cuts a text into pieces that fit two lines, at the end of a sentence where it can. */
export function cutText(text, wide = 42) {
  const most = wide * 2, out = [];
  for (const block of text.replace(/\r/g, "").split(/\n\s*\n|\n/)) {
    const parts = block.replace(/\s+/g, " ").trim().match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/g) ?? [];
    let now = "";
    for (const p of parts.map((x) => x.trim())) {
      if (now && `${now} ${p}`.length <= wide) { now = `${now} ${p}`; continue; }
      if (now) out.push(now); now = p;
      while (now.length > most) { const cut = now.slice(0, most + 1), comma = Math.max(cut.lastIndexOf(", "), cut.lastIndexOf("; "), cut.lastIndexOf(": ")) + 1, k = comma > most * 0.5 ? comma : cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : most; out.push(now.slice(0, k).trim()); now = now.slice(k).trim(); }
    }
    if (now) out.push(now);
  }
  return out.map((s) => wrap(s, wide));
}
/** Gives every piece the time its letters need. `total` spreads them over a whole film instead. */
export function timeText(pieces, { speed = 15, gap = 0.1, start = 0, total = null }) {
  const want = pieces.map((p) => Math.max(1.2, letters(p) / speed)), sum = want.reduce((a, b) => a + b, 0), k = total ? (total - start - gap * (pieces.length - 1)) / sum : 1;
  if (total && k <= 0) problem("The film is too short for so many lines.");
  let t = start;
  return pieces.map((text, i) => { const from = t, to = from + want[i] * k; t = to + gap; return { from: Math.round(from * 1000) / 1000, to: Math.round(to * 1000) / 1000, text, more: "" }; });
}
