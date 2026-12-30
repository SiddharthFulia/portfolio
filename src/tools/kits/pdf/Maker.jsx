// A tool that makes a new PDF: what goes in on one side, the finished pages on
// the other, new after every change.
//   { kind: "page", Page: Maker, fields, start: { input }, text: { label, placeholder, sample } or nothing, make: (input, values) => { blob, name, note } }
import { useEffect, useRef, useState } from "react";
import { SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { sizeOf } from "../../parts/files";
import Note, { saying } from "../../parts/Note";
import PdfPages from "../../parts/PdfPages";
import { TextIn } from "../../parts/TextTool";
import "./pdf.css";

export default function Maker({ def, tool, work }) {
  const { input = "", values } = work.state, has = !def.text || input.trim() !== "";
  const [out, setOut] = useState({ busy: has });
  const turn = useRef(0);
  useEffect(() => {
    const mine = ++turn.current;
    if (!has) { setOut({}); return undefined; }
    setOut((o) => ({ ...o, busy: true }));
    const id = setTimeout(async () => {
      const next = await def.make(input, values).then((result) => ({ result }), (error) => ({ error }));
      if (mine === turn.current) setOut(next);
    }, out.result ? 350 : 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def, input, values, has]);
  const { result, error, busy } = out, fields = def.fields.length > 0 && <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />;
  return (
    <div className="tl-bench pf-maker" data-form>
      <div className="tl-panel">
        {def.text && <TextIn input={def.text} tool={tool} value={input} onChange={(v) => work.set({ input: v })} />}
        {fields}
      </div>
      <div className="tl-panel" data-empty={(!result && !error) || undefined} aria-busy={!!busy}>
        {error && <Note kind="error">{saying(error)}</Note>}
        {result && (
          <ul className="tl-results"><li className="tl-result">
            <div className="tl-result-line">
              <span className="min-w-0 flex-1"><span className="tl-file-name">{result.name}</span><span className="tl-hint">{sizeOf(result.blob.size)}{result.note ? `. ${result.note}` : ""}</span></span>
              <SaveButton blob={result.blob} name={result.name} />
            </div>
            <PdfPages blob={result.blob} most={60} large />
          </li></ul>
        )}
        {!result && !error && <p className="tl-nothing">{busy ? "One moment." : "The pages appear here while you type."}</p>}
      </div>
    </div>
  );
}
