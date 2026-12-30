// Tools that make one picture (or film, or sheet) out of several.
//
//   export const collage = board({
//     samples: ["mountain", "robot"],                pictures it starts with
//     least: 2, most: 30,
//     draw: async (pics, v, at) => canvas,           pics: [{ pic, file, width, height }], at: { full, signal, state }
//     fields, Controls, Over, Below, tag, saveAs, said      as in Studio.jsx
//     files: { zip: async (canvas, v, pics, signal) => Blob }   other things to save
//   })
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import { Button } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { decode } from "../../parts/pictures";
import useUrl from "../../parts/useUrl";
import { startValues } from "../../parts/values";
import { readSvg } from "./convert";
import { drawn, example, fileOf, kinds } from "./lib";
import { Desk, Save, Stage, letGo, useLive } from "./parts";

const KINDS = kinds(["png", "PNG"], ["jpeg", "JPG"], ["webp", "WebP"]);
export const board = (def) => ({ kind: "page", many: true, least: 2, most: 60, ...def, fields: [...(def.fields ?? []), { id: "to", label: "Save as", type: "choice", options: def.saveAs ?? KINDS }], Page: Board });

/** vectors: an SVG counts as large as it says itself, although it is drawn finer than that. */
export async function shrunk(file, edge, vectors) {
  const pic = await decode(file), said = vectors && /svg/.test(file.type) ? readSvg(await file.text()) : null; if (said) return { file, pic, width: said.width, height: said.height, vector: true };
  const { width, height } = pic, k = Math.min(1, edge / Math.max(width, height)); if (k === 1) return { file, pic, width, height };
  const small = await createImageBitmap(drawn(pic, width * k, height * k)); pic.close(); return { file, pic: small, width, height };
}
/** All files as small pictures, each opened once. */
export function usePictures(files, edge = 900, vectors = false) {
  const kept = useRef(new Map()), [got, setGot] = useState({ list: null });
  useEffect(() => {
    let here = true;
    (async () => {
      try {
        const list = []; for (const f of files) { if (!kept.current.has(f)) kept.current.set(f, await shrunk(f, edge, vectors)); list.push(kept.current.get(f)); if (!here) return; }
        for (const f of [...kept.current.keys()]) if (!files.includes(f)) kept.current.delete(f);
        if (here) setGot({ list });
      } catch (error) { if (here) setGot({ list: null, error }); }
    })();
    return () => { here = false; };
  }, [files, edge, vectors]);
  return got;
}
const NONE = [];
export function useExamples(files, ids) {
  const [got, setGot] = useState(NONE), key = ids?.join();
  useEffect(() => { let here = true; if (!files.length && key) Promise.all(key.split(",").map(example)).then((l) => here && setGot(l), () => {}); return () => { here = false; }; }, [files.length, key]);
  return files.length ? files : got;
}

// ── The row of pictures: drag to another place, or use the arrows ──
const Thumb = ({ file }) => { const url = useUrl(file); return <img src={url} alt="" draggable={false} />; };
export function Order({ files, setFiles, at, setAt }) {
  const box = useRef(null), from = useRef(null);
  const swap = (i, k) => { if (k < 0 || k >= files.length || i === k) return; const l = [...files], [f] = l.splice(i, 1); l.splice(k, 0, f); setFiles(l); setAt(k); };
  const move = (e) => { if (from.current === null) return; if (letGo(e)) { stop(); return; } const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-i]"); if (!el || !box.current.contains(el)) return; const k = Number(el.dataset.i); if (k !== from.current) { swap(from.current, k); from.current = k; } };
  const stop = () => { from.current = null; };
  return (
    <div className="im-order">
      <ul ref={box} aria-label="Your pictures in order" onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}>
        {files.map((f, i) => (
          <li key={i} data-i={i} data-on={i === at || undefined}>
            <Button variant="bare" aria-pressed={i === at} aria-label={`${i + 1}: ${f.name}. Arrow keys move it.`} title={f.name} onPointerDown={(e) => { if (e.button > 0) return; from.current = i; setAt(i); box.current.setPointerCapture(e.pointerId); }} onClick={() => setAt(i)}
              onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); swap(i, i + d); box.current.querySelectorAll("button")[Math.min(files.length - 1, Math.max(0, i + d))]?.focus(); }}><Thumb file={f} /><b aria-hidden>{i + 1}</b></Button>
          </li>
        ))}
      </ul>
      {at !== null && files[at] && (
        <div className="im-row">
          <Button variant="secondary" disabled={!at} onClick={() => swap(at, at - 1)} aria-label="Move it forward" icon={<ArrowLeft size={16} aria-hidden />} /><Button variant="secondary" disabled={at === files.length - 1} onClick={() => swap(at, at + 1)} aria-label="Move it back" icon={<ArrowRight size={16} aria-hidden />} />
          <span className="im-file-name">{files[at].name}</span><Button variant="subtle" onClick={() => { setFiles(files.filter((_, k) => k !== at)); setAt(files.length > 1 ? Math.max(0, at - 1) : null); }} aria-label={`Remove ${files[at].name}`} icon={<X size={16} aria-hidden />} />
        </div>
      )}
    </div>
  );
}

function Board({ def, tool, work }) {
  const { files, state } = work, v = state.values, own = files.length > 0, shown = useExamples(files, def.samples), enough = shown.length >= def.least;
  const { list, error } = usePictures(shown, def.edge, def.vectors), [at, setAt] = useState(null), set = (values) => work.set({ values });
  const { to, ...look } = v, key = JSON.stringify([look, def.state?.(state)]);
  const live = useLive(async () => (list?.length >= def.least ? def.draw(list, v, { full: false, state }) : null), [list, key]);
  const add = (l) => work.setFiles([...files, ...l].slice(0, def.most));
  const make = async (signal) => {
    // many large photos at once don't fit into memory, so each gets its share
    const edge = Math.min(def.edgeFull ?? 6000, Math.sqrt(110e6 / shown.length)), full = []; for (const f of shown) { full.push(await shrunk(f, edge, def.vectors)); signal.throwIfAborted(); }
    const c = await def.draw(full, v, { full: true, signal, state }); signal.throwIfAborted();
    const blob = await (def.files?.[to]?.(c, v, full, signal) ?? fileOf(c, to)); full.forEach((p) => p.pic.close());
    return { blob, name: `${def.tag}.${to === "jpeg" ? "jpg" : to}`, width: c.width, height: c.height };
  };
  const start = startValues(def.fields, tool.preset), moved = def.fields.some((f) => f.id !== "to" && v[f.id] !== start[f.id]), fields = def.fields.filter((f) => f.id !== "to" && !f.hidden), props = { v, set, work, state, list, own, live, files: shown };
  return (
    <Desk side={<>
      <div className="tl-panel im-open">
        {own && <Order files={files} setFiles={work.setFiles} at={at} setAt={setAt} />}
        {own ? <DropZone small accept={def.accept ?? "image/*"} many open={add} title="Add more pictures" note="" /> : <DropZone accept={def.accept ?? "image/*"} many open={add} title="Open your pictures" note={def.samples ? "What you see is an example." : undefined} />}
        {own && !enough && <p className="tl-hint">{`Add at least ${def.least} pictures.`}</p>}
        {work.lostFiles && <Note>Your settings are still here. The pictures were too large to keep, so open them once more.</Note>}
      </div>
      <div className="tl-panel im-set">
        {def.Controls && <def.Controls {...props} />}
        {fields.length > 0 && <Fields fields={fields} values={v} onChange={set} />}
        {moved && <Button variant="subtle" className="im-reset" onClick={() => work.set({ ...def.start, values: { ...start, to } })} icon={<RotateCcw size={15} aria-hidden />}>Reset</Button>}
        {def.about && <p className="tl-hint">{def.about}</p>}
      </div>
    </>}>
      <Stage canvas={live.value} error={error ?? live.error} busy={live.busy && enough} label={`${tool.name}: the result`} hold={false} over={def.Over && list && <def.Over {...props} />} note={own && !enough ? "" : def.said?.(v, { out: live.value, list })} />
      {def.Below && live.value && <def.Below {...props} />}
      <Save ready={!!list && enough && own} demo={!own} make={make} deps={[list, key, to]} fields={def.fields.filter((f) => f.id === "to" && f.options.length > 1)} v={v} set={set} copy={["png", "jpeg", "webp"].includes(to)} waiting={own ? `Add at least ${def.least} pictures.` : undefined} />
    </Desk>
  );
}
