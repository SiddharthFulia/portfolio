// Drawings for thinking and planning: SWOT, business model, org chart, mind map, funnel.
import { problem } from "../../problem.js";
import { box, placeDown, placeSide, treeOf } from "./outline.js";
import { HERE, PAPER, Page, hexOf, inkOn, mix, wordsIn, wrap } from "./paper.js";
import { maker } from "./parts";

const INK = "#16151c", SOFT = "#5d5b68";
const sheet = (v) => { const [a, b] = PAPER[v.paper ?? "a4"]; return new Page(b, a); };
const paper = { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"], ["a3", "A3"]] };
const area = (id, label, rows, value, o = {}) => ({ id, label, type: "area", rows, default: value, ...o });

/** A card with a heading and points, the letters as large as they can be. */
function card(p, x, y, w, h, { title, sub, text, tone, size = 13 }) {
  p.rect(x, y, w, h, { fill: mix(tone, "#ffffff", 0.09), r: 10 }).rect(x, y, w, 4, { fill: tone, r: 2 });
  p.fit(title, x + 14, y + 26, w - 28, { size: 13, bold: true, color: wordsIn(tone) });
  if (sub) p.fit(sub, x + 14, y + 38, w - 28, { size: 7.5, color: SOFT });
  const points = text.split("\n").map((s) => s.trim().replace(/^[-*]\s+/, "")).filter(Boolean), top = y + (sub ? 50 : 40), room = y + h - 12 - top;
  let s = size;
  const high = (k) => points.reduce((n, t) => n + wrap(t, w - 28 - k, { size: k }).length * k * 1.3 + k * 0.45, 0);
  while (s > 5 && high(s) > room) s -= 0.25;
  if (high(s) > room) problem(`There is too much in "${title}" for one page. Take something out or choose larger paper.`);
  let at = top;
  for (const t of points) { p.rect(x + 14, at + s * 0.45, s * 0.36, s * 0.36, { fill: tone, r: s * 0.18 }); at = p.para(t, x + 14 + s, at, w - 28 - s, { size: s, lead: 1.3, color: INK }) + s * 0.45; }
}
const heading = (p, title, note) => { if (title.trim()) p.fit(title, 36, 48, p.w - 72 - (note ? 160 : 0), { size: 20, bold: true, color: INK }); if (note) p.fit(note, p.w - 36, 48, 150, { size: 9, color: SOFT, align: "right" }); return title.trim() || note ? 66 : 30; };

export const swotAnalysis = maker({
  fields: [
    { id: "title", label: "Title", type: "text", default: "A second shop in Leeds", wide: true },
    area("s", "Strengths", 4, "Regular customers who come every week\nOwn workshop, so we know each board\nNo debts"), area("w", "Weaknesses", 4, "Only one person can run the saw\nNo online shop yet"),
    area("o", "Opportunities", 4, "Two furniture shops closed this year\nPeople ask for repairs\nSchool wants a course"), area("t", "Threats", 4, "Oak became 18% dearer\nLarge store opens in spring"), paper,
  ],
  name: (v) => `SWOT ${v.title}`, svg: true,
  draw(v) {
    const p = sheet(v), top = heading(p, v.title, "SWOT analysis"), g = 12, w = (p.w - 72 - g) / 2, h = (p.h - top - 30 - g) / 2;
    if (![v.s, v.w, v.o, v.t].some((x) => x.trim())) problem("Write at least one point in one of the four fields.");
    [["Strengths", "Inside, helps", v.s, "#15803d"], ["Weaknesses", "Inside, harms", v.w, "#c2410c"], ["Opportunities", "Outside, helps", v.o, "#1d4ed8"], ["Threats", "Outside, harms", v.t, "#be123c"]].forEach(([title, sub, text, tone], i) => card(p, 36 + (i % 2) * (w + g), top + (i > 1) * (h + g), w, h, { title, sub, text, tone }));
    return [p];
  },
  about: "Strengths and weaknesses are inside and can be changed by you. Opportunities and threats come from outside.",
});

const PARTS = [
  ["partners", "Key partners", "Who helps, who delivers", "Two sawmills in the region\nJoiner for large jobs", 0, 0, 2, 2], ["activities", "Key activities", "What has to be done", "Designing\nBuilding\nFitting", 2, 0, 2, 1], ["resources", "Key resources", "What is needed for it", "Workshop with saw\nVan", 2, 1, 2, 1],
  ["value", "Value propositions", "What problem goes away", "Shelves that fit crooked walls\nMade in three weeks\nRepairs for life", 4, 0, 2, 2], ["relations", "Customer relationships", "How you stay in touch", "One person from sketch to screw\nVisit after a year", 6, 0, 2, 1], ["channels", "Channels", "How they find and get it", "Website\nBook shops we fitted", 6, 1, 2, 1],
  ["customers", "Customer segments", "For whom", "Small shops\nPeople in old houses", 8, 0, 2, 2], ["costs", "Cost structure", "What costs the most", "Wood\nWages\nRent of the workshop", 0, 2, 5, 1], ["income", "Revenue streams", "What they pay for", "Price for each job\nYearly care", 5, 2, 5, 1],
];
const TONES = { partners: "#4338ca", activities: "#4338ca", resources: "#4338ca", value: "#b45309", relations: "#0f766e", channels: "#0f766e", customers: "#0f766e", costs: "#be123c", income: "#15803d" };
export const businessModelCanvas = maker({
  fields: [{ id: "title", label: "Title", type: "text", default: "Northlight Studio", wide: true }, ...PARTS.map(([id, label, hint, text]) => area(id, label, 3, text, { hint })), paper],
  name: (v) => `Business model ${v.title}`, svg: true,
  draw(v) {
    const p = sheet(v), top = heading(p, v.title, "Business model canvas"), g = 8, cw = (p.w - 48 + g) / 10, H = p.h - top - 24, rows = [0, H * 0.36, H * 0.72, H + g];
    if (!PARTS.some(([id]) => v[id].trim())) problem("Write something in at least one field.");
    for (const [id, title, sub, , col, row, w, span] of PARTS) card(p, 24 + col * cw, top + rows[row], w * cw - g, rows[row + span] - rows[row] - g, { title, sub, text: v[id], tone: TONES[id], size: 11 });
    return [p];
  },
  about: "The nine parts are the ones most people use: on the right for whom, in the middle what, on the left how, and the money below.",
});

/** Fits a drawing with corners [x0, y0, x1, y1] onto paper: gives the page, the scale and where its corner goes. */
function fitted(v, [x0, y0, x1, y1], title, high = 0.5) {
  const p = sheet(v), top = title.trim() ? 72 : 30, w = p.w - 60, h = p.h - top - 30, k = Math.min(1.5, w / (x1 - x0), h / (y1 - y0));
  if (title.trim()) p.fit(title, p.w / 2, 48, p.w - 80, { size: 20, bold: true, align: "center" });
  if (k < 0.3) problem("This is too much for one page: the letters would be too small to read. Choose larger paper or split it.");
  return [p, k, 30 + (w - (x1 - x0) * k) / 2 - x0 * k, top + (h - (y1 - y0) * k) * high - y0 * k];
}

export const orgChart = maker({
  fields: [
    { id: "title", label: "Title", type: "text", default: "Northlight Studio", wide: true },
    area("text", "Who works for whom", 11, "Ada Example, Head of studio\n  Grace Sample, Design\n    Tim Dummy, Drawings\n    Radia Specimen, Models\n  Alan Placeholder, Workshop\n    Edsger Beispiel, Joiner\n    Barbara Muster, Joiner\n    Open place, Trainee\n  Katherine Probe, Office", { hint: "Two spaces in front put somebody below the line above. A comma starts the job." }),
    { id: "color", label: "Colour", type: "color", default: "#0f766e" }, paper,
  ],
  name: (v) => `Org chart ${v.title}`, svg: true,
  draw(v) {
    const roots = treeOf(v.text), tone = hexOf(v.color), many = roots.length > 1;
    const root = many ? { text: "", kids: roots, ghost: true } : roots[0];
    const parts = (n) => { const i = n.text.indexOf(","); return i < 0 ? [n.text, ""] : [n.text.slice(0, i).trim(), n.text.slice(i + 1).trim()]; };
    const size = (n) => { if (n.ghost) return [0, 0]; const [a, b] = parts(n); n.a = wrap(a, 120, { size: 11, bold: true }); n.b = b ? wrap(b, 120, { size: 9 }) : []; return [144, 20 + n.a.length * 14 + n.b.length * 11.5]; };
    // people side by side, or in columns where that makes the letters larger
    const [pw, ph] = [sheet(v).w - 60, sheet(v).h - 102], scale = ([x0, y0, x1, y1]) => Math.min(1.5, pw / (x1 - x0), ph / (y1 - y0));
    let stand = 5; for (const n of [4, 3, 2]) if (scale(placeDown(root, size, 14, 34, n)) > scale(placeDown(root, size, 14, 34, stand)) * 1.08) stand = n;
    const [p, k, ox, oy] = fitted(v, placeDown(root, size, 14, 34, stand), v.title, 0.25), X = (x) => ox + x * k, Y = (y) => oy + y * k;
    const wires = (n) => {
      if (!n.ghost && n.kids.length) {
        const cx = X(n.x + n.w / 2), from = Y(n.y + n.h), o = { stroke: mix(tone, "#ffffff", 0.55), lw: 1.2 * k };
        if (n.stack) { const x = X(n.x + 10); p.line(x, from, x, Y(n.kids.at(-1).y + n.kids.at(-1).h / 2), o); n.kids.forEach((c) => p.line(x, Y(c.y + c.h / 2), X(c.x), Y(c.y + c.h / 2), o)); } else {
          const mid = from + 17 * k, xs = n.kids.map((c) => X(c.x + c.w / 2));
          p.line(cx, from, cx, mid, o); if (xs.length > 1) p.line(xs[0], mid, xs.at(-1), mid, o);
          n.kids.forEach((c, i) => p.line(xs[i], mid, xs[i], Y(c.y), o));
        }
      }
      n.kids.forEach(wires);
    };
    wires(root);
    const draw = (n, deep) => {
      if (!n.ghost) {
        const fill = deep === 0 ? tone : deep === 1 ? mix(tone, "#ffffff", 0.16) : "#ffffff", ink = deep === 0 ? inkOn(tone) : INK, x = X(n.x), y = Y(n.y), mid = x + (n.w * k) / 2;
        p.rect(x, y, n.w * k, n.h * k, { fill, r: 8 * k, stroke: deep > 1 ? mix(tone, "#ffffff", 0.5) : undefined, lw: k });
        n.a.forEach((s, i) => p.text(s, mid, y + (20 + i * 14) * k, { size: 11 * k, bold: true, color: ink, align: "center" }));
        n.b.forEach((s, i) => p.text(s, mid, y + (20 + n.a.length * 14 + i * 11.5) * k, { size: 9 * k, color: deep === 0 ? ink : SOFT, align: "center" }));
      }
      n.kids.forEach((c) => draw(c, n.ghost ? 0 : deep + 1));
    };
    draw(root, 0);
    return [p];
  },
});

const WHEEL = ["#c2410c", "#0f766e", "#4338ca", "#be123c", "#15803d", "#a21caf", "#1d4ed8", "#a16207"];
export const mindMap = maker({
  fields: [
    area("text", "Your thoughts", 14, "Summer party\n  Food\n    Grill or buffet\n    Cake from Ada\n  Place\n    Garden behind the studio\n    Tent in case of rain\n  People\n    Neighbours\n    Customers of ten years\n  Music\n    Ask the school band\n  Money\n    1,200 at most", { hint: "The first line is the middle. Two spaces in front make a branch." }),
    { id: "lines", label: "Lines", type: "choice", options: [["round", "Curved"], ["straight", "Straight"]] }, paper,
  ],
  name: (v) => `Mind map ${v.text.trim().split("\n")[0]}`, svg: true,
  draw(v) {
    const roots = treeOf(v.text), root = roots.length > 1 ? { text: "Ideas", kids: roots } : roots[0], main = wrap(root.text, 150, { size: 17, bold: true });
    // both sides get about the same height: branches go to the side that has less
    const weight = (n) => Math.max(1, n.kids.reduce((s, k) => s + weight(k), 0)), sides = [[], []], load = [0, 0];
    root.kids.forEach((n, i) => { n.tone = WHEEL[i % WHEEL.length]; const s = load[1] < load[0] ? 1 : 0; sides[s].push(n); load[s] += weight(n); });
    const size = (n) => { const top = root.kids.includes(n), o = { size: top ? 13 : 11, bold: top }; n.lines = wrap(n.text, 160, o); n.o = o; return [Math.max(30, Math.max(...n.lines.map((l) => l.length)) * o.size * 0.62), n.lines.length * o.size * 1.3 + 8]; };
    // exact widths, now that the lines are known
    const exact = (n) => { const [, h] = size(n), probe = new Page(9, 9); n.lines.forEach((l) => probe.text(l, 0, 0, n.o)); return [Math.max(...probe.ops.map((x) => x.w), 8) + (n.o.bold ? 22 : 6), h + (n.o.bold ? 6 : 0)]; };
    const probe = new Page(9, 9); main.forEach((l) => probe.text(l, 0, 0, { size: 17, bold: true }));
    const mw = Math.max(...probe.ops.map((x) => x.w)) + 44, mh = main.length * 22 + 26;
    const mid = { x: -mw / 2, y: -mh / 2, w: mw, h: mh, kids: [] }, shift = (n, dx) => { n.x += dx; n.kids.forEach((k) => shift(k, dx)); }, [ph, pw] = PAPER[v.paper];
    // further apart, as long as that does not make the letters smaller
    for (let gap = 9, last = 0; ; gap += 3) {
      sides.forEach((l, i) => { placeSide(l, exact, 34, gap, i ? -1 : 1); l.forEach((n) => shift(n, (i ? -mw : mw) / 2)); });
      const [x0, y0, x1, y1] = box(mid, ...root.kids);
      if (last || gap > 40) break;
      if ((y1 - y0) / (ph - 90) > (x1 - x0) / (pw - 60)) { if (gap === 9) break; last = 1; gap -= 6; }
    }
    const [p, k, ox, oy] = fitted(v, box(mid, ...root.kids), ""), X = (x) => ox + x * k, Y = (y) => oy + y * k;
    const wire = (x1, y1, x2, y2, tone, lw) => p.path(v.lines === "straight" ? `M${X(x1)} ${Y(y1)}L${X(x2)} ${Y(y2)}` : `M${X(x1)} ${Y(y1)}C${X((x1 + x2) / 2)} ${Y(y1)} ${X((x1 + x2) / 2)} ${Y(y2)} ${X(x2)} ${Y(y2)}`, { stroke: tone, lw: lw * k });
    const draw = (n, dir, tone, deep) => {
      const near = dir > 0 ? n.x : n.x + n.w, far = dir > 0 ? n.x + n.w : n.x, y = n.y + n.h / 2, base = deep ? n.y + n.h - 1 : y;
      if (deep) p.line(X(n.x), Y(base), X(n.x + n.w), Y(base), { stroke: mix(tone, "#ffffff", 0.7), lw: 1.4 * k });
      else p.rect(X(n.x), Y(n.y), n.w * k, n.h * k, { fill: mix(tone, "#ffffff", 0.14), r: 9 * k });
      n.kids.forEach((c) => { wire(far, base, dir > 0 ? c.x : c.x + c.w, c.y + c.h - 1, mix(tone, "#ffffff", 0.7), 1.4); draw(c, dir, tone, deep + 1); });
      if (!deep) wire(dir * (mw / 2 - 4), 0, near, y, tone, 2.6);
      n.lines.forEach((l, i) => p.text(l, X(n.x + (deep ? 3 : 11)), Y(n.y + (deep ? 4 : 7) + n.o.size * (1.3 * i + 0.98)), { size: n.o.size * k, bold: n.o.bold, color: deep ? INK : wordsIn(tone) }));
    };
    sides.forEach((l, s) => l.forEach((n) => draw(n, s ? -1 : 1, n.tone, 0)));
    p.rect(X(mid.x), Y(mid.y), mw * k, mh * k, { fill: "#1f1d2b", r: 16 * k });
    main.forEach((l, i) => p.text(l, X(0), Y(mid.y + 30 + i * 22), { size: 17 * k, bold: true, color: "#ffffff", align: "center" }));
    return [p];
  },
});

const count = (s) => Number(s.replace(/[\s,'_]/g, ""));
export const salesFunnel = maker({
  fields: [
    { id: "title", label: "Title", type: "text", default: "Website in November", wide: true },
    area("text", "Steps from top to bottom", 6, "Visitors: 18400\nLooked at a product: 7360\nPut it in the basket: 1480\nWent to pay: 870\nPaid: 612", { hint: "One on each line: name, colon, number" }),
    { id: "color", label: "Colour", type: "color", default: "#4338ca" }, { id: "shape", label: "Width shows", type: "choice", options: [["true", "The real numbers"], ["even", "The order only"]] }, paper,
  ],
  name: (v) => `Funnel ${v.title}`, svg: true,
  draw(v) {
    const list = v.text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const m = /^(.*?)\s*[:;=]?\s*(\d[\d\s,'_]*)$/.exec(l); if (!m) problem(`I can't find a number in "${l.slice(0, 40)}". Write it like Visitors: 18400.`); return [m[1] || "Step", count(m[2])]; });
    if (list.length < 2) problem("Write at least two steps, like Visitors: 18400.");
    if (list.length > 12) problem("Twelve steps are the most for one page.");
    if (!list[0][1]) problem("The first step can't be zero.");
    const rise = list.findIndex(([, n], i) => i && n > list[i - 1][1]);
    if (rise > 0) problem(`"${list[rise][0]}" has more than the step above it. In a funnel each step has the same or fewer.`);
    const p = sheet(v), tone = hexOf(v.color), top = heading(p, v.title, `${((100 * list.at(-1)[1]) / list[0][1]).toLocaleString("en-US", { maximumFractionDigits: 2 })}% from top to bottom`) + 6, g = 5, h = Math.min(92, (p.h - top - 34 - g * (list.length - 1)) / list.length), left = 236, full = p.w - left - 200, mid = left + full / 2;
    const wide = (i) => (v.shape === "even" ? full * (1 - (0.75 * i) / list.length) : Math.max(3, (full * (list[i]?.[1] ?? list.at(-1)[1])) / list[0][1]));
    let worst = 1; list.forEach((x, i) => { if (i && x[1] / (list[i - 1][1] || 1) < list[worst][1] / (list[worst - 1][1] || 1)) worst = i; });
    list.forEach(([name, n], i) => {
      const y = top + i * (h + g), a = wide(i), b = i < list.length - 1 ? wide(i + 1) : a * 0.92, c = mix(tone, "#ffffff", 1 - (0.62 * i) / list.length), said = n.toLocaleString("en-US");
      p.path(`M${mid - a / 2} ${y}H${mid + a / 2}L${mid + b / 2} ${y + h}H${mid - b / 2}z`, { fill: c });
      p.para(name, 36, y + h / 2 - (wrap(name, 180, { size: 12, bold: true }).slice(0, 3).length * 15.6) / 2, 180, { size: 12, bold: true, lead: 1.3, most: 3 });
      if ((a + b) / 2 > 70) p.text(said, mid, y + h / 2 + 5, { size: 14, bold: true, align: "center", color: inkOn(c) }); else p.text(said, mid + Math.max(a, b) / 2 + 8, y + h / 2 + 5, { size: 14, bold: true });
      if (i) { const part = list[i - 1][1] ? n / list[i - 1][1] : 0, x = p.w - 36; p.text(`${(100 * part).toLocaleString("en-US", { maximumFractionDigits: 1 })}% go on`, x, y + h / 2 - 1, { size: 12, bold: true, align: "right", color: i === worst ? "#b91c1c" : INK }); p.text(i === worst ? `${(list[i - 1][1] - n).toLocaleString("en-US")} lost, the weakest step` : `${(list[i - 1][1] - n).toLocaleString("en-US")} lost`, x, y + h / 2 + 12, { size: 9, align: "right", color: i === worst ? "#b91c1c" : SOFT }); }
    });
    return [p];
  },
  about: "The red step is the one where the largest part leaves. That is usually where a change pays off first.",
});
