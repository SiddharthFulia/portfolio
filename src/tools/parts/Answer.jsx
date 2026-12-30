// What a text tool or a calculator gives back. Everything is optional:
//   big    { value, label, note }          the one number people came for
//          drawn: an element shown in place of the value, which is still what Copy gives
//   picture  any React element, directly under it: a drawing, a list to look at
//   text   the result as text, with copy and save; nowrap keeps long lines in one piece,
//          lang: "css" shows it in colours (see paint.js)
//   stats  [[label, value], …]             small facts in one row
//   rows   [[label, value, note?], …]      a list, each value can be copied
//   table  { head: [...], rows: [[...]], file: "name.csv" }
//   chart  see Charts.jsx      chips [[text, to copy?], …]
//   colors ["#aabbcc", …]      node  any React element      note  a sentence
//   lead   any React element, above everything else: a verdict before the details
import { Suspense, lazy, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "../../components/ui";
import { CopyButton, SaveButton, copyText } from "./actions";
import Chart from "./Charts";
import Note from "./Note";

export function Value({ children, copy = children, of }) {
  const [done, setDone] = useState(false);
  const run = async () => { if (await copyText(String(copy))) { setDone(true); setTimeout(() => setDone(false), 1200); } };
  return (
    <Button variant="bare" className="tl-value" onClick={run} title="Copy" aria-label={of ? `${of}: ${children}. ${done ? "Copied" : "Copy"}` : undefined}>
      <span>{children}</span>
      {done ? <Check size={15} aria-label="Copied" /> : <Copy size={15} aria-label="Copy" />}
    </Button>
  );
}

const cell = (c) => { const s = String(c ?? ""); return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
export const toCsv = (head, rows) => [head, ...rows].map((r) => r.map(cell).join(",")).join("\n");

const ROWS = 1000;
/** Numbers stand on the right, also those that are written already, as "1,234.50" or "12%". */
const figures = (rows, i) => { const some = rows.slice(0, 40).map((r) => r[i]); return typeof some[0] === "number" || (i > 0 && some.some((c) => /\d/.test(c)) && some.every((c) => typeof c === "number" || /^([-+]?[\d.,]+%?)?$/.test(c ?? ""))); };
function Table({ head, rows, file = "table.csv" }) {
  const shown = rows.slice(0, ROWS), right = head.map((_, i) => figures(rows, i) || undefined);
  return (
    <div className="tl-table-box">
      <div className="tl-table" tabIndex={0} role="region" aria-label="Table">
        <table>
          <thead><tr>{head.map((h, i) => <th key={i} scope="col" data-num={right[i]}>{h}</th>)}</tr></thead>
          <tbody>{shown.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} data-num={right[k] || typeof c === "number" || undefined}>{typeof c === "number" ? c.toLocaleString("en-US", { maximumFractionDigits: 6 }) : c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="tl-actions"><CopyButton text={() => toCsv(head, rows)} label="Copy table" /><SaveButton variant="ghost" label="CSV" blob={() => new Blob([toCsv(head, rows)], { type: "text/csv" })} name={file} /></div>
      {rows.length > ROWS && <p className="tl-hint mt-2">The first {ROWS.toLocaleString("en-US")} of {rows.length.toLocaleString("en-US")} rows are shown. Copy and CSV give you all of them.</p>}
    </div>
  );
}

const Code = lazy(() => import("./Code"));
const MOST_SHOWN = 300_000, MOST_PAINTED = 40_000;
/** nowrap: a line stays one line and can be moved sideways, for results where the breaks are the point. */
export function TextOut({ text, label = "Result", file = "result.txt", mono, nowrap, lang, type = "text/plain", actions }) {
  const plain = <textarea readOnly autoComplete="off" className="tl-input tl-area tl-out-text" data-mono={mono || lang ? true : undefined} wrap={nowrap ? "off" : undefined} aria-label={label} spellCheck={false} value={text.length > MOST_SHOWN ? `${text.slice(0, MOST_SHOWN)}\n…` : text} />;
  return (
    <div className="tl-out">
      <div className="tl-panel-head"><h2 className="tl-label">{label}</h2></div>
      {lang && text.length <= MOST_PAINTED ? <Suspense fallback={plain}><Code code={text} lang={lang} label={label} className="tl-out-text" /></Suspense> : plain}
      {text.length > MOST_SHOWN && <p className="tl-hint">Only the beginning is shown. Copy and Download give you all of it.</p>}
      <div className="tl-actions">
        <CopyButton text={text} variant="primary" />
        <SaveButton variant="secondary" blob={text ? () => new Blob([text], { type }) : null} name={file} />
        {actions}
      </div>
    </div>
  );
}

export default function Answer({ lead, big, picture, text, stats, rows, table, chart, chips, colors, node, note, label, file, mono, nowrap, lang, type, actions }) {
  return (
    <div className="tl-answer" aria-live="polite">
      {lead}
      {big && (
        <div className="tl-big">
          {big.label && <p className="tl-label">{big.label}</p>}
          <p className="tl-big-value" style={{ "--len": String(big.value).length }}>{big.drawn ?? big.value}</p>
          {big.note && <p className="tl-big-note">{big.note}</p>}
          {big.copy !== false && <CopyButton text={String(big.copy ?? big.value)} variant="ghost" />}
        </div>
      )}
      {picture}
      {text != null && <TextOut text={text} label={label} file={file} mono={mono} nowrap={nowrap} lang={lang} type={type} actions={actions} />}
      {stats?.length > 0 && <dl className="tl-stats">{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {chart && <Chart {...chart} />}
      {rows?.length > 0 && <ul className="tl-rows">{rows.map(([k, v, extra], i) => <li key={`${k}${i}`} data-long={String(v).length > 44 || undefined}><span>{k}{extra && <small>{extra}</small>}</span><Value of={typeof k === "string" ? k : undefined}>{v}</Value></li>)}</ul>}
      {colors?.length > 0 && <ul className="tl-swatches">{colors.map((c, i) => <li key={`${c}${i}`}><Button variant="bare" onClick={() => copyText(c)} title={`Copy ${c}`}><i style={{ background: c }} /><span>{c}</span></Button></li>)}</ul>}
      {chips?.length > 0 && <div className="tl-chips">{chips.map(([t, c], i) => <Value key={`${t}${i}`} copy={c ?? t}>{t}</Value>)}</div>}
      {table && <Table {...table} />}
      {node}
      <Note>{note}</Note>
    </div>
  );
}
