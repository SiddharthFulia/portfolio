// Pictures made into something else: big pixels, dots, pencil, paint, triangles, letters, stitches.
import { Dices } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { canvas } from "../../parts/pictures";
import { drawn, fontOf, pixels, ready } from "./lib";
import { Dot } from "./parts";
import { studio } from "./Studio";

const pct = (id, label, min, value, rest) => ({ id, label, type: "slider", min, max: 100, default: value, ...rest });
const seedField = { id: "seed", label: "Version", type: "slider", min: 1, max: 9999, default: 7, hidden: true };
const Again = ({ v, set }) => <Button variant="tonal" className="im-again" onClick={() => set({ ...v, seed: 1 + Math.floor(Math.random() * 9998) })} icon={<Dices size={17} aria-hidden />}>Another version</Button>;

export const pixelateImage = studio({
  sample: "runner", tag: "pixels",
  presets: [["Big pixels", { across: 64, colors: "all" }], ["Handheld", { across: 120, colors: "handheld", mix: "grid" }], ["Arcade", { across: 128, colors: "arcade", mix: "none" }], ["Dusk", { across: 110, colors: "dusk", mix: "grid" }], ["Sea", { across: 110, colors: "sea", mix: "grid" }], ["Old screen", { across: 200, colors: "ink", mix: "spread" }]],
  fields: [
    { id: "across", label: "Pixels across", type: "slider", min: 8, max: 256, default: 64 },
    { id: "colors", label: "Colours", type: "choice", options: [["all", "All of them"], ["own", "A few from the picture"], ["handheld", "Handheld, 4 greens"], ["arcade", "Arcade, 16"], ["dusk", "Dusk, 6"], ["sea", "Sea, 6"], ["coffee", "Coffee, 5"], ["ink", "Black and white"]] },
    { id: "count", label: "How many", type: "slider", min: 2, max: 48, default: 12, when: (v) => v.colors === "own" },
    { id: "mix", label: "Mix them with dots", type: "choice", options: [["none", "No"], ["grid", "In a pattern"], ["spread", "Freely"]], when: (v) => v.colors !== "all" },
    { id: "exact", label: "One pixel for each square", type: "switch", hint: "Saves the small picture itself, for games and sprites." },
  ],
  said: (v, { out }) => (v.exact && out?.facts ? `Saved as ${out.facts.width} × ${out.facts.height} px.` : ""),
  // on the stage the squares are always large; the small one is made for the file
  draw: (pic, v, { px, full }) => px(pic, [["pixelate", { ...v, exact: v.exact && full }]]),
});

export const halftoneImage = studio({
  sample: "samurai", tag: "halftone",
  presets: [["Newspaper", { colors: "one", shape: "dot", size: 0.7, angle: 45, ink: "#16130f", paper: "#efe8da" }], ["Pop art", { colors: "four", shape: "dot", size: 1.3, angle: 15 }], ["Engraving", { colors: "one", shape: "line", size: 0.6, angle: 25, ink: "#1a2340", paper: "#f7f3e8" }], ["Hot dots", { colors: "one", shape: "dot", size: 1.6, angle: 30, ink: "#ff2e63", paper: "#1c0f2e" }], ["Blocks", { colors: "one", shape: "square", size: 1.2, angle: 0, ink: "#0d3b66", paper: "#faf0ca" }]],
  fields: [
    { id: "colors", label: "Inks", type: "choice", options: [["one", "One"], ["four", "Four, as in print"]] }, { id: "shape", label: "Made of", type: "choice", options: [["dot", "Dots"], ["square", "Squares"], ["line", "Lines"]] },
    { id: "size", label: "Size", type: "slider", min: 0.3, max: 4, step: 0.1, default: 0.7 }, { id: "angle", label: "Angle", type: "slider", min: 0, max: 90, default: 45, unit: "°" }, pct("contrast", "Contrast", -50, 20),
    { id: "ink", label: "Ink", type: "color", default: "#16130f", when: (v) => v.colors === "one" }, { id: "paper", label: "Paper", type: "color", default: "#efe8da", when: (v) => v.colors === "one" },
  ],
  draw: (pic, v, { px }) => px(pic, [["halftone", v]]),
});

/** Triangles on a canvas, and the same as SVG. Each one gets a thin line of its own colour, or the joints would shine through. */
export async function triangles(pic, v, at) {
  // worked out at one size, so that the saved file has the same triangles as the stage
  const s = Math.min(1, 1400 / Math.max(pic.width, pic.height)), from = s < 1 ? drawn(pic, pic.width * s, pic.height * s) : pic;
  const { shapes, width } = await pixels(from, [["polygons", { count: v.count, edges: v.edges, seed: v.seed }]], at), c = canvas(pic.width, pic.height), x = c.getContext("2d"), k = pic.width / width, line = Math.max(0.6, pic.width / 1600);
  x.lineJoin = "round"; x.lineWidth = v.lines ? line * 1.6 : line;
  for (const { p, c: color, a } of shapes) { if (a < 0.05) continue; x.fillStyle = color; x.strokeStyle = v.lines ? v.lineColor : color; x.beginPath(); x.moveTo(p[0] * k, p[1] * k); x.lineTo(p[2] * k, p[3] * k); x.lineTo(p[4] * k, p[5] * k); x.closePath(); x.fill(); x.stroke(); }
  // some browsers leave the outermost pixels half see-through: the drawing is laid under itself until they are full
  if (shapes.every((s) => s.a > 0.95)) { x.globalCompositeOperation = "destination-over"; for (let i = 0; i < 4; i++) x.drawImage(c, 0, 0); }
  return Object.assign(c, { shapes, k, line: x.lineWidth });
}
const svgOf = (c, v) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${c.width} ${c.height}" stroke-width="${c.line.toFixed(2)}" stroke-linejoin="round"${v.lines ? ` stroke="${v.lineColor}"` : ""}>\n${c.shapes.filter((s) => s.a >= 0.05).map(({ p, c: color }) => `<path d="M${p.map((n) => Math.round(n * c.k * 10) / 10).reduce((s, n, i) => s + (i && i % 2 === 0 ? "L" : i ? " " : "") + n, "")}Z" fill="${color}"${v.lines ? "" : ` stroke="${color}"`}/>`).join("\n")}\n</svg>\n`;
export const lowPoly = studio({
  sample: "dragon", tag: "low-poly", saveAs: [["png", "PNG"], ["jpeg", "JPG"], ["svg", "SVG"]], files: { svg: (c, v) => new Blob([svgOf(c, v)], { type: "image/svg+xml" }) }, Controls: Again,
  fields: [{ id: "count", label: "Corners", type: "slider", min: 60, max: 4000, step: 20, default: 1100 }, pct("edges", "Follow the outlines", 0, 75, { unit: "%" }), { id: "lines", label: "Draw the lines", type: "switch" }, { id: "lineColor", label: "Colour of the lines", type: "color", default: "#0d0d12", when: (v) => v.lines }, seedField],
  said: (v, { out }) => (out?.shapes ? `${out.shapes.length.toLocaleString("en-US")} triangles` : ""),
  draw: triangles,
});

export const pencilSketch = studio({
  sample: "samurai", tag: "sketch", split: true, most: 3200,
  presets: [["Pencil", { look: "gray", line: 40, dark: 45, hatch: 0 }], ["Fine", { look: "gray", line: 14, dark: 55, hatch: 0 }], ["Charcoal", { look: "gray", line: 75, dark: 80, hatch: 0 }], ["Hatched", { look: "gray", line: 35, dark: 45, hatch: 65 }], ["Coloured pencils", { look: "color", line: 45, dark: 45, hatch: 25 }], ["Old paper", { look: "sepia", line: 40, dark: 50, hatch: 30 }]],
  fields: [{ id: "look", label: "Drawn with", type: "choice", options: [["gray", "Pencil"], ["color", "Colours"], ["sepia", "Red chalk"]] }, pct("line", "Width of the lines", 1, 40), pct("dark", "Darkness", 0, 45), pct("hatch", "Hatching", 0, 0)],
  draw: (pic, v, { px }) => px(pic, [["sketch", v]]),
});
export const coloringPage = studio({
  sample: "robot", tag: "colouring-page", most: 3000,
  fields: [pct("detail", "Detail", 0, 50), pct("thick", "Width of the lines", 0, 45), { id: "ink", label: "Lines", type: "color", default: "#16161a" }],
  about: "Clear pictures with a calm background work best. Print it on A4 or Letter.",
  draw: (pic, v, { px }) => px(pic, [["outlines", v]]),
});
export const paintingEffect = studio({
  sample: "mountain", tag: "painted", split: true, most: 2200,
  presets: [["Oil", { brush: 45, rounds: 1, color: 25 }], ["Thick paint", { brush: 85, rounds: 2, color: 40 }], ["Gouache", { brush: 30, rounds: 2, color: 5 }], ["Fresco", { brush: 55, rounds: 1, color: -35 }]],
  fields: [pct("brush", "Brush", 5, 45), { id: "rounds", label: "Coats", type: "slider", min: 1, max: 3, default: 1 }, pct("color", "Colour", -100, 25)],
  draw: (pic, v, { px }) => px(pic, [["paint", v]]),
});
export const glitchImage = studio({
  sample: "tokyo", tag: "glitch", Controls: Again,
  fields: [pct("shift", "Colours apart", 0, 35), pct("slices", "Torn lines", 0, 40), pct("lines", "Screen lines", 0, 25), seedField],
  draw: (pic, v, { px }) => px(pic, [["glitch", v]]),
});
export const kaleidoscope = studio({
  sample: "dragon", tag: "kaleidoscope", hold: false,
  Controls: ({ small, v, set }) => small && <div className="im-mini"><p className="tl-label">Where the mirrors meet</p><div className="im-box" style={{ "--shape": small.width / small.height }}><Mini pic={small} /><Dot label="Where the mirrors meet" x={v.x / 100} y={v.y / 100} onMove={(x, y) => set({ ...v, x: x * 100, y: y * 100 })} /></div></div>,
  fields: [{ id: "parts", label: "Mirrors", type: "slider", min: 3, max: 24, default: 8 }, { id: "angle", label: "Turned", type: "slider", min: 0, max: 360, default: 30, unit: "°" }, { id: "zoom", label: "Closer", type: "slider", min: 40, max: 400, default: 110, unit: "%" }, { id: "square", label: "Square", type: "switch", default: true }, { id: "x", label: "Across", type: "slider", min: 0, max: 100, step: 0.1, default: 58, hidden: true }, { id: "y", label: "Down", type: "slider", min: 0, max: 100, step: 0.1, default: 45, hidden: true }],
  draw: (pic, v, { px }) => px(pic, [["kaleidoscope", { ...v, x: v.x / 100, y: v.y / 100 }]]),
});
const Mini = ({ pic }) => <canvas width={pic.width} height={pic.height} ref={(c) => c?.getContext("2d").drawImage(pic, 0, 0)} aria-hidden />;

// ── Letters ──
const FONT = 14;
export const asciiArt = studio({
  sample: "robot", tag: "ascii", hold: false, saveAs: [["png", "PNG"], ["txt", "Text"], ["html", "HTML"]], many: false,
  files: { txt: (c) => new Blob([`${c.rows.join("\n")}\n`], { type: "text/plain" }), html: (c, v) => new Blob([htmlOf(c, v)], { type: "text/html" }) },
  Controls: ({ live }) => live.value?.rows && <div className="tl-actions"><CopyButton variant="primary" label="Copy the text" text={live.value.rows.join("\n")} /></div>,
  fields: [
    { id: "across", label: "Letters in a row", type: "slider", min: 20, max: 240, default: 110 },
    { id: "ramp", label: "Made of", type: "choice", options: [["classic", "@%#*+=-:. "], ["fine", "70 characters"], ["blocks", "Blocks ░▒▓█"], ["dots", "Dots ⣿"], ["binary", "0 and 1"], ["own", "Your own"]] }, { id: "own", label: "From empty to full", type: "text", default: " .oO@", when: (v) => v.ramp === "own" },
    { id: "dark", label: "Light letters on black", type: "switch", default: true }, { id: "color", label: "In the colours of the picture", type: "switch", default: true, hint: "For PNG and HTML. Plain text has no colours." }, pct("contrast", "Contrast", -50, 15),
  ],
  async draw(pic, v, at) {
    const r = await pixels(pic, [["letters", { across: v.across, ramp: v.ramp !== "own" ? v.ramp : v.own.length > 1 ? v.own : " .", dark: v.dark, contrast: v.contrast }]], at);
    const font = `${v.dark ? 500 : 600} ${FONT}px ${fontOf("mono")}`; await ready(font);
    const w = 8.4, h = 16.8, k = Math.min(at.full ? 2 : 1, 8000 / (r.width * w), 8000 / (r.height * h)), c = canvas(r.width * w * k, r.height * h * k), x = c.getContext("2d");
    x.fillStyle = v.dark ? "#0b0b10" : "#ffffff"; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.font = font; x.textBaseline = "middle"; x.textAlign = "center"; x.fillStyle = v.dark ? "#e9e9f1" : "#16161a";
    r.rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === " ") return; if (v.color) x.fillStyle = shade(r.colors[j * r.width + i], v.dark); x.fillText(ch, (i + 0.5) * w, (j + 0.5) * h); }));
    return Object.assign(c, { rows: r.rows, inks: r.colors, across: r.width });
  },
});
/** Colours that can be read on the ground they stand on. */
const shade = (hex, dark) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], top = Math.max(...c, 1); return `rgb(${c.map((q) => Math.round(dark ? (q * Math.max(1, 150 / top)) : q * Math.min(1, 150 / top)))})`; };
const plain = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function htmlOf(c, v) {
  const lines = c.rows.map((row, j) => { if (!v.color) return plain(row); let out = "", last = null; [...row].forEach((ch, i) => { const ink = ch === " " ? last : shade(c.inks[j * c.across + i], v.dark); if (ink !== last) { out += `${last ? "</span>" : ""}<span style="color:${ink}">`; last = ink; } out += plain(ch); }); return out + (last ? "</span>" : ""); });
  return `<!doctype html>\n<meta charset="utf-8">\n<title>ASCII art</title>\n<pre style="margin:0;padding:1rem;display:inline-block;font:12px/1.2 monospace;background:${v.dark ? "#0b0b10" : "#fff"};color:${v.dark ? "#e9e9f1" : "#16161a"}">${lines.join("\n")}</pre>\n`;
}

// ── Stitches ──
const SIGNS = "●■▲◆★✚✖♥◐◧▼◈☾✦⬟♣○□△◇☆+×♡◑◨▽◊☀✧⬠♠";
const Threads = ({ live }) => { const p = live.value?.pattern; return p ? <ul className="im-threads">{p.colors.map((c, i) => <li key={c.hex}><i style={{ background: c.hex, color: inkOf(c.hex) }}>{SIGNS[i]}</i><span>{c.hex}</span><b>{c.many.toLocaleString("en-US")}</b></li>)}</ul> : null; };
const inkOf = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255) > 140 ? "#111" : "#fff"; };
export const stitchPattern = studio({
  sample: "watercolor", tag: "pattern", hold: false, many: false, saveAs: [["png", "PNG"], ["jpeg", "JPG"]], Controls: Threads,
  fields: [{ id: "across", label: "Stitches across", type: "slider", min: 10, max: 200, default: 60 }, { id: "count", label: "Colours", type: "slider", min: 2, max: 32, default: 14 }, { id: "view", label: "Show", type: "choice", options: [["chart", "Chart with signs"], ["color", "Colours only"], ["cloth", "As stitched"]], wide: true }, { id: "cloth", label: "Stitches in 10 cm", type: "slider", min: 20, max: 80, default: 55, hint: "55 is 14 count cloth." }],
  said: (v, { out }) => (out?.pattern ? `${out.pattern.width} × ${out.pattern.height} stitches, ${((out.pattern.width * 10) / v.cloth).toFixed(1)} × ${((out.pattern.height * 10) / v.cloth).toFixed(1)} cm` : ""),
  about: "Also for beads, tiles and knitting charts. The counts say how much of each colour you need.",
  async draw(pic, v, at) {
    const p = await pixels(pic, [["stitches", { across: v.across, count: v.count }]], at), size = at.full ? 24 : Math.max(8, Math.min(24, Math.floor(1500 / p.width))), edge = v.view === "cloth" ? 0 : size * 1.6, c = canvas(p.width * size + edge * 1.4, p.height * size + edge * 1.4), x = c.getContext("2d");
    x.fillStyle = v.view === "cloth" ? "#f3eee4" : "#ffffff"; x.fillRect(0, 0, c.width, c.height); x.translate(edge, edge); x.textAlign = "center"; x.textBaseline = "middle"; x.lineCap = "round"; x.font = `${size * 0.62}px "Segoe UI Symbol", "Apple Symbols", sans-serif`;
    for (let j = 0, i = 0; j < p.height; j++) for (let k = 0; k < p.width; k++, i++) {
      const at0 = p.cells[i]; if (at0 < 0 || at0 === 255) continue; const { hex } = p.colors[at0], a = k * size, b = j * size;
      if (v.view === "cloth") { const m = size * 0.2; x.strokeStyle = hex; x.lineWidth = size * 0.36; x.beginPath(); x.moveTo(a + m, b + m); x.lineTo(a + size - m, b + size - m); x.stroke(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = size * 0.08; x.beginPath(); x.moveTo(a + size - m, b + m); x.lineTo(a + m, b + size - m); x.stroke(); x.shadowColor = "transparent"; } else { x.fillStyle = hex; x.fillRect(a, b, size, size); if (v.view === "chart") { x.fillStyle = inkOf(hex); x.fillText(SIGNS[at0], a + size / 2, b + size * 0.53); } }
    }
    if (v.view !== "cloth") {
      for (const [step, w, ink] of [[1, 0.6, "rgba(0,0,0,.28)"], [10, 2, "rgba(0,0,0,.85)"]]) { x.strokeStyle = ink; x.lineWidth = w; x.beginPath(); for (let k = 0; k <= p.width; k += step) { x.moveTo(k * size, 0); x.lineTo(k * size, p.height * size); } for (let j = 0; j <= p.height; j += step) { x.moveTo(0, j * size); x.lineTo(p.width * size, j * size); } x.stroke(); }
      x.fillStyle = "#333"; x.font = `600 ${size * 0.62}px ${fontOf("sans")}`; for (let k = 10; k <= p.width; k += 10) x.fillText(k, k * size, -size * 0.75); for (let j = 10; j <= p.height; j += 10) x.fillText(j, -size * 0.8, j * size);
    }
    return Object.assign(c, { pattern: p });
  },
});
