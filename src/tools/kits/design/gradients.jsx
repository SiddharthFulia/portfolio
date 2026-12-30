// Colours that flow: mixing two, gradients, a mesh of them, and words filled with one.
import { useRef } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import Pick from "../../parts/Pick";
import { canvas, toBlob } from "../../parts/pictures.js";
import { radioKeys } from "../../parts/radioKeys.js";
import { problem } from "../../problem.js";
import { hex, inkOn, mix, nearestNames, oklch, readColor, safe, write } from "./color.js";
import { Dial, Handle, between, follow, round } from "./drag";
import { CHECKS, Strip } from "./pick";
import { GoOn, Group, Rows, rule, studio, styled, tailwind, withColor } from "./studio";

const GREY = readColor("#808080"), read = (t) => readColor(t) ?? GREY;
const rad = Math.PI / 180;

// ── Mix ────────────────────────────────────────────────────────
const WAYS = [["oklab", "OKLab", "even to the eye"], ["oklch", "OKLCH", "stays vivid, goes round the wheel"], ["srgb", "RGB", "as most programs mix"], ["linear", "Light", "as two lamps mix"], ["lab", "Lab", "the older even space"], ["hsl", "HSL", "round the wheel, uneven"]];
const NAME = { linear: "srgb-linear" };
const mixed = (s, t, space = s.space) => mix(read(s.a), read(s.b), t, space);
export const mixColors = studio({
  start: { a: "#2563eb", b: "#facc15", at: 50, space: "oklch", steps: 7 },
  allow: { space: WAYS.map((w) => w[0]), steps: [3, 12] },
  hint: "Pull the knob", hintAt: { bottom: "4.8rem" },
  Stage: ({ s, set }) => {
    const now = hex(mixed(s, s.at / 100)), ink = inkOn(read(now));
    return (
      <div className="ds-mix" style={{ background: now, color: ink }} data-out>
        <p><b>{now}</b><span>{round(100 - s.at)}% {safe(s.a)}, {round(s.at)}% {safe(s.b)}, close to {nearestNames(read(now), 1)[0][0]}</span></p>
        <Strip label="How much of the second colour" text={`${round(s.at)}%`} at={s.at} dot={now} onMove={(x) => set({ at: round(x) })} background={`linear-gradient(to right, ${Array.from({ length: 33 }, (_, i) => hex(mixed(s, i / 32))).join(", ")}), ${CHECKS}`} />
      </div>
    );
  },
  Under: ({ s, set }) => (
    <Group title="The same two colours, six ways">
      <div className="ds-ways" role="radiogroup" aria-label="Way to mix" onKeyDown={radioKeys}>{WAYS.map(([k, label, about]) => (
        <Button key={k} variant="bare" role="radio" aria-checked={s.space === k} tabIndex={s.space === k ? 0 : -1} onClick={() => set({ space: k })}>
          <span><b>{label}</b><small>{about}</small></span>
          <i aria-hidden>{Array.from({ length: s.steps }, (_, i) => <em key={i} style={{ background: hex(mixed(s, i / (s.steps - 1), k)) }} />)}</i>
        </Button>
      ))}</div>
      <GoOn links={withColor(hex(mixed(s, s.at / 100)).slice(0, 7)).slice(0, 3)} />
    </Group>
  ),
  Controls: ({ s, set }) => (
    <>
      <Fields values={s} onChange={set} fields={[{ id: "a", label: "First", type: "color" }, { id: "b", label: "Second", type: "color" }, { id: "at", label: "Of the second", type: "slider", min: 0, max: 100, unit: "%" }, { id: "steps", label: "Steps between them", type: "slider", min: 3, max: 12 }]} />
      {(!readColor(s.a) || !readColor(s.b)) && <Note kind="error">Write both colours like #2563eb or rgb(37 99 235).</Note>}
      <Rows list={["hex", "rgb", "oklch"].map((k) => [k.toUpperCase(), write(mixed(s, s.at / 100), k)])} />
    </>
  ),
  code: (s) => [["CSS", `color: color-mix(in ${NAME[s.space] ?? s.space}, ${write(read(s.a))}, ${write(read(s.b))} ${round(s.at)}%);`], ["Fixed value", `color: ${hex(mixed(s, s.at / 100))};`], ["All steps", Array.from({ length: s.steps }, (_, i) => hex(mixed(s, i / (s.steps - 1)))).join("\n")]],
  surprise: () => { const h = Math.random() * 360; return { a: hex(oklch(0.55, 0.2, h)), b: hex(oklch(0.82, 0.16, h + 60 + Math.random() * 200)), at: 50 }; },
  titleOf: (s) => `${s.a} and ${s.b}`,
});

// ── Gradient ───────────────────────────────────────────────────
const sorted = (s) => [...s.stops].sort((a, b) => a.at - b.at);
const SPACE = { srgb: "", oklab: " in oklab", oklch: " in oklch" };
export function gradientCss(s, modern = true) {
  const how = modern ? SPACE[s.space] : "", list = (modern || s.space === "srgb" ? sorted(s) : dense(s)).map((x) => `${write(read(x.color))} ${round(x.at, 1)}%`).join(", "), re = s.again ? "repeating-" : "";
  if (s.kind === "linear") return `${re}linear-gradient(${s.angle}deg${how}, ${list})`;
  if (s.kind === "radial") return `${re}radial-gradient(circle at ${round(s.x)}% ${round(s.y)}%${how}, ${list})`;
  return `${re}conic-gradient(from ${s.angle}deg at ${round(s.x)}% ${round(s.y)}%${how}, ${list})`;
}
/** Enough stops in plain RGB to look like the other spaces: for pictures, SVG and older browsers. */
function dense(s, n = 8) {
  const list = sorted(s), clear = (p) => read(p.color).a === 0;
  // a fully see-through stop has the colour of its neighbour, or a dark edge would show where nothing is mixed in
  const own = (p, by) => hex(by && clear(p) ? { ...read(by.color), a: 0 } : read(p.color));
  return list.flatMap((a, i) => {
    const b = list[i + 1];
    if (!b) return [{ color: own(a, list[i - 1]), at: a.at }];
    const steps = Array.from({ length: n }, (_, k) => ({ color: k ? hex(mix(read(a.color), read(b.color), k / n, s.space)) : own(a, b), at: a.at + ((b.at - a.at) * k) / n }));
    return clear(b) && i + 2 < list.length ? [...steps, { color: own(b, a), at: b.at }] : steps;
  });
}
/** The stops a picture or an SVG needs: closer together where another space mixes, and where a colour is see-through (CSS weighs that in). */
const plain = (s, n) => (s.space === "srgb" && s.stops.every((p) => (read(p.color).a ?? 1) === 1) ? sorted(s).map((p) => ({ ...p, color: hex(read(p.color)) })) : dense(s, n));
/** The part of a list of stops from 0 to `end`; what repeats does so every `span`. A stop outside is cut at the edge, with the colour it has there. */
function cut(list, end, span) {
  if (span) { const times = []; for (let k = Math.floor(-list[0].at / span) - 1; list[0].at + k * span < end; k++) times.push(k); list = times.flatMap((k) => list.map((p) => ({ ...p, at: p.at + k * span }))); }
  const at = (p, q, x) => ({ at: x, color: hex(mix(read(p.color), read(q.color), (x - p.at) / (q.at - p.at), "srgb")) });
  return list.flatMap((p, i) => {
    if (p.at >= 0 && p.at <= end) return [p];
    const next = list[i + 1], last = list[i - 1];
    return p.at < 0 && next?.at > 0 ? [at(p, next, 0)] : p.at > end && last?.at < end ? [at(last, p, end)] : [];
  });
}
const spanOf = (s) => { const l = sorted(s), span = l.at(-1).at - l[0].at; return s.again && span > 0.5 ? span : 0; };
function draw(s, w, h) {
  const c = canvas(w, h), x = c.getContext("2d"), a = s.angle * rad, cx = (s.x / 100) * w, cy = (s.y / 100) * h;
  let g;
  if (s.kind === "linear") { const half = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2, dx = Math.sin(a) * half, dy = -Math.cos(a) * half; g = x.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy); }
  else if (s.kind === "radial") g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)));
  else g = x.createConicGradient(a - Math.PI / 2, cx, cy);
  for (const p of cut(plain(s, 16), 100, spanOf(s))) g.addColorStop(between(p.at / 100, 0, 1), p.color);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}
function gradientSvg(s) {
  // SVG repeats the whole line, CSS the part between the first and the last stop: the line is made as long as that part,
  // and written finer, because a small mistake adds up from one repeat to the next
  const span = spanOf(s), fine = span ? 3 : 1, long = (span || 100) / 100, list = span ? cut(plain(s), span, span).map((p) => ({ ...p, at: p.at / long })) : plain(s);
  const stops = list.map((p) => { const c = read(p.color); return `      <stop offset="${round(p.at, fine)}%" stop-color="${hex({ ...c, a: 1 })}"${c.a < 1 ? ` stop-opacity="${round(c.a, 2)}"` : ""}/>`; }).join("\n");
  const W = 1200, H = 800, a = s.angle * rad, half = (Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a))) / 2, dx = Math.sin(a) * half, dy = -Math.cos(a) * half, cx = (s.x / 100) * W, cy = (s.y / 100) * H, again = span ? ' spreadMethod="repeat"' : "", x1 = W / 2 - dx, y1 = H / 2 - dy;
  const el = s.kind === "linear" ? `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${round(x1, fine)}" y1="${round(y1, fine)}" x2="${round(x1 + 2 * dx * long, fine)}" y2="${round(y1 + 2 * dy * long, fine)}"${again}>` : `<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${round(cx, 1)}" cy="${round(cy, 1)}" r="${round(Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * long, fine)}"${again}>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">\n  <defs>\n    ${el}\n${stops}\n    </${s.kind}Gradient>\n  </defs>\n  <rect width="${W}" height="${H}" fill="url(#g)"/>\n</svg>`;
}
const stop = (color, at) => ({ color, at });
const flow = (list, more) => ({ stops: list.map((c, i) => stop(c, round((i / (list.length - 1)) * 100))), at: 0, kind: "linear", angle: 135, x: 50, y: 50, space: "oklab", again: false, ...more });

/** The strip with the stops of a gradient: press the strip for a new one, double click a stop to drop it. */
export function Stops({ s, set, space }) {
  const list = s.stops, at = Math.min(s.at, list.length - 1), box = useRef(null);
  const put = (stops, on = at) => set({ stops, at: on });
  const colorAt = (p) => { const l = sorted(s); const b = l.findIndex((x) => x.at >= p); return b <= 0 ? l[b < 0 ? l.length - 1 : 0].color : hex(mix(read(l[b - 1].color), read(l[b].color), (p - l[b - 1].at) / (l[b].at - l[b - 1].at || 1), space)); };
  const add = (p) => list.length < 12 && put([...list, stop(colorAt(p), round(p))], list.length);
  return (
    <div ref={box} className="ds-strip ds-stops" style={{ background: `linear-gradient(to right, ${(space === "srgb" ? sorted(s) : dense({ ...s, space })).map((x) => `${hex(read(x.color))} ${x.at}%`).join(", ")}), ${CHECKS}` }}
      onPointerDown={(e) => { const r = box.current.getBoundingClientRect(); const p = between(((e.clientX - r.left) / r.width) * 100, 0, 100); if (list.length < 12) { add(p); const n = list.length, c = colorAt(p); follow(e, (m) => put([...list, stop(c, round(between(((m.clientX - r.left) / r.width) * 100, 0, 100)))], n)); } }}>
      {list.map((x, i) => <Handle key={i} role="slider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={round(x.at)} label={`Stop ${i + 1}, ${x.color}`} title={undefined} on={i === at} x={x.at} y={50} style={{ "--dot": safe(x.color) }} onPick={() => i !== at && set({ at: i })} onRemove={list.length > 2 ? () => put(list.filter((_, k) => k !== i), 0) : undefined} onMove={(p) => put(list.map((o, k) => (k === i ? { ...o, at: round(between(p, 0, 100)) } : o)), i)} />)}
    </div>
  );
}
export const StopFields = ({ s, set }) => {
  const at = Math.min(s.at, s.stops.length - 1), x = s.stops[at];
  return (
    <Group title={`Stop ${at + 1}`} end={s.stops.length > 2 && <Button variant="subtle" onClick={() => set({ stops: s.stops.filter((_, i) => i !== at), at: 0 })} icon={<X size={16} aria-hidden />}>Remove</Button>}>
      <Fields values={x} onChange={(v) => set({ stops: s.stops.map((o, i) => (i === at ? { color: v.color, at: Number.isFinite(Number(v.at)) ? between(Number(v.at), 0, 100) : o.at } : o)) })} fields={[{ id: "color", label: "Colour", type: "color" }, { id: "at", label: "Place", type: "number", unit: "%" }]} />
    </Group>
  );
};

export const gradientMaker = studio({
  allow: { kind: ["linear", "radial", "conic"], angle: [0, 359], at: [0, 2] },
  start: flow(["#ff5f6d", "#ffc371"], { stops: [stop("#ff4d6d", 0), stop("#ff9e5e", 48), stop("#ffe38a", 100)] }),
  hint: "Pull the knob, or press the strip", hintAt: { bottom: "auto", top: "0.9rem" },
  presets: [["Peach", flow(["#ff4d6d", "#ff9e5e", "#ffe38a"])], ["Lagoon", flow(["#0b3c5d", "#1f9e9e", "#b8f2c9"], { angle: 160 })], ["Berry", flow(["#3a0ca3", "#b5179e", "#ff7096"], { angle: 45 })], ["Halo", flow(["#fff3d6", "#ffb35c", "#c2410c"], { kind: "radial", x: 50, y: 0 })], ["Wheel", flow(["#ff3b30", "#ffcc00", "#34c759", "#0a84ff", "#af52de", "#ff3b30"], { kind: "conic", angle: 0, space: "srgb" })], ["Rings", { ...flow(["#14213d", "#fca311"], { kind: "radial", again: true, space: "srgb" }), stops: [stop("#14213d", 0), stop("#14213d", 4), stop("#fca311", 4), stop("#fca311", 8)] }], ["Night", flow(["#0b1026", "#312e81", "#7c3aed", "#fda4af"], { angle: 200 })]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, background: gradientCss(s) }} />,
  Stage: ({ s, set }) => {
    const linear = s.kind === "linear", r = 36;
    return (
      <div className="ds-grad">
        <div data-out className="ds-ease" style={{ background: `${gradientCss(s)}, ${CHECKS}` }}>
          {!linear && <Handle label={`Middle, ${round(s.x)}% ${round(s.y)}%`} x={s.x} y={s.y} style={{ "--dot": safe(sorted(s)[0].color) }} onMove={(x, y) => set({ x: round(between(x, 0, 100)), y: round(between(y, 0, 100)) })} />}
          {s.kind !== "radial" && <div className="ds-turn" style={{ left: linear ? "50%" : `${s.x}%`, top: linear ? "50%" : `${s.y}%` }}><i aria-hidden style={{ rotate: `${s.angle}deg` }} /><Turn value={s.angle} r={r} onChange={(angle) => set({ angle })} /></div>}
        </div>
        <Stops s={s} set={set} space={s.space} />
      </div>
    );
  },
  Controls: ({ s, set }) => (
    <>
      <Fields values={s} onChange={set} fields={[{ id: "kind", label: "Shape", type: "choice", options: [["linear", "Straight"], ["radial", "Round"], ["conic", "Wheel"]] }]} />
      {s.kind !== "radial" && <div className="ds-row" style={{ gap: "1rem" }}><Dial value={s.angle} onChange={(angle) => set({ angle })} /><Pick className="flex-1" cell={52} label="Angle" options={[0, 45, 90, 135, 180, 270].map((a) => [a, `${a}°`])} value={s.angle} onChange={(angle) => set({ angle })} /></div>}
      <StopFields s={s} set={set} />
    </>
  ),
  fields: [{ id: "space", label: "Mixed in", type: "choice", options: [["oklab", "OKLab"], ["oklch", "OKLCH"], ["srgb", "RGB"]], hint: "OKLab has no grey middle. OKLCH goes round the wheel. RGB is what older programs do." }, { id: "again", label: "Repeat it", type: "switch", hint: "Works when the last stop is before 100%." }],
  surprise: (s) => { const h = Math.random() * 360, n = 2 + Math.floor(Math.random() * 3), d = 25 + Math.random() * 60; return flow(Array.from({ length: n }, (_, i) => hex(oklch(0.42 + (0.46 * i) / (n - 1), 0.17, h + d * i))), { kind: s.kind, angle: Math.floor(Math.random() * 24) * 15, x: s.x, y: s.y }); },
  code: (s) => { if (s.stops.some((x) => !readColor(x.color))) problem("One of the colours is not finished. Write it like #ff8800."); const plain = s.space === "srgb"; return [["CSS", `${plain ? "" : `background: ${gradientCss(s, false)}; /* older browsers */\n`}background: ${gradientCss(s)};`], ["Tailwind", tailwind({ background: gradientCss(s) })], ...(s.kind === "conic" ? [] : [["SVG", gradientSvg(s)]])]; },
  saves: (s) => [["PNG", "gradient.png", () => toBlob(draw(s, 1920, 1200))], ...(s.kind === "conic" ? [] : [["SVG", "gradient.svg", async () => new Blob([gradientSvg(s)], { type: "image/svg+xml" })]])],
  titleOf: (s) => s.stops.map((x) => x.color).join(" "),
});
/** The knob on the stage that turns the gradient. */
function Turn({ value, r, onChange }) {
  const at = (m, el) => { const b = el.getBoundingClientRect(), a = (Math.atan2(m.clientX - b.left - b.width / 2, b.top + b.height / 2 - m.clientY) * 180) / Math.PI, v = (Math.round(a) + 360) % 360, near = Math.round(v / 45) * 45; return !m.shiftKey && Math.abs(v - near) < 4 ? near % 360 : v; };
  return <Button variant="bare" className="ds-handle" aria-label={`Angle ${value} degrees`} style={{ left: `calc(50% + ${Math.sin(value * rad) * r}cqmin)`, top: `calc(50% - ${Math.cos(value * rad) * r}cqmin)` }} onPointerDown={(e) => { e.stopPropagation(); const box = e.currentTarget.parentElement; follow(e, (m) => onChange(at(m, box))); }} onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); onChange((value + d * (e.shiftKey ? 15 : 1) + 360) % 360); } }}><i aria-hidden /></Button>;
}

// ── Mesh ───────────────────────────────────────────────────────
const spot = (x, y, color, size = 55) => ({ x, y, color, size });
const EASE = [[0, 1], [0.25, 0.78], [0.5, 0.4], [0.75, 0.11], [1, 0]]; // strength on the way out: soft at both ends
const faded = (color, a) => { const c = read(color); return write({ ...c, a: round((c.a ?? 1) * a, 3) }, "rgb"); };
export const meshCss = (s) => ({ "background-color": write(read(s.back)), "background-image": s.spots.map((p) => `radial-gradient(circle at ${round(p.x)}% ${round(p.y)}%, ${EASE.map(([t, a]) => `${faded(p.color, a)} ${round(t * p.size, 1)}%`).join(", ")})`).join(",\n    ") });
function drawMesh(s, w, h) {
  const c = canvas(w, h), x = c.getContext("2d");
  x.fillStyle = hex(read(s.back)); x.fillRect(0, 0, w, h);
  for (const p of [...s.spots].reverse()) {
    const cx = (p.x / 100) * w, cy = (p.y / 100) * h, r = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * (p.size / 100), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    EASE.forEach(([t, a]) => g.addColorStop(t, faded(p.color, a))); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  return c;
}
export const meshGradient = studio({
  allow: { at: [0, 3] },
  start: { back: "#fff1e6", at: 0, spots: [spot(18, 22, "#ff7eb3", 58), spot(82, 14, "#ffc75f", 52), spot(74, 78, "#7a5cff", 60), spot(22, 86, "#3ec6e0", 52)] },
  hint: "Pull the colours around",
  presets: [
    ["Candy", { back: "#fff1e6", at: 0, spots: [spot(18, 22, "#ff7eb3", 58), spot(82, 14, "#ffc75f", 52), spot(74, 78, "#7a5cff", 60), spot(22, 86, "#3ec6e0", 52)] }],
    ["Aurora", { back: "#07131f", at: 0, spots: [spot(20, 80, "#0ea5a4", 62), spot(55, 30, "#22c55e", 44), spot(85, 60, "#6d28d9", 58), spot(8, 12, "#0c4a6e", 60)] }],
    ["Apricot", { back: "#ffe8d6", at: 0, spots: [spot(12, 90, "#ff5d5d", 60), spot(88, 82, "#ffb703", 56), spot(60, 8, "#ffd6e0", 60)] }],
    ["Deep", { back: "#0b0b1a", at: 0, spots: [spot(78, 20, "#f43f5e", 48), spot(24, 30, "#4f46e5", 56), spot(50, 96, "#0891b2", 52), spot(96, 88, "#7c3aed", 44)] }],
    ["Mist", { back: "#eef2f5", at: 0, spots: [spot(20, 16, "#c7d8e8", 60), spot(80, 30, "#e6d5e8", 56), spot(48, 92, "#d3e8dc", 60)] }],
  ],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, ...styled(meshCss(s)) }} />,
  Stage: ({ s, set }) => (
    <div className="ds-ease" data-out style={{ position: "absolute", inset: 0, ...styled(meshCss(s)) }}>
      {s.spots.map((p, i) => <Handle key={i} label={`Colour ${i + 1}, ${p.color}`} on={i === s.at} x={p.x} y={p.y} style={{ "--dot": safe(p.color) }} onPick={() => i !== s.at && set({ at: i })} onRemove={s.spots.length > 1 ? () => set({ spots: s.spots.filter((_, k) => k !== i), at: 0 }) : undefined} onMove={(x, y) => set({ at: i, spots: s.spots.map((o, k) => (k === i ? { ...o, x: round(between(x, 0, 100)), y: round(between(y, 0, 100)) } : o)) })} />)}
    </div>
  ),
  Controls: ({ s, set }) => {
    const at = Math.min(s.at, s.spots.length - 1), p = s.spots[at];
    return (
      <>
        <Group title="Colours" end={<Button variant="subtle" disabled={s.spots.length > 7} onClick={() => set({ spots: [...s.spots, spot(round(20 + Math.random() * 60), round(20 + Math.random() * 60), hex(oklch(0.75, 0.16, Math.random() * 360)), 45)], at: s.spots.length })} icon={<Plus size={16} aria-hidden />}>Add</Button>}>
          <div className="ds-row">{s.spots.map((o, i) => <Button key={i} variant="bare" className="ds-dotpick" aria-pressed={i === at} aria-label={`Choose colour ${i + 1}, ${o.color}`} style={{ background: safe(o.color) }} onClick={() => set({ at: i })} />)}</div>
          <Fields values={p} onChange={(v) => set({ spots: s.spots.map((o, i) => (i === at ? v : o)) })} fields={[{ id: "color", label: `Colour ${at + 1}`, type: "color", wide: true }, { id: "size", label: "How far it reaches", type: "slider", min: 10, max: 100, unit: "%" }]} />
          {s.spots.length > 1 && <Button className="!min-h-[44px]" onClick={() => set({ spots: s.spots.filter((_, i) => i !== at), at: 0 })} icon={<X size={16} aria-hidden />}>Remove colour {at + 1}</Button>}
        </Group>
      </>
    );
  },
  fields: [{ id: "back", label: "Under all of them", type: "color", wide: true }],
  surprise: () => { const h = Math.random() * 360, dark = Math.random() < 0.35, n = 3 + Math.floor(Math.random() * 3); return { at: 0, back: hex(oklch(dark ? 0.16 : 0.95, 0.03, h)), spots: Array.from({ length: n }, (_, i) => spot(round(8 + ((i * 41 + Math.random() * 30) % 84)), round(8 + ((i * 67 + Math.random() * 30) % 84)), hex(oklch(dark ? 0.6 : 0.8, 0.15, h + i * (30 + Math.random() * 40))), round(42 + Math.random() * 24))) }; },
  code: (s) => [["CSS", rule(meshCss(s), ".mesh").replace("background-image: ", "background-image:\n    ")], ["Tailwind", tailwind(meshCss(s))]],
  saves: (s) => [["PNG", "mesh.png", () => toBlob(drawMesh(s, 2400, 1500))]],
  titleOf: (s) => s.spots.map((p) => p.color).join(" "),
});

// ── Words ──────────────────────────────────────────────────────
const FACES = [["Work Sans, system-ui, sans-serif", "Sans"], ["Instrument Serif, Georgia, serif", "Serif"], ["Geist Mono, Consolas, monospace", "Mono"], ["Impact, Haettenschweiler, sans-serif", "Heavy"]];
const textCss = (s) => {
  const list = sorted(s).map((x) => `${write(read(x.color))} ${round(x.at)}%`), turn = s.moves ? [...sorted(s), ...sorted(s).slice(0, -1).reverse()].map((x, i, l) => `${write(read(x.color))} ${round((i / (l.length - 1)) * 100)}%`) : list;
  // a flowing one goes from left to right: any other direction shows a seam where the strip starts again
  // not the short `background`: whenever that one is written anew it takes the cut to the letters away again
  return { "background-image": `linear-gradient(${s.moves ? 90 : s.angle}deg, ${turn.join(", ")})`, ...(s.moves ? { "background-size": "200% 100%" } : {}), "-webkit-background-clip": "text", "background-clip": "text", color: "transparent", ...(s.moves ? { animation: `flow ${s.seconds}s linear infinite` } : {}) };
};
const FLOW = "@keyframes flow {\n  to { background-position: -200% 0; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .title { animation: none; }\n}";
export const gradientText = studio({
  allow: { at: [0, 2], angle: [0, 359], face: FACES.map((f) => f[0]), kind: ["linear"] },
  start: { text: "Make it shine", face: FACES[0][0], size: 96, back: "#0f0f16", moves: false, seconds: 6, ...flow(["#f6b23c", "#f43f5e", "#d946ef"], { angle: 100 }) },
  presets: [["Ember", { ...flow(["#f6b23c", "#f43f5e", "#d946ef"], { angle: 100 }), back: "#0f0f16" }], ["Sea", { ...flow(["#0ea5e9", "#22d3ee", "#a7f3d0"], { angle: 90 }), back: "#0b1622" }], ["Metal", { ...flow(["#6b7280", "#f3f4f6", "#9ca3af", "#e5e7eb", "#4b5563"], { angle: 170 }), back: "#111114" }], ["Ink", { ...flow(["#1e1b4b", "#7c3aed"], { angle: 90 }), back: "#faf7ff" }], ["Gold", { ...flow(["#7c4a03", "#f4d27a", "#b7791f", "#fdf0c0", "#8a5a0b"], { angle: 100 }), back: "#17120a", face: FACES[1][0] }]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: s.back }}><b style={{ fontFamily: s.face, fontSize: 30, lineHeight: 1.1, ...styled(textCss({ ...s, moves: false })) }}>Aa</b></span>,
  Stage: ({ s }) => (
    <div className="ds-ease" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: "1rem", background: safe(s.back) }}>
      <style>{"@keyframes flow { to { background-position: -200% 0; } } @media (prefers-reduced-motion: reduce) { [data-out] { animation: none !important; } }"}</style>
      <p data-out style={{ maxWidth: "100%", paddingBlock: "0.08em", textAlign: "center", overflowWrap: "anywhere", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em", fontFamily: s.face, fontSize: `min(${s.size}px, 16cqw)`, ...styled(textCss(s)) }}>{s.text || "Your words"}</p>
    </div>
  ),
  Controls: ({ s, set }) => (
    <>
      <Fields values={s} onChange={set} fields={[{ id: "text", label: "Words", type: "text", wide: true }, { id: "face", label: "Letters", type: "choice", options: FACES }]} />
      <Group title="Colours"><Stops s={s} set={set} space="srgb" /><StopFields s={s} set={set} /></Group>
      <div className="ds-row" style={{ gap: "1rem" }}>{!s.moves && <Dial value={s.angle} onChange={(angle) => set({ angle })} />}<p className="tl-hint" style={{ flex: 1 }}>Press the strip for one more colour.{s.moves && " Flowing colours always run from left to right."}</p></div>
    </>
  ),
  fields: [{ id: "size", label: "Size", type: "slider", min: 24, max: 160, unit: " px" }, { id: "back", label: "Page behind it", type: "color", wide: true }, { id: "moves", label: "Let it flow", type: "switch" }, { id: "seconds", label: "One round takes", type: "slider", min: 2, max: 20, unit: " s", when: (v) => v.moves }],
  code: (s) => [["CSS", `${rule(textCss(s), ".title")}${s.moves ? `\n\n${FLOW}` : ""}`], ["Tailwind", `${tailwind({ "background-image": textCss(s)["background-image"] })} bg-clip-text text-transparent`]].slice(0, s.moves ? 1 : 2),
  note: "Every stop needs enough contrast to the page: check the weakest one. Selected words need a colour of their own, for example ::selection { color: #000 }.",
  titleOf: (s) => s.text,
});
