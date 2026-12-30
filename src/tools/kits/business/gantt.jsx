// A plan with bars: tasks, days, what waits for what.
import { DAY } from "./ask.js";
import { HERE, PAPER, Page, cut, hexOf, mix, wordsIn } from "./paper.js";
import { maker } from "./parts";
import { MONTHS, free, planOf } from "./plan.js";

const short = (t) => { const d = new Date(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const sample = () => { const d = new Date(); let t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); while (new Date(t).getUTCDay() !== 1) t += DAY; return `Plan\nMeasuring ; ${new Date(t).toISOString().slice(0, 10)} ; 2 ; 100\nDrawings ; after Measuring ; 5 ; 60\nCustomer says yes ; after Drawings ; 0\nBuilding\nOrder wood ; after Customer says yes ; 4\nCut and glue ; after Order wood ; 8\nOil and dry ; after Cut and glue ; 5\nFitting\nDeliver ; after Oil and dry ; 1\nHand over ; after Deliver ; 0`; };

export const ganttChart = maker({
  fields: [
    { id: "title", label: "Title", type: "text", default: "Shelves for the book shop", wide: true },
    { id: "text", label: "Tasks", type: "area", rows: 11, default: sample(), hint: "Name ; start ; days ; percent done. The start is a date or: after and another task. A line without a semicolon is a heading, 0 days a milestone." },
    { id: "work", label: "Count weekdays only", type: "switch", default: true }, { id: "color", label: "Colour", type: "color", default: "#1d4ed8" }, { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"], ["a3", "A3"]] },
  ],
  name: (v) => `Plan ${v.title}`, svg: true,
  draw(v) {
    const { rows, from, to } = planOf(v.text, v.work), [a, b] = PAPER[v.paper], p = new Page(b, a), tone = hexOf(v.color), left = 36, names = 178;
    p.fit(v.title, left, 48, p.w - 260, { size: 20, bold: true });
    p.text(`${short(from)} to ${short(to)} ${new Date(to).getUTCFullYear()}`, p.w - 36, 48, { size: 10, align: "right", color: "#5d5b68" });
    let t0 = from, t1 = to + DAY;
    while (new Date(t0).getUTCDay() !== 1) t0 -= DAY;
    while (new Date(t1).getUTCDay() !== 1) t1 += DAY;
    const x0 = left + names, w = p.w - 36 - x0, X = (t) => x0 + ((t - t0) / (t1 - t0)) * w, day = X(t0 + DAY) - x0, top = 104, H = Math.min(34, (p.h - top - 36) / rows.length), bottom = top + rows.length * H;
    // months, weeks and, if there is room, days
    if (day > 1.6) for (let t = t0; t < t1; t += DAY) if (free(t)) p.rect(X(t), top - 16, day, bottom - top + 16, { fill: "#f1f0f4" });
    for (let t = t0, last = -1; t < t1; t += DAY) { const d = new Date(t), m = d.getUTCMonth(); if (m !== last) { const next = Date.UTC(d.getUTCFullYear(), m + 1, 1), room = X(Math.min(next, t1)) - X(t); if (room > 26) p.text(room > 60 ? `${d.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })} ${d.getUTCFullYear()}` : MONTHS[m], X(t) + 3, 78, { size: 9, bold: true, color: "#16151c" }); if (last > -1) p.line(X(t), 68, X(t), bottom, { stroke: "#b9b7c4", lw: 0.7 }); last = m; } }
    const every = Math.max(1, Math.ceil(24 / (day * 7)));
    for (let t = t0, i = 0; t < t1; t += 7 * DAY, i++) { p.line(X(t), top - 16, X(t), bottom, { stroke: "#dddbe4", lw: 0.5 }); if (i % every === 0 && day <= 11) p.text(String(new Date(t).getUTCDate()), X(t) + 2, top - 6, { size: 7.5, color: "#5d5b68" }); }
    if (day > 11) for (let t = t0; t < t1; t += DAY) p.text(String(new Date(t).getUTCDate()), X(t) + day / 2, top - 6, { size: 7.5, align: "center", color: "#5d5b68" });
    p.line(left, top, p.w - 36, top, { stroke: "#b9b7c4", lw: 0.7 });
    const size = Math.min(12, H * 0.42), tiny = Math.max(7.5, Math.min(9.5, H * 0.3));
    rows.forEach((r, i) => { r.y = top + i * H; });
    rows.forEach((r) => {
      const y = r.y + H / 2;
      if (r.head) { p.rect(left, r.y, p.w - 36 - left, H, { fill: mix(tone, "#ffffff", 0.07) }).text(cut(r.head, names + 200, { size, bold: true }), left + 6, y + size * 0.35, { size, bold: true, color: wordsIn(tone) }); return; }
      p.line(left, r.y + H, p.w - 36, r.y + H, { stroke: "#eceaf1", lw: 0.5 });
      p.text(cut(r.name, names - 14, { size }), left + 6, y + size * 0.35, { size });
      for (const f of r.wait) { const x1 = f.days ? X(f.end + DAY) : X(f.end) + 4, y1 = f.y + H / 2, x2 = r.days ? X(r.start) : X(r.start) - H * 0.24, xm = Math.max(x1 + 3, Math.min(x2 - 5, x1 + 5)); p.path(`M${x1} ${y1}H${xm}V${y}H${Math.max(x2, xm + 2)}`, { stroke: "#8b8898", lw: 0.7 }); p.path(`M${Math.max(x2, xm + 2)} ${y}l-3.4 -2.1v4.2z`, { fill: "#8b8898" }); }
      if (!r.days) { const s = H * 0.24; p.path(`M${X(r.start)} ${y - s}l${s} ${s}l${-s} ${s}l${-s} ${-s}z`, { fill: "#b45309" }).text(short(r.start), X(r.start) + s + 4, y + tiny * 0.36, { size: tiny, color: "#5d5b68" }); return; }
      const x = X(r.start), bw = X(r.end + DAY) - x, bh = H * 0.56;
      p.rect(x, y - bh / 2, bw, bh, { fill: mix(tone, "#ffffff", r.done ? 0.32 : 0.75), r: 3 });
      if (r.done) p.rect(x, y - bh / 2, Math.max(2, bw * r.done), bh, { fill: tone, r: 3 });
      const said = `${short(r.start)}${r.end > r.start ? ` - ${short(r.end)}` : ""}${r.done ? `, ${Math.round(r.done * 100)}%` : ""}`;
      if (x + bw + tiny * 12 < p.w - 36) p.text(said, x + bw + 9, y + tiny * 0.36, { size: tiny, color: "#5d5b68" });
    });
    const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    if (today >= t0 && today < t1) { p.line(X(today) + day / 2, top - 16, X(today) + day / 2, bottom, { stroke: "#dc2626", lw: 1 }); p.text("today", X(today) + day / 2, bottom + 12, { size: 8.5, align: "center", color: "#dc2626", bold: true }); }
    return [p];
  },
  about: "Holidays are not known here. A task that waits starts on the first weekday after the other one ends.",
});
