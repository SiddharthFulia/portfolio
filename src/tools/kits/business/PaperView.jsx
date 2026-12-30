// Shows pages of paper.js as they will be printed. A press on a part of a page
// calls go("name of its field").
import { FAMILY } from "./paper.js";
import { roundRect } from "./paperFiles.js";

const paint = (o) => ({ fill: o.fill ?? "none", stroke: o.stroke, strokeWidth: o.stroke ? (o.lw ?? 0.75) / (o.k ?? 1) : undefined, strokeDasharray: o.dash?.join(" ") });

function Op({ o }) {
  if (o.t === "text")
    return (
      <text x={o.x} y={o.y} fontSize={o.size} fontFamily={FAMILY[o.font]} fontWeight={o.bold ? 700 : 400} fontStyle={o.italic ? "italic" : undefined} fill={o.color} xmlSpace="preserve"
        textLength={o.w > 1 ? o.w : undefined} lengthAdjust="spacingAndGlyphs" letterSpacing={o.track || undefined} transform={o.turn ? `rotate(${-o.turn} ${o.x} ${o.y})` : undefined}>{o.s}</text>
    );
  if (o.t === "rect") return o.r ? <path d={roundRect(o.x, o.y, o.w, o.h, o.r)} {...paint(o)} /> : <rect x={o.x} y={o.y} width={Math.max(0, o.w)} height={Math.max(0, o.h)} {...paint(o)} />;
  if (o.t === "line") return <line x1={o.x1} y1={o.y1} x2={o.x2} y2={o.y2} {...paint(o)} fill={undefined} strokeWidth={o.lw} />;
  if (o.t === "path") return <path d={o.d} transform={`translate(${o.x} ${o.y}) scale(${o.k})`} {...paint(o)} />;
  return <image href={o.src} x={o.x} y={o.y} width={o.w} height={o.h} preserveAspectRatio="none" />;
}

export function Sheet({ page, label, go, className = "" }) {
  return (
    <svg className={`bz-sheet ${className}`} viewBox={`0 0 ${page.w} ${page.h}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ background: page.back ?? "none", "--w": page.w }}>
      {page.ops.map((o, i) => <Op key={i} o={o} />)}
      {go && page.areas.map((a, i) => <rect key={`a${i}`} className="bz-area" x={a.x} y={a.y} width={a.w} height={a.h} rx="4" onClick={() => go(a.go)} />)}
    </svg>
  );
}

export default function PaperView({ pages, label, go }) {
  return <div className="bz-pages">{pages.map((p, i) => <Sheet key={i} page={p} go={go} label={pages.length > 1 ? `${label}, page ${i + 1} of ${pages.length}` : label} />)}</div>;
}
