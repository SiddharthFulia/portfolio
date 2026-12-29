// A calculator or a generator: fields on one side, the answer on the other.
//
//   export const tip = {
//     kind: "form",
//     fields: [{ id: "bill", label: "Bill", type: "number", default: "80" }, …],
//     compute: (values, turn) => ({ big: { label: "Each pays", value: "$ 24.00" }, rows: […], chart: {…} }),
//     again: "Another one",     // a button that runs it again, for random things; `turn` counts
//   }
//
// compute may be async. Throw problem("…") while something is missing or wrong.
import { useEffect, useState } from "react";
import { RefreshCw, RotateCcw } from "lucide-react";
import { Button } from "../../components/ui";
import Answer from "./Answer";
import Fields from "./Fields";
import Note, { saying } from "./Note";
import { startValues } from "./values";

export default function FormTool({ def, tool, work }) {
  const { values } = work.state;
  const [turn, setTurn] = useState(0);
  const [out, setOut] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let here = true;
    (async () => {
      try { const r = await def.compute(values, turn); if (here) { setOut(typeof r === "string" ? { text: r } : r); setError(null); } } catch (e) { if (here) setError(e); }
    })();
    return () => { here = false; };
  }, [def, values, turn]);

  const start = startValues(def.fields, tool.preset);
  const moved = def.fields?.some((f) => values[f.id] !== start[f.id]);
  return (
    <div className="tl-bench" data-form={def.fields?.length ? true : undefined}>
      {def.fields?.length > 0 && (
        <div className="tl-panel">
          <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />
          {moved && <Button variant="subtle" className="mt-4" onClick={() => work.set({ values: start })} icon={<RotateCcw size={15} aria-hidden />}>Reset</Button>}
        </div>
      )}
      <div className="tl-panel">
        {error ? <Note kind="error">{saying(error)}</Note> : out && <Answer {...def.output} {...out} />}
        {def.again && !error && <Button variant="primary" className="mt-4 !min-h-[48px]" onClick={() => setTurn((n) => n + 1)} icon={<RefreshCw size={16} aria-hidden />}>{def.again}</Button>}
        {def.about && <p className="tl-hint mt-4">{def.about}</p>}
      </div>
    </div>
  );
}
