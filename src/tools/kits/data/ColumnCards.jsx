// One card for each column of a table: how full it is, how its numbers lie, what is in it most often.
import { Calendar, Hash, ToggleLeft, Type } from "lucide-react";
import { shortNumber } from "./chart-data.js";
import { count } from "./slow.js";
import "./data.css";

const ICONS = { number: Hash, date: Calendar, "yes or no": ToggleLeft };
const n = (v) => (Math.abs(v) >= 1e6 ? shortNumber(v) : v.toLocaleString("en-US", { maximumFractionDigits: 2 }));

export default function ColumnCards({ columns }) {
  return (
    <ul className="dt-cards">
      {columns.map((c) => {
        const Icon = ICONS[c.type] ?? Type, all = c.filled + c.empty, most = c.hist && Math.max(...c.hist);
        return (
          <li key={c.name}>
            <h3><Icon size={16} aria-hidden /><b>{c.name}</b><span>{c.type}</span></h3>
            {c.hist ? (
              <>
                <svg className="dt-hist" viewBox={`0 0 ${c.hist.length * 10} 60`} preserveAspectRatio="none" role="img" aria-label={`How often: ${c.hist.join(", ")}, from ${n(c.min)} to ${n(c.max)}`}>{c.hist.map((k, i) => <rect key={i} x={i * 10 + 0.7} width="8.6" y={60 - (k / most) * 58} height={(k / most) * 58} />)}</svg>
                <p className="dt-ends"><span>{n(c.min)}</span><span>{n(c.max)}</span></p>
                <p>Average <b>{n(c.mean)}</b>, median <b>{n(c.median)}</b></p>
              </>
            ) : c.type === "date" ? <p>From <b>{c.min}</b> to <b>{c.max}</b></p>
              : c.type === "number" ? <p>Always <b>{n(c.min)}</b></p>
              : c.top[0]?.[1] > 1 ? <ol>{c.top.slice(0, 4).map(([v, k]) => <li key={v}><i aria-hidden style={{ width: `${(100 * k) / c.top[0][1]}%` }} /><span>{v}</span><b>{count(k)}</b></li>)}</ol>
              : c.filled > 0 && <p className="dt-few">{c.top.slice(0, 4).map(([v]) => v).join(", ")}{c.distinct > 4 ? " …" : ""}</p>}
            <p className="tl-hint">{c.empty ? `${count(c.empty)} of ${count(all)} empty, ` : ""}{c.distinct === c.filled && c.filled > 1 ? "every value once" : count(c.distinct, "different value")}</p>
          </li>
        );
      })}
    </ul>
  );
}
