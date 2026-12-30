// Marks and attendance.
import { graph, line, picture, rect, text } from "./draw.js";
import { usesLakh } from "./coins.js";
import { count, fixed, need, num, percent, problem } from "./say.js";

const SCALES = {
  four: { name: "A to F, up to 4.0", top: 4, of: { "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7, F: 0 } },
  ten: { name: "O to F, up to 10", top: 10, of: { O: 10, "A+": 9, A: 8, "B+": 7, B: 6, C: 5, P: 4, F: 0, AB: 0 } },
  own: { name: "Numbers as they are" },
};
export const gpaCalculator = {
  kind: "form",
  fields: [
    { id: "scale", label: "Marks", type: "choice", list: true, options: Object.entries(SCALES).map(([k, s]) => [k, s.name]), default: usesLakh() ? "ten" : "four", hint: "O to F is the ten-point scale of Indian universities. Numbers work in every scale." },
    { id: "list", label: "Courses, one in each line", type: "area", rows: 7, wide: true, default: "Mathematics, A, 4\nPhysics, B+, 4\nHistory, A, 3\nProgramming, A+, 3\nEnglish, B, 2", hint: "Name, mark, credits. Without credits every course counts the same." },
    { id: "before", label: "Average before", type: "number", default: "", placeholder: "none", hint: "To add this term to earlier ones" }, { id: "had", label: "Credits before", type: "number", default: "", placeholder: "none", when: (v) => String(v.before).trim() !== "" },
  ],
  compute({ scale, list, before, had }) {
    const s = SCALES[scale], lines = String(list).split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) problem("Write a course in each line, such as: Physics, B+, 4.");
    if (lines.length > 300) problem("Up to 300 courses, please.");
    const all = lines.map((l, i) => {
      const p = l.split(/[,;\t]/).map((x) => x.trim()), mark = (p[1] ?? "").toUpperCase().replace("\u2212", "-"), points = s.of?.[mark] ?? num(p[1] ?? ""), credits = p[2] ? num(p[2]) : 1;
      if (!(points >= 0) || !(credits >= 0) || points > (s.top ?? 1000) || credits > 1000) problem(`Line ${i + 1}, “${l.slice(0, 40)}”, needs a name, a mark${s.of ? ` (${Object.keys(s.of).join(", ")}, or a number up to ${s.top})` : ""} and the credits.`);
      return [p[0] || `Course ${i + 1}`, p[1], points, credits];
    }), credits = all.reduce((n, r) => n + r[3], 0), sum = all.reduce((n, r) => n + r[2] * r[3], 0);
    if (!credits) problem("At least one course needs credits above zero.");
    const gpa = sum / credits, old = String(before).trim() ? need(before, "Write the average before, or leave it empty.", { min: 0, max: s.top ?? 1000 }) : null, n = old == null ? 0 : need(had, "Write how many credits the average before is made of.", { above: 0, max: 100_000 }), whole = old == null ? null : (sum + old * n) / (credits + n);
    return {
      big: { label: whole == null ? (scale === "ten" ? "SGPA" : "GPA") : scale === "ten" ? "CGPA, all terms" : "All terms together", value: fixed(whole ?? gpa, 2), note: whole == null ? `${fixed(credits, 2)} credits${s.top ? `, out of ${s.top}` : ""}` : `this term alone ${fixed(gpa, 2)}` },
      chart: { kind: "bars", data: all.slice(0, 20).map(([name, , p]) => [name.slice(0, 26), p]), max: s.top, format: (v) => fixed(v, 2) },
      rows: [["Credits", fixed(credits + n, 2)], ["Points", fixed(sum + (old ?? 0) * n, 2), "mark times credits, added up"], scale === "ten" && ["As a percentage", `${fixed((whole ?? gpa) * 9.5, 2)}%`, "× 9.5, as many boards do. Your university may have its own rule."]].filter(Boolean),
      table: { head: ["Course", "Mark", "Points", "Credits", "Together"], rows: all.map(([name, mark, p, c]) => [name, mark, p, c, Number((p * c).toFixed(4))]), file: "gpa.csv" },
    };
  },
};

export const neededGrade = {
  kind: "form",
  fields: [{ id: "now", label: "Your average now", type: "number", default: "72", unit: "%" }, { id: "part", label: "The last exam counts for", type: "slider", min: 5, max: 100, step: 5, default: 40, unit: "%" }, { id: "goal", label: "You want in the end", type: "number", default: "75", unit: "%" }],
  compute({ now: tn, part, goal: tg }) {
    const now = need(tn, "Write your average in percent, for example 72.", { min: 0, max: 100 }), goal = need(tg, "Write what you want in percent, for example 75.", { min: 0, max: 100 }), w = part / 100, must = (goal - now * (1 - w)) / w, end = (x) => now * (1 - w) + x * w, ok = must <= 100;
    return {
      big: !ok ? { label: "Not possible any more", value: `${fixed(must, 1)}%`, copy: false, note: `with 100% in the exam you end at ${fixed(end(100), 1)}%` } : must <= 0 ? { label: "You have it already", value: "0%", copy: false, note: `even without a single mark you end at ${fixed(end(0), 1)}%` } : { label: "You need in the exam", value: `${fixed(Math.ceil(must * 10 - 1e-9) / 10, 1)}%`, note: `to end at ${fixed(goal, 1)}%` },
      picture: graph({ label: "The result in the end for every mark in the exam", height: 240, x: [0, 100], y: [0, 100], fx: (v) => `${fixed(v, 0)}% in the exam:`, fy: (v) => `${fixed(v, 1)}%`, xName: "in the exam", series: [{ f: end, area: true }], lines: [{ y: goal, label: `goal ${fixed(goal, 1)}%`, hue: "var(--rose)", left: true }], marks: ok && must > 0 ? [{ x: must, y: goal, label: `${fixed(must, 1)}%`, below: true, side: must < 78 ? "right" : "left" }] : [] }),
      rows: [["With 100% you end at", `${fixed(end(100), 1)}%`], ["With 50%", `${fixed(end(50), 1)}%`], ["With 0%", `${fixed(end(0), 1)}%`], ["Each 10% more in the exam", `${fixed(w * 10, 1)} points`, "more in the end"]],
    };
  },
};

export const attendanceCalculator = {
  kind: "form",
  fields: [{ id: "was", label: "Classes you attended", type: "number", default: "42" }, { id: "of", label: "Classes held", type: "number", default: "60" }, { id: "must", label: "You must have", type: "slider", min: 50, max: 95, step: 5, default: 75, unit: "%" }, { id: "left", label: "Classes still to come", type: "number", default: "30", placeholder: "not known" }],
  compute({ was: ta, of: th, must, left: tl }) {
    const whole = (v, s, min) => { const n = need(v, s, { min, max: 100_000 }); return Number.isInteger(n) ? n : problem("Write whole numbers of classes."); }, a = whole(ta, "Write how many classes you attended.", 0), n = whole(th, "Write how many classes there were.", 1), left = String(tl).trim() ? whole(tl, "Write how many classes are still to come, or leave it empty.", 0) : null;
    if (a > n) problem("You can't attend more classes than were held.");
    const now = (100 * a) / n, ok = 100 * a >= must * n, skip = Math.floor((100 * a) / must - n + 1e-9), go = Math.ceil((must * n - 100 * a) / (100 - must) - 1e-9), end = left == null ? null : Math.max(0, Math.ceil((must * (n + left)) / 100 - 1e-9) - a);
    return {
      big: ok ? { label: skip ? "You can miss the next" : "Exactly enough", value: skip ? count(skip, "class", "classes") : "Miss none", copy: false, note: `you are at ${percent(now, 1)}` } : { label: "Attend the next", value: count(go, "class", "classes"), copy: false, note: `to get from ${percent(now, 1)} to ${must}%` },
      picture: picture(`${percent(now, 1)} attended, ${must}% needed`, 72, (w) => { const X = (p) => 2 + ((w - 4) * p) / 100; return [rect(2, 24, w - 4, 26, "soft", { rx: 8 }), rect(2, 24, X(now) - 2, 26, "fill", { rx: 8, style: ok ? { fill: "var(--cat-game)" } : { fill: "var(--rose)" } }), line(X(must), 16, X(must), 58, "ink", { strokeWidth: 2.5 }), text(X(must), 7, `${must}%`), text(X(now) > 60 ? X(now) - 8 : X(now) + 8, 37, percent(now, 1), X(now) > 60 ? { anchor: "end", cls: "on", style: { fill: "#0b0b0f" } } : { anchor: "start" })]; }),
      rows: [["Missed so far", count(n - a, "class", "classes")], left != null && ["Of those to come", end > left ? "All are not enough" : `${end} of ${left}`, end > left ? `you would end at ${percent((100 * (a + left)) / (n + left), 1)}` : "you have to attend"], left != null && end <= left && ["You can still miss", count(left - end, "class", "classes")], ["If you miss the next one", percent((100 * a) / (n + 1), 1)], ["If you attend it", percent((100 * (a + 1)) / (n + 1), 1)]].filter(Boolean),
      note: "Look up how your school counts leave for illness and events. It is not in these numbers.",
    };
  },
};
