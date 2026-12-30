// Rename many files: every new name is shown while the pattern is typed.
import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { startValues } from "../../parts/values";
import { makeZip } from "./files.js";
import { RULES, newNames, renameNames } from "./rename.js";
import "./privacy.css";

const EXAMPLE = [["IMG_2041.JPG", "2024-05-25"], ["IMG_2042.JPG", "2024-05-25"], ["IMG_2050.JPG", "2024-05-26"], ["Café menü (1).pdf", "2024-05-27"]].map(([name, d]) => ({ name, date: new Date(`${d}T12:00`).getTime() }));
const start = { ...startValues(RULES), pattern: "{date} {name}", find: "IMG_", put: "Lake " };
/** The part of the new name that was not in the old one is marked. */
function Fresh({ from, to }) {
  let a = 0; while (a < to.length && a < from.length && to[a] === from[a]) a++;
  let b = 0; while (b < to.length - a && b < from.length - a && to[to.length - 1 - b] === from[from.length - 1 - b]) b++;
  return <>{to.slice(0, a)}{to.length - a - b > 0 && <mark>{to.slice(a, to.length - b)}</mark>}{to.slice(to.length - b)}</>;
}

function Page({ work }) {
  const { files, state: { values } } = work;
  const [names, setNames] = useState({}), [busy, setBusy] = useState(null), [more, setMore] = useState(false);
  const list = files.length ? files.map((f) => ({ name: f.name, date: f.lastModified })) : EXAMPLE, key = JSON.stringify([list, values]);
  useEffect(() => {
    let here = true;
    const [l, v] = JSON.parse(key);
    if (v.regex && v.find) renameNames.run(l, v).then((out) => here && setNames({ out }), (error) => here && setNames({ error }));
    else try { setNames({ out: newNames(l, v) }); } catch (error) { setNames({ error }); }
    return () => { here = false; };
  }, [key]);
  const out = names.out?.length === list.length ? names.out : null, wrong = out?.filter((o) => o.wrong).length ?? 0, shown = more ? list : list.slice(0, 200);
  const save = async () => {
    setBusy(0);
    try { saveBlob(await makeZip(files.map((file, i) => ({ name: out[i].to, file })), 0, setBusy), "renamed.zip"); } catch (e) { notice.error(saying(e)); }
    setBusy(null);
  };
  return (
    <div className="tl-bench" data-form>
      <div className="tl-panel">
        <DropZone small many open={(l) => work.setFiles([...files, ...l])} title={files.length ? "Add more files" : "Drop your files here"} note="" />
        <Fields className="mt-5" fields={RULES} values={values} onChange={(v) => work.set({ values: v })} />
      </div>
      <div className="tl-panel">
        <div className="dt-bar">
          <h2 className="tl-label">{files.length ? `${files.length} file${files.length === 1 ? "" : "s"}` : "An example"}</h2>
          {files.length > 0 && <Button variant="subtle" onClick={() => work.setFiles([])} icon={<X size={15} aria-hidden />}>Remove all</Button>}
        </div>
        {names.error && <Note kind="error">{saying(names.error)}</Note>}
        <ul className="dt-names" aria-label="Old and new names">
          {shown.map((f, i) => (
            <li key={i} data-wrong={out?.[i].wrong || undefined}>
              <span className="dt-names-old">{f.name}</span><ArrowRight size={15} aria-hidden />
              <span className="dt-names-new">{out ? <Fresh from={f.name} to={out[i].to} /> : "…"}{out?.[i].wrong && <small>{out[i].wrong}</small>}</span>
              {files.length > 0 && <Button variant="subtle" onClick={() => work.setFiles(files.filter((_, k) => k !== i))} aria-label={`Remove ${f.name}`} icon={<X size={15} aria-hidden />} />}
            </li>
          ))}
        </ul>
        {list.length > shown.length && <Button variant="ghost" className="mt-3" onClick={() => setMore(true)}>Show all {list.length}</Button>}
        {files.length > 0 && (
          <div className="tl-actions mt-4">
            <Button variant="primary" className="!min-h-[48px]" disabled={!out || !!wrong || busy !== null} onClick={save}>{busy === null ? "Download as ZIP" : `Packing, ${Math.round(busy * 100)}%`}</Button>
          </div>
        )}
        {wrong > 0 && <Note className="mt-3" kind="error">{wrong === 1 ? "One name can't" : `${wrong} names can't`} be used. Add {"{n}"} to the pattern to make every name different.</Note>}
        <p className="tl-hint mt-4">Your files keep their old names. The ZIP has copies with the new ones.</p>
      </div>
    </div>
  );
}
export const renameFiles = { kind: "page", many: true, start: { values: start }, Page };
