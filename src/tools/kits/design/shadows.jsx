// Shadows: of boxes, smooth ones from a light, of words, and soft raised shapes.
import { Pause, Play, Sun } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { readColor, safe, toHsl, fromHsl, toOklch, oklch, hex, write } from "./color.js";
import { Handle, between, round } from "./drag";
import Layers, { patch } from "./layers";
import { rule, studio, styled, tailwind } from "./studio";

const tint = (color, alpha) => { const c = readColor(color) ?? { r: 0, g: 0, b: 0 }; return write({ ...c, a: alpha / 100 }, "rgb"); };
const px = (n) => (n ? `${round(n, 1)}px` : "0");
const boxLayer = (l) => `${l.inset ? "inset " : ""}${px(l.x)} ${px(l.y)} ${px(l.blur)}${l.spread ? ` ${px(l.spread)}` : ""} ${tint(l.color, l.alpha)}`;
const joined = (list) => (list.length ? list.join(",\n    ") : "none");
const layer = (x, y, blur, spread, alpha, color = "#000000", inset = false) => ({ x, y, blur, spread, alpha, color, inset });

// ── Box shadow ─────────────────────────────────────────────────
const boxCss = (s) => ({ "box-shadow": joined(s.list.filter((l) => !l.off).map(boxLayer)) });
const BOXES = [
  ["Soft", { list: [layer(0, 1, 2, 0, 8), layer(0, 12, 28, -6, 22)], card: "#ffffff", back: "#eceef3" }],
  ["Lifted", { list: [layer(0, 2, 4, 0, 10), layer(0, 18, 36, -8, 26), layer(0, 48, 72, -28, 30)], card: "#ffffff", back: "#dfe5ee" }],
  ["Hard", { list: [layer(10, 10, 0, 0, 100, "#14121a")], card: "#ffd43b", back: "#fff6d6", radius: 6 }],
  ["Glow", { list: [layer(0, 0, 18, 0, 75, "#a855f7"), layer(0, 0, 64, 6, 55, "#6366f1")], card: "#1c1530", back: "#0c0a16" }],
  ["Pressed", { list: [layer(0, 4, 10, 0, 30, "#1e293b", true), layer(0, -2, 6, 0, 70, "#ffffff", true)], card: "#dbe2ec", back: "#e8edf4" }],
  ["Stacked", { list: [layer(0, 0, 0, 6, 100, "#fb7185"), layer(0, 0, 0, 12, 100, "#fbbf24"), layer(0, 0, 0, 18, 100, "#34d399"), layer(0, 26, 40, 6, 30)], card: "#ffffff", back: "#fdf2f8" }],
  ["Edge light", { list: [layer(0, 1, 0, 0, 28, "#ffffff", true), layer(0, 0, 0, 1, 60, "#000000"), layer(0, 22, 44, -12, 80)], card: "#23232e", back: "#111118" }],
];
const at = (s) => Math.min(s.at, s.list.length - 1);
export const boxShadow = studio({
  hint: "Pull the dot: it is the shadow you picked",
  allow: { at: [0, 1] },
  start: { list: [layer(0, 2, 6, 0, 12), layer(0, 24, 48, -12, 32, "#1e1b4b")], at: 1, card: "#ffffff", back: "#e6e9f2", radius: 24 },
  presets: BOXES,
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: s.back }}><i style={{ width: 30, height: 22, borderRadius: Math.min(9, s.radius / 3), background: s.card, boxShadow: s.list.map((l) => boxLayer({ ...l, x: l.x / 3, y: l.y / 3, blur: l.blur / 3, spread: l.spread / 3 })).join(",") }} /></span>,
  Stage: ({ s, set }) => {
    const l = s.list[at(s)], box = 260, k = 1.6;
    return (
      <div className="ds-ease" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: safe(s.back) }}>
        <div data-out style={{ width: 260, maxWidth: "62%", height: 170, borderRadius: s.radius, background: safe(s.card), ...styled(boxCss(s)) }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", width: box, height: box, translate: "-50% -50%", pointerEvents: "none" }}>
          <Handle label={`Offset of layer ${at(s) + 1}: ${l.x} right, ${l.y} down`} x={50 + (l.x * k * 100) / box} y={50 + (l.y * k * 100) / box} step={100 / box / k * 1.6} style={{ pointerEvents: "auto", "--dot": safe(l.color) }}
            onMove={(x, y) => set({ list: patch(s.list, at(s), { x: between(Math.round(((x - 50) / 100) * box / k), -80, 80), y: between(Math.round(((y - 50) / 100) * box / k), -80, 80) }) })} />
        </div>
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const i = at(s), l = s.list[i];
    return (
      <>
        <Layers title="Shadows" word="shadow" list={s.list} at={i} set={set} make={() => layer(0, 8, 24, 0, 25)} chip={(x) => ({ background: safe(x.color), opacity: 0.25 + (0.75 * x.alpha) / 100 })} name={(x) => <>{x.inset ? "Inside" : "Outside"} <small>{x.x}, {x.y}, {x.blur}</small></>} />
        <Fields values={l} onChange={(v) => set({ list: patch(s.list, i, v) })} fields={[
          { id: "x", label: "To the right", type: "slider", min: -80, max: 80, unit: " px" }, { id: "y", label: "Down", type: "slider", min: -80, max: 80, unit: " px" },
          { id: "blur", label: "Blur", type: "slider", min: 0, max: 120, unit: " px" }, { id: "spread", label: "Size", type: "slider", min: -50, max: 50, unit: " px" },
          { id: "alpha", label: "Strength", type: "slider", min: 0, max: 100, unit: "%" }, { id: "color", label: "Colour", type: "color" }, { id: "inset", label: "Inside the box", type: "switch" },
        ]} />
      </>
    );
  },
  fields: [
    { id: "radius", label: "Corners of the box", type: "slider", min: 0, max: 85, unit: " px" },
    { id: "card", label: "Box", type: "color" }, { id: "back", label: "Behind it", type: "color" },
  ],
  surprise: () => { const h = Math.random() * 360, n = 2 + Math.floor(Math.random() * 3); return { list: Array.from({ length: n }, (_, i) => layer(0, Math.round(3 * 2.6 ** i), Math.round(7 * 2.4 ** i), -Math.round(i * 4), Math.round(12 + Math.random() * 16), hex(oklch(0.35, 0.12, h)))), at: 0, card: hex(oklch(0.99, 0.01, h)), back: hex(oklch(0.92, 0.03, h)), radius: Math.round(Math.random() * 44) }; },
  code: (s) => [["CSS", `.box {\n  box-shadow:\n    ${boxCss(s)["box-shadow"]};\n}`.replace("box-shadow:\n    none", "box-shadow: none")], ["Tailwind", tailwind(boxCss(s))]],
  titleOf: (s) => `${s.list.length} shadows`,
});

// ── Smooth shadow ──────────────────────────────────────────────
/** Several shadows that grow like a real one: near and dark, far and faint. */
export function smoothLayers({ lx, ly, height, soft, strength, count, color }) {
  const reach = height * 1.1, dx = (50 - lx) / 50, dy = (50 - ly) / 50;
  return Array.from({ length: count }, (_, i) => {
    const t = ((i + 1) / count) ** 2, a = (strength / count) * (0.75 + 0.5 * (1 - i / count));
    return `${px(round(dx * reach * t, 1))} ${px(round(dy * reach * t, 1))} ${px(round(Math.max(1, reach * t * (0.35 + soft / 55)), 1))} ${tint(color, round(a, 1))}`;
  });
}
const smoothCss = (s) => ({ "box-shadow": joined(smoothLayers(s)) });
export const smoothShadow = studio({
  hint: "Move the light",
  start: { lx: 38, ly: 12, height: 80, soft: 50, strength: 55, count: 6, color: "#1b1f3b", card: "#ffffff", back: "#dfe4f1", radius: 28 },
  presets: [
    ["Morning", { lx: 12, ly: 18, height: 110, soft: 60, strength: 45, color: "#7c2d12", back: "#fdeee2" }], ["Noon", { lx: 50, ly: 8, height: 60, soft: 40, strength: 55, color: "#1b1f3b", back: "#dfe4f1" }],
    ["Evening", { lx: 90, ly: 26, height: 150, soft: 45, strength: 60, color: "#4c1d95", back: "#f3d9ec" }], ["Low table", { lx: 44, ly: 20, height: 24, soft: 30, strength: 50, color: "#0f172a", back: "#e8ecef" }], ["Floating", { lx: 50, ly: 4, height: 190, soft: 95, strength: 60, color: "#052e2b", back: "#d3ece6" }],
  ],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: s.back }}><i style={{ width: 30, height: 20, borderRadius: 6, background: s.card, boxShadow: smoothLayers({ ...s, height: s.height / 5 }).join(",") }} /></span>,
  Stage: ({ s, set }) => (
    <div className="ds-ease" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: `radial-gradient(circle at ${s.lx}% ${s.ly}%, rgb(255 255 255 / 0.85), transparent 46%), ${safe(s.back)}` }}>
      <div data-out style={{ width: 280, maxWidth: "58%", height: 180, borderRadius: s.radius, background: safe(s.card), ...styled(smoothCss(s)) }} />
      <Handle label={`Light, ${Math.round(s.lx)}% from the left, ${Math.round(s.ly)}% from the top`} x={s.lx} y={s.ly} className="ds-sun" onMove={(x, y) => set({ lx: round(between(x, 3, 97), 1), ly: round(between(y, 5, 95), 1) })}><Sun size={26} aria-hidden /></Handle>
    </div>
  ),
  fields: [
    { id: "height", label: "Height above the page", type: "slider", min: 4, max: 220 }, { id: "soft", label: "Softness", type: "slider", min: 0, max: 100, unit: "%" }, { id: "strength", label: "Strength", type: "slider", min: 5, max: 100, unit: "%" },
    { id: "count", label: "Layers", type: "slider", min: 2, max: 8 }, { id: "color", label: "Shadow", type: "color", hint: "Take a dark shade of the colour behind it: that looks more real than black." }, { id: "radius", label: "Corners", type: "slider", min: 0, max: 90, unit: " px" }, { id: "card", label: "Box", type: "color" }, { id: "back", label: "Behind it", type: "color" },
  ],
  surprise: () => { const h = Math.random() * 360; return { lx: round(10 + Math.random() * 80), ly: round(6 + Math.random() * 25), height: round(30 + Math.random() * 150), soft: round(30 + Math.random() * 60), color: hex(oklch(0.3, 0.1, h)), back: hex(oklch(0.93, 0.03, h)) }; },
  code: (s) => [["CSS", `.box {\n  box-shadow:\n    ${smoothCss(s)["box-shadow"]};\n}`], ["Tailwind", tailwind(smoothCss(s))]],
  titleOf: (s) => `${s.count} layers, height ${s.height}`,
});

// ── Text shadow ────────────────────────────────────────────────
const word = (x, y, blur, alpha, color) => ({ x, y, blur, alpha, color });
const long = (n, color) => Array.from({ length: n }, (_, i) => word(i + 1, i + 1, 0, 100, color));
const FACES = [["Work Sans, system-ui, sans-serif", "Sans"], ["Instrument Serif, Georgia, serif", "Serif"], ["Geist Mono, Consolas, monospace", "Mono"], ["Impact, Haettenschweiler, sans-serif", "Heavy"]];
const textCss = (s) => ({ color: safe(s.color), "text-shadow": joined(s.list.filter((l) => !l.off).map((l) => `${px(l.x)} ${px(l.y)} ${px(l.blur)} ${tint(l.color, l.alpha)}`)) });
export const textShadow = studio({
  allow: { at: [0, 2], face: FACES.map((f) => f[0]) },
  start: { text: "Good night", face: FACES[0][0], size: 84, color: "#fff7ed", back: "#160f24", at: 1, list: [word(0, 0, 6, 100, "#ff5d8f"), word(0, 0, 22, 90, "#ff2d78"), word(0, 0, 60, 80, "#c026d3")] },
  presets: [
    ["Neon", { color: "#fff7ed", back: "#160f24", list: [word(0, 0, 6, 100, "#ff5d8f"), word(0, 0, 22, 90, "#ff2d78"), word(0, 0, 60, 80, "#c026d3")], at: 0 }],
    ["Letterpress", { color: "#4b5563", back: "#cfd6df", list: [word(0, 1, 0, 85, "#ffffff"), word(0, -1, 0, 35, "#0f172a")], at: 0 }],
    ["Raised", { color: "#ffb703", back: "#fb8500", list: [...Array.from({ length: 6 }, (_, i) => word(0, i + 1, 0, 100, "#b45309")), word(0, 12, 14, 35, "#431407")], at: 6, face: FACES[3][0] }],
    ["Long", { color: "#ffffff", back: "#ef476f", list: long(12, "#c9184a"), at: 11 }],
    ["Print", { color: "#1d3557", back: "#f1faee", list: [word(3, 3, 0, 100, "#f1faee"), word(6, 6, 0, 100, "#e63946")], at: 1, face: FACES[3][0] }],
    ["Soft", { color: "#1e293b", back: "#f8fafc", list: [word(0, 2, 4, 14, "#0f172a"), word(0, 14, 28, 22, "#0f172a")], at: 1 }],
    ["Off register", { color: "#f8fafc", back: "#0f1115", list: [word(-3, 0, 0, 90, "#00e5ff"), word(3, 0, 0, 90, "#ff0055")], at: 0 }],
  ],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: s.back }}><b style={{ fontFamily: s.face, fontSize: 28, lineHeight: 1, ...styled({ color: s.color, "text-shadow": s.list.map((l) => `${l.x / 2.4}px ${l.y / 2.4}px ${l.blur / 3}px ${tint(l.color, l.alpha)}`).join(",") }) }}>Aa</b></span>,
  Stage: ({ s, set }) => {
    const i = at(s), l = s.list[i];
    return (
      <div className="ds-ease" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: "1rem", background: safe(s.back) }}>
        <p data-out style={{ maxWidth: "100%", textAlign: "center", overflowWrap: "anywhere", fontWeight: 800, lineHeight: 1.05, fontFamily: s.face, fontSize: `min(${s.size}px, 15cqw)`, ...styled(textCss(s)) }}>{s.text || "Your words"}</p>
        <div style={{ position: "absolute", right: 12, bottom: 12, width: 104, height: 104, borderRadius: 18, border: "1px solid rgb(127 127 140 / 0.45)", background: "rgb(127 127 140 / 0.14)" }}>
          <Handle label={`Offset of shadow ${i + 1}: ${l.x} right, ${l.y} down`} x={50 + l.x * 1.6} y={50 + l.y * 1.6} step={1.6} style={{ "--dot": safe(l.color) }} onMove={(x, y) => set({ list: patch(s.list, i, { x: between(Math.round((x - 50) / 1.6), -30, 30), y: between(Math.round((y - 50) / 1.6), -30, 30) }) })} />
        </div>
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const i = at(s), l = s.list[i];
    return (
      <>
        <Fields values={s} onChange={set} fields={[{ id: "text", label: "Words", type: "text" }, { id: "face", label: "Letters", type: "choice", options: FACES }]} />
        <Layers title="Shadows" word="shadow" most={16} list={s.list} at={i} set={set} make={() => word(0, 6, 12, 40, "#000000")} chip={(x) => ({ background: safe(x.color) })} name={(x) => <small>{x.x}, {x.y}, blur {x.blur}</small>} />
        <Fields values={l} onChange={(v) => set({ list: patch(s.list, i, v) })} fields={[{ id: "x", label: "To the right", type: "slider", min: -30, max: 30, unit: " px" }, { id: "y", label: "Down", type: "slider", min: -30, max: 30, unit: " px" }, { id: "blur", label: "Blur", type: "slider", min: 0, max: 100, unit: " px" }, { id: "alpha", label: "Strength", type: "slider", min: 0, max: 100, unit: "%" }, { id: "color", label: "Colour", type: "color" }]} />
      </>
    );
  },
  fields: [{ id: "size", label: "Size of the words", type: "slider", min: 24, max: 140, unit: " px" }, { id: "color", label: "Words", type: "color" }, { id: "back", label: "Behind them", type: "color" }],
  code: (s) => [["CSS", `.title {\n  color: ${safe(s.color)};\n  text-shadow:\n    ${textCss(s)["text-shadow"]};\n}`.replace("text-shadow:\n    none", "text-shadow: none")], ["Tailwind", tailwind(textCss(s))]],
  titleOf: (s) => s.text,
});

// ── Soft raised shapes ─────────────────────────────────────────
const CORNERS = { nw: [1, 1, 145], ne: [-1, 1, 225], sw: [1, -1, 45], se: [-1, -1, 315] };
export function neumorphCss({ color, size, radius, far, blur, strength, shape, light }) {
  const c = readColor(color) ?? readColor("#e0e5ec"), [h, sat, l] = toHsl(c), k = strength / 100;
  const dark = hex(fromHsl([h, sat, Math.max(0, l * (1 - 0.32 * k))])), pale = hex(fromHsl([h, sat, Math.min(100, l + (100 - l) * k + 5 * k)]));
  const [x, y, angle] = CORNERS[light], inside = shape === "pressed" ? "inset " : "";
  const a = hex(fromHsl([h, sat, l * 0.93])), b = hex(fromHsl([h, sat, Math.min(100, l * 1.06)]));
  return {
    width: `${size}px`, height: `${size}px`, "border-radius": `${Math.min(radius, size / 2)}px`,
    background: shape === "hollow" ? `linear-gradient(${angle}deg, ${a}, ${b})` : shape === "round" ? `linear-gradient(${angle}deg, ${b}, ${a})` : hex(c),
    "box-shadow": `${inside}${x * far}px ${y * far}px ${blur}px ${dark}, ${inside}${-x * far}px ${-y * far}px ${blur}px ${pale}`,
  };
}
const soft = (list) => ({ far: 16, blur: 34, strength: 60, radius: 56, shape: "flat", light: "nw", size: 210, ...list });
export const neumorphic = studio({
  hint: "Press it",
  allow: { light: ["nw", "ne", "sw", "se"] },
  start: { color: "#e0e5ec", ...soft({}), on: false },
  presets: [["Cloud", { color: "#e0e5ec", ...soft({}) }], ["Peach", { color: "#f7d9c9", ...soft({ shape: "round", radius: 90 }) }], ["Mint", { color: "#c9e8dc", ...soft({ shape: "hollow", far: 12, blur: 26 }) }], ["Night", { color: "#2a2d36", ...soft({ strength: 45, radius: 40 }) }], ["Dent", { color: "#dfe1f0", ...soft({ shape: "pressed", radius: 105 }) }], ["Plum", { color: "#4b3462", ...soft({ strength: 50, shape: "round", radius: 105 }) }]],
  Thumb: ({ s }) => { const c = neumorphCss({ ...s, size: 30, radius: s.radius / 6, far: 3, blur: 6 }); return <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: s.color }}><i style={styled(c)} /></span>; },
  Stage: ({ s, set }) => {
    const c = readColor(s.color) ?? readColor("#e0e5ec"), Icon = s.on ? Pause : Play;
    return (
      <div className="ds-ease" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: hex(c) }}>
        <Button variant="bare" data-out aria-pressed={s.on} aria-label={s.on ? "Pause" : "Play"} onClick={() => set({ on: !s.on })} style={{ display: "grid", placeItems: "center", color: toOklch(c)[0] > 0.6 ? "rgb(20 20 40 / 0.62)" : "rgb(255 255 255 / 0.75)", transition: "box-shadow 0.25s, background 0.25s", ...styled(neumorphCss({ ...s, shape: s.on ? "pressed" : s.shape })) }}><Icon size={s.size * 0.26} aria-hidden /></Button>
        {["nw", "ne", "sw", "se"].map((k) => <Button variant="bare" key={k} aria-pressed={s.light === k} aria-label={`Light from the ${{ nw: "top left", ne: "top right", sw: "bottom left", se: "bottom right" }[k]}`} className="ds-corner" data-at={k} onClick={() => set({ light: k })}><Sun size={20} aria-hidden /></Button>)}
      </div>
    );
  },
  fields: [
    { id: "color", label: "Colour", type: "color", hint: "Page and shape have the same one: that is the whole trick." }, { id: "shape", label: "Surface", type: "choice", options: [["flat", "Flat"], ["round", "Round"], ["hollow", "Hollow"], ["pressed", "Pressed"]] },
    { id: "size", label: "Size", type: "slider", min: 60, max: 250, unit: " px" }, { id: "radius", label: "Corners", type: "slider", min: 0, max: 125, unit: " px" }, { id: "far", label: "Distance", type: "slider", min: 2, max: 40, unit: " px" }, { id: "blur", label: "Blur", type: "slider", min: 0, max: 80, unit: " px" }, { id: "strength", label: "Strength", type: "slider", min: 10, max: 100, unit: "%" },
  ],
  surprise: () => ({ color: hex(oklch(0.88, 0.02 + Math.random() * 0.05, Math.random() * 360)), radius: round(20 + Math.random() * 100), shape: ["flat", "round", "hollow"][Math.floor(Math.random() * 3)] }),
  code: (s) => [["CSS", rule(neumorphCss(s), "soft")], ["Tailwind", tailwind(neumorphCss(s))]].map(([k, v]) => [k, k === "CSS" ? v.replace("soft {", ".soft {") : v]),
  note: "The edges have very little contrast. Give a button that looks like this an icon or a word that can be read, and a clear focus ring.",
  titleOf: (s) => s.color,
});
