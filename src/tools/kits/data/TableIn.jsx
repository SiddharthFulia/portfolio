// A table on the pages of their own.
import Source from "./Source";
import { openTable } from "./jobs.js";
import { count } from "./slow.js";
import useJob from "./useJob";

/** { table: { head, rows, kinds }, error, busy } for a text. */
export function useTable(text) { const { answer: table, ...rest } = useJob(openTable, text); return { table, ...rest }; }

export default function TableIn({ tool, work, got: { table, error }, sample }) {
  return <Source tool={tool} work={work} sample={sample} title="Open a CSV, Excel or JSON file" accept=".csv,.tsv,.txt,.json,.jsonl,.xlsx,.xlsm,text/csv,text/plain,application/json" paste="Paste cells"
    input={{ label: "The table as text", mono: true, placeholder: "One row on each line, the first line has the names." }} error={error} empty="There is no table yet. Open a file, or paste cells from a spreadsheet."
    facts={table && `${count(table.rows.length, "row")}, ${count(table.head.length, "column")}`} />;
}
