// A chart from a table: columns, bars, lines or points, saved as PNG or SVG.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "../../../components/ui";
import { SaveButton } from "../../parts/actions";
import { canvas, toBlob } from "../../parts/pictures";
import { baseName } from "../../parts/files.js";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import TableIn, { useTable } from "./TableIn";
import { niceTicks, prepare, shortNumber } from "./chart-data.js";
import { count } from "./slow.js";

const SAMPLE = "month,Tea,Coffee,Cocoa\n2024-01,120,95,64\n2024-02,98,101,71\n2024-03,134,88,52\n2024-04,151,92,31\n2024-05,160,110,22\n2024-06,142,124,14\n2024-07,118,131,11\n2024-08,109,127,13\n2024-09,137,119,28\n2024-10,155,112,49\n2024-11,163,104,70\n2024-12,178,117,96";
const COLOURS = 6;

const full = (n) => (n === null ? "none" : n.toLocaleString("en-US", { maximumFractionDigits: 6 }));

function Drawing({ data, kind, title, width, stacked, svg }) {
  const id = useId();
  const [at, setAt] = useState(null);
  const { x, series, scale } = data;
  const flat = kind === "bars", small = width < 520, font = small ? 12 : 13;
  const legend = series.length > 1, top = (title ? 36 : 8) + (legend ? 34 : 6);
  const values = kind !== "points" && stacked && series.length > 1 ? x.map((_, i) => series.reduce((s, q) => s + Math.max(0, q.values[i] ?? 0), 0)).concat(x.map((_, i) => series.reduce((s, q) => s + Math.min(0, q.values[i] ?? 0), 0))) : series.flatMap((s) => s.values.filter((v) => v !== null));
  const ground = kind === "lines" || kind === "points" ? Math.min(...values) : Math.min(0, ...values), roof = kind === "lines" || kind === "points" ? Math.max(...values) : Math.max(0, ...values);
  // lines may begin above zero when all of them are far from it; columns never do
  const zero = ground >= 0 && (kind === "columns" || kind === "bars" || ground < (roof - ground) * 0.9);
  const ticks = niceTicks(zero ? 0 : ground, roof, flat ? (small ? 3 : 6) : 5), [lo, hi] = [ticks[0], ticks[ticks.length - 1]];
  const names = x.map((v) => v.label), longest = Math.max(...names.map((n) => n.length));
  const left = flat ? Math.min(width * 0.38, longest * font * 0.56 + 18) : Math.max(...ticks.map((t) => shortNumber(t).length)) * font * 0.6 + 16;
  const right = flat ? 58 : 16, bottom = 34;
  const bar = Math.min(24, 18 + 60 / x.length), plotW = width - left - right;
  const slot = flat ? (stacked || series.length === 1 ? bar + 14 : series.length * (Math.min(16, bar) + 2) + 14) : plotW / x.length;
  const height = flat ? top + bottom + slot * x.length : Math.round(Math.min(460, Math.max(280, width * 0.52)));
  const plotH = height - top - bottom;
  const V = (v) => (flat ? left + ((v - lo) / (hi - lo)) * plotW : top + plotH - ((v - lo) / (hi - lo)) * plotH);
  const xs = x.map((v) => v.at), linear = scale !== "names" && !flat && kind !== "columns";
  const xTicks = linear && scale === "number" ? niceTicks(Math.min(...xs), Math.max(...xs), small ? 4 : 7) : null;
  const [x0, x1] = xTicks ? [xTicks[0], xTicks[xTicks.length - 1]] : [Math.min(...xs), Math.max(...xs)];
  const X = (i) => (linear ? left + ((xs[i] - x0) / (x1 - x0 || 1)) * plotW : left + slot * (i + 0.5));
  const each = flat ? 1 : Math.max(1, Math.ceil((longest * font * 0.58 + 14) / (linear ? plotW / x.length : slot)));
  const near = (e) => {
    const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * width, py = ((e.clientY - r.top) / r.height) * height;
    if (flat) { const i = Math.floor((py - top) / slot); setAt(i >= 0 && i < x.length ? i : null); return; }
    let best = 0;
    if (kind === "points") { let d = Infinity; series.forEach((s) => s.values.forEach((v, i) => { if (v === null) return; const q = (X(i) - px) ** 2 + (V(v) - py) ** 2; if (q < d) { d = q; best = i; } })); } else for (let i = 1; i < x.length; i++) if (Math.abs(X(i) - px) < Math.abs(X(best) - px)) best = i;
    setAt(best);
  };
  const keys = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); setAt((i) => (i === null ? 0 : Math.min(x.length - 1, Math.max(0, i + d)))); } else if (e.key === "Escape") setAt(null); };
  const colour = (s) => `var(--dt-${s.slot + 1})`;
  // a bar that is round at its end and straight where it begins
  const column = (a, b, from, thick) => {
    const [p, q] = [V(a), V(b)], r = Math.min(4, thick / 2, Math.abs(q - p)), s = Math.sign(q - p) || 1;
    return flat ? `M${p} ${from}H${q - s * r}Q${q} ${from} ${q} ${from + r}V${from + thick - r}Q${q} ${from + thick} ${q - s * r} ${from + thick}H${p}Z` : `M${from} ${p}V${q - s * r}Q${from} ${q} ${from + r} ${q}H${from + thick - r}Q${from + thick} ${q} ${from + thick} ${q - s * r}V${p}Z`;
  };
  const dots = kind === "points" || (kind === "lines" && x.length <= 40);
  const say = at === null ? null : x[at];
  return (
    <figure className="dt-chart">
      <svg ref={svg} viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-labelledby={id} tabIndex={0} onKeyDown={keys} onPointerMove={near} onPointerDown={near} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)} onBlur={() => setAt(null)} style={{ fontSize: font }}>
        <title id={id}>{`${title || "Chart"}: ${series.map((s) => `${s.name} from ${full(Math.min(...s.values.filter((v) => v !== null)))} to ${full(Math.max(...s.values.filter((v) => v !== null)))}`).join(", ")}, over ${count(x.length, "entry", "entries")}`}</title>
        {title && <text x={0} y={19} className="dt-chart-title">{title}</text>}
        {legend && (() => { let px = 0; return series.map((s) => { const g = <g key={s.name} transform={`translate(${px} ${title ? 40 : 10})`}><rect width="12" height="12" y="-2" rx="4" style={{ fill: colour(s) }} /><text x="18" y="9">{s.name.length > 24 ? `${s.name.slice(0, 23)}…` : s.name}</text></g>; px += Math.min(24, s.name.length) * font * 0.56 + 42; return g; }); })()}
        {ticks.map((t) => (flat ? <g key={t}><line x1={V(t)} x2={V(t)} y1={top} y2={height - bottom} className={t === 0 ? "dt-axis" : "dt-grid-line"} /><text x={V(t)} y={height - bottom + 20} textAnchor="middle">{shortNumber(t)}</text></g>
          : <g key={t}><line x1={left} x2={width - right} y1={V(t)} y2={V(t)} className={t === 0 ? "dt-axis" : "dt-grid-line"} /><text x={left - 8} y={V(t) + 4} textAnchor="end">{shortNumber(t)}</text></g>))}
        {say && !flat && <line x1={X(at)} x2={X(at)} y1={top} y2={height - bottom} className="dt-cross" />}
        {say && flat && <rect x={0} width={width} y={top + slot * at} height={slot} className="dt-band" />}
        {flat ? names.map((n, i) => <text key={i} x={left - 8} y={top + slot * (i + 0.5) + 4} textAnchor="end">{n.length * font * 0.56 > left - 12 ? `${n.slice(0, Math.max(3, Math.floor((left - 20) / (font * 0.56))))}…` : n}</text>)
          : xTicks ? xTicks.map((t) => <text key={t} x={left + ((t - x0) / (x1 - x0 || 1)) * plotW} y={height - bottom + 20} textAnchor="middle">{shortNumber(t)}</text>)
          : names.map((n, i) => i % each === 0 && <text key={i} x={Math.min(width - 4, X(i))} y={height - bottom + 20} textAnchor={X(i) + n.length * font * 0.28 > width ? "end" : "middle"}>{n.length > 18 ? `${n.slice(0, 17)}…` : n}</text>)}
        {(kind === "columns" || flat) && x.map((_, i) => {
          let up = 0, down = 0;
          const thick = stacked || series.length === 1 ? Math.min(flat ? bar : 44, slot * 0.72) : Math.min(24, (slot * 0.78) / series.length - 2), span = stacked ? thick : series.length * (thick + 2) - 2;
          return series.map((s, k) => {
            const v = s.values[i];
            if (v === null) return null;
            const base = (flat ? top : left) + slot * (i + 0.5) - span / 2 + (stacked ? 0 : k * (thick + 2));
            const from = stacked ? (v < 0 ? down : up) : 0;
            if (stacked) { if (v < 0) down += v; else up += v; }
            return <path key={`${i}${s.name}`} d={column(from, from + v, base, Math.max(1, thick))} style={{ fill: colour(s) }} className="dt-bar" data-dim={(at !== null && at !== i) || undefined} />;
          });
        })}
        {flat && series.length === 1 && x.map((_, i) => series[0].values[i] !== null && <text key={i} x={V(Math.max(0, series[0].values[i])) + 7} y={top + slot * (i + 0.5) + 4}>{shortNumber(series[0].values[i])}</text>)}
        {kind === "lines" && series.map((s) => { let pen = false; return <path key={s.name} fill="none" style={{ stroke: colour(s) }} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" d={s.values.map((v, i) => { if (v === null) { pen = false; return ""; } const c = pen ? "L" : "M"; pen = true; return `${c}${X(i).toFixed(1)} ${V(v).toFixed(1)}`; }).join("")} />; })}
        {dots && series.map((s) => s.values.map((v, i) => v !== null && <circle key={`${s.name}${i}`} cx={X(i)} cy={V(v)} r={kind === "points" ? 5 : 4} style={{ fill: colour(s) }} className="dt-dot" />))}
        {say && !dots && kind === "lines" && series.map((s) => s.values[at] !== null && <circle key={s.name} cx={X(at)} cy={V(s.values[at])} r="5" style={{ fill: colour(s) }} className="dt-dot" />)}
      </svg>
      <figcaption role="status" className="dt-chart-say">{say ? <><b>{say.label}</b>{series.map((s) => <span key={s.name}><i aria-hidden style={{ background: colour(s) }} />{series.length > 1 || kind === "points" ? `${s.name} ` : ""}<b>{full(s.values[at])}</b></span>)}</> : <span>Point at the chart to read the numbers.</span>}</figcaption>
    </figure>
  );
}

/** The drawing with its colours written into it, as a file of its own. */
function svgFile(node, back) {
  const copy = node.cloneNode(true), from = [node, ...node.querySelectorAll("*")], to = [copy, ...copy.querySelectorAll("*")];
  from.forEach((e, i) => {
    const s = getComputedStyle(e), n = to[i];
    ["class", "style", "tabindex", "aria-labelledby", "data-dim"].forEach((a) => n.removeAttribute(a));
    if (e.tagName === "text") { n.setAttribute("fill", s.fill); n.setAttribute("font-weight", s.fontWeight); n.setAttribute("font-size", s.fontSize); } else if (["path", "rect", "circle", "line"].includes(e.tagName)) { n.setAttribute("fill", s.fill); if (s.stroke !== "none") { n.setAttribute("stroke", s.stroke); n.setAttribute("stroke-width", s.strokeWidth); } }
  });
  const { width, height } = node.viewBox.baseVal, pad = 24;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("viewBox", `${-pad} ${-pad} ${width + 2 * pad} ${height + 2 * pad}`);
  copy.setAttribute("width", width + 2 * pad); copy.setAttribute("height", height + 2 * pad);
  copy.setAttribute("font-family", "system-ui, -apple-system, 'Segoe UI', sans-serif");
  if (back) { const r = document.createElementNS("http://www.w3.org/2000/svg", "rect"); Object.entries({ x: -pad, y: -pad, width: width + 2 * pad, height: height + 2 * pad, fill: back }).forEach(([k, v]) => r.setAttribute(k, v)); copy.prepend(r); }
  return { text: new XMLSerializer().serializeToString(copy), width: width + 2 * pad, height: height + 2 * pad };
}

const START = { input: SAMPLE, name: "", kind: "lines", x: "", y: [], how: "sum", title: "Sales by month", stacked: false };
export const csvChart = {
  kind: "page", start: START, titleOf: (s) => s.title || s.name,
  Page: function ChartPage({ tool, work }) {
    const { state } = work, got = useTable(state.input), { table } = got;
    const box = useRef(null), svg = useRef(null);
    const [width, setWidth] = useState(0);
    useEffect(() => { if (!box.current) return undefined; const w = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width))); w.observe(box.current); return () => w.disconnect(); }, [!!table]); // eslint-disable-line react-hooks/exhaustive-deps
    const made = useMemo(() => { if (!table) return null; try { return prepare(table, state); } catch (error) { return { error }; } }, [table, state]);
    const numbers = table ? table.head.filter((_, i) => table.kinds[i].type === "number") : [];
    const chosen = made?.picked ?? [];
    const toggle = (h) => work.set({ y: chosen.includes(h) ? chosen.filter((x) => x !== h) : [...chosen, h].slice(0, COLOURS) });
    const paper = () => { const s = getComputedStyle(document.documentElement); return `rgb(${s.getPropertyValue("--surface-1-c").trim().split(/\s+/).join(",")})`; };
    const png = async () => {
      const { text, width: w, height: h } = svgFile(svg.current, paper()), url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" })), img = new Image();
      try { img.src = url; await img.decode(); const k = Math.max(2, 1800 / w), c = canvas(w * k, h * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return await toBlob(c); } finally { URL.revokeObjectURL(url); }
    };
    const file = baseName(state.title || state.name || "chart").replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase();
    return (
      <div className="tl-bench">
        <TableIn tool={tool} work={work} got={got} sample={SAMPLE} />
        {table && (
          <div className="tl-bench dt-aside">
            <section className="tl-panel" aria-label="Settings">
              <Fields values={{ ...state, x: made?.xName ?? state.x }} onChange={(v) => work.set({ kind: v.kind, x: v.x, how: v.how, title: v.title, stacked: v.stacked })} fields={[
                { id: "kind", label: "Draw", type: "choice", options: [["columns", "Columns"], ["bars", "Bars"], ["lines", "Lines"], ["points", "Points"]], wide: true },
                { id: "x", label: state.kind === "bars" ? "Names on the left" : "Along the bottom", type: "choice", options: table.head.map((h) => [h, h]), wide: true },
                { id: "how", label: "When a name is there several times", type: "choice", options: [["sum", "Add up"], ["mean", "Average"], ["count", "Count"]], wide: true, when: () => made?.many },
                { id: "stacked", label: "On top of each other", type: "switch", when: (v) => chosen.length > 1 && ["columns", "bars"].includes(v.kind) },
                { id: "title", label: "Title", type: "text", placeholder: "Leave empty for none", wide: true },
              ]} />
              <fieldset className="dt-pick"><legend className="tl-label">Draw these columns</legend>
                {numbers.filter((h) => h !== made?.xName).map((h) => <Button variant="bare" key={h} aria-pressed={chosen.includes(h)} onClick={() => toggle(h)}><i aria-hidden style={{ background: chosen.includes(h) ? `var(--dt-${(made.slots?.[h] ?? 0) + 1})` : undefined }} />{h}</Button>)}
              </fieldset>
            </section>
            <section className="tl-panel dt-chart-panel" aria-label="Chart">
              <div ref={box}>{made?.error ? <Note kind="error">{made.error.message}</Note> : made && width > 0 && <Drawing key={state.kind} data={made} kind={state.kind} title={state.title.trim()} stacked={state.stacked} width={width} svg={svg} />}</div>
              {made?.note && <Note>{made.note}</Note>}
              <div className="tl-actions">
                <Button variant="primary" disabled={!!made?.error} onClick={async () => { const { saveBlob } = await import("../../parts/actions"); saveBlob(await png(), `${file}.png`); }}>Save as PNG</Button>
                <SaveButton variant="secondary" label="SVG" name={`${file}.svg`} blob={made?.error ? null : () => new Blob([svgFile(svg.current, paper()).text], { type: "image/svg+xml" })} />
              </div>
            </section>
          </div>
        )}
      </div>
    );
  },
};
