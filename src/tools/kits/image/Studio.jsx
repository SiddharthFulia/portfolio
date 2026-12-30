// A tool where a picture changes while you move the settings.
//
//   export const duotoneImage = studio({
//     sample: "robot",                      // the picture of this site it starts with
//     fields: [...],                        // as everywhere
//     draw: async (pic, v, at) => canvas,   // pic is small for the preview and whole for saving: give sizes as shares
//     tag: "duotone",                       // the file becomes photo-duotone.jpg
//     split: true,                          // before and after with a handle; else "hold to see the original"
//     clear: true,                          // the result has see-through parts: only PNG and WebP
//     presets: [["Name", { values }]],      Controls, Over: components that get { v, set, work, pic, file }
//     start: {…}, onOpen: {…},              // state besides the values, and what it becomes with a picture of one's own
//     show: true,                           // the finished picture stands above the download button, for tools whose stage shows the original
//     open: true,                           // what lies over the picture may stick out a little
//     hold: false,                          // no "hold to see the original", when the stage shows it anyway
//     saveAs: [["png", "PNG"], ["svg", "SVG"]], files: { svg: (canvas) => Blob },   // other kinds of files
//     free: (v) => bool, fileName: (v, kind) => "…",         // no picture is needed for it; a name that has nothing to do with the picture
//     Below: Component,                     // a panel between the stage and saving
//     most: 2400,                           // longest side of a saved picture, for effects that are slow
//   })
//
// at: { full, signal, file, real: { width, height }, px(canvas, steps) }, steps as in pixels.js.
import { useCallback, useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { decode } from "../../parts/pictures";
import { startValues } from "../../parts/values";
import { drawn, fileOf, keepAs, kinds, named, onlyFirst, pixels, sayAll } from "./lib";
import { Desk, Open, Presets, Save, Stage, useExample, useLive, usePicture } from "./parts";

const ANY = { id: "to", label: "Save as", type: "choice", options: kinds(["same", "As it was"], ["jpeg", "JPG"], ["png", "PNG"], ["webp", "WebP"]) };
const CLEAR = { id: "to", label: "Save as", type: "choice", options: kinds(["png", "PNG"], ["webp", "WebP"]) };

export function studio(def) {
  return { kind: "page", many: true, ...def, fields: [...(def.fields ?? []), def.saveAs ? { ...ANY, options: def.saveAs } : def.clear ? CLEAR : ANY], Page: StudioPage };
}
const fit = (pic, most) => { const k = Math.min(1, (most ?? Infinity) / Math.max(pic.width, pic.height)); return k < 1 ? drawn(pic, pic.width * k, pic.height * k) : pic; };

function StudioPage({ def, tool, work }) {
  const { files, state } = work, v = state.values;
  const [index, setAt] = useState(0);
  const at = Math.min(index, Math.max(0, files.length - 1));
  const file = useExample(files[at], def.sample), own = files.length > 0 || !!def.free?.(v);
  const { pic, small, width, height, error } = usePicture(file);
  const set = useCallback((values) => work.set({ values }), [work]);
  // what lies on the example has no business on somebody's own picture
  useEffect(() => { if (own && def.onOpen && Object.entries(def.start).every(([k, x]) => JSON.stringify(state[k]) === JSON.stringify(x))) work.set(def.onOpen); }, [own, def, state, work]);
  // what the drawing depends on, without the kind of file it is saved as
  const { to, ...look } = v, key = JSON.stringify([look, def.state?.(state)]);
  const context = (full, signal, f, p) => { const a = { full, signal, file: f, state, own, real: { width: p.width, height: p.height } }; return { ...a, px: (c, steps) => pixels(c, steps, a) }; };
  const live = useLive(async () => (small ? def.draw(small, v, context(false, undefined, file, { width, height })) : null), [small, key]);
  const before = useMemo(() => (small ? drawn(small, small.width, small.height) : null), [small]);

  const make = async (f, p, signal) => {
    const c = await def.draw(fit(p, def.most), v, context(true, signal, f, p)), keep = to !== "same" && to ? { to } : def.clear ? { to: "png" } : keepAs(f, c), kind = keep.to;
    signal.throwIfAborted();
    return { blob: await (def.files?.[kind]?.(c, v) ?? fileOf(c, kind, { dpi: c.dpi })), name: def.fileName?.(v, kind) ?? named(f, def.tag, kind), width: c.width, height: c.height, note: sayAll(keep.note, files.length ? await onlyFirst(f) : "") };
  };
  const start = startValues(def.fields, tool.preset), moved = def.fields.some((f) => f.id !== "to" && v[f.id] !== start[f.id]);
  const fields = def.fields.filter((f) => f.id !== "to" && !f.hidden), saves = def.fields.filter((f) => f.id === "to" && f.options.length > 1);
  const props = { v, set, work, state, pic, small, file, own, tool, width, height, live };
  const seen = live.value && small ? live.value : null;
  const save = (
    <Save ready={!!pic && (own || !!def.show)} show={def.show} demo={!own} make={(signal) => make(file, pic, signal)} deps={[pic, key, to]} pixels={pic ? pic.width * pic.height : 0} fields={saves} v={v} set={set} copy={!["zip", "svg"].includes(to)} zipName={`${tool.slug}.zip`}
      all={def.many ? { count: files.length, make: async (i, signal) => { const p = await decode(files[i]); try { return await make(files[i], p, signal); } finally { p.close(); } } } : null} />
  );
  return (
    <Desk side={<>
      <Open work={work} many={def.many} sample={!!def.sample} at={at} setAt={setAt} title={def.title} />
      <div className="tl-panel im-set">
        {def.Controls && <def.Controls {...props} />}
        {def.presets && <Presets list={def.presets} v={v} set={set} />}
        {fields.length > 0 && <Fields fields={fields} values={v} onChange={set} />}
        {moved && <Button variant="subtle" className="im-reset" onClick={() => work.set({ ...def.start, ...(own && def.onOpen), values: { ...start, to } })} icon={<RotateCcw size={15} aria-hidden />}>Reset</Button>}
        {def.about && <p className="tl-hint">{def.about}</p>}
      </div>
      {def.show && save}
    </>}>
      <Stage canvas={seen} before={before} split={def.split} open={def.open} hold={def.hold} busy={live.busy || (!!file && !small && !error)} error={error ?? live.error} label={`${tool.name}: the result`} over={def.Over && small && <def.Over {...props} />}
        note={def.said?.(v, { width, height, out: seen, small }) } />
      {def.Below && seen && <def.Below {...props} />}
      {!def.show && save}
    </Desk>
  );
}
