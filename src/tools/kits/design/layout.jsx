// Where things go: flexbox, grid with areas drawn by hand, proportions, a page in many widths.
import { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Pick from "../../parts/Pick";
import { problem } from "../../problem.js";
import { calmPage } from "../code/loops.js";
import { Handle, between, follow, round, useSize } from "./drag";
import { patch } from "./layers";
import { Group, Rows, rule, studio } from "./studio";

const TINTS = ["#ff8a5c", "#ffc247", "#4ecb9d", "#45b5e8", "#8f7bff", "#f277b0", "#9ccc3f", "#e0705c", "#5a7dff", "#c98bff", "#2fbfb3", "#f2a03d"];

// ── Flexbox ────────────────────────────────────────────────────
const thing = (w = 84, h = 64, o = {}) => ({ w, h, grow: 0, shrink: 1, basis: "auto", self: "auto", order: 0, ...o });
const PACK = [["flex-start", "Start"], ["center", "Middle"], ["flex-end", "End"], ["space-between", "Spread out"], ["space-around", "Room around"], ["space-evenly", "Even room"]];
const LINE = [["stretch", "Stretch"], ["flex-start", "Start"], ["center", "Middle"], ["flex-end", "End"], ["baseline", "On the words"]];
const flexCss = (s) => ({ display: "flex", "flex-direction": s.dir === "row" ? "" : s.dir, "flex-wrap": s.wrap ? "wrap" : "", "justify-content": s.justify === "flex-start" ? "" : s.justify, "align-items": s.align === "stretch" ? "" : s.align, "align-content": s.wrap && s.content !== "stretch" ? s.content : "", gap: s.gap ? `${s.gap}px` : "" });
const itemCss = (x) => ({ flex: x.grow === 0 && x.shrink === 1 && x.basis === "auto" ? "" : `${x.grow} ${x.shrink} ${x.basis}`, "align-self": x.self === "auto" ? "" : x.self, order: x.order || "" });
const camel = (css) => Object.fromEntries(Object.entries(css).filter(([, v]) => v !== "").map(([k, v]) => [k.replace(/-(\w)/g, (_, c) => c.toUpperCase()), v]));
const TW = { "flex-start": "start", "flex-end": "end", center: "center", "space-between": "between", "space-around": "around", "space-evenly": "evenly", baseline: "baseline", stretch: "stretch" };
const flexTw = (s) => ["flex", { "row-reverse": "flex-row-reverse", column: "flex-col", "column-reverse": "flex-col-reverse" }[s.dir], s.wrap && "flex-wrap", s.justify !== "flex-start" && `justify-${TW[s.justify]}`, s.align !== "stretch" && (TW[s.align] ? `items-${TW[s.align]}` : `[align-items:${s.align.replace(" ", "_")}]`), s.wrap && s.content !== "stretch" && `content-${TW[s.content]}`, s.gap && `gap-[${s.gap}px]`].filter(Boolean).join(" ");
/** The words for one box, as classes. */
const itemTw = (x) => [!(x.grow === 0 && x.shrink === 1 && x.basis === "auto") && `flex-[${x.grow}_${x.shrink}_${x.basis}]`, x.self !== "auto" && `self-${TW[x.self]}`, x.order && `order-[${x.order}]`].filter(Boolean).join(" ");
/** All of it on one page: container and boxes in the sizes and colours of the stage. */
const flexPage = (s, css) => `<!doctype html>\n<style>\n${[rule({ "box-sizing": "border-box" }, "*"), css, rule({ height: "420px", padding: "12px" }, ".row"), rule({ "border-radius": "12px", display: "grid", "place-items": "center", "font-family": "system-ui, sans-serif" }, ".row > *"), ...s.items.map((x, i) => rule({ width: `${x.w}px`, "min-height": `${x.h}px`, background: TINTS[i % 12] }, `.row > :nth-child(${i + 1})`))].join("\n\n")}\n</style>\n\n${flexHtml(s)}`;
const flexHtml = (s) => `<div class="row">\n${s.items.map((_, i) => `  <div>${i + 1}</div>`).join("\n")}\n</div>`;
const flat = { dir: "row", wrap: false, justify: "flex-start", align: "stretch", content: "stretch", gap: 12, at: 0, wide: 100 };
export const flexboxPlayground = studio({
  allow: { at: [0, 3], wide: [20, 100] },
  start: { ...flat, justify: "space-between", align: "center", items: [thing(90, 70), thing(120, 110), thing(70, 54), thing(100, 84)] },
  tall: true, hint: "Press a box, or pull the edge on the right",
  presets: [["Menu bar", { ...flat, justify: "space-between", align: "center", items: [thing(110, 48), thing(64, 36, { grow: 0 }), thing(64, 36), thing(64, 36)] }], ["In the middle", { ...flat, justify: "center", align: "center", items: [thing(170, 110)] }], ["Side and page", { ...flat, items: [thing(90, 120, { shrink: 0, basis: "120px" }), thing(90, 120, { grow: 1, basis: "0" })] }], ["Tags", { ...flat, wrap: true, align: "flex-start", content: "flex-start", gap: 10, items: [84, 130, 60, 104, 150, 72, 118, 92, 64].map((w) => thing(w, 40)) }], ["Cards", { ...flat, wrap: true, gap: 16, items: Array.from({ length: 5 }, () => thing(90, 90, { grow: 1, basis: "150px" })) }], ["Column", { ...flat, dir: "column", align: "center", justify: "center", items: [thing(160, 44), thing(220, 60), thing(110, 40)] }]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 7, ...camel(flexCss({ ...s, gap: s.gap / 4 })) }}>{s.items.map((x, i) => <i key={i} style={{ ...camel(itemCss({ ...x, basis: /px$/.test(x.basis) ? `${parseFloat(x.basis) / 5}px` : x.basis })), width: x.w / 5, minHeight: x.h / 5, borderRadius: 2, background: TINTS[i % 12] }} />)}</span>,
  Stage: ({ s, set }) => {
    const box = useRef(null), at = Math.min(s.at, s.items.length - 1);
    const size = (e, i) => { e.stopPropagation(); const x0 = e.clientX, y0 = e.clientY, { w, h } = s.items[i]; follow(e, (m) => set({ at: i, items: patch(s.items, i, { w: between(Math.round(w + m.clientX - x0), 30, 400), h: between(Math.round(h + m.clientY - y0), 30, 300) }) })); };
    return (
      <div ref={box} className="ds-flexstage">
        <div data-out className="ds-flex" style={{ ...camel(flexCss(s)), width: `${s.wide}%` }}>
          {s.items.map((x, i) => (
            <div key={i} className="ds-flexitem" data-on={i === at || undefined} style={{ ...camel(itemCss(x)), width: x.w, minHeight: x.h, background: TINTS[i % 12] }}>
              <Button variant="bare" aria-pressed={i === at} aria-label={`Box ${i + 1}`} onClick={() => set({ at: i })}>{i + 1}</Button>
              {i === at && <Button variant="bare" className="ds-grip" aria-label={`Size of box ${i + 1}`} onPointerDown={(e) => size(e, i)} onKeyDown={(e) => { const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (d) { e.preventDefault(); set({ items: patch(s.items, i, { w: between(x.w + d[0], 30, 400), h: between(x.h + d[1], 30, 300) }) }); } }}><i aria-hidden /></Button>}
            </div>
          ))}
        </div>
        <Handle className="ds-edge" role="slider" aria-valuemin={20} aria-valuemax={100} aria-valuenow={s.wide} label="Width of the container" x={s.wide} y={50} onMove={(x) => set({ wide: round(between(x, 20, 100)) })} />
      </div>
    );
  },
  fields: (s) => [
    { id: "dir", label: "Direction", type: "choice", options: [["row", "Row"], ["column", "Column"], ["row-reverse", "Row back"], ["column-reverse", "Column back"]] },
    { id: "justify", label: "Along the line", type: "choice", options: PACK, hint: "justify-content" }, { id: "align", label: "Across the line", type: "choice", options: [...LINE, ["last baseline", "On the last words"]], hint: "align-items" }, { id: "gap", label: "Gap", type: "slider", min: 0, max: 60, unit: " px" }, { id: "wrap", label: "More than one line", type: "switch" },
    ...(s.wrap ? [{ id: "content", label: "The lines themselves", type: "choice", options: [["stretch", "Stretch"], ...PACK], hint: "align-content" }] : []),
  ],
  Controls: ({ s, set }) => {
    const at = Math.min(s.at, s.items.length - 1), x = s.items[at];
    return (
      <Group title={`Box ${at + 1} of ${s.items.length}`} end={<><Button variant="subtle" disabled={s.items.length > 11} onClick={() => set({ items: [...s.items, thing()], at: s.items.length })} icon={<Plus size={16} aria-hidden />}>Add</Button><Button variant="subtle" disabled={s.items.length < 2} aria-label={`Remove box ${at + 1}`} onClick={() => set({ items: s.items.filter((_, i) => i !== at), at: Math.max(0, at - 1) })} icon={<X size={16} aria-hidden />} /></>}>
        <Fields values={x} onChange={(v) => set({ items: patch(s.items, at, v) })} fields={[{ id: "grow", label: "Takes free room", type: "slider", min: 0, max: 5 }, { id: "shrink", label: "Gives way", type: "slider", min: 0, max: 5 }, { id: "basis", label: "Starts at", type: "choice", options: [["auto", "Its width"], ["0", "Nothing"], ["150px", "150 px"], ["33%", "A third"], ["50%", "Half"], ["100%", "All"], ...(["auto", "0", "150px", "33%", "50%", "100%"].includes(x.basis) ? [] : [[x.basis, x.basis]])] }, { id: "self", label: "Only this one", type: "choice", options: [["auto", "Like the others"], ...LINE] }, { id: "order", label: "Order", type: "slider", min: -5, max: 5 }]} />
      </Group>
    );
  },
  code: (s) => { const all = s.items.map(itemCss).map((c, i) => [c, i]).filter(([c]) => Object.values(c).some((v) => v !== "")), same = all.length === s.items.length && s.items.length > 1 && new Set(all.map(([c]) => JSON.stringify(c))).size === 1; const css = [rule(flexCss(s), ".row"), ...(same ? [rule(all[0][0], ".row > *")] : all.map(([c, i]) => rule(c, `.row > :nth-child(${i + 1})`)))].join("\n\n"); return [["CSS", css], ["HTML", flexHtml(s)], ["Tailwind", all.length ? `<div class="${flexTw(s)}">\n${s.items.map((x, i) => `  <div${itemTw(x) ? ` class="${itemTw(x)}"` : ""}>${i + 1}</div>`).join("\n")}\n</div>` : flexTw(s)], ["Whole page", flexPage(s, css)]]; },
  note: "The code has no sizes and colours of its own, because your boxes bring theirs. Whole page has them, as on the stage.",
});

// ── Grid ───────────────────────────────────────────────────────
const area = (name, c, r, w, h) => ({ name, c, r, w, h });
const PAGES = [
  ["Page", { cols: ["200px", "1fr", "160px"], rows: ["64px", "1fr", "56px"], gap: 12, areas: [area("header", 0, 0, 3, 1), area("nav", 0, 1, 1, 1), area("main", 1, 1, 1, 1), area("aside", 2, 1, 1, 1), area("footer", 0, 2, 3, 1)] }],
  ["Bento", { cols: ["1fr", "1fr", "1fr", "1fr"], rows: ["1fr", "1fr", "1fr"], gap: 14, areas: [area("hero", 0, 0, 2, 2), area("photo", 2, 0, 1, 1), area("quote", 3, 0, 1, 2), area("map", 2, 1, 1, 1), area("news", 0, 2, 1, 1), area("shop", 1, 2, 3, 1)] }],
  ["Dashboard", { cols: ["180px", "1fr", "1fr", "1fr"], rows: ["56px", "120px", "1fr"], gap: 14, areas: [area("side", 0, 0, 1, 3), area("top", 1, 0, 3, 1), area("sales", 1, 1, 1, 1), area("visits", 2, 1, 1, 1), area("orders", 3, 1, 1, 1), area("chart", 1, 2, 2, 1), area("list", 3, 2, 1, 1)] }],
  ["Magazine", { cols: ["2fr", "1fr", "1fr"], rows: ["1fr", "1fr", "auto"], gap: 18, areas: [area("cover", 0, 0, 1, 2), area("one", 1, 0, 1, 1), area("two", 2, 0, 1, 1), area("three", 1, 1, 2, 1), area("strip", 0, 2, 3, 1)] }],
  ["Empty", { cols: ["1fr", "1fr", "1fr"], rows: ["1fr", "1fr", "1fr"], gap: 12, areas: [] }],
];
const crosses = (a, b) => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h;
const TRACK = /^(?:auto|min-content|max-content|0|\d*\.?\d+(?:fr|px|rem|em|%|vw|vh|ch)|(?:minmax|fit-content)\([^()]{1,60}\))$/i;
const tidy = (t) => (TRACK.test(t.trim()) ? t.trim().toLowerCase() : "1fr");
const tracks = (list) => { const t = list.map(tidy), out = []; for (let i = 0; i < t.length;) { let n = 1; while (t[i + n] === t[i]) n++; out.push(n > 2 ? `repeat(${n}, ${t[i]})` : Array(n).fill(t[i]).join(" ")); i += n; } return out.join(" "); };
/** Names safe for CSS: "My photo" → my-photo. */
const ident = (t) => t.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").replace(/^(?=\d)/, "a").replace(/^(auto|span|none|inherit|initial|unset|revert|grid)$/, "$1-1") || "area";
export function areasText(s) { const map = s.rows.map(() => s.cols.map(() => ".")); for (const a of s.areas) for (let r = a.r; r < a.r + a.h; r++) for (let c = a.c; c < a.c + a.w; c++) map[r][c] = ident(a.name); const wide = Math.max(...map.flat().map((x) => x.length)); return map.map((r) => `"${r.map((x) => x.padEnd(wide)).join(" ").trimEnd()}"`).join("\n    "); }
const freeName = (areas) => { for (let i = areas.length + 1; ; i++) if (!areas.some((a) => ident(a.name) === `box-${i}`)) return `box-${i}`; };
export const cssGridMaker = studio({
  allow: { at: [0, 4] },
  start: { ...PAGES[0][1], at: 2 },
  tall: true, hint: "Pull a corner, or draw over empty cells", hintAt: "under",
  presets: PAGES.map(([n, p]) => [n, { at: 0, ...p }]),
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 6, display: "grid", gap: 2, gridTemplateColumns: s.cols.map((t) => (t === "auto" ? "10px" : t.replace(/(\d+)px/, (_, v) => `${v / 6}px`))).join(" "), gridTemplateRows: s.rows.map((t) => (t === "auto" ? "6px" : t.replace(/(\d+)px/, (_, v) => `${v / 8}px`))).join(" ") }}>{s.areas.length ? s.areas.map((a, i) => <i key={i} style={{ gridArea: `${a.r + 1} / ${a.c + 1} / span ${a.h} / span ${a.w}`, borderRadius: 2, background: TINTS[i % 12] }} />) : s.rows.flatMap((_, r) => s.cols.map((__, c) => <i key={`${r}${c}`} style={{ border: "1px dashed var(--line-strong)" }} />))}</span>,
  Stage: ({ s, set, tell }) => {
    const box = useRef(null), [draft, setDraft] = useState(null), at = Math.min(s.at, s.areas.length - 1), [ref, wide] = useSize(), k = wide ? Math.min(1, wide / 640) : 1;
    // on a narrow stage the fixed sizes are shown smaller, as on a small photo of the page, and the settings say so
    useEffect(() => tell({ k }), [tell, k]);
    const shown = (t) => tidy(t).replace(/([\d.]+)(px|rem|em|ch)/g, (_, n, u) => `${round(n * k, 1)}${u}`);
    const cellAt = (e) => { let best = [0, 0], far = Infinity; for (const el of box.current.querySelectorAll("[data-cell]")) { const b = el.getBoundingClientRect(), dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right), dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom), d = Math.hypot(dx, dy); if (d < far) { far = d; best = el.dataset.cell.split(",").map(Number); } } return best; };
    const between2 = ([c0, r0], [c1, r1]) => ({ c: Math.min(c0, c1), r: Math.min(r0, r1), w: Math.abs(c1 - c0) + 1, h: Math.abs(r1 - r0) + 1 });
    const draw = (e, from) => { let last = between2(from, from); setDraft(last); follow(e, (m) => { const next = between2(from, cellAt(m)); if (!s.areas.some((a) => crosses(a, next))) { last = next; setDraft(next); } }, () => { setDraft(null); set({ areas: [...s.areas, { name: freeName(s.areas), ...last }], at: s.areas.length }); }); };
    const others = (i) => s.areas.filter((_, k) => k !== i);
    const pull = (e, i) => { e.stopPropagation(); const a = s.areas[i]; follow(e, (m) => { const [c, r] = cellAt(m), next = { ...a, w: Math.max(1, c - a.c + 1), h: Math.max(1, r - a.r + 1) }; if (!others(i).some((o) => crosses(o, next))) set({ at: i, areas: patch(s.areas, i, next) }); }); };
    const move = (e, i) => { set({ at: i }); const a = s.areas[i], [c0, r0] = cellAt(e); follow(e, (m) => { const [c, r] = cellAt(m), next = { ...a, c: between(a.c + c - c0, 0, s.cols.length - a.w), r: between(a.r + r - r0, 0, s.rows.length - a.h) }; if (!others(i).some((o) => crosses(o, next))) set({ at: i, areas: patch(s.areas, i, next) }); }); };
    const keys = (e, i) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], a = s.areas[i]; if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); set({ areas: others(i), at: 0 }); } if (!d) return; e.preventDefault(); const next = e.shiftKey ? { ...a, w: between(a.w + d[0], 1, s.cols.length - a.c), h: between(a.h + d[1], 1, s.rows.length - a.r) } : { ...a, c: between(a.c + d[0], 0, s.cols.length - a.w), r: between(a.r + d[1], 0, s.rows.length - a.h) }; if (!others(i).some((o) => crosses(o, next))) set({ at: i, areas: patch(s.areas, i, next) }); };
    const place = (a) => ({ gridArea: `${a.r + 1} / ${a.c + 1} / span ${a.h} / span ${a.w}` });
    return (
      <div ref={(el) => { box.current = el; ref.current = el; }} data-out className="ds-gridstage" style={{ gridTemplateColumns: s.cols.map(shown).join(" "), gridTemplateRows: s.rows.map(tidy).join(" "), gap: round(s.gap * (k < 1 ? 0.6 : 1)) }}>
        {s.rows.flatMap((_, r) => s.cols.map((__, c) => { const taken = s.areas.some((a) => crosses(a, { c, r, w: 1, h: 1 })); return taken ? <span key={`${c},${r}`} data-cell={`${c},${r}`} style={place({ c, r, w: 1, h: 1 })} /> : <Button key={`${c},${r}`} variant="bare" className="ds-cell" data-cell={`${c},${r}`} aria-label={`New area in column ${c + 1}, row ${r + 1}`} style={place({ c, r, w: 1, h: 1 })} onPointerDown={(e) => draw(e, [c, r])} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set({ areas: [...s.areas, area(freeName(s.areas), c, r, 1, 1)], at: s.areas.length }); } }}><Plus size={18} aria-hidden /></Button>; }))}
        {draft && <i aria-hidden className="ds-draft" style={place(draft)} />}
        {s.areas.map((a, i) => (
          <div key={i} className="ds-area" data-on={i === at || undefined} style={{ ...place(a), background: TINTS[i % 12] }}>
            <Button variant="bare" aria-label={`Area ${a.name}. Arrow keys move it, with Shift they change its size.`} aria-pressed={i === at} onPointerDown={(e) => move(e, i)} onKeyDown={(e) => keys(e, i)} onFocus={() => i !== s.at && set({ at: i })}>{ident(a.name)}</Button>
            <Button variant="bare" className="ds-grip" tabIndex={-1} aria-label={`Size of ${a.name}`} onPointerDown={(e) => pull(e, i)}><i aria-hidden /></Button>
          </div>
        ))}
      </div>
    );
  },
  Controls: ({ s, set, live }) => {
    const at = Math.min(s.at, s.areas.length - 1), a = s.areas[at];
    const cut = (key, i) => { const list = s[key].filter((_, k) => k !== i), [p, w] = key === "cols" ? ["c", "w"] : ["r", "h"]; set({ [key]: list, areas: s.areas.map((o) => (o[p] > i ? { ...o, [p]: o[p] - 1 } : o[p] + o[w] > i ? { ...o, [w]: o[w] - 1 } : o)).filter((o) => o[w] > 0), at: 0 }); };
    const Tracks = (key, title, one) => (
      <Group title={title} end={<Button variant="subtle" disabled={s[key].length > 7} onClick={() => set({ [key]: [...s[key], "1fr"] })} icon={<Plus size={16} aria-hidden />}>Add</Button>}>
        <div className="ds-trackfields">{s[key].map((t, i) => <span key={i} data-wrong={!TRACK.test(t.trim()) || undefined}><input className="tl-input" aria-label={`${one} ${i + 1}`} value={t} spellCheck={false} onChange={(e) => set({ [key]: s[key].map((o, k) => (k === i ? e.target.value.slice(0, 70) : o)) })} />{s[key].length > 1 && <Button variant="subtle" aria-label={`Remove ${one.toLowerCase()} ${i + 1}`} onClick={() => cut(key, i)} icon={<X size={15} aria-hidden />} />}</span>)}</div>
      </Group>
    );
    return (
      <>
        {a && <Group title="This area" end={<Button variant="subtle" onClick={() => set({ areas: s.areas.filter((_, i) => i !== at), at: 0 })} icon={<X size={16} aria-hidden />}>Remove</Button>}><Fields values={a} onChange={(v) => set({ areas: patch(s.areas, at, { name: v.name.slice(0, 30) }) })} fields={[{ id: "name", label: "Name", type: "text" }]} /></Group>}
        {Tracks("cols", "Columns", "Column")}
        {Tracks("rows", "Rows", "Row")}
        <p className="tl-hint">1fr shares what is left, auto is as large as what is in it. Also 200px, 20% and minmax(120px, 1fr).{live.k < 0.995 && s.cols.some((c) => /\d(px|rem|em|ch)/.test(c)) && ` The stage is narrow here: fixed widths are drawn at ${Math.round(live.k * 100)}%.`}</p>
      </>
    );
  },
  fields: [{ id: "gap", label: "Gap", type: "slider", min: 0, max: 48, unit: " px" }],
  code: (s) => {
    const bad = [...s.cols, ...s.rows].find((t) => !TRACK.test(t.trim()));
    if (bad != null) problem(`A column or row says “${bad || "nothing"}”. Write it like 1fr, 200px, 20% or auto.`);
    const names = s.areas.map((a) => ident(a.name)), twice = names.find((n, i) => names.indexOf(n) !== i);
    if (twice) problem(`Two areas are called “${twice}”. Give one of them another name.`);
    const base = { display: "grid", "grid-template-columns": tracks(s.cols), "grid-template-rows": tracks(s.rows) }, html = `<div class="grid">\n${s.areas.map((a) => `  <div class="${ident(a.name)}">${a.name.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`).join("\n")}\n</div>`;
    return [["With names", [rule({ ...base, ...(s.areas.length ? { "grid-template-areas": `\n    ${areasText(s)}` } : {}), gap: s.gap ? `${s.gap}px` : "" }, ".grid"), ...s.areas.map((a) => `.${ident(a.name)} { grid-area: ${ident(a.name)}; }`)].join("\n\n").replace(/\}\n\n\.(?=[^{]*\{ grid-area)/g, "}\n.").replace(/\}\n\./, "}\n\n.")], ["With lines", [rule({ ...base, gap: s.gap ? `${s.gap}px` : "" }, ".grid"), ...s.areas.map((a) => rule({ "grid-column": a.w > 1 ? `${a.c + 1} / span ${a.w}` : `${a.c + 1}`, "grid-row": a.h > 1 ? `${a.r + 1} / span ${a.h}` : `${a.r + 1}` }, `.${ident(a.name)}`))].join("\n\n")], ["HTML", html]];
  },
  titleOf: (s) => s.areas.map((a) => a.name).join(", "),
});

// ── Proportions ────────────────────────────────────────────────
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** 1920 and 1080 → [16, 9]; for 1366 × 768 also the nearest simple one. */
export function ratioOf(w, h) { const k = 100, a = Math.round(w * k), b = Math.round(h * k), g = gcd(a, b) || 1; return [a / g, b / g]; }
const KNOWN = [["1:1", 1, 1, "Square"], ["4:3", 4, 3, "Old screen"], ["3:2", 3, 2, "Photo"], ["16:10", 16, 10, "Laptop"], ["16:9", 16, 9, "Video"], ["21:9", 21, 9, "Cinema"], ["2:3", 2, 3, "Poster"], ["4:5", 4, 5, "Portrait post"], ["9:16", 9, 16, "Phone"], ["1.618:1", 1.618, 1, "Golden"]];
const nearest = (r) => KNOWN.reduce((a, b) => (Math.abs(Math.log(b[1] / b[2] / r)) < Math.abs(Math.log(a[1] / a[2] / r)) ? b : a));
const num = (v) => { const n = Number(String(v).trim().replace(",", ".")); return String(v).trim() !== "" && Number.isFinite(n) && n > 0 && n < 1e6 ? n : null; };
export const aspectRatio = studio({
  start: { a: "16", b: "9", w: "1920", h: "1080", lock: true },
  hint: "Pull the corner",
  presets: KNOWN.map(([n, a, b]) => [n, { a: String(a), b: String(b), lock: true }]),
  Thumb: ({ s }) => { const r = s.a / s.b; return <i style={{ width: r > 1 ? 46 : 38 * r, height: r > 1 ? 46 / r : 38, borderRadius: 4, border: "2px solid var(--accent)", background: "rgb(var(--accent-c) / 0.15)" }} />; },
  Stage: ({ s, set }) => {
    const [ref, W, H] = useSize(), a = num(s.a) ?? 16, b = num(s.b) ?? 9, r = a / b, [zoom, setZoom] = useState(0.82), w = Math.min(W, H * r) * zoom, h = w / r;
    return (
      <div ref={ref} className="ds-ratio">
        {W > 0 && <div data-out className="ds-ease" style={{ width: w, aspectRatio: `${a} / ${b}` }}>
          <b>{s.a} : {s.b}</b><span>{num(s.w) ? `${round(num(s.w))} × ${round(num(s.w) / r)}` : ""}</span>
          <Handle label={`Corner, ${s.a} to ${s.b}`} x={100} y={100} onMove={(x, y) => { const nw = between((((x - 50) / 50) * w) / 2, 20, W / 2) * 2, nh = between((((y - 50) / 50) * h) / 2, 20, H / 2) * 2, q = nw / nh, k = KNOWN.find((o) => Math.abs(Math.log(o[1] / o[2] / q)) < 0.018); set(k ? { a: String(k[1]), b: String(k[2]) } : { a: String(round(q, 2)), b: "1" }); setZoom(between(nw / Math.min(W, H * q), 0.15, 1)); }} />
        </div>}
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const a = num(s.a), b = num(s.b), r = a && b ? a / b : null, w = num(s.w), h = num(s.h), known = r && nearest(r);
    // two sides and a ratio: the side that was typed last stays, the other follows
    const side = (v) => { if (v.w !== s.w) set({ w: v.w, ...(r && num(v.w) ? { h: String(round(num(v.w) / r, 2)) } : {}) }); else if (v.h !== s.h) set({ h: v.h, ...(r && num(v.h) ? { w: String(round(num(v.h) * r, 2)) } : {}) }); };
    const parts = (v) => { const r2 = num(v.a) && num(v.b) ? num(v.a) / num(v.b) : null; set({ a: v.a, b: v.b, ...(r2 && w ? { h: String(round(w / r2, 2)) } : {}) }); };
    return (
      <>
        <Fields values={s} onChange={parts} fields={[{ id: "a", label: "Ratio", type: "number", unit: ":" }, { id: "b", label: "to", type: "number" }]} />
        <Fields values={{ ...s, h: r && w ? String(round(w / r, 2)) : s.h }} onChange={side} fields={[{ id: "w", label: "Width", type: "number", unit: "px" }, { id: "h", label: "Height", type: "number", unit: "px" }]} />
        <Sides onTake={(x, y) => { const [p, q] = ratioOf(x, y); set({ a: String(p), b: String(q), w: String(x), h: String(y) }); }} />
        {r ? <Rows list={[["Number", String(round(r, 4))], ["Height", `${round(100 / r, 2)}% of the width`], ["Nearest", `${known[0]}, ${known[3].toLowerCase()}`], ...(w ? [["Pixels", `${round((w * w) / r / 1e6, 2)} million`]] : [])]} /> : <p className="tl-hint">Write both numbers of the ratio, for example 16 and 9.</p>}
      </>
    );
  },
  code: (s) => { const a = num(s.a), b = num(s.b); if (!a || !b) problem("Write both numbers of the ratio, for example 16 and 9."); return [["CSS", rule({ width: "100%", "aspect-ratio": `${a} / ${b}`, "object-fit": "cover" }, ".frame")], ["Older browsers", `.frame {\n  position: relative;\n  padding-top: ${round((b / a) * 100, 4)}%;\n}\n\n.frame > * {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n}`], ["Tailwind", `aspect-[${a}/${b}] w-full object-cover`]]; },
  titleOf: (s) => `${s.a}:${s.b}`,
});
function Sides({ onTake }) {
  const [v, setV] = useState({ size: "" }), m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*|by|,|\s)\s*(\d+(?:[.,]\d+)?)\s*(?:px)?\s*$/i.exec(v.size);
  return <Fields values={v} onChange={(n) => { setV(n); const k = /^\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*|by|\s)\s*(\d+(?:[.,]\d+)?)\s*(?:px)?\s*$/i.exec(n.size); if (k && num(k[1]) && num(k[2])) onTake(num(k[1]), num(k[2])); }} fields={[{ id: "size", label: "Which ratio is this size?", type: "text", placeholder: "1366 x 768", wide: true, hint: v.size && !m ? "Write two numbers, like 1366 x 768." : undefined }]} />;
}

// ── A page in many widths ──────────────────────────────────────
const SAMPLE = `<!doctype html>
<meta name="viewport" content="width=device-width">
<style>
  * { box-sizing: border-box; margin: 0 }
  body { font: 17px/1.55 system-ui, sans-serif; color: #2b1d12; background: #fff8ef }
  header { display: flex; justify-content: space-between; align-items: center; padding: 18px 24px }
  nav { display: none; gap: 24px }
  h1 { font-size: clamp(34px, 8vw, 84px); line-height: 1; letter-spacing: -0.04em }
  .hero { display: grid; gap: 22px; padding: 40px 24px 48px; color: #fff; background: linear-gradient(140deg, #ff7a45, #d6336c 60%, #6d28d9) }
  .hero p { max-width: 44ch }
  .go { justify-self: start; padding: 13px 24px; border-radius: 99px; color: #6d28d9; background: #fff; font-weight: 700 }
  .cards { display: grid; gap: 16px; padding: 24px }
  .cards div { padding: 24px; border-radius: 20px; background: #fff; box-shadow: 0 8px 28px -14px rgb(120 60 20 / .4) }
  .cards b { display: block; margin-bottom: 4px; font-size: 20px }
  @media (min-width: 700px) { nav { display: flex } .menu { display: none } .cards { grid-template-columns: 1fr 1fr } .hero { padding: 80px 48px } }
  @media (min-width: 1100px) { .cards { grid-template-columns: repeat(4, 1fr); padding: 40px 48px } .hero { padding: 120px 64px } }
</style>
<header><b>Harbour</b><nav><span>Boats</span><span>Prices</span><span>Contact</span></nav><span class="menu">Menu</span></header>
<section class="hero"><h1>Out on the water by nine</h1><p>Small sailing boats for a morning, a day or the whole week, with or without someone who knows the wind.</p><span class="go">Choose a boat</span></section>
<section class="cards"><div><b>Two hours</b>Along the coast and back.</div><div><b>Half a day</b>Lunch on the island.</div><div><b>One day</b>As far as the lighthouse.</div><div><b>A week</b>You choose the harbours.</div></section>
`;
const WIDTHS = [["Small phone", 360, 740], ["Phone", 393, 852], ["Tablet", 820, 1180], ["Laptop", 1366, 768], ["Desktop", 1920, 1080]];
const LOCK = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; font-src data:; media-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">`;
/** The visitor's page with a lock: nothing from outside is loaded. */
export const locked = (html, scripts) => { const m = /^\s*(<!doctype[^>]*>)?\s*(<html[^>]*>)?\s*(<head[^>]*>)?/i.exec(html), rest = html.slice(m[0].length); return m[0] + LOCK + (scripts ? calmPage(rest) : rest); };
function Frame({ html, w, h, room, scripts, name }) {
  const k = Math.min(1, room / w);
  return <div className="ds-frame-box" style={{ width: w * k, height: h * k }}><iframe key={String(scripts)} title={`The page, ${name}`} sandbox={scripts ? "allow-scripts" : ""} srcDoc={html} loading="lazy" style={{ width: w, height: h, scale: String(k) }} /></div>;
}
export const responsivePreview = studio({
  allow: { width: [240, 2560], show: ["one", "all"] },
  arrive: () => ({ html: SAMPLE, scripts: false }), // a link never brings a page of its own
  start: { html: SAMPLE, width: 820, show: "one", scripts: false },
  bare: true, flow: true, wide: true,
  Stage: ({ s, set }) => {
    const [ref, W] = useSize(), [page, setPage] = useState(() => ({ html: locked(s.html, s.scripts), scripts: s.scripts })), w = s.width, k = W ? Math.min(1, W / w) : 1;
    useEffect(() => { const id = setTimeout(() => setPage({ html: locked(s.html, s.scripts), scripts: s.scripts }), 350); return () => clearTimeout(id); }, [s.html, s.scripts]);
    return (
      <div ref={ref} className="ds-sizes">
        {W > 0 && (s.show === "all"
          ? <div className="ds-allsizes">{WIDTHS.map(([name, a, b]) => <figure key={name}><Frame {...page} w={a} h={b} room={W < 600 ? Math.min(W, a > 800 ? W : W * 0.62) : a > 1000 ? W / 2 - 12 : a > 700 ? W * 0.32 : W * 0.21} name={name.toLowerCase()} /><figcaption>{name} <small>{a} × {b}</small></figcaption></figure>)}</div>
          : <>
              <Pick row className="ds-widths" label="Width" options={WIDTHS.map(([name, a]) => [a, <span key={a}>{name} <small>{a}</small></span>])} value={w} onChange={(width) => set({ width })} />
              <div className="ds-onesize" style={{ width: w * k }}>
                <Frame {...page} w={w} h={Math.round(Math.min(Math.max(460, 620 / k), w * 1.7))} room={W} name={`${w} pixels wide`} />
                <Handle className="ds-edge" role="slider" aria-valuemin={240} aria-valuemax={2560} aria-valuenow={w} label="Width of the page" x={100} y={50} step={(8 / w) * 100} onMove={(x, y, e) => set({ width: between(Math.round(e.type === "keydown" ? w + (x - 100) / 100 * w : (W / 2 - (w * k) / 2 + (x / 100) * w * k - W / 2) * 2 / (w > W ? k : 1)), 240, 2560) })} />
              </div>
              <p className="ds-width-now"><b>{w} px</b>{k < 1 ? `, shown at ${Math.round(k * 100)}%` : ""}</p>
            </>)}
      </div>
    );
  },
  Controls: ({ s, set }) => (
    <>
      <div className="ds-group">
        <DropZone small accept=".html,.htm,text/html" title="Open an HTML file" note="" open={async ([f]) => { if (!f) return; if (f.size > 2e6) { notice.warning("This file is larger than 2 MB. Take out pictures that are written into the page."); return; } set({ html: await f.text() }); }} />
        <Fields values={s} onChange={set} fields={[{ id: "show", label: "Show", type: "choice", options: [["one", "One width"], ["all", "All at once"]] }, { id: "scripts", label: "Let its scripts run", type: "switch" }]} />
        <p className="tl-hint">Your page runs in a locked frame. Pictures, styles and scripts from other addresses are not loaded, so put what matters into the page.</p>
      </div>
      <Fields values={s} onChange={set} fields={[{ id: "html", label: "HTML of your page", type: "area", mono: true, rows: 11 }]} />
    </>
  ),
  titleOf: (s) => /<title[^>]*>([^<]*)/i.exec(s.html)?.[1].trim() || "Page",
});
