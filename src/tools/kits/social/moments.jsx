// Pictures that say how long it still takes, and pictures that ask something.
import { problem } from "../../problem";
import { behind } from "./quote";
import { maker } from "./board";
import { answersOf, daysTo, percents } from "./counted";
import { box, fitText } from "./paint";

const inDays = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const spoken = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const countdownPicture = maker({
  name: "countdown",
  sizes: ["square", "portrait", "story", "wide"], size: "portrait",
  looks: true, picture: true, look: "sun",
  fields: [
    { id: "what", label: "What everybody waits for", type: "text", default: "until the book is out" },
    { id: "date", label: "The day", type: "date", default: inDays(12) },
    { id: "how", label: "Drawn as", type: "choice", options: [["number", "A number"], ["ring", "A ring"], ["leaf", "A calendar"]], wide: true },
    { id: "each", label: "One picture for every day until then", type: "switch", hint: "Up to 31, to post one each day." },
  ],
  more: [{ id: "show", label: "Write the date under it", type: "switch", default: true }],
  titleOf: (s) => s.values?.what,
  pages: (v) => { const n = daysTo(v.date); return v.each && n > 0 ? Array.from({ length: Math.min(31, n + 1) }, (_, i) => { const left = Math.min(30, n) - i; return left ? `${left} ${left === 1 ? "day" : "days"}` : "The day"; }) : null; },
  alt: (v) => `${daysTo(v.date)} days ${v.what}`,
  draw: (x, W, H, v, on) => {
    const all = daysTo(v.date), { look, pages, page } = on;
    if (!Number.isFinite(all)) problem("Choose the day first.");
    if (all < 0) problem("That day is over. Choose one that is still to come.");
    if (all > 9999) problem("That is more than 27 years away. Choose a nearer day.");
    const n = pages ? Math.min(30, all) - page : all, s = Math.min(W, H * 0.95), unit = n === 1 ? "day" : "days", cx = W / 2;
    behind(x, W, H, v, on, 1);
    const foot = v.show ? s * 0.06 : 0, what = v.what.trim(), big = n ? String(n) : "Today";
    const word = { x: s * 0.09 + (W - s) / 2, w: s * 0.82, align: "center", color: look.ink, mark: look.accent, font: look.font };
    const line = what ? fitText(x, what, { ...word, y: 0, h: s * 0.2, most: s * 0.075, dry: true }) : null, under = line ? line.bottom - line.top : 0;
    const gap = s * 0.05, round = s * (v.how === "number" ? 0.5 : 0.56), top = (H - round - gap - under - (foot ? foot + s * 0.03 : 0)) / 2, cy = top + round / 2;
    if (v.how === "ring") {
      const r = round / 2 - s * 0.02, share = pages ? 1 - n / Math.max(1, Math.min(30, all)) : Math.max(0.02, 1 - Math.min(n, 100) / 100);
      x.lineWidth = s * 0.03; x.lineCap = "round"; x.globalAlpha = 0.2; x.strokeStyle = look.ink; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.globalAlpha = 1;
      x.strokeStyle = look.accent; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, share) * 2 * Math.PI); x.stroke();
    }
    if (v.how === "leaf") {
      const w = round * 0.94, X = cx - w / 2; x.save(); x.shadowColor = "rgba(0,0,0,.28)"; x.shadowBlur = s * 0.05; x.shadowOffsetY = s * 0.02; box(x, X, top, w, round, s * 0.04, "#fffdf8"); x.restore();
      x.save(); x.beginPath(); x.roundRect(X, top, w, round, s * 0.04); x.clip(); x.fillStyle = look.accent; x.fillRect(X, top, w, round * 0.2); x.restore();
      [0.28, 0.72].forEach((q) => { box(x, X + w * q - s * 0.011, top - s * 0.025, s * 0.022, s * 0.07, s * 0.011, "#3b3742"); });
    }
    const leaf = v.how === "leaf", inner = v.how === "number" ? s * 0.94 : round * (leaf ? 0.78 : 0.72), ink = leaf ? "#221d17" : look.ink;
    const digits = { x: cx - inner / 2, w: inner, align: "center", valign: "middle", font: look.font === "serif" ? "serif" : look.font === "heavy" ? "heavy" : "sans", weight: look.font === "serif" ? 500 : look.font === "heavy" ? 400 : 800, line: 1, tight: -0.04 };
    const wordHigh = n ? round * 0.17 : 0, a = leaf ? top + round * 0.24 : v.how === "ring" ? top + round * 0.14 : top, h = leaf ? round * 0.54 : v.how === "ring" ? round * 0.56 : round * 0.85;
    fitText(x, big, { ...digits, y: a, h: n ? h : h + wordHigh, most: round * (v.how === "number" ? 0.98 : 0.6), color: v.how === "number" ? look.accent : ink });
    if (n) fitText(x, unit, { ...digits, y: a + h - (v.how === "number" ? round * 0.02 : 0), h: wordHigh, most: round * 0.12, tight: 0, weight: 600, font: "sans", color: ink });
    if (line) fitText(x, what, { ...word, y: top + round + gap, h: under + 1, most: line.size });
    if (foot) fitText(x, spoken(v.date), { ...word, y: top + round + gap + under + s * 0.03, h: foot, most: s * 0.032, font: "sans", weight: 500 });
  },
});

export const pollPicture = maker({
  name: "poll",
  sizes: ["portrait", "square", "story", "wide"],
  looks: true, picture: true, look: "moss",
  fields: [
    { id: "ask", label: "The question", type: "area", rows: 2, default: "What do you drink *first* in the morning?" },
    { id: "answers", label: "The answers, one on each line", type: "area", rows: 5, default: "Coffee: 214\nTea: 96\nWater: 71\nNothing before ten: 32", hint: "For a result, write the votes behind a colon." },
    { id: "how", label: "The picture shows", type: "choice", options: [["ask", "The question"], ["result", "The result"]], wide: true },
    { id: "foot", label: "Under the answers", type: "text", default: "Write your letter in the comments", when: (v) => v.how !== "result" },
  ],
  titleOf: (s) => s.values?.ask,
  alt: (v) => `${v.ask.replace(/\*/g, "")} ${answersOf(v.answers).map((a) => a[0]).join(", ")}`,
  draw: (x, W, H, v, on) => {
    const { look } = on, list = answersOf(v.answers), result = v.how === "result", s = Math.min(W, H * 1.05), M = s * 0.085, w = Math.min(W - 2 * M, s * 1.3), X = (W - w) / 2;
    if (!v.ask.trim()) problem("Write the question first.");
    if (list.length < 2) problem("Write at least two answers, one on each line.");
    if (list.length > 8) problem("More than eight answers do not fit on a picture.");
    if (result && list.some((a) => !(a[1] >= 0))) problem(`Write the votes behind each answer, like "${list.find((a) => !(a[1] >= 0))[0]}: 25".`);
    if (result && !list.some((a) => a[1] > 0)) problem("Nobody has voted yet. Write the votes behind the answers.");
    behind(x, W, H, v, on, 2);
    const n = list.length, words = result ? `${list.reduce((a, b) => a + b[1], 0).toLocaleString("en-US")} votes` : v.foot.trim(), foot = words ? s * 0.09 : 0, side = H > W * 1.6 ? H * 0.12 : M, room = H - 2 * side - foot;
    const q = { x: X, w, h: room * (n > 5 ? 0.26 : 0.34), y: 0, font: look.font, most: s * 0.088, line: 1.15, color: look.ink, mark: look.accent, tight: -0.01 }, a = fitText(x, v.ask, { ...q, dry: true });
    if (a.cut) problem("The question is too long for a picture. Make it shorter.");
    const head = a.bottom - a.top, gap = s * 0.022, each = Math.min(s * 0.125, (room - head - s * 0.06 - gap * (n - 1)) / n), top = (H - head - s * 0.06 - each * n - gap * (n - 1) - foot) / 2;
    fitText(x, v.ask, { ...q, y: top, h: head + 1, most: a.size });
    const parts = result ? percents(list.map((l) => l[1])) : null, best = parts ? Math.max(...parts) : 0, r = each * 0.26, rows = list.map(([t], i) => ({ t, y: top + head + s * 0.06 + i * (each + gap), i }));
    const letter = each * 0.6, tx = result ? each * 0.34 : letter + each * 0.42, tw = w - tx - (result ? each * 1.35 : each * 0.3);
    const size = Math.min(...rows.map(({ t }) => fitText(x, t, { x: 0, y: 0, w: tw, h: each * 0.8, font: "sans", weight: 600, most: each * 0.36, line: 1.12, dry: true }).size));
    for (const { t, y, i } of rows) {
      x.globalAlpha = 0.14; box(x, X, y, w, each, r, look.ink); x.globalAlpha = 1;
      if (result) { x.save(); x.beginPath(); x.roundRect(X, y, w, each, r); x.clip(); x.globalAlpha = parts[i] === best ? 0.9 : 0.42; x.fillStyle = look.accent; x.fillRect(X, y, Math.max(w * 0.012, (w * parts[i]) / 100), each); x.restore(); x.globalAlpha = 1; }
      else { box(x, X + each * 0.2, y + (each - letter) / 2, letter, letter, r * 0.75, look.accent); fitText(x, "ABCDEFGH"[i], { x: X + each * 0.2, y: y + (each - letter) / 2, w: letter, h: letter, align: "center", valign: "middle", font: "sans", weight: 800, most: letter * 0.6, color: look.back[0] }); }
      const covers = result && parts[i] === best && (w * parts[i]) / 100 > tx + fitText(x, t, { x: 0, y: 0, w: tw, h: each * 0.8, font: "sans", weight: 600, most: size, line: 1.12, dry: true }).wide * 0.8;
      fitText(x, t, { x: X + tx, y: y + each * 0.1, w: tw, h: each * 0.8, font: "sans", weight: 600, most: size, line: 1.12, valign: "middle", color: covers ? look.back[0] : look.ink });
      if (result) fitText(x, `${parts[i]}%`, { x: X + w - each * 1.35, y, w: each * 1.05, h: each, font: "sans", weight: 700, most: each * 0.38, align: "right", valign: "middle", color: (w * parts[i]) / 100 > w - each * 0.4 ? look.back[0] : look.ink });
    }
    if (words) fitText(x, words, { x: X, y: top + head + s * 0.06 + each * n + gap * (n - 1) + foot * 0.4, w, h: foot * 0.6, font: "sans", weight: 500, most: s * 0.033, valign: "middle", color: look.ink, whole: false });
  },
});
