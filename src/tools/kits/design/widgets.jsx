// Small pieces of a page: loaders, buttons with all their states, scrollbars.
import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { contrast, hex, inkOn, mix, oklch, readColor, safe, write } from "./color.js";
import { round } from "./drag";
import { Button } from "../../../components/ui";
import { Group, rule, studio } from "./studio";

const GREY = readColor("#808080"), read = (t) => readColor(t) ?? GREY;
const faint = (color, a) => write({ ...read(color), a }, "rgb");

// ── Loaders ────────────────────────────────────────────────────
// each: (size, thickness, colour, seconds) → [html inside, css of .loader and its parts, keyframes]
const spin = "@keyframes spin {\n  to { rotate: 1turn; }\n}";
const LOADERS = {
  ring: ["Ring", (n, w, c, t) => ["", [[".loader", { width: `${n}px`, "aspect-ratio": "1", "box-sizing": "border-box", border: `${w}px solid ${faint(c, 0.22)}`, "border-top-color": c, "border-radius": "50%", animation: `spin ${t}s linear infinite` }]], spin]],
  comet: ["Comet", (n, w, c, t) => ["", [[".loader", { width: `${n}px`, "aspect-ratio": "1", "border-radius": "50%", background: `conic-gradient(${faint(c, 0)} 10%, ${c})`, "-webkit-mask": `radial-gradient(farthest-side, transparent calc(100% - ${w}px), #000 calc(100% - ${w}px + 0.5px))`, mask: `radial-gradient(farthest-side, transparent calc(100% - ${w}px), #000 calc(100% - ${w}px + 0.5px))`, animation: `spin ${t}s linear infinite` }]], spin]],
  arcs: ["Two arcs", (n, w, c, t) => ["", [[".loader", { position: "relative", width: `${n}px`, "aspect-ratio": "1", animation: `spin ${t * 1.6}s linear infinite` }], [".loader::before, .loader::after", { content: '""', position: "absolute", inset: "0", border: `${w}px solid transparent`, "border-top-color": c, "border-bottom-color": c, "border-radius": "50%" }], [".loader::after", { inset: `${round(w * 1.8)}px`, opacity: "0.55", animation: `spin ${t}s linear infinite reverse` }]], spin]],
  dots: ["Three dots", (n, w, c, t) => ["<i></i><i></i><i></i>", [[".loader", { display: "flex", "justify-content": "space-between", "align-items": "center", width: `${n}px`, height: `${round(n / 2)}px` }], [".loader i", { width: "24%", "aspect-ratio": "1", "border-radius": "50%", background: c, animation: `hop ${t}s ease-in-out infinite` }], [".loader i:nth-child(2)", { "animation-delay": `${round(t * 0.14, 2)}s` }], [".loader i:nth-child(3)", { "animation-delay": `${round(t * 0.28, 2)}s` }]], "@keyframes hop {\n  0%, 60%, 100% { translate: 0 0; opacity: 0.45; }\n  30% { translate: 0 -70%; opacity: 1; }\n}"]],
  bars: ["Bars", (n, w, c, t) => ["<i></i><i></i><i></i><i></i>", [[".loader", { display: "flex", "justify-content": "space-between", "align-items": "center", width: `${n}px`, height: `${round(n * 0.8)}px` }], [".loader i", { width: `${round(w * 1.4)}px`, height: "100%", "border-radius": "99px", background: c, animation: `beat ${t}s ease-in-out infinite` }], ...[2, 3, 4].map((k) => [`.loader i:nth-child(${k})`, { "animation-delay": `${round(t * 0.12 * (k - 1), 2)}s` }])], "@keyframes beat {\n  0%, 60%, 100% { scale: 1 0.3; }\n  30% { scale: 1 1; }\n}"]],
  pulse: ["Pulse", (n, w, c, t) => ["", [[".loader", { position: "relative", width: `${n}px`, "aspect-ratio": "1" }], [".loader::before, .loader::after", { content: '""', position: "absolute", inset: "0", border: `${w}px solid ${c}`, "border-radius": "50%", animation: `ripple ${t * 1.6}s ease-out infinite` }], [".loader::after", { "animation-delay": `${round(t * -0.8, 2)}s` }]], "@keyframes ripple {\n  from { scale: 0.1; opacity: 1; }\n  to { scale: 1; opacity: 0; }\n}"]],
  squares: ["Turning square", (n, w, c, t) => ["", [[".loader", { width: `${round(n * 0.62)}px`, "aspect-ratio": "1", margin: `${round(n * 0.19)}px`, "border-radius": `${w}px`, background: c, animation: `flip ${t * 1.6}s cubic-bezier(0.6, 0, 0.3, 1) infinite` }]], "@keyframes flip {\n  0% { transform: perspective(200px); }\n  50% { transform: perspective(200px) rotateY(180deg); }\n  100% { transform: perspective(200px) rotateY(180deg) rotateX(180deg); }\n}"]],
  orbit: ["Orbit", (n, w, c, t) => ["", [[".loader", { position: "relative", width: `${n}px`, "aspect-ratio": "1", "box-sizing": "border-box", border: `1.5px solid ${faint(c, 0.3)}`, "border-radius": "50%", animation: `spin ${t}s linear infinite` }], [".loader::before", { content: '""', position: "absolute", left: "50%", top: `${round(-w * 0.9)}px`, width: `${round(w * 1.8)}px`, "aspect-ratio": "1", "margin-left": `${round(-w * 0.9)}px`, "border-radius": "50%", background: c }]], spin]],
  line: ["Line", (n, w, c, t) => ["", [[".loader", { position: "relative", width: `${round(n * 2.4)}px`, "max-width": "100%", height: `${w}px`, overflow: "hidden", "border-radius": "99px", background: faint(c, 0.2) }], [".loader::before", { content: '""', position: "absolute", inset: "0", "border-radius": "inherit", background: c, animation: `slide ${t * 1.2}s cubic-bezier(0.6, 0, 0.4, 1) infinite` }]], "@keyframes slide {\n  from { translate: -100% 0; scale: 0.4 1; }\n  to { translate: 100% 0; scale: 0.9 1; }\n}"]],
  skeleton: ["Empty card", (n, w, c, t) => ["<i></i><i></i><i></i>", [[".loader", { display: "grid", gap: `${round(n * 0.18)}px`, width: `${n * 4}px`, "max-width": "100%" }], [".loader i", { height: `${round(n * 0.24)}px`, "border-radius": `${w}px`, background: `linear-gradient(100deg, ${faint(c, 0.16)} 35%, ${faint(c, 0.34)} 50%, ${faint(c, 0.16)} 65%) 0 / 300% 100%`, animation: `shine ${t * 1.6}s linear infinite` }], [".loader i:first-child", { height: `${round(n * 1.3)}px` }], [".loader i:last-child", { width: "60%" }]], "@keyframes shine {\n  from { background-position: 100% 0; }\n  to { background-position: 0 0; }\n}"]],
  words: ["Loading dots", (n, w, c, t) => ["Loading", [[".loader", { color: c, font: `600 ${round(n * 0.45)}px/1.3 system-ui, sans-serif` }], [".loader::after", { content: '"..."', display: "inline-block", overflow: "hidden", width: "0", "vertical-align": "bottom", animation: `type ${t * 1.6}s steps(4, jump-none) infinite` }]], "@keyframes type {\n  to { width: 1.2em; }\n}"]],
  grid: ["Nine dots", (n, w, c, t) => ["<i></i>".repeat(9), [[".loader", { display: "grid", "grid-template-columns": "repeat(3, 1fr)", gap: `${w}px`, width: `${n}px` }], [".loader i", { "aspect-ratio": "1", "border-radius": "30%", background: c, animation: `blink ${t * 1.3}s ease-in-out infinite` }], ...[[".loader i:nth-child(2), .loader i:nth-child(4)", 0.12], [".loader i:nth-child(3), .loader i:nth-child(5), .loader i:nth-child(7)", 0.24], [".loader i:nth-child(6), .loader i:nth-child(8)", 0.36], [".loader i:nth-child(9)", 0.48]].map(([q, d]) => [q, { "animation-delay": `${round(t * d, 2)}s` }])], "@keyframes blink {\n  0%, 70%, 100% { opacity: 1; scale: 1; }\n  35% { opacity: 0.25; scale: 0.6; }\n}"]],
};
const loader = (s) => { const [inside, rules, frames] = LOADERS[s.kind][1](s.size, s.line, safe(s.color), s.time); return { html: `<div class="loader" role="status" aria-label="Loading">${inside}</div>`, count: (inside.match(/<i>/g) ?? []).length, words: inside.startsWith("<") ? "" : inside, css: `${rules.map(([q, css]) => rule(css, q)).join("\n\n")}\n\n${frames}\n\n@media (prefers-reduced-motion: reduce) {\n  .loader, .loader::before, .loader::after, .loader * { animation-duration: ${round(s.time * 4, 2)}s; }\n}` }; };
/** The CSS with names of its own, so that several can be on one page. */
const alone = (css, name) => css.replace(/\.loader/g, `.${name}`).replace(/(@keyframes |animation: )([a-z]+)/g, `$1${name}-$2`);
const Loader = ({ s, name, ...rest }) => { const l = loader(s); return <><style>{alone(l.css, name)}</style><div className={name} {...rest}>{l.words}{Array.from({ length: l.count }, (_, i) => <i key={i} />)}</div></>; };
/** The same loader where people meet it: smaller, beside words, on a dark page. Pressing one takes its size. */
const USES = [["In a button", 20, 3], ["While a picture loads", 40, 5], ["On a dark page", 64, 7]];
function InUse({ s, set }) {
  const kind = LOADERS[s.kind][0], long = s.kind === "skeleton", at = (n, w) => ({ size: long ? round(n * 0.6) : s.kind === "words" ? n + 8 : n, line: w });
  return (
    <Group title="In use">
      <div className="ds-inuse">{USES.map(([name, n, w], i) => {
        const now = { ...s, ...at(n, w) }, one = <Loader s={now} name={`ds-use${i}`} aria-hidden />;
        return (
          <Button key={name} variant="bare" aria-label={`${name}: take ${now.size} px`} aria-pressed={s.size === now.size && s.line === now.line} onClick={() => set(at(n, w))}>
            <span className="ds-use" data-use={i}>{i === 0 ? <em>{one}{s.kind !== "words" && !long && "Saving"}</em> : i === 1 ? <><i>{one}</i><u /><u /></> : one}</span>
            <small>{name}<b>{now.size} px</b></small>
          </Button>
        );
      })}</div>
    </Group>
  );
}
export const cssLoaders = studio({
  allow: { kind: Object.keys(LOADERS) },
  start: { kind: "comet", size: 88, line: 10, color: "#7c5cff", back: "#ffffff", time: 1 },
  presets: Object.entries(LOADERS).map(([k, [name]]) => [name, { kind: k }]),
  Thumb: ({ s }) => <Loader s={{ ...s, color: "#7c5cff", size: s.kind === "skeleton" ? 12 : s.kind === "line" ? 20 : 30, line: s.kind === "skeleton" ? 3 : 4 }} name={`dsl-${s.kind}`} />,
  Stage: ({ s }) => (
    <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", placeItems: "center", padding: "0 1rem", background: safe(s.back) }}>
      <div data-out style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", justifyItems: "center", width: "100%" }}><Loader s={s} name="ds-loader" role="img" aria-label="The loader" /></div>
    </div>
  ),
  Under: InUse,
  fields: [{ id: "size", label: "Size", type: "slider", min: 16, max: 160, unit: " px" }, { id: "line", label: "Thickness", type: "slider", min: 1, max: 24, unit: " px" }, { id: "time", label: "One round takes", type: "slider", min: 0.3, max: 4, step: 0.1, unit: " s" }, { id: "color", label: "Colour", type: "color" }, { id: "back", label: "Behind it", type: "color" }],
  code: (s) => { const l = loader(s); return [["CSS", l.css], ["HTML", l.html]]; },
  note: "For people who asked their device for less motion it turns four times slower.",
  titleOf: (s) => LOADERS[s.kind][0],
});

// ── Button ─────────────────────────────────────────────────────
const KINDS = [["solid", "Filled"], ["gradient", "Gradient"], ["outline", "Outline"], ["soft", "Soft"], ["block", "Block"], ["text", "Words only"]];
const MOVES = [["none", "None"], ["lift", "Lift"], ["grow", "Grow"], ["shine", "Shine"], ["fill", "Fill up"]];
export function buttonCss(s) {
  const c = safe(s.color), base = read(s.color), ink = safe(s.ink), dark = (t) => hex(mix(base, readColor("#000000"), t, "oklab")), light = (t) => hex(mix(base, readColor("#ffffff"), t, "oklab"));
  const solid = s.kind === "solid" || s.kind === "gradient" || s.kind === "block", shade = dark(0.32);
  const body = {
    position: s.move === "shine" || s.move === "fill" ? "relative" : "", "z-index": s.move === "fill" ? "0" : "", overflow: s.move === "shine" || s.move === "fill" ? "hidden" : "", display: "inline-flex", "align-items": "center", "justify-content": "center", gap: "0.5em", "min-height": "44px", padding: `${s.py}px ${s.px}px`,
    border: s.kind === "outline" ? `2px solid ${c}` : "0", "border-radius": `${s.radius}px`, "font-family": "inherit", "font-size": `${s.size}px`, "font-weight": `${s.weight}`, "line-height": "1.2", color: solid ? ink : s.kind === "soft" ? dark(0.35) : c,
    background: s.kind === "gradient" ? `linear-gradient(120deg, ${c}, ${safe(s.color2)})` : s.kind === "outline" || s.kind === "text" ? "transparent" : s.kind === "soft" ? faint(c, 0.18) : c,
    "box-shadow": s.kind === "block" ? `0 6px 0 ${shade}` : s.glow && s.kind !== "outline" && s.kind !== "text" ? `0 10px 24px -8px ${faint(c, 0.7)}` : "", cursor: "pointer", transition: "translate 0.2s, scale 0.2s, box-shadow 0.2s, background-color 0.2s, color 0.2s, filter 0.2s",
  };
  const hover = { background: s.kind === "solid" || s.kind === "block" ? dark(0.1) : s.kind === "soft" ? faint(c, 0.28) : ["outline", "text"].includes(s.kind) && s.move !== "fill" ? faint(c, 0.12) : "", filter: s.kind === "gradient" ? "brightness(1.08)" : "", ...(s.move === "lift" ? { translate: "0 -3px", "box-shadow": s.kind === "block" ? `0 9px 0 ${shade}` : s.kind === "text" ? "" : `0 16px 30px -10px ${faint(c, 0.65)}` } : s.move === "grow" ? { scale: "1.05" } : s.move === "fill" ? { color: !solid ? hex(inkOn(base) === "#ffffff" ? readColor("#ffffff") : readColor("#000000")) : "" } : {}) };
  const press = s.kind === "block" ? { translate: "0 5px", "box-shadow": `0 1px 0 ${shade}` } : { translate: s.move === "lift" ? "0 0" : "", scale: "0.97" };
  const rules = [[".btn", body]];
  if (s.move === "shine") rules.push([".btn::before", { content: '""', position: "absolute", inset: "0", background: "linear-gradient(110deg, transparent 35%, rgb(255 255 255 / 0.45) 50%, transparent 65%)", translate: "-110% 0", "pointer-events": "none" }]);
  if (s.move === "fill") rules.push([".btn::before", { content: '""', position: "absolute", inset: "0", "z-index": "-1", background: solid ? light(0.22) : c, "transform-origin": "left", scale: "0 1", transition: "scale 0.3s cubic-bezier(0.2, 0.7, 0.2, 1)" }]);
  rules.push([".btn:hover", hover]);
  if (s.move === "shine") rules.push([".btn:hover::before", { translate: "110% 0", transition: "translate 0.6s" }]);
  if (s.move === "fill") rules.push([".btn:hover::before", { scale: "1 1" }]);
  rules.push([".btn:focus-visible", { outline: `3px solid ${faint(c, 0.55)}`, "outline-offset": "3px" }], [".btn:active", press], [".btn:disabled", { opacity: "0.45", filter: "grayscale(0.6)", cursor: "not-allowed", "pointer-events": "none" }]);
  return rules.map(([q, css]) => (Object.values(css).some(Boolean) ? rule(css, q) : "")).filter(Boolean).join("\n\n");
}
const look = (o) => ({ kind: "solid", color: "#5b3df5", color2: "#d946ef", ink: "#ffffff", radius: 14, px: 26, py: 13, size: 17, weight: 650, move: "lift", glow: true, back: "#f5f4fb", ...o });
const seen = (css) => css.replace(/\.btn/g, ".ds-btn").replace(/:hover/g, ":is(:hover, [data-see~=hover])").replace(/:focus-visible/g, ":is(:focus-visible, [data-see~=focus])").replace(/:active/g, ":is(:active, [data-see~=press])");
export const cssButton = studio({
  start: { text: "Book a table", ...look({}) },
  hint: "The large one is alive: go over it, press it",
  presets: [["Violet", look({})], ["Block", look({ kind: "block", color: "#ffd43b", ink: "#2b2100", radius: 12, move: "none", glow: false, back: "#fff9e3", weight: 750 })], ["Shine", look({ kind: "gradient", color: "#e11d48", color2: "#f59e0b", ink: "#ffffff", radius: 99, move: "shine", back: "#fff5f0" })], ["Outline", look({ kind: "outline", color: "#0f766e", radius: 10, move: "fill", glow: false, back: "#f1faf8" })], ["Soft", look({ kind: "soft", color: "#2563eb", radius: 10, move: "none", glow: false, back: "#ffffff" })], ["Night", look({ color: "#f4f4f6", ink: "#111116", radius: 99, move: "grow", glow: true, back: "#101016" })]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: s.back }}><i style={{ width: 48, height: 20, borderRadius: s.radius / 2, border: s.kind === "outline" ? `2px solid ${s.color}` : 0, background: s.kind === "gradient" ? `linear-gradient(120deg, ${s.color}, ${s.color2})` : s.kind === "outline" ? "none" : s.kind === "soft" ? faint(s.color, 0.2) : s.color, boxShadow: s.kind === "block" ? `0 4px 0 ${hex(mix(read(s.color), read("#000"), 0.32, "oklab"))}` : "none" }} /></span>,
  Stage: ({ s }) => {
    const word = s.text || "Button";
    return (
      <div className="ds-btns" style={{ background: safe(s.back), color: inkOn(read(s.back)) }}>
        <style>{seen(buttonCss(s))}</style>
        {/* A plain button on purpose: only the CSS under it paints it. */}
        <div data-out><Button variant="bare" className="ds-btn">{word}</Button></div>
        <ul>{[["", "At rest"], ["hover", "Under the mouse"], ["focus", "From the keyboard"], ["press", "Pressed"], ["off", "Switched off"]].map(([k, name]) => <li key={name}><span aria-hidden className="ds-btn" data-see={k} style={k === "off" ? { opacity: 0.45, filter: "grayscale(0.6)" } : undefined}>{word}</span><small>{name}</small></li>)}</ul>
      </div>
    );
  },
  Controls: ({ s }) => {
    const solid = !["outline", "soft", "text"].includes(s.kind), over = solid ? read(s.color) : s.kind !== "soft" ? read(s.back) : mix(read(s.back), read(s.color), 0.18, "srgb"), ink = solid ? read(s.ink) : s.kind === "soft" ? mix(read(s.color), read("#000"), 0.35, "oklab") : read(s.color);
    const ratio = Math.min(contrast(ink, over), s.kind === "gradient" ? contrast(ink, read(s.color2)) : 99), big = s.size >= 24 || (s.size >= 18.66 && s.weight >= 700), ok = ratio >= (big ? 3 : 4.5);
    return <p className="ds-verdict" data-ok={ok || undefined}><span>{ok ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}</span>{ok ? `The words can be read: ${Math.floor(ratio * 10) / 10} to 1.` : `The words are hard to read: ${Math.floor(ratio * 10) / 10} to 1, it takes ${big ? 3 : 4.5}.`}</p>;
  },
  fields: (s) => [
    { id: "text", label: "Words", type: "text", wide: true }, { id: "kind", label: "Kind", type: "choice", options: KINDS }, { id: "move", label: "When the mouse is over it", type: "choice", options: MOVES },
    { id: "color", label: "Colour", type: "color" }, ...(s.kind === "gradient" ? [{ id: "color2", label: "To", type: "color" }] : []), ...(["outline", "soft", "text"].includes(s.kind) ? [] : [{ id: "ink", label: "Words", type: "color" }]), { id: "back", label: "Page", type: "color" },
    { id: "radius", label: "Corners", type: "slider", min: 0, max: 40, unit: " px" }, { id: "px", label: "Room at the sides", type: "slider", min: 8, max: 60, unit: " px" }, { id: "py", label: "Room above and below", type: "slider", min: 4, max: 30, unit: " px" }, { id: "size", label: "Size of the words", type: "slider", min: 12, max: 32, unit: " px" }, { id: "weight", label: "Weight", type: "slider", min: 400, max: 900, step: 50 }, ...(["block", "outline", "text"].includes(s.kind) ? [] : [{ id: "glow", label: "Coloured shadow", type: "switch" }]),
  ],
  surprise: () => { const h = Math.random() * 360, kinds = KINDS.map(([k]) => k), kind = kinds[Math.floor(Math.random() * 6)], bright = Math.random() < 0.35 && !["outline", "soft", "text"].includes(kind), color = hex(oklch(bright ? 0.83 : 0.5, 0.17, h)); return { kind, color, color2: hex(oklch(bright ? 0.8 : 0.5, 0.17, h + 50)), ink: bright ? "#16120a" : "#ffffff", back: hex(oklch(0.975, 0.012, h)), radius: [6, 12, 18, 40][Math.floor(Math.random() * 4)], move: MOVES[Math.floor(Math.random() * 5)][0], glow: Math.random() < 0.6 }; },
  code: (s) => [["CSS", buttonCss(s)], ["HTML", `<button type="button" class="btn">${(s.text || "Button").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</button>`]],
  titleOf: (s) => s.text,
});

// ── Scrollbar ──────────────────────────────────────────────────
export function scrollCss(s, name = ".scroll") {
  const thumb = s.gradient ? `linear-gradient(${safe(s.thumb)}, ${safe(s.thumb2)})` : safe(s.thumb), track = s.track ? safe(s.trackColor) : "transparent", over = hex(mix(read(s.thumb), read("#000000"), 0.18, "oklab"));
  return `${rule({ width: `${s.width}px`, height: `${s.width}px` }, `${name}::-webkit-scrollbar`)}\n\n${rule({ background: track, "border-radius": s.track ? `${s.radius}px` : "" }, `${name}::-webkit-scrollbar-track`)}\n\n${rule({ border: s.gap ? `${s.gap}px solid transparent` : "", "border-radius": `${s.radius}px`, background: s.gap ? `${thumb}${s.gradient ? "" : ""} padding-box` : thumb }, `${name}::-webkit-scrollbar-thumb`).replace(/background: (#\w+) padding-box/, "background: $1;\n  background-clip: padding-box")}${s.gradient ? "" : `\n\n${rule({ "background-color": over }, `${name}::-webkit-scrollbar-thumb:hover`)}`}\n\n/* Firefox */\n@supports not selector(::-webkit-scrollbar) {\n  ${name} {\n    scrollbar-width: ${s.width < 12 ? "thin" : "auto"};\n    scrollbar-color: ${safe(s.thumb)} ${track};\n  }\n}`;
}
const bar = (o) => ({ width: 14, radius: 99, gap: 4, thumb: "#8b7cf6", thumb2: "#f472b6", gradient: false, track: false, trackColor: "#ece9fb", paper: "#ffffff", ...o });
const TALE = ["Every evening at a quarter to seven she climbed the hundred and twelve steps, lit the lamp and wrote one line in the book: wind, sea, ships.", "On quiet days the line was short. On others she needed the margin, and once the back of a letter that had come too late to be answered.", "The lamp has been turning by itself for thirty years now. The book is still there, on the desk by the window, open at a page that says: calm, clear, a red sail far out.", "People who visit turn the pages with one finger, as if the ink could still be wet."];
const BOATS = ["Anna", "Blue Heron", "Curlew", "Dolores", "Evening Star", "Fulmar", "Gannet", "Halcyon", "Isolde", "Juno", "Kittiwake", "Lady Jane"];
/** A box to scroll. Where scrollbars lie over the page and hide, one is drawn that looks and moves like it would on a computer. */
const styles = () => CSS.supports("selector(::-webkit-scrollbar)");
function Scroller({ s, onDrawn, children, ...rest }) {
  const box = useRef(null), [at, setAt] = useState(null);
  useEffect(() => {
    const e = box.current;
    const see = () => {
      const hidden = e.offsetWidth - e.clientWidth < 4;
      setAt(hidden && e.scrollHeight > e.clientHeight ? { top: e.scrollTop / e.scrollHeight, tall: e.clientHeight / e.scrollHeight, left: e.scrollLeft / e.scrollWidth, wide: e.clientWidth / e.scrollWidth } : null);
      onDrawn?.(hidden);
    };
    see();
    const o = new ResizeObserver(see);
    o.observe(e);
    e.addEventListener("scroll", see, { passive: true });
    return () => { o.disconnect(); e.removeEventListener("scroll", see); };
  }, [s.width, s.gap, onDrawn]);
  const thumb = { borderRadius: Math.max(0, s.radius - s.gap), background: s.gradient ? `linear-gradient(${safe(s.thumb)}, ${safe(s.thumb2)})` : safe(s.thumb) }, track = { borderRadius: s.radius, background: s.track ? safe(s.trackColor) : "transparent" }, both = at && at.wide < 0.995 ? s.width : 0;
  return (
    <div className="ds-scrollbox" style={at ? { "--bar": `${s.width}px` } : undefined}>
      <div ref={box} className="ds-scroll" tabIndex={0} role="region" style={{ background: safe(s.paper), color: inkOn(read(s.paper)), ...(at && !styles() ? { scrollbarWidth: "none" } : {}) }} {...rest}>{children}</div>
      {at && <i aria-hidden data-drawn style={{ top: 0, right: 0, bottom: both, width: s.width, ...track }}><i style={{ left: s.gap, right: s.gap, top: `calc(${at.top * 100}% + ${s.gap}px)`, height: `calc(${at.tall * 100}% - ${2 * s.gap}px)`, ...thumb }} /></i>}
      {both > 0 && <i aria-hidden data-drawn style={{ left: 0, bottom: 0, right: s.width, height: s.width, ...track }}><i style={{ top: s.gap, bottom: s.gap, left: `calc(${at.left * 100}% + ${s.gap}px)`, width: `calc(${at.wide * 100}% - ${2 * s.gap}px)`, ...thumb }} /></i>}
    </div>
  );
}
function Scrolls({ s }) {
  const [drawn, setDrawn] = useState(false);
  return (
    <div className="ds-scrolls">
      {/* the site hides every scrollbar: these boxes have to ask for their own back */}
      <style>{`.ds-scroll { scrollbar-width: auto; } .ds-scroll::-webkit-scrollbar { display: block; }\n${scrollCss(s, ".ds-scroll")}`}</style>
      <Scroller s={s} onDrawn={setDrawn} data-out aria-label="A box to scroll"><div><h3>The lighthouse keeper</h3>{TALE.map((t) => <p key={t}>{t}</p>)}<pre>wind 4, sea 3, ships 7, one red sail, one white, five grey, and a heron on the pier</pre></div></Scroller>
      <Scroller s={s} aria-label="A list to scroll"><ul>{BOATS.map((b) => <li key={b}><i aria-hidden>{b[0]}</i>{b}</li>)}</ul></Scroller>
      {drawn && <p>{styles() ? "This device hides its scrollbars, so these are drawn. On a computer yours look like this." : "Firefox keeps its own bar and takes only the colours. These are drawn, as Chrome, Edge and Safari show them."}</p>}
    </div>
  );
}
export const scrollbarStyle = studio({
  start: bar({}),
  hint: "Scroll in the box", hintAt: "under",
  presets: [["Pill", bar({})], ["Slim", bar({ width: 8, gap: 2, thumb: "#94a3b8" })], ["Candy", bar({ width: 18, gap: 3, gradient: true, thumb: "#f97316", thumb2: "#ec4899", track: true, trackColor: "#fff0ea" })], ["Dark", bar({ width: 14, gap: 4, thumb: "#4b4b5e", paper: "#15151c", track: true, trackColor: "#1f1f29" })], ["Blocky", bar({ width: 20, radius: 0, gap: 0, thumb: "#111111", track: true, trackColor: "#e5e5e5" })]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, background: s.paper }}><i style={{ position: "absolute", right: 10, top: 8, bottom: 8, width: s.width, borderRadius: Math.min(s.radius, 20), background: s.track ? s.trackColor : "none" }}><i style={{ position: "absolute", left: s.gap, right: s.gap, top: s.gap, height: 22, borderRadius: Math.min(s.radius, 20), background: s.gradient ? `linear-gradient(${s.thumb}, ${s.thumb2})` : s.thumb }} /></i></span>,
  Stage: Scrolls,
  fields: (s) => [
    { id: "width", label: "Width", type: "slider", min: 4, max: 28, unit: " px" }, { id: "gap", label: "Room around it", type: "slider", min: 0, max: Math.max(1, Math.floor(s.width / 2) - 1), unit: " px" }, { id: "radius", label: "Corners", type: "slider", min: 0, max: 99, unit: " px" },
    { id: "thumb", label: "Colour", type: "color" }, ...(s.gradient ? [{ id: "thumb2", label: "To", type: "color" }] : [{ id: "paper", label: "Page", type: "color" }]), { id: "gradient", label: "Two colours", type: "switch" }, { id: "track", label: "Show the track", type: "switch" }, ...(s.track ? [{ id: "trackColor", label: "Track", type: "color", wide: true }] : []),
  ],
  code: (s) => [["CSS", scrollCss(s)], ["Whole page", scrollCss(s, "html")]],
  note: "Chrome, Edge and Safari show all of it. Firefox knows two widths and two colours. Phones hide scrollbars.",
});
