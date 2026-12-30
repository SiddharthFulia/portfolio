// Looking at a table: search, filter, sort, hide columns, read one row.
import { useDeferredValue, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Columns3, ListFilter, Search, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import { num } from "../../parts/numbers";
import Grid from "./Grid";
import TableIn, { useTable } from "./TableIn";
import { TABLE } from "./convert.js";
import { count } from "./slow.js";
import { numberOf, rowNumber, writeCsv } from "./table.js";

const SAMPLE = `country,capital,people (millions),area (km2),coast,joined UN
${["India,New Delhi,1428.6,3287263,yes,1945-10-30", "China,Beijing,1410.7,9596961,yes,1945-10-24", "United States,Washington,334.9,9833517,yes,1945-10-24", "Brazil,Brasília,216.4,8515767,yes,1945-10-24", "Japan,Tokyo,124.5,377975,yes,1956-12-18", "Ethiopia,Addis Ababa,126.5,1104300,no,1945-11-13", "Germany,Berlin,84.5,357592,yes,1973-09-18", "Kenya,Nairobi,55.1,580367,yes,1963-12-16", "Argentina,Buenos Aires,46.7,2780400,yes,1945-10-24", "Nepal,Kathmandu,30.9,147516,no,1955-12-14", "Australia,Canberra,26.6,7692024,yes,1945-11-01", "Switzerland,Bern,8.8,41285,no,2002-09-10", "Iceland,Reykjavík,0.4,103000,yes,1946-11-19"].join("\n")}`;

const HOW = [["has", "contains"], ["is", "is"], ["not", "is not"], ["more", "is more than"], ["less", "is less than"], ["empty", "is empty"], ["full", "is not empty"]];
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
export function keepRows(table, { q, filters }) {
  const word = q.trim().toLowerCase();
  const tests = filters.map((f) => {
    const i = table.head.indexOf(f.by), v = f.value.trim().toLowerCase(), { type, comma } = table.kinds[i] ?? {};
    if (i < 0 || (!v && !["empty", "full"].includes(f.how))) return null;
    const n = num(v), above = (c) => (type === "number" ? numberOf(c, comma) - n : collator.compare(c.toLowerCase(), v));
    return { has: (r) => r[i].toLowerCase().includes(v), is: (r) => (type === "number" && !Number.isNaN(n) ? numberOf(r[i], comma) === n : r[i].trim().toLowerCase() === v), not: (r) => r[i].trim().toLowerCase() !== v, more: (r) => r[i].trim() !== "" && above(r[i]) > 0, less: (r) => r[i].trim() !== "" && above(r[i]) < 0, empty: (r) => !r[i].trim(), full: (r) => !!r[i].trim() }[f.how];
  }).filter(Boolean);
  const out = [];
  table.rows.forEach((r, i) => { if ((!word || r.some((c) => c.toLowerCase().includes(word))) && tests.every((t) => t(r))) out.push(i); });
  return out;
}
export function sortRows(table, list, sort) {
  const i = sort ? table.head.indexOf(sort.by) : -1;
  if (i < 0) return list;
  const { type, comma } = table.kinds[i], way = sort.down ? -1 : 1;
  const key = type === "number" ? new Map(list.map((k) => [k, numberOf(table.rows[k][i], comma)])) : null;
  // what is empty stays at the end in both directions
  return [...list].sort((a, b) => { const [x, y] = [table.rows[a][i], table.rows[b][i]], [p, q] = [!x.trim(), !y.trim()]; if (p || q) return p - q || a - b; return way * (key ? key.get(a) - key.get(b) : type === "date" ? (x < y ? -1 : x > y ? 1 : 0) : collator.compare(x, y)) || a - b; });
}

const START = { input: SAMPLE, name: "", q: "", filters: [], sort: { by: "people (millions)", down: true }, hidden: [] };
export const csvViewer = {
  kind: "page", start: START, titleOf: (s) => s.name || s.input.split("\n")[0],
  Page: function Viewer({ tool, work }) {
    const { state } = work, got = useTable(state.input), { table } = got;
    const [row, setRow] = useState(null);
    const q = useDeferredValue(state.q);
    const kept = useMemo(() => (table ? keepRows(table, { q, filters: state.filters }) : []), [table, q, state.filters]);
    const order = useMemo(() => (table ? sortRows(table, kept, state.sort) : []), [table, kept, state.sort]);
    const shown = useMemo(() => (table ? table.head.map((_, i) => i).filter((i) => !state.hidden.includes(table.head[i])) : []), [table, state.hidden]);
    const view = useMemo(() => (table ? { head: shown.map((i) => table.head[i]), kinds: shown.map((i) => table.kinds[i]), rows: order.map((k) => (shown.length === table.head.length ? table.rows[k] : shown.map((i) => table.rows[k][i]))) } : null), [table, shown, order]);
    const set = (next) => { setRow(null); work.set(next); };
    const filter = (i, next) => set({ filters: state.filters.map((f, k) => (k === i ? { ...f, ...next } : f)) });
    const csv = () => writeCsv(view.head, view.rows);
    return (
      <div className="tl-bench">
        <TableIn tool={tool} work={work} got={got} sample={SAMPLE} />
        {table && (
          <section className="tl-panel" aria-label="View" aria-busy={q !== state.q}>
            <div className="dt-viewbar">
              <label className="dt-search"><Search size={18} aria-hidden /><input className="tl-input" type="search" value={state.q} placeholder="Search in every column" aria-label="Search in every column" onChange={(e) => set({ q: e.target.value })} /></label>
              <Button variant="ghost" onClick={() => set({ filters: [...state.filters, { by: table.head[0], how: "has", value: "" }] })} icon={<ListFilter size={16} aria-hidden />}>Add a filter</Button>
              <details className="dt-pop">
                <summary><Columns3 size={16} aria-hidden />Columns{state.hidden.length > 0 && <b>{shown.length} of {table.head.length}</b>}</summary>
                <ul>{table.head.map((h) => <li key={h}><label className="tl-switch"><input type="checkbox" role="switch" checked={!state.hidden.includes(h)} onChange={(e) => set({ hidden: e.target.checked ? state.hidden.filter((x) => x !== h) : [...state.hidden, h] })} /><i aria-hidden /><span>{h}</span></label></li>)}</ul>
              </details>
            </div>
            {state.filters.length > 0 && (
              <ul className="dt-filters">
                {state.filters.map((f, i) => (
                  <li key={i}>
                    <select className="tl-input tl-select" aria-label="Column" value={f.by} onChange={(e) => filter(i, { by: e.target.value })}>{table.head.map((h) => <option key={h}>{h}</option>)}</select>
                    <select className="tl-input tl-select" aria-label="Condition" value={f.how} onChange={(e) => filter(i, { how: e.target.value })}>{HOW.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                    {!["empty", "full"].includes(f.how) && <input className="tl-input" aria-label="Value" value={f.value} placeholder="Value" onChange={(e) => filter(i, { value: e.target.value })} />}
                    <Button variant="subtle" onClick={() => set({ filters: state.filters.filter((_, k) => k !== i) })} aria-label="Take this filter away" icon={<X size={17} aria-hidden />} />
                  </li>
                ))}
              </ul>
            )}
            <p className="tl-hint" role="status">{order.length === table.rows.length ? `All ${count(order.length, "row")}` : `${count(order.length)} of ${count(table.rows.length, "row")}`}{state.sort && table.head.includes(state.sort.by) ? `, sorted by ${state.sort.by}` : ""}. Press a name to sort, a row to read it.</p>
            {view.head.length > 0 && <Grid {...view} sort={state.sort} onSort={(sort) => set({ sort })} picked={row} onPick={setRow} find={q} line={(i) => rowNumber(table, order[i])} />}
            {row !== null && order[row] !== undefined && (
              <div className="dt-record">
                <div className="tl-panel-head">
                  <h2 className="tl-label">Row {count(rowNumber(table, order[row]))}</h2>
                  <span className="tl-tools">
                    <Button variant="subtle" disabled={row === 0} onClick={() => setRow(row - 1)} aria-label="Row before" icon={<ChevronLeft size={18} aria-hidden />} />
                    <Button variant="subtle" disabled={row === order.length - 1} onClick={() => setRow(row + 1)} aria-label="Next row" icon={<ChevronRight size={18} aria-hidden />} />
                    <Button variant="subtle" onClick={() => setRow(null)} aria-label="Close" icon={<X size={18} aria-hidden />} />
                  </span>
                </div>
                <dl>{table.head.map((h, i) => <div key={h}><dt>{h}</dt><dd>{table.rows[order[row]][i] || <i>empty</i>}</dd></div>)}</dl>
              </div>
            )}
            <div className="tl-actions">
              <SaveButton blob={() => new Blob([csv()], { type: "text/csv" })} name="view.csv" label="Download this view" />
              <CopyButton text={csv} label="Copy it" />
            </div>
          </section>
        )}
      </div>
    );
  },
};

// ── Choose, order and rename columns ───────────────────────────
/** The columns as they should come out: [{ from, name, on }], new ones at the end. */
const planFor = (table, plan) => { const known = plan.filter((p) => table.head.includes(p.from)); return [...known, ...table.head.filter((h) => !known.some((p) => p.from === h)).map((h) => ({ from: h, name: h, on: true }))]; };
export const csvColumns = {
  kind: "page", start: { input: TABLE, name: "", plan: [] }, titleOf: (s) => s.name || s.input.split("\n")[0],
  Page: function Columns({ tool, work }) {
    const { state } = work, got = useTable(state.input), { table } = got;
    const [drag, setDrag] = useState(null);
    const plan = useMemo(() => (table ? planFor(table, state.plan) : []), [table, state.plan]);
    const set = (next) => work.set({ plan: next });
    const change = (i, next) => set(plan.map((p, k) => (k === i ? { ...p, ...next } : p)));
    const move = (i, to) => { if (to < 0 || to >= plan.length || to === i) return; const l = [...plan]; l.splice(to, 0, ...l.splice(i, 1)); set(l); };
    const out = plan.filter((p) => p.on);
    const view = useMemo(() => { if (!table) return null; const on = plan.filter((p) => p.on), at = on.map((p) => table.head.indexOf(p.from)); const seen = new Map(); return { head: on.map((p) => { const n = p.name.trim() || p.from, c = (seen.get(n) ?? 0) + 1; seen.set(n, c); return c > 1 ? `${n} (${c})` : n; }), kinds: at.map((i) => table.kinds[i]), rows: table.rows.map((r) => at.map((i) => r[i])) }; }, [table, plan]);
    const hold = (e, i) => {
      const list = e.currentTarget.closest("ul");
      // listened to on the window: the row under the finger moves to another place of the page
      let now = i, order = plan;
      setDrag(i);
      const go = (ev) => {
        const items = [...list.children], y = ev.clientY;
        const to = items.findIndex((li) => { const r = li.getBoundingClientRect(); return y < r.bottom; });
        const next = to < 0 ? items.length - 1 : to;
        if (next === now) return;
        order = [...order]; order.splice(next, 0, ...order.splice(now, 1)); now = next; setDrag(next); set(order);
      };
      const end = () => { setDrag(null); window.removeEventListener("pointermove", go); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); };
      window.addEventListener("pointermove", go);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    };
    return (
      <div className="tl-bench">
        <TableIn tool={tool} work={work} got={got} sample={TABLE} />
        {table && (
          <div className="tl-bench dt-two">
            <section className="tl-panel" aria-label="Columns">
              <div className="tl-panel-head"><h2 className="tl-label">Columns</h2><span className="tl-tools"><Button variant="subtle" onClick={() => set(plan.map((p) => ({ ...p, on: !out.length })))}>{out.length ? "None" : "All"}</Button><Button variant="subtle" disabled={!state.plan.length} onClick={() => set([])}>Reset</Button></span></div>
              <ul className="dt-plan">
                {plan.map((p, i) => (
                  <li key={p.from} data-off={!p.on || undefined} data-drag={drag === i || undefined}>
                    <Button variant="bare" className="dt-grip" aria-label={`Move ${p.from}. Use the arrow keys.`} onPointerDown={(e) => hold(e, i)} onKeyDown={(e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); move(i, i + d); } }}><i aria-hidden /></Button>
                    <label className="tl-switch"><input type="checkbox" role="switch" aria-label={`Keep ${p.from}`} checked={p.on} onChange={(e) => change(i, { on: e.target.checked })} /><i aria-hidden /></label>
                    <input className="tl-input" aria-label={`New name of ${p.from}`} value={p.name} disabled={!p.on} onChange={(e) => change(i, { name: e.target.value })} />
                  </li>
                ))}
              </ul>
            </section>
            <section className="tl-panel" aria-label="Result">
              <p className="tl-label">The new table</p>
              {view.head.length ? <Grid {...view} line={(i) => i + 1} height={420} /> : <p className="tl-nothing">Switch on at least one column.</p>}
              <div className="tl-actions">
                <SaveButton blob={view.head.length ? () => new Blob([writeCsv(view.head, view.rows)], { type: "text/csv" }) : null} name="columns.csv" label="Download CSV" />
                <CopyButton text={view.head.length ? () => writeCsv(view.head, view.rows, { sep: "\t" }) : ""} label="Copy for a spreadsheet" />
              </div>
            </section>
          </div>
        )}
      </div>
    );
  },
};
