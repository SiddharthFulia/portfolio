// Whole pages: certificates, signs for the door, letters on own paper and
// simple agreements.
import { problem } from "../../problem.js";
import { HERE, PAPER, Page, hexOf, inkOn, mix, sizeFor, sizeForBox, wordsIn, wrap } from "./paper.js";
import { maker } from "./parts";
import { DATE_STYLES, dateText } from "./paperwork.js";

const INK = "#16151c", GREY = "#5b5966";
const rows = (s) => String(s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const line = (pts, close) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + (close ? "z" : "");

// ── Certificate ───────────────────────────────────────────────
/** The fine waves around a banknote or a share: sine curves that cross. */
function waves(p, x, y, w, h, color) {
  const side = (long, at) => { const n = Math.round(long / 26), k = (2 * Math.PI * n) / long; return Array.from({ length: 6 }, (_, f) => Array.from({ length: Math.round(long / 2.2) + 1 }, (_, i) => { const t = Math.min(long, i * 2.2); return at(t, 8 * Math.sin(k * t + (f * Math.PI) / 3)); })); };
  const all = [...side(w, (t, v) => [x + t, y + v]), ...side(w, (t, v) => [x + t, y + h + v]), ...side(h, (t, v) => [x + v, y + t]), ...side(h, (t, v) => [x + w + v, y + t])];
  p.path(all.map((l) => line(l)).join(""), { stroke: color, lw: 0.45 });
}
function rosette(p, x, y, r, color, back) {
  const ring = (R, a, k, f) => line(Array.from({ length: 241 }, (_, i) => { const t = (i / 240) * 2 * Math.PI, q = R * (1 + a * Math.cos(k * t + f)); return [x + q * Math.cos(t), y + q * Math.sin(t)]; }), true);
  p.path(ring(r, 0.05, 24, 0), { fill: color });
  p.path([0, 1, 2, 3].map((f) => ring(r * 0.74, 0.1, 12, (f * Math.PI) / 2)).join(""), { stroke: back, lw: 0.6 });
  p.path(ring(r * 0.5, 0, 1, 0), { fill: back });
}
function certificate(v, name) {
  const [h, w] = PAPER[v.paper], p = new Page(w, h, { back: v.design === "night" ? "#14121a" : "#ffffff" }), tone = hexOf(v.color), dark = v.design === "night";
  const ink = dark ? "#f6f2e9" : INK, grey = dark ? "#b7b1a5" : GREY, strong = dark ? mix(tone, "#ffffff", 0.75) : wordsIn(tone), serif = v.design !== "plain" ? { font: "serif" } : {}, cx = w / 2;
  if (v.design === "plain") {
    p.path(`M0 0H${w * 0.24}L0 ${h * 0.34}z`, { fill: tone }).path(`M${w} ${h}H${w * 0.76}L${w} ${h * 0.66}z`, { fill: tone });
    p.path(`M0 ${h * 0.375}L${w * 0.265} 0`, { stroke: tone, lw: 1.4 }).path(`M${w} ${h * 0.625}L${w * 0.735} ${h}`, { stroke: tone, lw: 1.4 });
  } else {
    waves(p, 34, 34, w - 68, h - 68, strong);
    p.rect(50, 50, w - 100, h - 100, { stroke: strong, lw: 1.1 }).rect(54, 54, w - 108, h - 108, { stroke: strong, lw: 0.4 });
  }
  const room = w - 190;
  p.fit(v.by, cx, 104, room, { size: 14, align: "center", color: grey, ...serif });
  p.fit(v.title, cx, 164, room, { size: 42, bold: v.design === "plain", align: "center", color: strong, ...serif });
  p.fit(v.before, cx, 208, room, { size: 14, align: "center", color: grey, italic: !!serif.font, ...serif });
  p.fit(name, cx, 268, room, { size: 46, align: "center", color: ink, bold: v.design === "plain", italic: !!serif.font, ...serif });
  p.line(cx - 170, 284, cx + 170, 284, { stroke: strong, lw: 0.9 });
  const o = { size: 15, lead: 1.5, align: "center", color: ink, ...serif }, size = sizeForBox(v.text, room - 60, 88, o, 8);
  p.para(v.text, cx - room / 2 + 30, 304, room - 60, { ...o, size });
  const base = h - (v.design === "plain" ? 128 : 104), who = [v.sign1, v.sign2].map((s) => s.trim());
  const spot = (x, s) => { const [n, ...r] = s.split(",").map((t) => t.trim()); p.line(x - 88, base, x + 88, base, { stroke: grey, lw: 0.7 }); p.fit(n, x, base + 16, 176, { size: 11.5, align: "center", color: ink, ...serif }); p.fit(r.join(", "), x, base + 29, 176, { size: 9.5, align: "center", color: grey, ...serif }); };
  if (who[0]) spot(w * (v.design === "plain" ? 0.2 : 0.27), who[0]);
  if (who[1]) spot(w * (v.design === "plain" ? 0.68 : 0.73), who[1]);
  if (v.seal) rosette(p, cx, base - 16, 32, strong, dark ? "#14121a" : "#ffffff");
  p.text(dateText(v.date, "long"), cx, base + (v.seal ? 34 : 16), { size: 11, align: "center", color: grey, ...serif });
  return p;
}
export const makeCertificate = maker({
  fields: [
    { id: "names", label: "For whom", hint: "One name on each line gives one page for each.", type: "area", rows: 3, default: "Robin Example" }, { id: "title", label: "Title", type: "text", default: "Certificate of completion", wide: true },
    { id: "before", label: "Line above the name", type: "text", default: "This is to certify that", wide: true }, { id: "text", label: "Text", type: "area", rows: 3, default: "has completed the furniture making course of forty hours\nand built a chair that everybody dared to sit on." },
    { id: "by", label: "From", type: "text", default: "Northlight Studio" }, { id: "date", label: "Date", type: "date", default: today() },
    { id: "sign1", label: "Signed by", type: "text", default: "Ada Example, Workshop lead" }, { id: "sign2", label: "And by", type: "text", default: "Grace Sample, Studio manager" },
    { id: "design", label: "Design", type: "choice", options: [["fine", "Engraved"], ["plain", "Modern"], ["night", "Night"]], wide: true }, { id: "color", label: "Colour", type: "color", default: "#9a6a12" },
    { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"]] }, { id: "seal", label: "Seal", type: "switch", default: true },
  ],
  name: (v) => `Certificate ${rows(v.names)[0] ?? ""}`, png: 2.5,
  draw(v) {
    const names = rows(v.names);
    if (!names.length) problem("Write the name of the person it is for.");
    if (names.length > 200) problem("200 names at a time are the most.");
    return names.map((n) => certificate(v, n));
  },
});

// ── Door sign ─────────────────────────────────────────────────
export const doorSign = maker({
  fields: [
    { id: "big", label: "Large words", type: "text", default: "We are open", wide: true },
    { id: "text", label: "Below it", hint: "Two parts with a comma between them stand left and right, like Monday, 9 to 18.", type: "area", rows: 6, default: "Monday to Friday, 9 to 18\nSaturday, 10 to 16\nSunday, closed" },
    { id: "foot", label: "Small line", type: "text", default: "Please ring if the door is locked: 0000 000000", wide: true },
    { id: "way", label: "Page", type: "choice", options: [["tall", "Upright"], ["wide", "Sideways"]] }, { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["a5", "A5"], ["a3", "A3"], ["letter", "Letter"]] },
    { id: "color", label: "Colour", type: "color", default: "#0f766e" }, { id: "full", label: "Colour the whole page", type: "switch", default: true },
  ],
  pictures: [{ id: "logo", label: "Logo or picture", edge: 900 }],
  name: (v) => `Sign ${v.big}`, png: 2.5,
  draw(v, pics) {
    if (!v.big.trim() && !v.text.trim()) problem("Write what the sign should say.");
    const [a, b] = PAPER[v.paper], [W, H] = v.way === "wide" ? [b, a] : [a, b], tone = hexOf(v.color), back = v.full ? tone : "#ffffff", ink = v.full ? inkOn(tone) : INK, strong = v.full ? ink : wordsIn(tone);
    const p = new Page(W, H, { back }), M = Math.min(W, H) * 0.09, room = W - 2 * M, list = rows(v.text), foot = v.foot.trim() ? H * 0.055 : 0;
    p.rect(M * 0.42, M * 0.42, W - M * 0.84, H - M * 0.84, { stroke: strong, lw: Math.min(W, H) * 0.006, r: Math.min(W, H) * 0.03 });
    let y = M * 1.15;
    if (pics.logo?.src) { const h = H * 0.17; if (v.full) p.rect(W / 2 - W * 0.2 - 10, y - 8, W * 0.4 + 20, h + 16, { fill: "#ffffff", r: 14 }); p.pic(pics.logo, W / 2 - W * 0.2, y, W * 0.4, h); y += h + H * 0.03; }
    const left = H - y - M - foot, share = list.length ? Math.min(0.5, 0.75 - list.length * 0.06) : 1, big = { size: H * 0.4, bold: true, lead: 1.08, align: "center", color: strong };
    // as large as it goes, but no word may be broken in two
    const words = v.big.trim(), widest = Math.min(...words.split(/\s+/).map((w) => sizeFor(w, room, big, 8))), size = sizeForBox(words, room, left * share, { ...big, size: widest }, 8), high = wrap(words, room, { ...big, size }).length * size * 1.08;
    p.para(words, M, y + (list.length ? 0 : (left - high) / 2), room, { ...big, size });
    if (list.length) {
      y += high + H * 0.035;
      const h = Math.min((H - M - foot - y) / list.length, H * 0.085), pairs = list.map((l) => l.split(/,(.+)/).map((s) => s.trim())), two = pairs.some((x) => x[1]);
      const s = Math.min(h * 0.55, ...pairs.map((x) => sizeFor(`${x[0]}${x[1] ? `      ${x[1]}` : ""}`, room, { size: 200, bold: true }, 6)));
      const top = y + Math.max(0, (H - M - foot - y - h * list.length) / 2);
      pairs.forEach(([l, r], i) => {
        const at = top + h * i + h * 0.5 + s * 0.35;
        if (i) p.line(M, top + h * i, W - M, top + h * i, { stroke: v.full ? mix(ink, tone, 0.35) : "#d5d3da", lw: 0.9 });
        if (two && r) p.text(l, M, at, { size: s, color: ink }).text(r, W - M, at, { size: s, bold: true, align: "right", color: ink }); else p.text(l, two ? M : W / 2, at, { size: s, color: ink, align: two ? "left" : "center" });
      });
    }
    p.fit(v.foot, W / 2, H - M * 0.95, room, { size: H * 0.021, align: "center", color: v.full ? mix(ink, tone, 0.85) : GREY });
    return [p];
  },
});

// ── Letter ────────────────────────────────────────────────────
/** Text that flows over as many pages as it needs. next() gives a new page and where to go on. */
function flow(text, st, p, y, x, w, bottom, next) {
  for (const part of text.replace(/\r/g, "").split("\n")) {
    const bold = /^#\s+/.test(part), s = { ...st, ...(bold ? { bold: true, size: st.size * 1.08 } : {}) }, lead = st.size * (st.lead ?? 1.5);
    if (bold) y += lead * 0.35;
    if (bold && y + lead * 3 > bottom) [p, y] = next();
    for (const l of part.trim() ? wrap(part.replace(/^#\s+/, ""), w, s) : [""]) {
      if (y + lead > bottom) [p, y] = next();
      p.text(l, x, y + st.size * 1.05, s);
      y += lead;
    }
  }
  return [p, y];
}
export const writeLetter = maker({
  fields: [
    { id: "from", label: "From", type: "area", rows: 4, default: "Northlight Studio\n12 Example Street\nLondon E1 0AA\nhello@northlight.example" }, { id: "to", label: "To", type: "area", rows: 4, default: "Harbour Books Ltd\n7 Sample Quay\nBristol BS1 0AB" },
    { id: "date", label: "Date", type: "date", default: today() }, { id: "dates", label: "Written as", type: "choice", options: DATE_STYLES },
    { id: "subject", label: "Subject", type: "text", default: "Shelves for your new shop", wide: true },
    { id: "body", label: "Letter", type: "area", rows: 10, default: "Dear Ms Sample,\n\nthank you for showing us your shop on Tuesday. We measured both walls again and can build the shelves in solid oak, as you wished, in the week of 18 January.\n\nThe drawing is enclosed. If you would like the lowest board to be deeper, please tell us by Friday, so that we can order the wood in time.\n\nWe look forward to working with you." },
    { id: "close", label: "Closing", type: "text", default: "Kind regards" }, { id: "sign", label: "Name", type: "text", default: "Robin Example" },
    { id: "design", label: "Design", type: "choice", options: [["plain", "Plain"], ["band", "Band"], ["serif", "Classic"]], wide: true }, { id: "color", label: "Colour", type: "color", default: "#1f3a5f" },
    { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"]] }, { id: "size", label: "Letters", type: "slider", min: 9, max: 13, default: 11, unit: " pt" },
  ],
  pictures: [{ id: "logo", label: "Logo", edge: 600 }, { id: "hand", label: "Picture of your signature", edge: 500 }],
  name: (v) => `Letter ${v.subject || rows(v.to)[0] || ""}`,
  draw(v, pics) {
    if (!v.body.trim()) problem("Write the letter first; one sentence is enough.");
    const [W, H] = PAPER[v.paper], tone = hexOf(v.color), strong = wordsIn(tone), font = v.design === "serif" ? "serif" : "sans", M = 68, pages = [], bottom = H - 78, [name = "", ...rest] = rows(v.from), st = { size: v.size, font, lead: 1.5 };
    const next = () => {
      const p = new Page(W, H); pages.push(p);
      if (v.design === "band") { p.rect(0, 0, W, pages.length > 1 ? 10 : 16, { fill: tone }); p.rect(0, H - 8, W, 8, { fill: tone }); }
      p.fit([name, ...rest].join("   ·   "), W / 2, H - 36, W - 2 * M, { size: 8.5, font, align: "center", color: GREY });
      if (pages.length > 1) p.text(`Page ${pages.length}`, W - M, 44, { size: 9, font, align: "right", color: GREY });
      return [p, 62];
    };
    let [p] = next(), y;
    if (v.design === "serif") {
      if (pics.logo?.src) p.pic(pics.logo, W / 2 - 70, 34, 140, 44);
      const at = pics.logo?.src ? 100 : 66;
      p.fit(name, W / 2, at, W - 2 * M, { size: 20, font, align: "center", color: strong }); p.line(W / 2 - 24, at + 12, W / 2 + 24, at + 12, { stroke: strong, lw: 1 });
      y = at + 44;
    } else {
      if (pics.logo?.src) p.pic(pics.logo, M, 42, 170, 54, "left"); else p.fit(name, M, 72, W * 0.42, { size: 18, bold: true, color: strong });
      let q = 44; for (const l of [name, ...rest]) q = p.para(l, W - M - 190, q, 190, { size: 9, align: "right", color: GREY, lead: 1.45 });
      y = Math.max(q + 26, 128);
    }
    // the address stands where the window of an envelope is
    for (const [i, l] of rows(v.to).entries()) y = p.para(l, M, y, W * 0.45, { ...st, lead: 1.4, bold: !i });
    y += v.size * 1.6;
    p.text(dateText(v.date, v.dates), W - M, y + v.size, { ...st, align: "right" });
    y += v.size * 3;
    if (v.subject.trim()) y = p.para(v.subject, M, y, W - 2 * M, { ...st, size: v.size * 1.12, bold: true }) + v.size * 0.8;
    [p, y] = flow(v.body.trim(), st, p, y, M, W - 2 * M, bottom, next);
    y += v.size * 1.2;
    const need = v.size * 2 + (pics.hand?.src ? 58 : v.size * 3) + v.size * 1.5;
    if (y + need > bottom) [p, y] = next();
    p.text(v.close, M, y + v.size, st);
    if (pics.hand?.src) { p.pic(pics.hand, M, y + v.size * 1.6, 160, 50, "left"); y += v.size * 1.6 + 54; } else y += v.size * 4.6;
    p.text(v.sign, M, y + v.size, st);
    return pages;
  },
});

// ── Agreements ────────────────────────────────────────────────
const TEXTS = {
  service: ["Agreement for services", (v) => `# 1. The work\n${v.a} (the provider) does the following work for ${v.b} (the client): ${v.what}.\n\n# 2. Time\nThe work starts on ${v.from} and is to be finished by ${v.until}. If the client gives information or approval late, the end moves by the same time.\n\n# 3. Price\nThe client pays ${v.money}. The provider sends an invoice when the work is accepted. It is due within 30 days.\n\n# 4. Changes\nChanges to the work or the price are agreed in writing, an email is enough, before they are carried out.\n\n# 5. Acceptance\nThe client checks the work within 10 days after delivery and names any defects in writing. The provider mends them within a reasonable time.\n\n# 6. Rights\nOnce the price is paid in full, the client may use the result without limits in time or place. The provider may show it as a sample of its work, unless the client objects in writing.\n\n# 7. Ending it\nEither side can end this agreement in writing if the other one breaks it and does not put that right within 14 days after being told. Work done until then is paid.`],
  secret: ["Agreement on confidentiality", (v) => `# 1. Why\n${v.a} and ${v.b} want to talk about: ${v.what}. They will show each other information that is not public.\n\n# 2. What is confidential\nConfidential is everything that one side marks as confidential, or that anybody would recognise as such, in any form. Not confidential is what is public without a breach of this agreement, what the other side already knew, or what it worked out by itself.\n\n# 3. What both sides promise\nEach side uses the information only for the purpose named above, protects it as carefully as its own, and passes it on only to people who need it for that purpose and are bound in the same way.\n\n# 4. When the law asks\nIf a court or an authority demands the information, it may be given as far as the law requires. The other side is told beforehand where that is allowed.\n\n# 5. Giving it back\nWhen asked in writing, each side returns or deletes what it received, apart from copies that the law or automatic backups require.\n\n# 6. How long\nThis agreement starts on ${v.from}. The duty to keep things confidential lasts until ${v.until}.\n\n# 7. No other promises\nNobody is obliged by this to make a further contract, and no rights to inventions, texts or marks are given.`],
  rent: ["Agreement on lending equipment", (v) => `# 1. What is lent\n${v.a} (the owner) lets ${v.b} (the borrower) use: ${v.what}.\n\n# 2. Time\nThe borrower has it from ${v.from} until ${v.until} and returns it on the last day at the latest.\n\n# 3. Price\nThe borrower pays ${v.money}, due when it is handed over.\n\n# 4. State\nBoth sides look at it together when it is handed over and when it comes back, and write down any damage. It comes back clean and in the same state, apart from ordinary wear.\n\n# 5. Care\nThe borrower uses it as it is meant to be used, does not lend it on, and pays for loss or for damage that happens while it is in the borrower's hands, apart from faults it already had.\n\n# 6. If it breaks\nThe borrower stops using it and tells the owner at once. Repairs are arranged by the owner.`],
  photo: ["Permission to use pictures", (v) => `# 1. The pictures\n${v.a} (the photographer) takes or took pictures of ${v.b} (the person shown). Occasion: ${v.what}.\n\n# 2. What is allowed\nThe person shown agrees that the photographer publishes the pictures for the purpose named above, in print and online, and may crop them and correct their colours. Changes that alter what they say about the person need a new permission.\n\n# 3. What is not allowed\nThe pictures are not sold on to others and not used in a way that harms the person's reputation.\n\n# 4. Payment\nFor this the person shown receives ${v.money}.\n\n# 5. Time\nThe permission starts on ${v.from} and ends on ${v.until}. The person shown can take it back in writing for the future; copies already printed may be used up.\n\n# 6. Under age\nIf the person shown is under age, a parent or guardian signs as well.`],
  loan: ["Agreement on a private loan", (v) => `# 1. The loan\n${v.a} (the lender) lends ${v.b} (the borrower) ${v.money}. Purpose: ${v.what}.\n\n# 2. Paying out\nThe money is paid on ${v.from}. The borrower confirms having received it.\n\n# 3. Interest\nNo interest is charged, unless both sides write a rate here by hand: ______ % a year.\n\n# 4. Paying back\nThe borrower pays the whole amount back by ${v.until}. Earlier payments, whole or in part, are allowed at any time and cost nothing extra.\n\n# 5. If a payment is late\nThe borrower tells the lender in good time, and both agree on a new date in writing. If no agreement is reached within 30 days, the lender can ask for the whole remaining amount at once.\n\n# 6. Receipts\nThe lender confirms every payment in writing.`],
};
// for each kind: what is asked, an example, and the money if there is any
const ABOUT = {
  service: ["The work", "design and building of oak shelves for the shop, as in the drawing of 15 December 2026", "2,400.00 plus tax"], secret: ["What you talk about", "a shared shop in Bristol and the costs of running it"],
  rent: ["What is lent", "one table saw with two blades, serial number 0000", "35.00 for each day"], photo: ["Occasion and purpose", "a morning in the workshop, for the website of the studio", "80.00"], loan: ["What it is for", "a van for deliveries", "2,400.00"],
};
export const simpleAgreement = maker({
  fields: [
    { id: "kind", label: "About", type: "choice", wide: true, options: [["service", "Work or a service"], ["secret", "Keeping something confidential"], ["rent", "Lending or renting out equipment"], ["photo", "Pictures of a person"], ["loan", "A private loan"], ["own", "My own text"]] },
    { id: "a", label: "First side", type: "area", rows: 3, default: "Northlight Studio, 12 Example Street, London E1 0AA", hint: "Provider, owner, photographer or lender" }, { id: "b", label: "Second side", type: "area", rows: 3, default: "Harbour Books Ltd, 7 Sample Quay, Bristol BS1 0AB" },
    ...Object.entries(ABOUT).map(([kind, [label, value]]) => ({ id: `what_${kind}`, label, type: "area", rows: 3, default: value, when: (v) => v.kind === kind })),
    ...Object.entries(ABOUT).filter(([, x]) => x[2]).map(([kind, [, , value]]) => ({ id: `money_${kind}`, label: kind === "loan" ? "Amount" : "Money", type: "text", default: value, when: (v) => v.kind === kind })),
    { id: "from", label: "From", type: "date", default: today(), when: (v) => v.kind !== "own" }, { id: "until", label: "Until", type: "date", default: today().replace(/^\d+/, (y) => Number(y) + 1).replace("02-29", "02-28"), when: (v) => v.kind !== "own" },
    { id: "title", label: "Title", type: "text", when: (v) => v.kind === "own", default: "Agreement", wide: true }, { id: "text", label: "Text", hint: "A line that starts with # is a heading.", type: "area", rows: 10, when: (v) => v.kind === "own", default: "# 1. What we agree\nWrite here what each side does.\n\n# 2. Time\nWrite here from when until when." },
    { id: "place", label: "Place", type: "text", default: "London" }, { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"]] },
  ],
  name: (v) => (v.kind === "own" ? v.title : TEXTS[v.kind][0]),
  titleOf: (s) => `${s.values.kind === "own" ? s.values.title : TEXTS[s.values.kind]?.[0]} ${s.values.b.split(",")[0]}`,
  draw(v) {
    const flat = (s) => rows(s).join(", ");
    const a = flat(v.a), b = flat(v.b);
    if (!a || !b) problem("Write both sides, each with name and address.");
    const says = { ...v, a: a.split(",")[0], b: b.split(",")[0], what: flat(v[`what_${v.kind}`] ?? "").replace(/\.$/, "") || "____________________", money: (v[`money_${v.kind}`] ?? "").trim() || "____________________", from: dateText(v.from) || "______________", until: dateText(v.until) || "______________" };
    const [title, text] = v.kind === "own" ? [v.title, v.text] : [TEXTS[v.kind][0], TEXTS[v.kind][1](says)];
    const [W, H] = PAPER[v.paper], M = 72, st = { size: 10.5, font: "serif", lead: 1.5 }, pages = [], bottom = H - 76, room = W - 2 * M;
    const next = () => { const p = new Page(W, H); pages.push(p); return [p, 66]; };
    let [p, y] = next();
    y = p.para(title, M, 60, room, { size: 23, font: "serif", align: "center", lead: 1.25 }) + 22;
    p.text("between", W / 2, y, { ...st, italic: true, align: "center", color: GREY }); y = p.para(a, M, y + 6, room, { ...st, bold: true, align: "center" });
    p.text("and", W / 2, y + 13, { ...st, italic: true, align: "center", color: GREY }); y = p.para(b, M, y + 20, room, { ...st, bold: true, align: "center" }) + 18;
    [p, y] = flow(text, st, p, y, M, room, bottom, next);
    if (y + 118 > bottom) [p, y] = next();
    y += 74;
    const half = (room - 40) / 2;
    [[M, says.a], [M + half + 40, says.b]].forEach(([x, n]) => { p.line(x, y, x + half, y, { stroke: "#8b8994", lw: 0.7 }); p.fit(n, x, y + 14, half, { ...st, size: 9.5 }); p.fit(`${v.place.trim() ? `${v.place.trim()}, ` : ""}date`, x, y + 27, half, { ...st, size: 9, color: GREY }); });
    pages.forEach((q, i) => q.text(`Page ${i + 1} of ${pages.length}`, W / 2, H - 40, { size: 8.5, font: "serif", align: "center", color: GREY }));
    return pages;
  },
  about: "This is a starting point in plain words and no legal advice. It may not be valid or complete where you live, so have somebody who knows your law read it before you sign.",
});
