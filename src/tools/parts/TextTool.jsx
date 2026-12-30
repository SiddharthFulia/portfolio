// A tool that turns text into something else while you type.
//
//   export const sortLines = {
//     kind: "text",
//     input: { label: "Your lines", placeholder: "…", sample: "pear\napple", mono: true, demo: true },
//                                                      // demo: the empty page shows what comes out of the sample
//     second: { label: "The other text" },            // two inputs, for comparing
//     fields: [...],                                   // see Fields.jsx
//     fieldsAt: "first",                               // or "last": where they stand on a phone, see tools.css
//     output: { label: "Sorted", file: "sorted.txt", mono: true },
//     run: (text, values, second) => "…"               // or an Answer: { text, stats, rows, … }
//                                                      // again: "Mix again" adds a button that runs it once more, for chance
//   }
//
// `run` may be async, and throws problem("…") for something the visitor can
// mend. problem("…", [from, to]) offers to show the place in the text. It is not
// called while the input is empty, unless `empty: true`. Fields can also be a
// function of the texts: fields: (text, second) => [...], for columns to choose from.
import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, FileUp, LocateFixed, RefreshCw, Sparkles, X } from "lucide-react";
import { Button } from "../../components/ui";
import { notice } from "../../lib/notice";
import Answer from "./Answer";
import Fields from "./Fields";
import { NO_TEXT, textFrom } from "./files";
import Note, { saying } from "./Note";

const BIG = 20 * 1024 * 1024;

/** Marks a part of a text field and brings it into view. */
function showPlace(field, [from, to]) {
  field.focus();
  field.setSelectionRange(from, Math.max(to ?? from + 1, from + 1));
  const lines = field.value.split("\n").length, before = field.value.slice(0, from).split("\n").length - 1;
  field.scrollTop = Math.max(0, (before / lines) * field.scrollHeight - field.clientHeight / 2);
}

export function TextIn({ input, value, onChange, tool }) {
  const file = useRef(null);
  const [over, setOver] = useState(false);
  const read = async (f) => {
    if (!f) return;
    if (f.size > BIG) { notice.warning(`${f.name} is larger than 20 MB, too much for a text field.`); return; }
    const got = await textFrom(f);
    if (!got) { notice.warning(NO_TEXT(f.name)); return; }
    if (got.old) notice.info(`${f.name} is an old Windows text and not UTF-8. Look whether letters such as \u00fc are right.`);
    onChange(got.text);
  };
  const paste = async () => {
    try { onChange(await navigator.clipboard.readText()); } catch { notice.info("The browser did not allow reading the clipboard. Press Ctrl+V (or ⌘V) in the field."); }
  };
  return (
    <div className="tl-in" data-over={over || undefined}
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]); } }}>
      <div className="tl-panel-head">
        <label htmlFor={`${tool.slug}-${input.id ?? "in"}`} className="tl-label">{input.label ?? "Your text"}</label>
        <span className="tl-tools">
          {input.sample && !value && <Button variant="subtle" onClick={() => onChange(input.sample)} icon={<Sparkles size={15} aria-hidden />}>Example</Button>}
          {!value && <Button variant="subtle" onClick={paste} icon={<ClipboardPaste size={15} aria-hidden />}>Paste</Button>}
          <Button variant="subtle" onClick={() => file.current.click()} icon={<FileUp size={15} aria-hidden />} aria-label="Open a file">File</Button>
          {value && <Button variant="subtle" onClick={() => onChange("")} icon={<X size={15} aria-hidden />}>Clear</Button>}
        </span>
      </div>
      <textarea id={`${tool.slug}-${input.id ?? "in"}`} className="tl-input tl-area tl-in-text" data-mono={input.mono || undefined} value={value} placeholder={input.placeholder ?? (input.demo ? input.sample : "Type or paste here, or drop a file.")}
        spellCheck={!!input.spell} autoCapitalize="off" autoComplete="off" onChange={(e) => onChange(e.target.value)} />
      <input ref={file} type="file" hidden accept={input.accept ?? "text/*,.csv,.tsv,.json,.md,.xml,.yml,.yaml,.log,.srt,.vtt,.sql,.js,.ts,.css,.html"} onChange={(e) => { read(e.target.files[0]); e.target.value = ""; }} />
    </div>
  );
}

export default function TextTool({ def, tool, work }) {
  const { input = "", second = "", values } = work.state;
  const [out, setOut] = useState({});
  const [error, setError] = useState(null), [turn, setTurn] = useState(0);
  const demo = def.input?.demo && input === "" && second === "";
  const has = def.empty || demo || (input !== "" && (!def.second || second !== ""));

  useEffect(() => {
    if (!has) { setOut({}); setError(null); return undefined; }
    let here = true;
    // short text at once; long text waits for a pause in the typing
    const id = setTimeout(async () => {
      try {
        const r = await (demo ? def.run(def.input.sample, values, def.second?.sample ?? "") : def.run(input, values, second));
        if (here) { setOut(typeof r === "string" ? { text: r } : r); setError(null); }
      } catch (e) { if (here) { setError(e); setOut({}); } }
    }, input.length + second.length > 50_000 ? 250 : 0);
    return () => { here = false; clearTimeout(id); };
  }, [def, input, second, values, has, demo, turn]);

  const list = useMemo(() => (typeof def.fields === "function" ? def.fields(input, second) : def.fields), [def, input, second]);
  const fields = list?.length > 0 && <Fields fields={list} values={values} onChange={(v) => work.set({ values: v })} />;
  return (
    <div className="tl-bench" data-two={def.wide ? undefined : true} data-fields={def.fieldsAt}>
      {fields && <div className="tl-panel tl-span">{fields}</div>}
      <div className="tl-panel">
        <TextIn input={def.input ?? {}} tool={tool} value={input} onChange={(v) => work.set({ input: v })} />
        {def.second && <TextIn input={{ id: "second", demo: def.input?.demo, ...def.second }} tool={tool} value={second} onChange={(v) => work.set({ second: v })} />}
        {error && <Note kind="error">{saying(error)}</Note>}
        {error?.at && <Button variant="secondary" className="!min-h-[44px] self-start" onClick={() => showPlace(document.getElementById(`${tool.slug}-in`), error.at)} icon={<LocateFixed size={16} aria-hidden />}>Show the place</Button>}
      </div>
      <div className="tl-panel" data-empty={(!has || !!error) || undefined}>
        {demo && !error && <p className="tl-hint">An example, until you write something of your own.</p>}
        {has && !error ? <Answer {...def.output} {...out} actions={out.again && <Button variant="secondary" onClick={() => setTurn((n) => n + 1)} icon={<RefreshCw size={16} aria-hidden />}>{out.again}</Button>} /> : <p className="tl-nothing">{def.nothing ?? "The result appears here while you type."}</p>}
      </div>
    </div>
  );
}
