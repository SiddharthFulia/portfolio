// A thumbnail that can be read when it is small, and a ring around a profile picture.
import { useEffect, useRef } from "react";

import { problem } from "../../problem";
import { letters } from "../text/units";
import { SHAPES, maker } from "./board";
import { box, cover, example, family, fitText, hex, isDark } from "./paint";

/** The picture again, as small as people will see it. */
function Small({ of, width, round, label }) {
  const at = useRef(null);
  useEffect(() => {
    const c = at.current, k = Math.min(3, window.devicePixelRatio || 1) * 1;
    if (!of) return;
    c.width = Math.round(width * k); c.height = Math.round((width * k * of.height) / of.width);
    const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(of, 0, 0, c.width, c.height);
  }, [of, width]);
  return <canvas ref={at} style={{ width }} data-round={round || undefined} role="img" aria-label={label} />;
}

const WORDS = { solid: ["#ffffff", "#ffd23f"], dark: ["#15131c", "#c2322b"] };
export const thumbnailMaker = maker({
  name: "thumbnail",
  sizes: ["thumb"], picture: true, dim: 0,
  pictureWords: { title: "Your picture", note: "A frame of the video or a photo." },
  fields: [
    { id: "title", label: "The words", type: "area", rows: 2, default: "I rowed\nto the *lighthouse*", hint: "Three to five words can still be read on a phone. *Stars* colour one." },
    { id: "side", label: "Where they stand", type: "choice", options: [["left", "Left"], ["right", "Right"], ["bottom", "Below"], ["middle", "Middle"]], wide: true },
    { id: "way", label: "Made to be read by", type: "choice", options: [["edge", "An edge"], ["block", "A block"], ["shade", "A shade"]], default: "edge", wide: true },
    { id: "font", label: "Letters", type: "choice", options: [["heavy", "Loud"], ["sans", "Clear"], ["serif", "Book"]], wide: true },
    { id: "capitals", label: "All in capitals", type: "switch", default: true },
  ],
  more: [
    { id: "ink", label: "Colour of the letters", type: "color", default: WORDS.solid[0] }, { id: "accent", label: "Colour of the word in stars", type: "color", default: WORDS.solid[1] },
    { id: "tag", label: "A small label in the corner", type: "text", default: "Part 3" },
    { id: "clock", label: "Show where the length of the video will cover it", type: "switch", default: true },
  ],
  titleOf: (s) => s.values?.title,
  alt: (v) => v.title.replace(/\*/g, ""),
  Over: ({ v }) => v.clock && <span className="tx-clock-mark" aria-hidden data-preview>12:34</span>,
  Under: ({ made }) => <figure className="tx-smalls"><div><Small of={made} width={246} label="As wide as in a list" /><Small of={made} width={120} label="As small as next to a video" /></div><figcaption className="tl-hint">Can you still read it? This small it stands in a list.</figcaption></figure>,
  draw: (x, W, H, v, { pic, place }) => {
    const src = pic ?? example(), ink = hex(v.ink, "#ffffff"), mark = hex(v.accent, "#ffd23f"), dark = isDark(ink), low = v.side === "bottom", M = W * 0.045;
    cover(x, src, 0, 0, W, H, pic ? place : { x: v.side === "left" ? 1 : v.side === "right" ? 0 : 0.5, y: 0.62, zoom: 1.15 });
    if (v.dim) { x.fillStyle = dark ? `rgba(255,255,255,${v.dim / 100})` : `rgba(8,7,14,${v.dim / 100})`; x.fillRect(0, 0, W, H); }
    if (v.way === "shade") {
      const g = low ? x.createLinearGradient(0, H * 0.3, 0, H) : v.side === "middle" ? x.createLinearGradient(0, 0, 0, H) : x.createLinearGradient(v.side === "left" ? 0 : W, 0, v.side === "left" ? W * 0.75 : W * 0.25, 0), c = dark ? "255,255,255" : "8,7,14";
      if (v.side === "middle") { g.addColorStop(0, `rgba(${c},.35)`); g.addColorStop(0.5, `rgba(${c},.7)`); g.addColorStop(1, `rgba(${c},.35)`); } else { g.addColorStop(low ? 1 : 0, `rgba(${c},.88)`); g.addColorStop(low ? 0 : 1, `rgba(${c},0)`); }
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    const text = v.capitals ? v.title.toLocaleUpperCase() : v.title;
    if (text.replace(/\*/g, "").trim()) {
      const wide = low || v.side === "middle", o = { x: v.side === "right" ? W * 0.46 : wide ? M * 1.4 : M, w: wide ? W - M * 2.8 : W * 0.54 - M, y: low ? H * 0.42 : M * 1.6, h: low ? H * 0.58 - M * (v.clock ? 2 : 1) : H - M * 3.2, font: v.font, weight: v.font === "sans" ? 800 : v.font === "serif" ? 700 : undefined, most: H * (low ? 0.27 : 0.32), least: 30, line: v.way === "block" ? 1.26 : 1.08, align: wide ? "center" : "left", valign: low ? "bottom" : "middle", color: ink, mark, tight: v.font === "sans" ? -0.03 : 0 };
      const size = fitText(x, text, { ...o, dry: true });
      if (size.cut || size.size < H * 0.1) problem("That is too long to be read on a small thumbnail. Three to five words are enough.");
      if (v.way === "edge") { x.save(); x.lineJoin = "round"; x.shadowColor = dark ? "rgba(255,255,255,.4)" : "rgba(0,0,0,.45)"; x.shadowBlur = size.size * 0.18; x.shadowOffsetY = size.size * 0.04; fitText(x, text, { ...o, each: (p, X, Y, w, s) => { x.strokeStyle = dark ? "#ffffff" : "#0b0a10"; x.lineWidth = s * 0.17; x.strokeText(p.t, X, Y); } }); x.restore(); fitText(x, text, o); }
      else if (v.way === "block") fitText(x, text, { ...o, each: (p, X, Y, w, s) => { const pad = s * 0.13; box(x, X - pad, Y - s * 0.93, w + pad * 2, s * 1.2, s * 0.1, p.on ? mark : dark ? "#ffffff" : "#0f0d16"); }, mark: isDark(mark) ? "#ffffff" : "#15131c" });
      else fitText(x, text, o);
    }
    if (v.tag.trim()) { x.font = `700 ${H * 0.05}px ${family("sans")}`; const w = Math.min(W * 0.4, x.measureText(v.tag).width), X = v.side === "right" ? M : W - M - w - H * 0.05, y = M; box(x, X, y, w + H * 0.05, H * 0.085, H * 0.018, mark); fitText(x, v.tag, { x: X + H * 0.025, y, w, h: H * 0.085, font: "sans", weight: 700, most: H * 0.05, valign: "middle", color: isDark(mark) ? "#ffffff" : "#15131c", whole: false }); }
  },
});

let face;
const portrait = () => (face ??= fetch("/samples/pearl.webp").then((r) => r.blob()).then(createImageBitmap).catch(() => example()));

SHAPES.round ??= ["Round", 1000, 1000];
export const profileRing = maker({
  name: "profile-picture",
  sizes: ["round"], picture: true, dim: false,
  pictureWords: { title: "Your picture", note: "A photo with some room around the face." },
  fields: [
    { id: "way", label: "The ring", type: "choice", options: [["one", "One colour"], ["two", "Two colours"], ["parts", "Pieces"]], default: "two", wide: true },
    { id: "a", label: "Colour", type: "color", default: "#f59e0b" }, { id: "b", label: "Second colour", type: "color", default: "#e11d74", when: (v) => v.way !== "one" },
    { id: "thick", label: "Thickness", type: "slider", min: 1, max: 14, default: 6, show: (n) => `${n}%` },
    { id: "gap", label: "Gap to the picture", type: "slider", min: 0, max: 6, default: 2, show: (n) => `${n}%` },
    { id: "words", label: "Words on the ring", type: "text", default: "NEW BOOK OUT", hint: "Up to about 24 letters. Leave it empty for a plain ring." },
    { id: "out", label: "Around it", type: "choice", options: [["white", "White"], ["none", "See-through"], ["fill", "First colour"]], hint: "Networks cut the picture into a circle, so only the corners change.", wide: true },
  ],
  titleOf: () => "Profile picture",
  alt: (v) => `Your picture in a ring${v.words ? `, ${v.words}` : ""}`,
  Under: ({ made }) => <figure className="tx-smalls" data-ring><div data-on="light"><Small of={made} width={96} round label="Large" /><Small of={made} width={48} round label="Medium" /><Small of={made} width={32} round label="Small" /></div><div data-on="dark"><Small of={made} width={96} round label="Large on dark" /><Small of={made} width={48} round label="Medium on dark" /><Small of={made} width={32} round label="Small on dark" /></div><figcaption className="tl-hint">In a profile, next to a post, and next to a comment.</figcaption></figure>,
  draw: async (x, W, H, v, { pic, place }) => {
    const src = pic ?? (await portrait()), a = hex(v.a, "#f59e0b"), b = hex(v.b, "#e11d74"), R = W / 2, words = v.words.trim(), thick = (W * v.thick) / 100, gap = (W * v.gap) / 100;
    if (letters(words).length > 40) problem("That is too long for a ring. Use up to about 24 letters.");
    if (v.out !== "none") { x.fillStyle = v.out === "white" ? "#ffffff" : a; x.fillRect(0, 0, W, H); }
    const paint = v.way === "one" ? a : (() => { const g = x.createConicGradient(Math.PI * 0.75, R, R); if (v.way === "parts") for (let i = 0; i < 24; i++) { g.addColorStop(i / 24, i % 2 ? a : b); g.addColorStop((i + 1) / 24, i % 2 ? a : b); } else { g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); } return g; })();
    x.fillStyle = paint; x.beginPath(); x.arc(R, R, R, 0, 7); x.fill();
    const r = R - thick, inner = r - gap;
    if (gap) { if (v.out === "none") { x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; } else x.fillStyle = "#ffffff"; x.beginPath(); x.arc(R, R, r, 0, 7); x.fill(); x.globalCompositeOperation = "source-over"; }
    x.save(); x.beginPath(); x.arc(R, R, inner, 0, 7); x.clip(); cover(x, src, R - inner, R - inner, inner * 2, inner * 2, pic ? place : { x: 0.5, y: 0.2, zoom: 1.05 });
    if (!words) { x.restore(); return; }
    // the words stand on a band at the bottom that fades at its ends
    const band = Math.max(thick, W * 0.13), mid = R - band / 2, size = band * 0.62, list = letters(words);
    x.restore(); x.font = `800 ${size}px ${family("sans")}`;
    const space = size * 0.06, long = list.map((c) => x.measureText(c).width + space), sum = long.reduce((p, q) => p + q, 0), most = mid * Math.PI * 1.15, k = Math.min(1, most / sum), arc = (sum * k) / mid / 2 + 0.35;
    const g = x.createConicGradient(Math.PI / 2 - arc, R, R), c = v.way === "one" ? a : b, end = (2 * arc) / (2 * Math.PI);
    g.addColorStop(0, `${c}00`); g.addColorStop(end * 0.16, c); g.addColorStop(end * 0.84, c); g.addColorStop(end, `${c}00`); g.addColorStop(1, `${c}00`);
    x.strokeStyle = g; x.lineWidth = band; x.beginPath(); x.arc(R, R, mid, Math.PI / 2 - arc, Math.PI / 2 + arc); x.stroke();
    x.fillStyle = isDark(c) ? "#ffffff" : "#15131c"; x.font = `800 ${size * k}px ${family("sans")}`; x.textAlign = "center"; x.textBaseline = "middle";
    let at = (sum * k) / 2 / mid;
    list.forEach((ch, i) => { const half = (long[i] * k) / mid / 2; at -= half; x.save(); x.translate(R + Math.sin(at) * -mid, R + Math.cos(at) * mid); x.rotate(at); x.fillText(ch, 0, size * 0.04); x.restore(); at -= half; });
  },
});
