// A table of any length: only the rows that can be seen are on the page.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Calendar, Hash, ToggleLeft, Type } from "lucide-react";
import { Button } from "../../../components/ui";
import { count } from "./slow.js";

const ICONS = { number: Hash, date: Calendar, "yes or no": ToggleLeft };
const ROW = 44, MORE = 8;

export default function Grid({ head, rows, kinds, sort, onSort, picked, onPick, find = "", height = 480, line = (i) => i + 1 }) {
  const box = useRef(null);
  const [view, setView] = useState({ top: 0, tall: height });
  useLayoutEffect(() => {
    const el = box.current, see = () => setView({ top: el.scrollTop, tall: el.clientHeight });
    see();
    const watch = new ResizeObserver(see);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  useEffect(() => { box.current.scrollTop = 0; }, [rows]);
  const wide = useMemo(() => head.map((h, i) => { let n = h.length + 4; for (let k = 0; k < Math.min(rows.length, 120); k++) n = Math.max(n, (rows[k][i] ?? "").length); return Math.min(320, Math.max(84, n * 8.4 + 34)); }), [head, rows]);
  const first = Math.max(0, Math.floor(view.top / ROW) - MORE), last = Math.min(rows.length, Math.ceil((view.top + view.tall) / ROW) + MORE);
  const cols = `${String(rows.length ? line(rows.length - 1) : 0).length * 9 + 35}px ${wide.map((w) => `minmax(${Math.round(w)}px, ${Math.round(w)}fr)`).join(" ")}`;
  const word = find.trim().toLowerCase();
  const mark = (c) => {
    if (!word) return c;
    const at = c.toLowerCase().indexOf(word);
    return at < 0 ? c : <>{c.slice(0, at)}<mark>{c.slice(at, at + word.length)}</mark>{c.slice(at + word.length)}</>;
  };
  return (
    <div ref={box} className="tl-table dt-grid" role="table" aria-label="Table" aria-rowcount={rows.length + 1} aria-colcount={head.length} tabIndex={0} style={{ maxHeight: height, "--cols": cols }} onScroll={(e) => setView({ top: e.currentTarget.scrollTop, tall: e.currentTarget.clientHeight })}>
      <div role="rowgroup" className="dt-grid-head"><div role="row" className="dt-grid-row">
        <span role="columnheader" className="dt-grid-n"><span className="sr-only">Row</span></span>
        {head.map((h, i) => {
          const Icon = ICONS[kinds?.[i]?.type] ?? Type, on = sort?.by === h;
          return (
            <span key={h} role="columnheader" aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined} data-num={kinds?.[i]?.type === "number" || undefined}>
              {onSort ? <Button variant="bare" onClick={() => onSort(on ? (sort.down ? null : { by: h, down: true }) : { by: h, down: false })} title={`Sort by ${h}`}><Icon size={14} aria-hidden /><b>{h}</b>{on && (sort.down ? <ArrowDown size={15} aria-hidden /> : <ArrowUp size={15} aria-hidden />)}</Button> : <b>{h}</b>}
            </span>
          );
        })}
      </div></div>
      <div role="rowgroup" style={{ height: rows.length * ROW, position: "relative" }}>
        <div style={{ transform: `translateY(${first * ROW}px)` }}>
          {rows.slice(first, last).map((r, k) => {
            const i = first + k;
            return (
              <div key={i} role="row" aria-rowindex={i + 2} aria-selected={onPick ? picked === i : undefined} className="dt-grid-row" data-odd={i % 2 || undefined} onClick={onPick && (() => onPick(picked === i ? null : i))}>
                <span role="rowheader" className="dt-grid-n">{count(line(i))}</span>
                {head.map((h, c) => <span key={h} role="cell" title={r[c]?.length > 30 ? r[c].slice(0, 400) : undefined} data-num={kinds?.[c]?.type === "number" || undefined}>{r[c] ? mark(r[c].length > 300 ? `${r[c].slice(0, 300)}…` : r[c]) : <i>empty</i>}</span>)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
