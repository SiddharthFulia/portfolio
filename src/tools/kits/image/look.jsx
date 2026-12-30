// Light, colour and mood of a photo.
import { useEffect, useRef } from "react";
import { Button } from "../../../components/ui";
import { pixels } from "./lib";
import { Dot } from "./parts";
import { studio } from "./Studio";

const pct = (id, label, min = -100, def = 0, more) => ({ id, label, type: "slider", min, max: 100, default: def, ...more });

// ── Adjust ──
export const adjustPhoto = studio({
  sample: "mountain", tag: "adjusted", split: true,
  presets: [["Brighter", { brightness: 22, contrast: 8, shadows: 25, highlights: -10, saturation: 6, warmth: 0, sharp: 15 }], ["Warm evening", { brightness: 4, contrast: 12, shadows: 10, highlights: -15, saturation: 12, warmth: 34, sharp: 10 }], ["Cold morning", { brightness: 8, contrast: 6, shadows: 12, highlights: -8, saturation: -14, warmth: -36, sharp: 10 }], ["Strong", { brightness: 0, contrast: 38, shadows: 10, highlights: -12, saturation: 26, warmth: 4, sharp: 30 }]],
  fields: [
    pct("brightness", "Brightness", -100, 8), pct("contrast", "Contrast", -100, 12), pct("highlights", "Bright parts", -100, -10), pct("shadows", "Dark parts", -100, 18),
    pct("saturation", "Colour", -100, 10), pct("warmth", "Warmth"), pct("tint", "Green to pink"), pct("sharp", "Sharpness", 0, 15),
  ],
  draw: (pic, { sharp, to: _to, ...v }, { px }) => px(pic, [["adjust", v], ["sharpen", { amount: sharp }]]),
});

export const sharpenImage = studio({
  sample: "robot", tag: "sharp", split: true,
  about: "It makes edges clearer. It can't bring back what the camera did not see: a photo that is out of focus stays so.",
  fields: [pct("amount", "Amount", 0, 55), { id: "radius", label: "Width of the edges", type: "slider", min: 1, max: 10, default: 3 }, { id: "calm", label: "Leave noise alone", type: "slider", min: 0, max: 20, default: 3, hint: "Higher keeps skies and skin smooth." }],
  draw: (pic, v, { px }) => px(pic, [["sharpen", { amount: v.amount * 1.6, radius: v.radius * 0.045, calm: v.calm }]]),
});

// ── Filters ──
const A = (p) => ["adjust", p], T = (shadow, light, amount) => ["tone", { shadow, light, amount }];
export const LOOKS = [
  ["golden", "Golden", [A({ warmth: 34, contrast: 12, saturation: 10, shadows: 10 }), T("#5a3a20", "#ffd890", 34)]],
  ["film", "Old film", [A({ fade: 55, contrast: 14, saturation: -18, warmth: 14 }), T("#304858", "#f0d8a8", 26), ["grain", { amount: 26, size: 1.2 }], ["vignette", { amount: 26, size: 62 }]]],
  ["teal", "Teal and orange", [A({ contrast: 18, saturation: 8 }), T("#0c4a5c", "#ffb070", 48)]],
  ["polar", "Polar", [A({ warmth: -38, brightness: 12, contrast: 10, saturation: -20 }), T("#1c3c60", "#e8f4ff", 30)]],
  ["faded", "Faded", [A({ fade: 85, contrast: -14, saturation: -30, brightness: 6 })]],
  ["night", "Night", [A({ brightness: -38, warmth: -30, saturation: -22, contrast: 20 }), T("#0c1c50", "#90b0e0", 45), ["vignette", { amount: 40, size: 45 }]]],
  ["berry", "Berry", [A({ contrast: 10, saturation: 6 }), T("#4a1060", "#ffb0b8", 46)]],
  ["meadow", "Meadow", [A({ tint: -32, warmth: 12, saturation: 14, shadows: 16, fade: 22 }), T("#184030", "#f4f0b0", 28)]],
  ["punch", "Punch", [A({ contrast: 42, saturation: 42, shadows: 14 }), ["sharpen", { amount: 30 }]]],
  ["ink", "Ink", [["gray", { r: 40, g: 45, b: 15 }], A({ contrast: 55 })]],
  ["silver", "Silver", [["gray", {}], A({ fade: 40, contrast: 10, brightness: 8 }), ["grain", { amount: 22 }]]],
  ["album", "Album", [["gray", { amount: 80 }], T("#50301c", "#f6e2b8", 70), A({ fade: 45, contrast: 6 }), ["vignette", { amount: 34, size: 50 }], ["grain", { amount: 18, size: 1.4 }]]],
  ["cross", "Slide film", [A({ contrast: 34, saturation: 24 }), T("#103870", "#f4f090", 34)]],
  ["blush", "Blush", [A({ brightness: 14, contrast: -8, warmth: 10, tint: 22, fade: 30 }), T("#604058", "#ffe4e0", 30)]],
];
const stepsOf = (id) => LOOKS.find((l) => l[0] === id)?.[2] ?? LOOKS[0][2];

function Look({ small, steps, name, on, pick }) {
  const ref = useRef(null);
  useEffect(() => {
    let here = true;
    const c = document.createElement("canvas"); c.width = 160; c.height = 120;
    const k = Math.max(160 / small.width, 120 / small.height), w = 160 / k, h = 120 / k;
    c.getContext("2d", { willReadFrequently: true }).drawImage(small, (small.width - w) / 2, (small.height - h) / 2, w, h, 0, 0, 160, 120);
    pixels(c, steps).then((r) => { if (here && ref.current) { ref.current.width = 160; ref.current.height = 120; ref.current.getContext("2d").drawImage(r, 0, 0); } }, () => {});
    return () => { here = false; };
  }, [small, steps]);
  return <Button variant="bare" aria-pressed={on} onClick={pick}><canvas ref={ref} aria-hidden width="160" height="120" />{name}</Button>;
}
function Looks({ v, set, small }) {
  return <div className="im-looks" role="group" aria-label="Filters">{LOOKS.map(([id, name, steps]) => (small ? <Look key={id} small={small} steps={steps} name={name} on={v.look === id} pick={() => set({ ...v, look: id })} /> : <Button variant="bare" key={id} disabled><canvas width="160" height="120" />{name}</Button>))}</div>;
}
/** Puts the untouched picture back over the changed one, partly. */
export function weaken(changed, pic, amount) {
  if (amount >= 100) return changed;
  const x = changed.getContext("2d"); x.globalAlpha = 1 - amount / 100; x.drawImage(pic, 0, 0, changed.width, changed.height); x.globalAlpha = 1;
  return changed;
}
export const photoFilters = studio({
  sample: "tokyo", tag: "filter", split: true, Controls: Looks,
  fields: [{ id: "look", label: "Filter", type: "choice", options: LOOKS.map(([id, name]) => [id, name]), hidden: true }, pct("amount", "Strength", 0, 100, { unit: "%" })],
  draw: async (pic, v, { px }) => weaken(await px(pic, stepsOf(v.look)), pic, v.amount),
});

// ── One colour or two ──
export const blackAndWhite = studio({
  sample: "samurai", tag: "bw", split: true,
  presets: [["Neutral", { r: 30, g: 59, b: 11, contrast: 8, tone: "none", grain: 0 }], ["Dark sky", { r: 85, g: 20, b: 0, contrast: 22, tone: "none", grain: 0 }], ["Soft skin", { r: 60, g: 40, b: 0, contrast: 0, tone: "none", grain: 0 }], ["Leaves", { r: 10, g: 90, b: 0, contrast: 14, tone: "none", grain: 0 }], ["Sepia", { r: 30, g: 59, b: 11, contrast: 4, tone: "sepia", grain: 12 }], ["Newspaper", { r: 30, g: 59, b: 11, contrast: 45, tone: "none", grain: 45 }]],
  fields: [
    { id: "tone", label: "Paper", type: "choice", options: [["none", "Neutral"], ["sepia", "Sepia"], ["cold", "Cold"]] },
    pct("contrast", "Contrast", -60, 8), pct("r", "Red becomes light", 0, 30), pct("g", "Green becomes light", 0, 59), pct("b", "Blue becomes light", 0, 11), pct("grain", "Film grain", 0, 0),
  ],
  draw: (pic, { r, g, b, contrast, tone, grain }, { px }) => px(pic, [["gray", { r, g, b }], ["adjust", { contrast }], ...(tone === "none" ? [] : [["duotone", tone === "sepia" ? { dark: "#1e120a", middle: "#94714c", light: "#fbf0dc" } : { dark: "#0a0f1a", middle: "#6d7d92", light: "#f2f6fb" }]]), ...(grain ? [["grain", { amount: grain }]] : [])]),
});

const DUO = [["Night club", "#1b1464", "#ff6f91"], ["Mango", "#3c1053", "#ffb347"], ["Forest", "#0b3d2e", "#e4f1a4"], ["Ocean", "#04293a", "#7be0d6"], ["Cherry", "#2b0a1f", "#ff9a9e"], ["Paper", "#2b2b33", "#f3ead7"], ["Volt", "#10002b", "#c8ff3d"], ["Rust", "#1d1a2f", "#ff7a3d"]];
export const duotoneImage = studio({
  sample: "robot", tag: "duotone", split: true,
  presets: DUO.map(([n, dark, light]) => [n, { dark, light }, [dark, light]]),
  fields: [{ id: "dark", label: "Dark parts", type: "color", default: DUO[0][1] }, { id: "light", label: "Bright parts", type: "color", default: DUO[0][2] }, pct("contrast", "Contrast", -60, 18), pct("amount", "Strength", 0, 100, { unit: "%" })],
  draw: (pic, { dark, light, contrast, amount }, { px }) => px(pic, [["adjust", { contrast }], ["duotone", { dark, light, amount }]]),
});

export const invertColors = studio({
  sample: "watercolor", tag: "inverted", split: true,
  fields: [{ id: "mode", label: "Turn around", type: "choice", options: [["all", "Everything"], ["light", "Only light"], ["film", "Film negative"]], wide: true, hint: "Only light: white becomes black but red stays red, good for screenshots and charts. Film negative: a photo of a negative becomes a picture, its orange film is taken out." }],
  draw: (pic, { mode }, { px }) => px(pic, [["invert", { mode }]]),
});

export const twoColors = studio({
  sample: "watercolor", tag: "two-colours", split: true,
  presets: [["Stamp", { auto: true, soft: 0, dark: "#b3122f", light: "#fff8ec" }], ["Ink", { auto: true, soft: 0, dark: "#000000", light: "#ffffff" }], ["Blueprint", { auto: true, soft: 10, dark: "#e8f1ff", light: "#16489c" }], ["Poster", { auto: true, soft: 25, dark: "#111111", light: "#ffd23f" }]],
  fields: [{ id: "auto", label: "Find the best level by itself", type: "switch", default: true }, { id: "level", label: "Level", type: "slider", min: 1, max: 99, default: 50, unit: "%", when: (v) => !v.auto }, pct("soft", "Soft edges", 0, 4), { id: "dark", label: "Dark becomes", type: "color", default: "#000000" }, { id: "light", label: "Bright becomes", type: "color", default: "#ffffff" }],
  draw: (pic, v, { px }) => px(pic, [["threshold", v]]),
});

export const filmLook = studio({
  sample: "surfer", tag: "film", split: true,
  presets: [["Holiday 1978", { grain: 30, size: 12, vignette: 30, leak: 45, fade: 45, warmth: 20, color: false }], ["Cinema", { grain: 18, size: 8, vignette: 45, leak: 0, fade: 10, warmth: -6, color: false }], ["Pushed film", { grain: 70, size: 15, vignette: 35, leak: 0, fade: 20, warmth: 0, color: true }], ["White edge", { grain: 0, size: 10, vignette: -70, leak: 0, fade: 25, warmth: 8, color: false }]],
  fields: [pct("grain", "Grain", 0, 30), { id: "size", label: "Size of the grain", type: "slider", min: 5, max: 30, default: 12, show: (v) => (v / 10).toFixed(1) }, pct("vignette", "Dark corners", -100, 30), pct("leak", "Light leak", 0, 45), pct("fade", "Faded", 0, 45), pct("warmth", "Warmth", -100, 20), { id: "color", label: "Coloured grain", type: "switch" }],
  draw: (pic, v, { px }) => px(pic, [["adjust", { fade: v.fade, warmth: v.warmth }], ...(v.leak ? [["leak", { amount: v.leak }]] : []), ["vignette", { amount: v.vignette, size: 50 }], ...(v.grain ? [["grain", { amount: v.grain, size: v.size / 10, color: v.color }]] : [])]),
});

// ── Blur ──
const Focus = ({ v, set }) => (v.keep === "none" ? null : <Dot label="The sharp place" x={v.x / 100} y={v.y / 100} onMove={(x, y) => set({ ...v, x: Math.round(x * 1000) / 10, y: Math.round(y * 1000) / 10 })} />);
export const blurImage = studio({
  sample: "tokyo", tag: "blurred", Over: Focus,
  said: (v) => (v.keep === "none" ? "" : "Drag the point to what should stay sharp."),
  presets: [["Background blur", { keep: "spot", size: 3, reach: 16, soft: 45, angle: 0 }], ["Small world", { keep: "band", size: 4, reach: 7, soft: 40, angle: 0 }], ["All of it", { keep: "none", size: 4 }], ["As a backdrop", { keep: "none", size: 12 }]],
  fields: [
    { id: "keep", label: "Keep sharp", type: "choice", options: [["spot", "A round place"], ["band", "A band"], ["none", "Nothing"]] },
    { id: "size", label: "Blur", type: "slider", min: 0.5, max: 15, step: 0.5, default: 3 },
    { id: "reach", label: "Size of the sharp place", type: "slider", min: 2, max: 60, default: 16, when: (v) => v.keep !== "none" }, pct("soft", "Soft change", 0, 45, { when: (v) => v.keep !== "none" }),
    { id: "angle", label: "Angle of the band", type: "slider", min: -90, max: 90, default: 0, unit: "°", when: (v) => v.keep === "band" },
    { id: "x", label: "Across", type: "slider", min: 0, max: 100, step: 0.1, default: 42, hidden: true }, { id: "y", label: "Down", type: "slider", min: 0, max: 100, step: 0.1, default: 40, hidden: true },
  ],
  draw: (pic, v, { px }) => px(pic, [["blur", { size: v.size, keep: v.keep, x: v.x / 100, y: v.y / 100, reach: v.reach / 100, soft: v.soft / 100, angle: v.angle }]]),
});
