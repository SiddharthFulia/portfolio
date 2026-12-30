// A quote as a picture, and slides from a text.
import { problem } from "../../problem";
import { maker } from "./board";
import { fitText, paintBack, paintPicture } from "./paint";

const plain = (t) => t.replace(/\*/g, "");
/** Behind the letters: the look, or somebody's own picture. */
export function behind(x, W, H, v, { pic, place, look }, seed) {
  if (pic) paintPicture(x, W, H, pic, { dim: v.dim / 100, ink: look.ink, at: place }); else paintBack(x, W, H, look.back, seed);
}

export const quotePicture = maker({
  name: "quote",
  sizes: ["square", "portrait", "story", "wide"], size: "portrait",
  looks: true, picture: true, look: "dusk",
  fields: [
    { id: "quote", label: "The quote", type: "area", rows: 4, default: "A harbour is a place where *somebody waits* for you.", hint: "Put *stars* around words to colour them." },
    { id: "by", label: "Who said it", type: "text", default: "Ida Holm, lighthouse keeper" },
    { id: "way", label: "Arranged", type: "choice", options: [["center", "In the middle"], ["left", "On the left"], ["frame", "In a frame"]], wide: true },
    { id: "mark", label: "Large quotation mark", type: "switch", default: true },
  ],
  titleOf: (s) => s.values?.quote,
  alt: (v) => `${plain(v.quote)} ${v.by}`,
  draw: (x, W, H, v, on) => {
    const { look } = on, text = v.quote.trim();
    if (!text) problem("Write the quote first.");
    behind(x, W, H, v, on, 1);
    const left = v.way === "left", s = Math.min(W, H * 1.25), M = v.way === "frame" ? s * 0.15 : s * 0.1, w = Math.min(W - 2 * M, s * 1.35), X = left ? M : (W - w) / 2;
    if (v.way === "frame") { x.strokeStyle = look.accent; x.lineWidth = s * 0.004; x.strokeRect(s * 0.06, s * 0.06, W - s * 0.12, H - s * 0.12); }
    const high = v.mark ? s * 0.13 : 0, foot = v.by.trim() ? s * 0.13 : 0, room = H - 2 * M * (H > W ? 1.25 : 1) - high - foot;
    const o = { x: X, w, h: room, y: 0, font: look.font, most: s * 0.115, least: s * 0.028, line: 1.24, align: left ? "left" : "center", color: look.ink, mark: look.accent, tight: look.font === "sans" ? -0.02 : -0.005 };
    const size = fitText(x, text, { ...o, dry: true });
    if (size.cut) problem("That is too much for one picture. Make it shorter, or choose a taller format.");
    const top = (H - (size.bottom - size.top) - high - foot) / 2;
    if (v.mark) { x.fillStyle = look.accent; x.font = `700 ${s * 0.34}px Georgia, serif`; x.textAlign = left ? "left" : "center"; x.textBaseline = "alphabetic"; x.fillText("\u201c", left ? X - s * 0.015 : W / 2, top + s * 0.235); }
    fitText(x, text, { ...o, y: top + high, h: size.bottom - size.top + 1, most: size.size });
    if (foot) {
      const y = top + high + (size.bottom - size.top) + s * 0.045;
      x.fillStyle = look.accent; x.fillRect(left ? X : W / 2 - s * 0.03, y, s * 0.06, s * 0.0045);
      fitText(x, plain(v.by), { x: X, y: y + s * 0.022, w, h: s * 0.06, font: "sans", weight: 500, most: s * 0.032, least: 10, align: o.align, color: look.ink, whole: false });
    }
  },
});

/** One slide for each block of lines; a line of dashes works as well. */
export const slidesOf = (text) => text.replace(/\r\n?/g, "\n").split(/\n\s*(?:-{3,}\s*)?\n+(?:\s*-{3,}\s*\n+)?/).map((s) => s.trim()).filter((s) => s && !/^-{3,}$/.test(s));

export const carouselMaker = maker({
  name: "slide",
  sizes: ["portrait", "square", "story"], pdf: true,
  looks: true, picture: true, look: "sea",
  fields: [
    { id: "text", label: "Your text, with an empty line between slides", type: "area", rows: 11, default: "Five quiet rules for *better photos*\n\nGet closer\nThen take one more step. Most pictures get better when half of what is in them is gone.\n\nWait for the light\nAn hour after sunrise and an hour before sunset do half of the work.\n\nLook at the edges\nA branch, a bin, half a stranger. What you leave out counts too.\n\nTake it *twice*\nSomebody always blinks.\n\nWhich one will you try first?\nTell me below, and keep this for the weekend.", hint: "The first line of a slide is its heading. *Stars* colour a word." },
    { id: "name", label: "Your name on each slide", type: "text", default: "@yourname" },
  ],
  more: [
    { id: "count", label: "Which slide it is", type: "choice", options: [["dots", "Dots"], ["number", "1/6"], ["none", "Nothing"]], wide: true },
    { id: "arrow", label: "An arrow that asks to go on", type: "switch", default: true },
  ],
  titleOf: (s) => s.values?.text,
  pages: (v) => slidesOf(v.text).slice(0, 20).map((s) => plain(s.split("\n")[0]).slice(0, 40)),
  alt: (v, i) => plain(slidesOf(v.text)[i] ?? ""),
  draw: (x, W, H, v, on) => {
    const { look, page, pic } = on, slides = slidesOf(v.text), n = slides.length;
    if (!n) problem("Write a few lines. An empty line begins the next slide.");
    if (n > 20) problem(`These are ${n} slides. More than 20 are not possible: join a few.`);
    // the colours run on from one slide to the next
    if (pic) behind(x, W, H, v, on); else { x.save(); x.translate(-page * W, 0); paintBack(x, W * n, H, look.back, 2); x.restore(); }
    const [head, ...rest] = slides[page].split("\n"), body = rest.join("\n").trim(), M = W * 0.095, w = W - 2 * M, cover = page === 0 || !body, foot = H - (H > W * 1.6 ? H * 0.16 : M * 0.95);
    const room = foot - M * 1.5 - W * 0.06, set = { x: M, w, font: look.font, color: look.ink, mark: look.accent, tight: look.font === "sans" ? -0.025 : -0.01 };
    const h1 = { ...set, y: 0, h: body ? room * (cover ? 0.6 : 0.4) : room, most: W * (cover ? 0.135 : 0.092), line: 1.1 };
    const a = fitText(x, head, { ...h1, dry: true }), b = body ? fitText(x, body, { ...set, y: 0, h: room - (a.bottom - a.top) - W * 0.05, font: look.font === "heavy" ? "sans" : look.font, weight: look.font === "serif" ? 400 : 450, most: W * 0.05, least: 14, line: 1.45, tight: 0, dry: true }) : null;
    if (a.cut || b?.cut) problem(`Slide ${page + 1} has too much text. Cut it, or make two of it.`);
    const high = a.bottom - a.top, all = high + (b ? W * 0.05 + b.bottom - b.top : 0), top = M * 1.2 + (room - all) / 2;
    if (!cover) { x.fillStyle = look.accent; x.fillRect(M, top - W * 0.055, W * 0.07, W * 0.008); }
    fitText(x, head, { ...h1, y: top, h: high + 1, most: a.size });
    if (b) fitText(x, body, { ...set, y: top + high + W * 0.05, h: b.bottom - b.top + 1, font: look.font === "heavy" ? "sans" : look.font, weight: look.font === "serif" ? 400 : 450, most: b.size, line: 1.45, tight: 0 });
    // the line at the bottom
    const y = foot, last = page === n - 1;
    if (v.name.trim()) fitText(x, plain(v.name), { x: M, y: y - W * 0.03, w: w * 0.5, h: W * 0.05, font: "sans", weight: 500, most: W * 0.029, valign: "middle", color: look.ink, whole: false });
    const right = W - M - (v.arrow && !last ? W * 0.095 : 0);
    if (v.arrow && !last) { const X = W - M, r = W * 0.032; x.strokeStyle = look.accent; x.lineWidth = W * 0.0055; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(X - 2 * r, y - W * 0.005); x.lineTo(X, y - W * 0.005); x.moveTo(X - r * 0.7, y - r * 0.7 - W * 0.005); x.lineTo(X, y - W * 0.005); x.lineTo(X - r * 0.7, y + r * 0.7 - W * 0.005); x.stroke(); }
    if (v.count === "number") fitText(x, `${page + 1}/${n}`, { x: right - w * 0.2, y: y - W * 0.03, w: w * 0.2, h: W * 0.05, font: "sans", weight: 600, most: W * 0.029, align: "right", valign: "middle", color: look.ink });
    else if (v.count === "dots" && n > 1) for (let i = 0; i < n; i++) { const d = W * 0.011; x.globalAlpha = i === page ? 1 : 0.35; x.fillStyle = i === page ? look.accent : look.ink; x.beginPath(); x.arc(right - (n - 1 - i) * d * 2 - d / 2, y - W * 0.005, d * 0.55, 0, 7); x.fill(); x.globalAlpha = 1; }
  },
});
