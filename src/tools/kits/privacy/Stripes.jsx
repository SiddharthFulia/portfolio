// The barcode of a number, black on white as it is printed, with the digits under it.
import { CODES, barcode } from "../business/barcode.js";
import "./privacy.css";

export default function Stripes({ kind, value, note }) {
  const { bits, groups, guards = [], quiet } = barcode(kind, value), wide = bits.length + quiet * 2, bars = [];
  for (let i = 0; i < bits.length; i++) if (bits[i] === "1") { let n = 1; while (bits[i + n] === "1") n++; bars.push([i, n]); i += n; }
  const deep = (x) => guards.some(([a, b]) => x >= a && x < b);
  return (
    <figure className="dt-stripes">
      <svg viewBox={`0 0 ${wide} 46`} role="img" aria-label={`${CODES[kind][0]} barcode of ${value}`}>
        <path d={bars.map(([x, n]) => `M${x + quiet} 4h${n}v${deep(x) || !groups ? 34 : 29}h${-n}z`).join("")} />
        {(groups ?? [[value, 0, bits.length]]).map(([text, from, to]) => to === undefined
          ? <text key={from} x={quiet + from + 3} y="42" textAnchor="middle">{text}</text>
          : [...text].map((c, i) => <text key={`${from}${i}`} x={quiet + from + ((to - from) * (i + 0.5)) / text.length} y={groups ? 42 : 45} textAnchor="middle">{c}</text>))}
      </svg>
      {note && <figcaption className="tl-hint">{note}</figcaption>}
    </figure>
  );
}
