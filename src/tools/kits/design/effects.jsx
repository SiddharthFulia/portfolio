// Surfaces: glass, picture filters, patterns, grain.
import { useState } from "react";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import { baseName } from "../../parts/files.js";
import { canvas, decode, toBlob } from "../../parts/pictures.js";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem.js";
import { hex, oklch, readColor, safe, write } from "./color.js";
import { Handle, between, round, useSize } from "./drag";
import Layers, { patch } from "./layers";
import { SCENE, sceneUrl } from "./scene.js";
import { rule, studio, styled, tailwind, openPicture } from "./studio";
import { TILES, TWO_INKS, cssUrl, tile } from "./tiles.js";

const faint = (color, percent) => write({ ...(readColor(color) ?? { r: 255, g: 255, b: 255 }), a: percent / 100 }, "rgb");
const FULL = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
const sceneFile = () => new File([SCENE], "scene.svg", { type: "image/svg+xml" });

// ── Glass ──────────────────────────────────────────────────────
export function glassCss(s) {
  const back = `blur(${s.blur}px)${s.vivid === 100 ? "" : ` saturate(${s.vivid}%)`}`;
  return { background: faint(s.tint, s.fill), "-webkit-backdrop-filter": back, "backdrop-filter": back, border: s.edge ? `1px solid ${faint(s.tint, s.edge)}` : "", "border-radius": `${s.radius}px`, "box-shadow": [s.shine && `inset 0 1px 0 ${faint("#ffffff", s.shine)}`, s.shadow && `0 16px 40px rgb(0 0 0 / ${s.shadow / 100})`].filter(Boolean).join(", ") };
}
const pane = (o) => ({ tint: "#ffffff", fill: 16, blur: 14, vivid: 150, edge: 32, shine: 45, shadow: 22, radius: 24, ink: "#ffffff", ...o });
export const glass = studio({
  start: { x: 50, y: 50, ...pane({}) },
  hint: "Pull the glass around",
  presets: [["Frosted", pane({})], ["Clear", pane({ fill: 6, blur: 4, vivid: 120, edge: 45, shine: 60 })], ["Milk", pane({ fill: 62, blur: 22, vivid: 170, edge: 70, ink: "#1d1b2e" })], ["Smoked", pane({ tint: "#0b0b14", fill: 46, blur: 18, vivid: 140, edge: 20, shine: 18 })], ["Rose", pane({ tint: "#ff7eb6", fill: 26, blur: 12, vivid: 160, edge: 40 })]],
  Thumb: ({ s }) => <><img src={sceneUrl} alt="" style={FULL} /><i style={{ position: "relative", width: 44, height: 28, ...styled(glassCss({ ...s, blur: s.blur / 3, radius: 9, shadow: 0 })) }} /></>,
  Stage: ({ s, set, work }) => {
    const url = useUrl(work.files[0]) ?? sceneUrl;
    return (
      <div className="ds-glass">
        <img src={url} alt="" style={FULL} />
        <Handle className="ds-pane" label="The glass" x={s.x} y={s.y} step={2} onMove={(x, y) => set({ x: round(between(x, 5, 95)), y: round(between(y, 5, 95)) })}>
          <span data-out className="ds-ease" style={styled(glassCss(s))}><span style={{ color: safe(s.ink) }}><small>Friday, 19:30</small><b>Dinner on the boat</b><small>Pier 4, bring a warm coat</small></span></span>
        </Handle>
      </div>
    );
  },
  Controls: ({ work }) => <DropZone small accept="image/*" open={openPicture(work)} title={work.files.length ? "Another picture" : "Your picture behind it"} note="" />,
  fields: [
    { id: "blur", label: "Blur behind it", type: "slider", min: 0, max: 40, unit: " px" }, { id: "fill", label: "How milky", type: "slider", min: 0, max: 90, unit: "%" }, { id: "vivid", label: "Colours behind it", type: "slider", min: 0, max: 250, unit: "%" },
    { id: "edge", label: "Edge", type: "slider", min: 0, max: 100, unit: "%" }, { id: "shine", label: "Light on top", type: "slider", min: 0, max: 100, unit: "%" }, { id: "shadow", label: "Shadow", type: "slider", min: 0, max: 80, unit: "%" }, { id: "radius", label: "Corners", type: "slider", min: 0, max: 60, unit: " px" },
    { id: "tint", label: "Glass", type: "color" }, { id: "ink", label: "Words", type: "color" },
  ],
  code: (s) => { const css = glassCss(s); return [["CSS", rule(css, ".glass")], ["With a fallback", `${rule({ ...css, background: faint(s.tint, Math.max(s.fill, 82)), "-webkit-backdrop-filter": "", "backdrop-filter": "" }, ".glass")}\n\n@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {\n  .glass {\n    background: ${css.background};\n    -webkit-backdrop-filter: ${css["backdrop-filter"]};\n    backdrop-filter: ${css["backdrop-filter"]};\n  }\n}`], ["Tailwind", tailwind({ ...css, "-webkit-backdrop-filter": "" })]]; },
  note: "Words on glass change their contrast with what is behind them. Blur more or make it milkier when they get hard to read.",
});

// ── Filters ────────────────────────────────────────────────────
// name: words, from, to, unit
const FILTERS = { brightness: ["Brightness", 0, 250, "%"], contrast: ["Contrast", 0, 250, "%"], saturate: ["Saturation", 0, 300, "%"], "hue-rotate": ["Turn colours", -180, 180, "deg"], sepia: ["Sepia", 0, 100, "%"], grayscale: ["Grey", 0, 100, "%"], invert: ["Invert", 0, 100, "%"], blur: ["Blur", 0, 30, "px"] };
const f = (type, value) => ({ type, value });
// a new filter starts with something to see
const START = { blur: 4, "hue-rotate": 40, sepia: 40, grayscale: 40, invert: 20 }, fresh = (type) => f(type, START[type] ?? 130);
export const filterCss = (s) => s.list.filter((x) => !x.off).map((x) => `${x.type}(${x.value}${FILTERS[x.type][3]})`).join(" ") || "none";
export const cssFilters = studio({
  allow: { at: [0, 3] },
  start: { list: [f("contrast", 112), f("saturate", 135), f("hue-rotate", -12), f("brightness", 104)], at: 1, line: 50, behind: false },
  hint: "Pull the line: before on the left, after on the right",
  presets: [["Warm", { list: [f("sepia", 28), f("saturate", 150), f("brightness", 105)] }], ["Cold", { list: [f("hue-rotate", -28), f("saturate", 80), f("brightness", 108)] }], ["Old film", { list: [f("sepia", 55), f("contrast", 88), f("brightness", 110), f("saturate", 90)] }], ["Ink", { list: [f("grayscale", 100), f("contrast", 145)] }], ["Night", { list: [f("brightness", 62), f("contrast", 118), f("saturate", 70), f("hue-rotate", 14)] }], ["Acid", { list: [f("hue-rotate", 110), f("saturate", 210)] }], ["Negative", { list: [f("invert", 100), f("hue-rotate", 180)] }]].map(([n, p]) => [n, { ...p, at: 0 }]),
  Thumb: ({ s }) => <img src={sceneUrl} alt="" style={{ ...FULL, filter: filterCss(s) }} />,
  Stage: ({ s, set, work }) => {
    const url = useUrl(work.files[0]) ?? sceneUrl;
    return (
      <div className="ds-glass">
        <img src={url} alt="Without the filter" style={FULL} />
        {s.behind ? <div data-out style={{ ...FULL, clipPath: `inset(0 0 0 ${s.line}%)`, WebkitBackdropFilter: filterCss(s), backdropFilter: filterCss(s) }} /> : <img data-out src={url} alt="With the filter" style={{ ...FULL, filter: filterCss(s), clipPath: `inset(0 0 0 ${s.line}%)` }} />}
        <Handle className="ds-line" role="slider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.line} label="Line between before and after" x={s.line} y={50} onMove={(x) => set({ line: round(between(x, 0, 100)) })} />
      </div>
    );
  },
  Controls: ({ s, set, work }) => {
    const at = Math.min(s.at, s.list.length - 1), x = s.list[at], [label, min, max, unit] = FILTERS[x.type];
    return (
      <>
        <DropZone small accept="image/*" open={openPicture(work)} title={work.files.length ? "Another picture" : "Try it on your picture"} note="" />
        <Layers title="Filters, first to last" word="filter" list={s.list} at={at} set={set} make={(list) => { const type = Object.keys(FILTERS).find((k) => !list.some((o) => o.type === k)) ?? "contrast"; return fresh(type); }} name={(o) => <>{FILTERS[o.type][0]} <small>{o.value}{FILTERS[o.type][3] === "deg" ? "°" : ` ${FILTERS[o.type][3]}`}</small></>} />
        <Fields values={x} onChange={(v) => set({ list: patch(s.list, at, v.type === x.type ? v : fresh(v.type)) })} fields={[{ id: "type", label: "Filter", type: "choice", options: Object.entries(FILTERS).map(([k, [n]]) => [k, n]) }, { id: "value", label, type: "slider", min, max, unit: unit === "deg" ? "°" : ` ${unit}` }]} />
      </>
    );
  },
  fields: [{ id: "behind", label: "For what is behind", type: "switch", hint: "backdrop-filter changes what lies under an element, for glass and dimmed pages." }],
  code: (s) => { const css = filterCss(s); return s.behind ? [["CSS", `-webkit-backdrop-filter: ${css};\nbackdrop-filter: ${css};`], ["Tailwind", tailwind({ "backdrop-filter": css })]] : [["CSS", `filter: ${css};`], ["Fades on hover", `${rule({ transition: "filter 0.3s" }, ".picture")}\n\n${rule({ filter: css }, ".picture:hover")}`], ["Tailwind", tailwind({ filter: css })]]; },
  saves: (s, work) => [["PNG", `${work.files[0] ? baseName(work.files[0].name) : "picture"}-filtered.png`, async () => {
    const pic = await decode(work.files[0] ?? sceneFile()), k = Math.min(1, 4000 / Math.max(pic.width, pic.height)), c = canvas(pic.width * k, pic.height * k), x = c.getContext("2d");
    if (!("filter" in x)) problem("This browser cannot draw filters into a picture. The CSS works all the same; for the picture use Chrome, Edge or Firefox.");
    // a blur is in pixels of the screen: in a large picture it has to be larger to look the same
    x.filter = filterCss({ list: s.list.map((o) => (o.type === "blur" ? { ...o, value: round((o.value * c.width) / 800, 1) } : o)) }); x.drawImage(pic, 0, 0, c.width, c.height);
    return toBlob(c);
  }]],
  note: "The order counts: grey first and then sepia is not the same as the other way round.",
  titleOf: (s) => filterCss(s),
});

// ── Patterns ───────────────────────────────────────────────────
const spotOf = (a, w) => `radial-gradient(circle, ${a} ${round(w - 0.3, 1)}px, transparent ${round(w + 0.3, 1)}px)`;
const PURE = {
  dots: (a, n, w) => ({ "background-image": spotOf(a, w), "background-size": `${n}px ${n}px` }),
  offset: (a, n, w) => { const d = spotOf(a, w); return { "background-image": `${d}, ${d}`, "background-size": `${n}px ${n}px`, "background-position": `0 0, ${n / 2}px ${n / 2}px` }; },
  // one tile with a stripe through its middle and two half ones in its corners: where it starts does not hang on the size of the box
  stripes: (a, n, w) => { const p = n / Math.SQRT2, at = (v) => `${round(v, 2)}px`; return { "background-image": `linear-gradient(135deg, ${a} ${at(w / 2)}, transparent 0 ${at(p - w / 2)}, ${a} 0 ${at(p + w / 2)}, transparent 0 ${at(2 * p - w / 2)}, ${a} 0)`, "background-size": `${n}px ${n}px` }; },
  lines: (a, n, w) => ({ "background-image": `repeating-linear-gradient(90deg, ${a} 0 ${w}px, transparent ${w}px ${n}px)` }),
  grid: (a, n, w) => ({ "background-image": `linear-gradient(${a} ${w}px, transparent ${w}px), linear-gradient(90deg, ${a} ${w}px, transparent ${w}px)`, "background-size": `${n}px ${n}px` }),
  checks: (a, n) => ({ "background-image": `repeating-conic-gradient(transparent 0% 25%, ${a} 0% 50%)`, "background-size": `${n}px ${n}px` }),
};
const inks = (s) => ({ ...s, ink: safe(s.ink), more: safe(s.more), paper: safe(s.paper) });
const patternCss = (s) => ({ "background-color": safe(s.paper), "background-image": cssUrl(tile(inks(s)).svg) });
const print = (kind, ink, paper, size, line, more = ink) => ({ kind, ink, paper, size, line, more });
const LOOKS = [["Sea waves", print("sea", "#1f5fa8", "#f3f8ff", 72, 3)], ["Confetti", print("confetti", "#f43f5e", "#fff8ec", 120, 5, "#1fa6a0")], ["Cubes", print("cubes", "#5b3fd6", "#ece8ff", 64, 2)], ["Table cloth", print("cloth", "#d6334c", "#fffdf8", 44, 2)], ["Honeycomb", print("honeycomb", "#e0a10b", "#241a05", 46, 3)], ["Petals", print("petals", "#e58e73", "#fff3ea", 64, 2)], ["Graph paper", print("graph", "#9cc3e6", "#fbfdff", 80, 1)], ["Stripes", print("stripes", "#2c2c3a", "#1e1e29", 26, 9)], ["Zigzag", print("zigzag", "#0f766e", "#d9f3ea", 40, 6)], ["Dots", print("dots", "#f9a8d4", "#831843", 22, 3)]];
export const cssPatterns = studio({
  start: { ...LOOKS[0][1], seed: 3 },
  hint: "Pull the corner of the tile", hintAt: { bottom: "auto", top: "0.9rem" },
  presets: LOOKS,
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, ...styled(patternCss({ ...s, size: s.size * 0.55, line: Math.max(0.8, s.line * 0.55) })) }} />,
  Stage: ({ s, set }) => {
    const [ref, w, h] = useSize(), t = tile(inks(s));
    return (
      <div ref={ref} data-out style={{ position: "absolute", inset: 0, ...styled(patternCss(s)) }}>
        {w > 0 && <><i aria-hidden className="ds-tilebox" style={{ width: t.w, height: t.h }} /><Handle label={`Size of the tile, ${s.size} px`} x={(t.w / w) * 100} y={(t.h / h) * 100} step={100 / w} style={{ "--dot": safe(s.ink) }} onMove={(x, y) => set({ size: between(round((((x / 100) * w * s.size) / t.w + ((y / 100) * h * s.size) / t.h) / 2), 8, 200) })} /></>}
      </div>
    );
  },
  fields: (s) => [
    { id: "kind", label: "Pattern", type: "choice", options: Object.entries(TILES).map(([k, [name]]) => [k, name]) }, { id: "size", label: "Size of a tile", type: "slider", min: 8, max: 200, unit: " px" },
    ...(["checks", "cloth", "diamonds", "triangles", "cubes"].includes(s.kind) ? [] : [{ id: "line", label: ["dots", "offset"].includes(s.kind) ? "Size of a dot" : "Thickness", type: "slider", min: 0.5, max: 30, step: 0.5, unit: " px" }]),
    { id: "ink", label: "Pattern colour", type: "color" }, { id: "paper", label: "Paper", type: "color" }, ...(TWO_INKS.includes(s.kind) ? [{ id: "more", label: "Second colour", type: "color", wide: true }, { id: "seed", label: "Another throw", type: "slider", min: 1, max: 60 }] : []),
  ],
  surprise: () => { const keys = Object.keys(TILES), kind = keys[Math.floor(Math.random() * keys.length)], h = Math.random() * 360, dark = Math.random() < 0.4; return { kind, ink: hex(oklch(dark ? 0.72 : 0.58, 0.16, h)), paper: hex(oklch(dark ? 0.24 : 0.96, 0.03, h + 30)), more: hex(oklch(0.7, 0.15, h + 140)), size: round(28 + Math.random() * 60), line: round(2 + Math.random() * 4), seed: 1 + Math.floor(Math.random() * 60) }; },
  code: (s) => { if (!readColor(s.ink) || !readColor(s.paper)) problem("One of the colours is not finished. Write it like #ff8800."); const css = patternCss(s), pure = PURE[s.kind]?.(safe(s.ink), s.size, s.line); return [["CSS", rule(css, ".pattern")], ...(pure ? [["Gradients only", rule({ "background-color": safe(s.paper), ...pure }, ".pattern")]] : []), ["SVG tile", tile(inks(s)).svg]]; },
  saves: (s) => [["SVG", `${s.kind}.svg`, async () => new Blob([wall(s, 1600, 1000)], { type: "image/svg+xml" })], ["PNG", `${s.kind}.png`, async () => toBlob(await paint(wall(s, 1600, 1000), 3200, 2000))]],
  titleOf: (s) => TILES[s.kind][0],
});
/** A whole sheet of the pattern. */
function wall(s, w, h) { const t = tile(inks(s)); return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><pattern id="p" width="${t.w}" height="${t.h}" patternUnits="userSpaceOnUse">${t.svg.replace(/^<svg[^>]*>|<\/svg>$/g, "")}</pattern></defs><rect width="${w}" height="${h}" fill="${safe(s.paper)}"/><rect width="${w}" height="${h}" fill="url(#p)"/></svg>`; }
async function paint(svg, w, h) { const pic = await decode(new File([svg], "p.svg", { type: "image/svg+xml" })), c = canvas(w, h); c.getContext("2d").drawImage(pic, 0, 0, w, h); return c; }

// ── Grain ──────────────────────────────────────────────────────
const grainSvg = (s, size = 256) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="${s.soft ? "turbulence" : "fractalNoise"}" baseFrequency="${s.fine}" numOctaves="${s.depth}" seed="${s.seed}" stitchTiles="stitch"/>${s.grey ? '<feColorMatrix type="saturate" values="0"/>' : ""}<feComponentTransfer><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#n)" opacity="${round(s.amount / 100, 2)}"/></svg>`;
const grainCss = (s) => ({ "background-color": safe(s.from), "background-image": `${cssUrl(grainSvg(s))}, linear-gradient(${s.angle}deg, ${safe(s.from)}, ${safe(s.to)})`, "background-blend-mode": s.blend === "normal" ? "" : `${s.blend}, normal` });
const dust = (from, to, o) => ({ from, to, angle: 140, fine: 0.8, depth: 3, amount: 45, grey: true, soft: false, blend: "soft-light", ...o });
export const noiseTexture = studio({
  start: { seed: 4, ...dust("#ff8a5c", "#6d3bd1", { amount: 60 }) },
  presets: [["Sunset", dust("#ff8a5c", "#6d3bd1", { amount: 60 })], ["Paper", dust("#f7f1e4", "#efe6d2", { fine: 0.55, depth: 5, amount: 55, blend: "multiply" })], ["Film", dust("#1c2430", "#0b0d12", { fine: 1.1, depth: 2, amount: 40, blend: "overlay" })], ["Concrete", dust("#b9bcc0", "#94989e", { fine: 0.32, depth: 6, amount: 60, blend: "overlay" })], ["Moss", dust("#2f7d55", "#0f3b2e", { fine: 0.14, depth: 5, amount: 80, blend: "overlay" })], ["Sweets", dust("#ffd1dc", "#c3e8ff", { fine: 0.9, depth: 2, amount: 70, grey: false, blend: "soft-light" })], ["Marble", dust("#fbfaf8", "#e9e6e1", { fine: 0.012, depth: 5, amount: 60, soft: true, blend: "multiply" })]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, ...styled(grainCss(s)) }} />,
  Stage: ({ s }) => {
    const [near, setNear] = useState(null);
    return (
      <div data-out style={{ position: "absolute", inset: 0, ...styled(grainCss(s)) }} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setNear([e.clientX - r.left, e.clientY - r.top]); }} onPointerLeave={() => setNear(null)}>
        <div aria-hidden className="ds-lens" style={near ? { left: near[0], top: near[1], translate: "-50% -50%" } : { right: "1.2rem", bottom: "1.2rem" }}><i style={styled(grainCss(s))} /></div>
      </div>
    );
  },
  hint: "The glass shows it three times as large",
  hintAt: { left: "1.2rem", translate: "none" },
  fields: [
    { id: "amount", label: "How strong", type: "slider", min: 0, max: 100, unit: "%" }, { id: "fine", label: "How fine", type: "slider", min: 0.01, max: 1.5, step: 0.01 }, { id: "depth", label: "Detail", type: "slider", min: 1, max: 7 },
    { id: "blend", label: "Laid over as", type: "choice", options: [["soft-light", "Soft light"], ["overlay", "Overlay"], ["multiply", "Darker"], ["screen", "Lighter"], ["hard-light", "Hard light"], ["normal", "Plain"]] },
    { id: "from", label: "From", type: "color" }, { id: "to", label: "To", type: "color" }, { id: "angle", label: "Direction", type: "slider", min: 0, max: 360, unit: "°" }, { id: "grey", label: "Grey grain", type: "switch" }, { id: "soft", label: "Veins instead of grain", type: "switch" }, { id: "seed", label: "Another throw", type: "slider", min: 1, max: 60 },
  ],
  code: (s) => { if (!readColor(s.from) || !readColor(s.to)) problem("One of the colours is not finished. Write it like #ff8800."); return [["CSS", rule(grainCss(s), ".grain")], ["Only the grain", `background-image: ${cssUrl(grainSvg(s))};`], ["SVG", grainSvg(s)]]; },
  saves: (s) => [["PNG tile", "grain.png", async () => toBlob(await paint(grainSvg(s, 512), 512, 512))]],
  note: "The browser makes the grain itself, so the code is under 1 KB. On very large areas of a phone page a small PNG tile scrolls more smoothly.",
});
