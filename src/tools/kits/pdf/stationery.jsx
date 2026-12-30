// Paper to print: lines, squares, dots, staves; and calendars.
import { savePdf } from "../../parts/pdf";
import { problem } from "../../problem";
import Maker from "./Maker";
import { count } from "./marks";
import { painter } from "./paint";
import { MM, paperChoice, paperSize } from "./papers";

const WAY = { id: "way", label: "Direction", type: "choice", options: [["tall", "Upright"], ["wide", "On its side"]] };
const blank = async () => { const { PDFDocument } = await import("@cantoo/pdf-lib"), doc = await PDFDocument.create({ updateMetadata: false }); return [doc, await painter(doc)]; };

// ── Paper ──────────────────────────────────────────────────────
// each draws into the box x, y, w, h (points); g is the distance, o the look of a line
const PATTERNS = {
  lines: (s, { x, y, w, h, g, o }) => { for (let t = y + h - g; t >= y - 0.01; t -= g) s.line(x, t, x + w, t, o); },
  squares: (s, { x, y, w, h, g, o }) => { const c = Math.floor(w / g + 1e-6), r = Math.floor(h / g + 1e-6), l = x + (w - c * g) / 2, b = y + (h - r * g) / 2; for (let i = 0; i <= c; i++) s.line(l + i * g, b, l + i * g, b + r * g, o); for (let i = 0; i <= r; i++) s.line(l, b + i * g, l + c * g, b + i * g, o); },
  dots: (s, { x, y, w, h, g, o }) => {
    const c = Math.floor(w / g + 1e-6), r = Math.floor(h / g + 1e-6), l = x + (w - c * g) / 2, b = y + (h - r * g) / 2;
    // a dotted line with round ends of no length: a page of dots in a few bytes
    for (let i = 0; i <= r; i++) s.path([[l, b + i * g], [l + c * g + 0.01, b + i * g]], { stroke: o.stroke, width: o.width * 2.6, dash: [0, g] });
  },
  millimetre: (s, b) => { const one = { ...b, g: MM }, c = Math.floor(b.w / (10 * MM)) * 10, r = Math.floor(b.h / (10 * MM)) * 10, l = b.x + (b.w - c * MM) / 2, d = b.y + (b.h - r * MM) / 2; const w = (i) => (i % 10 === 0 ? 0.7 : i % 5 === 0 ? 0.4 : 0.15); for (let i = 0; i <= c; i++) s.line(l + i * one.g, d, l + i * one.g, d + r * MM, { ...b.o, width: w(i) }); for (let i = 0; i <= r; i++) s.line(l, d + i * MM, l + c * MM, d + i * MM, { ...b.o, width: w(i) }); },
  isometric: (s, { x, y, w, h, g, o }) => {
    const step = g * Math.sqrt(3) / 2, slope = Math.tan(Math.PI / 6), clip = (k) => { for (let c = -w * slope; c <= h + w * slope; c += g) { let [x1, y1, x2, y2] = k > 0 ? [0, c, w, c + w * k] : [0, c, w, c + w * k]; const cut = (t) => { const f = (t - y1) / (y2 - y1); return [x1 + f * (x2 - x1), t]; }; if ((y1 < 0 && y2 < 0) || (y1 > h && y2 > h)) continue; if (y1 < 0) [x1, y1] = cut(0); if (y1 > h) [x1, y1] = cut(h); if (y2 < 0) [x2, y2] = cut(0); if (y2 > h) [x2, y2] = cut(h); if (x2 - x1 > 0.01) s.line(x + x1, y + y1, x + x2, y + y2, o); } };
    for (let t = 0; t <= w + 0.01; t += step) s.line(x + t, y, x + t, y + h, o);
    clip(slope); clip(-slope);
  },
  hexagons: (s, { x, y, w, h, g, o }) => {
    const r = g / Math.sqrt(3), dx = g, dy = 1.5 * r, cols = Math.floor(w / dx - 0.5), rows = Math.floor((h - r / 2) / dy), l = x + (w - (cols + 0.5) * dx) / 2 + dx / 2, b = y + (h - (rows * dy + r / 2)) / 2 + r;
    if (cols * rows > 9000) problem("That many shapes make the file very large. Choose a wider distance.");
    const p = (cx, cy, k) => [cx + r * Math.cos((Math.PI / 3) * k + Math.PI / 6), cy + r * Math.sin((Math.PI / 3) * k + Math.PI / 6)];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const cx = l + i * dx + (j % 2 ? dx / 2 : 0), cy = b + j * dy; s.path([0, 1, 2, 3].map((k) => p(cx, cy, k)), { ...o }); s.path([p(cx, cy, 3), p(cx, cy, 4), p(cx, cy, 5), p(cx, cy, 6)].slice(0, j === 0 || i === 0 || i === cols - 1 ? 4 : 1), { ...o }); }
  },
  music: (s, { x, y, w, h, g, o }) => { const staff = g * 4, gap = g * 5; for (let top = y + h; top - staff >= y; top -= staff + gap) for (let i = 0; i < 5; i++) s.line(x, top - i * g, x + w, top - i * g, o); },
  writing: (s, { x, y, w, h, g, o }) => { for (let top = y + h; top - g * 3 >= y; top -= g * 4) { s.line(x, top, x + w, top, { ...o, width: o.width * 0.8 }); s.line(x, top - g, x + w, top - g, { ...o, dash: [3, 3] }); s.line(x, top - 2 * g, x + w, top - 2 * g, { ...o, width: o.width * 1.6 }); s.line(x, top - 3 * g, x + w, top - 3 * g, { ...o, width: o.width * 0.8 }); } },
  cornell: (s, b) => { const { x, y, w, h, o } = b, low = h * 0.18, left = w * 0.28; PATTERNS.lines(s, { ...b, x: x + left, y: y + low, w: w - left, h: h * 0.94 - low }); for (const l of [[x + left, y + low, x + left, y + h * 0.94], [x, y + low, x + w, y + low], [x, y + h * 0.94, x + w, y + h * 0.94]]) s.line(...l, { ...o, width: o.width * 2.4 }); },
  todo: (s, { x, y, w, h, g, o }) => { const box = Math.min(g * 0.5, 14); for (let t = y + h - g; t >= y - 0.01; t -= g) { s.rect(x + 1, t + (g - box) / 2, box, box, { ...o, stroke: o.stroke, width: o.width * 1.8, radius: box * 0.15 }); s.line(x + box * 2, t, x + w, t, o); } },
};
export const paperPdf = {
  kind: "page", Page: Maker, start: {},
  fields: [
    { id: "kind", label: "Paper with", type: "choice", options: [["lines", "Lines"], ["squares", "Squares"], ["dots", "Dots"], ["millimetre", "Millimetre squares"], ["isometric", "Triangles (isometric)"], ["hexagons", "Hexagons"], ["music", "Music staves"], ["writing", "Lines for learning to write"], ["cornell", "Notes in three parts (Cornell)"], ["todo", "Boxes to tick"]], wide: true },
    { id: "gap", label: "Distance", type: "slider", min: 1.5, max: 20, step: 0.5, default: 7, unit: " mm", when: (v) => v.kind !== "millimetre", hint: "For music it is the distance of the five lines, 2 mm is usual." }, { id: "thick", label: "Thickness of the lines", type: "slider", min: 0.1, max: 2, step: 0.1, default: 0.4, unit: " pt", when: (v) => v.kind !== "millimetre" },
    { id: "color", label: "Colour", type: "color", default: "#8fa6bf" }, { id: "margin", label: "Margin", type: "slider", min: 0, max: 40, default: 10, unit: " mm" }, paperChoice(), WAY,
    { id: "red", label: "A red line at the side", type: "switch", when: (v) => ["lines", "squares"].includes(v.kind) }, { id: "head", label: "Room for a title and the date", type: "switch" }, { id: "pages", label: "Pages", type: "slider", min: 1, max: 50, default: 1 },
  ],
  async make(_, v) {
    const [doc, ink] = await blank(), [W, H] = paperSize(v.paper, v.way === "wide"), m = v.margin * MM, top = v.head ? 14 * MM : 0;
    const b = { x: m, y: m, w: W - 2 * m, h: H - 2 * m - top, g: v.gap * MM, o: { stroke: v.color, width: v.thick } };
    const page = doc.addPage([W, H]), s = ink.sheet(page);
    PATTERNS[v.kind](s, b);
    if (v.red && ["lines", "squares"].includes(v.kind)) s.line(m + 22 * MM, m, m + 22 * MM, H - m, { stroke: "#e2574c", width: 0.8 });
    if (v.head) { const y = H - Math.max(m, 6 * MM) - 7 * MM; s.line(m || 20, y, W * 0.68, y, { stroke: v.color, width: 0.8 }); s.line(W * 0.74, y, W - (m || 20), y, { stroke: v.color, width: 0.8 }); s.text("Title", m || 20, y - 10, { size: 7, color: v.color }); s.text("Date", W * 0.74, y - 10, { size: 7, color: v.color }); }
    s.end();
    // the same drawing on every page: a hundred pages are as small as one
    if (v.pages > 1) { const { PDFName } = await import("@cantoo/pdf-lib"), N = (t) => PDFName.of(t); for (let i = 1; i < v.pages; i++) { const p = doc.addPage([W, H]); for (const k of ["Contents", "Resources"]) p.node.set(N(k), page.node.get(N(k))); } }
    return { blob: await savePdf(doc), name: `${v.kind}-paper.pdf`, note: `${count(v.pages)}. Print at 100% so that the distance is right` };
  },
};

// ── Calendars ──────────────────────────────────────────────────
const LANGUAGES = [["en-GB", "English"], ["de-DE", "German"], ["fr-FR", "French"], ["es-ES", "Spanish"], ["it-IT", "Italian"], ["pt-PT", "Portuguese"], ["nl-NL", "Dutch"], ["pl-PL", "Polish"], ["tr-TR", "Turkish"], ["hi-IN", "Hindi"]];
const day = (y, m, d) => new Date(Date.UTC(y, m, d));
/** The week of the year as ISO counts it: the one with the first Thursday is the first. */
export function weekOf(date) {
  const thursday = new Date(date);
  thursday.setUTCDate(thursday.getUTCDate() + 3 - ((thursday.getUTCDay() + 6) % 7));
  return 1 + Math.floor((thursday - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 6048e5);
}
/** Weeks of a month: rows of seven days, null outside of it. */
export function monthGrid(y, m, sunday) {
  const lead = (day(y, m, 1).getUTCDay() + (sunday ? 0 : 6)) % 7, days = day(y, m + 1, 0).getUTCDate(), cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
const now = new Date(), NEXT = `${now.getFullYear() + (now.getMonth() > 7 ? 1 : 0)}-01`; // from September on people want the next year
const cap = (t) => t[0].toLocaleUpperCase() + t.slice(1);
export const calendarPdf = {
  kind: "page", Page: Maker, start: {},
  fields: [
    { id: "kind", label: "Calendar", type: "choice", options: [["year", "Year on a page"], ["months", "A page for each month"], ["weeks", "Week planner"]], wide: true }, { id: "from", label: "Starts in", type: "month", default: NEXT },
    { id: "months", label: "Months", type: "slider", min: 1, max: 24, default: 12, when: (v) => v.kind !== "year" }, { id: "first", label: "The week starts on", type: "choice", options: [["mon", "Monday"], ["sun", "Sunday"]] },
    { id: "language", label: "Language", type: "choice", options: LANGUAGES }, { id: "weeks", label: "Numbers of the weeks", type: "switch", when: (v) => v.kind !== "weeks" && v.first === "mon" }, paperChoice(), { ...WAY, default: "wide" },
    { id: "accent", label: "Colour", type: "color", default: "#c2410c" }, { id: "marks", label: "Days with a note", type: "area", rows: 3, placeholder: "2027-03-14 Birthday\n2027-07-01 Holidays", hint: "One on each line, the date first." },
  ],
  async make(_, v) {
    const at = /^(\d{4})-(\d\d)$/.exec(v.from);
    if (!at || +at[1] < 1600 || +at[1] > 3000) problem("Choose the month it starts in, between the years 1600 and 3000.");
    const [doc, ink] = await blank(), y0 = +at[1], m0 = +at[2] - 1, sunday = v.first === "sun", [W, H] = paperSize(v.paper, v.way === "wide"), notes = new Map();
    for (const l of v.marks.split("\n").filter((t) => t.trim())) { const g = /^\s*(\d{4})-(\d\d?)-(\d\d?)\s*[:,]?\s*(.*)$/.exec(l), d = g && day(+g[1], +g[2] - 1, +g[3]); if (!g || d.getUTCMonth() !== +g[2] - 1) problem(`I can't read the day in "${l.trim().slice(0, 40)}". Write it like 2027-03-14 Birthday.`); const k = `${+g[1]}-${+g[2] - 1}-${+g[3]}`; notes.set(k, [notes.get(k), g[4].trim()].filter(Boolean).join(", ")); }
    let cut = 0;
    /** The lines of a note; one that is too long for its place ends in three dots and is counted. */
    const linesOf = (text, size, w, most) => { const l = ink.wrap(text, size, w); if (l.length <= most) return l; cut += 1; return [...l.slice(0, most - 1), `${ink.wrap(l[most - 1], size, w - size)[0]}\u2026`]; };
    const name = (o, d) => cap(new Intl.DateTimeFormat(v.language, { timeZone: "UTC", ...o }).format(d)), week = Array.from({ length: 7 }, (_, i) => day(2023, 0, (sunday ? 1 : 2) + i)), rest = (i) => (sunday ? i === 0 || i === 6 : i > 4), noteAt = (y, m, d) => notes.get(`${y}-${m}-${d}`), M = 11 * MM;
    await ink.learn([...Array.from({ length: 12 }, (_, i) => name({ month: "long" }, day(2024, i, 1)) + name({ month: "short" }, day(2024, i, 1))), ...week.map((d) => name({ weekday: "long" }, d) + name({ weekday: "short" }, d)), ...notes.values()], [{}, { bold: true }]);
    const grey = "#8a8a8a", ink1 = "#1f1f1f", red = v.accent;
    const small = (s, y, m, x, top, w, h) => {
      const lead = v.weeks && !sunday ? w * 0.11 : 0, cw = (w - lead) / 7, size = Math.min(cw * 0.5, h / 12), step = Math.min((h - size * 3.4) / 6, cw);
      s.text(name({ month: "long" }, day(y, m, 1)), x + lead, top - size * 1.1, { size: size * 1.25, bold: true, color: red });
      week.forEach((d, i) => s.text([...name({ weekday: "short" }, d)].slice(0, 2).join(""), x + lead + cw * (i + 0.5), top - size * 2.7, { size: size * 0.72, align: "center", color: grey }));
      monthGrid(y, m, sunday).forEach((r, k) => { const base = top - size * 3.9 - k * step, d1 = r.find(Boolean); if (lead) s.text(String(weekOf(day(y, m, d1))), x + lead * 0.7, base, { size: size * 0.6, align: "right", color: "#b0b0b0" }); r.forEach((d, i) => { if (!d) return; const n = noteAt(y, m, d) !== undefined; if (n) s.ellipse(x + lead + cw * (i + 0.5), base + size * 0.35, size * 0.85, size * 0.85, { fill: red }); s.text(String(d), x + lead + cw * (i + 0.5), base, { size, align: "center", bold: n, color: n ? "#ffffff" : rest(i) ? red : ink1 }); }); });
    };
    if (v.kind === "year") {
      const s = ink.sheet(doc.addPage([W, H])), cols = W > H ? 4 : 3, rows = 12 / cols, title = m0 ? `${y0} / ${y0 + 1}` : `${y0}`, t = H * 0.05, gx = W * 0.035, gy = H * 0.022, list = [...notes].map(([k, n]) => [k.split("-").map(Number), n]).filter(([, n]) => n).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[0][2] - b[0][2]), said = list.map(([[, m, d], n]) => `${d} ${name({ month: "short" }, day(2024, m, 1))}: ${n}`).join("    "), below = said ? linesOf(said, 7.5, W - 2 * M, 8) : [], low = below.length ? 7 + 9.5 * Math.max(2, below.length) : 0;
      s.text(title, W / 2, H - M - t * 0.8, { size: t, bold: true, align: "center", color: ink1 });
      const w = (W - 2 * M - gx * (cols - 1)) / cols, h = (H - 2 * M - t * 1.5 - low - gy * (rows - 1)) / rows;
      for (let i = 0; i < 12; i++) small(s, y0 + Math.floor((m0 + i) / 12), (m0 + i) % 12, M + (i % cols) * (w + gx), H - M - t * 1.5 - Math.floor(i / cols) * (h + gy), w, h);
      below.forEach((l, i) => s.text(l, W / 2, M + low - 10 - i * 9.5, { size: 7.5, align: "center", color: "#555555" }));
      s.end();
    } else if (v.kind === "months") {
      for (let i = 0; i < v.months; i++) {
        const y = y0 + Math.floor((m0 + i) / 12), m = (m0 + i) % 12, s = ink.sheet(doc.addPage([W, H])), grid = monthGrid(y, m, sunday), lead = v.weeks && !sunday ? 16 : 0, top = H - M - 58, cw = (W - 2 * M - lead) / 7, ch = (top - M) / grid.length, k = Math.min(1, cw / 100);
        s.text(name({ month: "long" }, day(y, m, 1)), M + lead, H - M - 26, { size: 28 * Math.max(0.7, k), bold: true, color: red }); s.text(String(y), W - M, H - M - 26, { size: 20 * Math.max(0.7, k), align: "right", color: grey });
        week.forEach((d, c) => { const full = name({ weekday: "long" }, d); s.text(ink.width(full, 9) < cw - 6 ? full : name({ weekday: "short" }, d), M + lead + c * cw + 5, top + 7, { size: 9, color: rest(c) ? red : "#555555" }); });
        grid.forEach((r, n) => { const y1 = top - (n + 1) * ch, d1 = r.find(Boolean); if (lead) s.text(String(weekOf(day(y, m, d1))), M + 10, y1 + ch - 15, { size: 7.5, align: "right", color: "#a5a5a5" }); r.forEach((d, c) => { const x = M + lead + c * cw; s.rect(x, y1, cw, ch, { stroke: "#c9c9c9", width: 0.5, fill: d ? (rest(c) ? "#faf8f5" : undefined) : "#f3f3f2" }); if (!d) return; s.text(String(d), x + 6, y1 + ch - 18, { size: 14 * Math.max(0.75, k), bold: true, color: rest(c) ? red : ink1 }); const t = noteAt(y, m, d); if (t) linesOf(t, 8, cw - 12, Math.max(1, Math.floor((ch - 28) / 10))).forEach((l, q) => s.text(l, x + 6, y1 + ch - 31 - q * 10, { size: 8, color: red })); }); });
        s.end();
      }
    } else {
      const from = day(y0, m0, 1), until = day(y0, m0 + v.months, 0); from.setUTCDate(from.getUTCDate() - ((from.getUTCDay() + (sunday ? 0 : 6)) % 7));
      for (let d = from; d <= until; d = new Date(+d + 7 * 864e5)) {
        const s = ink.sheet(doc.addPage([W, H])), last = new Date(+d + 6 * 864e5), o = { day: "numeric", month: "long" }, top = H - M - 46, wide = W > H, cols = wide ? 4 : 2, rows = wide ? 2 : 4, w = (W - 2 * M - 8 * (cols - 1)) / cols, h = (top - M - 8 * (rows - 1)) / rows;
        s.text(`${name(o, d)} - ${name({ ...o, year: "numeric" }, last)}`, M, H - M - 24, { size: 19, bold: true, color: ink1 }); if (!sunday) s.text(String(weekOf(d)), W - M, H - M - 24, { size: 19, bold: true, align: "right", color: red });
        for (let i = 0; i < 8; i++) {
          const x = M + (i % cols) * (w + 8), y = top - Math.floor(i / cols) * (h + 8) - h, t = new Date(+d + i * 864e5);
          s.rect(x, y, w, h, { stroke: "#c9c9c9", width: 0.6, radius: 6, fill: i === 7 ? "#f7f6f3" : undefined });
          for (let q = y + h - 44; q > y + 8; q -= 18) s.line(x + 9, q, x + w - 9, q, { stroke: "#e2e2e2", width: 0.5 });
          if (i === 7) continue;
          s.text(name({ weekday: "long" }, t), x + 9, y + h - 18, { size: 10.5, bold: true, color: rest(i) ? red : ink1 }); s.text(name({ day: "numeric", month: "short" }, t), x + w - 9, y + h - 18, { size: 10, align: "right", color: grey });
          const n = noteAt(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); if (n) linesOf(n, 8.5, w - 18, Math.max(1, Math.floor((h - 52) / 18))).forEach((l, q) => s.text(l, x + 9, y + h - 40 - q * 18, { size: 8.5, color: red }));
        }
        s.end();
      }
    }
    return { blob: await savePdf(doc), name: `calendar-${v.from}.pdf`, note: `${count(doc.getPageCount())}. Public holidays are not in it, add yours as days with a note${!cut ? "" : v.kind === "year" ? ". The list of notes is too long for the page and ends in three dots" : cut === 1 ? ". One note is too long for its day and ends in three dots" : `. ${cut} notes are too long for their days and end in three dots`}` };
  },
};
