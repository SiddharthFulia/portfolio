// Sizes of real things: paper, screens, the safe part of a phone, and the golden ratio over a picture.
import { useState } from "react";
import { Button } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem.js";
import { Handle, between, round, useSize } from "./drag";
import { PAPER, PHONES, pixels, screenOf } from "./measures.js";
import { sceneUrl } from "./scene.js";
import { Rows, rule, studio, openPicture } from "./studio";

const num = (v) => { const n = Number(String(v).trim().replace(",", ".")); return String(v).trim() !== "" && Number.isFinite(n) && n > 0 ? n : null; };

// ── Paper ──────────────────────────────────────────────────────
const sheetOf = (s) => { const list = PAPER[s.group][1], i = Math.min(s.at, list.length - 1), [name, a, b] = list[i]; return { name, w: s.lying ? b : a, h: s.lying ? a : b, i, list }; };
const SHEET = ["#ff8a5c", "#ffb84d", "#f7d154", "#9ad16a", "#4ecb9d", "#45b5e8", "#6d8cff", "#9d7bff", "#d678e8", "#f277b0", "#ff7a8a"];
export const paperSizes = studio({
  allow: { group: Object.keys(PAPER), at: [0, 10] },
  start: { group: "a", at: 4, lying: false, dpi: "300", bleed: 3 },
  tall: true, hint: "Press a sheet", hintAt: { left: "auto", right: "0.9rem", translate: "none" },
  Stage: ({ s, set }) => {
    const [ref, W, H] = useSize(), { list, i } = sheetOf(s), dims = list.map(([, a, b]) => (s.lying ? [b, a] : [a, b])), most = [Math.max(...dims.map((d) => d[0])), Math.max(...dims.map((d) => d[1]))], k = Math.min(W / most[0], H / most[1]);
    return (
      <div ref={ref} className="ds-paper">
        {W > 0 && <div style={{ width: most[0] * k, height: most[1] * k }}>
          {list.map(([name], n) => { const [w, h] = dims[n], small = Math.min(w, h) * k < 44; const look = { "data-sheet": "", style: { width: w * k, height: h * k, zIndex: n + 1, background: n === i ? SHEET[n % 11] : `color-mix(in oklab, ${SHEET[n % 11]} 32%, var(--surface-1))`, color: n === i ? "#17130d" : "var(--text-1)" }, onClick: () => set({ at: n }) };
            // one too small to be pressed is only drawn: the list beside it has them all
            return small ? <i key={name} aria-hidden data-on={n === i || undefined} {...look} /> : <Button key={name} variant="bare" aria-pressed={n === i} aria-label={`${name}, ${dims[n][0]} by ${dims[n][1]} millimetres`} {...look}><span>{name}</span></Button>; })}
        </div>}
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const { name, w, h, list, i } = sheetOf(s), dpi = Number(s.dpi), px = (mm) => Math.round(pixels(mm, dpi)), all = [w + 2 * s.bleed, h + 2 * s.bleed];
    return (
      <>
        <Fields values={{ ...s, at: String(i) }} onChange={(v) => set({ group: v.group, at: v.group === s.group ? Number(v.at) : Math.min(4, PAPER[v.group][1].length - 1) })} fields={[{ id: "group", label: "Kind", type: "choice", options: Object.entries(PAPER).map(([k, [n]]) => [k, n]) }, { id: "at", label: "Size", type: "choice", options: list.map(([n, a, b], k) => [String(k), `${n}, ${round(a, 1)} × ${round(b, 1)} mm`]) }]} />
        <Rows list={[["mm", `${round(w, 1)} × ${round(h, 1)}`], ["cm", `${round(w / 10, 2)} × ${round(h / 10, 2)}`], ["Inches", `${round(w / 25.4, 2)} × ${round(h / 25.4, 2)}`], ["Points", `${round(pixels(w, 72))} × ${round(pixels(h, 72))}`], [`At ${dpi} dpi`, `${px(w)} × ${px(h)} px`], ...(s.bleed ? [["With bleed", `${px(all[0])} × ${px(all[1])} px`]] : []), ["Ratio", `1 : ${round(Math.max(w, h) / Math.min(w, h), 3)}`]]} />
        <p className="tl-hint">{name} at {dpi} dpi is a picture of {round((px(w) * px(h)) / 1e6, 1)} megapixels.</p>
      </>
    );
  },
  fields: [{ id: "lying", label: "Lying", type: "switch" }, { id: "dpi", label: "Dots per inch", type: "choice", options: [["72", "72"], ["96", "96"], ["150", "150"], ["300", "300"], ["600", "600"]] }, { id: "bleed", label: "Bleed for the cutter", type: "slider", min: 0, max: 10, step: 0.5, unit: " mm" }],
  code: (s) => { const { name, w, h } = sheetOf(s), known = /^(A[3-5]|B[45]|Letter|Legal|Tabloid)$/.test(name) ? (name === "Tabloid" ? "11in 17in" : name) : null; return [["Print CSS", `@page {\n  size: ${known ? `${known}${s.lying ? (name === "Tabloid" ? "" : " landscape") : ""}`.replace(/^11in 17in$/, s.lying ? "17in 11in" : "11in 17in") : `${round(w, 2)}mm ${round(h, 2)}mm`};\n  margin: 15mm;\n}\n\n@media print {\n  .no-print { display: none; }\n  h2, h3 { break-after: avoid; }\n  figure, table { break-inside: avoid; }\n}`], ["Sheet on a page", rule({ width: `${round(w, 2)}mm`, "min-height": `${round(h, 2)}mm`, padding: "15mm", "box-sizing": "border-box", background: "#fff" }, ".sheet")]]; },
  titleOf: (s) => sheetOf(s).name,
});

// ── Pixels per inch ────────────────────────────────────────────
const SCREENS = [["Phone", 1179, 2556, 6.12], ["Tablet", 2420, 1668, 11], ["Laptop 14", 1920, 1200, 14], ["MacBook 14", 3024, 1964, 14.2], ["Monitor 24", 1920, 1080, 24], ["Monitor 27", 2560, 1440, 27], ["4K 27", 3840, 2160, 27], ["Wide 34", 3440, 1440, 34], ["TV 55", 3840, 2160, 55]];
const lens = (ppi) => between(3200 / ppi, 3, 60); // one pixel as it looks 32 times larger on this stage
export const screenPpi = studio({
  start: { w: "2560", h: "1440", inch: "27", w2: "3840", h2: "2160", inch2: "27", two: true },
  hint: "Pull the corner to make it larger",
  presets: SCREENS.map(([n, w, h, i]) => [n, { w: String(w), h: String(h), inch: String(i) }]),
  Thumb: ({ s }) => { const r = s.w / s.h, big = between(18 + s.inch * 0.75, 22, 50); return <i style={{ width: r > 1 ? big : big * r * 1.3, height: r > 1 ? big / r : big * 1.3, borderRadius: 3, border: "2px solid var(--text-1)", background: "rgb(var(--accent-c) / 0.25)" }} />; },
  Stage: ({ s, set }) => {
    const [ref, W, H] = useSize(), a = [num(s.w), num(s.h), num(s.inch)], b = [num(s.w2), num(s.h2), num(s.inch2)], A = a.every(Boolean) ? screenOf(...a) : null, B = s.two && b.every(Boolean) ? screenOf(...b) : null;
    if (!A) return <Note kind="error">Write the width, the height and the size of the screen as numbers above 0.</Note>;
    const most = [Math.max(A.wide, B?.wide ?? 0), Math.max(A.high, B?.high ?? 0)], k = Math.min((W * 0.6) / most[0], (H * 0.82) / most[1]), dots = (one, name, tint) => <figure><i aria-hidden style={{ backgroundSize: `${lens(one.ppi)}px ${lens(one.ppi)}px`, "--c": tint }} /><figcaption>{name}<b>{round(one.ppi, 1)} ppi</b></figcaption></figure>;
    return (
      <div ref={ref} className="ds-screens">
        {W > 0 && <><div className="ds-scr">
          {B && <div aria-hidden data-second style={{ width: B.wide * k, height: B.high * k }} />}
          <div data-out style={{ width: A.wide * k, height: A.high * k }}><span>{round(A.wide * 2.54, 1)} × {round(A.high * 2.54, 1)} cm</span><Handle label={`Diagonal, ${s.inch} inches`} x={100} y={0} step={2} onMove={(x, y) => { const f = between(((x - 0) / 100 + (100 - y) / 100) / 2, 0.2, 4); set({ inch: String(between(round(a[2] * f, 1), 1, 200)) }); }} /></div>
        </div>
        <div className="ds-dots">{dots(A, "First", "#ff8a5c")}{B && dots(B, "Second", "#45b5e8")}</div></>}
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const a = [num(s.w), num(s.h), num(s.inch)], A = a.every(Boolean) ? screenOf(...a) : null, second = !s.two || [num(s.w2), num(s.h2), num(s.inch2)].every(Boolean);
    return (
      <>
        <Fields values={s} onChange={set} fields={[{ id: "w", label: "Pixels across", type: "number", unit: "px" }, { id: "h", label: "Pixels down", type: "number", unit: "px" }, { id: "inch", label: "Diagonal", type: "number", unit: "in" }]} />
        {A && <Rows list={[["Density", `${round(A.ppi, 2)} ppi`], ["Per cm", `${round(A.ppi / 2.54, 1)} px`], ["One pixel", `${round(A.pitch, 4)} mm`], ["Pixels", `${round(A.millions, 2)} million`], ["Smooth from", `${Math.round(A.sharp * 2.54)} cm away`]]} />}
        {A && <p className="tl-hint">From there on an eye with 20/20 sight no longer sees single pixels.</p>}
        {!second && <Note kind="error">The second screen needs three numbers above 0 as well.</Note>}
      </>
    );
  },
  fields: (s) => [{ id: "two", label: "Beside a second screen", type: "switch" }, ...(s.two ? [{ id: "w2", label: "Pixels across", type: "number", unit: "px" }, { id: "h2", label: "Pixels down", type: "number", unit: "px" }, { id: "inch2", label: "Diagonal", type: "number", unit: "in" }] : [])],
  titleOf: (s) => `${s.w} × ${s.h}, ${s.inch} in`,
});

// ── Phones ─────────────────────────────────────────────────────
export const phoneSafeAreas = studio({
  allow: { at: PHONES.map((_, i) => String(i)) },
  start: { at: "4", lying: false, zones: true, fit: true },
  tall: true,
  Stage: ({ s }) => {
    const [ref, W, H] = useSize(), p = PHONES[Number(s.at)] ?? PHONES[0], w = s.lying ? p.h : p.w, h = s.lying ? p.w : p.h, k = Math.min((W - 40) / (w + 24), (H - (s.lying ? 90 : 30)) / (h + 24)), top = s.lying ? 0 : p.top, low = s.lying ? p.low : p.bottom, side = s.lying ? p.side : 0;
    const zone = (box, value) => value > 0 && <i className="ds-zone" style={box} />, tag = (label, value, box) => value > 0 && <b className="ds-tag" style={box}>{label} {value}</b>, mid = 100 * (12 + (h - low / 2)) / (h + 24), inset = s.fit ? { paddingTop: top, paddingBottom: low, paddingInline: side } : {};
    return (
      <div ref={ref} className="ds-phonebox">
        {W > 0 && <div style={{ width: (w + 24) * k, height: (h + 24) * k }}><div data-out className="ds-phone" style={{ width: w, height: h, borderRadius: p.radius, scale: String(k), "--eye": p.radius ? `${p.radius + 12}px` : "50px" }}>
          <div className="ds-app" style={inset} data-lying={s.lying || undefined}><header><b>Harbour</b><span>Menu</span></header><div><i /><p><b>Out on the water by nine</b><span>Small sailing boats for a morning, a day or a week.</span></p></div><footer><span>Boats</span><span>Prices</span><span>Contact</span></footer></div>
          {p.eye === "island" && <em style={s.lying ? { left: 11, top: "50%", width: 37, height: 125, translate: "0 -50%" } : { top: p.top > 62 ? 20 : p.top > 59 ? 14 : 11, left: "50%", width: 125, height: 37, translate: "-50% 0" }} />}
          {p.eye === "notch" && <em data-notch style={s.lying ? { left: 0, top: "50%", width: 32, height: 200, translate: "0 -50%", borderRadius: "0 20px 20px 0" } : { top: 0, left: "50%", width: 200, height: 32, translate: "-50% 0", borderRadius: "0 0 20px 20px" }} />}
          {p.bottom > 0 && <u style={{ bottom: 8, width: s.lying ? 220 : 139 }} />}
          {s.zones && <>{zone({ inset: "0 0 auto", height: top }, top)}{zone({ inset: "auto 0 0", height: low }, low)}{zone({ inset: "0 auto 0 0", width: side }, side)}{zone({ inset: "0 0 0 auto", width: side }, side)}</>}
        </div>
          {s.zones && (s.lying ? <>{tag("Side", side, { left: 0, bottom: "calc(100% + 6px)" })}{tag("Side", side, { right: 0, bottom: "calc(100% + 6px)" })}{tag("Bottom", low, { left: "50%", top: "calc(100% + 6px)", translate: "-50% 0" })}</> : <>{tag("Top", top, { left: "calc(100% + min(10px, 1.2cqw))", top: `${(100 * (12 + top / 2)) / (h + 24)}%`, translate: "0 -50%" })}{tag("Bottom", low, { left: "calc(100% + min(10px, 1.2cqw))", top: `${mid}%`, translate: "0 -50%" })}</>)}
        </div>}
      </div>
    );
  },
  Controls: ({ s, set }) => { const p = PHONES[Number(s.at)] ?? PHONES[0]; return <><Fields values={s} onChange={set} fields={[{ id: "at", label: "Phone", type: "choice", options: [...PHONES.map((x, i) => [String(i), x.name])] }]} /><Rows list={[["Screen", `${s.lying ? p.h : p.w} × ${s.lying ? p.w : p.h} pt`], ["Top", `${s.lying ? 0 : p.top} pt`], ["Bottom", `${s.lying ? p.low : p.bottom} pt`], ["Sides", `${s.lying ? p.side : 0} pt`], ["Free part", s.lying ? `${p.h - 2 * p.side} × ${p.w - p.low} pt` : `${p.w} × ${p.h - p.top - p.bottom} pt`]]} /></>; },
  fields: [{ id: "lying", label: "Lying", type: "switch" }, { id: "fit", label: "The app keeps clear of it", type: "switch" }, { id: "zones", label: "Show what is not safe", type: "switch" }],
  code: () => [["CSS", `.page {\n  min-height: 100dvh;\n  padding:\n    env(safe-area-inset-top, 0px)\n    env(safe-area-inset-right, 0px)\n    env(safe-area-inset-bottom, 0px)\n    env(safe-area-inset-left, 0px);\n}\n\n/* a bar at the bottom: its colour goes to the edge, its buttons do not */\n.tab-bar {\n  position: fixed;\n  inset: auto 0 0;\n  padding-bottom: max(12px, env(safe-area-inset-bottom));\n}`], ["HTML", `<!-- without viewport-fit=cover the insets are always 0 -->\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`], ["All as CSV", ["phone,width,height,top,bottom,side lying,bottom lying", ...PHONES.map((p) => `"${p.name}",${p.w},${p.h},${p.top},${p.bottom},${p.side},${p.low}`)].join("\n")]],
  note: "In points, which are CSS pixels: a point is two or three pixels of the glass. Lying down, iOS 26 also asks for about 20 above. Android phones differ from maker to maker, so use the CSS there too.",
  titleOf: (s) => (PHONES[Number(s.at)] ?? PHONES[0]).name,
});

// ── Golden ratio ───────────────────────────────────────────────
export const PHI = (1 + Math.sqrt(5)) / 2;
/** Squares cut off one after the other, and the quarter circles in them, for a frame of PHI by 1. */
function spiral(n = 10) {
  let x = 0, y = 0, w = PHI, h = 1; const boxes = [], arcs = [];
  for (let i = 0; i < n; i++) {
    const turn = i % 4, q = Math.min(w, h);
    if (turn === 0) { boxes.push([x, y, q]); arcs.push(`M${x} ${y + q}A${q} ${q} 0 0 1 ${x + q} ${y}`); x += q; w -= q; }
    else if (turn === 1) { boxes.push([x, y, q]); arcs.push(`M${x} ${y}A${q} ${q} 0 0 1 ${x + q} ${y + q}`); y += q; h -= q; }
    else if (turn === 2) { boxes.push([x + w - q, y, q]); arcs.push(`M${x + w} ${y}A${q} ${q} 0 0 1 ${x + w - q} ${y + q}`); w -= q; }
    else { boxes.push([x, y + h - q, q]); arcs.push(`M${x + q} ${y + h}A${q} ${q} 0 0 1 ${x} ${y + h - q}`); h -= q; }
  }
  return { boxes, arcs };
}
const SPIRAL = spiral();
export const goldenRatio = studio({
  allow: { from: ["whole", "long", "short"] },
  start: { from: "whole", value: "1000", lines: "spiral", turnX: false, turnY: false, frame: "golden", color: "#ffffff" },
  Stage: ({ s, work }) => {
    const [ref, W, H] = useSize(), url = useUrl(work.files[0]) ?? sceneUrl, [own, setOwn] = useState(1.5), r = s.frame === "golden" ? PHI : s.frame === "upright" ? 1 / PHI : own, w = Math.min(W, H * r), h = w / r, up = r < 1, X = (v) => v * 100;
    const at = s.lines === "thirds" ? [1 / 3, 2 / 3] : [1 - 1 / PHI, 1 / PHI];
    return (
      <div ref={ref} className="ds-golden">
        {W > 0 && <div style={{ width: w, height: h }}>
          <img src={url} alt="" onLoad={(e) => setOwn(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight || 1.5)} />
          <svg data-out viewBox={s.lines === "spiral" ? (up ? `0 0 1 ${PHI}` : `0 0 ${PHI} 1`) : "0 0 100 100"} preserveAspectRatio="none" aria-hidden style={{ color: s.color, scale: `${s.turnX ? -1 : 1} ${s.turnY ? -1 : 1}` }}>
            {s.lines === "spiral" ? <g transform={up ? `translate(1 0) rotate(90)` : undefined}>{SPIRAL.boxes.map(([x, y, q], i) => <rect key={i} x={x} y={y} width={q} height={q} opacity="0.55" />)}{SPIRAL.arcs.map((d, i) => <path key={i} d={d} strokeWidth="3" />)}</g>
              : s.lines === "cross" ? <path d="M0 0L100 100M100 0L0 100M50 0V100M0 50H100" /> : <path d={at.map((v) => `M${X(v)} 0V100M0 ${X(v)}H100`).join("")} strokeWidth="2" />}
          </svg>
        </div>}
      </div>
    );
  },
  Controls: ({ s, set, work }) => {
    const v = num(s.value), whole = v && { whole: v, long: v * PHI, short: v * PHI * PHI }[s.from], r = (x) => String(round(x, 3));
    return (
      <>
        <Fields values={s} onChange={set} fields={[{ id: "from", label: "I know", type: "choice", options: [["whole", "The whole"], ["long", "Long part"], ["short", "Short part"]] }, { id: "value", label: "How long it is", type: "number" }]} />
        {whole ? <Rows list={[["Whole", r(whole)], ["Long part", r(whole / PHI)], ["Short part", r(whole / PHI / PHI)], ["And again", r(whole / PHI ** 3)]]} /> : <Note kind="error">Write a number above 0, for example 1000.</Note>}
        <DropZone small accept="image/*" title={work.files.length ? "Another picture" : "Open your picture"} note="" open={openPicture(work, () => set({ frame: "own" }))} />
      </>
    );
  },
  fields: [{ id: "lines", label: "Lines", type: "choice", options: [["spiral", "Spiral"], ["golden", "Golden"], ["thirds", "Thirds"], ["cross", "Cross"]] }, { id: "frame", label: "Frame", type: "choice", options: [["golden", "Lying"], ["upright", "Upright"], ["own", "Picture"]] }, { id: "turnX", label: "Mirror left and right", type: "switch" }, { id: "turnY", label: "Mirror up and down", type: "switch" }, { id: "color", label: "Colour of the lines", type: "color", wide: true }],
  code: (s) => { const v = num(s.value); if (!v) problem("Write a number above 0, for example 1000."); return [["CSS", `.page {\n  display: grid;\n  grid-template-columns: ${round(PHI, 4)}fr 1fr;\n}\n\n.frame {\n  aspect-ratio: ${round(PHI, 4)};\n}`], ["Steps", `:root {\n${[0, 1, 2, 3, 4, 5].map((i) => `  --space-${i + 1}: ${round(8 * PHI ** i, 1)}px;`).join("\n")}\n}`]]; },
  titleOf: (s) => `Golden ratio of ${s.value}`,
});
