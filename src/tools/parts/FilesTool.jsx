// A tool that opens files and gives files back.
//
//   export const compressImage = {
//     kind: "files",
//     accept: "image/*", many: true,
//     fields: [...],
//     verb: "Compress",                     // the button; leave it out with `auto`
//     auto: true,                           // runs by itself after every change (fast tools); may be a function of the files
//     each: true,                           // run gets one file at a time; a bad one doesn't stop the rest
//     compare: true,                        // pictures: before and after, with a handle
//     order: true,                          // files can be put in another order (merging)
//     least: 2,                             // files needed before it can run
//     large: true,                          // a PDF is shown with its first page large, for things that are small on it
//     saving: false,                        // no "20% smaller" beside a result: that is not what this tool is for
//     example: () => [file, …],            // offers "Try it with an example" while nothing is open
//     Stage: ({ files, values, set, results, answer, busy, start }) => …,   // a view of the files beside the settings; set({ id: value }) changes them
//     run: async (file | files, values, { progress, signal }) => ({ blob, name, note, node, view }) | [ … ] | Answer
//                                           // node: to look at in place of the picture itself; view: under the result, before its pages
//   }
//
// progress(0…1) moves the bar; signal is aborted when the visitor stops it or
// changes something. Fields can also be a function of the files: fields: (files) => [...].
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Play, Square, X } from "lucide-react";
import { zipSync } from "fflate";
import { Button } from "../../components/ui";
import { SaveButton, saveBlob } from "./actions";
import Answer from "./Answer";
import Compare from "./Compare";
import DropZone from "./DropZone";
import Fields from "./Fields";
import { sizeOf } from "./files";
import Note, { saying } from "./Note";
import PdfPages, { PdfCover } from "./PdfPages";
import useUrl from "./useUrl";

const isPicture = (f) => /^image\/(?!heic|heif|tiff)/.test(f.type);
export function FileRow({ file, onRemove, onUp, onDown, busy, fixed }) {
  const url = useUrl(isPicture(file) ? file : null);
  return (
    <li className="tl-file">
      <span className="tl-file-pic">{url ? <img src={url} alt="" /> : <b>{file.name.split(".").pop().slice(0, 4)}</b>}</span>
      <span className="min-w-0 flex-1"><span className="tl-file-name">{file.name}</span><span className="tl-hint">{sizeOf(file.size)}</span></span>
      {onUp !== undefined && <Button variant="subtle" disabled={busy || !onUp} onClick={onUp || undefined} aria-label={`Move ${file.name} up`} icon={<ArrowUp size={16} aria-hidden />} />}
      {onDown !== undefined && <Button variant="subtle" disabled={busy || !onDown} onClick={onDown || undefined} aria-label={`Move ${file.name} down`} icon={<ArrowDown size={16} aria-hidden />} />}
      <Button variant="subtle" disabled={fixed} onClick={onRemove} aria-label={`Remove ${file.name}`} icon={<X size={16} aria-hidden />} />
    </li>
  );
}

function Result({ result, before, many, large }) {
  const url = useUrl(result.blob);
  const type = result.blob.type;
  const same = before?.size && before.type.split("/")[0] === type.split("/")[0]; // a picture of a sound is not a smaller sound
  const saved = same ? Math.round(100 - (100 * result.blob.size) / before.size) : null;
  return (
    <li className="tl-result">
      {result.node ?? (type.startsWith("image/") && <img src={url} alt={result.name} className="tl-result-pic" />)}
      {type.startsWith("video/") && <video src={url} controls playsInline className="tl-result-pic" />}
      <div className="tl-result-line">
        {many && !result.locked && type === "application/pdf" && <PdfCover blob={result.blob} />}
        <span className="min-w-0 flex-1" data-long={result.note?.length > 60 || undefined}>
          <span className="tl-file-name">{result.name}</span>
          <span className="tl-hint">{sizeOf(result.blob.size)}{saved > 0 && !result.node ? `, ${Math.min(99, saved)}% smaller` : ""}{result.note ? <>. {whole(result.note)}</> : ""}</span>
        </span>
        <SaveButton blob={result.blob} name={result.name} variant={many ? "secondary" : "primary"} />
      </div>
      {type.startsWith("audio/") && <audio src={url} controls className="w-full" />}
      {!many && result.view}
      {!many && !result.locked && type === "application/pdf" && <PdfPages blob={result.blob} large={large} />}
    </li>
  );
}

// 4032 × 3024 px is one thing and stays on one line
const whole = (text) => text.split(/(\d[\d.,]* × \d[\d.,]*(?: px| cm)?)/).map((t, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{t}</span> : t));

const unique = (results) => { const seen = new Map(); return results.map((r) => { const n = seen.get(r.name) ?? 0; seen.set(r.name, n + 1); return n ? { ...r, name: r.name.replace(/(\.[^.]+)?$/, `-${n + 1}$1`) } : r; }); };
async function saveAll(results, name) {
  const files = {};
  for (const r of results) files[r.name] = [new Uint8Array(await r.blob.arrayBuffer()), { level: 0 }];
  saveBlob(new Blob([zipSync(files)], { type: "application/zip" }), name);
}

export default function FilesTool({ def, tool, work }) {
  const { files, state: { values } } = work;
  const [run, setRun] = useState({ state: "idle", done: 0, results: [], errors: [] });
  const stop = useRef(null);
  const fields = typeof def.fields === "function" ? def.fields(files) : def.fields;
  const enough = files.length >= (def.least ?? 1);
  const auto = typeof def.auto === "function" ? def.auto(files) : def.auto, { Stage } = def;

  const halt = useCallback(() => { stop.current?.abort(); stop.current = null; }, []);
  const start = useCallback(async () => {
    halt();
    const ctl = new AbortController();
    stop.current = ctl;
    const live = () => stop.current === ctl;
    setRun((r) => ({ ...r, state: "running", done: 0, errors: [] }));
    const progress = (n) => live() && setRun((r) => ({ ...r, done: Math.max(0, Math.min(1, n)) }));
    const results = [], errors = [];
    let answer = null;
    const keep = (r, from) => { if (!r) return; if (def.saving === false) from = null; if (Array.isArray(r)) r.forEach((x) => keep(x, from)); else if (r.blob) results.push({ ...r, from }); else answer = r; };
    try {
      if (def.each) {
        for (const [i, file] of files.entries()) {
          try { keep(await def.run(file, values, { signal: ctl.signal, progress: (n) => progress((i + n) / files.length) }), file); } catch (e) { if (ctl.signal.aborted) throw e; errors.push([file.name, e]); }
          if (ctl.signal.aborted) return;
          progress((i + 1) / files.length);
        }
      } else keep(await def.run(files, values, { signal: ctl.signal, progress }), files.length === 1 ? files[0] : null);
    } catch (e) { if (ctl.signal.aborted) return; errors.push([null, e]); }
    if (live()) setRun({ state: "done", done: 1, results: unique(results), errors, answer });
  }, [def, files, values, halt]);

  // a change makes the old result wrong
  useEffect(() => {
    halt();
    if (!enough) { setRun({ state: "idle", done: 0, results: [], errors: [] }); return undefined; }
    if (!auto) { setRun((r) => (r.state === "idle" ? r : { ...r, state: "old" })); return undefined; }
    const id = setTimeout(start, 180);
    return () => clearTimeout(id);
  }, [auto, enough, start, halt]);
  useEffect(() => halt, [halt]);

  const add = (list) => work.setFiles(def.many ? [...files, ...list] : list);
  const drop = (i) => work.setFiles(files.filter((_, k) => k !== i));
  const swap = (i, k) => { const l = [...files]; [l[i], l[k]] = [l[k], l[i]]; work.setFiles(l); };
  const busy = run.state === "running";
  const one = def.compare && files.length === 1 && run.results.length === 1 && run.results[0].blob.type.startsWith("image/") && !run.results[0].node && isPicture(files[0]);

  if (!files.length)
    return (
      <div className="tl-panel">
        <DropZone accept={def.accept} many={def.many} open={add} title={def.title} note={def.note} />
        {work.lostFiles && <Note className="mt-4">Your settings are still here. The files are not, so open them once more.</Note>}
        {def.Before && <def.Before open={add} />}
        {def.example && <div className="tl-actions mt-4 justify-center"><Button variant="secondary" onClick={() => add(def.example())}>Try it with an example</Button></div>}
      </div>
    );
  return (
    <div className="tl-bench" data-form={!Stage || undefined} data-stage={!!Stage || undefined}>
      <div className="tl-panel">
        <ul className="tl-files">
          {files.map((f, i) => (
            <FileRow key={`${f.name}${f.size}${i}`} file={f} busy={busy} onRemove={() => drop(i)}
              onUp={def.order && files.length > 1 ? i > 0 && (() => swap(i, i - 1)) : undefined} onDown={def.order && files.length > 1 ? i < files.length - 1 && (() => swap(i, i + 1)) : undefined} />
          ))}
        </ul>
        <DropZone small accept={def.accept} many={def.many} open={add} title={def.many ? "Add more" : "Another file"} note="" />
        {fields?.length > 0 && <Fields className="mt-5" fields={fields} values={{ ...values }} onChange={(v) => work.set({ values: v })} />}
        {!auto && (
          <div className="tl-actions mt-5">
            {busy
              ? <Button variant="secondary" className="!min-h-[48px]" onClick={() => { halt(); setRun((r) => ({ ...r, state: "old" })); }} icon={<Square size={15} aria-hidden />}>Stop</Button>
              : <Button variant="primary" className="!min-h-[48px] !px-6" disabled={!enough} onClick={start} icon={<Play size={16} aria-hidden />}>{def.verb ?? "Go"}</Button>}
          </div>
        )}
        {!enough && <p className="tl-hint mt-3">{def.short ?? `Add at least ${def.least} files.`}</p>}
        {work.tooBig && !tool.secret && <p className="tl-hint mt-3">These files are too large to keep in the browser. After a reload you open them again; the settings stay.</p>}
      </div>
      {Stage && <div className="tl-panel tl-stage"><Stage files={files} values={values} set={(v) => work.set((s) => ({ ...s, values: { ...s.values, ...v } }))} results={run.results} answer={run.answer} busy={busy} start={start} /></div>}
      <div className="tl-panel" data-empty={(run.state === "idle" && !run.results.length) || undefined} aria-busy={busy}>
        {busy && <div className="tl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(run.done * 100)} aria-label="Working"><i style={{ scale: `${Math.max(0.03, run.done)} 1` }} /></div>}
        {run.errors.map(([name, e], i) => <Note key={i} kind="error">{name && !saying(e).startsWith(name) ? `${name}: ` : ""}{saying(e)}</Note>)}
        {run.answer && <Answer {...run.answer} />}
        {one && <Compare before={files[0]} after={run.results[0].blob} stale={run.state !== "done"} />}
        {run.results.length > 0 && (
          <div data-stale={run.state === "old" || undefined} className="tl-results-box">
            <ul className="tl-results" data-many={run.results.length > 1 || undefined}>{run.results.map((r) => (one ? <ResultLine key={r.name} result={r} before={r.from} /> : <Result key={r.name} result={r} before={r.from} many={run.results.length > 1} large={def.large} />))}</ul>
            {run.results.length > 1 && <Button variant="primary" className="mt-4 !min-h-[48px]" onClick={() => saveAll(run.results, `${tool.slug}.zip`)}>Download all as ZIP</Button>}
          </div>
        )}
        {run.state === "old" && run.results.length > 0 && <p className="tl-hint mt-3">You changed something. Press {def.verb ?? "Go"} again for a new result.</p>}
        {!busy && !run.results.length && !run.answer && !run.errors.length && <p className="tl-nothing">{def.nothing ?? "The result appears here."}</p>}
      </div>
    </div>
  );
}

function ResultLine({ result, before }) {
  const saved = before?.size ? Math.round(100 - (100 * result.blob.size) / before.size) : 0;
  return (
    <li className="tl-result-line">
      <span className="min-w-0 flex-1"><span className="tl-file-name">{result.name}</span><span className="tl-hint">{before ? `${sizeOf(before.size)} before, ` : ""}{sizeOf(result.blob.size)} now{saved > 0 ? `, ${Math.min(99, saved)}% smaller` : ""}{result.note ? <>. {whole(result.note)}</> : ""}</span></span>
      <SaveButton blob={result.blob} name={result.name} />
      {before?.size > 0 && <span className="tl-weight" aria-hidden style={{ "--old": before.size / Math.max(before.size, result.blob.size), "--new": result.blob.size / Math.max(before.size, result.blob.size) }}><i /><i /></span>}
    </li>
  );
}
