// Drawing on a canvas for the picture makers of this shelf: letters that fit
// a box, backgrounds, and a picture to begin with.
import { canvas } from "../../parts/pictures.js";
import { letters } from "../text/units.js";

export const FONTS = { sans: ["Clear", "--font-sans", 700], serif: ["Book", "--font-serif", 500], heavy: ["Loud", "Impact, 'Arial Black', 'Helvetica Neue', sans-serif", 400], mono: ["Typed", "--font-mono", 600] };
export const family = (id) => { const f = FONTS[id]?.[1] ?? FONTS.sans[1]; return f.startsWith("--") ? getComputedStyle(document.documentElement).getPropertyValue(f).trim() || "sans-serif" : f; };
/** A canvas does not wait for the fonts of the page, so they are asked for first. */
export async function fontsReady(ids = ["sans", "serif"]) {
  await Promise.all(ids.map((id) => document.fonts.load(`${FONTS[id][2]} 40px ${family(id)}`, "Aa").catch(() => null)));
}

/** [name, colours of the background, letters, second colour, font] */
export const LOOKS = {
  paper: ["Paper", ["#f5efe4", "#ebe1d0"], "#221d17", "#bf4f2a", "serif"],
  ink: ["Ink", ["#17161d", "#0d0c12"], "#f7f4ee", "#f6b23c", "sans"],
  dusk: ["Dusk", ["#2a1a4a", "#8c2f5e", "#f08a5d"], "#fff6ec", "#ffd27a", "serif"],
  sea: ["Sea", ["#06283d", "#0f5e78", "#38a3a5"], "#f3fbfb", "#ffcf8b", "sans"],
  moss: ["Moss", ["#22382b", "#3d5a40"], "#f4f0de", "#d9c06a", "serif"],
  sun: ["Sun", ["#fbc93d", "#f8a72b"], "#241a06", "#b3261e", "sans"],
  blush: ["Blush", ["#fbe3df", "#f6c8cb"], "#4b1730", "#c43d6b", "serif"],
  sky: ["Sky", ["#eaf4ff", "#c9e0fb"], "#122a4a", "#2563c9", "sans"],
  own: ["Your own", null, null, null, "sans"],
};
/** What somebody typed as a colour, or another one while it is not finished. */
export const hex = (c, other) => (/^#[0-9a-f]{6}$/i.test(c ?? "") ? c : /^#[0-9a-f]{3}$/i.test(c ?? "") ? `#${[...c.slice(1)].map((d) => d + d).join("")}` : other);
export function lookOf(v) {
  const l = LOOKS[v.look] ?? LOOKS.paper, back = hex(v.back, "#1c1b29");
  return { back: l[1] ?? [back, hex(v.back2, back)], ink: l[2] ?? hex(v.ink, "#ffffff"), accent: l[3] ?? hex(v.accent, "#f6b23c"), font: v.font && v.font !== "auto" ? v.font : l[4] };
}
export const isDark = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 < 140; };

/** Fills everything with a colour that moves, softly, through the colours of a look. */
export function paintBack(x, W, H, colors, seed = 1) {
  const g = x.createLinearGradient(0, 0, W * 0.35, H);
  colors.forEach((c, i) => g.addColorStop(colors.length === 1 ? 0 : i / (colors.length - 1), c));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (colors.length < 3) return;
  const glow = (cx, cy, r, c) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `${c}aa`); q.addColorStop(1, `${c}00`); x.fillStyle = q; x.fillRect(0, 0, W, H); };
  glow(W * (0.85 - 0.1 * (seed % 3)), H * 0.12, Math.max(W, H) * 0.55, colors[1]);
  glow(W * 0.1, H * 0.95, Math.max(W, H) * 0.5, colors[2]);
}

/** A picture that fills a box; `at` {x, y, zoom} says which part is seen, x and y from 0 to 1. */
export function cover(x, pic, X, Y, W, H, at = {}) {
  const k = Math.max(W / pic.width, H / pic.height) * (at.zoom ?? 1), w = pic.width * k, h = pic.height * k;
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
  x.imageSmoothingQuality = "high";
  x.drawImage(pic, X + (W - w) * (at.x ?? 0.5), Y + (H - h) * (at.y ?? 0.5), w, h);
  x.restore();
}
/** The same, out of focus by e pixels. Safari knows no filter here: there a tiny copy is drawn large. */
export function coverSoft(x, pic, W, H, e, at) {
  const box = [-3 * e, -3 * e, W + 6 * e, H + 6 * e];
  x.save();
  if ("filter" in x) { x.filter = `blur(${e}px)`; cover(x, pic, ...box, at); } else {
    const down = (from, w, h) => { const c = canvas(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); cover(c.getContext("2d"), from, 0, 0, c.width, c.height, from === pic ? at : undefined); return c; };
    let small = down(pic, box[2] / 4, box[3] / 4), k = 4;
    while (k * 2 <= e * 1.6) { k *= 2; small = down(small, box[2] / k, box[3] / k); }
    while (k > 4) { k /= 2; small = down(small, box[2] / k, box[3] / k); }
    cover(x, small, ...box);
  }
  x.restore();
}
/** Own picture behind letters: darker or lighter by `dim`, so that they can be read. */
export function paintPicture(x, W, H, pic, { dim = 0.45, ink = "#ffffff", blur = 0, at } = {}) {
  if (blur) coverSoft(x, pic, W, H, blur * Math.max(W, H), at); else cover(x, pic, 0, 0, W, H, at);
  x.fillStyle = isDark(ink) ? `rgba(255,255,255,${dim})` : `rgba(10,9,16,${dim})`; x.fillRect(0, 0, W, H);
}

const byWord = typeof Intl !== "undefined" ? new Intl.Segmenter(undefined, { granularity: "word" }) : null;
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u;
/** Pieces that must stay together: words, and in Chinese or Thai the words the browser finds. */
const pieces = (line) => line.split(/(?<=\s)/).flatMap((w) => (NO_SPACES.test(w) ? [...byWord.segment(w)].reduce((l, s) => { if (l.length && /^[\p{P}\s]/u.test(s.segment)) l[l.length - 1] += s.segment; else l.push(s.segment); return l; }, []) : [w]));

/** Breaks a text at a width. Words between *stars* are marked, and the stars are gone. */
export function wrap(x, text, width) {
  const out = [];
  let on = false;
  for (const raw of text.split("\n")) {
    let line = [], used = 0;
    const flush = () => { if (line.length) { const l = line[line.length - 1]; l.t = l.t.trimEnd(); } out.push(line); line = []; used = 0; };
    const add = (t, w) => { const l = line[line.length - 1]; if (l && l.on === on) l.t += t; else line.push({ t, on }); used += w; };
    for (const p of pieces(raw)) {
      const parts = p.split(/(\*)/), w = x.measureText(parts.filter((q) => q !== "*").join("").trimEnd()).width;
      if (used && used + w > width) flush();
      for (const q of parts) {
        if (q === "*") { on = !on; continue; }
        if (!q) continue;
        if (!used && w > width) { for (const c of letters(q)) { const cw = x.measureText(c).width; if (used && used + cw > width) flush(); add(c, cw); } } else add(q, x.measureText(q).width);
      }
    }
    flush();
  }
  return out;
}
const starred = (t) => ((t.match(/\*/g) ?? []).length % 2 ? t.replace(/\*/g, "\u2217") : t);

/**
 * Letters as large as they fit in a box. Gives back the size, the width, the lines and where the block begins and ends.
 * o: { x, y, w, h, font, weight, most, least, line, align: left|center|right, valign: top|middle|bottom, color, mark, tight }
 */
export function fitText(x, text, o) {
  const { w, h, font = "sans", weight = FONTS[font][2], least = 10, line = 1.18, align = "left", valign = "top", tight = 0, style = "" } = o, name = family(font), t = starred(text.trim()), rtl = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(t), pull = rtl ? 0 : tight;
  const put = (size) => { x.font = `${style} ${weight} ${size}px ${name}`; if ("letterSpacing" in x) x.letterSpacing = `${pull * size}px`; return wrap(x, t, w); };
  const fits = (size) => { const l = put(size), longest = Math.max(...l.map((ps) => ps.reduce((n, p) => n + x.measureText(p.t).width, 0)), 0); return l.length * size * line <= h && longest <= w * 1.002 && !(o.whole !== false && l.length > 1 && t.split(/\s+/).some((q) => !NO_SPACES.test(q) && x.measureText(q.replace(/\*/g, "")).width > w)); };
  let lo = least, hi = Math.max(least, o.most ?? 200);
  if (fits(hi)) lo = hi; else for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
  const size = Math.floor(lo * 2) / 2, all = put(size), step = size * line, high = all.length * step;
  const top = o.y + (valign === "middle" ? (h - high) / 2 : valign === "bottom" ? h - high : 0);
  if (!o.dry) {
    x.save(); x.textBaseline = "alphabetic"; x.direction = rtl ? "rtl" : "ltr"; x.textAlign = "left";
    all.forEach((ps, i) => {
      const wide = ps.map((p) => x.measureText(p.t).width), sum = wide.reduce((a, b) => a + b, 0), side = rtl && align === "left" ? "right" : align;
      const X = o.x + (side === "center" ? (w - sum) / 2 : side === "right" ? w - sum : 0), Y = top + step * i + step / 2 + size * 0.35;
      let run = 0;
      ps.forEach((p, j) => {
        const at = rtl ? X + sum - run - wide[j] : X + run;
        o.each?.(p, at, Y, wide[j], size);
        x.fillStyle = p.on ? o.mark ?? o.color : o.color;
        x.fillText(p.t, at, Y);
        run += wide[j];
      });
    });
    x.restore();
  }
  const wide = Math.max(0, ...all.map((ps) => ps.reduce((n, p) => n + x.measureText(p.t).width, 0)));
  if ("letterSpacing" in x) x.letterSpacing = "0px";
  return { size, wide, lines: all.length, top, bottom: top + high, cut: high > h * 1.01 };
}

export const box = (x, X, Y, W, H, r, fill) => { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } };

/** The picture everything begins with: a bay in the evening. It can be cut to any shape. */
export function scene(W = 1800, H = 1800) {
  const c = canvas(W, H), x = c.getContext("2d");
  const sky = x.createLinearGradient(0, 0, 0, H * 0.62); [["#2b2350", 0], ["#7a3b74", 0.42], ["#e2725b", 0.74], ["#ffc37a", 1]].forEach(([q, a]) => sky.addColorStop(a, q));
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  const glow = x.createRadialGradient(W * 0.6, H * 0.53, 10, W * 0.6, H * 0.53, W * 0.5); glow.addColorStop(0, "rgba(255,236,190,.95)"); glow.addColorStop(0.16, "rgba(255,206,130,.55)"); glow.addColorStop(1, "rgba(255,170,90,0)");
  x.fillStyle = glow; x.fillRect(0, 0, W, H); x.fillStyle = "#fff3d2"; x.beginPath(); x.arc(W * 0.6, H * 0.53, W * 0.052, 0, 7); x.fill();
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.15 + rnd() * 0.6})`; x.beginPath(); x.arc(rnd() * W, rnd() * H * 0.3, 0.8 + rnd() * 1.8, 0, 7); x.fill(); }
  const ridge = (base, high, col, f, p) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 120; i++) { const t = i / 120; x.lineTo(t * W, base - high * (0.55 + 0.3 * Math.sin(t * f + p) + 0.15 * Math.sin(t * f * 2.7 + p * 2))); } x.lineTo(W, H); x.fill(); };
  ridge(H * 0.6, H * 0.11, "#a4506b", 7, 0.6); ridge(H * 0.61, H * 0.08, "#6f3a63", 9, 2.4);
  const sea = x.createLinearGradient(0, H * 0.58, 0, H); [["#f0a06f", 0], ["#a4506b", 0.22], ["#3d2f62", 0.62], ["#1d1a3c", 1]].forEach(([q, a]) => sea.addColorStop(a, q));
  x.fillStyle = sea; x.fillRect(0, H * 0.58, W, H * 0.42);
  for (let i = 0; i < 150; i++) { const t = rnd() ** 1.6, y = H * (0.585 + t * 0.4), w = (0.01 + t * 0.07) * W; x.fillStyle = `rgba(255,${200 + ((rnd() * 40) | 0)},150,${0.5 - t * 0.36})`; x.fillRect(W * 0.6 + (rnd() - 0.5) * W * (0.06 + t * 0.5) - w / 2, y, w, 1.5 + t * 4); }
  // a headland with a lighthouse, and a small boat
  x.fillStyle = "#241b3d"; x.beginPath(); x.moveTo(0, H * 0.52); x.bezierCurveTo(W * 0.1, H * 0.5, W * 0.2, H * 0.53, W * 0.27, H * 0.57); x.bezierCurveTo(W * 0.33, H * 0.6, W * 0.38, H * 0.62, W * 0.46, H * 0.63); x.lineTo(0, H * 0.72); x.fill();
  const lx = W * 0.2, ly = H * 0.54, k = H / 1800;
  x.fillStyle = "#f7ead9"; x.beginPath(); x.moveTo(lx - 24 * k, ly); x.lineTo(lx - 15 * k, ly - 190 * k); x.lineTo(lx + 15 * k, ly - 190 * k); x.lineTo(lx + 24 * k, ly); x.fill();
  x.fillStyle = "#c8443f"; [[0.22, 0.42], [0.62, 0.82]].forEach(([a, b]) => { const wa = 24 - 9 * a, wb = 24 - 9 * b; x.beginPath(); x.moveTo(lx - wa * k, ly - 190 * a * k); x.lineTo(lx - wb * k, ly - 190 * b * k); x.lineTo(lx + wb * k, ly - 190 * b * k); x.lineTo(lx + wa * k, ly - 190 * a * k); x.fill(); });
  x.fillStyle = "#241b3d"; x.fillRect(lx - 21 * k, ly - 200 * k, 42 * k, 10 * k); x.fillStyle = "#ffe7a3"; x.fillRect(lx - 11 * k, ly - 228 * k, 22 * k, 28 * k); x.fillStyle = "#241b3d"; x.beginPath(); x.moveTo(lx - 17 * k, ly - 228 * k); x.lineTo(lx, ly - 250 * k); x.lineTo(lx + 17 * k, ly - 228 * k); x.fill();
  const beam = x.createLinearGradient(lx, 0, lx + W * 0.5, 0); beam.addColorStop(0, "rgba(255,240,190,.5)"); beam.addColorStop(1, "rgba(255,240,190,0)"); x.fillStyle = beam; x.beginPath(); x.moveTo(lx + 8 * k, ly - 214 * k); x.lineTo(lx + W * 0.5, ly - 330 * k); x.lineTo(lx + W * 0.5, ly - 190 * k); x.fill();
  const bx = W * 0.71, by = H * 0.69; x.fillStyle = "#1a1531"; x.beginPath(); x.moveTo(bx - 70 * k, by); x.lineTo(bx + 74 * k, by); x.lineTo(bx + 48 * k, by + 28 * k); x.lineTo(bx - 50 * k, by + 28 * k); x.fill(); x.fillRect(bx - 3 * k, by - 130 * k, 6 * k, 130 * k); x.fillStyle = "#fbe7cf"; x.beginPath(); x.moveTo(bx + 6 * k, by - 128 * k); x.quadraticCurveTo(bx + 66 * k, by - 60 * k, bx + 62 * k, by - 12 * k); x.lineTo(bx + 6 * k, by - 12 * k); x.fill(); x.beginPath(); x.moveTo(bx - 6 * k, by - 110 * k); x.lineTo(bx - 46 * k, by - 12 * k); x.lineTo(bx - 6 * k, by - 12 * k); x.fill();
  return c;
}
let kept;
export const example = () => (kept ??= scene());
