// Made-up rows: put the columns together, see the first rows, save as many as you like.
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Dices, Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { copyText, saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import Grid from "./Grid";
import { KINDS, SETS, fakeFile, headOf, makeRows } from "./fake.js";
import { count as counted } from "./slow.js";
import { rowsOf } from "./table.js";
import { notice } from "../../../lib/notice";
import "./data.css";

const setOf = (id) => SETS[id][1].map(([name, kind, more]) => ({ name, kind, ...more }));
const GROUPS = [...new Set(Object.values(KINDS).map((k) => k[1]))];
const FORMATS = [["csv", "CSV", "text/csv"], ["json", "JSON", "application/json"], ["lines", "JSON Lines", "application/x-ndjson", "jsonl"], ["xlsx", "Excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], ["sql-postgres", "SQL for PostgreSQL", "text/plain", "sql"], ["sql-mysql", "SQL for MySQL", "text/plain", "sql"], ["sql-sqlite", "SQL for SQLite", "text/plain", "sql"], ["sql-mssql", "SQL for SQL Server", "text/plain", "sql"]];
const OPTION = { min: ["Smallest", "number"], max: ["Largest", "number"], from: ["From", "date"], to: ["To", "date"], words: ["Words, with commas", "text"] };
const SHOWN = 100;

export const fakeData = {
  kind: "page", start: { cols: setOf("people"), seed: "tea", count: "100", empty: 0, to: "csv", table: "people" }, titleOf: (s) => `${s.table}: ${s.cols.map((c) => c.name).join(", ")}`,
  Page: function Fake({ work }) {
    const { state } = work, { cols, seed, empty } = state;
    const [busy, setBusy] = useState(false), [wrong, setWrong] = useState(null);
    const made = useMemo(() => { try { const wanted = rowsOf(state.count) || SHOWN; return { head: headOf(cols), rows: makeRows(cols, seed, 0, Math.max(1, Math.min(SHOWN, wanted)), empty).map((r) => r.map((v) => (v === null ? "" : String(v)))), kinds: cols.map((c) => ({ type: ["id", "int", "price", "bell", "age", "lat", "lng"].includes(c.kind) ? "number" : ["day", "when"].includes(c.kind) ? "date" : c.kind === "yes" ? "yes or no" : "text" })) }; } catch (error) { return { error }; } }, [cols, seed, empty, state.count]);
    const set = (next) => { setWrong(null); work.set(next); };
    const change = (i, next) => set({ cols: cols.map((c, k) => (k === i ? { ...c, ...next } : c)) });
    const swap = (i, k) => { const l = [...cols]; [l[i], l[k]] = [l[k], l[i]]; set({ cols: l }); };
    const make = async (use) => { setBusy(true); setWrong(null); try { await use(await fakeFile.run(state)); } catch (e) { setWrong(e); } setBusy(false); };
    const [, name, type, ext = state.to] = FORMATS.find(([k]) => k === state.to);
    return (
      <div className="tl-bench dt-fake">
        <section className="tl-panel" aria-label="Columns">
          <div className="tl-panel-head"><h2 className="tl-label">Columns</h2><span className="tl-tools">{Object.entries(SETS).map(([id, [label]]) => <Button key={id} variant="subtle" onClick={() => set({ cols: setOf(id), table: id })}>{label}</Button>)}</span></div>
          <ul className="dt-cols">
            {cols.map((c, i) => (
              <li key={i}>
                <input className="tl-input" aria-label={`Name of column ${i + 1}`} value={c.name} onChange={(e) => change(i, { name: e.target.value })} />
                <select className="tl-input tl-select" aria-label={`What ${c.name || `column ${i + 1}`} holds`} value={c.kind} onChange={(e) => change(i, { kind: e.target.value })}>{GROUPS.map((g) => <optgroup key={g} label={g}>{Object.entries(KINDS).filter(([, k]) => k[1] === g).map(([id, k]) => <option key={id} value={id}>{k[0]}</option>)}</optgroup>)}</select>
                <span className="dt-cols-tools">
                  <Button variant="subtle" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move ${c.name} up`} icon={<ArrowUp size={16} aria-hidden />} />
                  <Button variant="subtle" disabled={i === cols.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move ${c.name} down`} icon={<ArrowDown size={16} aria-hidden />} />
                  <Button variant="subtle" onClick={() => set({ cols: cols.filter((_, k) => k !== i) })} aria-label={`Remove ${c.name}`} icon={<X size={16} aria-hidden />} />
                </span>
                {KINDS[c.kind][3] && <span className="dt-cols-more">{KINDS[c.kind][3].map((o) => <label key={o} data-wide={o === "words" || undefined}><span>{c.kind === "id" ? "Begins at" : OPTION[o][0]}</span><input className="tl-input" type={OPTION[o][1]} value={c[o] ?? ""} placeholder={c.kind === "id" ? "1" : undefined} onChange={(e) => change(i, { [o]: e.target.value })} /></label>)}</span>}
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="!min-h-[44px] self-start" disabled={cols.length >= 40} onClick={() => set({ cols: [...cols, { name: `column_${cols.length + 1}`, kind: "words" }] })} icon={<Plus size={16} aria-hidden />}>Add a column</Button>
        </section>
        <section className="tl-panel" aria-label="Rows">
          <Fields values={state} onChange={(v) => set({ count: v.count, to: v.to, table: v.table, empty: v.empty, seed: v.seed })} fields={[
            { id: "count", label: "Rows", type: "number", min: 1, max: 200000 },
            { id: "to", label: "Save as", type: "choice", options: FORMATS },
            { id: "table", label: "Name of the table", type: "text", when: (v) => v.to.startsWith("sql-") || v.to === "xlsx" },
            { id: "empty", label: "Empty cells", type: "slider", min: 0, max: 50, unit: "%" },
            { id: "seed", label: "Seed", type: "text", hint: "The same word gives the same rows again." },
          ]} />
          {made.error ? <Note kind="error">{saying(made.error)}</Note> : <><p className="tl-hint" role="status">The first {counted(made.rows.length, "row")}</p><Grid {...made} height={420} /></>}
          {wrong && !made.error && <Note kind="error">{saying(wrong)}</Note>}
          <div className="tl-actions">
            <Button variant="primary" disabled={busy || !!made.error} onClick={() => make((r) => saveBlob(new Blob([r], { type }), `${(state.table || "data").replace(/[^\p{L}\p{N}_-]+/gu, "-")}.${ext}`))}>{busy ? "Making…" : `Download ${name}`}</Button>
            {state.to !== "xlsx" && <Button variant="secondary" disabled={busy || !!made.error} onClick={() => make(async (r) => { if (await copyText(r)) notice.success("Copied"); })}>Copy all</Button>}
            <Button variant="ghost" onClick={() => set({ seed: Math.random().toString(36).slice(2, 8) })} icon={<Dices size={16} aria-hidden />}>Other rows</Button>
          </div>
          <Note>All of it is made up. Mail addresses end in example.com and phone numbers are ones that are never given out, so no message reaches a real person.</Note>
        </section>
      </div>
    );
  },
};
