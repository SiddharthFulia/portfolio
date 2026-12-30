// Running, lifting and sleeping.
import { circle, line, path, picture, rect, text } from "./draw.js";
import { ESTIMATE } from "./health.js";
import { duration } from "./hours.js";
import { fixed, latin, need, problem, show } from "./say.js";
import { clock, usesHalf } from "./zones.js";

// ── Pulse ──────────────────────────────────────────────────────
const ZONES = [[50, 60, "Very light", "warming up, recovering", "var(--cat-eng)"], [60, 70, "Light", "long and easy, talking is no problem", "var(--cat-game)"], [70, 80, "Moderate", "steady, talking gets hard", "var(--accent)"], [80, 90, "Hard", "fast, a few words at most", "#fb8a5c"], [90, 100, "Maximum", "short sprints only", "var(--rose)"]];
export const heartRateZones = {
  kind: "form",
  fields: [{ id: "age", label: "Age", type: "number", default: "30" }, { id: "rest", label: "Pulse at rest", type: "number", default: "60", unit: "a minute", hint: "Count it in the morning, before you get up" }, { id: "top", label: "Highest pulse, if you know it", type: "number", default: "", placeholder: "from your age" }],
  compute({ age: ta, rest: tr, top }) {
    const age = need(ta, "Write the age in years, from 10 to 100.", { min: 10, max: 100 }), rest = need(tr, "Write the pulse at rest, for example 60.", { min: 25, max: 120 }), own = String(top).trim(), max = own ? need(top, "Write the highest pulse, for example 190, or leave it empty.", { min: 100, max: 240 }) : Math.round(208 - 0.7 * age), at = (p) => Math.round(rest + ((max - rest) * p) / 100);
    if (max <= rest + 20) problem("The highest pulse has to be well over the pulse at rest. Check both.");
    return {
      big: { label: "Easy training, the second zone", value: `${at(60)} to ${at(70)}`, note: `beats a minute, with ${max} as the highest` },
      picture: picture(`Five zones from ${at(50)} to ${max} beats`, ZONES.length * 42 + 6, (w) => ZONES.map(([a, b, name, , hue], i) => { const y = i * 42 + 4, x0 = 104, X = (v) => x0 + ((v - at(50)) / (max - at(50))) * (w - x0 - 4); return [text(0, y + 17, name, { anchor: "start" }), rect(x0, y + 4, w - x0 - 4, 26, "soft", { rx: 7 }), rect(X(at(a)), y, X(at(b)) - X(at(a)), 34, "fill", { rx: 8, style: { fill: hue } }), text(i > 1 ? X(at(a)) - 6 : X(at(b)) + 6, y + 17, `${at(a)} to ${at(b)}`, { anchor: i > 1 ? "end" : "start" })]; })),
      rows: ZONES.map(([a, b, name, about]) => [name, `${at(a)} to ${at(b)}`, about]),
      note: `Zones after Karvonen, the highest pulse as 208 - 0.7 × age. The real one can be 10 beats off, and some medicines change it. With heart trouble, in pregnancy or after a long pause ask a doctor first. ${ESTIMATE}`,
    };
  },
};

// ── Pace ───────────────────────────────────────────────────────
const MILE = 1.609344, RACES = [["5", "5 km"], ["10", "10 km"], ["21.0975", "Half marathon"], ["42.195", "Marathon"], ["own", "Another distance"]];
const hms = (s) => { const t = Math.round(s), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`; };
/** "25:00" is minutes and seconds here, "1:45:00" has hours */
const time = (v, sentence) => { const p = latin(v).trim().match(/^(?:(\d{1,3}):)?(\d{1,3}):([0-5]?\d)$/), s = p ? Number(p[1] ?? 0) * 3600 + Number(p[2]) * 60 + Number(p[3]) : (duration(v) ?? 0) * 60; if (!(s > 0) || s > 1e6) problem(sentence); return s; };
export const paceCalculator = {
  kind: "form",
  fields: [
    { id: "ask", label: "You know", type: "choice", wide: true, options: [["time", "The time"], ["pace", "The pace"]] }, { id: "race", label: "Distance", type: "choice", options: RACES, list: true, default: "10" }, { id: "own", label: "Your distance", type: "number", default: "7.5", unit: (v) => (v.in === "mi" ? "mi" : "km"), when: (v) => v.race === "own" },
    { id: "time", label: "Time", type: "text", default: "55:00", hint: "Minutes and seconds, or hours too: 1:45:00", when: (v) => v.ask !== "pace" }, { id: "pace", label: "Pace", type: "text", default: "5:30", unit: (v) => (v.in === "mi" ? "a mile" : "a km"), when: (v) => v.ask === "pace" },
    { id: "in", label: "Measured in", type: "choice", options: [["km", "Kilometres"], ["mi", "Miles"]] },
  ],
  compute({ ask, race, own, time: tt, pace: tp, in: unit }) {
    const mi = unit === "mi", one = mi ? MILE : 1, sign = mi ? "mi" : "km", km = race === "own" ? need(own, `Write the distance in ${mi ? "miles" : "kilometres"}, for example 7.5.`, { above: 0, max: 5000 }) * one : Number(race);
    let s = ask === "pace" ? (time(tp, "Write the pace as minutes and seconds, for example 5:30.") * km) / one : time(tt, "Write the time, for example 55:00 or 1:45:00.");
    // 3:45 for a marathon: nobody runs a kilometre in 5 seconds, so these are hours and minutes
    const asHours = ask !== "pace" && km >= 3 && s / km < 100 && /^\s*\d{1,2}:\d\d\s*$/.test(latin(tt)); if (asHours) s *= 60;
    const each = s / km, kmh = 3600 / each;
    const marks = Array.from({ length: Math.min(500, Math.ceil(km / one - 1e-9)) }, (_, i) => Math.min(km / one, i + 1));
    return {
      big: ask === "pace" ? { label: `${fixed(km / one, 4)} ${sign} take`, value: hms(s), note: `at ${hms(each * one)} a ${mi ? "mile" : "kilometre"}` } : { label: "Pace", value: `${hms(each * one)} per ${sign}`, copy: hms(each * one), note: `${asHours ? `for ${hms(s)} hours, ` : ""}${mi ? `${hms(each)} a kilometre` : `${hms(each * MILE)} a mile`}` },
      picture: picture(`The way to ${fixed(km / one, 3)} ${sign} with the time at each stage`, 88, (w) => { const X = (k) => 20 + (k / km) * (w - 40), n = Math.max(2, Math.floor(w / 95)), list = Array.from({ length: n + 1 }, (_, i) => (km * i) / n); return [line(20, 40, w - 20, 40, "soft", { strokeWidth: 10, strokeLinecap: "round", style: { stroke: "rgb(var(--accent-c) / 0.3)" } }), list.map((k, i) => [circle(X(k), 40, i === n ? 9 : 5, i === n ? "fill" : "dot"), text(X(k), 16, hms(each * k), { anchor: i === 0 ? "start" : i === n ? "end" : "middle", dx: i === 0 ? -14 : i === n ? 14 : 0 }), text(X(k), 68, `${fixed(k / one, 1)} ${sign}`, { cls: "t2", anchor: i === 0 ? "start" : i === n ? "end" : "middle", dx: i === 0 ? -14 : i === n ? 14 : 0 })])]; }),
      rows: [["Speed", `${fixed(kmh, 2)} km/h`, `${fixed(kmh / MILE, 2)} mph`], mi ? ["Pace for a kilometre", hms(each)] : ["Pace for a mile", hms(each * MILE)], ["One round of 400 m", hms(each * 0.4)], ...[["5 km", 5], ["10 km", 10], ["Half marathon", 21.0975], ["Marathon", 42.195]].filter(([, d]) => Math.abs(d - km) > 0.01).map(([name, d]) => [`${name}, if you train for it`, hms(s * (d / km) ** 1.06)])],
      table: { head: [mi ? "Mile" : "Km", "Time so far"], rows: marks.map((k) => [fixed(k, 4), hms(each * one * k)]), file: "splits.csv" },
      note: `${asHours ? `Read as ${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min, not as minutes and seconds. ` : ""}Times for other distances are an estimate after Riegel: twice as far takes a little more than twice as long.`,
    };
  },
};

// ── One repetition ─────────────────────────────────────────────
export const oneRepMax = {
  kind: "form",
  fields: [{ id: "w", label: "Weight you lifted", type: "number", default: "80" }, { id: "unit", label: "In", type: "choice", options: [["kg", "kg"], ["lb", "lb"]] }, { id: "n", label: "How many times", type: "slider", min: 1, max: 12, default: 5 }, { id: "step", label: "Smallest step of the plates", type: "choice", options: [["1", "1"], ["2.5", "2.5"], ["5", "5"]], default: "2.5" }],
  compute({ w: tw, unit, n, step }) {
    const w = need(tw, "Write the weight, for example 80.", { above: 0, max: 5000 }), epley = n === 1 ? w : w * (1 + n / 30), brzycki = (w * 36) / (37 - n), max = (epley + brzycki) / 2, plates = (x) => Math.round(x / Number(step)) * Number(step);
    const list = [[100, 1], [95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [65, 15], [60, 20]];
    return {
      big: { label: "Once, with all you have", value: `${fixed(max, 1)} ${unit}`, note: n === 1 ? "you lifted it already" : `between ${fixed(Math.min(epley, brzycki), 1)} and ${fixed(Math.max(epley, brzycki), 1)}` },
      chart: { kind: "bars", data: list.slice(0, 7).map(([p, r]) => [`${r} ${r === 1 ? "time" : "times"}`, plates((max * p) / 100)]), format: (v) => `${show(v, 6)} ${unit}` },
      rows: [["Epley", `${fixed(epley, 1)} ${unit}`, "weight × (1 + times / 30)"], ["Brzycki", `${fixed(brzycki, 1)} ${unit}`, "weight × 36 / (37 - times)"]],
      table: { head: ["Part of it", "Weight", "Times, about"], rows: list.map(([p, r]) => [`${p}%`, `${show(plates((max * p) / 100), 6)} ${unit}`, String(r)]), file: "one-rep-max.csv" },
      note: `Best from sets of 2 to 10. Never try the full weight without somebody beside you. This is an estimate.`,
    };
  },
};

// ── Sleep ──────────────────────────────────────────────────────
export const sleepCalculator = {
  kind: "form",
  fields: [
    { id: "ask", label: "You know when you", type: "choice", wide: true, options: [["wake", "Get up"], ["bed", "Go to bed"]] }, { id: "at", label: "Time", type: "time", default: "07:00" },
    { id: "fall", label: "To fall asleep", type: "slider", min: 0, max: 60, step: 5, default: 15, unit: " min" }, { id: "long", label: "A sleep cycle", type: "slider", min: 70, max: 120, step: 5, default: 90, unit: " min", hint: "About 90 minutes, a little different for everybody" }, { id: "half", label: "Show am and pm", type: "switch", default: usesHalf(), under: true },
  ],
  compute({ ask, at, fall, long, half }) {
    const m = String(at ?? "").match(/^(\d{1,2}):(\d{2})/); if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) problem("Choose the time, for example 07:00.");
    const t = Number(m[1]) * 60 + Number(m[2]), wake = ask === "wake", say = (x) => { const y = ((x % 1440) + 1440) % 1440; return clock(Math.floor(y / 60), y % 60, half); }, of = (n) => (wake ? t - n * long - fall : t + n * long + fall), sleep = (n) => `${Math.floor((n * long) / 60)} h${(n * long) % 60 ? ` ${(n * long) % 60} min` : ""}`, cycles = [6, 5, 4, 3], good = [7, 6, 5, 4, 3].filter((n) => n * long >= 415 && n * long <= 560)[0] ?? 5;
    return {
      big: { label: wake ? `To get up at ${say(t)}, go to bed at` : `In bed at ${say(t)}, get up at`, value: say(of(good)), note: `${good} cycles, ${sleep(good)} of sleep` },
      picture: picture(`A night of ${good} sleep cycles`, 122, (w) => { const X = (k) => 8 + (k / good) * (w - 16), d = Array.from({ length: 200 }, (_, i) => { const k = (i / 199) * good, deep = 1 - (0.62 * k) / good, y = 30 + (1 - Math.cos(k * 2 * Math.PI)) * 30 * deep; return `${i ? "L" : "M"}${X(k).toFixed(1)} ${y.toFixed(1)}`; }).join(""); return [line(8, 30, w - 8, 30, "grid"), circle(8, 30, 5, "dot"), circle(w - 8, 30, 5, "dot"), path(d, "ink", { strokeWidth: 2.5, style: { stroke: "var(--accent)" } }), Array.from({ length: good }, (_, k) => text(X(k + 0.5), 108, String(k + 1), { cls: "t2" })), text(8, 12, "light", { cls: "t2", anchor: "start" }), text(w - 8, 12, "awake", { cls: "t2", anchor: "end" })]; }),
      rows: cycles.map((n) => [`${n} cycles`, say(of(n)), sleep(n)]),
      note: `Waking at the end of a cycle is easier for many, but enough sleep counts more: adults need 7 hours or longer, children and teenagers more. ${ESTIMATE}`,
    };
  },
};
