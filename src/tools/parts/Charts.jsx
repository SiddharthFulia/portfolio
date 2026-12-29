// The three small charts of the calculators. Every one says its numbers in
// words too, so nothing is only in the picture.
//
//   { kind: "bars",  data: [["Rent", 900], …], unit, format }
//   { kind: "line",  data: [[x, y], …] or series: [{ label, data }], xLabel, format }
//   { kind: "parts", data: [["Interest", 1200], …], format }    shares of a whole
import { useId, useState } from "react";

const HUES = ["var(--cat-ai)", "var(--cat-eng)", "var(--cat-sim)", "var(--cat-game)", "var(--cat-tool)", "#fb8a5c", "#6ea8fe"];
const plain = (n) => (Number.isFinite(n) ? n.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "–");

function Bars({ data, format }) {
  const top = Math.max(...data.map(([, v]) => Math.abs(v)), 1e-9);
  return (
    <ul className="tl-bars">
      {data.map(([label, v], i) => (
        <li key={`${label}${i}`}>
          <span className="tl-bars-name">{label}</span>
          <span className="tl-bars-track"><i style={{ width: `${(100 * Math.abs(v)) / top}%`, background: v < 0 ? "var(--rose)" : undefined }} /></span>
          <b>{format(v)}</b>
        </li>
      ))}
    </ul>
  );
}

function Parts({ data, format }) {
  const all = data.reduce((n, [, v]) => n + Math.max(0, v), 0) || 1;
  return (
    <div>
      <div aria-hidden className="tl-parts">{data.map(([label, v], i) => <i key={label} style={{ flexGrow: Math.max(0, v), background: HUES[i % HUES.length] }} />)}</div>
      <ul className="tl-legend">
        {data.map(([label, v], i) => <li key={label}><i aria-hidden style={{ background: HUES[i % HUES.length] }} />{label}<b>{format(v)}</b><span>{((100 * Math.max(0, v)) / all).toFixed(1)}%</span></li>)}
      </ul>
    </div>
  );
}

const W = 640, H = 240, L = 58, R = 12, T = 12, B = 30;
function Line({ data, series = [{ label: "", data }], xLabel = "", format }) {
  const id = useId();
  const [at, setAt] = useState(null);
  const pts = series.flatMap((s) => s.data);
  if (pts.length < 2) return null;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)], y0 = Math.min(0, ...ys), y1 = Math.max(...ys, y0 + 1e-9);
  const X = (v) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R), Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
  const path = (d) => d.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("");
  const near = at == null ? null : series.map((s) => s.data.reduce((a, p) => (Math.abs(p[0] - at) < Math.abs(a[0] - at) ? p : a)));
  const move = (e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(x0 + ((((e.clientX - r.left) / r.width) * W - L) / (W - L - R)) * (x1 - x0)); };
  return (
    <figure className="tl-line">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={id} onPointerMove={move} onPointerLeave={() => setAt(null)}>
        <title id={id}>{series.map((s) => `${s.label || "From"} ${format(s.data[0][1])} to ${format(s.data.at(-1)[1])}`).join(", ")}</title>
        {[0, 0.5, 1].map((k) => <g key={k}><line x1={L} x2={W - R} y1={Y(y0 + (y1 - y0) * k)} y2={Y(y0 + (y1 - y0) * k)} className="tl-axis" /><text x={L - 8} y={Y(y0 + (y1 - y0) * k) + 4} textAnchor="end">{format(y0 + (y1 - y0) * k, true)}</text></g>)}
        {[x0, (x0 + x1) / 2, x1].map((v, i) => <text key={i} x={X(v)} y={H - 8} textAnchor={["start", "middle", "end"][i]}>{plain(Math.round(v * 10) / 10)}{i === 2 && xLabel ? ` ${xLabel}` : ""}</text>)}
        {series.map((s, i) => <path key={s.label || i} d={path(s.data)} fill="none" stroke={HUES[i]} strokeWidth="2.5" strokeLinejoin="round" />)}
        {near && <line x1={X(near[0][0])} x2={X(near[0][0])} y1={T} y2={H - B} className="tl-axis" />}
        {near?.map((p, i) => <circle key={i} cx={X(p[0])} cy={Y(p[1])} r="4.5" fill={HUES[i]} />)}
      </svg>
      <figcaption>{near ? `${plain(near[0][0])}${xLabel ? ` ${xLabel}` : ""}: ${near.map((p, i) => `${series[i].label ? `${series[i].label} ` : ""}${format(p[1])}`).join(" · ")}` : series.length > 1 ? series.map((s, i) => <span key={s.label}><i aria-hidden style={{ background: HUES[i] }} />{s.label}</span>) : "\u00a0"}</figcaption>
    </figure>
  );
}

const short = (n) => (Math.abs(n) >= 1e4 ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n) : plain(n));
export default function Chart({ kind = "bars", format, ...rest }) {
  const Shape = { bars: Bars, parts: Parts, line: Line }[kind];
  return <Shape {...rest} format={(v, axis) => (axis ? short(v) : (format ?? plain)(v))} />;
}
